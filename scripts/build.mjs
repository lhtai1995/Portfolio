// content + components -> static site in /dist
import { build as esbuild, transform } from "esbuild";
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { Writable } from "node:stream";
import { pathToFileURL } from "node:url";
import { DOMParser } from "linkedom";
import { generate } from "./content.mjs";
import { cmsConfig } from "./cms-config.mjs";

const ROOT = process.cwd();
const DIST = path.join(ROOT, "dist");
const TMP = path.join(ROOT, ".cache/server");
const ORIGIN = "https://www.lamhuutai.com";
const NOTICE_QUERY = "(min-width:1365px)";
const at = (...p) => path.join(ROOT, ...p);
const read = (file) => fs.readFile(at(file), "utf8");
const json = async (file) => JSON.parse(await read(file));
const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const started = Date.now();
const step = (label) => console.log(`${((Date.now() - started) / 1000).toFixed(1)}s ${label}`);

await fs.rm(DIST, { recursive: true, force: true });
await fs.cp(at("public"), DIST, { recursive: true, filter: (f) => !f.startsWith(at("public/uploads") + path.sep) || f.startsWith(at("public/uploads/docs")) });

// 1. Content and media
const { projects, site } = await generate();
step(`content: ${projects.length} projects`);

// 2. Browser and build-time bundles
const define = { "process.env.NODE_ENV": '"production"' };
const client = await esbuild({
  entryPoints: { app: at("src/client.js") },
  bundle: true, minify: true, splitting: true, format: "esm", target: "es2022", define,
  outdir: path.join(DIST, "assets/js"), entryNames: "[name]-[hash]", chunkNames: "[name]-[hash]",
  metafile: true, legalComments: "eof", logLevel: "error",
});
await fs.rm(TMP, { recursive: true, force: true });
await esbuild({ entryPoints: [at("src/server.js")], bundle: true, splitting: true, format: "esm", platform: "node", define, outdir: TMP, outExtension: { ".js": ".mjs" }, logLevel: "error" });
await fs.writeFile(path.join(TMP, "react.cjs"), "module.exports = globalThis.__REACT__;");
await esbuild({ entryPoints: [at("node_modules/react-dom/server.node.js")], bundle: true, format: "cjs", platform: "node", define, alias: { react: path.join(TMP, "react.cjs") }, outfile: path.join(TMP, "react-dom.cjs"), logLevel: "error" });
step("bundles");

// Which files each page needs, so the browser can fetch them at once.
const outputs = Object.entries(client.metafile.outputs);
const urlOf = (file) => "/" + path.relative("dist", path.relative(ROOT, path.resolve(ROOT, file)));
const entry = outputs.find(([, o]) => o.entryPoint?.endsWith("src/client.js"));
const staticImports = (file, seen = new Set()) => {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const i of client.metafile.outputs[file].imports) if (i.kind === "import-statement") staticImports(i.path, seen);
  return seen;
};
const chunkFor = (page) => outputs.find(([, o]) => o.entryPoint?.endsWith(`framer/pages/${page}.js`))[0];
const preloadsFor = (page) => [...new Set([...staticImports(entry[0]), ...staticImports(chunkFor(page))])].filter((f) => f !== entry[0]).map(urlOf);

// 3. Render
globalThis.location = new URL(ORIGIN + "/");
globalThis.DOMParser = DOMParser;
const { getPageRoot, styleSheet } = await import(pathToFileURL(path.join(TMP, "server.mjs")));
const { renderToPipeableStream } = createRequire(import.meta.url)(path.join(TMP, "react-dom.cjs"));
const svg = globalThis.__svgManager;

async function render(routeId, pathVariables) {
  styleSheet.clear();
  svg.entries.clear();
  svg.vectorSetItems.clear();
  const element = await getPageRoot({ routeId, localeId: "default", pathVariables });
  const html = await new Promise((resolve, reject) => {
    let out = "";
    const sink = new Writable({ write(c, _, next) { out += c; next(); }, final(done) { resolve(out); done(); } });
    const stream = renderToPipeableStream(element, { onAllReady: () => stream.pipe(sink), onError: reject });
  });
  const icons = [
    ...[...svg.entries.values()].map((e) => e.svg),
    ...[...svg.vectorSetItems].filter(([, v]) => !v.svg.startsWith("<svg data-ext")).map(([id, v]) => v.svg.replace("<svg", `<svg id="${id}"`)),
  ].join("");
  return { html, icons, css: [...styleSheet.getStyles()].join("\n"), components: [...styleSheet.getComponentIds()] };
}

const seo = { home: (await json("content/home.json")).seo, about: (await json("content/about.json")).seo, work: (await json("content/work.json")).seo, playground: (await json("content/playground.json")).seo };
const projectSeo = (await json("content/work.json")).projectSeo;
const fill = (text, p) => text.replaceAll("{title}", p.title).replaceAll("{description}", p.description);
const breakpoints = (d, m) => [{ hash: d, mediaQuery: "(min-width: 1365px)" }, { hash: m, mediaQuery: "(max-width: 1364.98px)" }];
const pages = [
  { file: "index.html", url: "/", page: "home", route: "augiA20Il", breakpoints: breakpoints("72rtr7", "skncko"), seo: seo.home },
  { file: "about.html", url: "/about", page: "about", route: "iRoLtvwoz", breakpoints: breakpoints("dnxggn", "1200u8j"), seo: seo.about, preload: { href: "/assets/images/LEgqmNmSsX8ffdue4mJ5Lc5ZiYI-f7dcc883.avif" } },
  { file: "work.html", url: "/work", page: "work", route: "IhqeEvgQx", breakpoints: breakpoints("19rmtb5", "b0l5me"), seo: seo.work, preload: { href: projects[0].cover.src, srcset: projects[0].cover.srcSet, sizes: "533.3333px" } },
  { file: "play-ground/play-ground.html", url: "/play-ground/play-ground", page: "playground", route: "V7trANvn7", vars: { uBj7yctXW: "play-ground" }, breakpoints: breakpoints("1c8ewvv", "10zf3pb"), seo: seo.playground },
  ...projects.map((p) => ({
    file: `work/${p.slug}.html`, url: `/work/${p.slug}`, page: "project", route: "fAeqOzOjP", vars: { vDcDLj2Qo: p.slug }, breakpoints: breakpoints("1or32f3", "1lvdjxy"),
    seo: { title: fill(projectSeo.title, p), description: fill(projectSeo.description, p) }, image: p.cover.src,
  })),
];

const rendered = [];
for (const p of pages) {
  const result = await render(p.route, p.vars);
  // Fail loudly if a page breakpoint changed in the components but not here.
  for (const b of p.breakpoints) if (!result.html.includes(`framer-${b.hash}`) && !result.html.includes(`hidden-${b.hash}`)) throw new Error(`${p.url}: unknown breakpoint ${b.hash}`);
  rendered.push({ ...p, ...result });
}
step(`rendered ${pages.length} pages`);

// 4. Styles: rules used by every page go in one cached file, the rest per page
const minify = async (css) => (await transform(css, { loader: "css", minify: true, target: ["chrome110", "safari15.4", "firefox110"], legalComments: "none" })).code.trim();
const hashed = async (name, code) => {
  const file = `/assets/css/${name}-${createHash("sha256").update(code).digest("hex").slice(0, 10)}.css`;
  await fs.mkdir(path.join(DIST, "assets/css"), { recursive: true });
  await fs.writeFile(path.join(DIST, file), code);
  return file;
};
const commonCss = await hashed("site", await minify([await read("src/reset.css"), await read("src/fonts.css"), await read("src/base.css"), await read("src/site.css")].join("\n")));
const boot = (await transform((await read("src/boot.js")).replace("__ENTRY__", urlOf(entry[0])), { minify: true })).code.trim();
const nested = (await transform(await read("src/nested-links.js"), { minify: true, legalComments: "none" })).code.trim();
const hiddenRules = (p) => p.breakpoints.map((b) => `@media ${b.mediaQuery}{.hidden-${b.hash}{display:none!important}}`).join("");
const pageCss = new Map();
for (const r of rendered) if (!pageCss.has(r.page)) pageCss.set(r.page, { css: "", ids: new Set() });
for (const r of rendered) { const c = pageCss.get(r.page); if (r.css.length > c.css.length) c.css = r.css; r.components.forEach((id) => c.ids.add(id)); }
for (const [name, c] of pageCss) c.file = await hashed(name, await minify(c.css + hiddenRules(rendered.find((r) => r.page === name))));

// 5. HTML
const GA = "G-6RXBHV60E2";
const ICON = "/assets/images/t5H6Nh3RayZ8uIMOpAcfx3k9W4-18a5e00b.png";
for (const r of rendered) {
  const { title, description } = r.seo;
  const css = pageCss.get(r.page);
  const url = ORIGIN + (r.url === "/" ? "" : r.url);
  const hydrate = { routeId: r.route, localeId: "default", ...(r.vars && { pathVariables: r.vars }), breakpoints: r.breakpoints };
  const html = `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="max-image-preview:large">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<link rel="icon" href="${ICON}">
<script>${boot}</script>
<link rel="stylesheet" href="${commonCss}">
<link rel="stylesheet" href="${css.file}">
<style data-framer-css-ssr-minified data-framer-components="${esc([...css.ids].join(" "))}"></style>
<link rel="preload" href="/assets/fonts/sh6WdegxUPLwf6maNVTPdFTJOG8-9c7aaf26.woff2" as="font" type="font/woff2" crossorigin>
${r.preload ? `<link rel="preload" as="image" href="${r.preload.href}"${r.preload.srcset ? ` imagesrcset="${r.preload.srcset}" imagesizes="${r.preload.sizes}"` : ""} media="${NOTICE_QUERY}" fetchpriority="high">\n` : ""}${[urlOf(entry[0]), ...preloadsFor(r.page)].map((f) => `<link rel="modulepreload" href="${f}" media="${NOTICE_QUERY}">`).join("\n")}
<script async src="https://www.googletagmanager.com/gtag/js?id=${GA}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date);gtag("config","${GA}")</script>
</head>
<body class="framer-cursor-none">
<div id="main" data-framer-hydrate-v2="${esc(JSON.stringify(hydrate))}">${r.html}</div>
<div id="svg-templates" style="position: absolute; overflow: hidden; bottom: 0; left: 0; width: 0; height: 0; z-index: 0; contain: strict" aria-hidden="true">${r.icons}</div>
<script>${nested}</script>
<main id="desktop-experience-notice" aria-label="Desktop viewing notice"><p>${esc(site.desktopNotice)}</p></main>
</body>
</html>
`;
  const file = path.join(DIST, r.file);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, html);
}

// 6. Search engines and the editor
await fs.writeFile(path.join(DIST, "robots.txt"), `User-agent: *\nDisallow: /admin/\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
await fs.writeFile(path.join(DIST, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${ORIGIN}${p.url === "/" ? "/" : p.url}</loc></url>`).join("\n")}\n</urlset>\n`);
await cmsConfig(DIST);
step("done");
process.exit(0);
