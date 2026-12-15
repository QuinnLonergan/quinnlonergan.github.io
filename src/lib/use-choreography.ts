"use client";

import { useEffect } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { setState, stage } from "@/lib/scroll-store";

/**
 * Wires the DOM to the broadcast store:
 *  - which channel (section) is on air
 *  - per-section progress + a continuous `stage.position` for the camera
 *  - intro animation and scroll-reveal for [data-reveal] / [data-reveal-line]
 */
export function useChoreography() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-channel]"));

    const ctx = gsap.context(() => {
      // ── Channel + progress ──
      sections.forEach((el) => {
        const ch = Number(el.dataset.channel);
        ScrollTrigger.create({
          trigger: el,
          start: "top 55%",
          end: "bottom 55%",
          onToggle: (self) => self.isActive && setState({ channel: ch }),
        });
        ScrollTrigger.create({
          trigger: el,
          start: "top bottom",
          end: "bottom top",
          onUpdate: (self) => {
            if (ch !== 2) stage.progress[ch] = self.progress;
          },
        });
      });

      // Continuous camera position: 0 at page top → 3 when contact is centred
      const marks = sections.map((el) => el.offsetTop);
      const toPosition = (y: number) => {
        for (let i = marks.length - 1; i >= 0; i--) {
          if (y >= marks[i]) {
            const next = marks[i + 1] ?? marks[i] + window.innerHeight;
            return i + Math.min(1, (y - marks[i]) / Math.max(1, next - marks[i]));
          }
        }
        return 0;
      };
      ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (self) => {
          stage.position = toPosition(window.scrollY);
          stage.velocity = self.getVelocity();
        },
        onRefresh: () => {
          sections.forEach((el, i) => (marks[i] = el.offsetTop));
        },
      });

      // ── Intro (hero) ──
      if (!reduce) {
        const tl = gsap.timeline({ delay: 0.35 });
        tl.from("[data-intro-line]", { yPercent: 110, duration: 1.3, ease: "cinematic", stagger: 0.12 })
          .from(".hero__kicker .mask__inner", { yPercent: 110, duration: 0.9, ease: "cinematic" }, 0.1)
          .from("[data-intro]:not(.hero__kicker)", { autoAlpha: 0, y: 16, duration: 1, ease: "cinematic", stagger: 0.1 }, 0.6);
      }

      // ── Scroll reveals ──
      if (!reduce) {
        gsap.set("[data-reveal]", { autoAlpha: 0, y: 28 });
        ScrollTrigger.batch("[data-reveal]", {
          start: "top 88%",
          once: true,
          onEnter: (els) =>
            gsap.to(els, { autoAlpha: 1, y: 0, duration: 1, ease: "cinematic", stagger: 0.08, overwrite: true }),
        });
        gsap.utils.toArray<HTMLElement>("[data-reveal-line]").forEach((el) => {
          gsap.from(el, {
            yPercent: 110,
            duration: 1.2,
            ease: "cinematic",
            scrollTrigger: { trigger: el, start: "top 90%", once: true },
          });
        });
      }
    });

    // Pointer, normalised, for camera parallax
    const onPointer = (e: PointerEvent) => {
      stage.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      stage.pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    // Fonts change layout → recompute triggers
    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => {
      ctx.revert();
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);
}
