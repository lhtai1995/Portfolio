// Local preview: builds, serves /dist at http://localhost:3000 and rebuilds when something changes.
import { spawn } from "node:child_process";
import { createReadStream, existsSync, statSync, watch } from "node:fs";
import http from "node:http";
import path from "node:path";

const DIST = path.join(process.cwd(), "dist");
const PORT = Number(process.env.PORT) || 3000;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".avif": "image/avif", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".gif": "image/gif", ".mp4": "video/mp4", ".woff2": "font/woff2", ".pdf": "application/pdf", ".xml": "application/xml", ".txt": "text/plain" };

let running = false;
let again = false;
const build = () => {
  if (running) return (again = true);
  running = true;
  spawn(process.execPath, ["scripts/build.mjs"], { stdio: "inherit" }).on("exit", () => {
    running = false;
    if (again) { again = false; build(); }
  });
};
build();
let timer;
for (const dir of ["content", "src", "framer", "public"])
  watch(dir, { recursive: true }, (_, file) => {
    if (String(file).includes("generated")) return;
    clearTimeout(timer);
    timer = setTimeout(build, 300);
  });

http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const file = [url, `${url}.html`, path.join(url, "index.html")].map((f) => path.join(DIST, f)).find((f) => f.startsWith(DIST) && existsSync(f) && statSync(f).isFile());
  if (!file) return res.writeHead(404).end("Not found");
  const { size } = statSync(file);
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? "");
  const start = range?.[1] ? +range[1] : 0;
  const end = range?.[2] ? Math.min(+range[2], size - 1) : size - 1;
  res.writeHead(range ? 206 : 200, { "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream", "Content-Length": end - start + 1, "Accept-Ranges": "bytes", ...(range && { "Content-Range": `bytes ${start}-${end}/${size}` }) });
  createReadStream(file, { start, end }).pipe(res);
}).listen(PORT, () => console.log(`http://localhost:${PORT}`));
