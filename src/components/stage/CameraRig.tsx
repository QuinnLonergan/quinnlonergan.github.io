"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { getState, stage } from "@/lib/scroll-store";
import { layout, prefersReducedMotion } from "./layout";

/**
 * One shot per channel. Each is described relative to the TV screen:
 *  focus — offset from screen centre the camera looks at
 *  dist / yaw / pitch — spherical camera position around focus (degrees)
 *  ndc — where on screen (NDC x) the focus lands, via filmOffset (no perspective change)
 * The rig blends between neighbouring shots from the continuous scroll position,
 * then damps toward the result so scrolling feels weighted, not mechanical.
 */
interface Shot {
  focus: [number, number, number];
  dist: number;
  yaw: number;
  pitch: number;
  ndc: number;
}

const DESKTOP: Shot[] = [
  { focus: [0.05, -0.12, 0], dist: 3.5, yaw: -26, pitch: 5, ndc: 0.4 }, // hero
  { focus: [-0.78, -0.38, -0.35], dist: 2.45, yaw: -22, pitch: 10, ndc: 0.6 }, // about: the shelf
  { focus: [0, -0.02, 0], dist: 2.4, yaw: -6, pitch: 1, ndc: 0.42 }, // projects: on the screen
  { focus: [0.1, -0.25, 0], dist: 4.6, yaw: 16, pitch: 7, ndc: 0.38 }, // contact: pull back
];

const MOBILE: Shot[] = [
  { focus: [0, 0.02, 0], dist: 3.2, yaw: -18, pitch: 5, ndc: 0 },
  { focus: [-0.55, -0.32, -0.3], dist: 2.4, yaw: -26, pitch: 9, ndc: 0 },
  { focus: [0, 0.08, 0], dist: 2.0, yaw: 0, pitch: 1, ndc: 0 },
  { focus: [0, 0.0, 0], dist: 3.9, yaw: 14, pitch: 7, ndc: 0 },
];

/** where in each section the move to the next shot happens (fraction of the section) */
const TRANSITION_START = [0.0, 0.72, 0.86, 1];

const D2R = Math.PI / 180;

function shotPose(s: Shot, out: { pos: THREE.Vector3; look: THREE.Vector3; ndc: number }) {
  out.look.set(layout.screen.x + s.focus[0], layout.screen.y + s.focus[1], layout.screen.z + s.focus[2]);
  const cp = Math.cos(s.pitch * D2R);
  out.pos.set(
    out.look.x + Math.sin(s.yaw * D2R) * s.dist * cp,
    out.look.y + Math.sin(s.pitch * D2R) * s.dist,
    out.look.z + Math.cos(s.yaw * D2R) * s.dist * cp
  );
  out.ndc = s.ndc;
}

export default function CameraRig({ mobile }: { mobile: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const reduce = useMemo(prefersReducedMotion, []);
  const shots = mobile ? MOBILE : DESKTOP;

  const tmp = useMemo(
    () => ({
      a: { pos: new THREE.Vector3(), look: new THREE.Vector3(), ndc: 0 },
      b: { pos: new THREE.Vector3(), look: new THREE.Vector3(), ndc: 0 },
      pos: new THREE.Vector3(),
      look: new THREE.Vector3(),
      curLook: new THREE.Vector3().copy(layout.screen),
      ndc: shots[0].ndc,
      init: false,
      proj: { ...shots[2] } as Shot,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useFrame((_, rawDelta) => {
    // a long frame (tab switch, GC) shouldn't make the camera lurch to catch up
    const delta = Math.min(rawDelta, 1 / 30);
    const p = Math.max(0, Math.min(3, stage.position));
    const i = Math.min(2, Math.floor(p));
    const f = p - i;
    const start = TRANSITION_START[i];
    let w = THREE.MathUtils.smoothstep(f, start, 1);
    if (p >= 3) w = 1;

    // projects: a small push per project so each "channel" has its own angle
    const shotFor = (idx: number): Shot => {
      if (idx !== 2) return shots[idx];
      const proj = getState().project;
      Object.assign(tmp.proj, shots[2]);
      tmp.proj.yaw = shots[2].yaw + (proj - 1.5) * 2.2;
      tmp.proj.dist = shots[2].dist - (proj % 2) * 0.05;
      return tmp.proj;
    };
    shotPose(shotFor(i), tmp.a);
    shotPose(shotFor(Math.min(3, i + 1)), tmp.b);

    tmp.pos.lerpVectors(tmp.a.pos, tmp.b.pos, w);
    tmp.look.lerpVectors(tmp.a.look, tmp.b.look, w);
    const ndc = THREE.MathUtils.lerp(tmp.a.ndc, tmp.b.ndc, w);

    // pointer parallax (desktop only, not with reduced motion)
    if (!mobile && !reduce) {
      tmp.pos.x += stage.pointer.x * 0.12;
      tmp.pos.y += -stage.pointer.y * 0.06;
    }

    if (!tmp.init || reduce) {
      camera.position.copy(tmp.pos);
      tmp.curLook.copy(tmp.look);
      tmp.ndc = ndc;
      tmp.init = true;
    } else {
      const k = 1 - Math.exp(-delta * 3.2);
      camera.position.lerp(tmp.pos, k);
      tmp.curLook.lerp(tmp.look, k);
      tmp.ndc += (ndc - tmp.ndc) * k;
    }
    camera.lookAt(tmp.curLook);

    // shift the frame so the TV sits beside the text column, not behind it
    const tanHalf = Math.tan((camera.fov * D2R) / 2);
    const filmOffset = -tmp.ndc * tanHalf * camera.aspect * camera.getFilmWidth();
    if (Math.abs(filmOffset - camera.filmOffset) > 1e-4) {
      camera.filmOffset = filmOffset;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
