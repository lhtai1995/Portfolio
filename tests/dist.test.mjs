// Checks the built site: every page is there, every local file it uses exists.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { gzipSync } from "node:zlib";

const DIST = path.join(process.cwd(), "dist");
const slugs = readdirSync("content/projects").filter((f) => f.endsWith(".json")).filter((f) => !JSON.parse(readFileSync(`content/projects/${f}`, "utf8")).draft).map((f) => f.slice(0, -5));
const pages = ["index", "about", "work", "play-ground/play-ground", ...slugs.map((s) => `work/${s}`)];
const html = Object.fromEntries(pages.map((p) => [p, readFileSync(path.join(DIST, `${p}.html`), "utf8")]));
const exists = (url) => existsSync(path.join(DIST, decodeURIComponent(url.split(/[?#]/)[0])));
const filesIn = (text) => [...new Set([...text.matchAll(/\/(?:assets|uploads)\/[A-Za-z0-9_%@.\/-]+\.[a-z0-9]{2,5}(?![A-Za-z0-9/])/g)].map((m) => m[0]))];

test("every file used by a page exists", () => {
  for (const p of pages) for (const f of filesIn(html[p])) assert.ok(exists(f), `${p}: ${f}`);
});

test("every file used by scripts and styles exists", () => {
  for (const dir of ["assets/js", "assets/css"])
    for (const f of readdirSync(path.join(DIST, dir))) for (const u of filesIn(readFileSync(path.join(DIST, dir, f), "utf8"))) if (u.startsWith("/assets/")) assert.ok(exists(u), `${f}: ${u}`);
});

test("internal links lead to a page", () => {
  const routes = new Set(pages.map((p) => (p === "index" ? "/" : `/${p}`)));
  for (const p of pages)
    for (const [, href] of html[p].matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)) {
      if (/^(https?:|mailto:|tel:|\/uploads\/)/.test(href)) continue;
      const route = new URL(href, `https://x/${p === "index" ? "" : p}`).pathname;
      assert.ok(routes.has(route), `${p}: ${href}`);
    }
});

test("every page has its search tags and the desktop notice", () => {
  for (const p of pages) {
    assert.match(html[p], /<title>[^<]+<\/title>/);
    assert.ok(html[p].includes(`<link rel="canonical" href="https://www.lamhuutai.com${p === "index" ? "" : `/${p}`}">`), p);
    assert.match(html[p], /id="desktop-experience-notice"/);
    assert.match(html[p], /G-6RXBHV60E2/);
  }
});

test("Work lists every project", () => {
  for (const s of slugs) assert.ok(html.work.includes(`href="./work/${s}"`) || html.work.includes(`/work/${s}"`), s);
});

test("pages stay light", () => {
  for (const p of pages) {
    const js = [...html[p].matchAll(/modulepreload" href="([^"]+)"/g)].reduce((n, [, f]) => n + gzipSync(readFileSync(path.join(DIST, f))).length, 0);
    assert.ok(gzipSync(html[p]).length < 40_000, `${p}: HTML`);
    assert.ok(js < 650_000, `${p}: ${js} bytes of scripts`);
    assert.doesNotMatch(html[p], /framerusercontent\.com/);
  }
});

test("the editor is published", () => {
  assert.ok(statSync(path.join(DIST, "admin/index.html")).size > 5000);
  assert.ok(exists("/admin/sveltia-cms.js"));
});
