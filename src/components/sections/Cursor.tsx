"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

/** Ring + dot cursor. Grows over [data-cursor="hover"], shows DRAG over [data-cursor="drag"].
 *  Elements with [data-magnetic] pull toward the pointer. Fine pointers only. */
export default function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce || !ring.current || !dot.current) return;

    const root = document.documentElement;
    const rx = gsap.quickTo(ring.current, "x", { duration: 0.45, ease: "power3.out" });
    const ry = gsap.quickTo(ring.current, "y", { duration: 0.45, ease: "power3.out" });
    const dx = gsap.quickTo(dot.current, "x", { duration: 0.08, ease: "power3.out" });
    const dy = gsap.quickTo(dot.current, "y", { duration: 0.08, ease: "power3.out" });

    let magnet: HTMLElement | null = null;

    const onMove = (e: PointerEvent) => {
      root.classList.add("cursor-on");
      rx(e.clientX);
      ry(e.clientY);
      dx(e.clientX);
      dy(e.clientY);
      if (magnet) {
        const r = magnet.getBoundingClientRect();
        const mx = (e.clientX - (r.left + r.width / 2)) * 0.25;
        const my = (e.clientY - (r.top + r.height / 2)) * 0.35;
        gsap.to(magnet, { x: mx, y: my, duration: 0.4, ease: "power3.out" });
      }
    };

    const onOver = (e: PointerEvent) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>("[data-cursor]");
      const mode = t?.dataset.cursor;
      root.classList.toggle("cursor-hover", mode === "hover");
      root.classList.toggle("cursor-drag", mode === "drag");
      const m = (e.target as HTMLElement).closest<HTMLElement>("[data-magnetic]");
      if (m !== magnet) {
        if (magnet) gsap.to(magnet, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1, 0.4)" });
        magnet = m;
      }
    };

    const onLeave = () => root.classList.remove("cursor-on");

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerleave", onLeave);
      root.classList.remove("cursor-on", "cursor-hover", "cursor-drag");
    };
  }, []);

  return (
    <>
      <div ref={ring} className="cursor" aria-hidden="true">
        <span className="cursor__label">DRAG</span>
      </div>
      <div ref={dot} className="cursor__dot" aria-hidden="true" />
    </>
  );
}
