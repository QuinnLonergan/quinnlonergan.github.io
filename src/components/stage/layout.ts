import * as THREE from "three";

/** World-space layout of the room. Units ≈ 0.45 m (the TV is ~1.05 wide). */
export const ROOM = {
  cabinet: { w: 2.7, h: 0.52, d: 0.72, z: -0.62 },
  wallZ: -1.05,
  tvWidth: 1.05,
};

/** Filled in by <TV/> once the model is loaded and normalised. */
export const layout = {
  screen: new THREE.Vector3(0, 1.02, -0.12),
  screenSize: new THREE.Vector2(0.49, 0.37),
  ready: false,
};

export const isMobileViewport = () =>
  typeof window !== "undefined" && window.matchMedia("(max-width: 899px)").matches;

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
