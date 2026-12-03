"use client";

import { Environment, Lightformer, useProgress } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { memo, Suspense, useEffect, useState } from "react";
import { CustomToneMapping, type Material, type Texture } from "three";
import { useWorld } from "../../lib/store";
import AtmosphereDriver from "./atmosphere/AtmosphereDriver";
import { SKY_FILES, SKY_TURN } from "./atmosphere/daylight";
import Effects from "./atmosphere/Effects";
// fills in three.js's custom tone mapping with the broadcast grade
import "./atmosphere/grade";
import Bowl, { stadium } from "./Bowl";
import { preloadPeople } from "./rooms/clerk";
import { preloadSurfaces } from "./rooms/surfaces";
import { compileFor, ROOM_LIGHT_SIZE, warmth } from "./warm";
import CameraRig from "./camera/CameraRig";
import Intro from "./camera/Intro";
import Fireworks from "./eggs/Fireworks";
import FrameGovernor from "./FrameGovernor";
import Hotspots from "./Hotspots";
import RoomSaini from "./players/RoomSaini";
import Rooms from "./rooms/Rooms";
import { ORBIT, sceneOf } from "./spots";

// The 3D world: one canvas behind every page. The camera, the stadium
// and the rooms all live here. What it shows follows the shared store
// (app/lib/store.ts), which follows the address bar.

// Lets the camera be placed from the browser console while building:
//   __look(x, y, z, targetX, targetY, targetZ, fov)   then   __look() to let go
function DevTools() {
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    w.__look = async (x?: number, y?: number, z?: number, tx = 0, ty = 0, tz = 0, fov = 50) => {
      const { rig } = await import("./camera/CameraRig");
      rig.override = x === undefined || y === undefined || z === undefined ? null : { position: [x, y, z], target: [tx, ty, tz], fov };
      rig.overrideStiffness = 60;
      rig.snapOverride = true;
      // the picture may be resting: wake it so the new view is drawn
      const { activity } = await import("./activity");
      activity.lastInput = performance.now();
      activity.wake?.();
    };
    w.__camera = camera;
    w.__scene = scene;
    w.__gl = gl;
  }, [camera, scene, gl]);
  return null;
}

// Once the stadium is up and the page is idle, compiles the shaders of
// everything in it that has not been drawn yet (the goal smoke, the night
// beams, what only some places show) and sends their pictures to the
// graphics chip, one at a time. Otherwise each is prepared on the spot
// the first time it appears, and the picture hitches (70 to 120 ms when
// flying to some places, measured 2026-12-01).
function WarmUp() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const ready = useWorld((s) => s.worldReady);
  useEffect(() => {
    if (!ready) return;
    let stopped = false;
    // when the browser has nothing else to do (Safari has no requestIdleCallback)
    const idle = (fn: () => void) => {
      if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(fn, { timeout: 4000 });
      else setTimeout(fn, 1500);
    };
    const start = window.setTimeout(() => {
      idle(() => {
        if (stopped) return;
        // the rooms' pictures too, fetched and decoded now rather than when
        // a room is first opened (not on phones, which have no rooms)
        if (useWorld.getState().quality !== "low") {
          preloadSurfaces();
          preloadPeople();
        }
        compileFor(gl, scene, camera, scene)
          .then(() => {
            // (the rooms can now be got ready ahead: rooms/Rooms.tsx)
            warmth.stadium = true;
            // then the pictures, one per idle moment
            const textures = new Set<Texture>();
            scene.traverse((node) => {
              const material = (node as { material?: Material | Material[] }).material;
              for (const m of Array.isArray(material) ? material : material ? [material] : []) {
                for (const value of Object.values(m)) if ((value as Texture)?.isTexture) textures.add(value as Texture);
              }
            });
            const queue = [...textures];
            const next = () => {
              if (stopped || !queue.length) return;
              gl.initTexture(queue.shift()!);
              idle(next);
            };
            idle(next);
          })
          .catch(() => undefined);
      });
    }, 2500);
    return () => {
      stopped = true;
      window.clearTimeout(start);
    };
  }, [ready, gl, scene, camera]);
  return null;
}

// Tells the page when the first frames have been drawn. Out in the
// bowl that means waiting for the stadium model to arrive; the rooms
// are drawn in code and need no download.
function Ready() {
  const setWorldReady = useWorld((s) => s.setWorldReady);
  useEffect(() => {
    let frames = 0;
    let id = 0;
    const tick = () => {
      const waiting = sceneOf(useWorld.getState().section) === "bowl" && !stadium.loaded;
      if (!waiting) frames += 1;
      if (frames >= 3) setWorldReady(true);
      else id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [setWorldReady]);
  return null;
}

// Tells the page how much of the stadium (the model, its textures, the
// sky) has downloaded, for the loading bar
function LoadWatcher() {
  useEffect(() => {
    let timer = 0;
    const report = () => {
      timer = 0;
      // Not once the stadium is up and the bar gone: every change to the
      // shared store sets the picture going for a moment (FrameGovernor.tsx),
      // and a room built ahead while the picture rested woke it with each
      // of its pictures loaded (2026-12-02)
      if (useWorld.getState().worldReady) return;
      useWorld.getState().setLoadProgress(Math.min(1, useProgress.getState().progress / 100));
    };
    // The loaders report from the middle of React's own work, so the
    // news is passed on a moment later, and not more than a few times a second
    const stop = useProgress.subscribe(() => {
      if (!timer) timer = window.setTimeout(report, 80);
    });
    report();
    return () => {
      stop();
      window.clearTimeout(timer);
    };
  }, []);
  return null;
}

// What lights every surface from all round, and what shiny things
// reflect. Out in the bowl it is a photographed sky from Poly Haven,
// turned to match the sun. In the rooms it is a few soft lamps painted
// in code, like a studio.
function Surroundings() {
  const inBowl = useWorld((s) => sceneOf(s.section) === "bowl");
  if (inBowl) {
    return (
      <Suspense fallback={null}>
        <Environment files={SKY_FILES.light} environmentRotation={[0, -SKY_TURN, 0]} />
      </Suspense>
    );
  }
  return (
    <Environment resolution={ROOM_LIGHT_SIZE} frames={1}>
      <color attach="background" args={["#0c0f15"]} />
      <Lightformer form="rect" intensity={3} color="#ffffff" position={[0, 6, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[10, 10, 1]} />
      <Lightformer form="rect" intensity={1.6} color="#ffe2b8" position={[-6, 2, 2]} rotation={[0, Math.PI / 2, 0]} scale={[8, 3, 1]} />
      <Lightformer form="rect" intensity={1.6} color="#bcd0ff" position={[6, 2, 2]} rotation={[0, -Math.PI / 2, 0]} scale={[8, 3, 1]} />
      <Lightformer form="rect" intensity={1} color="#ffffff" position={[0, 2, 8]} rotation={[0, Math.PI, 0]} scale={[10, 3, 1]} />
    </Environment>
  );
}

// How finely the picture is drawn, as [least, most] screen dots per
// page pixel. A sharp laptop screen has 1.25 to 2. The "high" level draws
// every one, as the best-known 3D portfolio sites do (measured
// 2026-12-01: both drew 2 on a sharp screen); until then it stopped at
// 1.75, and on a Mac's screen the stands looked soft. If a machine cannot
// keep up, FrameGovernor.tsx draws a smaller picture, down to one dot
// per page pixel.
const DPR: Record<string, [number, number]> = { low: [1, 1], medium: [1, 1.5], high: [1, 2] };
// The last resort when "low" is still too slow: fewer dots than the page has
const LEAN_DPR = 0.75;

// Drawn again only when its own settings change (a new section or the
// page around it must not redraw the canvas: that resets its picture size)
export default memo(World3D);

function World3D() {
  const quality = useWorld((s) => s.quality);
  const lean = useWorld((s) => s.lean);
  // The canvas's own smoothing of edges (antialias), chosen once, when it
  // is made. At "high" the effects draw the picture into a smoothed buffer
  // of their own (atmosphere/Effects.tsx), and smoothing the canvas as well
  // only did the same work twice, on every dot of the screen. A visit that
  // starts at "high" keeps that buffer at every level (`Smoothing` there).
  const [antialias] = useState(() => useWorld.getState().quality !== "high");

  return (
    <Canvas
      // Nothing is drawn unless asked for: FrameGovernor asks, as often
      // as what is on screen needs
      frameloop="demand"
      // plain PCF shadows: three.js has dropped the soft kind that
      // `shadows` alone asks for, and fell back to these with a warning
      shadows={quality !== "low" && "percentage"}
      dpr={lean ? LEAN_DPR : DPR[quality]}
      gl={{ antialias, powerPreference: "high-performance", toneMapping: CustomToneMapping }}
      camera={{ position: [0, ORBIT.height, ORBIT.radiusZ], fov: ORBIT.fov, near: 0.3, far: 2000 }}
      // Checking each shader for errors makes the browser wait for the
      // graphics driver to finish compiling it: entering a room froze for
      // 2.5 s (2026-12-01). Only while developing.
      onCreated={({ gl }) => {
        gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
      }}
      role="img"
      aria-label="A 3D football stadium. Each part of the ground is a section of this site; the same sections are in the menu."
    >
      <color attach="background" args={["#05070d"]} />
      <FrameGovernor />
      <Surroundings />
      <AtmosphereDriver />
      <CameraRig />
      <Intro />
      <Bowl>
        <Fireworks />
      </Bowl>
      <Rooms>{(room) => <RoomSaini room={room} />}</Rooms>
      <Hotspots />
      <Effects />
      <Ready />
      <WarmUp />
      <LoadWatcher />
      <DevTools />
    </Canvas>
  );
}
