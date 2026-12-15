"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useChoreography } from "@/lib/use-choreography";
import ChannelNav from "./sections/ChannelNav";
import Cursor from "./sections/Cursor";
import Lightbox from "./sections/Lightbox";

// three.js only loads in the browser, after the DOM is already readable
const Stage = dynamic(() => import("./stage/Stage"), { ssr: false });

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Client-only chrome around the (server-rendered) sections. */
export default function Broadcast({ children }: { children: React.ReactNode }) {
  useChoreography();
  const [webgl, setWebgl] = useState(false);
  useEffect(() => setWebgl(hasWebGL()), []);

  return (
    <>
      <div className="stage" aria-hidden="true">
        <div className="stage-fallback">
          <div className="stage-fallback__glow" />
        </div>
        {webgl && <Stage />}
      </div>
      <div className="scrim" aria-hidden="true" />
      <ChannelNav />
      <main id="main">{children}</main>
      <div className="scanlines" aria-hidden="true" />
      <Lightbox />
      <Cursor />
    </>
  );
}
