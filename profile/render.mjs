// Draws every card twice (light + dark) into profile/cards/ and writes README.md.
// Real numbers come from profile/data/github.json (made by fetch.mjs); without it the cards use sample data and say so.
import fs from "node:fs";
import path from "node:path";
import { THEMES, ROOT, rng } from "./lib/common.mjs";
import { faceGrid } from "./lib/face.mjs";
import * as C from "./lib/cards.mjs";

const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, "profile", "config.json"), "utf8"));
const dataFile = path.join(ROOT, "profile", "data", "github.json");

function sampleData() {
  const r = rng(2026), weeks = [], end = new Date(); end.setUTCHours(0, 0, 0, 0);
  const start = new Date(end); start.setUTCDate(start.getUTCDate() - (53 * 7 - 1) - end.getUTCDay());
  let day = new Date(start), week = [];
  const streakFrom = 20 * 7, streakTo = 20 * 7 + 23;
  for (let i = 0; day <= end; i++, day.setUTCDate(day.getUTCDate() + 1)) {
    const wk = day.getUTCDay() === 0 || day.getUTCDay() === 6, inS = i >= streakFrom && i <= streakTo;
    const count = inS ? 1 + Math.floor(r() * 8) : r() < (wk ? 0.35 : 0.62) ? 1 + Math.floor(r() * 7) : 0;
    week.push({ date: day.toISOString().slice(0, 10), count });
    if (day.getUTCDay() === 6) { weeks.push(week); week = []; }
  }
  if (week.length) weeks.push(week);
  return { sample: true, stats: { commits: 612, prs: 48, issues: 17, stars: 24, repos: 14 },
    languages: [{ name: "Python", size: 46 }, { name: "TypeScript", size: 31 }, { name: "JavaScript", size: 12 }, { name: "C++", size: 7 }, { name: "Other", size: 4 }],
    calendar: { weeks } };
}
let data;
try { data = JSON.parse(fs.readFileSync(dataFile, "utf8")); data.sample = false; } catch { data = sampleData(); console.log("No profile/data/github.json: using sample data (cards say 'Sample data')."); }
if (!data.languages?.length) data.languages = [{ name: "None yet", size: 1 }];

const face = await faceGrid(path.join(ROOT, cfg.photo));
if (face.placeholder) console.log(`No ${cfg.photo}: drawing a placeholder face. Add your photo there and run "npm run cards" again.`);

const out = path.join(ROOT, "profile", "cards");
fs.mkdirSync(out, { recursive: true });
const written = [];
const themes = cfg.themes ?? ["light", "dark"];   // ["light"] = light cards only
for (const [tn, theme] of Object.entries(THEMES).filter(([k]) => themes.includes(k))) {
  const ctx = { cfg, data, theme, face, sample: data.sample };
  const jobs = {
    header: C.header(ctx), about: C.about(ctx), stack: C.stack(ctx), stats: C.stats(ctx), languages: C.languages(ctx), streak: C.streak(ctx),
    footer: C.footer(ctx),
  };
  if (cfg.projects.length) jobs["projects-heading"] = C.projectsHeading(ctx);
  cfg.projects.forEach((p, i) => (jobs[`project-${i}`] = C.project(ctx, p)));
  cfg.links.forEach((l, i) => (jobs[`link-${i}`] = C.link(ctx, l)));
  for (const [name, p] of Object.entries(jobs)) {
    const svg = await p, file = path.join(out, `${name}-${tn}.svg`);
    fs.writeFileSync(file, svg); written.push([file, svg.length]);
  }
}
const kb = (n) => (n / 1024).toFixed(0) + " KB";
console.log(`Wrote ${written.length} SVGs, ${kb(written.reduce((a, [, n]) => a + n, 0))} total, biggest ${kb(Math.max(...written.map(([, n]) => n)))}.`);

// ---- README.md -----------------------------------------------------------------------
const both = themes.length > 1;
const pic = (name, alt, width) => !both
  ? `<img src="profile/cards/${name}-${themes[0]}.svg" alt="${alt.replace(/"/g, "&quot;")}" width="${width}">`
  : `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><img src="profile/cards/${name}-light.svg" alt="${alt.replace(/"/g, "&quot;")}" width="${width}"></picture>`;
const a = (url, inner) => `<a href="${url}">${inner}</a>`;
const lines = [
  pic("header", `${cfg.name}: ${cfg.role}, ${cfg.location}`, "100%"),
  pic("about", "About me, written as a git log", "100%"),
  pic("stack", "Tools I use: " + cfg.stack.map((s) => s.name).join(", "), "100%"),
  `${pic("stats", "GitHub stats: commits, pull requests, issues, stars and repos", "49%")} ${pic("languages", "Language mix across my repos", "49%")}`,
  pic("streak", "Contribution graph with my longest streak", "100%"),
  ...(cfg.projects.length ? [pic("projects-heading", "Projects", "100%")] : []),
  ...[0, 2].filter((i) => cfg.projects[i]).map((i) => [i, i + 1].filter((k) => cfg.projects[k]).map((k) => a(cfg.projects[k].url, pic(`project-${k}`, `${cfg.projects[k].name}: ${cfg.projects[k].description}`, "49%"))).join(" ")),
  cfg.links.map((l, i) => a(l.url, pic(`link-${i}`, l.label, "23%"))).join(" "),
  pic("footer", "git push origin main: everything up-to-date", "100%"),
];
fs.writeFileSync(path.join(ROOT, "README.md"), lines.join("\n\n") + "\n");
console.log("Wrote README.md");
