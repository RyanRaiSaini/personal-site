"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Group, Material, Object3D, Texture } from "three";
import { useWorld } from "../../../lib/store";
import { ROOM_ORIGIN, sceneOf, type SceneId } from "../spots";
import { activity } from "../activity";
import { compileFor, roomLight } from "../warm";
import DressingRoom from "./DressingRoom";
import PressRoom from "./PressRoom";
import TicketOffice from "./TicketOffice";
import TrophyRoom from "./TrophyRoom";

// The rooms inside the stadium. Each is built at its own far-away
// origin (spots.ts) when the view starts to cut to it. Once built it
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

const ROOMS: { id: RoomId; Room: () => React.ReactNode }[] = [
  { id: "dressing", Room: DressingRoom },
  { id: "trophy", Room: TrophyRoom },
  { id: "press", Room: PressRoom },
  { id: "tickets", Room: TicketOffice },
];

export default function Rooms({ children }: { children?: (room: RoomId) => React.ReactNode }) {
  const scene = useWorld((s) => sceneOf(s.section));
  const upcoming = useWorld((s) => (s.upcoming ? sceneOf(s.upcoming) : null));
  // A room, once built, stays built, hidden while the visitor is elsewhere:
  // its shaders and pictures stay ready, and the next visit needs no
  // getting ready behind the curtain. (Built afresh each time, a second
  // visit kept the curtain drawn for two seconds, 2026-12-02.) A room is
  // built when the view starts to cut to it, while the curtain closes.
  // (Building rooms ahead while the picture rested was tried: each took
  // the page away for 0.1 to 0.4 s at a time, a freeze if the visitor
  // moved just then.)
  const [built, setBuilt] = useState<RoomId[]>([]);
  const wanted = [scene, upcoming].filter((id): id is RoomId => !!id && id !== "bowl" && !built.includes(id));
  if (wanted.length > 0) setBuilt([...built, ...wanted]);
  return (
    <>
      {ROOMS.map(({ id, Room }) =>
        built.includes(id) ? (
          <Warmed key={id} position={ROOM_ORIGIN[id]} shown={scene === id}>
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


// A room's group. Its surfaces are hidden until its shaders are compiled
// and its pictures are on the graphics chip, then shown a few shaders'
// worth at a time behind the curtain (see the note at the top).
function Warmed({ position, shown, children }: { position: [number, number, number]; shown: boolean; children: React.ReactNode }) {
  const group = useRef<Group>(null);
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  // whether it is shown now, and what to do when it next is (for the
  // getting ready below, which runs on from when it was built)
  const shownNow = useRef(shown);
  const whenShown = useRef<(() => void) | null>(null);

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

  useEffect(() => {
    const room = group.current;
    if (!room) return;
    let done = false;
    const setWarming = useWorld.getState().setWarming;
    // hide every surface, keeping the lights: the shaders depend on them.
    // (Again just before it is shown: some parts arrive after it is built,
    // number 8 and the people, once their pictures have loaded.)
    const hidden: Object3D[] = [];
    const hideSurfaces = () =>
      room.traverse((node) => {
        if ((node as { isMesh?: boolean }).isMesh && node.visible) {
          node.visible = false;
          hidden.push(node);
        }
      });
    hideSurfaces();
    // how long each step took (for measuring: __activity.lastWarm)
    const began = performance.now();
    const warm = { compileMs: 0, textures: 0, textureMs: 0, groups: 0, revealMs: 0, shownMs: 0, shadersBefore: 0, shadersAfter: 0 };
    let shownAt = 0;
    if (shownNow.current) activity.lastWarm = warm;
    let fallback = 0;
    const show = () => {
      if (done) return;
      done = true;
      if (shownAt) warm.shownMs = Math.round(performance.now() - shownAt);
      warm.shadersAfter = gl.info.programs?.length ?? 0;
      window.clearTimeout(fallback);
      for (const node of hidden) node.visible = true;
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
    // Not shown yet, it gets ready only while the curtain is drawn, so the
    // stadium never stutters for it (a cut called off part way waits for
    // the next); shown, it hurries
    const quiet = async () => {
      while (!shownNow.current && !useWorld.getState().curtain && !done) await nextFrame();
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
      const textures = new Set<Texture>();
      room.traverse((node) => {
        const material = (node as { material?: Material | Material[] }).material;
        for (const m of Array.isArray(material) ? material : material ? [material] : []) {
          for (const value of Object.values(m)) if ((value as Texture)?.isTexture && (value as Texture).image) textures.add(value as Texture);
        }
      });
      const pending = [...textures].filter((texture) => !(gl.properties.get(texture) as { __webglInit?: boolean }).__webglInit);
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

    (async () => {
      await quiet();
      if (done) return;
      await prepare();
      if (done) return;
      warm.compileMs = Math.round(performance.now() - began);
      // ready as far as it can be without being drawn: the rest waits until
      // it is shown
      await untilShown();
      if (done) return;
      activity.lastWarm = warm;
      // what arrived since it was built: hidden and got ready too (quick
      // for the rest, whose shaders and pictures are ready)
      const lateFrom = performance.now();
      hideSurfaces();
      await prepare();
      if (done) return;
      warm.textureMs = Math.round(performance.now() - lateFrom);
      // Then shown a few shaders' worth of surfaces at a time, still behind
      // the curtain. On Windows the browser finishes each shader only when
      // it is first really drawn; all at once, that froze the page for over
      // a second. Grouped by shader (compiling has given each material its
      // own, `currentProgram`): the dressing room has some six hundred
      // materials but only a few dozen shaders. The batch grows while the
      // frames stay quick and shrinks when one is slow, so a room is ready
      // in as few frames as it can be. Drawn whether in view or not, so
      // turning later costs nothing.
      const byShader = new Map<unknown, Object3D[]>();
      for (const node of hidden) {
        const material = (node as { material?: Material | Material[] }).material;
        const first = Array.isArray(material) ? material[0] : material;
        const key = first ? ((gl.properties.get(first) as { currentProgram?: unknown }).currentProgram ?? first) : node;
        byShader.set(key, [...(byShader.get(key) ?? []), node]);
      }
      const groups = [...byShader.values()];
      warm.shadersBefore = gl.info.programs?.length ?? 0;
      const revealFrom = performance.now();
      warm.groups = groups.length;
      const culled: Object3D[] = [];
      let batch = 2;
      for (let g = 0; g < groups.length && !done; ) {
        const start = performance.now();
        for (const group of groups.slice(g, g + batch)) {
          for (const node of group) {
            node.visible = true;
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
    };
  }, [gl, camera, scene, invalidate]);

  // hidden from the very first picture (its lamps would light the stadium's
  // shaders otherwise), until shown
  return (
    <group ref={group} position={position} visible={shown}>
      {children}
    </group>
  );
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
