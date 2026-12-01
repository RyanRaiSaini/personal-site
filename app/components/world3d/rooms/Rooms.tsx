"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Group, Material, Object3D, Texture } from "three";
import { useWorld } from "../../../lib/store";
import { ROOM_ORIGIN, sceneOf, type SceneId } from "../spots";
import { compileFor } from "../warm";
import DressingRoom from "./DressingRoom";
import PressRoom from "./PressRoom";
import TicketOffice from "./TicketOffice";
import TrophyRoom from "./TrophyRoom";

// The rooms inside the stadium. Each is built at its own far-away
// origin (spots.ts), and only the one being visited exists at all:
// the others are not even built until the camera goes there.
//
// A room has many kinds of surface, and the graphics chip needs a program
// (a shader) for each. Compiled on the spot the first time the room is
// drawn, they froze the page for over three seconds (2026-12-01). So a
// room is built with its surfaces hidden and its lights on, its shaders
// are compiled in the background (compileFor in warm.ts, which uses the
// browser's parallel compiling), its pictures are sent to the graphics
// chip a frame at a time, and its surfaces are shown a kind at a time
// behind the curtain. The curtain stays drawn
// until it is ready (`warming` in the store; WorldShell.tsx).

type RoomId = Exclude<SceneId, "bowl">;

const ROOMS: { id: RoomId; Room: () => React.ReactNode }[] = [
  { id: "dressing", Room: DressingRoom },
  { id: "trophy", Room: TrophyRoom },
  { id: "press", Room: PressRoom },
  { id: "tickets", Room: TicketOffice },
];

export default function Rooms({ children }: { children?: (room: RoomId) => React.ReactNode }) {
  const scene = useWorld((s) => sceneOf(s.section));
  return (
    <>
      {ROOMS.map(({ id, Room }) =>
        scene === id ? (
          <Warmed key={id} position={ROOM_ORIGIN[id]}>
            <Room />
            {children?.(id)}
          </Warmed>
        ) : null,
      )}
    </>
  );
}

// A room's group: its shaders compiled in the background before it is shown
function Warmed({ position, children }: { position: [number, number, number]; children: React.ReactNode }) {
  const group = useRef<Group>(null);
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    const room = group.current;
    if (!room) return;
    let done = false;
    const setWarming = useWorld.getState().setWarming;
    // hide every surface, keeping the lights: the shaders depend on them
    const hidden: Object3D[] = [];
    room.traverse((node) => {
      if ((node as { isMesh?: boolean }).isMesh && node.visible) {
        node.visible = false;
        hidden.push(node);
      }
    });
    const show = () => {
      if (done) return;
      done = true;
      for (const node of hidden) node.visible = true;
      setWarming(false);
      invalidate();
    };
    setWarming(true);
    compileFor(gl, room, camera, scene)
      .then(async () => {
        // its pictures sent to the graphics chip one a frame, not all at once
        const textures = new Set<Texture>();
        room.traverse((node) => {
          const material = (node as { material?: Material | Material[] }).material;
          for (const m of Array.isArray(material) ? material : material ? [material] : []) {
            for (const value of Object.values(m)) if ((value as Texture)?.isTexture && (value as Texture).image) textures.add(value as Texture);
          }
        });
        for (const texture of textures) {
          if (done) return;
          await new Promise((r) => requestAnimationFrame(r));
          gl.initTexture(texture);
        }
        if (done) return;
        // Then shown a few kinds of surface a frame, still behind the
        // curtain. On Windows the browser finishes each shader only when it
        // is first really drawn; all at once, that froze the page for over a
        // second. Drawn whether in view or not, so turning later costs nothing.
        const byMaterial = new Map<unknown, Object3D[]>();
        for (const node of hidden) {
          const material = (node as { material?: unknown }).material;
          const key = Array.isArray(material) ? material[0] : material;
          byMaterial.set(key, [...(byMaterial.get(key) ?? []), node]);
        }
        const culled: Object3D[] = [];
        for (const group of byMaterial.values()) {
          if (done) break;
          for (const node of group) {
            node.visible = true;
            if (node.frustumCulled) {
              node.frustumCulled = false;
              culled.push(node);
            }
          }
          invalidate();
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        }
        for (const node of culled) node.frustumCulled = true;
        show();
      })
      .catch(show);
    // never hold the room back for long
    const fallback = window.setTimeout(show, 4000);
    return () => {
      window.clearTimeout(fallback);
      show();
    };
  }, [gl, camera, scene, invalidate]);

  return (
    <group ref={group} position={position}>
      {children}
    </group>
  );
}
