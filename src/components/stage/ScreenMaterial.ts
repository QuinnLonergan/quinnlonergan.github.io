import * as THREE from "three";

/**
 * CRT tube shader for the TV's screen mesh.
 * Ported from the original full-page post shader (barrel warp, RGB split,
 * scanlines, vignette) and extended with:
 *   uStatic — channel-change snow, 0..1
 *   uPower  — power-on/off: dot → line → full raster, with flash + snow
 *   uVBand  — the screen mesh only uses v ∈ [0.1218, 0.8782] of its UV space
 */

const vertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;

uniform sampler2D uTex;
uniform sampler2D uTexPrev;
uniform float uMix;
uniform float uTime;
uniform float uStatic;
uniform float uPower;
uniform float uWarp;
uniform float uScan;
uniform float uRgb;
uniform float uBrightness;
uniform vec2  uVBand;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec2 barrel(vec2 uv, float k) {
  vec2 cc = uv - 0.5;
  float r2 = dot(cc, cc);
  float zoom = 1.0 + k * 0.12;
  return 0.5 + cc * (1.0 + k * r2 * r2) / zoom;
}

void main() {
  // mesh UV → 0..1 screen space (the tube's v runs bottom-up relative to our canvases)
  vec2 suv = vec2(vUv.x, 1.0 - (vUv.y - uVBand.x) / (uVBand.y - uVBand.x));
  vec2 uv = barrel(suv, uWarp);

  // power: horizontal line first, then vertical opening
  float lw = smoothstep(0.0, 0.18, uPower);
  float lh = mix(0.006, 1.0, smoothstep(0.18, 0.62, uPower));
  vec2 c = uv - 0.5;
  float inside = step(abs(c.x), lw * 0.5) * step(abs(c.y), lh * 0.5);
  // squash content into the open band, like a real tube collapsing
  vec2 cuv = vec2(c.x / max(lw, 0.001), c.y / max(lh, 0.001)) + 0.5;

  float clip = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);

  // rolling horizontal jitter during static
  float jitter = (hash(vec2(floor(cuv.y * 90.0), floor(uTime * 30.0))) - 0.5) * 0.02 * uStatic;
  vec2 tuv = cuv + vec2(jitter, 0.0);

  float shift = uRgb * 0.004 + uStatic * 0.01;
  vec3 cur, prev;
  cur.r = texture2D(uTex, vec2(tuv.x - shift, tuv.y)).r;
  cur.g = texture2D(uTex, tuv).g;
  cur.b = texture2D(uTex, vec2(tuv.x + shift, tuv.y)).b;
  prev.r = texture2D(uTexPrev, vec2(tuv.x - shift, tuv.y)).r;
  prev.g = texture2D(uTexPrev, tuv).g;
  prev.b = texture2D(uTexPrev, vec2(tuv.x + shift, tuv.y)).b;
  // crossfade between frames of the same channel
  vec3 col = mix(prev, cur, uMix);

  // snow: warm-tinted, at roughly the old 2px static resolution
  float snowAmt = max(uStatic, 1.0 - smoothstep(0.62, 1.0, uPower));
  float n = hash(floor(uv * vec2(320.0, 240.0)) + fract(uTime * 7.13) * 100.0);
  vec3 snow = vec3(n) * vec3(0.92, 0.8, 0.62);
  float band = smoothstep(0.0, 0.02, abs(fract(uv.y * 3.0 - uTime * 1.7) - 0.5));
  snow *= mix(1.35, 1.0, band);
  col = mix(col, snow, snowAmt * 0.92);

  // flash as the raster opens
  float flash = (1.0 - smoothstep(0.3, 0.8, uPower)) * step(0.001, uPower);
  col = mix(col, vec3(1.0, 0.95, 0.88), flash * 0.85);

  // scanlines (faded out when they get finer than a pixel, so they never moiré) + vignette
  float line = uv.y * 240.0;
  float lineAA = 1.0 - smoothstep(0.3, 0.6, fwidth(line));
  float scan = 1.0 - uScan * 0.28 * lineAA * (1.0 - smoothstep(0.25, 0.75, abs(fract(line) - 0.5) * 2.0));
  vec2 vc = (uv - 0.5) * 2.0;
  float vign = 1.0 - 0.28 * pow(length(vc), 2.2);
  vign -= 0.22 * pow(abs(vc.x * vc.y), 0.6);

  col *= scan * vign * clip * inside * uBrightness;

  // glass: faint reflection band across the top-left of the tube
  float glass = smoothstep(0.55, 0.0, length((suv - vec2(0.2, 0.15)) * vec2(1.0, 1.6))) * 0.05;
  col += vec3(glass);

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

export function createScreenMaterial(initial: THREE.Texture) {
  return new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    toneMapped: false,
    uniforms: {
      uTex: { value: initial },
      uTexPrev: { value: initial },
      uMix: { value: 1 },
      uTime: { value: 0 },
      uStatic: { value: 0 },
      uPower: { value: 0 },
      uWarp: { value: 0.35 },
      uScan: { value: 0.7 },
      uRgb: { value: 0.35 },
      uBrightness: { value: 1.55 },
      uVBand: { value: new THREE.Vector2(0.1218, 0.8782) },
    },
  });
}

export type ScreenMaterial = ReturnType<typeof createScreenMaterial>;
