// Turns profile/avatar.jpg into a 40x40 grid: each cell is background or a foreground tone (0 dark .. 1 light).
// Without a photo it draws a plain placeholder silhouette so the header still works.
import fs from "node:fs";
import sharp from "sharp";

const N = 40;

function placeholder() {
  const px = [];
  const inE = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = null;
    if (inE(x, y, 19.5, 41, 17, 11)) v = 0.42;                 // shoulders
    if (inE(x, y, 19.5, 27, 4.5, 6)) v = 0.55;                 // neck
    if (inE(x, y, 19.5, 17, 9.5, 11.5)) v = 0.66;              // face
    if (inE(x, y, 19.5, 13, 10.5, 9.5) && y < 12) v = 0.14;    // hair
    if (inE(x, y, 15.5, 18, 1.6, 1.1) || inE(x, y, 23.5, 18, 1.6, 1.1)) v = 0.12; // eyes
    if (inE(x, y, 19.5, 24, 3.2, 0.9)) v = 0.3;                // mouth
    px.push(v === null ? { bg: true, t: 1 } : { bg: false, t: v });
  }
  return px;
}

export async function faceGrid(file) {
  if (!fs.existsSync(file)) return { cells: placeholder(), placeholder: true };
  const { data } = await sharp(file).rotate().resize(N, N, { fit: "cover", position: sharp.strategy.attention })
    .removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const rgb = (i) => [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
  const lum = (c) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
  // background colour = median of the border pixels
  const border = [];
  for (let i = 0; i < N; i++) border.push(rgb(i), rgb((N - 1) * N + i), rgb(i * N), rgb(i * N + N - 1));
  const med = [0, 1, 2].map((k) => border.map((c) => c[k]).sort((a, b) => a - b)[border.length >> 1]);
  const dist = (c) => Math.hypot(c[0] - med[0], c[1] - med[1], c[2] - med[2]);
  // flood fill from the edges: connected pixels close to the background colour are background
  const bg = new Uint8Array(N * N), stack = [];
  const push = (x, y) => { if (x < 0 || y < 0 || x >= N || y >= N) return; const i = y * N + x; if (bg[i] || dist(rgb(i)) > 46) return; bg[i] = 1; stack.push(i); };
  for (let i = 0; i < N; i++) { push(i, 0); push(i, N - 1); push(0, i); push(N - 1, i); }
  while (stack.length) { const i = stack.pop(), x = i % N, y = (i / N) | 0; push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1); }
  const ls = []; for (let i = 0; i < N * N; i++) if (!bg[i]) ls.push(lum(rgb(i)));
  const lo = Math.min(...ls), hi = Math.max(...ls), span = Math.max(0.05, hi - lo);
  const cells = []; for (let i = 0; i < N * N; i++) cells.push(bg[i] ? { bg: true, t: 1 } : { bg: false, t: (lum(rgb(i)) - lo) / span });
  return { cells, placeholder: false };
}
