"use client";

import { useSyncExternalStore } from "react";

/**
 * Shared, framework-agnostic state written by ScrollTrigger (DOM side) and
 * read by both React components and the R3F render loop (which reads
 * `stage` directly each frame without re-rendering).
 */
export interface BroadcastState {
  /** 0 home · 1 about · 2 projects · 3 contact */
  channel: number;
  /** active project inside the pinned projects section */
  project: number;
  /** image index per project */
  images: number[];
  /** TV power: false after the contact form is sent (power-off gag) */
  power: boolean;
  /** set once the WebGL stage has rendered its first frame */
  stageReady: boolean;
  /** form status mirrored onto the TV */
  formStatus: "idle" | "sending" | "sent" | "error";
}

let state: BroadcastState = {
  channel: 0,
  project: 0,
  images: [],
  power: true,
  stageReady: false,
  formStatus: "idle",
};

/** Per-frame values. Mutated in place, never triggers React renders. */
export const stage = {
  /** 0..1 progress through each section (index = channel) */
  progress: [0, 0, 0, 0],
  /** continuous position across the whole page in "channel units", e.g. 1.5 = halfway through About */
  position: 0,
  /** px/s scroll velocity, signed */
  velocity: 0,
  /** normalised pointer, -1..1 */
  pointer: { x: 0, y: 0 },
};

const listeners = new Set<() => void>();

export function getState() {
  return state;
}

export function setState(partial: Partial<BroadcastState>) {
  let changed = false;
  for (const k in partial) {
    const key = k as keyof BroadcastState;
    if (partial[key] !== state[key]) {
      changed = true;
      break;
    }
  }
  if (!changed) return;
  state = { ...state, ...partial };
  listeners.forEach((l) => l());
}

export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useBroadcast<T>(selector: (s: BroadcastState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(state)
  );
}

export function setProjectImage(project: number, image: number) {
  const images = state.images.slice();
  images[project] = image;
  setState({ images });
}
