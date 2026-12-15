"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Bloom, ChromaticAberration, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import { fx } from "./fx";

/** Bloom on the screen + lamp, film grain (replaces the old CPU grain canvas),
 *  vignette, and chromatic aberration that spikes on each channel change. */
export default function Effects() {
  const offset = useMemo(() => new THREE.Vector2(0.0004, 0.0002), []);

  useFrame((_, delta) => {
    fx.kick = Math.max(0, fx.kick - delta / 0.4);
    const k = 0.0004 + fx.kick * fx.kick * 0.0025;
    // the effect's uniform holds this same Vector2, so mutating it is enough
    offset.set(k, k * 0.5);
  });

  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom mipmapBlur luminanceThreshold={0.95} luminanceSmoothing={0.15} intensity={0.6} radius={0.7} />
      <ChromaticAberration offset={offset} radialModulation={false} modulationOffset={0} />
      <Noise premultiply blendFunction={BlendFunction.ADD} opacity={0.32} />
      <Vignette offset={0.28} darkness={0.78} />
    </EffectComposer>
  );
}
