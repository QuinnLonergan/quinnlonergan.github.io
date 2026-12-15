"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { EXPERIENCE } from "@/content/experience";
import { PROJECTS } from "@/content/projects";
import { getState, stage } from "@/lib/scroll-store";
import { ROOM } from "./layout";

/** VHS tapes standing on the cabinet, spines out. Roles on one side, projects on the other.
 *  The tape matching what's on air slides out and its label lights up. */

const T = { w: 0.058, h: 0.41, d: 0.23, gap: 0.008 };

const STICKERS = ["#e9dfc9", "#e4d3b0", "#dfe3d6", "#e8d9c4"];

function spineTexture(title: string, sub: string, i: number) {
  const c = document.createElement("canvas");
  c.width = 96;
  c.height = 680;
  const x = c.getContext("2d")!;
  x.fillStyle = "#0e0d0c";
  x.fillRect(0, 0, c.width, c.height);
  // sticker
  x.fillStyle = STICKERS[i % STICKERS.length];
  x.fillRect(12, 40, 72, 600);
  // red rule like the old label stock
  x.fillStyle = "#a8432f";
  x.fillRect(12, 70, 72, 4);
  x.save();
  x.translate(c.width / 2, c.height - 70);
  x.rotate(-Math.PI / 2);
  x.textBaseline = "middle";
  const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-mono") || "monospace";
  const disp = getComputedStyle(document.documentElement).getPropertyValue("--font-display") || "sans-serif";
  x.fillStyle = "#1b1712";
  x.font = `800 34px ${disp}`;
  x.fillText(title.toUpperCase(), 0, -6, 480);
  x.font = `400 17px ${mono}`;
  x.fillStyle = "#4a4136";
  x.fillText(sub, 0, 24, 480);
  x.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

interface Tape {
  label: string;
  sub: string;
  kind: "role" | "project";
  idx: number;
  x: number;
  tilt: number;
}

export default function VHSShelf() {
  const roles = EXPERIENCE[0].roles;
  const tapes = useMemo<Tape[]>(() => {
    const list: Tape[] = [];
    const left = -ROOM.cabinet.w / 2 + 0.12;
    // projects: left end of the cabinet
    PROJECTS.forEach((p, i) =>
      list.push({ label: p.title, sub: `${p.index} · ${p.category}`, kind: "project", idx: i, x: left + i * (T.w + T.gap), tilt: 0 })
    );
    // roles: a little further in, oldest leaning on the TV side
    const rStart = left + PROJECTS.length * (T.w + T.gap) + 0.07;
    [...roles].reverse().forEach((r, i) =>
      list.push({ label: r.title.replace("Associate", "Assoc."), sub: r.tape, kind: "role", idx: roles.length - 1 - i, x: rStart + i * (T.w + T.gap), tilt: 0 })
    );
    // the last one leans
    list[list.length - 1].tilt = -0.16;
    list[list.length - 1].x += 0.03;
    return list;
  }, [roles]);

  const materials = useMemo(() => {
    const plastic = new THREE.MeshStandardMaterial({ color: "#0d0c0b", roughness: 0.45, metalness: 0.05 });
    return tapes.map((t, i) => {
      const map = spineTexture(t.label, t.sub, i);
      const spine = new THREE.MeshStandardMaterial({
        map,
        roughness: 0.75,
        emissive: new THREE.Color("#c8a97e"),
        emissiveMap: map,
        emissiveIntensity: 0,
      });
      // box faces: +x −x +y −y +z(spine) −z
      return [plastic, plastic, plastic, plastic, spine, plastic];
    });
  }, [tapes]);

  const geo = useMemo(() => new THREE.BoxGeometry(T.w, T.h, T.d), []);
  const refs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((_, delta) => {
    const s = getState();
    const k = 1 - Math.exp(-delta * 6);
    const aboutRole = Math.min(roles.length - 1, Math.floor(stage.progress[1] * roles.length * 1.15));
    tapes.forEach((t, i) => {
      const m = refs.current[i];
      if (!m) return;
      const on =
        (t.kind === "project" && s.channel === 2 && s.project === t.idx) ||
        (t.kind === "role" && s.channel === 1 && aboutRole === t.idx);
      m.position.z += ((on ? 0.13 : 0) + ROOM.cabinet.z + 0.06 - m.position.z) * k;
      const mat = (materials[i][4] as THREE.MeshStandardMaterial);
      mat.emissiveIntensity += ((on ? 0.35 : 0) - mat.emissiveIntensity) * k;
    });
  });

  return (
    <group>
      {tapes.map((t, i) => (
        <mesh
          key={`${t.kind}-${t.idx}`}
          ref={(m) => {
            refs.current[i] = m;
          }}
          geometry={geo}
          material={materials[i]}
          position={[t.x, ROOM.cabinet.h + T.h / 2 + (t.tilt ? 0.012 : 0), ROOM.cabinet.z + 0.06]}
          rotation={[0, 0, t.tilt]}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
}
