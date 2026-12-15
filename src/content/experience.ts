export const PROFILE = {
  name: "Quinn Lonergan",
  role: "Full Stack Engineer",
  tagline: "Frontend focused, tech neophile, film lover.",
  signoff: "Code as craft.",
  email: "quinnlonpro@gmail.com",
  intro:
    "Full Stack Engineer with a proven track record scaling from Support to Software Engineer III, shipping high-impact features with JavaScript, TypeScript, React, Ruby, and Rails.",
  philosophy:
    "My background in the arts shaped how I view engineering: it's an artistic practice that demands both technical rigor and thoughtful craftsmanship.",
};

export interface Role {
  title: string;
  dates: string;
  /** Short label used on the VHS tape spine in the 3D scene */
  tape: string;
  bullets: string[];
}

export const EXPERIENCE: { company: string; location: string; roles: Role[] }[] = [
  {
    company: "ReviewTrackers / PG Forsta",
    location: "Chicago, IL",
    roles: [
      {
        title: "Software Engineer III",
        dates: "Nov 2025 – Present",
        tape: "SWE III · 25–",
        bullets: [
          "Own the full UI stack for the Report Builder initiative, from component architecture to production polish",
          "Collaborating with backend engineers on RESTful API design",
          "Independently introducing unit testing, linting, and formatting infrastructure",
        ],
      },
      {
        title: "Associate Frontend Engineer",
        dates: "Oct 2024 – Nov 2025",
        tape: "ASSOC FE · 24–25",
        bullets: [
          "Built a custom text editor using Lexical with plugin architecture used across web and mobile",
          "Shipped AI Auto-Responding feature with multi-language support, cutting manual response time to zero",
        ],
      },
      {
        title: "Junior Frontend Engineer",
        dates: "Mar 2023 – Oct 2024",
        tape: "JR FE · 23–24",
        bullets: [
          "Launched AI review response tool that drove 45% adoption increase",
          "Redesigned scheduled exports UX — 522% growth in export creation",
          "Expanded test coverage with integration and unit tests to reduce regressions",
        ],
      },
      {
        title: "Support Engineer",
        dates: "Mar 2022 – Mar 2023",
        tape: "SUPPORT · 22–23",
        bullets: [
          "Translated customer pain points into engineering tickets, connecting support and product teams",
        ],
      },
    ],
  },
];

export const EDUCATION = [
  { school: "Denison University", degree: "B.A. in Communications & Film" },
  { school: "Flatiron School", degree: "Full Stack Web Development, 2021" },
];

export const SKILLS: Record<string, string[]> = {
  Languages: ["JavaScript", "TypeScript", "Ruby", "Go", "SQL"],
  Frameworks: ["React", "React Native", "Next.js", "Redux", "Rails", "Tailwind"],
  Tools: ["Jest", "RSpec", "Playwright", "Lexical", "Heroku", "Expo", "Storybook"],
};

export const CHANNELS = [
  { id: "home", ch: "01", label: "Home" },
  { id: "about", ch: "02", label: "About" },
  { id: "projects", ch: "03", label: "Projects" },
  { id: "contact", ch: "04", label: "Contact" },
] as const;

export type ChannelId = (typeof CHANNELS)[number]["id"];
