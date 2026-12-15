export interface ProjectImage {
  /** 1600px long edge */
  src: string;
  /** 800px long edge */
  sm: string;
  alt: string;
}

export interface Project {
  slug: string;
  index: string;
  title: string;
  category: string;
  year?: string;
  description: string;
  tech: string[];
  /** "portrait" = phone screenshots, composited side-by-side on the TV */
  orientation: "portrait" | "landscape";
  images: ProjectImage[];
}

function images(slug: string, count: number, alts: string[]): ProjectImage[] {
  return Array.from({ length: count }, (_, i) => ({
    src: `/images/projects/${slug}/${i + 1}.webp`,
    sm: `/images/projects/${slug}/${i + 1}-sm.webp`,
    alt: alts[i] ?? `${alts[0]?.split(" —")[0] ?? slug} screenshot ${i + 1}`,
  }));
}

export const PROJECTS: Project[] = [
  {
    slug: "ballstreet",
    index: "01",
    title: "Ballstreet",
    category: "Fantasy Sports",
    description:
      "A fantasy sports game in which players buy and trade player stocks. Prices derive from real player performance, with the goal of predicting outcomes and out-earning players in your firm and across the app.",
    tech: ["React Native", "TypeScript", "Zustand", "FastAPI", "Python", "PostgreSQL"],
    orientation: "portrait",
    images: images("ballstreet", 7, [
      "Ballstreet — portfolio screen with value chart and asset allocation",
    ]),
  },
  {
    slug: "wildlog",
    index: "02",
    title: "WildLog",
    category: "Social Media",
    description:
      "A nature-focused social platform where users share wildlife observations and experiences, from the local chipmunk to elephants on safari.",
    tech: ["React Native", "TypeScript", "Zustand", "PostgreSQL", "Firebase", "Docker", "Fastify"],
    orientation: "portrait",
    images: images("wildlog", 6, [
      "WildLog — field journal feed with wildlife sightings",
    ]),
  },
  {
    slug: "cryptidhunter",
    index: "03",
    title: "CryptidHunter",
    category: "Action RPG",
    description:
      "A first-person action RPG in which a barbarian hunts and logs American cryptids across procedurally generated wilderness.",
    tech: ["Unity", "C#", "Blender"],
    orientation: "landscape",
    images: images("cryptidhunter", 3, [
      "CryptidHunter — first-person view of a pine forest",
      "CryptidHunter — barbarian with hammer stalking a pale cryptid at dusk",
    ]),
  },
  {
    slug: "basketballrpg",
    index: "04",
    title: "BasketballRPG",
    category: "RPG Game",
    description:
      "A Pokémon-style RPG following a low-poly CRT-style baller as he collects gear of legendary players and ascends GOAT Mountain.",
    tech: ["Unity", "C#", "Blender"],
    orientation: "landscape",
    images: images("basketballrpg", 2, [
      "BasketballRPG — isometric low-poly town with pizza shop and court",
    ]),
  },
];
