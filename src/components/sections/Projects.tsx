"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { PROJECTS } from "@/content/projects";
import {
  getState,
  setProjectImage,
  setState,
  stage,
  useBroadcast,
} from "@/lib/scroll-store";
import { openLightbox } from "./Lightbox";

const CYCLE_MS = 5200;

export default function Projects() {
  const sectionRef = useRef<HTMLElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const active = useBroadcast((s) => s.project);
  const channel = useBroadcast((s) => s.channel);
  const images = useBroadcast((s) => s.images);
  const imageOf = (i: number) => images[i] ?? 0;

  // Scroll → active project
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const n = PROJECTS.length;
    const st = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        const p = self.progress;
        stage.progress[2] = p;
        if (fillRef.current) fillRef.current.style.transform = `scaleX(${p})`;
        const idx = Math.min(n - 1, Math.floor(p * n));
        if (idx !== getState().project) setState({ project: idx });
      },
    });
    return () => st.kill();
  }, []);

  // Reveal incoming project text
  const first = useRef(true);
  useEffect(() => {
    const el = sectionRef.current?.querySelector<HTMLElement>(
      `.project[data-index="${active}"]`
    );
    if (!el) return;
    if (first.current) {
      first.current = false;
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el.querySelectorAll("[data-pline]"),
        { yPercent: 110 },
        { yPercent: 0, duration: 0.9, ease: "cinematic", stagger: 0.06 }
      );
      gsap.fromTo(
        el.querySelectorAll("[data-pfade]"),
        { autoAlpha: 0, y: 14 },
        { autoAlpha: 1, y: 0, duration: 0.8, ease: "cinematic", stagger: 0.05, delay: 0.15 }
      );
    }, el);
    return () => ctx.revert();
  }, [active]);

  // Auto-cycle screenshots while the projects channel is on
  useEffect(() => {
    if (channel !== 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      const { project, images } = getState();
      const count = PROJECTS[project].images.length;
      setProjectImage(project, ((images[project] ?? 0) + 1) % count);
    }, CYCLE_MS);
    return () => window.clearInterval(id);
  }, [channel, active]);

  const current = PROJECTS[active];
  const currentImg = current.images[imageOf(active)];

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="projects"
      aria-labelledby="projects-title"
      data-channel="2"
      style={{ height: `${(PROJECTS.length + 1) * 100}svh` }}
    >
      <div className="projects__sticky">
        <div className="col">
          <div className="section-head">
            <span className="label label--accent">CH 03</span>
            <h2 id="projects-title" className="label" style={{ margin: 0 }}>
              Selected Work
            </h2>
            <span className="section-head__rule" aria-hidden="true" />
          </div>

          <div className="projects__stack">
            {PROJECTS.map((p, i) => (
              <article
                key={p.slug}
                className="project"
                data-index={i}
                data-active={i === active}
                aria-hidden={i !== active}
              >
                <span className="project__index" aria-hidden="true">
                  {p.index}
                </span>
                <p className="label">
                  <span className="mask">
                    <span className="mask__inner" data-pline>
                      {p.index} / {String(PROJECTS.length).padStart(2, "0")} — {p.category}
                    </span>
                  </span>
                </p>
                <h3 className="display project__title">
                  <span className="mask">
                    <span className="mask__inner" data-pline>
                      {p.title}
                    </span>
                  </span>
                </h3>
                <p className="voice project__desc" data-pfade>
                  {p.description}
                </p>
                <ul className="project__tech" aria-label="Built with" data-pfade>
                  {p.tech.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <div className="project__reel" data-pfade>
                  {p.images.map((img, j) => (
                    <button
                      key={img.src}
                      type="button"
                      className="thumb"
                      aria-label={`Show screenshot ${j + 1} of ${p.images.length}`}
                      aria-current={j === imageOf(i)}
                      tabIndex={i === active ? 0 : -1}
                      data-cursor="hover"
                      onClick={() => setProjectImage(i, j)}
                      onDoubleClick={() => openLightbox(i, j)}
                    >
                      <img src={img.sm} alt="" loading="lazy" decoding="async" />
                    </button>
                  ))}
                </div>
              </article>
            ))}
          </div>

          <div className="projects__progress" aria-hidden="true">
            <span className="label">
              {current.index}
            </span>
            <div className="projects__progress-track">
              <div className="projects__progress-fill" ref={fillRef} style={{ transform: "scaleX(0)" }} />
            </div>
            <span className="label">{String(PROJECTS.length).padStart(2, "0")}</span>
          </div>
        </div>

        <button
          type="button"
          className="projects__screen"
          onClick={() => openLightbox(active, imageOf(active))}
          aria-label={`Open ${currentImg.alt} full size`}
          data-cursor="hover"
        >
          <img src={currentImg.src} alt={currentImg.alt} decoding="async" />
        </button>
      </div>
    </section>
  );
}
