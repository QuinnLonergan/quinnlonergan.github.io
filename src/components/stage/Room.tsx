"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, MeshReflectorMaterial } from "@react-three/drei";
import { getState, stage } from "@/lib/scroll-store";
import { ROOM, prefersReducedMotion } from "./layout";
import { fx } from "./fx";

const WALNUT = "#3a2618";
const WALNUT_DARK = "#24170f";
const WALL = "#16110d";
const FLOOR = "#0f0c0a";
const LAMP = "#ffb46b";

/** boot: lights stutter on like an old fluorescent, then settle */
function bootCurve(t: number) {
  if (t < 0.25) return 0;
  if (t < 0.32) return 0.6;
  if (t < 0.4) return 0.05;
  if (t < 0.46) return 0.8;
  if (t < 0.55) return 0.2;
  return Math.min(1, 0.4 + (t - 0.55) * 1.6);
}

function Cabinet() {
  const { w, h, d, z } = ROOM.cabinet;
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ color: WALNUT, roughness: 0.55, metalness: 0.05 }), []);
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: WALNUT_DARK, roughness: 0.7 }), []);
  const brass = useMemo(() => new THREE.MeshStandardMaterial({ color: "#b08a55", roughness: 0.3, metalness: 0.9 }), []);
  const legH = 0.1;
  const bodyH = h - legH - 0.035;
  const doors = 3;
  const dw = (w - 0.08) / doors;
  return (
    <group position={[0, 0, z]}>
      {/* top */}
      <mesh material={wood} position={[0, h - 0.0175, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.035, d]} />
      </mesh>
      {/* body */}
      <mesh material={dark} position={[0, legH + bodyH / 2, -0.01]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.04, bodyH, d - 0.04]} />
      </mesh>
      {/* door fronts */}
      {Array.from({ length: doors }).map((_, i) => (
        <group key={i} position={[-w / 2 + 0.04 + dw * (i + 0.5), legH + bodyH / 2, d / 2 - 0.02]}>
          <mesh material={wood} castShadow receiveShadow>
            <boxGeometry args={[dw - 0.012, bodyH - 0.03, 0.02]} />
          </mesh>
          <mesh material={brass} position={[0, bodyH * 0.18, 0.016]}>
            <boxGeometry args={[0.12, 0.012, 0.012]} />
          </mesh>
        </group>
      ))}
      {/* legs */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} material={dark} position={[sx * (w / 2 - 0.1), legH / 2, sz * (d / 2 - 0.1)]}>
            <cylinderGeometry args={[0.018, 0.012, legH, 8]} />
          </mesh>
        ))
      )}
    </group>
  );
}

function Lamp({ lightRef, shadeRef }: { lightRef: React.RefObject<THREE.PointLight>; shadeRef: React.RefObject<THREE.MeshStandardMaterial> }) {
  const { w, h, z } = ROOM.cabinet;
  const metal = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1c1814", roughness: 0.35, metalness: 0.7 }), []);
  return (
    <group position={[w / 2 - 0.32, h, z - 0.05]}>
      <mesh material={metal} position={[0, 0.015, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.1, 0.03, 32]} />
      </mesh>
      <mesh material={metal} position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.008, 0.008, 0.58, 8]} />
      </mesh>
      {/* shade, open both ends, lit from inside */}
      <mesh position={[0, 0.62, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.17, 0.2, 40, 1, true]} />
        <meshStandardMaterial
          ref={shadeRef}
          color="#d9c3a0"
          roughness={0.9}
          side={THREE.DoubleSide}
          emissive={LAMP}
          emissiveIntensity={0}
        />
      </mesh>
      <pointLight ref={lightRef} position={[0, 0.56, 0]} color={LAMP} intensity={0} distance={5} decay={1.6} />
    </group>
  );
}

export default function Room({ quality }: { quality: "high" | "low" }) {
  const lamp = useRef<THREE.PointLight>(null);
  const shade = useRef<THREE.MeshStandardMaterial>(null);
  const key = useRef<THREE.SpotLight>(null);
  const ambient = useRef<THREE.AmbientLight>(null);
  const start = useRef(performance.now());
  const reduce = useMemo(prefersReducedMotion, []);
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, ROOM.cabinet.h + 0.4, ROOM.cabinet.z);
    return o;
  }, []);

  useFrame(() => {
    const t = (performance.now() - start.current) / 1000;
    const boot = reduce ? 1 : bootCurve(t);
    // dim toward the end of the broadcast (contact), keep the TV as the light
    const contact = THREE.MathUtils.smoothstep(stage.position, 2.75, 3.2);
    const off = getState().power ? 0 : 0.35;
    const room = boot * (1 - 0.5 * contact) * (1 - off);
    fx.room = room;
    if (lamp.current) lamp.current.intensity = 2.4 * room;
    if (shade.current) shade.current.emissiveIntensity = 0.9 * room;
    if (key.current) key.current.intensity = 14 * room;
    if (ambient.current) ambient.current.intensity = 0.06 + 0.06 * room;
  });

  return (
    <>
      <ambientLight ref={ambient} color="#ffdcb4" intensity={0.06} />
      <primitive object={target} />
      <spotLight
        ref={key}
        position={[-1.6, 3.2, 2.2]}
        target={target}
        angle={0.42}
        penumbra={1}
        color="#ffe2bf"
        intensity={0}
        decay={1.5}
        distance={9}
      />
      {/* cool rim from behind-left, separates the TV from the wall */}
      <directionalLight position={[-3, 2.5, -3]} color="#8aa0c8" intensity={0.35} />

      <Environment resolution={64} frames={1}>
        <Lightformer form="rect" intensity={1.2} color="#ffd9ad" position={[-2, 3, 3]} scale={[3, 1.5, 1]} />
        <Lightformer form="rect" intensity={0.5} color="#c8a97e" position={[3, 1, 2]} scale={[2, 2, 1]} />
        <Lightformer form="ring" intensity={0.8} color="#ffffff" position={[0, 2, 4]} scale={0.8} />
      </Environment>

      {/* wall + baseboard */}
      <mesh position={[0, 3, ROOM.wallZ]} receiveShadow>
        <planeGeometry args={[30, 8]} />
        <meshStandardMaterial color={WALL} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.05, ROOM.wallZ + 0.01]}>
        <boxGeometry args={[30, 0.1, 0.02]} />
        <meshStandardMaterial color="#0e0b08" roughness={0.8} />
      </mesh>

      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        {quality === "high" ? (
          <MeshReflectorMaterial
            blur={[400, 120]}
            resolution={512}
            mixBlur={1}
            mixStrength={1.4}
            mirror={0.4}
            roughness={0.85}
            depthScale={1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color={FLOOR}
            metalness={0.4}
          />
        ) : (
          <meshStandardMaterial color={FLOOR} roughness={0.8} metalness={0.2} />
        )}
      </mesh>

      <Cabinet />
      <Lamp lightRef={lamp} shadeRef={shade} />
      <ContactShadows
        position={[0, 0.002, ROOM.cabinet.z]}
        scale={[ROOM.cabinet.w * 1.6, ROOM.cabinet.d * 3]}
        opacity={0.75}
        blur={2.4}
        far={1}
        resolution={256}
        frames={1}
        color="#000000"
      />
    </>
  );
}
