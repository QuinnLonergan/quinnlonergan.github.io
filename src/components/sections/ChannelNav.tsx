"use client";

import { useEffect, useRef, useState } from "react";
import { CHANNELS, PROFILE } from "@/content/experience";
import { useBroadcast } from "@/lib/scroll-store";

function formatTime(s: number) {
  const h = String(Math.floor(s / 3600)).padStart(2, "0");
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const sec = String(s % 60).padStart(2, "0");
  return `${h}:${m}:${sec}`;
}

export default function ChannelNav() {
  const channel = useBroadcast((s) => s.channel);
  const timeRef = useRef<HTMLSpanElement>(null);
  const [playing, setPlaying] = useState(false);

  // Timecode: seconds on air. Written straight to the DOM, no re-render.
  useEffect(() => {
    const start = performance.now();
    const id = window.setInterval(() => {
      if (timeRef.current) {
        timeRef.current.textContent = formatTime(Math.floor((performance.now() - start) / 1000));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // ▶ while scrolling, ❚❚ when still
  useEffect(() => {
    let t = 0;
    const onScroll = () => {
      setPlaying(true);
      window.clearTimeout(t);
      t = window.setTimeout(() => setPlaying(false), 220);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(t);
    };
  }, []);

  const go = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: el.offsetTop, behavior: reduce ? "auto" : "smooth" });
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <header className="nav">
      <a className="nav__id" href="#home" onClick={(e) => go(e, "home")} data-cursor="hover">
        <span className="label">{PROFILE.name}</span>
        <span className="label">{PROFILE.role}</span>
      </a>

      <nav aria-label="Channels">
        <ul className="nav__channels">
          {CHANNELS.map((c, i) => (
            <li key={c.id}>
              <a
                className="nav__ch"
                href={`#${c.id}`}
                aria-current={channel === i}
                onClick={(e) => go(e, c.id)}
                data-cursor="hover"
              >
                <span className="nav__ch-num">CH-{c.ch.slice(1)}</span>
                <span className="nav__ch-label">{c.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="nav__status label" aria-hidden="true">
        <svg className="nav__glyph" viewBox="0 0 10 10" fill="currentColor">
          {playing ? (
            <path d="M1 0 L10 5 L1 10 Z" />
          ) : (
            <>
              <rect x="1" y="0" width="3" height="10" />
              <rect x="6" y="0" width="3" height="10" />
            </>
          )}
        </svg>
        <span>{playing ? "PLAY" : "PAUSE"}</span>
        <span ref={timeRef}>00:00:00</span>
      </div>
    </header>
  );
}
