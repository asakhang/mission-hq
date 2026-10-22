// The rooms. In M0 these are plain cards; M1 fills them from schema hq, M2 turns them into illustrated scenes.
export type Project = { id: string; name: string; line: string; link?: { label: string; url: string } };

export const PROJECTS: Project[] = [
  { id: "watcher", name: "The Watcher", line: "Storm of news, tamed into cards. Founder room comes in M5; its scene in M2." },
  {
    id: "housing", name: "Housing", line: "Move-in 31 Oct. Kamernet Live stays the full app until then.",
    link: { label: "Open Kamernet Live", url: "https://asakhang.github.io/kamernet-live/" },
  },
  { id: "ndt", name: "NDT career", line: "Job finder, applications and cover-letter drafts come in M3." },
  { id: "gd", name: "Geometry Dash tracker", line: "Live run tracking with push alerts comes in M4." },
  { id: "clips", name: "Clip bot", line: "Clips with a review queue and Post button come in M6." },
];
