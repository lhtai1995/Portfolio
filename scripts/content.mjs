// Reads and checks /content, then writes what the pages need to src/generated.
import { promises as fs } from "node:fs";
import path from "node:path";
import { image, video } from "./media.mjs";

const ROOT = process.cwd();
const json = async (file) => JSON.parse(await fs.readFile(path.join(ROOT, file), "utf8"));
const WIDTHS = new Set(["full", "half", "third"]);

export async function loadProjects() {
  const dir = path.join(ROOT, "content/projects");
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith(".json"));
  const all = await Promise.all(files.map(async (f) => ({ ...(await json(`content/projects/${f}`)), file: f, slug: f.slice(0, -5) })));
  const projects = all.filter((p) => !p.draft).sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.title.localeCompare(b.title));
  for (const p of projects) {
    const where = `content/projects/${p.file}`;
    if (!p.title) throw new Error(`${where}: missing title`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug ?? "")) throw new Error(`${where}: slug "${p.slug}" may only use a-z, 0-9 and "-"`);
    if (!p.cover) throw new Error(`${where}: missing cover image`);
    for (const b of p.blocks ?? []) {
      if (!WIDTHS.has(b.width)) throw new Error(`${where}: unknown width "${b.width}"`);
      if (!b.file) throw new Error(`${where}: a gallery block has no file`);
    }
  }
  if (!projects.length) throw new Error("content/projects is empty");
  return projects;
}

/** Home has room for exactly 3 recent works: the ones marked "recent" first, then the next projects. */
export const pickRecent = (projects) => {
  const marked = projects.filter((p) => p.recent);
  return new Set([...marked, ...projects.filter((p) => !p.recent)].slice(0, 3).map((p) => p.slug));
};

/** Always 4 pictures: missing highlights fall back to the ones given, then to the cover. */
export const fourHighlights = (p) => {
  const given = (p.highlights ?? []).filter(Boolean);
  const pool = given.length ? given : [p.cover];
  return [0, 1, 2, 3].map((i) => pool[i % pool.length]);
};

const isVideo = (b) => (b.type ? b.type === "video" : /\.(mp4|mov|webm|m4v)$/i.test(b.file));

/** Runs jobs a few at a time so big images do not exhaust the build machine. */
async function pool(jobs, size = 3) {
  const queue = [...jobs];
  await Promise.all(Array.from({ length: size }, async () => { for (let j; (j = queue.shift()); ) await j(); }));
}

export async function generate() {
  const projects = await loadProjects();
  const site = await json("content/site.json");
  const recentSlugs = pickRecent(projects);
  const list = projects.map(({ title, slug, category = "", role = "", year = "", description = "", link = "", color = "#0099ff" }) => ({
    title, slug, category, role, year: String(year), description, link, color, recent: recentSlugs.has(slug), highlights: [],
  }));
  const galleries = {};
  const media = {};
  const jobs = [];
  projects.forEach((p, i) => {
    jobs.push(async () => (list[i].cover = await image(p.cover, { widths: [480, 960, 1200] })));
    fourHighlights(p).forEach((h, j) => jobs.push(async () => (list[i].highlights[j] = await image(h, { widths: [320, 400] }))));
    galleries[p.slug] = (p.blocks ?? []).map((b) => ({ type: isVideo(b) ? "video" : "image", width: b.width, alt: b.alt || undefined }));
    (p.blocks ?? []).forEach((b, j) => jobs.push(async () => (galleries[p.slug][j].media = await (isVideo(b) ? video(b.file) : image(b.file)))));
  });
  jobs.push(async () => (media.footerVideo = await video(site.footer.video)));
  await pool(jobs);

  const out = path.join(ROOT, "src/generated");
  await fs.mkdir(out, { recursive: true });
  for (const [name, data] of Object.entries({ projects: list, galleries, media })) await fs.writeFile(path.join(out, `${name}.json`), JSON.stringify(data));
  return { projects: list, galleries, site };
}
