import { createHash } from "node:crypto"
import { readdir, readFile, unlink } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("../", import.meta.url))
const assetsRoot = path.join(root, "assets")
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

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const nested = await Promise.all(
    entries.map((entry) => {
      const target = path.join(directory, entry.name)
      return entry.isDirectory() ? walk(target) : [target]
    }),
  )
  return nested.flat()
}

const assetFiles = await walk(assetsRoot)
const assetSet = new Set(assetFiles.map((file) => path.resolve(file)))
const reachable = new Set()

function addAsset(target) {
  const absolute = path.resolve(target.split(/[?#]/)[0])
  if (assetSet.has(absolute)) reachable.add(absolute)
}

function scanReferences(file, source) {
  for (const match of source.matchAll(/(?:\.\.\/|\.\/)assets\/[^"'<> )]+/g)) {
    addAsset(path.resolve(path.dirname(file), match[0].replaceAll("&amp;", "&")))
  }
  for (const match of source.matchAll(/["'](\.\.?\/[^"']+)["']/g)) {
    addAsset(path.resolve(path.dirname(file), match[1]))
  }
}

for (const page of pages) {
  const file = path.join(root, page)
  scanReferences(file, await readFile(file, "utf8"))
}

const assetMap = JSON.parse(await readFile(path.join(root, "asset-map.json"), "utf8"))
for (const target of Object.values(assetMap)) addAsset(path.join(root, target))

let foundNewReference = true
while (foundNewReference) {
  foundNewReference = false
  for (const file of [...reachable]) {
    if (!/\.(?:js|mjs|css|json|svg)$/.test(file)) continue
    const countBefore = reachable.size
    scanReferences(file, await readFile(file, "utf8"))
    if (reachable.size > countBefore) foundNewReference = true
  }
}

const duplicateGroups = new Map()
for (const file of assetFiles) {
  const content = await readFile(file)
  const hash = createHash("sha256").update(content).digest("hex")
  const group = duplicateGroups.get(hash) ?? []
  group.push({ file, size: content.length, reachable: reachable.has(path.resolve(file)) })
  duplicateGroups.set(hash, group)
}

const removable = []
for (const group of duplicateGroups.values()) {
  if (group.length < 2 || !group.some((entry) => entry.reachable)) continue
  removable.push(...group.filter((entry) => !entry.reachable))
}

for (const entry of removable) await unlink(entry.file)

const bytes = removable.reduce((total, entry) => total + entry.size, 0)
console.log(`Removed ${removable.length} unreferenced duplicate assets (${bytes} bytes)`)
