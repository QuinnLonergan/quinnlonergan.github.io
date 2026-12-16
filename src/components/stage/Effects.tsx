"use client";

import { memo } from "react";
import { Bloom, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";

/** Bloom on the screen + lamp, film grain and vignette, merged into one effect pass.
 *  Memoised with no props: EffectComposer rebuilds its passes (and recompiles their
 *  shaders) whenever it re-renders, which used to happen on every channel change. */
function Effects() {
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom mipmapBlur levels={6} luminanceThreshold={0.95} luminanceSmoothing={0.15} intensity={0.6} radius={0.7} />
      <Noise premultiply blendFunction={BlendFunction.ADD} opacity={0.32} />
      <Vignette offset={0.28} darkness={0.78} />
    </EffectComposer>
  );
}

export default memo(Effects);
