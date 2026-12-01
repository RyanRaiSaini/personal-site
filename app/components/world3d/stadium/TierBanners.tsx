"use client";

import { useEffect, useMemo } from "react";
import { InstancedBufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial, PlaneGeometry, Vector3 } from "three";
import { canvasTexture } from "../textures/canvas";
import { LEAF } from "./CrowdFlags";
import { seatHash as hash } from "./crowdPlan";
import { BOWL } from "./dims";

// ------------------------------------------------------------------
// Fans' banners hung over the fronts of the upper tiers, as at every big
// match: long cloths in the club's colours, and Canada's flag, tied along
// the top of each tier's front wall and hanging down over the dark band
// below it. No words and no crests (CLAUDE.md), only broad blocks of
// colour: anything finer would shimmer from across the bowl.
//
// They are one instanced mesh, their designs side by side in one picture
// (DESIGNS). To move them or add more, change PLACES; the tiers' front
// edges are the ones built by blender/stadium (params.py, TIERS).
// ------------------------------------------------------------------

// each upper tier's front: how far out from the front wall of the stands
// (d) and the height of its first row (y); the top of the front wall is
// PARAPET above that
const TIERS = { first: { d: 15.8, y: 12.4 }, second: { d: 23.6, y: 23.2 }, upper: { d: 31.6, y: 34.2 } };
const PARAPET = 0.55;

const NAVY = "#17244d";
const ROYAL = "#2347b5";
const WHITE = "#f2f2ee";
const GOLD = "#d6a93f";
const RED = "#d52b1e";

// a banner's picture, drawn into its cell of the shared picture
const DESIGNS: ((ctx: CanvasRenderingContext2D, x: number, w: number, h: number) => void)[] = [
  // white, a navy band across the middle
  (ctx, x, w, h) => {
    ctx.fillStyle = WHITE;
    ctx.fillRect(x, 0, w, h);
    ctx.fillStyle = NAVY;
    ctx.fillRect(x, h * 0.36, w, h * 0.28);
  },
  // navy, gold along the top and bottom, a white band
  (ctx, x, w, h) => {
    ctx.fillStyle = NAVY;
    ctx.fillRect(x, 0, w, h);
    ctx.fillStyle = GOLD;
    ctx.fillRect(x, 0, w, h * 0.12);
    ctx.fillRect(x, h * 0.88, w, h * 0.12);
    ctx.fillStyle = WHITE;
    ctx.fillRect(x, h * 0.42, w, h * 0.16);
  },
  // royal blue and white halves
  (ctx, x, w, h) => {
    ctx.fillStyle = ROYAL;
    ctx.fillRect(x, 0, w / 2, h);
    ctx.fillStyle = WHITE;
    ctx.fillRect(x + w / 2, 0, w / 2, h);
  },
  // white with a royal blue sash
  (ctx, x, w, h) => {
    ctx.fillStyle = WHITE;
    ctx.fillRect(x, 0, w, h);
    ctx.fillStyle = ROYAL;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.3, 0);
    ctx.lineTo(x + w * 0.55, 0);
    ctx.lineTo(x + w * 0.7, h);
    ctx.lineTo(x + w * 0.45, h);
    ctx.closePath();
    ctx.fill();
  },
  // gold with a navy band
  (ctx, x, w, h) => {
    ctx.fillStyle = GOLD;
    ctx.fillRect(x, 0, w, h);
    ctx.fillStyle = NAVY;
    ctx.fillRect(x, h * 0.3, w, h * 0.4);
  },
  // Canada: red, white with the red maple leaf, red
  (ctx, x, w, h) => {
    ctx.fillStyle = WHITE;
    ctx.fillRect(x, 0, w, h);
    ctx.fillStyle = RED;
    ctx.fillRect(x, 0, w / 4, h);
    ctx.fillRect(x + (w * 3) / 4, 0, w / 4, h);
    const r = h * 0.38;
    const cx = x + w / 2;
    const cy = h / 2 + 2;
    ctx.beginPath();
    LEAF.forEach(([lx, ly], i) => (i ? ctx.lineTo(cx + lx * r, cy - ly * r) : ctx.moveTo(cx + lx * r, cy - ly * r)));
    ctx.closePath();
    ctx.fill();
  },
];

type Side = "main" | "far" | "north" | "south";
// where each banner hangs: which tier, which side of the ground, how far
// along it from the middle (m), and how wide it is (m). The middle of the
// main stand's first tier is left clear for the GitHub board.
const PLACES: { tier: keyof typeof TIERS; side: Side; along: number; width: number }[] = [
  { tier: "first", side: "main", along: -34, width: 7 },
  { tier: "first", side: "main", along: -20, width: 6 },
  { tier: "first", side: "main", along: 20, width: 6 },
  { tier: "first", side: "main", along: 34, width: 7 },
  { tier: "first", side: "far", along: -30, width: 8 },
  { tier: "first", side: "far", along: -12, width: 6 },
  { tier: "first", side: "far", along: 6, width: 7 },
  { tier: "first", side: "far", along: 26, width: 8 },
  { tier: "first", side: "north", along: -12, width: 7 },
  { tier: "first", side: "north", along: 9, width: 8 },
  { tier: "first", side: "south", along: -9, width: 8 },
  { tier: "first", side: "south", along: 12, width: 7 },
  { tier: "second", side: "main", along: -26, width: 7 },
  { tier: "second", side: "main", along: 0, width: 8 },
  { tier: "second", side: "main", along: 26, width: 7 },
  { tier: "second", side: "far", along: -20, width: 7 },
  { tier: "second", side: "far", along: 14, width: 8 },
  { tier: "second", side: "north", along: 0, width: 7 },
  { tier: "second", side: "south", along: 0, width: 7 },
  { tier: "upper", side: "far", along: -4, width: 8 },
  { tier: "upper", side: "main", along: 16, width: 7 },
];
const HEIGHT = 2.1; // metres each banner hangs down

function bannerPictures() {
  const cellW = 256;
  const cellH = 96;
  return canvasTexture(
    cellW * DESIGNS.length,
    cellH,
    (ctx) => DESIGNS.forEach((draw, i) => draw(ctx, i * cellW, cellW, cellH)),
    { repeat: false, anisotropy: 4 },
  );
}

// A hanging cloth one unit square: gentle folds running down it, deeper
// toward the free bottom edge, which sags a little in the middle. Broad
// folds only: fine ones would shimmer from across the bowl.
function clothGeometry() {
  const cloth = new PlaneGeometry(1, 1, 24, 4);
  const at = cloth.getAttribute("position");
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i);
    const y = at.getY(i);
    const hang = 0.5 - y; // 0 at the top edge, 1 at the bottom
    at.setZ(i, 0.035 * Math.sin((x + 0.5) * Math.PI * 5) * (0.35 + 0.65 * hang));
    at.setY(i, y - 0.05 * Math.sin((x + 0.5) * Math.PI) * hang);
  }
  cloth.computeVertexNormals();
  return cloth;
}

export default function TierBanners() {
  const { mesh, material } = useMemo(() => {
    // cloth: matt, and a little darker than the picture, as it hangs in the
    // shade of the tier above
    const material = new MeshStandardMaterial({ map: bannerPictures(), roughness: 0.95, color: "#8c8c8c" });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nattribute float aDesign;\nvarying vec2 vCloth;").replace(
        "#include <uv_vertex>",
        // each banner's own design from the row of them
        `#include <uv_vertex>
        vMapUv = vec2( ( uv.x + aDesign ) / ${DESIGNS.length.toFixed(1)}, uv.y );
        vCloth = uv;`,
      );
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vCloth;").replace(
        "#include <map_fragment>",
        // the folds catch the light unevenly, deeper toward the free bottom
        // edge; the top lies in the shade of the tier above
        `#include <map_fragment>
        float fold = 1.0 - ( 0.08 + 0.1 * ( 1.0 - vCloth.y ) ) * ( 0.5 + 0.5 * sin( vCloth.x * 31.4 ) );
        diffuseColor.rgb *= fold * mix( 1.0, 0.72, smoothstep( 0.6, 1.0, vCloth.y ) );`,
      );
    };
    material.customProgramCacheKey = () => "tier-banners-v3";

    const mesh = new InstancedMesh(clothGeometry(), material, PLACES.length);
    mesh.name = "TierBanners";
    const designs = new Float32Array(PLACES.length);
    const matrix = new Matrix4();
    PLACES.forEach((place, i) => {
      const { d, y } = TIERS[place.tier];
      // a hand's breadth in front of the tier's front wall, hanging from its top
      const out = d - 0.08;
      const top = y + PARAPET;
      const middle = top - HEIGHT / 2;
      // which way the banner faces: in, toward the pitch
      const [x, z, turn] =
        place.side === "main" ? [place.along, -(BOWL.hz + out), 0] : place.side === "far" ? [place.along, BOWL.hz + out, Math.PI] : place.side === "north" ? [BOWL.hx + out, place.along, -Math.PI / 2] : [-(BOWL.hx + out), place.along, Math.PI / 2];
      matrix.makeRotationY(turn).scale(new Vector3(place.width, HEIGHT, 1)).setPosition(x, middle, z);
      mesh.setMatrixAt(i, matrix);
      designs[i] = Math.floor(hash(i * 7 + 3, 31) * DESIGNS.length);
    });
    mesh.geometry.setAttribute("aDesign", new InstancedBufferAttribute(designs, 1));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.matrixAutoUpdate = false;
    mesh.frustumCulled = false;
    return { mesh, material };
  }, []);

  useEffect(
    () => () => {
      mesh.geometry.dispose();
      material.map?.dispose();
      material.dispose();
      mesh.dispose();
    },
    [mesh, material],
  );

  return <primitive object={mesh} />;
}
