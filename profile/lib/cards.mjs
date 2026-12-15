// The nine cards. Each function returns the full SVG text for one theme.
import { svgDoc, text, esc, r1, rng, ramp7, sha7, sampleBadge } from "./common.mjs";
import { spell } from "./pixelfont.mjs";
import { icon } from "./icons.mjs";

const fmtDay = (d) => new Date(d + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const fmtRange = (a, b) => (a === b ? fmtDay(a) : `${fmtDay(a)} - ${fmtDay(b)}`);

// ---- 1. Header: face as squares + name on a contribution grid ------------------
export async function header({ cfg, theme, face }) {
  const W = 1280, H = 420, T = 14, sh = ramp7(theme.ramp), light = theme.name === "light";
  let body = "";
  const P = 9, fx = 40, fy = 28, rnd = rng(7);
  face.cells.forEach((c, i) => {
    const x = i % 40, y = (i / 40) | 0;
    const idx = c.bg ? 0 : light ? 1 + Math.round((1 - c.t) * 5) : 1 + Math.round(Math.pow(c.t, 0.65) * 5); // shades flip with the theme
    const d = r1(Math.hypot(x - 19.5, y - 19.5) * 0.045 + rnd() * 0.3);
    body += `<rect class="pop" x="${fx + x * P}" y="${fy + y * P}" width="8" height="8" rx="2" fill="${sh[idx]}" style="animation-delay:${d}s"/>`;
  });
  // name grid
  const cols = 61, rows = 22, pitch = 13, gx = 440, gy = 46, rn = rng(11);
  const sp = spell(cfg.name), scale = Math.max(1, Math.min(Math.floor(cols / sp.cols), Math.floor(rows / 7)));
  const c0 = Math.floor((cols - sp.cols * scale) / 2), r0 = Math.floor((rows - 7 * scale) / 2);
  const on = new Set();
  sp.cells.forEach(([x, y]) => { for (let a = 0; a < scale; a++) for (let b = 0; b < scale; b++) on.add(`${c0 + x * scale + a},${r0 + y * scale + b}`); });
  const hi = theme.ramp[3];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const v = rn(), lvl = v < 0.66 ? 0 : v < 0.9 ? 1 : 2, lo = theme.ramp[lvl]; // noise stays dimmer than the name
    const x = gx + c * pitch, y = gy + r * pitch;
    if (on.has(`${c},${r}`)) body += `<rect class="lit" x="${x}" y="${y}" width="11" height="11" rx="2" fill="${hi}" style="--lo:${lo};--hi:${hi};animation-delay:${r1(0.3 + c * 0.025 + rn() * 0.12)}s"/>`;
    else body += `<rect x="${x}" y="${y}" width="11" height="11" rx="2" fill="${lo}"/>`;
  }
  body += `<rect class="sweep" x="${gx}" y="${gy}" width="150" height="${rows * pitch}" fill="url(#sw)" clip-path="url(#gc)"/>`;
  body += text(gx, 372, cfg.role, { size: 24, fill: theme.text, bold: true, cls: "fade", style: "animation-delay:1s" });
  body += text(gx, 402, cfg.location, { size: 17, fill: theme.sub, cls: "fade", style: "animation-delay:1.3s" });
  const defs = `<defs><linearGradient id="sw" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="${theme.white}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><clipPath id="gc"><rect x="${gx}" y="${gy}" width="${cols * pitch}" height="${rows * pitch}"/></clipPath></defs>`;
  const extra = `.sweep{opacity:0;animation:sweep ${T}s infinite both;pointer-events:none}@keyframes sweep{0%,22%{opacity:0;transform:translateX(-170px)}24%{opacity:1}46%{opacity:1;transform:translateX(830px)}48%,100%{opacity:0;transform:translateX(830px)}}`;
  return svgDoc({ w: W, h: H, theme, T, body, defs, extraCss: extra, texts: cfg.role + cfg.location, title: `${cfg.name}: ${cfg.role}, ${cfg.location}` });
}

// ---- 2. About: git log --graph ------------------------------------------------
export async function about({ cfg, theme }) {
  const rows = cfg.about, W = 1280, H = 100 + rows.length * 54 + 14, T = 14;
  const y0 = 104, nx = 54, acc = theme.ramp[3];
  let body = text(40, 50, "$ git log --graph --oneline", { size: 18, fill: theme.sub });
  body += `<rect class="draw" x="${nx - 1.5}" y="${y0 - 6}" width="3" height="${(rows.length - 1) * 54 + 12}" fill="${theme.ramp[2]}" style="animation-delay:.2s"/>`;
  let all = "";
  rows.forEach((r, i) => {
    const y = y0 + i * 54, d = r1(0.5 + i * 0.55), hash = sha7(r.message + r.date);
    const head = i === 0;
    body += `<rect class="pop" x="${nx - 8}" y="${y - 8}" width="16" height="16" rx="3" fill="${acc}" style="animation-delay:${d}s"/>`;
    body += text(88, y + 6, hash, { size: 20, fill: acc, bold: true, cls: "slide", style: `animation-delay:${d}s` });
    let mx = 88 + 7 * 12 + 16;
    if (head) { body += text(mx, y + 6, "(HEAD -> main)", { size: 20, fill: theme.ramp[2], bold: true, cls: "slide", style: `animation-delay:${d}s` }); mx += 14 * 12 + 16; }
    body += text(mx, y + 6, r.message, { size: 20, fill: theme.text, cls: "slide", style: `animation-delay:${d}s` });
    body += text(W - 40, y + 6, r.date, { size: 18, fill: theme.sub, anchor: "end", cls: "slide", style: `animation-delay:${d}s` });
    all += r.message + r.date;
  });
  return svgDoc({ w: W, h: H, theme, T, body, texts: all + "(HEAD -> main)$ git log --graph --oneline", title: "About, as a git log" });
}

// ---- 3. Stack: logo tiles -----------------------------------------------------
export async function stack({ cfg, theme }) {
  const tiles = cfg.stack, W = 1280, per = 8, tw = 136, th = 124, gap = 14, T = 14;
  const rowsN = Math.ceil(tiles.length / per), H = 84 + rowsN * th + (rowsN - 1) * gap + 28;
  const left = (W - (per * tw + (per - 1) * gap)) / 2;
  let body = text(40, 50, "$ ls stack/", { size: 18, fill: theme.sub }), names = "$ ls stack/";
  tiles.forEach((t, i) => {
    const x = left + (i % per) * (tw + gap), y = 72 + Math.floor(i / per) * (th + gap), d = r1(0.3 + i * 0.13);
    body += `<g class="flip" style="animation-delay:${d}s"><rect x="${x}" y="${y}" width="${tw}" height="${th}" rx="12" fill="${theme.ramp[0]}" stroke="${theme.border}"/>${icon(t, x + tw / 2 - 22, y + 24, 44, theme.text)}${text(x + tw / 2, y + 100, t.name, { size: 16, fill: theme.text, anchor: "middle" })}</g>`;
    names += t.name;
  });
  return svgDoc({ w: W, h: H, theme, T, body, texts: names, title: "Stack: " + tiles.map((t) => t.name).join(", ") });
}

// ---- 4. Stats: towers of blocks (log scale) -----------------------------------
export async function stats({ data, theme, sample }) {
  const W = 630, H = 360, T = 14, s = data.stats;
  const items = [["commits", s.commits], ["PRs", s.prs], ["issues", s.issues], ["stars", s.stars], ["repos", s.repos]];
  let body = text(40, 44, "$ stats", { size: 18, fill: theme.sub }) + (sample ? sampleBadge(theme, W) : "");
  const base = 290;
  items.forEach(([label, v], i) => {
    const cx = 95 + i * 110, n = v <= 0 ? 0 : Math.min(10, 1 + Math.floor(Math.log10(v + 1) * 3));
    for (let j = 0; j < n; j++) {
      const idx = Math.min(4, 1 + Math.floor((j / Math.max(1, n - 1)) * 3.4));
      body += `<rect class="drop" x="${cx - 32}" y="${base - (j + 1) * 20}" width="64" height="16" rx="3" fill="${theme.ramp[idx]}" style="animation-delay:${r1(0.3 + i * 0.2 + j * 0.08)}s"/>`;
    }
    body += text(cx, base - n * 20 - 10, String(v), { size: 22, fill: theme.text, bold: true, anchor: "middle", cls: "fade", style: `animation-delay:${r1(0.5 + i * 0.2 + n * 0.08)}s` });
    body += text(cx, base + 30, label, { size: 15, fill: theme.sub, anchor: "middle" });
  });
  return svgDoc({ w: W, h: H, theme, T, body, texts: "$ stats commits PRs issues stars repos Sample data" + items.map((x) => x[1]).join(""), title: `Stats: ${items.map(([l, v]) => `${v} ${l}`).join(", ")}` });
}

// ---- 5. Languages: 10x10 grid, 1 square = 1% ----------------------------------
export async function languages({ data, theme, sample }) {
  const W = 630, H = 360, T = 14;
  const total = data.languages.reduce((a, l) => a + l.size, 0) || 1;
  const top = data.languages.slice(0, 4), other = total - top.reduce((a, l) => a + l.size, 0);
  const list = [...top.map((l) => ({ name: l.name, size: l.size })), ...(other > 0 ? [{ name: "Other", size: other }] : [])];
  // largest remainder so the squares add up to exactly 100
  list.forEach((l) => { l.raw = (l.size / total) * 100; l.n = Math.floor(l.raw); });
  let left = 100 - list.reduce((a, l) => a + l.n, 0);
  [...list].sort((a, b) => (b.raw - b.n) - (a.raw - a.n)).forEach((l) => { if (left-- > 0) l.n++; });
  let body = text(40, 44, "$ languages", { size: 18, fill: theme.sub }) + (sample ? sampleBadge(theme, W) : "");
  let i = 0;
  list.forEach((l, k) => { for (let m = 0; m < l.n; m++, i++) body += `<rect class="pop" x="${40 + (i % 10) * 28}" y="${72 + Math.floor(i / 10) * 28}" width="24" height="24" rx="4" fill="${theme.lang[k]}" style="animation-delay:${r1(0.3 + i * 0.03)}s"/>`; });
  list.forEach((l, k) => {
    const y = 110 + k * 42, d = r1(0.5 + k * 0.4);
    body += `<rect class="fade" x="350" y="${y - 15}" width="18" height="18" rx="4" fill="${theme.lang[k]}" style="animation-delay:${d}s"/>`;
    body += text(380, y, l.name, { size: 19, fill: theme.text, cls: "fade", style: `animation-delay:${d}s` });
    body += text(W - 36, y, l.n + "%", { size: 19, fill: theme.sub, anchor: "end", cls: "fade", style: `animation-delay:${d}s` });
  });
  return svgDoc({ w: W, h: H, theme, T, body, texts: "$ languages Sample data%" + list.map((l) => l.name).join(""), title: "Languages: " + list.map((l) => `${l.name} ${l.n}%`).join(", ") });
}

// ---- 6. Streak: year of contributions, longest streak lights up -----------------
export function streakNumbers(weeks) {
  const days = weeks.flat();
  let cur = 0, longest = { n: 0, s: -1, e: -1 }, run = 0, runStart = 0;
  days.forEach((d, i) => { if (d.count > 0) { if (run === 0) runStart = i; run++; if (run > longest.n) longest = { n: run, s: runStart, e: i }; } else run = 0; });
  let i = days.length - 1; if (i >= 0 && days[i].count === 0) i--; // today may not be counted yet
  let curEnd = i; while (i >= 0 && days[i].count > 0) { cur++; i--; }
  return { days, cur, curStart: i + 1, curEnd, longest };
}
export async function streak({ data, theme, sample }) {
  const W = 1280, H = 300, T = 14, weeks = data.calendar.weeks, sn = streakNumbers(weeks);
  const max = Math.max(1, ...sn.days.map((d) => d.count)), x0 = 40, y0 = 86, P = 17;
  let body = text(40, 44, "$ git log --since=1.year --stat", { size: 18, fill: theme.sub }) + (sample ? sampleBadge(theme, W) : "");
  let idx = 0, lastMonth = "";
  weeks.forEach((w, c) => {
    const m = w[0] && w[0].date.slice(0, 7);
    if (m && m !== lastMonth) { lastMonth = m; body += text(x0 + c * P, 74, new Date(m + "-01T00:00:00Z").toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }), { size: 12, fill: theme.sub }); }
    w.forEach((d, r) => {
      const level = d.count === 0 ? 0 : Math.min(3, Math.ceil((d.count / max) * 3)), x = x0 + c * P, y = y0 + (7 - w.length + r) * P;
      const inStreak = idx >= sn.longest.s && idx <= sn.longest.e && sn.longest.n > 0;
      const pd = r1(0.2 + c * 0.035);
      if (inStreak) {
        const k = idx - sn.longest.s, ld = r1(2.2 + Math.min(k * 0.09, 7));
        body += `<g class="pop" style="animation-delay:${pd}s"><rect class="lit" x="${x}" y="${y}" width="14" height="14" rx="3" fill="${theme.ramp[4]}" style="--lo:${theme.ramp[level]};--hi:${theme.ramp[4]};animation-delay:${ld}s"/></g>`;
      } else body += `<rect class="pop" x="${x}" y="${y}" width="14" height="14" rx="3" fill="${theme.ramp[level]}" style="animation-delay:${pd}s"/>`;
      idx++;
    });
  });
  const total = sn.days.reduce((a, d) => a + d.count, 0), dd = sn.days;
  const blocks = [
    ["contributions, last year", String(total), dd.length ? fmtRange(dd[0].date, dd[dd.length - 1].date) : ""],
    ["current streak", sn.cur + (sn.cur === 1 ? " day" : " days"), sn.cur ? fmtRange(dd[sn.curStart].date, dd[sn.curEnd].date) : "none right now"],
    ["longest streak", sn.longest.n + (sn.longest.n === 1 ? " day" : " days"), sn.longest.n ? fmtRange(dd[sn.longest.s].date, dd[sn.longest.e].date) : "none yet"],
  ];
  let all = "";
  blocks.forEach(([label, big, range], i) => {
    const y = 96 + i * 66, d = r1(0.6 + i * 0.4);
    body += text(1000, y, label, { size: 13, fill: theme.sub, cls: "fade", style: `animation-delay:${d}s` });
    body += text(1000, y + 30, big, { size: 30, fill: theme.text, bold: true, cls: "fade", style: `animation-delay:${d}s` });
    body += text(1000, y + 50, range, { size: 13, fill: theme.sub, cls: "fade", style: `animation-delay:${d}s` });
    all += label + big + range;
  });
  return svgDoc({ w: W, h: H, theme, T, body, texts: all + "$ git log --since=1.year --stat Sample dataJanFebMarAprMayJunJulAugSepOctNovDec", title: `Contributions: ${total} in the last year, longest streak ${sn.longest.n} days` });
}

// ---- 7. Projects: heading + four linked cards -----------------------------------
export async function projectsHeading({ theme }) {
  const W = 1280, H = 110, T = 14;
  let body = text(40, 46, "$ ls projects/", { size: 18, fill: theme.sub }) + text(40, 90, "Projects", { size: 32, fill: theme.text, bold: true });
  for (let i = 0; i < 14; i++) body += `<rect class="pop" x="${W - 40 - 14 * 22 + i * 22}" y="${46 + (i % 2) * 0}" width="16" height="16" rx="3" fill="${theme.ramp[Math.min(4, Math.floor(i / 3.2))]}" style="animation-delay:${r1(0.3 + i * 0.09)}s"/>`;
  return svgDoc({ w: W, h: H, theme, T, body, texts: "$ ls projects/Projects", title: "Projects" });
}
const wrap = (s, n) => { const out = []; let line = ""; for (const w of s.split(" ")) { if ((line + " " + w).trim().length > n) { out.push(line); line = w; } else line = (line + " " + w).trim(); } if (line) out.push(line); return out.slice(0, 2); };
export async function project({ theme }, p) {
  const W = 630, H = 180, T = 14;
  let body = text(36, 54, p.name, { size: 24, fill: theme.text, bold: true }) + text(W - 32, 50, "open >", { size: 14, fill: theme.sub, anchor: "end" });
  wrap(p.description, 54).forEach((l, i) => { body += text(36, 90 + i * 24, l, { size: 16, fill: theme.sub, cls: "fade", style: "animation-delay:.5s" }); });
  body += `<circle class="pop" cx="42" cy="146" r="6" fill="${theme.ramp[3]}" style="animation-delay:.8s"/>`;
  body += text(56, 152, p.language, { size: 15, fill: theme.text });
  let x = 56 + p.language.length * 9 + 26, all = p.name + p.description + p.language;
  p.tags.forEach((t, i) => {
    const w = t.length * 7.8 + 22;
    body += `<g class="fade" style="animation-delay:${r1(1 + i * 0.25)}s"><rect x="${x}" y="133" width="${r1(w)}" height="26" rx="5" fill="none" stroke="${theme.ramp[2]}"/>${text(x + w / 2, 151, t, { size: 13, fill: theme.sub, anchor: "middle" })}</g>`;
    x += w + 8; all += t;
  });
  return svgDoc({ w: W, h: H, theme, T, body, texts: all + "open >", title: `${p.name}: ${p.description}` });
}

// ---- 8. Links: small buttons -----------------------------------------------------
export async function link({ theme }, l) {
  const W = 300, H = 90, T = 14;
  const body = `<rect x="14" y="14" width="${W - 28}" height="${H - 28}" rx="10" fill="${theme.ramp[0]}" stroke="${theme.ramp[2]}"/><g class="pop" style="animation-delay:.3s">${icon(l, 34, 29, 32, theme.text)}</g>${text(84, 54, l.label, { size: 21, fill: theme.text, bold: true })}`;
  return svgDoc({ w: W, h: H, theme, T, body, texts: l.label, title: l.label });
}

// ---- 9. Footer: git push ---------------------------------------------------------
export async function footer({ theme }) {
  const W = 1280, H = 150, T = 14, n = 48;
  let body = text(40, 52, "$ git push origin main", { size: 22, fill: theme.text, bold: true });
  for (let i = 0; i < n; i++) body += `<rect class="lit" x="${40 + i * 25}" y="76" width="18" height="18" rx="3" fill="${theme.ramp[3]}" style="--lo:${theme.ramp[0]};--hi:${theme.ramp[3]};animation-delay:${r1(0.4 + i * 0.05)}s"/>`;
  body += text(40, 128, "Everything up-to-date", { size: 20, fill: theme.sub, cls: "fade", style: "animation-delay:3.2s" });
  return svgDoc({ w: W, h: H, theme, T, body, texts: "$ git push origin mainEverything up-to-date", title: "git push origin main: everything up-to-date" });
}
