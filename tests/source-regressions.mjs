import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFile, readdir, stat } from "node:fs/promises"
import vm from "node:vm"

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

const mainRuntimeName = "script_main.dibiALzl-b1f25cdb.js"
const aboutRuntimeName =
  "XiYD0G9KsHNZLodXeieKkywoAP9Z6XSKvwPFrKNUxOg.CM0dRMLQ-cbf38372.js"
const primaryFontPreload =
  '<link rel="preload" href="/assets/fonts/sh6WdegxUPLwf6maNVTPdFTJOG8-9c7aaf26.woff2" as="font" type="font/woff2" crossorigin>'
const cvPath = "/assets/docs/Lam-Huu-Tai-Senior-UIUX-Designer.pdf"
const cvSha256 = "39b541edab4bca689d6d176a0e62bb3c7a7c8cdb8fe99363ef6b528e4bb47d48"
const aboutCardIllustrations = [
  "/assets/images/cr1PUzAdAA3rmP78GMF24glKQ-5f6dfe76.svg",
  "/assets/images/YMWf1SGnS5eRcYew7bwUhFxZQ-cae97097.svg",
  "/assets/images/f8Y75mfr5inFlIQcm9D5M0CaakU-0b168f35.svg",
  "/assets/images/eMa6I5Q7kfp6QrlICL6mHF4IXng-123a6e31.svg",
]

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

const videoPages = [
  "work/zoneb.html",
  "work/whammytech.html",
  "work/bulgogi.html",
  "work/zone-b.html",
]

const framerRuntime = await readFile(
  new URL("../assets/js/framer.DBYgu-m8-07c20c81.js", import.meta.url),
  "utf8",
)
assert.doesNotMatch(
  framerRuntime,
  /new URL\(t\.src\)(?!,)/,
  "localized CMS images must resolve root-relative URLs against the current origin",
)
assert.match(
  framerRuntime,
  /new URL\(t\.src,location\.origin\)/,
  "localized CMS images must preserve Framer image processing with same-origin assets",
)

const imageTag = (html, asset) =>
  html.match(new RegExp(`<img\\b[^>]*(?:src|srcset)="[^"]*${asset}[^"]*"[^>]*>`))?.[0] ?? ""

async function filesBelow(directory) {
  const directoryUrl = directory instanceof URL ? directory : new URL(directory)
  const entries = await readdir(directoryUrl, { withFileTypes: true })
  return (
    await Promise.all(
      entries.map(async (entry) => {
        const path = new URL(`${entry.name}${entry.isDirectory() ? "/" : ""}`, directoryUrl)
        return entry.isDirectory() ? filesBelow(path) : [path]
      }),
    )
  ).flat()
}

for (const page of pages) {
  const html = await readFile(new URL(`../${page}`, import.meta.url), "utf8")
  const uncageRuntime = html.match(/<script data-uncage-runtime="">([\s\S]*?)<\/script>/)?.[1] ?? ""

  assert.ok(uncageRuntime, `${page}: missing local dependency bootstrap`)
  assert.match(
    html,
    /history\.scrollRestoration\s*=\s*["']manual["']/,
    `${page}: browser scroll restoration must be disabled`,
  )
  assert.match(
    html,
    /scrollTo\(0,\s*0\)/,
    `${page}: initial navigation must be forced to the top`,
  )
  assert.ok(html.includes(mainRuntimeName), `${page}: must reference the content-hashed main runtime`)
  assert.doesNotMatch(
    html,
    /https:\/\/framerusercontent\.com/,
    `${page}: deployable markup must not load resources from Framer CDN`,
  )
  assert.doesNotMatch(
    html,
    /<link href="https:\/\/fonts\.gstatic\.com" rel="preconnect"/,
    `${page}: must not preconnect to unused Google Fonts`,
  )
  assert.doesNotMatch(
    html,
    /<script[^>]+src="\/assets\/js\/local-cms-router\.js"/,
    `${page}: local CMS bootstrap must not block rendering on a network request`,
  )
  assert.match(
    html,
    /<script id="local-cms-router">[\s\S]+<\/script>/,
    `${page}: local CMS bootstrap must execute inline before hydration`,
  )
  assert.doesNotMatch(
    html,
    /assets\/js\/(?:js-5c7dc0cf|script-81ba3be1)\.js/,
    `${page}: unused Google and Framer analytics must not load`,
  )
  assert.doesNotMatch(
    html,
    /id="__framer-badge-container"/,
    `${page}: hidden Framer badge markup must not ship`,
  )
  assert.equal(
    html.split(primaryFontPreload).length - 1,
    1,
    `${page}: primary above-the-fold font must be preloaded exactly once`,
  )
  assert.match(
    html,
    /@font-face \{ font-family: "Fuzzy Bubbles";[^}]*font-display: swap[^}]*\}/,
    `${page}: decorative text must not stay invisible while its font loads`,
  )
  assert.doesNotMatch(
    html,
    /href="\.\.?\/[^"?#]*\.html(?:["#?])/,
    `${page}: internal links must use clean URLs`,
  )
  assert.match(
    html,
    /<style id="desktop-experience-guard">[\s\S]*@media \(max-width:1364px\)/,
    `${page}: screens below 1365px must use the desktop experience guard`,
  )
  assert.match(
    html,
    /<main id="desktop-experience-notice"[^>]*><p>For the best experience…<\/p><\/main>/,
    `${page}: missing the small-screen viewing notice`,
  )
  assert.equal(
    html.split('id="media-skeleton-style"').length - 1,
    1,
    `${page}: media skeleton styles must be installed exactly once`,
  )
  assert.equal(
    html.split('id="media-skeleton-runtime"').length - 1,
    1,
    `${page}: media skeleton runtime must be installed exactly once`,
  )
  assert.equal(
    html.split('id="about-card-illustration-runtime"').length - 1,
    1,
    `${page}: About illustration preloader must be available for direct and SPA navigation`,
  )
  assert.equal(
    html.split('id="about-cv-runtime"').length - 1,
    1,
    `${page}: About CV links must survive direct and SPA navigation`,
  )

  const imageRules = responsiveImages[page]
  if (imageRules) {
    for (const asset of imageRules.full) {
      assert.match(
        imageTag(html, asset),
        /sizes="\(min-width: 1365px\) calc\(100vw - 596px\), \(max-width: 1364\.98px\) 100vw"/,
        `${page}: ${asset} must declare its full-column rendered width`,
      )
    }
    for (const asset of imageRules.half) {
      assert.match(
        imageTag(html, asset),
        /sizes="\(min-width: 1365px\) calc\(\(100vw - 620px\) \/ 2\), \(max-width: 1364\.98px\) 100vw"/,
        `${page}: ${asset} must declare its half-column rendered width`,
      )
    }
    assert.match(
      imageTag(html, imageRules.priority),
      /fetchpriority="high"/,
      `${page}: above-the-fold project image must receive high fetch priority`,
    )
  }

  if (pageLcpImages[page]) {
    assert.match(
      imageTag(html, pageLcpImages[page]),
      /fetchpriority="high"/,
      `${page}: LCP image must receive high fetch priority`,
    )
  }

  if (criticalImageAssets[page]) {
    const preloadTag =
      html.match(/<link\b[^>]*data-local-lcp-preload[^>]*>/)?.[0] ?? ""
    assert.match(preloadTag, /rel="preload"/, `${page}: LCP image preload must be enabled`)
    assert.match(preloadTag, /as="image"/, `${page}: LCP preload must target an image`)
    assert.ok(
      preloadTag.includes(criticalImageAssets[page]),
      `${page}: LCP preload must target the above-the-fold image`,
    )
  }
}

const cvBytes = await readFile(new URL(`..${cvPath}`, import.meta.url))
assert.match(cvBytes.subarray(0, 8).toString("ascii"), /^%PDF-/, "CV asset must be a PDF")
assert.equal(
  createHash("sha256").update(cvBytes).digest("hex"),
  cvSha256,
  "the published CV must be the exact user-supplied file",
)

const aboutHtml = await readFile(new URL("../about.html", import.meta.url), "utf8")
const aboutMarkup = aboutHtml.replace(
  /<script id="about-cv-runtime">[\s\S]*?<\/script>/,
  "",
)
assert.doesNotMatch(aboutMarkup, /Apr 2025 - Present/, "About must not show the stale DOL date")
assert.match(aboutHtml, /Apr 2025 - Apr 2026/, "About must show the updated DOL date")
const aboutCvRuntimeSource =
  aboutHtml.match(/<script id="about-cv-runtime">([\s\S]*?)<\/script>/)?.[1] ?? ""
assert.ok(aboutCvRuntimeSource, "missing the About CV runtime")
assert.ok(aboutCvRuntimeSource.includes(cvPath), "About CV links must target the local PDF")
assert.match(
  aboutCvRuntimeSource,
  /data-about-cv-resume/,
  "the top Resume control must be upgraded into a download link",
)
assert.match(
  aboutCvRuntimeSource,
  /link\.target="_blank"/,
  "Resume must open the PDF in a new browser tab",
)
assert.doesNotMatch(
  aboutCvRuntimeSource,
  /link\.download=/,
  "Resume must navigate to the PDF instead of forcing a download",
)
assert.match(
  aboutCvRuntimeSource,
  /data-framer-cursor.*9ms2ix/,
  "Resume must reuse the same cursor animation variant as TLP",
)
assert.match(
  aboutCvRuntimeSource,
  /Download cv/,
  "Resume cursor must identify the PDF action",
)
assert.match(
  aboutCvRuntimeSource,
  /link\.style\.cssText=.*height:40px/,
  "Resume must expose the same 40px interaction height as TLP",
)
assert.doesNotMatch(
  aboutCvRuntimeSource,
  /host\.style/,
  "Resume must not move its visible label while expanding the interaction area",
)
assert.doesNotMatch(
  aboutCvRuntimeSource,
  /data-about-cv-journey/,
  "Journey must not install a separate CV download button",
)
assert.doesNotMatch(
  aboutCvRuntimeSource,
  /Download CV/,
  "Journey must not expose the removed Download CV label",
)

const preloaderHtml = await readFile(new URL("../index.html", import.meta.url), "utf8")
const aboutIllustrationSource =
  preloaderHtml.match(
    /<script id="about-card-illustration-runtime">([\s\S]*?)<\/script>/,
  )?.[1] ?? ""
assert.ok(aboutIllustrationSource, "missing the About card illustration preloader")

function runAboutIllustrationPreloader(pathname) {
  const appendedLinks = []
  const listeners = new Map()
  const location = { pathname }
  const document = {
    head: { append: (link) => appendedLinks.push(link) },
    createElement: (tagName) => ({ tagName }),
    addEventListener: (name, callback) => listeners.set(name, callback),
  }

  vm.runInNewContext(aboutIllustrationSource, {
    document,
    location,
    queueMicrotask,
  })

  return { appendedLinks, listeners, location }
}

const directAboutPreload = runAboutIllustrationPreloader("/about")
assert.deepEqual(
  directAboutPreload.appendedLinks.map(({ href }) => href),
  aboutCardIllustrations,
  "direct About loads must request every card illustration before the cards enter the viewport",
)
for (const link of directAboutPreload.appendedLinks) {
  assert.equal(link.rel, "preload", "About illustrations must use resource preloading")
  assert.equal(link.as, "image", "About illustration preloads must be typed as images")
}

const spaAboutPreload = runAboutIllustrationPreloader("/work")
assert.equal(
  spaAboutPreload.appendedLinks.length,
  0,
  "non-About routes must not download About illustrations",
)
spaAboutPreload.location.pathname = "/about"
spaAboutPreload.listeners.get("framer:pageview")?.()
await Promise.resolve()
assert.deepEqual(
  spaAboutPreload.appendedLinks.map(({ href }) => href),
  aboutCardIllustrations,
  "SPA navigation to About must request every card illustration",
)
spaAboutPreload.listeners.get("framer:pageview")?.()
await Promise.resolve()
assert.equal(
  spaAboutPreload.appendedLinks.length,
  aboutCardIllustrations.length,
  "repeated About pageview events must not duplicate illustration preloads",
)

const detailHtml = await readFile(new URL("../work/zoneb.html", import.meta.url), "utf8")
const mediaSkeletonSource =
  detailHtml.match(/<script id="media-skeleton-runtime">([\s\S]*?)<\/script>/)?.[1] ?? ""
assert.ok(mediaSkeletonSource, "work detail pages must install the media skeleton runtime")

let observerCallback
const documentListeners = new Map()

class FakeElement {
  constructor(tagName, source = "") {
    this.tagName = tagName
    this.source = source
    this.attributes = new Map()
    this.listeners = new Map()
    this.children = []
  }

  matches() {
    return this.tagName === "video" ||
      (this.tagName === "img" && !this.source.endsWith(".svg") && !this.source.startsWith("data:"))
  }

  querySelectorAll() {
    return this.children.filter((child) => child.matches())
  }

  setAttribute(name, value) {
    this.attributes.set(name, value)
  }

  removeAttribute(name) {
    this.attributes.delete(name)
  }

  hasAttribute(name) {
    return this.attributes.has(name)
  }

  addEventListener(name, callback) {
    const callbacks = this.listeners.get(name) ?? new Set()
    callbacks.add(callback)
    this.listeners.set(name, callbacks)
  }

  removeEventListener(name, callback) {
    this.listeners.get(name)?.delete(callback)
  }

  dispatch(name) {
    for (const callback of [...(this.listeners.get(name) ?? [])]) callback()
  }
}

class FakeImage extends FakeElement {
  constructor(source, loaded = false) {
    super("img", source)
    this.complete = loaded
    this.naturalWidth = loaded ? 100 : 0
  }
}

class FakeVideo extends FakeElement {
  constructor(loaded = false) {
    super("video")
    this.readyState = loaded ? 2 : 0
  }
}

class FakeMutationObserver {
  constructor(callback) {
    observerCallback = callback
  }

  observe() {}
}

const pendingImage = new FakeImage("project-image.avif")
const cachedImage = new FakeImage("cached-image.webp", true)
const pendingVideo = new FakeVideo()
const documentElement = new FakeElement("html")
const fakeDocument = {
  documentElement,
  querySelectorAll: () => [pendingImage, cachedImage, pendingVideo],
  addEventListener: (name, callback) => documentListeners.set(name, callback),
}

vm.runInNewContext(mediaSkeletonSource, {
  document: fakeDocument,
  Element: FakeElement,
  HTMLImageElement: FakeImage,
  HTMLVideoElement: FakeVideo,
  location: { pathname: "/work/zoneb" },
  MutationObserver: FakeMutationObserver,
  queueMicrotask,
})

assert.ok(
  pendingImage.hasAttribute("data-media-skeleton-pending"),
  "an image waiting for bytes must display its skeleton",
)
assert.ok(
  pendingVideo.hasAttribute("data-media-skeleton-pending"),
  "a video waiting for its first frame must display its skeleton",
)
assert.equal(
  cachedImage.hasAttribute("data-media-skeleton-pending"),
  false,
  "a cached image must not flash a skeleton",
)

pendingImage.dispatch("load")
pendingVideo.dispatch("loadeddata")
assert.equal(
  pendingImage.hasAttribute("data-media-skeleton-pending"),
  false,
  "the image skeleton must disappear after load",
)
assert.equal(
  pendingVideo.hasAttribute("data-media-skeleton-pending"),
  false,
  "the video skeleton must disappear after its first frame",
)

const spaImage = new FakeImage("next-project.avif")
observerCallback([{ addedNodes: [spaImage] }])
assert.ok(
  spaImage.hasAttribute("data-media-skeleton-pending"),
  "media inserted by client-side navigation must display its skeleton",
)

for (const page of videoPages) {
  const html = await readFile(new URL(`../${page}`, import.meta.url), "utf8")
  const videoUrls = [...html.matchAll(/<video\b[^>]*\bsrc="([^"]+\.mp4)"/g)].map(
    ([, url]) => url,
  )

  assert.ok(videoUrls.length > 0, `${page}: expected direct-load video sources`)
  for (const videoUrl of videoUrls) {
    assert.match(
      videoUrl,
      /^(?:\.\.\/|\.\/|\/)assets\/videos\/[^/]+\.mp4$/,
      `${page}: direct-load video must use a local asset`,
    )
  }
}

const mainRuntime = await readFile(
  new URL(`../assets/js/${mainRuntimeName}`, import.meta.url),
  "utf8",
)

const aboutRuntime = await readFile(
  new URL(`../assets/js/${aboutRuntimeName}`, import.meta.url),
  "utf8",
)
const avatarScrollTarget = aboutRuntime.match(
  /__framer__transformTargets:\[\{target:\{opacity:1,rotate:0,rotateX:0,rotateY:0,scale:1,skewX:0,skewY:0,x:0,y:0\}\},\{target:\{opacity:1,rotate:0,rotateX:0,rotateY:0,scale:1,skewX:0,skewY:0,x:0,y:([\de.]+)\}\}\][\s\S]{0,500}nodeId:`UbVc6ouJP`/,
)?.[1]
assert.equal(
  Number(avatarScrollTarget),
  1200,
  "About avatar must use the reduced 1200px vertical scroll distance",
)

assert.match(mainRuntime, /sourceSnapshotSanitizer/, "missing source snapshot sanitizer")
assert.match(
  mainRuntime,
  /data-code-component-plugin-id=\\?"84d4c1/,
  "About text animation markup must be reset before hydration",
)
assert.match(
  mainRuntime,
  /framer-1p29m21-container/,
  "Home transition snapshot must be reset before hydration",
)
assert.doesNotMatch(
  mainRuntime,
  /PX9hIOIVM|__framer-badge-container/,
  "Framer badge code must not be imported at runtime",
)

const vercelConfig = JSON.parse(
  await readFile(new URL("../vercel.json", import.meta.url), "utf8"),
)
assert.equal(vercelConfig.cleanUrls, true, "Vercel must serve extensionless HTML routes")
assert.equal(vercelConfig.trailingSlash, false, "Vercel routes must use one canonical URL")
assert.equal(
  vercelConfig.outputDirectory,
  ".",
  "Vercel must publish the static site from the repository root",
)
assert.ok(
  vercelConfig.headers?.some(
    (rule) =>
      rule.source === "/assets/(.*)" &&
      rule.headers?.some(
        (header) =>
          header.key === "Cache-Control" &&
          header.value === "public, max-age=31536000, immutable",
      ),
  ),
  "Vercel must cache content-hashed assets immutably",
)

for (const legacyConfig of ["_headers", "_redirects"]) {
  const contents = await readFile(new URL(`../${legacyConfig}`, import.meta.url), "utf8").catch(
    (error) => {
      if (error.code === "ENOENT") return null
      throw error
    },
  )
  assert.equal(contents, null, `${legacyConfig}: Cloudflare-only config must not ship to Vercel`)
}

const packageConfig = JSON.parse(
  await readFile(new URL("../package.json", import.meta.url), "utf8"),
)
assert.equal(
  packageConfig.scripts?.build,
  "npm run optimize && npm test",
  "Vercel must have one reproducible release build command",
)

const readme = await readFile(new URL("../README.md", import.meta.url), "utf8")
assert.match(readme, /Deploy with Vercel and GitHub/, "README must document the chosen host")
assert.doesNotMatch(readme, /Cloudflare/i, "README must not retain the rejected Cloudflare flow")

const deployableAssets = await filesBelow(new URL("../assets/", import.meta.url))
assert.ok(
  deployableAssets.length <= 15_000,
  `Vercel supports at most 15,000 uploaded source files; found ${deployableAssets.length}`,
)

const assetMap = JSON.parse(await readFile(new URL("../asset-map.json", import.meta.url), "utf8"))
for (const [sourceUrl, localPath] of Object.entries(assetMap)) {
  assert.match(localPath, /^\/assets\//, `${sourceUrl}: asset map target must be local`)
  await stat(new URL(`..${localPath.split(/[?#]/, 1)[0]}`, import.meta.url)).catch(() => {
    assert.fail(`${sourceUrl}: missing localized asset ${localPath}`)
  })
}

for (const file of deployableAssets) {
  const fileSize = (await stat(file)).size
  assert.ok(
    fileSize < 100 * 1024 * 1024,
    `${file.pathname}: ${(fileSize / 1024 / 1024).toFixed(2)} MiB exceeds GitHub's single-file limit`,
  )
}

console.log(`Verified ${pages.length} static pages`)
