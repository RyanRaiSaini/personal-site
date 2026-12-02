import { Scene, WebGLCubeRenderTarget, WebGLRenderTarget, type Camera, type Object3D, type Texture, type WebGLRenderer } from "three";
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
function standIn(scene: Scene, environment?: Texture) {
  const stand = new Scene();
  stand.fog = scene.fog;
  stand.environment = environment ?? scene.environment;
  stand.environmentIntensity = scene.environmentIntensity;
  return stand;
}

// The rooms' reflected light is a small picture of studio lamps, ROOM_LIGHT_SIZE
// pixels a side (Surroundings in World3D.tsx), not the stadium's sky; every
// shader is built for one or the other. A room got ready ahead of time,
// while the stadium is on screen, is compiled with a blank one of the same
// kind and size in its place (`roomLight`), so its shaders fit the room.
// (Compiled with the sky in place, a dozen shaders a room were compiled
// again behind the curtain, 2026-12-02.)
export const ROOM_LIGHT_SIZE = 128;
let blankRoomLight: Texture | null = null;
export function roomLight() {
  blankRoomLight ??= new WebGLCubeRenderTarget(ROOM_LIGHT_SIZE).texture;
  return blankRoomLight;
}

// Compiles everything in `object` in the background (the browser's
// parallel compiling), for the way it will really be drawn
export async function compileFor(gl: WebGLRenderer, object: Object3D, camera: Camera, scene: Scene, environment?: Texture) {
  const before = gl.getRenderTarget();
  if (drawsOffscreen(gl)) gl.setRenderTarget(offscreen);
  // Compiling the whole scene, a room built ahead and hidden (rooms/Rooms.tsx,
  // `hiddenRoom`) is left out for the moment of the call: three.js compiles
  // hidden things too, and would give the room's materials shaders for the
  // stadium's lights instead of its own (2026-12-02)
  const away = object === scene ? scene.children.filter((child) => child.userData.hiddenRoom) : [];
  for (const child of away) scene.remove(child);
  // compile() itself runs at once; only the waiting is asynchronous
  const ready = gl.compileAsync(object, camera, object === scene ? null : standIn(scene, environment));
  for (const child of away) scene.add(child);
  gl.setRenderTarget(before);
  await ready;
}
