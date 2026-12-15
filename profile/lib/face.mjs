// Turns the profile photo into a 40x40 grid: each cell is background or a foreground tone (0 dark .. 1 light).
// The photo itself stays on your computer. The grid is saved to profile/face-grid.json (40x40 coarse tones only) and committed,
// so the daily GitHub Action can redraw the header without the photo. Without a photo or a saved grid, a placeholder is drawn.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { ROOT } from "./common.mjs";

const N = 40;
const gridFile = path.join(ROOT, "profile", "face-grid.json");

function placeholder() {
  const px = [];
  const inE = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = null;
    if (inE(x, y, 19.5, 41, 17, 11)) v = 0.42;
    if (inE(x, y, 19.5, 27, 4.5, 6)) v = 0.55;
    if (inE(x, y, 19.5, 17, 9.5, 11.5)) v = 0.66;
    if (inE(x, y, 19.5, 13, 10.5, 9.5) && y < 12) v = 0.14;
    if (inE(x, y, 15.5, 18, 1.6, 1.1) || inE(x, y, 23.5, 18, 1.6, 1.1)) v = 0.12;
    if (inE(x, y, 19.5, 24, 3.2, 0.9)) v = 0.3;
    px.push(v === null ? { bg: true, t: 1 } : { bg: false, t: v });
  }
  return px;
}

async function fromPhoto(file) {
  const { data } = await sharp(file).rotate().resize(N, N, { fit: "cover", position: sharp.strategy.attention })
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = (i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2], data[i * 4 + 3]];
  const lum = (c) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
  const hasAlpha = Array.from({ length: N * N }, (_, i) => px(i)[3]).filter((a) => a < 200).length > N * 4; // a real cutout
  const bg = new Uint8Array(N * N);
  if (hasAlpha) {
    for (let i = 0; i < N * N; i++) bg[i] = px(i)[3] < 140 ? 1 : 0;      // transparent = background
  } else {
    // plain-background photo: median colour of the border, flood-filled from the edges
    const border = [];
    for (let i = 0; i < N; i++) border.push(px(i), px((N - 1) * N + i), px(i * N), px(i * N + N - 1));
    const med = [0, 1, 2].map((k) => border.map((c) => c[k]).sort((a, b) => a - b)[border.length >> 1]);
    const dist = (c) => Math.hypot(c[0] - med[0], c[1] - med[1], c[2] - med[2]);
    const stack = [];
    const push = (x, y) => { if (x < 0 || y < 0 || x >= N || y >= N) return; const i = y * N + x; if (bg[i] || dist(px(i)) > 46) return; bg[i] = 1; stack.push(i); };
    for (let i = 0; i < N; i++) { push(i, 0); push(i, N - 1); push(0, i); push(N - 1, i); }
    while (stack.length) { const i = stack.pop(), x = i % N, y = (i / N) | 0; push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1); }
  }
  const ls = []; for (let i = 0; i < N * N; i++) if (!bg[i]) ls.push(lum(px(i)));
  const sorted = [...ls].sort((a, b) => a - b), lo = sorted[Math.floor(sorted.length * 0.02)], hi = sorted[Math.floor(sorted.length * 0.98)], span = Math.max(0.05, hi - lo);
  const cells = []; for (let i = 0; i < N * N; i++) cells.push(bg[i] ? { bg: true, t: 1 } : { bg: false, t: Math.min(1, Math.max(0, (lum(px(i)) - lo) / span)) });
  return cells;
}

export async function faceGrid(photo) {
  if (fs.existsSync(photo)) {
    const cells = await fromPhoto(photo);
    fs.writeFileSync(gridFile, JSON.stringify(cells.map((c) => (c.bg ? -1 : Math.round(c.t * 100) / 100))));
    return { cells, placeholder: false, source: "photo" };
  }
  if (fs.existsSync(gridFile)) {
    const flat = JSON.parse(fs.readFileSync(gridFile, "utf8"));
    return { cells: flat.map((v) => (v < 0 ? { bg: true, t: 1 } : { bg: false, t: v })), placeholder: false, source: "saved grid" };
  }
  return { cells: placeholder(), placeholder: true, source: "placeholder" };
}
