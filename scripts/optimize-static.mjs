import { readFile, writeFile } from "node:fs/promises"

const pages = [
  "index.html",
  "about.html",
  "work.html",
  "play-ground/play-ground.html",
  "work/zoneb.html",
  "work/whammytech.html",
  "work/bulgogi.html",
  "work/zone-b.html",
  "work/skeleton.html",
]

const oldRuntimeName = "script_main.dibiALzl-4275db52.js"
const newRuntimeName = "script_main.dibiALzl-e0086847.js"
const framerPreconnect = '<link href="https://framerusercontent.com" rel="preconnect" crossorigin="">'
const externalCmsRouterScript = '<script src="/assets/js/local-cms-router.js"></script>'
const localCmsRouterSource = (
  await readFile(new URL("../assets/js/local-cms-router.js", import.meta.url), "utf8")
).trim()
const inlineCmsRouterScript = `<script id="local-cms-router">${localCmsRouterSource}</script>`
const primaryFontPreload =
  '<link rel="preload" href="/assets/fonts/sh6WdegxUPLwf6maNVTPdFTJOG8-9c7aaf26.woff2" as="font" type="font/woff2" crossorigin>'
const desktopGuardStyle = `<style id="desktop-experience-guard">#desktop-experience-notice{display:none}@media (max-width:1364px){html,body{min-height:100%;margin:0;background:#ffffeb}body>:not(#desktop-experience-notice){display:none!important}#desktop-experience-notice{box-sizing:border-box;display:flex;min-height:100vh;min-height:100svh;align-items:center;justify-content:center;padding:32px;color:#2c2e2a;font-family:Inter,sans-serif;font-size:20px;font-weight:500;line-height:1.4;text-align:center}}</style>`
const desktopGuardMarkup =
  '<main id="desktop-experience-notice" aria-label="Desktop viewing notice"><p>For the best experience…</p></main>'
const mediaSkeletonStyle = `<style id="media-skeleton-style">@keyframes media-skeleton-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}#main img[data-media-skeleton-pending],#main video[data-media-skeleton-pending]{background-color:#e7e9e6!important;background-image:linear-gradient(100deg,transparent 20%,rgba(255,255,255,.62) 50%,transparent 80%)!important;background-position:200% 0;background-repeat:no-repeat!important;background-size:200% 100%!important;animation:media-skeleton-shimmer 1.35s ease-in-out infinite}@media (prefers-reduced-motion:reduce){#main img[data-media-skeleton-pending],#main video[data-media-skeleton-pending]{animation:none;background-position:0 0}}</style>`
const mediaSkeletonRuntime = `<script id="media-skeleton-runtime">(()=>{if(globalThis.__MEDIA_SKELETON_INSTALLED__)return;globalThis.__MEDIA_SKELETON_INSTALLED__=!0;const e="data-media-skeleton-pending",t='video,img:not([src$=".svg"]):not([src^="data:"])',n=new WeakMap,i=()=>/^\\/work\\/[^/]+\\/?$/.test(location.pathname),a=e=>e instanceof HTMLImageElement?e.complete&&e.naturalWidth>0:e instanceof HTMLVideoElement&&e.readyState>=2,o=t=>{t.removeAttribute(e);const i=n.get(t);i&&(t.removeEventListener(i.event,i.done),t.removeEventListener("error",i.done),n.delete(t))},r=t=>{if(!i()||!t.matches('video,img:not([src$=".svg"]):not([src^="data:"])'))return;if(a(t)){o(t);return}t.setAttribute(e,"");if(n.has(t))return;const r=t instanceof HTMLImageElement?"load":"loadeddata",d=()=>o(t);n.set(t,{event:r,done:d}),t.addEventListener(r,d,{once:!0}),t.addEventListener("error",d,{once:!0}),a(t)&&d()},d=(e=document)=>{if(!i())return;e instanceof Element&&e.matches(t)&&r(e),e.querySelectorAll?.(t).forEach(r)};d();new MutationObserver(e=>{if(!i())return;for(const t of e)"attributes"===t.type?r(t.target):t.addedNodes.forEach(d)}).observe(document.documentElement,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["src","srcset","poster"]}),document.addEventListener("framer:pageview",()=>queueMicrotask(()=>d()))})()</script>`
const fullColumn =
  "(min-width: 1440px) calc(100vw - 596px), (max-width: 1439.98px) 100vw"
const halfColumn =
  "(min-width: 1440px) calc((100vw - 620px) / 2), (max-width: 1439.98px) 100vw"

const responsiveImages = {
  "work/zoneb.html": {
    full: [
      "11FbL9z1e4wwa1RlqDimiGBhxM",
      "MXmbxtZvmuD2SRRMyAs39h7tT7c",
      "Tkhd3nbdQ7kgBgOT388CBrDl0Y",
    ],
    half: ["qCG3dZefe5YKyAiURMHzKIhvY"],
    priority: "11FbL9z1e4wwa1RlqDimiGBhxM",
  },
  "work/whammytech.html": {
    full: ["Q1449GH0o1Zp3IFjyFxOlwtoM", "9HAr9VaPaZdSYQVYrvZFHgQaZd0"],
    half: [],
    priority: "Q1449GH0o1Zp3IFjyFxOlwtoM",
  },
  "work/bulgogi.html": {
    full: ["KN2J2ZavazS3FdTgLYqt1cLzYjU"],
    half: [
      "Juz1ZIFGJCA2B80xwJU5yRH7jw",
      "Y6dRr2Ue1HMFV0JRJCWkaMamXxA",
      "qWVrBBn9ZXKlxEjuJjcXGRcY4jM",
      "cI7wnyV5TyilNOPih6olLc1Ahic",
      "aK5JI1ANsqhgulPcVRbfPbPZw",
    ],
    priority: "Juz1ZIFGJCA2B80xwJU5yRH7jw",
  },
  "work/zone-b.html": {
    full: ["8PA5xHKTkPEBbuarlHwBytCUTsM"],
    half: ["5m70y0fB2rq0p0dOcwhrSLZMG8"],
    priority: "8PA5xHKTkPEBbuarlHwBytCUTsM",
  },
  "work/skeleton.html": {
    full: [
      "lSJ69yerkToWbXVBDPEFXmOuvsw",
      "IWrKPWzq88ifUFHAoJv1GgkjYV4",
      "k3Jt0IkhVbu745iyUJIuSG7mAUg",
      "0ZtF1kWrCgNyTLp98DRUHNy6Y",
      "LQRvBx95414Mm1Fi9p6TbRJHMdQ",
      "jUW3y21uvG2PEQuoi7G5KBjfVY",
      "vqDNHE6XZFuooD7AF6VBsXZg",
    ],
    half: [],
    priority: "lSJ69yerkToWbXVBDPEFXmOuvsw",
  },
}

const pageLcpImages = {
  "about.html": "LEgqmNmSsX8ffdue4mJ5Lc5ZiYI",
  "work.html": "IZ8FtfBks3zJKn98Cn4pUou60",
}

const criticalImageAssets = {
  ...pageLcpImages,
  ...Object.fromEntries(
    Object.entries(responsiveImages).map(([page, rules]) => [page, rules.priority]),
  ),
}

function optimizeImageTag(tag, rules) {
  const matchedWidth = rules.full.some((asset) => tag.includes(asset))
    ? fullColumn
    : rules.half.some((asset) => tag.includes(asset))
      ? halfColumn
      : null

  if (!matchedWidth) return tag

  let optimized = tag.replace(/sizes="[^"]*"/, `sizes="${matchedWidth}"`)
  if (tag.includes(rules.priority) && !optimized.includes("fetchpriority=")) {
    optimized = optimized.replace("<img ", '<img fetchpriority="high" ')
  }
  return optimized
}

function createImagePreload(html, asset) {
  const imageTag = html.match(new RegExp(`<img\\b[^>]*${asset}[^>]*>`))?.[0]
  const href = imageTag?.match(/\bsrc="([^"]+)"/)?.[1]
  if (!imageTag || !href) return null

  const srcset = imageTag.match(/\bsrcset="([^"]+)"/)?.[1]
  const sizes = imageTag.match(/\bsizes="([^"]+)"/)?.[1]
  return `<link rel="preload" as="image" href="${href}" fetchpriority="high"${
    srcset ? ` imagesrcset="${srcset}"` : ""
  }${sizes ? ` imagesizes="${sizes}"` : ""} data-local-lcp-preload>`
}

for (const page of pages) {
  const pageUrl = new URL(`../${page}`, import.meta.url)
  let html = await readFile(pageUrl, "utf8")

  html = html.replaceAll(oldRuntimeName, newRuntimeName)
  html = html.replaceAll(
    "https://framerusercontent.com../assets/",
    "https://framerusercontent.com/assets/",
  )
  html = html.replace(
    /<script\b[^>]*\bsrc="[^"]*assets\/js\/(?:js-5c7dc0cf|script-81ba3be1)\.js"[^>]*><\/script>/g,
    "",
  )
  html = html.replace(
    /\s*<!-- Initialize gtag before head-end custom code can call it\. -->/g,
    "",
  )
  html = html.replace(/<style id="approved-framer-badge-removal">[\s\S]*?<\/style>/g, "")
  html = html.replace(
    /<div id="__framer-badge-container">[\s\S]*?(?=<script\b)/g,
    "",
  )
  html = html.replaceAll(framerPreconnect, "")
  html = html.replace(
    /(?:\s*<link href="https:\/\/fonts\.gstatic\.com" rel="preconnect" crossorigin="">)+/g,
    "",
  )
  html = html.replace(/@font-face \{ font-family: "Fuzzy Bubbles";[^}]*\}/g, (fontFace) =>
    fontFace.includes("font-display:")
      ? fontFace
      : fontFace.replace(/\s*}$/, "; font-display: swap }"),
  )
  if (!html.includes(primaryFontPreload)) {
    html = html.replace(framerPreconnect, `${framerPreconnect}\n\t${primaryFontPreload}`)
  }
  html = html.replace(
    /href="(\.\.?\/[^"?#]*?)\.html([#?][^"]*)?"/g,
    (_match, target, suffix = "") => `href="${target}${suffix}"`,
  )

  if (!html.includes('id="desktop-experience-guard"')) {
    html = html.replace("</head>", `${desktopGuardStyle}</head>`)
  }
  html = html.replace(/<style id="media-skeleton-style">[\s\S]*?<\/style>/g, "")
  html = html.replace(/<script id="media-skeleton-runtime">[\s\S]*?<\/script>/g, "")
  html = html.replace(
    "</head>",
    `${mediaSkeletonStyle}${mediaSkeletonRuntime}</head>`,
  )
  html = html.replaceAll(externalCmsRouterScript, "")
  html = html.replace(/<script id="local-cms-router">[\s\S]*?<\/script>/g, "")
  html = html.replace("</head>", `${inlineCmsRouterScript}</head>`)
  if (!html.includes('id="desktop-experience-notice"')) {
    html = html.replace("</body>", `${desktopGuardMarkup}</body>`)
  }

  const rules = responsiveImages[page]
  if (rules) {
    html = html.replace(/<img\b[^>]*>/g, (tag) => optimizeImageTag(tag, rules))
  }

  const lcpImage = pageLcpImages[page]
  if (lcpImage) {
    html = html.replace(/<img\b[^>]*>/g, (tag) => {
      if (!tag.includes(lcpImage) || tag.includes("fetchpriority=")) return tag
      return tag.replace("<img ", '<img fetchpriority="high" ')
    })
  }

  html = html.replace(/\s*<link\b[^>]*data-local-lcp-preload[^>]*>/g, "")
  const criticalImage = criticalImageAssets[page]
  const imagePreload = criticalImage ? createImagePreload(html, criticalImage) : null
  if (imagePreload) {
    html = html.replace(primaryFontPreload, `${primaryFontPreload}\n\t${imagePreload}`)
  }

  html = html.replace(/^[\t ]+$/gm, "")

  await writeFile(pageUrl, html)
}

const assetMapUrl = new URL("../asset-map.json", import.meta.url)
const assetMap = (await readFile(assetMapUrl, "utf8")).replaceAll(
  oldRuntimeName,
  newRuntimeName,
)
await writeFile(assetMapUrl, assetMap)

const mainRuntimeUrl = new URL(`../assets/js/${newRuntimeName}`, import.meta.url)
const badgeRuntimePattern =
  /\(function\(\)\{J&&v\(\(\)=>\{_\(document\.getElementById\(`__framer-badge-container`\)[\s\S]*?\}\)\}\)\(\)/
const mainRuntime = (await readFile(mainRuntimeUrl, "utf8")).replace(badgeRuntimePattern, "")
await writeFile(mainRuntimeUrl, mainRuntime)

console.log(`Optimized ${pages.length} static pages`)
