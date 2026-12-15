"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PROJECTS } from "@/content/projects";

const EVENT = "broadcast:lightbox";

export function openLightbox(project: number, image: number) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { project, image } }));
}

export default function Lightbox() {
  const [open, setOpen] = useState<{ project: number; image: number } | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onOpen = (e: Event) => {
      returnFocus.current = document.activeElement as HTMLElement | null;
      setOpen((e as CustomEvent).detail);
    };
    window.addEventListener(EVENT, onOpen);
    return () => window.removeEventListener(EVENT, onOpen);
  }, []);

  const close = useCallback(() => {
    setOpen(null);
    returnFocus.current?.focus?.();
  }, []);

  const step = useCallback((d: number) => {
    setOpen((o) => {
      if (!o) return o;
      const n = PROJECTS[o.project].images.length;
      return { ...o, image: (o.image + d + n) % n };
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close, step]);

  if (!open) return null;
  const project = PROJECTS[open.project];
  const img = project.images[open.image];
  const multi = project.images.length > 1;

  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`${project.title} screenshots`}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="lightbox__bar">
        <span className="label">
          {project.title} — {open.image + 1} / {project.images.length}
        </span>
        <button ref={closeRef} type="button" onClick={close} data-cursor="hover">
          Close · Esc
        </button>
      </div>
      <figure className="lightbox__figure" onClick={(e) => e.target === e.currentTarget && close()}>
        <img src={img.src} alt={img.alt} />
      </figure>
      {multi && (
        <div className="lightbox__controls">
          <button type="button" onClick={() => step(-1)} aria-label="Previous screenshot" data-cursor="hover">
            ← Prev
          </button>
          <button type="button" onClick={() => step(1)} aria-label="Next screenshot" data-cursor="hover">
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
