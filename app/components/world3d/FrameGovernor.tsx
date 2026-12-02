"use client";

import { advance, useFrame, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { useWorld } from "../../lib/store";
import { activity, type Pace } from "./activity";
import { rig } from "./camera/CameraRig";
import { sceneOf } from "./spots";

// ------------------------------------------------------------------
// Decides how often the 3D picture is redrawn, so the stadium does not
// keep a laptop's fan running while nothing on screen is changing.
//
//   full     every frame the machine can keep up with: while the visitor
//            moves the pointer, drags, types or scrolls, and while
//            something is in motion (a camera flight, the roof, the
//            walk-out, a goal celebration)
//   ambient  for a while after that, at the same rate, for the slow drift
//            round the stadium and the players' idling. (It used to drop
//            to 30 a second on slower machines; motion that changes pace
//            as it goes looks like a stutter, so it no longer does.)
//   rest     nothing is drawn at all until the visitor does something.
//            Also whenever the tab is hidden.
//
// It also keeps the motion even on machines that cannot keep up with
// their screen, as games do. It counts the pictures actually drawn each
// second and compares them with the screen's own rate (measured from the
// frames on which nothing was drawn: there is no way to ask for it). A
// machine that falls behind steps down a ladder of rungs:
//
//   1. a smaller picture: on a sharp (Retina) screen, from two dots per
//      page pixel to one and a half, then one. Never fewer dots than page
//      pixels, which blurs; and only these sizes, as a picture a little
//      smaller than the screen is stretched to fit and loses its edges
//   2. then an even half of the screen's rate (a third, a quarter, on a
//      120 Hz screen) at the full picture size again: an even 30 a second
//      looks smoother than an uneven 35 to 45, which judders
//   3. then the smaller pictures at that rate
//   4. and last, the quality level: high, medium, low, then a smaller
//      picture still (`lean` in the store)
//
// Every so often (PROBE) it tries one rung up, and stays there if the
// machine keeps up; if not, it waits twice as long before trying again.
// Counting pictures rather than timing them works on every machine: a
// Mac's graphics chip draws after the browser has moved on, so timing the
// drawing there measured almost nothing (2026-12-01), and the old half-
// rate lock let go and caught again every few seconds.
//
// It draws each picture itself, in the same frame in which it decides to
// (`advance`), rather than asking for one to be drawn on the next frame:
// the picture answers the pointer a frame sooner.
//
// To change how long the stadium keeps moving when left alone, change
// REST_AFTER.
// ------------------------------------------------------------------

// ms at full rate after the visitor last did something
const FULL_FOR = 1500;
// ms after the last input before the picture stops altogether
const REST_AFTER = { home: 45_000, section: 15_000, reducedMotion: 4_000, start: 4_000 };
// The ladder's settings:
//   keepsUp / fallsBehind  shares of the aimed-for rate: drawing at least
//                          `keepsUp` of it is keeping up, under
//                          `fallsBehind` is falling behind
//   farBehind              under this share, one stretch is enough to step
//                          down; otherwise two in a row
//   hitch                  a gap between frames longer than this many of
//                          the screen's frames counts as only that long
//   lowestRate             never aim below this many pictures a second
//   window                 ms of drawing at full rate judged at a time
// (49 a second on a 60 Hz screen, which judders, is falling behind)
const LADDER = { keepsUp: 0.95, fallsBehind: 0.88, farBehind: 0.7, hitch: 2.5, lowestRate: 28, window: 2000 };
// ms before trying one rung up again: doubled after each failed try, and
// never shortened again, so the rate changes less and less often (some
// views cost more than others, and a try that works in one fails in the next)
const PROBE = { first: 6000, most: 60_000 };
// screens' usual rates, which the measured rate is rounded to
const RATES = [30, 48, 50, 60, 72, 75, 90, 100, 120, 144, 165, 240];

function paceNow(now: number): Pace {
  if (document.hidden) return "rest";
  const state = useWorld.getState();
  // On the start screen the camera stands still in the tunnel: a picture, not a film
  const atStart = !state.introDone && !state.introStarted;
  if (!state.worldReady || (!state.introDone && !atStart) || state.show || state.curtain) return "full";
  if (rig.dragging || (rig.override && !rig.holdStill) || now < activity.busyUntil) return "full";
  const since = now - activity.lastInput;
  if (since < FULL_FOR) return "full";
  const limit = atStart ? REST_AFTER.start : state.reducedMotion ? REST_AFTER.reducedMotion : state.section === "home" ? REST_AFTER.home : REST_AFTER.section;
  return since < limit ? "ambient" : "rest";
}

// The screen's rate, from the gaps between frames on which nothing was
// drawn (when every frame is drawn, a slow machine's gaps are its own
// pace, not the screen's). The lower quarter of the gaps, as a busy page
// only ever makes them longer, rounded to a usual rate when close to one.
function screenRate(gaps: number[]) {
  if (gaps.length < 8) return 60;
  const sorted = [...gaps].sort((a, b) => a - b);
  const hz = 1000 / sorted[Math.floor(sorted.length / 4)];
  const usual = RATES.reduce((best, r) => (Math.abs(r - hz) < Math.abs(best - hz) ? r : best));
  return Math.abs(usual - hz) / usual < 0.08 ? usual : hz;
}

// The picture sizes the ladder uses, in dots per page pixel: the full
// size, halfway to one (on a screen with at least one and a half), and one
function sizesFor(full: number) {
  if (full <= 1) return [full];
  const sizes = [full];
  if (full >= 1.5) sizes.push(Math.round(((full + 1) / 2) * 4) / 4);
  sizes.push(1);
  return sizes;
}

// The ladder's rungs for this screen, best first: at each rate (the
// screen's, then half, a third...), the full picture down to the smallest
type Rung = { divisor: number; dpr: number };
function rungsFor(hz: number, sizes: number[]): Rung[] {
  const rungs: Rung[] = [];
  const most = Math.min(8, Math.max(1, Math.floor(hz / LADDER.lowestRate)));
  for (let divisor = 1; divisor <= most; divisor++) for (const dpr of sizes) rungs.push({ divisor, dpr });
  return rungs;
}

// The picture's full size (dots per page pixel), and how long drawing
// takes: the renderer's own draw call, timed. Where the browser waits for
// the graphics chip inside it, this shows a machine that surely cannot
// keep up, so a try one rung up is not even made.
const drawing = { ms: 0, full: null as number | null };

export default function FrameGovernor() {
  const get = useThree((s) => s.get);
  const gl = useThree((s) => s.gl);
  const setDpr = useThree((s) => s.setDpr);

  useEffect(() => {
    const draw = gl.render;
    gl.render = function (scene, camera) {
      const start = performance.now();
      draw.call(this, scene, camera);
      drawing.ms += performance.now() - start;
    };
    return () => {
      gl.render = draw;
    };
  }, [gl]);

  // one more picture drawn
  useFrame(() => {
    activity.frames += 1;
  });

  useEffect(() => {
    let frame = 0;
    let lastDrawn = 0;
    // the address sets the quality (?quality=, for the test pictures and
    // measurements): the picture's size holds still
    const fixedSize = new URLSearchParams(window.location.search).has("quality");
    // ?ladder=off: never steps at all, only counts (for measuring what a
    // machine can do at the top rung)
    const ladderOff = new URLSearchParams(window.location.search).get("ladder") === "off";

    // the screen's rate: gaps after frames on which nothing was drawn. The
    // first few frames are left undrawn to measure it (the page is still
    // loading behind its curtain then)
    const idleGaps: number[] = [];
    let lastTick = 0;
    let drewLastTick = true;
    let measuring = 12;

    // where on the ladder the picture is, and the try one rung up
    let rung = 0;
    let probing: number | null = null; // the rung to go back to if the try fails
    let probeWait = PROBE.first;
    let probeAt = performance.now() + PROBE.first;
    let slowSpells = 0;
    let behindSpells = 0;
    // the picture size the ladder chose (null: the canvas's own). React
    // drawing the canvas again (a new section, a resize) sets its size back
    // to its own; the loop puts it back (it was lost on every cut to a room,
    // 2026-12-02, and the stadium was drawn sharper than the governor knew)
    let chosenDpr: number | null = null;

    // the stretch being judged: only unbroken drawing at full rate counts,
    // and not the first seconds, while the page is still loading
    let judgeAfter = performance.now() + 4000;
    let lastFull = 0;
    let fullTime = 0;
    let fullDrawn = 0;
    let framesSeen = activity.frames;

    const ladder = () => {
      const full = (drawing.full ??= gl.getPixelRatio());
      return rungsFor(screenRate(idleGaps), fixedSize ? [full] : sizesFor(full));
    };

    const climb = (to: number, now: number, why: string) => {
      const rungs = ladder();
      const from = rungs[Math.min(rung, rungs.length - 1)];
      rung = Math.max(0, Math.min(rungs.length - 1, to));
      const next = rungs[rung];
      chosenDpr = next.dpr;
      // the governor's last few choices (for measuring: __activity.ladderLog)
      activity.ladderLog.push(`${(now / 1000).toFixed(1)}s ${place} ${why}: rung ${rung} (${next.dpr} dots, every ${next.divisor})`);
      if (activity.ladderLog.length > 24) activity.ladderLog.shift();
      activity.divisor = next.divisor;
      activity.halfRate = next.divisor > 1;
      if (next.dpr !== from.dpr) {
        setDpr(next.dpr);
        // a new picture size stutters for a moment; do not count that
        judgeAfter = now + 2500;
      } else judgeAfter = now + 300;
    };

    // Each place keeps its own rung: the stadium and the rooms cost very
    // different amounts to draw. (With one rung for both, a room let the
    // picture climb to its sharpest, and back in the stadium it fell two
    // rungs at once and stayed at half rate for up to a minute,
    // 2026-12-01.) A place not yet visited starts at the top.
    const places = new Map<string, { rung: number; probeWait: number; probeAt: number }>();
    let place = sceneOf(useWorld.getState().section);
    const unsubscribePlace = useWorld.subscribe((state) => {
      const next = sceneOf(state.section);
      if (next === place) return;
      const now = performance.now();
      places.set(place, { rung: probing ?? rung, probeWait, probeAt });
      place = next;
      const back = places.get(next) ?? { rung: 0, probeWait: PROBE.first, probeAt: now + PROBE.first };
      probing = null;
      behindSpells = 0;
      probeWait = back.probeWait;
      probeAt = Math.max(back.probeAt, now + PROBE.first);
      climb(back.rung, now, "back to this place");
    });

    const judge = (now: number) => {
      // pictures drawn since the last frame
      const drawn = activity.frames - framesSeen;
      framesSeen = activity.frames;
      // not while the stadium is loading or a room is being got ready
      // behind the curtain: those frames are slow for reasons of their own
      const { worldReady, curtain, warming } = useWorld.getState();
      if (!worldReady || curtain || warming) {
        lastFull = 0;
        judgeAfter = Math.max(judgeAfter, now + 1500);
        return;
      }
      if (lastFull && now - lastFull < 250 && now > judgeAfter) {
        // a single long frame (a shader made ready, the page busy for a
        // moment) counts as an ordinary late one: a machine that cannot keep
        // up is late often, not once (LADDER.hitch)
        fullTime += Math.min(now - lastFull, (LADDER.hitch * 1000) / screenRate(idleGaps));
        fullDrawn += drawn;
      }
      lastFull = now;
      if (fullTime < LADDER.window) return;
      const rungs = ladder();
      rung = Math.min(rung, rungs.length - 1);
      const hz = screenRate(idleGaps);
      const aim = hz / rungs[rung].divisor;
      const rate = (fullDrawn * 1000) / fullTime;
      const perPicture = fullDrawn > 0 ? drawing.ms / fullDrawn : 0;
      fullTime = 0;
      fullDrawn = 0;
      drawing.ms = 0;
      activity.drawRate = Math.round(rate);
      if (ladderOff) return;

      if (rate < aim * LADDER.fallsBehind) {
        // falling behind. If this was a try one rung up, go back and wait
        // longer before the next try
        if (probing !== null) {
          climb(probing, now, `the try failed (${Math.round(rate)} a second)`);
          probing = null;
          probeWait = Math.min(PROBE.most, probeWait * 2);
          probeAt = now + probeWait;
          return;
        }
        // one stretch behind is not enough, unless far behind: the next
        // must be too (a place just shown is often slow for a moment)
        behindSpells += 1;
        if (behindSpells < 2 && rate >= aim * LADDER.farBehind) return;
        behindSpells = 0;
        if (rung < rungs.length - 1) {
          climb(rung + 1, now, `behind (${Math.round(rate)} a second)`);
          probeAt = now + probeWait;
          slowSpells = 0;
          return;
        }
        // the bottom of the ladder, and still too slow (twice running):
        // a lower quality level, which starts at the top of the ladder again
        slowSpells += 1;
        if (slowSpells < 2) return;
        slowSpells = 0;
        const { quality, lean, setQuality, setLean } = useWorld.getState();
        if (quality === "low") {
          if (lean) return;
          setLean(true);
        } else setQuality(quality === "high" ? "medium" : "low");
        // changing level makes the picture stutter for a moment; do not count that
        judgeAfter = now + 4000;
        return;
      }
      slowSpells = 0;
      behindSpells = 0;
      if (rate < aim * LADDER.keepsUp) return;
      // keeping up. A try one rung up has worked: stay, and try the next
      // after the same wait
      if (probing !== null) {
        probing = null;
        probeAt = now + probeWait;
        return;
      }
      // every so often, one rung up: unless drawing a picture already takes
      // longer than the rung above allows
      if (rung > 0 && now >= probeAt) {
        const allows = (1000 * rungs[rung - 1].divisor) / hz;
        if (perPicture > allows * 0.9) {
          probeAt = now + probeWait;
          return;
        }
        probing = rung;
        climb(rung - 1, now, "a try one rung up");
      }
    };

    const loop = (now: number) => {
      frame = 0;
      const pace = paceNow(now);
      activity.pace = pace;
      if (pace === "rest") {
        // stop altogether: nothing runs until `wake` is called
        lastFull = 0;
        lastTick = 0;
        drewLastTick = true;
        return;
      }
      // the next frame is booked before this one is drawn: drawing runs the
      // scene's own code, which may call `wake`, and with no frame booked
      // yet that started a second loop (and those, more: it hung the page)
      frame = requestAnimationFrame(loop);
      if (chosenDpr !== null && Math.abs(get().viewport.dpr - chosenDpr) > 0.001) setDpr(chosenDpr);
      if (pace === "full") judge(now);
      else {
        lastFull = 0;
        framesSeen = activity.frames;
      }
      // a frame after one on which nothing was drawn: the screen's own gap
      // (no screen runs faster than 360 a second: a shorter gap is a slip)
      if (lastTick && !drewLastTick && now - lastTick < 100 && now - lastTick > 2.7) {
        idleGaps.push(now - lastTick);
        if (idleGaps.length > 60) idleGaps.shift();
      }
      lastTick = now;
      // held to every `divisor`-th frame (3 ms early, as frames arrive a
      // little unevenly)
      const gap = activity.divisor > 1 ? (1000 * activity.divisor) / screenRate(idleGaps) - 3 : 0;
      drewLastTick = false;
      if (measuring > 0) measuring -= 1;
      else if (now - lastDrawn >= gap) {
        lastDrawn = now;
        drewLastTick = true;
        // draw now, in this frame
        const state = get();
        if (state.internal.active) advance(now, true, state);
      }
    };

    // a new quality level brings its own picture size: back to the top of
    // the ladder
    const unsubscribeQuality = useWorld.subscribe((state, before) => {
      if (state.quality !== before.quality || state.lean !== before.lean) {
        drawing.full = null;
        chosenDpr = null;
        places.clear();
        rung = 0;
        probing = null;
        probeWait = PROBE.first;
        activity.divisor = 1;
        activity.halfRate = false;
      }
    });

    const wake = () => {
      if (!frame) frame = requestAnimationFrame(loop);
    };
    const input = () => {
      activity.lastInput = performance.now();
      wake();
    };

    activity.wake = wake;
    const events = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;
    // `capture` also catches scrolling inside a panel, which does not bubble
    for (const name of events) window.addEventListener(name, input, { passive: true, capture: true });
    window.addEventListener("resize", input);
    document.addEventListener("visibilitychange", input);
    // Anything the page changes (a new section, the roof, a goal) may
    // set something moving: draw at full rate while it gets going
    const unsubscribe = useWorld.subscribe(() => {
      activity.busyUntil = Math.max(activity.busyUntil, performance.now() + 1200);
      wake();
    });
    input();

    return () => {
      activity.wake = null;
      cancelAnimationFrame(frame);
      for (const name of events) window.removeEventListener(name, input, { capture: true });
      window.removeEventListener("resize", input);
      document.removeEventListener("visibilitychange", input);
      unsubscribe();
      unsubscribeQuality();
      unsubscribePlace();
    };
  }, [get, gl, setDpr]);

  return null;
}
