"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { PerspectiveCamera, PointLight, type Group, type HemisphereLight, type Material, type Object3D, type Texture, type WebGLRenderer } from "three";
import { useWorld } from "../../../lib/store";
import { ROOM_ORIGIN, sceneOf, type SceneId } from "../spots";
import { activity } from "../activity";
import { asDrawn, caughtUp, compileFor, rehearsalTarget, ROOM_LAMPS, roomLight, roomRig, shadersReady, warmth } from "../warm";
import DressingRoom from "./DressingRoom";
import PressRoom from "./PressRoom";
import TicketOffice from "./TicketOffice";
import TrophyRoom from "./TrophyRoom";

// The rooms inside the stadium. Each is built at its own far-away
// origin (spots.ts), hidden, either when the view starts to cut to it or
// ahead of time while the picture stands still (below). Once built it
// stays, hidden while the visitor is elsewhere.
//
// A room has many kinds of surface, and the graphics chip needs a program
// (a shader) for each. Compiled on the spot the first time the room is
// drawn, they froze the page for over three seconds (2026-12-01). So a
// room is built with its surfaces hidden, its shaders are compiled in the
// background (compileFor in warm.ts, which uses the browser's parallel
// compiling), its pictures are sent to the graphics chip a few at a time,
// and, once it is to be seen, its surfaces are shown a few shaders' worth
// at a time behind the curtain. The curtain stays drawn until it is ready
// (`warming` in the store; WorldShell.tsx). A visit to a room already got
// ready needs none of this: the curtain opens at once.
//
// Compiling is the slow part: this laptop's graphics chip compiles a
// room's shader in about a tenth of a second, largely one after another,
// and while it does it draws the stadium at half rate (2026-12-02). Hence
// two things. Every room is lit alike (lightAlike below), so the rooms
// share their shaders and only the first room visited compiles many. And
// rooms not yet visited are built ahead and got ready a little at a time,
// but only while the picture stands still (the start screen, or the
// picture resting), when a slower picture is not seen.

type RoomId = Exclude<SceneId, "bowl">;

// ms of picture uploads to the graphics chip in one frame (behind the
// curtain, so a slow frame is not seen)
const TEXTURE_BUDGET = 24;
// The reveal's batches of kinds of surface: doubled after a quick step
// (ms, two frames), halved after a slow one, never more than `most`
const REVEAL = { quick: 60, slow: 150, most: 32 };
// ms after which a room being shown is shown however far its getting
// ready has got (the curtain waits for it, WorldShell.tsx)
const SHOW_ANYWAY_AFTER = 4000;
// whole pictures of a room drawn behind the curtain before it opens
const SETTLE_FRAMES = 3;
// the longest the curtain waits for the graphics chip to catch up, in ms
const CATCH_UP_MAX = 1500;
// A room built ahead is got ready in steps, while the picture is still:
// `shaders` new shaders on their way at a time (a visitor who moves just
// then sees the stadium at half rate until they are done, a tenth of a
// second or two), and `ms` of the page's own work a step
const AHEAD = { shaders: 2, ms: 8 };
// A room built ahead is also drawn once, out of sight (rehearse, below), on
// a layer nothing else uses, seen by a camera that sees only that layer
const REHEARSAL = 31;
const rehearsalEye = new PerspectiveCamera();
rehearsalEye.layers.set(REHEARSAL);

const ROOMS: { id: RoomId; Room: () => React.ReactNode }[] = [
  { id: "dressing", Room: DressingRoom },
  { id: "trophy", Room: TrophyRoom },
  { id: "press", Room: PressRoom },
  { id: "tickets", Room: TicketOffice },
];

// Whether the picture stands still, so that work for later goes unseen:
// on the start screen (the camera stands in the tunnel) or while it rests
// (nothing is drawn: FrameGovernor.tsx); with the stadium's own shaders
// ready first (World3D.tsx, WarmUp) and no cut to a room on its way
function still() {
  const state = useWorld.getState();
  if (!state.worldReady || !warmth.stadium || state.curtain || state.show || state.upcoming) return false;
  const atStart = !state.introDone && !state.introStarted;
  return atStart || activity.pace === "rest";
}

export default function Rooms({ children }: { children?: (room: RoomId) => React.ReactNode }) {
  const scene = useWorld((s) => sceneOf(s.section));
  const upcoming = useWorld((s) => (s.upcoming ? sceneOf(s.upcoming) : null));
  const quality = useWorld((s) => s.quality);
  // A room, once built, stays built, hidden while the visitor is elsewhere:
  // its shaders and pictures stay ready, and the next visit needs no
  // getting ready behind the curtain. (Built afresh each time, a second
  // visit kept the curtain drawn for two seconds, 2026-12-02.) A room is
  // built when the view starts to cut to it, while the curtain closes, if
  // it was not built ahead.
  const [built, setBuilt] = useState<RoomId[]>([]);
  const wanted = [scene, upcoming].filter((id): id is RoomId => !!id && id !== "bowl" && !built.includes(id));
  if (wanted.length > 0) setBuilt((list) => [...list, ...wanted.filter((id) => !list.includes(id))]);

  // Built ahead: while the picture stands still (still() above), the next
  // room not yet built is built, hidden, once the last one built is ready.
  // React builds it in small slices (a transition), as the page's own work
  // of building a room took 0.1 to 0.35 s at a stretch (2026-12-02); then
  // the room gets itself ready in steps (Warmed below). Not on phones,
  // which have no rooms.
  const [ready, setReady] = useState<RoomId[]>([]);
  const onReady = useCallback((id: RoomId) => setReady((list) => (list.includes(id) ? list : [...list, id])), []);
  useEffect(() => {
    if (quality === "low" || built.some((id) => !ready.includes(id))) return;
    const next = ROOMS.find(({ id }) => !built.includes(id))?.id;
    if (!next) return;
    let timer = 0;
    const check = () => {
      if (still()) startTransition(() => setBuilt((list) => (list.includes(next) ? list : [...list, next])));
      else timer = window.setTimeout(check, 400);
    };
    timer = window.setTimeout(check, 400);
    return () => window.clearTimeout(timer);
  }, [built, ready, quality]);

  return (
    <>
      {ROOMS.map(({ id, Room }) =>
        built.includes(id) ? (
          <Warmed key={id} id={id} position={ROOM_ORIGIN[id]} shown={scene === id} onReady={onReady}>
            <Room />
            {children?.(id)}
          </Warmed>
        ) : null,
      )}
    </>
  );
}

// a hidden room's stand-in for three.js's per-frame placing of its parts
const holdStill: Object3D["updateMatrixWorld"] = () => {};

// a room's parts grouped by the shader each is drawn with (compiling has
// given each material its own, `currentProgram`)
function byShader(gl: WebGLRenderer, parts: Object3D[]) {
  const groups = new Map<unknown, Object3D[]>();
  for (const node of parts) {
    const material = (node as { material?: Material | Material[] }).material;
    const first = Array.isArray(material) ? material[0] : material;
    const key = first ? ((gl.properties.get(first) as { currentProgram?: unknown }).currentProgram ?? first) : node;
    groups.set(key, [...(groups.get(key) ?? []), node]);
  }
  return [...groups.values()];
}

// the shader a part is drawn with, once compiled
function shaderOf(gl: WebGLRenderer, node: Object3D) {
  const material = (node as { material?: Material | Material[] }).material;
  const first = Array.isArray(material) ? material[0] : material;
  return first ? (gl.properties.get(first) as { currentProgram?: { isReady(): boolean } }).currentProgram : undefined;
}

// whether any of a part's materials has no shader yet
function uncompiled(gl: WebGLRenderer, node: Object3D) {
  const material = (node as { material?: Material | Material[] }).material;
  const list = Array.isArray(material) ? material : material ? [material] : [];
  return list.some((m) => !(gl.properties.get(m) as { currentProgram?: unknown }).currentProgram);
}

// the pictures on a room's surfaces not yet on the graphics chip
function texturesToSend(gl: WebGLRenderer, room: Object3D) {
  const textures = new Set<Texture>();
  room.traverse((node) => {
    const material = (node as { material?: Material | Material[] }).material;
    for (const m of Array.isArray(material) ? material : material ? [material] : []) {
      for (const value of Object.values(m)) if ((value as Texture)?.isTexture && (value as Texture).image) textures.add(value as Texture);
    }
  });
  return [...textures].filter((texture) => !(gl.properties.get(texture) as { __webglInit?: boolean }).__webglInit);
}

// A room's group. Its surfaces are hidden until its shaders are compiled
// and its pictures are on the graphics chip, then shown a few shaders'
// worth at a time behind the curtain (see the note at the top).
function Warmed({ id, position, shown, onReady, children }: { id: RoomId; position: [number, number, number]; shown: boolean; onReady: (id: RoomId) => void; children: React.ReactNode }) {
  const group = useRef<Group>(null);
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  // whether it is shown now, and what to do when it next is (for the
  // getting ready below, which runs on from when it was built)
  const shownNow = useRef(shown);
  const whenShown = useRef<(() => void) | null>(null);
  // hides the parts that have arrived since it was built (below)
  const hideArrivals = useRef<(() => void) | null>(null);

  // Hidden while the visitor is elsewhere: not drawn, its lamps not lighting
  // anything, and out of reach of clicks (three.js aims clicks at hidden
  // things too, and a click in the stadium could reach a room far behind
  // the stand): taken off every layer until it is shown again
  useLayoutEffect(() => {
    shownNow.current = shown;
    const room = group.current;
    if (room) hide(room, !shown);
    if (shown && whenShown.current) {
      const then = whenShown.current;
      whenShown.current = null;
      then();
    }
  }, [shown]);

  // Shown before it is ready, the parts that arrive late (number 8 and the
  // people, once their pictures have loaded) are hidden before they are
  // drawn, to be got ready with the rest. Drawn as they came, their shaders
  // were compiled on the spot, one after another, and held the curtain
  // drawn for up to 1.2 s more (2026-12-02).
  useFrame(() => {
    if (shownNow.current) hideArrivals.current?.();
  });

  useEffect(() => {
    const room = group.current;
    if (!room) return;
    let done = false;
    const setWarming = useWorld.getState().setWarming;
    const spares = lightAlike(room);
    // Every surface hidden, keeping the lights (the shaders depend on
    // them), and any that arrives later too, until it is got ready and
    // shown (`waiting`)
    const waiting = new Set<Object3D>();
    const shownParts = new Set<Object3D>();
    let arrivals = 0;
    const hideSurfaces = () =>
      room.traverse((node) => {
        if ((node as { isMesh?: boolean }).isMesh && node.visible && !shownParts.has(node)) {
          node.visible = false;
          if (!waiting.has(node)) arrivals++;
          waiting.add(node);
        }
      });
    hideSurfaces();
    hideArrivals.current = hideSurfaces;
    // how long each step took (for measuring: __activity.lastWarm)
    const began = performance.now();
    const warm = { ahead: false, compileMs: 0, textures: 0, textureMs: 0, groups: 0, revealMs: 0, shownMs: 0, shadersBefore: 0, shadersAfter: 0 };
    let shownAt = 0;
    if (shownNow.current) activity.lastWarm = warm;
    let fallback = 0;
    const show = () => {
      if (done) return;
      done = true;
      hideArrivals.current = null;
      if (shownAt) warm.shownMs = Math.round(performance.now() - shownAt);
      warm.shadersAfter = gl.info.programs?.length ?? 0;
      window.clearTimeout(fallback);
      for (const node of waiting) node.visible = true;
      if (shownNow.current) setWarming(false);
      invalidate();
    };
    // Once it is to be seen, the curtain waits for it (WorldShell.tsx), but
    // never long: after SHOW_ANYWAY_AFTER it is shown however far it has got
    const onShown = () => {
      if (done) return;
      shownAt = performance.now();
      setWarming(true);
      fallback = window.setTimeout(show, SHOW_ANYWAY_AFTER);
    };
    if (shownNow.current) onShown();
    else whenShown.current = onShown;
    const untilShown = () =>
      shownNow.current
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            const before = whenShown.current;
            whenShown.current = () => {
              before?.();
              resolve();
            };
          });
    const nextFrame = () => new Promise((r) => requestAnimationFrame(r));
    // whether the visitor is on their way to it, or in it
    const wanted = () => {
      const upcoming = useWorld.getState().upcoming;
      return shownNow.current || (!!upcoming && sceneOf(upcoming) === id);
    };
    // Not shown yet, it gets ready only while the curtain is drawn, so the
    // stadium never stutters for it (a cut called off part way waits for
    // the next); shown, it hurries
    const quiet = async () => {
      while (!shownNow.current && !useWorld.getState().curtain && !done) await nextFrame();
    };
    // Built ahead: waits for a moment when the picture stands still. False
    // if the room is wanted now instead (it hurries then), or gone.
    const whenStill = async () => {
      await nextFrame();
      while (!done && !wanted() && !still()) await nextFrame();
      return !done && !wanted();
    };

    // Its shaders compiled and its pictures sent to the graphics chip
    const prepare = async () => {
      // compiled as it will be drawn: shown, with its lamps lit (hidden for
      // the moment of the call only; nothing is drawn in between), and with
      // a stand-in for the rooms' own reflected light (warm.ts), which may
      // not be in place yet
      const wasHidden = !room.visible;
      if (wasHidden) hide(room, false);
      const ready = compileFor(gl, room, camera, scene, roomLight());
      if (wasHidden && !shownNow.current) hide(room, true);
      await ready;
      // Its pictures sent to the graphics chip, a few milliseconds' worth
      // a frame (TEXTURE_BUDGET). Most are already there (shared with the
      // stadium, or from an earlier visit): those are skipped. (One a
      // frame, as it was, took two seconds and more of black curtain for
      // a room's 120 to 160 pictures, 2026-12-01.)
      const pending = texturesToSend(gl, room);
      warm.textures += pending.length;
      for (let i = 0; i < pending.length; ) {
        await nextFrame();
        await quiet();
        if (done) return;
        const start = performance.now();
        do gl.initTexture(pending[i++]);
        while (i < pending.length && performance.now() - start < TEXTURE_BUDGET);
      }
    };

    // Built ahead, the same a step at a time, and only while the picture
    // stands still: its parts compiled one by one with a stand-in for its
    // lighting (roomRig in warm.ts; every room is lit alike), a few new
    // shaders at a time (AHEAD), then its pictures. Parts that arrive
    // meanwhile (number 8, once his shirt is printed) are compiled after.
    // True when it is all done.
    const prepareAhead = async () => {
      const rig = roomRig(scene);
      for (let round = 0; round < 3; round++) {
        const parts: Object3D[] = [];
        room.traverse((node) => {
          if (uncompiled(gl, node)) parts.push(node);
        });
        if (parts.length === 0) break;
        for (let i = 0; i < parts.length; ) {
          if (!(await whenStill())) return false;
          const start = performance.now();
          const made = gl.info.programs?.length ?? 0;
          const materials = new Set<Material>();
          asDrawn(gl, () => {
            do for (const material of gl.compile(parts[i++], camera, rig)) materials.add(material);
            while (i < parts.length && (gl.info.programs?.length ?? 0) - made < AHEAD.shaders && performance.now() - start < AHEAD.ms);
          });
          await shadersReady(gl, materials);
        }
      }
      const pending = texturesToSend(gl, room);
      for (let i = 0; i < pending.length; ) {
        if (!(await whenStill())) return false;
        const start = performance.now();
        do gl.initTexture(pending[i++]);
        while (i < pending.length && performance.now() - start < AHEAD.ms);
      }
      return true;
    };

    // Built ahead, its surfaces are then drawn once, a few shaders' worth at
    // a time and only while the picture stands still, into a one-pixel
    // picture nobody sees (rehearsalTarget in warm.ts). The browser on
    // Windows finishes a shader only when it is first really drawn, and the
    // first room shown kept the curtain drawn a second longer for it, its
    // shaders compiled but never yet drawn (2026-12-02). Drawn on a layer of
    // their own, the room's lamps with them, so that none of the stadium is
    // drawn or lights them; and with the stand-in for the rooms' reflected
    // light, as compiled.
    const drawAhead = (parts: Object3D[]) => {
      const layers = new Map<Object3D, number>();
      room.traverse((node) => {
        layers.set(node, node.layers.mask);
        node.layers.set(REHEARSAL);
      });
      const culled = parts.filter((node) => node.frustumCulled);
      for (const node of parts) {
        node.visible = true;
        node.frustumCulled = false;
      }
      const wasVisible = room.visible;
      const environment = scene.environment;
      const target = gl.getRenderTarget();
      room.visible = true;
      scene.environment = roomLight();
      gl.setRenderTarget(rehearsalTarget(gl));
      try {
        gl.render(scene, rehearsalEye);
      } finally {
        gl.setRenderTarget(target);
        scene.environment = environment;
        room.visible = wasVisible;
        for (const node of parts) node.visible = false;
        for (const node of culled) node.frustumCulled = true;
        for (const [node, mask] of layers) node.layers.mask = mask;
      }
    };
    const rehearse = async () => {
      hideSurfaces();
      const groups = byShader(gl, [...waiting]);
      for (let g = 0; g < groups.length; g += AHEAD.shaders) {
        if (!(await whenStill())) return false;
        const now = groups.slice(g, g + AHEAD.shaders);
        drawAhead(now.flat());
        for (const group of now) drawn.add(shaderOf(gl, group[0]));
        // and the graphics chip done with them before the next few
        await caughtUp(gl, CATCH_UP_MAX, () => !done);
      }
      return !done;
    };

    // Behind the curtain, while its shaders compile, each kind of surface
    // whose shader is ready is drawn once out of sight (drawAhead), a few
    // a frame, and parts that arrive meanwhile are compiled at once. The
    // browser on Windows finishes some shaders only at their first draw,
    // on a thread of its own; this way that goes on alongside the
    // compiling of the rest, not after it. Number 8's needed it most: his
    // bones come in a form the first-compiled shader cannot read, and
    // finished after all the rest, his kept the first room's curtain drawn
    // half a second to a second longer (2026-12-02).
    const drawn = new Set<unknown>();
    let alongside = true;
    const drawAsReady = async () => {
      const rig = roomRig(scene);
      while (alongside && !done) {
        await nextFrame();
        if (!alongside || done) break;
        // (only behind the curtain: a cut called off part way leaves the
        // room built, and the visitor in the stadium)
        if (!shownNow.current && !useWorld.getState().curtain) continue;
        hideSurfaces();
        const late: Object3D[] = [];
        room.traverse((node) => {
          if (uncompiled(gl, node)) late.push(node);
        });
        if (late.length > 0) asDrawn(gl, () => late.forEach((node) => gl.compile(node, camera, rig)));
        const ready = byShader(gl, [...waiting]).filter((group) => {
          const shader = shaderOf(gl, group[0]);
          return !!shader && !drawn.has(shader) && shader.isReady();
        });
        const now = ready.slice(0, AHEAD.shaders * 2);
        if (now.length === 0) continue;
        drawAhead(now.flat());
        for (const group of now) drawn.add(shaderOf(gl, group[0]));
      }
    };

    // Shown a few shaders' worth of surfaces at a time, still behind the
    // curtain. On Windows the browser finishes each shader only when it
    // is first really drawn; all at once, that froze the page for over a
    // second. Grouped by shader (byShader): the dressing room has some six hundred
    // materials but only a few dozen shaders. The batch grows while the
    // frames stay quick and shrinks when one is slow, so a room is ready
    // in as few frames as it can be. Drawn whether in view or not, so
    // turning later costs nothing.
    const reveal = async (parts: Object3D[]) => {
      const groups = byShader(gl, parts);
      warm.groups += groups.length;
      const culled: Object3D[] = [];
      let batch = 2;
      for (let g = 0; g < groups.length && !done; ) {
        const start = performance.now();
        for (const group of groups.slice(g, g + batch)) {
          for (const node of group) {
            node.visible = true;
            shownParts.add(node);
            waiting.delete(node);
            if (node.frustumCulled) {
              node.frustumCulled = false;
              culled.push(node);
            }
          }
        }
        g += batch;
        invalidate();
        // two frames: the one that draws them, and one to be sure it has
        await nextFrame();
        await nextFrame();
        const took = performance.now() - start;
        batch = took < REVEAL.quick ? Math.min(REVEAL.most, batch * 2) : took > REVEAL.slow ? Math.max(1, Math.floor(batch / 2)) : batch;
      }
      for (const node of culled) node.frustumCulled = true;
    };

    (async () => {
      // Built ahead, before anyone asked for it: got ready a step at a time
      // while the picture stands still. If the visitor heads for it first,
      // the rest is done at once behind the curtain, as for any room.
      if (!wanted()) {
        warm.ahead = true;
        if ((await prepareAhead()) && (await rehearse())) {
          warm.compileMs = Math.round(performance.now() - began);
          onReady(id);
        }
        if (done) return;
      }
      await quiet();
      if (done) return;
      void drawAsReady();
      await prepare();
      if (done) return;
      if (!warm.compileMs) warm.compileMs = Math.round(performance.now() - began);
      onReady(id);
      // ready as far as it can be without being drawn: the rest waits until
      // it is shown
      await untilShown();
      if (done) return;
      activity.lastWarm = warm;
      // what arrived since it was built is hidden and got ready too (quick
      // for the rest, whose shaders and pictures are ready)
      const lateFrom = performance.now();
      hideSurfaces();
      await prepare();
      if (done) return;
      warm.textureMs = Math.round(performance.now() - lateFrom);
      alongside = false;
      warm.shadersBefore = gl.info.programs?.length ?? 0;
      const revealFrom = performance.now();
      // shown, and anything arriving meanwhile got ready and shown after
      for (let round = 0; round < 4 && waiting.size > 0 && !done; round++) {
        const seen = arrivals;
        await reveal([...waiting]);
        if (arrivals === seen) break;
        await prepare();
      }
      // and a few whole pictures of the room as it will be seen, still
      // behind the curtain: the graphics driver finishes some shaders only
      // on their first draw in place (the dressing room's floor froze the
      // first picture after the curtain for a third of a second, 2026-12-02)
      for (let i = 0; i < SETTLE_FRAMES && !done; i++) {
        invalidate();
        await nextFrame();
      }
      // Then, still behind the curtain, until the graphics chip has caught
      // up with all of it: its driver finishes some shaders and pictures in
      // a process of its own, and the first pictures after the curtain
      // waited for it (pauses of 50 to 200 ms, 2026-12-02). A fence put in
      // its queue says when everything before it is done.
      const context = gl.getContext() as WebGL2RenderingContext;
      const fence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
      context.flush();
      const waitFrom = performance.now();
      while (fence && !done && performance.now() - waitFrom < CATCH_UP_MAX && context.getSyncParameter(fence, context.SYNC_STATUS) !== context.SIGNALED) {
        invalidate();
        await nextFrame();
      }
      if (fence) context.deleteSync(fence);
      warm.revealMs = Math.round(performance.now() - revealFrom);
      show();
    })().catch(show);
    return () => {
      whenShown.current = null;
      show();
      room.remove(...spares);
    };
  }, [id, gl, camera, scene, invalidate, onReady]);

  // hidden from the very first picture (its lamps would light the stadium's
  // shaders otherwise), until shown
  return (
    <group ref={group} position={position} visible={shown}>
      {children}
    </group>
  );
}

// Every room is lit alike: one sky lamp (a hemisphere light) and
// ROOM_LAMPS lamps (point lights; warm.ts). three.js builds each shader
// for the number of lamps lighting it, so rooms lit alike share their
// shaders: lit as each was, two to six lamps, the four rooms needed 85
// shaders; lit alike, under 30, number 8's among them, made once for every
// room (2026-12-02). A room with fewer lamps is given spare ones, unlit.
// (A lamp must never be hidden or shown, nor sit in a group that is: each
// such change compiles every shader in the room again.)
function lightAlike(room: Object3D) {
  let lamps = 0;
  let skies = 0;
  room.traverse((node) => {
    if ((node as PointLight).isPointLight) {
      lamps++;
      if (process.env.NODE_ENV !== "production") {
        for (let up: Object3D | null = node; up && up !== room; up = up.parent) if (!up.visible) console.warn("A room's lamp is hidden; keep it shown, unlit (Rooms.tsx, lightAlike)", node);
      }
    }
    if ((node as HemisphereLight).isHemisphereLight) skies++;
  });
  if (process.env.NODE_ENV !== "production" && (lamps > ROOM_LAMPS || skies !== 1)) {
    console.warn(`A room has ${lamps} lamps and ${skies} sky lamps: each needs one sky lamp and at most ${ROOM_LAMPS} lamps (warm.ts, ROOM_LAMPS)`);
  }
  const spares: PointLight[] = [];
  for (let i = lamps; i < ROOM_LAMPS; i++) spares.push(new PointLight("#000000", 0));
  if (spares.length > 0) room.add(...spares);
  return spares;
}

// Hides a room, or shows it again: not drawn and off every layer (so out of
// reach of clicks and its lamps out of the lighting), and its thousand or
// so parts skipped by the work three.js does on every object every frame,
// hidden or not (four rooms kept that way took the stadium from 60 pictures
// a second to 45 on a laptop, 2026-12-02)
function hide(room: Object3D, hidden: boolean) {
  room.visible = !hidden;
  // (left out when the whole scene is compiled: warm.ts)
  room.userData.hiddenRoom = hidden;
  if (hidden) room.updateMatrixWorld = holdStill;
  else if (room.updateMatrixWorld === holdStill) {
    // back to three.js's own, and everything inside put in place at once
    delete (room as { updateMatrixWorld?: unknown }).updateMatrixWorld;
    room.updateMatrixWorld(true);
  }
  room.traverse((node) => {
    const kept = node.userData.layersWhenShown as number | undefined;
    if (!hidden && kept !== undefined) {
      node.layers.mask = kept;
      delete node.userData.layersWhenShown;
    } else if (hidden && kept === undefined) {
      node.userData.layersWhenShown = node.layers.mask;
      node.layers.disableAll();
    }
  });
}
