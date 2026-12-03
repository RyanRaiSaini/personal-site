// ------------------------------------------------------------------
// Shared notes on how busy the 3D picture is right now. The frame
// governor (FrameGovernor.tsx) reads them to decide how often to
// redraw; anything that is moving the picture writes them.
//
// Plain data with no 3D code in it, so it is safe to import anywhere.
// ------------------------------------------------------------------

export type Pace = "full" | "ambient" | "rest";

export const activity = {
  // when the visitor last moved the pointer, clicked, typed or scrolled
  lastInput: 0,
  // until when something in the scene needs every frame drawn
  busyUntil: 0,
  // what the governor decided for the current frame
  pace: "full" as Pace,
  // starts the drawing loop again if it has stopped (set by the governor)
  wake: null as null | (() => void),
  // how many pictures have been drawn since the page opened (for measuring)
  frames: 0,
  // the picture is drawn on every `divisor`-th frame of the screen: 1, or 2
  // (half its rate) and more on a machine that cannot keep up; `halfRate`
  // is whether it is more than 1 (FrameGovernor.tsx)
  divisor: 1,
  halfRate: false,
  // pictures drawn a second in the last stretch at full rate (for measuring)
  drawRate: 0,
  // the last room made ready behind the curtain: whether it was built
  // ahead, ms compiling its shaders, pictures sent to the graphics chip and
  // the ms that took, kinds of surface shown and the ms that took
  // (rooms/Rooms.tsx; for measuring) and, once shown, ms until it was ready
  // and the shader count before and after showing it
  lastWarm: null as null | { ahead: boolean; compileMs: number; textures: number; textureMs: number; groups: number; revealMs: number; shownMs: number; shadersBefore: number; shadersAfter: number },
  // the frame governor's last few choices, and why (for measuring)
  ladderLog: [] as string[],
};

// For measuring from outside (scripts/measure.mjs) and from the console
if (typeof window !== "undefined") (window as unknown as { __activity: typeof activity }).__activity = activity;

// "Something is moving: keep drawing every frame for a little longer."
// Called each frame by whatever is in motion (a camera flight, the roof).
export function stir(ms = 300) {
  const until = performance.now() + ms;
  if (until > activity.busyUntil) activity.busyUntil = until;
  activity.wake?.();
}

// How far time moves on for this picture, from the frame's own `delta`
// (seconds). Coming out of a rest the gap is the whole pause: counted as
// one ordinary frame, or motion would jump forward the moment it starts.
// Otherwise held under 50 ms, so a slow frame slows motion a little
// rather than making it skip. (The research of 2026-12-01.)
export function stepOf(delta: number) {
  if (delta > 0.25) return 1 / 60;
  return Math.min(delta, 0.05);
}
