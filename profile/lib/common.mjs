// Shared helpers: theme colours, seeded random, SVG wrapper, embedded font, animation CSS.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";
import subsetFont from "subset-font";

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, "..", "..");

export const THEMES = {
  light: {
    name: "light", card: "#FBF3EC", border: "#EAD3CC", text: "#1E0B0C", sub: "#7A5E5A",
    ramp: ["#F1E2DD", "#F7C6BF", "#F08A80", "#E1141A", "#9A0B10"],
    lang: ["#9A0B10", "#E1141A", "#F08A80", "#F7C6BF", "#CDB8B2"], white: 0.6,
  },
  dark: {
    name: "dark", card: "#140A0B", border: "#2E1A1C", text: "#FBF3EC", sub: "#A98F8B",
    ramp: ["#24100F", "#5A0D12", "#9A1218", "#E1141A", "#FF5A5E"],
    lang: ["#FF5A5E", "#E1141A", "#9A1218", "#5A0D12", "#7A6360"], white: 0.3,
  },
};

// ---- small utilities -------------------------------------------------------
export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const r1 = (n) => Math.round(n * 10) / 10;
export const sha7 = (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 7);

export function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a += 0x6D2B79F5; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
export function ramp7(ramp) { // 5 stops -> 7 shades, empty to full
  const out = [];
  for (let i = 0; i < 7; i++) {
    const t = (i / 6) * (ramp.length - 1), lo = Math.floor(t), hi = Math.min(ramp.length - 1, lo + 1), f = t - lo;
    const a = hex(ramp[lo]), b = hex(ramp[hi]);
    out.push(toHex(a.map((v, k) => v + (b[k] - v) * f)));
  }
  return out;
}

// ---- embedded font (JetBrains Mono, cut down to the letters a card uses) ------
const fontFiles = { 400: "jetbrains-mono-latin-400-normal.woff", 700: "jetbrains-mono-latin-700-normal.woff" };
const fontBuf = {};
export async function fontCss(textUsed) {
  const chars = [...new Set((textUsed + "0123456789 .,:-/_$()>+%#@").split(""))].join("");
  let css = "";
  for (const w of [400, 700]) {
    fontBuf[w] ??= fs.readFileSync(path.join(ROOT, "profile", "fonts", fontFiles[w]));
    const out = await subsetFont(fontBuf[w], chars, { targetFormat: "woff2" });
    css += `@font-face{font-family:'JB';font-weight:${w};src:url(data:font/woff2;base64,${Buffer.from(out).toString("base64")}) format('woff2')}`;
  }
  return css;
}

// ---- animation CSS ---------------------------------------------------------
// Every card loops: build, hold, clear, build again. The un-animated state is the finished card,
// so prefers-reduced-motion simply turns the animations off.
export function animCss(T, theme) {
  return `
.t{font-family:'JB',monospace}.b{font-weight:700}
.pop,.drop,.flip,.fade,.slide,.lit,.draw{animation-duration:${T}s;animation-iteration-count:infinite;animation-fill-mode:both;animation-timing-function:ease-out}
.pop,.drop,.flip,.fade,.draw,.slide{transform-box:fill-box;transform-origin:center}
.pop{animation-name:pop}.drop{animation-name:drop}.flip{animation-name:flip}.fade{animation-name:fade}.slide{animation-name:slide}.lit{animation-name:lit}.draw{animation-name:draw;transform-origin:top}
@keyframes pop{0%{opacity:0;transform:scale(.15)}3%{opacity:1;transform:scale(1.18)}5%,90%{opacity:1;transform:scale(1)}97%,100%{opacity:0;transform:scale(.15)}}
@keyframes drop{0%{opacity:0;transform:translateY(-26px)}4%,90%{opacity:1;transform:translateY(0)}97%,100%{opacity:0;transform:translateY(-26px)}}
@keyframes flip{0%{opacity:0;transform:scaleX(0)}4%,90%{opacity:1;transform:scaleX(1)}97%,100%{opacity:0;transform:scaleX(0)}}
@keyframes fade{0%{opacity:0}4%,90%{opacity:1}97%,100%{opacity:0}}
@keyframes slide{0%{opacity:0;transform:translateX(-18px)}4%,90%{opacity:1;transform:translateX(0)}97%,100%{opacity:0;transform:translateX(-18px)}}
@keyframes lit{0%{fill:var(--lo)}3%,90%{fill:var(--hi)}97%,100%{fill:var(--lo)}}
@keyframes draw{0%{transform:scaleY(0)}8%,90%{transform:scaleY(1)}97%,100%{transform:scaleY(0)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;
}

// ---- card wrapper ----------------------------------------------------------
export async function svgDoc({ w, h, theme, T = 12, body, texts, title, extraCss = "", defs = "" }) {
  const css = (await fontCss(texts + title)) + animCss(T, theme) + extraCss;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><style>${css}</style>${defs}<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="14" fill="${theme.card}" stroke="${theme.border}"/>${body}</svg>`;
}

export const text = (x, y, s, { size = 18, fill, bold = false, anchor = "start", cls = "", style = "" } = {}) =>
  `<text class="t${bold ? " b" : ""}${cls ? " " + cls : ""}" x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}"${style ? ` style="${style}"` : ""}>${esc(s)}</text>`;

export const sampleBadge = (theme, w) => text(w - 24, 34, "Sample data", { size: 13, fill: theme.sub, anchor: "end" });
