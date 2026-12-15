"use client";

import { useEffect, useRef } from "react";
import { CRTRenderer } from "@/lib/crt-renderer";
import { HeroSection } from "@/lib/crt-sections";
import { AboutSection } from "@/lib/crt-about-section";
import { ProjectsSection, type ProjectData } from "@/lib/crt-projects-section";
import { ContactSection } from "@/lib/crt-contact-section";
import { PROJECTS } from "@/content/projects";

const projects: ProjectData[] = PROJECTS.map((p) => ({
  title: p.title,
  index: p.index,
  category: p.category,
  description: p.description,
  tech: p.tech,
  images: p.images.map((img) => img.src),
}));

export default function CRTFilter() {
  const rendererRef = useRef<CRTRenderer | null>(null);

  useEffect(() => {
    const renderer = new CRTRenderer();
    rendererRef.current = renderer;

    const hero = new HeroSection();
    const about = new AboutSection(hero.y + hero.height);
    const projectsSection = new ProjectsSection(projects, about.y + about.height);
    const pinRange = projectsSection.scrollWidth - window.innerWidth;
    const contactSection = new ContactSection(projectsSection.y + pinRange + projectsSection.height);

    renderer.sections = [hero, about, projectsSection, contactSection];

    renderer.mount(document.body);
    (window as any).__crtRenderer = renderer;

    const onScroll = () => {
      renderer.scrollY = window.scrollY;
      renderer.markDirty();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const delay = (ms: number) => new Promise(r => setTimeout(r, ms));

    const runHeroAnimation = async () => {
      await delay(200);

      const labelStart = performance.now();
      const animateLabels = (now: number) => {
        const t = Math.min(1, (now - labelStart) / 800);
        const ease = 1 - Math.pow(1 - t, 3);
        hero.labelOpacity = ease;
        renderer.markDirty();
        if (t < 1) requestAnimationFrame(animateLabels);
      };
      requestAnimationFrame(animateLabels);

      await delay(300);

      const l1Start = performance.now();
      const animateLine1 = (now: number) => {
        const t = Math.min(1, (now - l1Start) / 1100);
        const ease = 1 - Math.pow(1 - t, 3);
        hero.line1Opacity = ease;
        hero.line1Y = 60 * (1 - ease);
        renderer.markDirty();
        if (t < 1) requestAnimationFrame(animateLine1);
      };
      requestAnimationFrame(animateLine1);

      await delay(150);

      const l2Start = performance.now();
      const animateLine2 = (now: number) => {
        const t = Math.min(1, (now - l2Start) / 1100);
        const ease = 1 - Math.pow(1 - t, 3);
        hero.line2Opacity = ease;
        hero.line2Y = 60 * (1 - ease);
        renderer.markDirty();
        if (t < 1) requestAnimationFrame(animateLine2);
      };
      requestAnimationFrame(animateLine2);

      await delay(350);

      const qStart = performance.now();
      const animateQuote = (now: number) => {
        const t = Math.min(1, (now - qStart) / 1000);
        hero.quoteOpacity = 1 - Math.pow(1 - t, 3);
        renderer.markDirty();
        if (t < 1) requestAnimationFrame(animateQuote);
      };
      requestAnimationFrame(animateQuote);

      await delay(100);

      const rStart = performance.now();
      const animateReel = (now: number) => {
        const t = Math.min(1, (now - rStart) / 800);
        const ease = 1 - Math.pow(1 - t, 3);
        hero.reelOpacity = ease;
        hero.reelY = 30 * (1 - ease);
        renderer.markDirty();
        if (t < 1) requestAnimationFrame(animateReel);
      };
      requestAnimationFrame(animateReel);
    };

    renderer.onBootComplete = () => runHeroAnimation();

    return () => {
      window.removeEventListener("scroll", onScroll);
      (window as any).__crtRenderer = null;
      projectsSection.destroy();
      contactSection.destroy();
      renderer.destroy();
      rendererRef.current = null;
    };
  }, []);

  return null;
}
