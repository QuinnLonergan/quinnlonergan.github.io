"use client";

import { useChoreography } from "@/lib/use-choreography";
import ChannelNav from "./sections/ChannelNav";
import Cursor from "./sections/Cursor";
import Lightbox from "./sections/Lightbox";

/** Client-only chrome around the (server-rendered) sections. */
export default function Broadcast({ children }: { children: React.ReactNode }) {
  useChoreography();

  return (
    <>
      <div className="stage" aria-hidden="true">
        <div className="stage-fallback">
          <div className="stage-fallback__glow" />
        </div>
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
