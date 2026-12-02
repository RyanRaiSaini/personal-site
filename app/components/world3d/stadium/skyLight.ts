import { DataUtils, Euler, EquirectangularReflectionMapping, Matrix3, Matrix4, SphericalHarmonics3, Vector3, type Scene, type Texture } from "three";

// ------------------------------------------------------------------
// The sky's light, boiled down to nine numbers.
//
// Everything in the stadium takes light from the sky picture
// (`scene.environment`, set in World3D.tsx): for each point, the
// graphics chip looks the picture up, blurred, in the direction the
// surface faces. On a laptop's built-in graphics those look-ups were the
// most costly part of drawing the crowd (1.1 ms of an 18 ms picture,
// measured 2026-12-01): sixty thousand fans, each read the picture four
// times for every dot.
//
// Light from a whole sky arriving on a surface changes slowly with the
// way the surface faces, so nine numbers (spherical harmonics, the
// standard way of storing it, which three.js reads with
// shGetIrradianceAt) describe it almost exactly. They are worked out
// once, here, from the sky picture itself; the sky's strength through
// the day is the scene's `environmentIntensity`, applied as it is drawn.
// ------------------------------------------------------------------

const worked = new WeakMap<Texture, Vector3[]>();

// The sky picture's nine numbers. The picture must be the loaded one (a
// picture of the whole sky, its pixels in memory), as in the stadium;
// anything else gives null.
export function skyHarmonics(texture: Texture | null): Vector3[] | null {
  if (!texture || texture.mapping !== EquirectangularReflectionMapping) return null;
  const known = worked.get(texture);
  if (known) return known;
  const image = texture.image as { data?: ArrayLike<number>; width?: number; height?: number } | undefined;
  if (!image?.data || !image.width || !image.height) return null;
  const { data, width, height } = image as { data: ArrayLike<number>; width: number; height: number };
  const half = data instanceof Uint16Array;
  const channels = data.length / (width * height);
  const read = (i: number) => (half ? DataUtils.fromHalfFloat(data[i]) : data[i]);

  const sh = new SphericalHarmonics3();
  const basis = new Array<number>(9).fill(0);
  const dir = new Vector3();
  const colour = new Vector3();
  let total = 0;
  // every other pixel each way is plenty for light this soft
  const step = 2;
  for (let row = 0; row < height; row += step) {
    // the first row in memory is the top of the sky (the picture is
    // turned the right way up as it is sent to the graphics chip, flipY)
    const v = texture.flipY ? 1 - (row + 0.5) / height : (row + 0.5) / height;
    const lat = (v - 0.5) * Math.PI;
    const cosLat = Math.cos(lat);
    // each pixel's share of the sphere
    const weight = cosLat;
    for (let column = 0; column < width; column += step) {
      // three.js's own mapping of a direction to the picture (equirectUv)
      const phi = ((column + 0.5) / width - 0.5) * 2 * Math.PI;
      dir.set(cosLat * Math.cos(phi), Math.sin(lat), cosLat * Math.sin(phi));
      const i = (row * width + column) * channels;
      colour.set(read(i), read(i + 1), read(i + 2));
      SphericalHarmonics3.getBasisAt(dir, basis);
      for (let k = 0; k < 9; k++) sh.coefficients[k].addScaledVector(colour, basis[k] * weight);
      total += weight;
    }
  }
  // a whole sphere is 4π
  const norm = (4 * Math.PI) / total;
  for (const c of sh.coefficients) c.multiplyScalar(norm);
  worked.set(texture, sh.coefficients);
  return sh.coefficients;
}

// The turn applied to the sky (`scene.environmentRotation`), as three.js
// applies it when it looks the sky picture up
const turn = new Matrix4();
const angles = new Euler();
export function skyTurn(scene: Scene, out: Matrix3) {
  const r = scene.environmentRotation;
  angles.set(-r.x, -r.y, -r.z, r.order);
  return out.setFromMatrix4(turn.makeRotationFromEuler(angles));
}
