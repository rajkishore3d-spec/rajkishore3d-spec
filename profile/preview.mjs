// Local preview: shows README.md at GitHub's README width, light and dark, and serves it on http://127.0.0.1:4173
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { ROOT } from "./lib/common.mjs";

const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
const lightOnly = !readme.includes("<picture>");
const forTheme = (theme) => lightOnly ? readme.replace(/src="profile\//g, `src="/profile/`).split(/\n\n/).map((b) => `<p>${b}</p>`).join("\n") : readme.replace(/<picture>[\s\S]*?<img src="([^"]+)"([^>]*)><\/picture>/g, (_, src, rest) => `<img src="/${src.replace("-light.svg", `-${theme}.svg`)}"${rest}>`)
  .split(/\n\n/).map((b) => `<p>${b}</p>`).join("\n");
const html = `<!doctype html><meta charset="utf-8"><title>Profile preview</title>
<style>body{margin:0;font:14px system-ui;background:#888}h2{margin:16px;color:#fff}
.pane{width:888px;margin:0 auto 24px;padding:24px 32px;box-sizing:border-box}
.light{background:#fff}.dark{background:#0d1117}
.pane p{margin:0 0 12px;line-height:0}img{display:inline-block;vertical-align:top}</style>
<h2>Light</h2><div class="pane light">${forTheme("light")}</div>
${lightOnly ? "" : `<h2>Dark</h2><div class="pane dark">${forTheme("dark")}</div>`}`;
fs.mkdirSync(path.join(ROOT, "profile", "data"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "profile", "data", "preview.html"), html);

const types = { ".svg": "image/svg+xml", ".html": "text/html; charset=utf-8", ".json": "application/json" };
const port = Number(process.env.PORT || 4173);
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p === "/") p = "/profile/data/preview.html";
  const file = path.resolve(ROOT, "." + p);
  if (!file.startsWith(ROOT + path.sep) || file.includes(`${path.sep}node_modules${path.sep}`) || file.includes(`${path.sep}.git${path.sep}`)) { res.writeHead(403).end("no"); return; }
  fs.readFile(file, (e, buf) => { if (e) { res.writeHead(404).end("not found"); return; } res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" }).end(buf); });
}).listen(port, "127.0.0.1", () => console.log(`Preview: http://127.0.0.1:${port}`));
