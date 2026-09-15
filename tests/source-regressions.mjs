import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"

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
}

const mainRuntime = await readFile(
  new URL("../assets/js/script_main.dibiALzl-4275db52.js", import.meta.url),
  "utf8",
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

console.log(`Verified ${pages.length} static pages`)
