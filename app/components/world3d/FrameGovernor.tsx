"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { useWorld } from "../../lib/store";
import { activity, type Pace } from "./activity";
import { rig } from "./camera/CameraRig";

// ------------------------------------------------------------------
// Decides how often the 3D picture is redrawn, so the stadium does not
// keep a laptop's fan running while nothing on screen is changing.
//
//   full     every frame the screen can show: while the visitor moves
//            the pointer, drags, types or scrolls, and while something
//            is in motion (a camera flight, the roof, the walk-out, a
//            goal celebration)
//   ambient  for a while after that: every frame on a machine that draws
//            quickly (SMOOTH_IDLE_UNDER), otherwise 30 a second, for the
//            slow drift round the stadium and the players' idling
//   rest     nothing is drawn at all until the visitor does something.
//            Also whenever the tab is hidden.
//
// It also keeps the picture smooth on slower machines. First, dynamic
// resolution, as games do: it times how long each picture takes to draw,
// and when that is too long for a smooth frame rate it draws the picture
// a little smaller (down to RESOLUTION.min, 80%, of the full size), going back
// up when there is time to spare. On a slow laptop the graphics chip
// filling pixels was what held the frame rate down (2026-11-24): three
// quarters of the resolution drew in about 16 ms instead of 26. Timing the
// drawing, not counting frames, leaves alone laptops that cap the browser
// at 30 to save battery. Then, if the frame rate still falls under SLOW,
// it steps the quality level down: high, medium, low, and last a smaller
// picture (`lean` in the store).
//
// To change how long the stadium keeps moving when left alone, change
// REST_AFTER.
// ------------------------------------------------------------------

// ms at full rate after the visitor last did something
const FULL_FOR = 1500;
const AMBIENT_GAP = 1000 / 30;
// ...unless a picture takes less than this many ms to draw: then the idle
// motion (the drift round the stadium, the players idling, the crowd's
// sway) is drawn at the full rate too, so it glides instead of stepping.
// Slower machines keep 30 a second, to stay cool. (Ryan asked for
// smoother motion, 2026-12-01.)
const SMOOTH_IDLE_UNDER = 9;
// ms after the last input before the picture stops altogether
const REST_AFTER = { home: 45_000, section: 15_000, reducedMotion: 4_000, start: 4_000 };
// Under this many frames a second at full rate, step the quality down.
// (Some laptops cap browsers at 30 to save battery, so 30 must not count as slow.)
const SLOW = 24;
// Held to half the screen's rate when the full-rate frame rate stays under
// `below` of the screen's; let go when a picture takes under
// `releaseUnder` of a frame to draw
const HALF_RATE = { below: 0.8, releaseUnder: 0.55 };
// Dynamic resolution: the share of the full picture size, and the drawing
// times (ms a picture) that make it step down or back up
// (min was 0.7; at that size the stands looked soft, so it stops at 0.8)
const RESOLUTION = { min: 0.8, step: 0.1, slowerThan: 16, fasterThan: 8 };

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

// The dynamic resolution's state: drawing time gathered since the last
// judgement, the share of the full size now drawn, and the full size
const drawing = { ms: 0, scale: 1, full: null as number | null, recent: 12 };

export default function FrameGovernor() {
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const setDpr = useThree((s) => s.setDpr);

  // how long the drawing takes: the renderer's own draw call, timed. (On
  // most machines the browser waits for the graphics chip inside it.)
  useEffect(() => {
    const draw = gl.render;
    gl.render = function (scene, camera) {
      const start = performance.now();
      draw.call(this, scene, camera);
      const took = performance.now() - start;
      drawing.ms += took;
      // a running average of the last few dozen pictures
      drawing.recent += (took - drawing.recent) * 0.05;
    };
    return () => {
      gl.render = draw;
    };
  }, [gl]);

  // a new quality level brings its own picture size: start again from full
  useEffect(
    () =>
      useWorld.subscribe((state, before) => {
        if (state.quality !== before.quality || state.lean !== before.lean) {
          drawing.scale = 1;
          drawing.full = null;
        }
      }),
    [],
  );

  // one more picture drawn
  useFrame(() => {
    activity.frames += 1;
  });

  useEffect(() => {
    let frame = 0;
    let lastDrawn = 0;
    // For judging the frame rate. Only unbroken stretches at full rate
    // count, and not the first seconds, when the page is still loading.
    let lastFull = 0;
    let fullFrames = 0;
    let fullTime = 0;
    let slowSpells = 0;
    let judgeAfter = performance.now() + 4000;
    let framesAtStart = activity.frames;
    const fixedSize = new URLSearchParams(window.location.search).has("quality");
    // The screen's own rate, measured from the gaps between frames (there
    // is no way to ask for it), and whether the picture is held to half of
    // it: a machine that cannot keep up draws every other frame, an even 30
    // on a 60 Hz screen, rather than an uneven 35 to 45 that judders
    // (HALF_RATE; the research of 2026-12-01).
    const gaps: number[] = [];
    let lastTick = 0;
    let half = false;
    const refresh = () => {
      if (gaps.length < 20) return 1000 / 60;
      const sorted = [...gaps].sort((a, b) => a - b);
      return sorted[Math.floor(sorted.length / 2)];
    };

    const judge = (now: number) => {
      if (lastFull && now - lastFull < 250 && now > judgeAfter) {
        fullFrames += 1;
        fullTime += now - lastFull;
      }
      lastFull = now;
      if (fullTime < 2000) return;
      const rate = (fullFrames * 1000) / fullTime;
      fullFrames = 0;
      fullTime = 0;
      const drawn = activity.frames - framesAtStart;
      const perPicture = drawn > 0 ? drawing.ms / drawn : 0;
      drawing.ms = 0;
      framesAtStart = activity.frames;

      // dynamic resolution first: a smaller picture when drawing is slow,
      // back up when there is time to spare
      // (not when the address sets the quality, ?quality=: the test
      // pictures and measurements need the picture size to hold still)
      const smaller = !fixedSize && perPicture > RESOLUTION.slowerThan && drawing.scale > RESOLUTION.min + 0.001;
      const larger = !fixedSize && perPicture > 0 && perPicture < RESOLUTION.fasterThan && drawing.scale < 1;
      if (smaller || larger) {
        drawing.full ??= gl.getPixelRatio();
        drawing.scale = smaller ? Math.max(RESOLUTION.min, drawing.scale - RESOLUTION.step) : Math.min(1, drawing.scale + RESOLUTION.step);
        setDpr(drawing.full * drawing.scale);
        // a new picture size stutters for a moment; do not count that
        judgeAfter = now + 3000;
        slowSpells = 0;
        return;
      }

      // held to half the screen's rate when it cannot keep up with it; let
      // go once drawing is comfortably quick again
      const interval = refresh();
      if (!half && rate < (1000 / interval) * HALF_RATE.below && rate >= SLOW) half = true;
      else if (half && perPicture > 0 && perPicture < interval * HALF_RATE.releaseUnder) half = false;
      activity.halfRate = half;

      slowSpells = rate < SLOW ? slowSpells + 1 : 0;
      if (slowSpells < 2) return;
      slowSpells = 0;
      const { quality, lean, setQuality, setLean } = useWorld.getState();
      if (quality === "low") {
        if (lean) return;
        setLean(true);
      } else setQuality(quality === "high" ? "medium" : "low");
      // changing level makes the picture stutter for a moment; do not count that
      judgeAfter = now + 4000;
    };

    const loop = (now: number) => {
      frame = 0;
      const pace = paceNow(now);
      activity.pace = pace;
      if (pace === "rest") {
        // stop altogether: nothing runs until `wake` is called
        lastFull = 0;
        lastTick = 0;
        return;
      }
      if (pace === "full") judge(now);
      else lastFull = 0;
      // the gaps between frames, for the screen's rate
      if (lastTick && now - lastTick < 100) {
        gaps.push(now - lastTick);
        if (gaps.length > 90) gaps.shift();
      }
      lastTick = now;
      const ambientGap = drawing.recent < SMOOTH_IDLE_UNDER ? 0 : AMBIENT_GAP - 1;
      const gap = pace === "full" ? (half ? refresh() * 2 - 3 : 0) : Math.max(ambientGap, half ? refresh() * 2 - 3 : 0);
      if (now - lastDrawn >= gap) {
        lastDrawn = now;
        invalidate();
      }
      frame = requestAnimationFrame(loop);
    };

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
    };
  }, [invalidate, gl, setDpr]);

  return null;
}
