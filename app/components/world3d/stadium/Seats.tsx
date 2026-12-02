"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { use, useEffect, useMemo, useRef } from "react";
import { BufferGeometry, Color, Group, InstancedBufferAttribute, InstancedMesh, MeshStandardMaterial, Sphere, Vector3 } from "three";
import { useWorld } from "../../../lib/store";
import { withBakedLight } from "./bakedLight";
import { isTaken } from "./crowdPlan";
import { lensOf } from "./lens";
import { SEAT_COLOR } from "./materials";
import { loadSeatData, type SeatData } from "./seatData";

// ------------------------------------------------------------------
// The seats: about 64,000 copies of one tip-up seat.
//
// They are drawn in chunks of a few hundred (one block of one tier), so
// the blocks behind the camera cost nothing. A chunk that looks near
// (lens.ts: by its size in the picture, so through a long lens too) uses
// the detailed seat; the rest use a plain block, which looks the same
// from a distance.
//
// A seat with a fan in it (crowdPlan.ts, Crowd.tsx) is darkened, as the
// legs and coats of a full ground would cover it; only empty seats show
// their own blue. In a chunk that looks far off, taken seats are not drawn
// at all: the fan's picture stands in front of his seat and covers it,
// and drawing the 95% of seats that are taken cost a laptop's graphics
// chip 3 ms a picture (2026-12-01). Close by they are drawn, as the seat
// backs hide the legs of the row behind: as the detailed seat when they
// look very near (TAKEN_DETAIL_DISTANCE), otherwise as the plain block,
// which from there looks the same (the detailed seat for all of them cost
// the view round the stadium another 1.4 ms).
// ------------------------------------------------------------------

// The colour of a taken seat: what shows of the person sitting in it
const TAKEN = new Color("#23262e");

// Looking nearer than this (metres from the edge of a chunk, as seen in the
// reference view of lens.ts), the empty seats are the detailed seat and the
// taken seats are drawn; nearer than TAKEN_DETAIL_DISTANCE, the taken seats
// are the detailed seat too
const DETAIL_DISTANCE = 38;
const TAKEN_DETAIL_DISTANCE = 20;

// a chunk's seats: the empty ones as the detailed seat (near) and as the
// plain block (far); the taken ones as the detailed seat (very near) and
// as the plain block (near; far too at "low")
type Chunk = {
  centre: Vector3;
  radius: number;
  nearEmpty: InstancedMesh | null;
  farEmpty: InstancedMesh | null;
  nearTaken: InstancedMesh | null;
  farTaken: InstancedMesh | null;
};

// A new geometry that shares the seat's shape but can carry its own
// per-seat numbers
function shareGeometry(source: BufferGeometry, light: InstancedBufferAttribute): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setIndex(source.getIndex());
  for (const name of Object.keys(source.attributes)) geometry.setAttribute(name, source.getAttribute(name));
  geometry.setAttribute("aBake", light);
  geometry.boundingBox = source.boundingBox;
  geometry.boundingSphere = source.boundingSphere;
  return geometry;
}

// One set of seats in a chunk: where each goes, its colour and its light,
// shared by the copies of each seat shape drawn for it
function seatSet(data: SeatData, seats: number[]) {
  const { positions, details } = data;
  const base = new Color(SEAT_COLOR);
  const n = seats.length;
  const matrices = new Float32Array(n * 16);
  const colors = new Float32Array(n * 3);
  const light = new Float32Array(n * 3);
  seats.forEach((seat, i) => {
    const x = positions[seat * 4];
    const y = positions[seat * 4 + 1];
    const z = positions[seat * 4 + 2];
    const turn = positions[seat * 4 + 3];
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    // a turn about the upright axis, then a move to the seat's place
    matrices.set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, y, z, 1], i * 16);
    // no two seats fade quite alike: a small, repeatable difference in shade
    const shade = 0.93 + 0.14 * (((seat * 2654435761) >>> 0) / 4294967295);
    const own = isTaken(seat) ? TAKEN : base;
    colors.set([own.r * shade, own.g * shade, own.b * shade], i * 3);
    // sky, pitch and sun, as worked out in Blender
    light.set([details[seat * 8 + 2] / 255, details[seat * 8 + 3] / 255, details[seat * 8 + 6] / 255], i * 3);
  });
  return { n, matrices: new InstancedBufferAttribute(matrices, 16), colors: new InstancedBufferAttribute(colors, 3), light: new InstancedBufferAttribute(light, 3) };
}

function build(data: SeatData, detailedSeat: BufferGeometry, plainSeat: BufferGeometry, material: MeshStandardMaterial) {
  const group = new Group();
  group.name = "Seats";
  const chunks: Chunk[] = [];
  for (const info of data.manifest.chunks) {
    const empty: number[] = [];
    const full: number[] = [];
    for (let i = 0; i < info.count; i++) (isTaken(info.start + i) ? full : empty).push(info.start + i);
    const sphere = new Sphere(new Vector3(...info.centre), info.radius);
    const both = (seats: number[]) => {
      if (seats.length === 0) return [null, null];
      const set = seatSet(data, seats);
      return [detailedSeat, plainSeat].map((shape) => {
        const mesh = new InstancedMesh(shareGeometry(shape, set.light), material, set.n);
        mesh.instanceMatrix = set.matrices;
        mesh.instanceColor = set.colors;
        mesh.boundingSphere = sphere;
        mesh.matrixAutoUpdate = false;
        mesh.visible = false;
        group.add(mesh);
        return mesh;
      });
    };
    const [nearEmpty, farEmpty] = both(empty);
    const [nearTaken, farTaken] = both(full);
    chunks.push({ centre: sphere.center, radius: info.radius, nearEmpty, farEmpty, nearTaken, farTaken });
  }
  return { group, chunks };
}

export default function Seats({ detailedSeat, plainSeat }: { detailedSeat: BufferGeometry; plainSeat: BufferGeometry }) {
  const data = use(loadSeatData());
  const camera = useThree((s) => s.camera);
  const lastCheck = useRef({ position: new Vector3(1e9, 0, 0), lens: 0 });
  // At "low" only some of the fans are drawn (Crowd.tsx, LOW_SHARE): the
  // seats of the rest must show, so every seat is drawn there
  const drawTaken = useWorld((s) => s.quality === "low");

  const material = useMemo(() => {
    const made = new MeshStandardMaterial({ color: "#ffffff", roughness: 0.42, metalness: 0, vertexColors: true });
    made.name = "SeatPlastic";
    return withBakedLight(made, "seat");
  }, []);

  const { group, chunks } = useMemo(() => build(data, detailedSeat, plainSeat, material), [data, detailedSeat, plainSeat, material]);

  // new chunks, or every seat drawn or not: check again which are near
  useEffect(() => {
    lastCheck.current.position.set(1e9, 0, 0);
  }, [chunks, drawTaken]);

  useEffect(
    () => () => {
      for (const chunk of chunks) {
        for (const mesh of [chunk.nearEmpty, chunk.farEmpty, chunk.nearTaken, chunk.farTaken]) {
          mesh?.geometry.dispose();
          mesh?.dispose();
        }
      }
    },
    [chunks],
  );
  // (the material only when the seats go: new chunks reuse it)
  useEffect(() => () => material.dispose(), [material]);

  // Swap in the detailed seats for the chunks that look near. Only
  // checked once the camera has moved a little or the lens has changed.
  useFrame(({ gl }) => {
    const lens = lensOf(gl, camera);
    const last = lastCheck.current;
    if (last.position.distanceToSquared(camera.position) < 1 && Math.abs(lens - last.lens) < 0.03 * last.lens) return;
    last.position.copy(camera.position);
    last.lens = lens;
    for (const chunk of chunks) {
      const seen = (camera.position.distanceTo(chunk.centre) - chunk.radius) / lens;
      const near = seen < DETAIL_DISTANCE;
      const veryNear = seen < TAKEN_DETAIL_DISTANCE;
      if (chunk.nearEmpty) chunk.nearEmpty.visible = near;
      if (chunk.farEmpty) chunk.farEmpty.visible = !near;
      if (chunk.nearTaken) chunk.nearTaken.visible = veryNear;
      if (chunk.farTaken) chunk.farTaken.visible = !veryNear && (near || drawTaken);
    }
  });

  return <primitive object={group} />;
}
