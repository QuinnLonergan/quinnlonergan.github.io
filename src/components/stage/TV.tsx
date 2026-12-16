"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { PresentationControls, useGLTF } from "@react-three/drei";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { getState, setState, useBroadcast, type BroadcastState } from "@/lib/scroll-store";
import { PROJECTS } from "@/content/projects";
import { createScreenMaterial } from "./ScreenMaterial";
import {
  cardChannel,
  identChannel,
  projectChannel,
  testCardChannel,
  type Channel,
} from "./channels";
import { ROOM, layout, prefersReducedMotion } from "./layout";
import { fx } from "./fx";

RectAreaLightUniformsLib.init();

const MODEL = "/crt_tv.glb";

function channelKey(s: BroadcastState) {
  switch (s.channel) {
    case 0:
      return "ident";
    case 1:
      return "testcard";
    case 2:
      return `p:${s.project}:${s.images[s.project] ?? 0}`;
    default:
      return s.formStatus === "sent" ? "received" : s.formStatus === "error" ? "error" : "standby";
  }
}

async function buildChannel(key: string): Promise<Channel> {
  if (key === "ident") return identChannel();
  if (key === "testcard") return testCardChannel();
  if (key === "received" || key === "error" || key === "standby") return cardChannel(key);
  const [, p, i] = key.split(":");
  return projectChannel(Number(p), Number(i));
}

/** run work when the main thread is free, so it never lands on a scroll frame */
function idle(fn: () => void, timeout = 1200) {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(fn, { timeout });
  else window.setTimeout(fn, 60);
}

/** project pictures kept on the GPU at once (each is ~4 MB with mipmaps) */
const MAX_PROJECT_TEXTURES = 8;

export default function TV() {
  const { scene } = useGLTF(MODEL);
  const gl = useThree((s) => s.gl);
  const interactive = useBroadcast((s) => s.channel === 0);
  const reduce = useMemo(prefersReducedMotion, []);

  // ── Normalise the model, find the screen, swap in the CRT shader ──
  const { model, material, screenLocal, screenSize } = useMemo(() => {
    const model = scene.clone(true);
    let screenMesh = null as THREE.Mesh | null;
    model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      m.receiveShadow = true;
      const mat = m.material as THREE.MeshStandardMaterial;
      if (mat?.name === "TVScreen") screenMesh = m;
      else if (mat) {
        mat.envMapIntensity = 0.6;
      }
    });

    // scale to ROOM.tvWidth, sit on the cabinet, back against the wall
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const s = ROOM.tvWidth / size.x;
    model.scale.setScalar(s);
    model.updateMatrixWorld(true);

    // make the screen face +z
    if (screenMesh) {
      const sc = new THREE.Box3().setFromObject(screenMesh).getCenter(new THREE.Vector3());
      const bc = new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3());
      if (sc.z < bc.z) {
        model.rotation.y = Math.PI;
        model.updateMatrixWorld(true);
      }
    }
    const b2 = new THREE.Box3().setFromObject(model);
    const c2 = b2.getCenter(new THREE.Vector3());
    model.position.x -= c2.x;
    model.position.y += ROOM.cabinet.h - b2.min.y;
    model.position.z += ROOM.wallZ + 0.12 - b2.min.z;
    model.updateMatrixWorld(true);

    const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    blank.needsUpdate = true;
    const material = createScreenMaterial(blank);
    const screenLocal = new THREE.Vector3();
    const screenSize = new THREE.Vector2(0.49, 0.37);
    if (screenMesh) {
      const sm = screenMesh as THREE.Mesh;
      sm.material = material;
      sm.castShadow = false;
      const sb = new THREE.Box3().setFromObject(sm);
      sb.getCenter(screenLocal);
      const ss = sb.getSize(new THREE.Vector3());
      screenSize.set(ss.x, ss.y);
      screenLocal.z = sb.max.z;
    }
    return { model, material, screenLocal, screenSize };
  }, [scene]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") (window as unknown as { __screen: unknown }).__screen = material;
    layout.screen.copy(screenLocal);
    layout.screenSize.copy(screenSize);
    layout.ready = true;
    document.documentElement.classList.add("has-stage");
    setState({ stageReady: true });
  }, [screenLocal, screenSize, material]);

  // ── Channel switching ──
  const light = useRef<THREE.RectAreaLight>(null);
  const cache = useRef(new Map<string, Promise<Channel>>());
  const current = useRef<{ key: string; ch: Channel | null }>({ key: "", ch: null });
  const pending = useRef("");
  const staticAmt = useRef(0);
  const fade = useRef(1);
  const brightness = useRef(1.2);
  const power = useRef(0);
  const bootAt = useRef(performance.now() + (reduce ? 0 : 450));
  const glow = useRef(new THREE.Color("#c8a97e"));
  const lastTick = useRef(-1);
  const t0 = useRef(performance.now());

  const getChannel = (key: string) => {
    let p = cache.current.get(key);
    if (p) {
      // refresh LRU order
      cache.current.delete(key);
      cache.current.set(key, p);
      return p;
    }
    p = buildChannel(key).then(
      (ch) =>
        // upload (and build mipmaps) now, while idle, instead of on the frame it goes on air
        new Promise<Channel>((resolve) =>
          idle(() => {
            gl.initTexture(ch.texture);
            resolve(ch);
          }, 200)
        )
    );
    cache.current.set(key, p);
    // must not be cached forever if it failed
    p.catch(() => cache.current.delete(key));
    evict();
    return p;
  };

  // drop the oldest project pictures that aren't on screen
  const evict = () => {
    const keys = Array.from(cache.current.keys()).filter((k) => k.startsWith("p:"));
    let extra = keys.length - MAX_PROJECT_TEXTURES;
    for (const k of keys) {
      if (extra <= 0) break;
      if (k === current.current.key || k === pending.current) continue;
      const p = cache.current.get(k)!;
      cache.current.delete(k);
      extra--;
      p.then((ch) => {
        const u = material.uniforms;
        if (u.uTex.value !== ch.texture && u.uTexPrev.value !== ch.texture) ch.texture.dispose();
      }).catch(() => {});
    }
  };

  // warm the cache one channel at a time while idle: never a burst of work mid-scroll
  const warm = (keys: string[]) => {
    const next = keys.shift();
    if (!next) return;
    idle(() => {
      getChannel(next).finally(() => warm(keys));
    });
  };
  useEffect(() => {
    const id = window.setTimeout(() => warm(["testcard", ...PROJECTS.map((_, i) => `p:${i}:0`), "standby"]), 1200);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // in a project, have the next picture ready before the auto-cycle asks for it
  const project = useBroadcast((s) => (s.channel === 2 ? s.project : -1));
  const image = useBroadcast((s) => (s.channel === 2 ? s.images[s.project] ?? 0 : -1));
  useEffect(() => {
    if (project < 0) return;
    const n = PROJECTS[project].images.length;
    const keys = [`p:${project}:${(image + 1) % n}`];
    if (project + 1 < PROJECTS.length) keys.push(`p:${project + 1}:0`);
    const id = window.setTimeout(() => warm(keys), 400);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project, image]);

  const lastState = useRef<BroadcastState | null>(null);
  const lastKey = useRef("");

  useFrame((state, delta) => {
    const u = material.uniforms;
    const now = performance.now();
    u.uTime.value = state.clock.elapsedTime;

    // power
    const s = getState();
    const want = now > bootAt.current && s.power ? 1 : 0;
    if (reduce) power.current = want;
    else if (want > power.current) power.current = Math.min(1, power.current + delta / 1.25);
    else if (want < power.current) power.current = Math.max(0, power.current - delta / 0.45);
    u.uPower.value = power.current;

    // channel
    if (s !== lastState.current) {
      lastState.current = s;
      lastKey.current = channelKey(s);
    }
    const key = lastKey.current;
    if (key !== current.current.key && key !== pending.current) {
      pending.current = key;
      getChannel(key).then((ch) => {
        if (pending.current !== key) return;
        pending.current = "";
        const prevKey = current.current.key;
        current.current = { key, ch };
        // next screenshot of the same project: crossfade. A different channel: a short burst of static.
        const sameProject = prevKey.startsWith("p:") && prevKey.split(":")[1] === key.split(":")[1];
        if (sameProject && !reduce) {
          u.uTexPrev.value = u.uTex.value;
          u.uTex.value = ch.texture;
          fade.current = 0;
        } else {
          u.uTex.value = ch.texture;
          u.uTexPrev.value = ch.texture;
          fade.current = 1;
          if (!reduce) staticAmt.current = 0.6;
        }
      });
    }
    staticAmt.current = Math.max(0, staticAmt.current - delta / 0.25);
    u.uStatic.value = Math.pow(staticAmt.current, 1.4);
    fade.current = Math.min(1, fade.current + delta / 0.6);
    u.uMix.value = fade.current * fade.current * (3 - 2 * fade.current);

    // per-picture brightness, eased so a channel change doesn't pop
    const wantB = current.current.ch?.brightness ?? 1.2;
    brightness.current += (wantB - brightness.current) * (1 - Math.exp(-delta * 6));
    u.uBrightness.value = brightness.current;

    // live timecode on the ident
    if (current.current.key === "ident" || current.current.key === "") {
      const secs = Math.floor((now - t0.current) / 1000);
      if (secs !== lastTick.current) {
        lastTick.current = secs;
        const ch = current.current.ch;
        ch?.tick?.(secs);
      }
    }

    // screen light into the room
    const target = current.current.ch?.glow;
    if (target) glow.current.lerp(target, 1 - Math.exp(-delta * 4));
    if (light.current) {
      light.current.color.copy(glow.current);
      light.current.intensity = 8 * power.current * brightness.current * (1 + staticAmt.current * 0.4);
    }
    fx.power = power.current;
    fx.glow = glow.current;
    fx.glowStrength = power.current * brightness.current * (1 + staticAmt.current * 0.4);
  });

  // start on the ident with its timecode
  useEffect(() => {
    getChannel("ident").then((ch) => {
      if (!current.current.key) {
        current.current = { key: "ident", ch };
        material.uniforms.uTex.value = ch.texture;
        material.uniforms.uTexPrev.value = ch.texture;
      }
    });
  }, [material]);

  // the TV is draggable in the hero: show the system grab cursor over it
  const cursor = (on: boolean) => () => {
    document.body.style.cursor = on && interactive ? "grab" : "";
  };
  useEffect(() => {
    if (!interactive) document.body.style.cursor = "";
  }, [interactive]);

  return (
    <PresentationControls
      enabled={interactive}
      global={false}
      cursor={false}
      snap
      speed={1.4}
      zoom={1}
      rotation={[0, 0, 0]}
      polar={[-0.15, 0.2]}
      azimuth={[-0.9, 0.9]}
      config={{ mass: 1, tension: 170, friction: 22 }}
    >
      <group onPointerOver={cursor(true)} onPointerOut={cursor(false)}>
        <primitive object={model} />
        <rectAreaLight
          ref={light}
          position={[screenLocal.x, screenLocal.y, screenLocal.z + 0.03]}
          width={screenSize.x * 1.05}
          height={screenSize.y * 1.05}
          intensity={0}
          color="#c8a97e"
          onUpdate={(l) => l.lookAt(screenLocal.x, screenLocal.y, screenLocal.z + 2)}
        />
      </group>
    </PresentationControls>
  );
}

useGLTF.preload(MODEL);
