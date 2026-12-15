import { PROFILE } from "@/content/experience";

export default function Hero() {
  const [first, last] = PROFILE.name.split(" ");
  return (
    <section id="home" className="hero" aria-label="Introduction" data-channel="0">
      <div className="col">
        <p className="label label--accent hero__kicker" data-intro>
          <span className="mask">
            <span className="mask__inner">CH 01 — Portfolio 2026</span>
          </span>
        </p>
        <h1 className="display hero__name">
          <span className="mask">
            <span className="mask__inner" data-intro-line>
              {first}
            </span>
          </span>
          <span className="mask">
            <span className="mask__inner" data-intro-line>
              {last}
            </span>
          </span>
        </h1>
        <p className="voice hero__tagline" data-intro>
          {PROFILE.tagline} {PROFILE.signoff}
        </p>
        <p className="label hero__hint" data-intro aria-hidden="true">
          <span className="hero__hint-line" />
          Scroll to change the channel
        </p>
      </div>
    </section>
  );
}
