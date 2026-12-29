// Turns the originals in /public/uploads into web-sized files.
// Results are kept in node_modules/.cache, which Vercel keeps between builds,
// so only new or changed files are processed.
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promises as fs, existsSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";

const run = promisify(execFile);
const ROOT = process.cwd();
const CACHE = path.join(ROOT, "node_modules/.cache/portfolio-media");
export const MEDIA_DIR = path.join(ROOT, "dist/assets/media");
const VERSION = "1";
const WIDTHS = [480, 960, 1440, 2400];
const MAX_VIDEO_WIDTH = 1920;
const MAX_BITRATE = 2_600_000; // re-encode uploads above this (bits per second)

sharp.cache(false);
let ffmpegPath;
async function ffmpeg() {
  if (ffmpegPath !== undefined) return ffmpegPath;
  const bundled = await import("ffmpeg-static").then((m) => m.default, () => null);
  for (const bin of [bundled, "ffmpeg"]) {
    if (!bin) continue;
    try {
      await run(bin, ["-version"]);
      return (ffmpegPath = bin);
    } catch {}
  }
  console.warn("ffmpeg not found: videos are copied as they are, without posters");
  return (ffmpegPath = null);
}

const sourceFile = (url) => {
  const file = path.join(ROOT, "public", decodeURIComponent(url));
  if (!url.startsWith("/uploads/") || !existsSync(file)) throw new Error(`File not found: ${url}`);
  return file;
};

const pending = new Map();
async function create(file, ext, make) {
  if (existsSync(file)) return;
  await fs.mkdir(CACHE, { recursive: true });
  const tmp = `${file}.${process.pid}.tmp${ext}`;
  await make(tmp);
  await fs.rename(tmp, file);
}

/** Runs `make(outFile)` once per unique input and copies the result into dist. */
async function cached(key, ext, make, publish = true) {
  const name = `${createHash("sha256").update(`${VERSION}|${key}`).digest("hex").slice(0, 16)}${ext}`;
  const file = path.join(CACHE, name);
  if (!pending.has(name)) pending.set(name, create(file, ext, make)); // the same file can be used twice
  await pending.get(name);
  await fs.mkdir(MEDIA_DIR, { recursive: true });
  if (publish) await fs.copyFile(file, path.join(MEDIA_DIR, name));
  return { url: `/assets/media/${name}`, file };
}

const hashOf = async (file) => createHash("sha256").update(await fs.readFile(file)).digest("hex");

/** Image -> { src, srcSet, pixelWidth, pixelHeight } in AVIF. */
export async function image(url, { widths = WIDTHS } = {}) {
  if (!url) return undefined;
  const file = sourceFile(url);
  if (/\.(svg|gif)$/i.test(file)) {
    const key = await hashOf(file);
    const { width, height } = await sharp(file).metadata();
    const out = await cached(key, path.extname(file).toLowerCase(), (to) => fs.copyFile(file, to));
    return { src: out.url, pixelWidth: width, pixelHeight: height };
  }
  const key = await hashOf(file);
  const meta = await sharp(file, { limitInputPixels: false }).metadata();
  const turned = (meta.orientation ?? 1) >= 5;
  const width = turned ? meta.height : meta.width;
  const height = turned ? meta.width : meta.height;
  // AVIF cannot be taller than 16384 px at a sensible size; very long shots stay within that.
  const max = Math.min(width, Math.floor((16000 * width) / height));
  const sizes = [...new Set([...widths.filter((w) => w < max * 0.9), Math.min(max, widths.at(-1))])];
  const isAvif = /\.avif$/i.test(file);
  const variants = [];
  for (const w of sizes) {
    const out = await cached(`${key}|${w}`, ".avif", async (to) => {
      if (isAvif && w === width) return fs.copyFile(file, to);
      await sharp(file, { limitInputPixels: false })
        .rotate()
        .resize({ width: w, withoutEnlargement: true })
        .avif({ quality: 62, effort: 4, chromaSubsampling: "4:4:4" })
        .toFile(to);
    });
    variants.push({ w, url: out.url });
  }
  return {
    src: variants.at(-1).url,
    srcSet: variants.length > 1 ? variants.map((v) => `${v.url} ${v.w}w`).join(",") : undefined,
    pixelWidth: width,
    pixelHeight: height,
  };
}

async function probe(bin, file) {
  const { stderr } = await run(bin, ["-hide_banner", "-i", file]).catch((e) => e);
  const size = stderr.match(/Video:.*?\b(\d{2,5})x(\d{2,5})\b/);
  const time = stderr.match(/Duration: (\d+):(\d+):([\d.]+)/);
  if (!size) throw new Error(`Cannot read video ${file}`);
  return {
    width: +size[1],
    height: +size[2],
    seconds: time ? +time[1] * 3600 + +time[2] * 60 + +time[3] : 0,
    audio: /Audio:/.test(stderr),
    h264: /Video: h264/.test(stderr),
  };
}

/** Video -> { src, poster, width, height }: muted H.264 plus a poster frame. */
export async function video(url) {
  const file = sourceFile(url);
  const key = await hashOf(file);
  const bin = await ffmpeg();
  if (!bin) return { src: (await cached(`${key}|raw`, path.extname(file).toLowerCase(), (to) => fs.copyFile(file, to))).url };
  const info = await probe(bin, file);
  const { size } = await fs.stat(file);
  const bitrate = info.seconds ? (size * 8) / info.seconds : Infinity;
  const keep = info.h264 && !info.audio && info.width <= MAX_VIDEO_WIDTH * 1.4 && bitrate <= MAX_BITRATE && /\.mp4$/i.test(file);
  const out = await cached(`${key}|video`, ".mp4", async (to) => {
    if (keep) return fs.copyFile(file, to);
    await run(
      bin,
      ["-v", "error", "-y", "-i", file, "-an", "-vf", `scale='min(${MAX_VIDEO_WIDTH},iw)':-2`, "-c:v", "libx264", "-preset", "medium", "-crf", "24", "-pix_fmt", "yuv420p", "-movflags", "+faststart", to],
      { maxBuffer: 1 << 26 },
    );
    if (info.h264 && !info.audio && (await fs.stat(to)).size > size) await fs.copyFile(file, to);
  });
  const png = await cached(`${key}|frame`, ".png", (to) => run(bin, ["-v", "error", "-y", "-i", file, "-frames:v", "1", to]), false);
  const poster = await cached(`${key}|poster`, ".avif", (to) =>
    sharp(png.file).resize({ width: 1200, withoutEnlargement: true }).avif({ quality: 50, effort: 4 }).toFile(to),
  );
  return { src: out.url, poster: poster.url, width: info.width, height: info.height };
}
