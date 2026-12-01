"use client";

import { Environment, Lightformer, useProgress } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useEffect } from "react";
import { CustomToneMapping } from "three";
import { useWorld } from "../../lib/store";
import AtmosphereDriver from "./atmosphere/AtmosphereDriver";
import { SKY_FILES, SKY_TURN } from "./atmosphere/daylight";
import Effects from "./atmosphere/Effects";
// fills in three.js's custom tone mapping with the broadcast grade
import "./atmosphere/grade";
import Bowl, { stadium } from "./Bowl";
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
    <Environment resolution={128} frames={1}>
      <color attach="background" args={["#0c0f15"]} />
      <Lightformer form="rect" intensity={3} color="#ffffff" position={[0, 6, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[10, 10, 1]} />
      <Lightformer form="rect" intensity={1.6} color="#ffe2b8" position={[-6, 2, 2]} rotation={[0, Math.PI / 2, 0]} scale={[8, 3, 1]} />
      <Lightformer form="rect" intensity={1.6} color="#bcd0ff" position={[6, 2, 2]} rotation={[0, -Math.PI / 2, 0]} scale={[8, 3, 1]} />
      <Lightformer form="rect" intensity={1} color="#ffffff" position={[0, 2, 8]} rotation={[0, Math.PI, 0]} scale={[10, 3, 1]} />
    </Environment>
  );
}

// How finely the picture is drawn, as [least, most] screen dots per
// page pixel. A sharp laptop screen has 1.25 to 2; drawing every one of
// them is what costs a built-in graphics chip the most, so only the
// "high" level goes near it.
const DPR: Record<string, [number, number]> = { low: [1, 1], medium: [1, 1.25], high: [1, 1.75] };
// The last resort when "low" is still too slow: fewer dots than the page has
const LEAN_DPR = 0.75;

export default function World3D() {
  const quality = useWorld((s) => s.quality);
  const lean = useWorld((s) => s.lean);

  return (
    <Canvas
      // Nothing is drawn unless asked for: FrameGovernor asks, as often
      // as what is on screen needs
      frameloop="demand"
      // plain PCF shadows: three.js has dropped the soft kind that
      // `shadows` alone asks for, and fell back to these with a warning
      shadows={quality !== "low" && "percentage"}
      dpr={lean ? LEAN_DPR : DPR[quality]}
      gl={{ antialias: true, powerPreference: "high-performance", toneMapping: CustomToneMapping }}
      camera={{ position: [0, ORBIT.height, ORBIT.radiusZ], fov: ORBIT.fov, near: 0.3, far: 2000 }}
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
      <LoadWatcher />
      <DevTools />
    </Canvas>
  );
}
