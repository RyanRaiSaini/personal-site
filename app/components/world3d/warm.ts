import { Scene, WebGLRenderTarget, type Camera, type Object3D, type WebGLRenderer } from "three";
import { useWorld } from "../../lib/store";

// ------------------------------------------------------------------
// Getting shaders ready before they are needed, so nothing freezes the
// first time it is drawn (see the 2026-12-01 entries in docs/DEVLOG.md).
//
// three.js compiles a separate program for each combination of a
// material's settings and the scene's: how many lights there are, and
// whether the picture goes to the screen or into an off-screen buffer
// (at the "high" setting the effects draw into one first). A warm-up
// that gets either wrong compiles programs that are never used, and the
// real ones are still compiled on the spot.
// ------------------------------------------------------------------

// a tiny off-screen target: only "a target is set" matters to the programs
const offscreen = new WebGLRenderTarget(1, 1);

// whether the real pictures are drawn into an off-screen buffer (the
// effects at "high", or the smoothing buffer of a visit that began at
// "high": atmosphere/Effects.tsx)
function drawsOffscreen(gl: WebGLRenderer) {
  return useWorld.getState().quality === "high" || !gl.getContextAttributes()?.antialias;
}

// A scene with the main scene's fog and sky light but no lights of its
// own. three.js counts the lights of both the object being compiled and
// the scene it is compiled for; passing the real scene, which already
// holds the object, counted every light twice.
function standIn(scene: Scene) {
  const stand = new Scene();
  stand.fog = scene.fog;
  stand.environment = scene.environment;
  stand.environmentIntensity = scene.environmentIntensity;
  return stand;
}

// Compiles everything in `object` in the background (the browser's
// parallel compiling), for the way it will really be drawn
export async function compileFor(gl: WebGLRenderer, object: Object3D, camera: Camera, scene: Scene) {
  const before = gl.getRenderTarget();
  if (drawsOffscreen(gl)) gl.setRenderTarget(offscreen);
  // compile() itself runs at once; only the waiting is asynchronous
  const ready = gl.compileAsync(object, camera, object === scene ? null : standIn(scene));
  gl.setRenderTarget(before);
  await ready;
}
