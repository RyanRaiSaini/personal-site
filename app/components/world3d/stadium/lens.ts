import { Vector2, type Camera, type WebGLRenderer } from "three";

// ------------------------------------------------------------------
// How big things look in the picture, for the parts of the stands that
// are drawn more simply when they look small (the crowd, Crowd.tsx; the
// seats, Seats.tsx).
//
// They go by size on screen, not by distance: through the long lens of
// About, fans 60 m away fill forty pixels and must be drawn in full,
// while in the wide view round the stadium the same fans are a few
// pixels. (Until 2026-12-01 it went by distance alone, and About's stands
// came out as a mosaic of flat blocks.)
//
// REFERENCE is the view the distances were tuned in: a picture 800
// pixels tall through the 48° lens of the view round the stadium
// (spots.ts, ORBIT). `lensOf` says how much bigger things look than
// there; dividing a distance by it gives the distance at which a thing
// would look this big in the reference view.
// ------------------------------------------------------------------

export const REFERENCE = 400 / Math.tan((24 * Math.PI) / 180);

const size = new Vector2();
export function lensOf(gl: WebGLRenderer, camera: Camera) {
  // the picture's height in pixels and the lens (projectionMatrix[5] is 1 / tan(fov / 2))
  return (0.5 * gl.getDrawingBufferSize(size).y * camera.projectionMatrix.elements[5]) / REFERENCE;
}
