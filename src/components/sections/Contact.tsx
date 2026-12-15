"use client";

import { FormEvent, useRef } from "react";
import { PROFILE } from "@/content/experience";
import { setState, useBroadcast } from "@/lib/scroll-store";

const FORMSPREE_ID = "mkokqgpw";

const STATUS_COPY = {
  idle: "",
  sending: "Transmitting…",
  sent: "Message received. I'll get back to you soon.",
  error: "Signal lost — something went wrong. Try again, or email me directly.",
} as const;

export default function Contact() {
  const formRef = useRef<HTMLFormElement>(null);
  const status = useBroadcast((s) => s.formStatus);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setState({ formStatus: "sending" });
    try {
      const res = await fetch(`https://formspree.io/f/${FORMSPREE_ID}`, {
        method: "POST",
        body: new FormData(e.currentTarget),
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(String(res.status));
      formRef.current?.reset();
      // The TV powers off, then comes back on showing "MESSAGE RECEIVED"
      setState({ formStatus: "sent", power: false });
      window.setTimeout(() => setState({ power: true }), 1600);
    } catch {
      setState({ formStatus: "error" });
    }
  };

  return (
    <section id="contact" className="contact" aria-labelledby="contact-title" data-channel="3">
      <div className="col">
        <div className="section-head" data-reveal>
          <span className="label label--accent">CH 04</span>
          <span className="label">Get in touch</span>
          <span className="section-head__rule" aria-hidden="true" />
        </div>
        <h2 id="contact-title" className="display contact__title">
          <span className="mask">
            <span className="mask__inner" data-reveal-line>
              Say hello.
            </span>
          </span>
        </h2>
        <p className="voice contact__sub" data-reveal>
          Have a project in mind, or just want to connect?
        </p>

        <form ref={formRef} className="form" onSubmit={onSubmit} data-reveal>
          <div className="field">
            <input id="f-name" name="name" type="text" required autoComplete="name" placeholder=" " />
            <label htmlFor="f-name">Name</label>
            <span className="field__line" aria-hidden="true" />
          </div>
          <div className="field">
            <input id="f-email" name="email" type="email" required autoComplete="email" placeholder=" " />
            <label htmlFor="f-email">Email</label>
            <span className="field__line" aria-hidden="true" />
          </div>
          <div className="field">
            <textarea id="f-message" name="message" required rows={4} placeholder=" " />
            <label htmlFor="f-message">Message</label>
            <span className="field__line" aria-hidden="true" />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "1.5rem", flexWrap: "wrap" }}>
            <button className="btn" type="submit" disabled={status === "sending"} data-cursor="hover" data-magnetic>
              {status === "sending" ? "Sending" : status === "error" ? "Retry" : "Send message"}
              <span className="btn__arrow" aria-hidden="true">→</span>
            </button>
            <p className="label form__status" role="status" aria-live="polite">
              {STATUS_COPY[status]}
            </p>
          </div>
        </form>

        <p className="contact__direct" data-reveal>
          Or reach me directly at{" "}
          <a className="link" href={`mailto:${PROFILE.email}`} data-cursor="hover">
            {PROFILE.email}
          </a>
        </p>

        <footer className="footer">
          <span className="label">© 2026 {PROFILE.name}</span>
          <span className="label">
            CRT TV model by{" "}
            <a className="link" href="https://sketchfab.com/timothyahene" target="_blank" rel="noreferrer">
              Timothy Ahene
            </a>
          </span>
          <span className="label">End of broadcast</span>
        </footer>
      </div>
    </section>
  );
}
