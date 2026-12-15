# Design system — "Late Night Broadcast"

**Signature:** One TV in a dark room. Scrolling the page changes the channel (CH-01 Home → CH-02 About → CH-03 Projects → CH-04 Contact). Projects play on the TV's actual screen through a CRT shader.

**Stack:** Next 14 static export → GitHub Pages · React 18 · R3F 8 / drei 9 / postprocessing 2 · GSAP 3.12.5 + ScrollTrigger

## Direction
- Depth: real 3D stage behind a crisp DOM layer; 1px borders at ~10% opacity in the DOM; no box-shadows
- Motion: cinematic. Camera is damped toward per-section keyframes; DOM uses masked line reveals with the `cinematic` ease (0.25, 0.1, 0, 1)
- Typography: dominant. Archivo 800 display, line height 0.9, tracking −0.03em · DM Mono labels, 0.2em tracking, uppercase · Instrument Serif italic for the voice lines
- Color: warm near-black + one accent
  - base `#0d0b09` · surface `#141210` · border `#2a2520`
  - text `#ede5d8` · muted `#8a7f72` · accent `#c8a97e`
  - The one moment of intensity is the screen glow itself
- Spatial: generous; content sits in one column against the stage, never over the TV

## Rules
- All text is real DOM (selectable, accessible). WebGL is decoration plus enhancement; the site works without it.
- One renderer and one rAF loop (R3F). Nothing else runs per-frame.
- Content lives in `src/content/*`; the DOM and the stage both read from it.
- `prefers-reduced-motion`: no camera moves, no static bursts, no flicker.

## Assets
- `public/crt_tv.glb`: "CRT TV" by Timothy Ahene (Sketchfab Standard license). Compressed with gltf-transform (meshopt + WebP, 1k). The screen is the mesh using the `TVScreen` material.
- `public/images/projects/<slug>/<n>.webp` (1600px) and `<n>-sm.webp` (800px)
