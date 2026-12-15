import { EDUCATION, EXPERIENCE, PROFILE, SKILLS } from "@/content/experience";

function SectionHead({ ch, title, id }: { ch: string; title: string; id: string }) {
  return (
    <div className="section-head" data-reveal>
      <span className="label label--accent">CH {ch}</span>
      <h2 id={id} className="label" style={{ margin: 0 }}>
        {title}
      </h2>
      <span className="section-head__rule" aria-hidden="true" />
    </div>
  );
}

export default function About() {
  return (
    <section id="about" className="about" aria-labelledby="about-title" data-channel="1">
      <div className="col">
        <SectionHead ch="02" title="About" id="about-title" />
        <p className="about__intro" data-reveal>
          {PROFILE.intro}
        </p>
        <p className="voice about__philosophy" data-reveal>
          {PROFILE.philosophy}
        </p>

        <div className="block">
          <SectionHead ch="02.1" title="Experience" id="experience-title" />
          {EXPERIENCE.map((exp) => (
            <article key={exp.company} aria-labelledby="experience-title">
              <header className="timeline__company" data-reveal>
                <h3>{exp.company}</h3>
                <span className="label">{exp.location}</span>
              </header>
              <ol className="timeline">
                {exp.roles.map((role) => (
                  <li key={role.title} className="role" data-reveal>
                    <h4 className="role__title">{role.title}</h4>
                    <span className="label role__dates">{role.dates}</span>
                    <ul className="role__bullets">
                      {role.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>

        <div className="block">
          <SectionHead ch="02.2" title="Education" id="education-title" />
          <ul className="edu">
            {EDUCATION.map((e) => (
              <li key={e.school} data-reveal>
                <h3>{e.school}</h3>
                <p className="voice">{e.degree}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="block">
          <SectionHead ch="02.3" title="Skills" id="skills-title" />
          <div className="skills">
            {Object.entries(SKILLS).map(([group, items]) => (
              <div key={group} data-reveal>
                <h3 className="label label--accent" style={{ margin: 0 }}>
                  {group}
                </h3>
                <ul>
                  {items.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
