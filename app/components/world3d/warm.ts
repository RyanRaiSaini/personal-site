import { HemisphereLight, PointLight, Scene, WebGLCubeRenderTarget, WebGLRenderTarget, type Camera, type Material, type Object3D, type Texture, type WebGLRenderer } from "three";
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

// What is ready so far (for the rooms built ahead: rooms/Rooms.tsx)
export const warmth = {
  // the stadium's own shaders (World3D.tsx, WarmUp)
  stadium: false,
};

// a tiny off-screen target: only "a target is set" matters to the programs
const offscreen = new WebGLRenderTarget(1, 1);

// whether the real pictures are drawn into an off-screen buffer (the
// effects at "high", or the smoothing buffer of a visit that began at
// "high": atmosphere/Effects.tsx)
function drawsOffscreen(gl: WebGLRenderer) {
  return useWorld.getState().quality === "high" || !gl.getContextAttributes()?.antialias;
}

// Runs `work` (a compile) as the real pictures are drawn: into an off-screen
// buffer or not (drawsOffscreen)
export function asDrawn<T>(gl: WebGLRenderer, work: () => T): T {
  const before = gl.getRenderTarget();
  if (drawsOffscreen(gl)) gl.setRenderTarget(offscreen);
  try {
    return work();
  } finally {
    gl.setRenderTarget(before);
  }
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

// Every room is lit alike: one sky lamp (a hemisphere light) and this many
// lamps (point lights), some of them spare and unlit (rooms/Rooms.tsx,
// lightAlike). Shaders are built for a number of lamps, so rooms lit alike
// share theirs.
export const ROOM_LAMPS = 4;

// A stand-in for any room's lighting, to compile a room's parts one by one
// with: the scene's fog, the rooms' reflected light (roomLight) and the
// rooms' lamps, unlit
let rig: Scene | null = null;
export function roomRig(scene: Scene) {
  if (!rig) {
    rig = new Scene();
    rig.add(new HemisphereLight("#000000", "#000000", 0));
    for (let i = 0; i < ROOM_LAMPS; i++) rig.add(new PointLight("#000000", 0));
  }
  rig.fog = scene.fog;
  rig.environment = roomLight();
  rig.environmentIntensity = scene.environmentIntensity;
  return rig;
}

// Compiles everything in `object` in the background (the browser's
// parallel compiling), for the way it will really be drawn
export async function compileFor(gl: WebGLRenderer, object: Object3D, camera: Camera, scene: Scene, environment?: Texture) {
  // Compiling the whole scene, a room built ahead and hidden (rooms/Rooms.tsx,
  // `hiddenRoom`) is left out for the moment of the call: three.js compiles
  // hidden things too, and would give the room's materials shaders for the
  // stadium's lights instead of its own (2026-12-02)
  const away = object === scene ? scene.children.filter((child) => child.userData.hiddenRoom) : [];
  for (const child of away) scene.remove(child);
  // compile() itself runs at once; only the waiting is asynchronous
  const ready = asDrawn(gl, () => gl.compileAsync(object, camera, object === scene ? null : standIn(scene, environment)));
  for (const child of away) scene.add(child);
  await ready;
}

// A one-pixel picture to draw a room's surfaces into ahead of time
// (rooms/Rooms.tsx, rehearse), which three.js counts as the screen, so that
// it picks the screen's shaders for them: it treats its XR targets so. (At
// "high" the real pictures go into an off-screen buffer: `offscreen`.)
let screenLike: WebGLRenderTarget | null = null;
export function rehearsalTarget(gl: WebGLRenderer) {
  if (drawsOffscreen(gl)) return offscreen;
  if (!screenLike) {
    screenLike = new WebGLRenderTarget(1, 1);
    (screenLike as { isXRRenderTarget?: boolean }).isXRRenderTarget = true;
  }
  screenLike.texture.colorSpace = gl.outputColorSpace;
  return screenLike;
}

// Waits, a frame at a time, until the graphics chip has done everything
// asked of it so far (a fence in its queue), for at most `most` ms and
// while `keepWaiting` says so
export async function caughtUp(gl: WebGLRenderer, most: number, keepWaiting: () => boolean = () => true) {
  const context = gl.getContext() as WebGL2RenderingContext;
  const fence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!fence) return;
  context.flush();
  const from = performance.now();
  while (keepWaiting() && performance.now() - from < most && context.getSyncParameter(fence, context.SYNC_STATUS) !== context.SIGNALED) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  context.deleteSync(fence);
}

// Waits until the shaders of these materials are compiled, as three.js's
// compileAsync does: the browser compiles them in the background and says
// when each is done
export function shadersReady(gl: WebGLRenderer, materials: Iterable<Material>) {
  const waiting = new Set(materials);
  return new Promise<void>((resolve) => {
    const check = () => {
      for (const material of waiting) {
        const program = (gl.properties.get(material) as { currentProgram?: { isReady(): boolean } }).currentProgram;
        if (!program || program.isReady()) waiting.delete(material);
      }
      if (waiting.size === 0) resolve();
      else window.setTimeout(check, 10);
    };
    check();
  });
}
