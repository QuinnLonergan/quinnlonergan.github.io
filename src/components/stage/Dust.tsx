"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { layout } from "./layout";
import { fx } from "./fx";

/** Dust motes drifting in the light the screen throws into the room. */

const vertex = /* glsl */ `
uniform float uTime;
uniform float uPixel;
uniform vec3 uScreen;
attribute float aSeed;
varying float vBeam;
varying float vSeed;
void main() {
  vec3 p = position;
  float t = uTime * 0.06 + aSeed * 40.0;
  p.x += sin(t * 1.3 + aSeed * 7.0) * 0.12;
  p.y = 0.3 + mod(position.y - 0.3 + uTime * 0.015 * (0.4 + aSeed), 1.6);
  p.z += cos(t + aSeed * 3.0) * 0.1;
  // brightness: inside the cone in front of the screen
  vec3 d = p - uScreen;
  float ahead = max(d.z, 0.0);
  float radial = length(d.xy) / (0.25 + ahead * 0.45);
  vBeam = smoothstep(1.0, 0.0, radial) * smoothstep(0.0, 0.25, ahead) * smoothstep(3.0, 0.5, ahead);
  vSeed = aSeed;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  // capped, so motes drifting past the lens never balloon into big blurry orbs
  gl_PointSize = min(uPixel * (0.6 + aSeed * 1.4) * (1.0 / -mv.z), uPixel * 0.25);
  gl_Position = projectionMatrix * mv;
}`;

const fragment = /* glsl */ `
uniform vec3 uColor;
uniform float uPower;
varying float vBeam;
varying float vSeed;
void main() {
  float r = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, r);
  float alpha = a * (0.04 + vBeam * 0.55) * uPower * (0.5 + vSeed * 0.5);
  gl_FragColor = vec4(uColor * (1.0 + vBeam), alpha);
}`;

export default function Dust({ count = 420 }: { count?: number }) {
  const mat = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 3.2;
      pos[i * 3 + 1] = 0.3 + Math.random() * 1.6;
      pos[i * 3 + 2] = -0.4 + Math.random() * 3.0;
      seed[i] = Math.random();
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    return g;
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixel: { value: 30 },
      uPower: { value: 0 },
      uScreen: { value: layout.screen.clone() },
      uColor: { value: new THREE.Color("#e8d2ab") },
    }),
    []
  );

  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uPower.value = fx.power;
    uniforms.uPixel.value = 30 * state.gl.getPixelRatio();
    uniforms.uScreen.value.copy(layout.screen);
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={mat}
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
