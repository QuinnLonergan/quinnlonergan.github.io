"use client";

import { Suspense, useEffect, useState } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { useBroadcast } from "@/lib/scroll-store";
import TV from "./TV";
import Room from "./Room";
import VHSShelf from "./VHSShelf";
import Dust from "./Dust";
import CameraRig from "./CameraRig";
import Effects from "./Effects";
import { isMobileViewport } from "./layout";

export default function Stage() {
  const [mobile, setMobile] = useState(isMobileViewport);
  const [quality, setQuality] = useState<"high" | "low">(() => (isMobileViewport() ? "low" : "high"));
  const channel = useBroadcast((s) => s.channel);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 899px)");
    const on = () => setMobile(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  return (
    <Canvas
      className="stage__canvas"
      dpr={quality === "high" ? [1, 1.75] : [1, 1.25]}
      gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 30, near: 0.1, far: 40, position: [-1.5, 1.4, 3.6] }}
      onCreated={({ gl, scene }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        scene.background = new THREE.Color("#0d0b09");
        scene.fog = new THREE.Fog("#0d0b09", 5, 12);
      }}
    >
      <PerformanceMonitor onDecline={() => setQuality("low")} flipflops={2} />
      <Suspense fallback={null}>
        <Room quality={quality} />
        <TV interactive={channel === 0} />
        <VHSShelf />
        <Dust count={mobile ? 180 : 420} />
      </Suspense>
      <CameraRig mobile={mobile} />
      {quality === "high" && <Effects />}
    </Canvas>
  );
}
