"use client";

import { Suspense, useEffect, useState } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import TV from "./TV";
import Room from "./Room";
import VHSShelf from "./VHSShelf";
import Dust from "./Dust";
import CameraRig from "./CameraRig";
import Effects from "./Effects";
import { isMobileViewport } from "./layout";

/**
 * The stage never re-renders on scroll or channel changes: everything that moves
 * reads the store inside useFrame. Re-rendering here would rebuild the effect
 * composer (and recompile its shaders) on every section change.
 */
export default function Stage() {
  const [mobile, setMobile] = useState(isMobileViewport);
  // decided once: switching tiers mid-scroll swaps materials and recompiles shaders (a visible hitch)
  const [effects] = useState(() => !isMobileViewport());
  const [maxDpr, setMaxDpr] = useState(() => Math.min(isMobileViewport() ? 1.25 : 1.5, window.devicePixelRatio || 1));

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 899px)");
    const on = () => setMobile(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  return (
    <Canvas
      className="stage__canvas"
      dpr={[1, maxDpr]}
      gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 30, near: 0.1, far: 40, position: [-1.5, 1.4, 3.6] }}
      onCreated={({ gl, scene }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        scene.background = new THREE.Color("#0d0b09");
        scene.fog = new THREE.Fog("#0d0b09", 5, 12);
      }}
    >
      {/* a struggling GPU only loses resolution, once — never materials or effects */}
      <PerformanceMonitor onDecline={() => setMaxDpr(1)} flipflops={1} />
      <Suspense fallback={null}>
        <Room />
        <TV />
        <VHSShelf />
        <Dust count={mobile ? 180 : 360} />
      </Suspense>
      <CameraRig mobile={mobile} />
      {effects && <Effects />}
    </Canvas>
  );
}
