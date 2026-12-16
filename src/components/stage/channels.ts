import * as THREE from "three";
import { PROJECTS } from "@/content/projects";
import { PROFILE } from "@/content/experience";

/**
 * Everything shown on the TV is a 4:3 CanvasTexture built here.
 * The CRT look (warp, scanlines, RGB split, static) is added by ScreenMaterial.
 */

export const SCREEN_W = 1024;
export const SCREEN_H = 768;

const C = {
  base: "#0b0907",
  surface: "#15120e",
  text: "#ede5d8",
  muted: "#8a7f72",
  accent: "#c8a97e",
};

export interface Channel {
  texture: THREE.CanvasTexture;
  /** average colour, used to tint the light the screen casts into the room */
  glow: THREE.Color;
  /** screen brightness for this picture: light images (e.g. white app UIs) are turned down */
  brightness: number;
  /** redraw hook for live channels (timecode) */
  tick?: (seconds: number) => void;
}

function fontVar(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

const F = {
  display: () => fontVar("--font-display", "Archivo, sans-serif"),
  mono: () => fontVar("--font-mono", "'DM Mono', monospace"),
  serif: () => fontVar("--font-serif", "'Instrument Serif', serif"),
};

function makeCanvas() {
  const c = document.createElement("canvas");
  c.width = SCREEN_W;
  c.height = SCREEN_H;
  // CPU-backed on purpose: reading pixels from a GPU canvas (for the brightness/glow sample)
  // makes the main thread wait for the GPU to drain, a visible hitch on every channel change.
  c.getContext("2d", { willReadFrequently: true });
  return c;
}

function toTexture(canvas: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  // glTF UVs have their origin top-left
  t.flipY = false;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

/** One tiny sample of the picture: its average colour (the room light) and how bright it reads. */
let sampler: CanvasRenderingContext2D | null = null;
function analyse(canvas: HTMLCanvasElement) {
  if (!sampler) {
    const s = document.createElement("canvas");
    s.width = 16;
    s.height = 12;
    sampler = s.getContext("2d", { willReadFrequently: true })!;
  }
  sampler.clearRect(0, 0, 16, 12);
  sampler.drawImage(canvas, 0, 0, 16, 12);
  const d = sampler.getImageData(0, 0, 16, 12).data;
  let r = 0, g = 0, b = 0, lum = 0, bright = 0;
  for (let i = 0; i < d.length; i += 4) {
    r += d[i];
    g += d[i + 1];
    b += d[i + 2];
    const l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
    lum += l;
    if (l > 0.7) bright++;
  }
  const n = d.length / 4;

  // Light pictures would blow out under the tube's gain + bloom, dark ones need a lift.
  // A white phone UI on a dark background has a low average but still glares: weight bright area.
  const metric = Math.max(lum / n, (bright / n) * 2);
  // the shader works in linear light: 0.45 still reads as ~70% on screen
  const brightness = THREE.MathUtils.lerp(1.15, 0.45, THREE.MathUtils.smoothstep(metric, 0.1, 0.4));

  const glow = new THREE.Color(r / n / 255, g / n / 255, b / n / 255);
  // keep it warm and never fully dark: this is a light source
  const hsl = { h: 0, s: 0, l: 0 };
  glow.getHSL(hsl);
  glow.setHSL(hsl.h, Math.min(0.55, hsl.s), Math.max(0.55, hsl.l));
  return { glow, brightness };
}

function finish(canvas: HTMLCanvasElement): Channel {
  return { texture: toTexture(canvas), ...analyse(canvas) };
}

/* ── OSD: the on-screen-display chrome every channel shares ── */

function osd(x: CanvasRenderingContext2D, ch: string, name: string, right = "▶ PLAY") {
  x.save();
  x.font = `400 30px ${F.mono()}`;
  x.textBaseline = "top";
  x.shadowColor = "rgba(0,0,0,0.9)";
  x.shadowBlur = 6;
  x.fillStyle = C.accent;
  x.fillText(`CH ${ch}`, 64, 56);
  x.fillStyle = C.text;
  x.fillText(name.toUpperCase(), 64 + x.measureText(`CH ${ch}  `).width, 56);
  x.textAlign = "right";
  x.fillStyle = C.text;
  x.fillText(right, SCREEN_W - 64, 56);
  x.restore();
}

function background(x: CanvasRenderingContext2D) {
  const g = x.createRadialGradient(SCREEN_W / 2, SCREEN_H / 2, 40, SCREEN_W / 2, SCREEN_H / 2, SCREEN_W * 0.7);
  g.addColorStop(0, C.surface);
  g.addColorStop(1, C.base);
  x.fillStyle = g;
  x.fillRect(0, 0, SCREEN_W, SCREEN_H);
}

function timecode(s: number) {
  const h = String(Math.floor(s / 3600)).padStart(2, "0");
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const sec = String(s % 60).padStart(2, "0");
  return `${h}:${m}:${sec}`;
}

/* ── CH 01: station ident ── */

export function identChannel(): Channel {
  const canvas = makeCanvas();
  const x = canvas.getContext("2d")!;
  const draw = (seconds: number) => {
    background(x);
    osd(x, "01", "Home");
    x.textAlign = "center";
    x.textBaseline = "alphabetic";
    x.fillStyle = C.text;
    x.font = `800 132px ${F.display()}`;
    (x as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "-4px";
    const [first, last] = PROFILE.name.split(" ");
    x.fillText(first, SCREEN_W / 2, 360);
    x.fillText(last, SCREEN_W / 2, 480);
    (x as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
    x.font = `italic 400 44px ${F.serif()}`;
    x.fillStyle = C.accent;
    x.fillText(PROFILE.signoff, SCREEN_W / 2, 560);
    x.font = `400 28px ${F.mono()}`;
    x.fillStyle = C.muted;
    x.textAlign = "left";
    x.fillText("● REC", 64, SCREEN_H - 64);
    x.textAlign = "right";
    x.fillText(timecode(seconds), SCREEN_W - 64, SCREEN_H - 64);
  };
  draw(0);
  const texture = toTexture(canvas);
  return {
    texture,
    ...analyse(canvas),
    tick: (s) => {
      draw(s);
      texture.needsUpdate = true;
    },
  };
}

/* ── CH 02: test card (warm-shifted SMPTE bars) ── */

export function testCardChannel(): Channel {
  const canvas = makeCanvas();
  const x = canvas.getContext("2d")!;
  const bars = ["#d9cfbf", "#cdb978", "#7fb0a6", "#86a66b", "#a9708f", "#a65a4a", "#4f5f8f"];
  const bw = SCREEN_W / bars.length;
  bars.forEach((c, i) => {
    x.fillStyle = c;
    x.fillRect(i * bw, 0, bw + 1, SCREEN_H * 0.68);
  });
  const lower = ["#4f5f8f", C.base, "#a9708f", C.base, "#7fb0a6", C.base, "#d9cfbf"];
  lower.forEach((c, i) => {
    x.fillStyle = c;
    x.fillRect(i * bw, SCREEN_H * 0.68, bw + 1, SCREEN_H * 0.08);
  });
  x.fillStyle = C.base;
  x.fillRect(0, SCREEN_H * 0.76, SCREEN_W, SCREEN_H * 0.24);
  // circle
  x.strokeStyle = C.text;
  x.lineWidth = 4;
  x.beginPath();
  x.arc(SCREEN_W / 2, SCREEN_H * 0.4, 210, 0, Math.PI * 2);
  x.stroke();
  x.fillStyle = "rgba(11,9,7,0.85)";
  x.fillRect(SCREEN_W / 2 - 230, SCREEN_H * 0.4 - 48, 460, 96);
  x.font = `800 60px ${F.display()}`;
  x.fillStyle = C.text;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText("ABOUT", SCREEN_W / 2, SCREEN_H * 0.4 + 2);
  x.font = `400 30px ${F.mono()}`;
  x.fillStyle = C.accent;
  x.fillText(`${PROFILE.role.toUpperCase()} · EST. 2022`, SCREEN_W / 2, SCREEN_H * 0.88);
  osd(x, "02", "About");
  return finish(canvas);
}

/* ── CH 04: stand by / message received ── */

export function cardChannel(kind: "standby" | "received" | "error"): Channel {
  const canvas = makeCanvas();
  const x = canvas.getContext("2d")!;
  background(x);
  osd(x, "04", "Contact", kind === "standby" ? "❚❚ HOLD" : "■ END");
  x.textAlign = "center";
  x.textBaseline = "middle";
  // frame
  x.strokeStyle = C.accent;
  x.lineWidth = 3;
  x.strokeRect(120, 210, SCREEN_W - 240, 340);
  const title = kind === "standby" ? "PLEASE STAND BY" : kind === "received" ? "MESSAGE RECEIVED" : "SIGNAL LOST";
  const sub =
    kind === "standby"
      ? "Have a project in mind? Leave a message."
      : kind === "received"
        ? "Thanks for tuning in. Talk soon."
        : "Try again, or email me directly.";
  x.font = `800 76px ${F.display()}`;
  x.fillStyle = C.text;
  x.fillText(title, SCREEN_W / 2, 340);
  x.font = `italic 400 44px ${F.serif()}`;
  x.fillStyle = C.accent;
  x.fillText(sub, SCREEN_W / 2, 430);
  x.font = `400 28px ${F.mono()}`;
  x.fillStyle = C.muted;
  x.fillText(PROFILE.email.toUpperCase(), SCREEN_W / 2, SCREEN_H - 90);
  return finish(canvas);
}

/* ── CH 03: projects ── */

const imageCache = new Map<string, Promise<ImageBitmap>>();

/**
 * Fetch + decode on a background thread. An <img> (even after img.decode()) gets decoded
 * again, synchronously, the moment it's drawn into a canvas: 20-30 ms per screenshot,
 * landing right on a channel change.
 */
const MAX_BITMAPS = 8;

export function loadImage(src: string) {
  let p = imageCache.get(src);
  if (p) {
    imageCache.delete(src);
    imageCache.set(src, p);
  } else {
    p = fetch(src)
      .then((r) => {
        if (!r.ok) throw new Error(`${r.status} ${src}`);
        return r.blob();
      })
      .then((b) => createImageBitmap(b));
    imageCache.set(src, p);
    p.catch(() => imageCache.delete(src));
    // decoded pixels are big: keep only the most recent few (channel textures are cached separately)
    while (imageCache.size > MAX_BITMAPS) {
      const [oldest, old] = imageCache.entries().next().value as [string, Promise<ImageBitmap>];
      imageCache.delete(oldest);
      // let any draw already waiting on it finish first
      old.then((b) => setTimeout(() => b.close(), 2000)).catch(() => {});
    }
  }
  return p;
}

function roundRect(x: CanvasRenderingContext2D, px: number, py: number, w: number, h: number, r: number) {
  x.beginPath();
  x.moveTo(px + r, py);
  x.arcTo(px + w, py, px + w, py + h, r);
  x.arcTo(px + w, py + h, px, py + h, r);
  x.arcTo(px, py + h, px, py, r);
  x.arcTo(px, py, px + w, py, r);
  x.closePath();
}

/**
 * Landscape: the frame fills the screen (cover).
 * Portrait (phone screens): the current shot plus its neighbours, side by side,
 * centre one bigger — reads as a contact sheet on a 4:3 tube.
 */
export async function projectChannel(projectIdx: number, imageIdx: number): Promise<Channel> {
  const p = PROJECTS[projectIdx];
  const canvas = makeCanvas();
  const x = canvas.getContext("2d")!;
  background(x);

  if (p.orientation === "landscape") {
    const img = await loadImage(p.images[imageIdx].src);
    const s = Math.max(SCREEN_W / img.width, SCREEN_H / img.height);
    const w = img.width * s;
    const h = img.height * s;
    x.drawImage(img, (SCREEN_W - w) / 2, (SCREEN_H - h) / 2, w, h);
    // darken the top band so the OSD reads
    const g = x.createLinearGradient(0, 0, 0, 180);
    g.addColorStop(0, "rgba(0,0,0,0.65)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, SCREEN_W, 180);
  } else {
    const n = p.images.length;
    const order = [(imageIdx - 1 + n) % n, imageIdx, (imageIdx + 1) % n];
    // centre shot at full resolution so small app text stays readable on the tube
    const imgs = await Promise.all(order.map((i, k) => loadImage(k === 1 ? p.images[i].src : p.images[i].sm)));
    const centerH = SCREEN_H * 0.76;
    const sideH = SCREEN_H * 0.62;
    const gap = 36;
    const widths = imgs.map((img, i) => (img.width / img.height) * (i === 1 ? centerH : sideH));
    const total = widths[0] + widths[1] + widths[2] + gap * 2;
    let cx = (SCREEN_W - total) / 2;
    imgs.forEach((img, i) => {
      const h = i === 1 ? centerH : sideH;
      const w = widths[i];
      const y = (SCREEN_H - h) / 2 + 36;
      x.save();
      roundRect(x, cx, y, w, h, 18);
      x.clip();
      x.globalAlpha = i === 1 ? 1 : 0.45;
      x.drawImage(img, cx, y, w, h);
      x.restore();
      if (i === 1) {
        x.strokeStyle = "rgba(200,169,126,0.6)";
        x.lineWidth = 3;
        roundRect(x, cx, y, w, h, 18);
        x.stroke();
      }
      cx += w + gap;
    });
  }

  osd(x, "03", p.title);
  x.save();
  x.font = `400 28px ${F.mono()}`;
  x.textBaseline = "alphabetic";
  x.shadowColor = "rgba(0,0,0,0.9)";
  x.shadowBlur = 6;
  x.fillStyle = C.text;
  x.textAlign = "right";
  x.fillText(`${String(imageIdx + 1).padStart(2, "0")} / ${String(p.images.length).padStart(2, "0")}`, SCREEN_W - 64, SCREEN_H - 56);
  x.textAlign = "left";
  x.fillStyle = C.accent;
  x.fillText(p.category.toUpperCase(), 64, SCREEN_H - 56);
  x.restore();

  return finish(canvas);
}
