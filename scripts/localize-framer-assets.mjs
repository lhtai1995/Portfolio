import { createHash } from "node:crypto"
import { access, mkdir, readFile, readdir, writeFile } from "node:fs/promises"
import { basename, dirname, extname, join } from "node:path"
import { fileURLToPath } from "node:url"

const projectRoot = fileURLToPath(new URL("../", import.meta.url))
const assetMapPath = join(projectRoot, "asset-map.json")
const pagePaths = [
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
const supportedExtensions = new Set([
  ".avif",
  ".gif",
  ".jpeg",
  ".jpg",
  ".json",
  ".mp4",
  ".png",
  ".svg",
  ".webp",
  ".woff2",
])
const localHosts = new Set(["framerusercontent.com", "fonts.gstatic.com"])
const remoteUrlPattern = /https:\/\/(?:framerusercontent\.com|fonts\.gstatic\.com)\/[^\s"'`<>\\),]+/g
const cloudflareFileLimit = 25 * 1024 * 1024

const assetMap = JSON.parse(await readFile(assetMapPath, "utf8"))

async function exists(path) {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

function normalizeUrl(rawUrl) {
  return rawUrl.replaceAll("&amp;", "&")
}

function isDownloadableUrl(value) {
  try {
    const url = new URL(value)
    return localHosts.has(url.hostname) && supportedExtensions.has(extname(url.pathname).toLowerCase())
  } catch {
    return false
  }
}

function extractDownloadableUrls(content) {
  const urls = new Set()
  for (const match of content.matchAll(remoteUrlPattern)) {
    const url = normalizeUrl(match[0])
    if (isDownloadableUrl(url)) urls.add(url)
  }
  return urls
}

function extensionFor(contentType, sourceUrl) {
  const mime = contentType.split(";", 1)[0].trim().toLowerCase()
  const extensions = {
    "application/json": ".json",
    "font/woff2": ".woff2",
    "image/avif": ".avif",
    "image/gif": ".gif",
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/svg+xml": ".svg",
    "image/webp": ".webp",
    "video/mp4": ".mp4",
  }
  return extensions[mime] ?? extname(new URL(sourceUrl).pathname).toLowerCase()
}

function directoryFor(extension) {
  if (extension === ".mp4") return "videos"
  if (extension === ".woff2") return "fonts"
  if (extension === ".json") return "data"
  return "images"
}

function safeStem(sourceUrl) {
  const fileName = basename(new URL(sourceUrl).pathname)
  return fileName.slice(0, fileName.length - extname(fileName).length).replaceAll(/[^A-Za-z0-9_-]/g, "-")
}

async function fetchBuffer(sourceUrl) {
  const isImage = new URL(sourceUrl).pathname.startsWith("/images/")
  let lastError
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(sourceUrl, {
        headers: isImage
          ? { Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8" }
          : undefined,
      })
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`)
      return {
        buffer: Buffer.from(await response.arrayBuffer()),
        contentType: response.headers.get("content-type") ?? "",
      }
    } catch (error) {
      lastError = error
      if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, attempt * 250))
    }
  }
  throw new Error(`Unable to download ${sourceUrl}: ${lastError?.message ?? lastError}`)
}

async function localizeResource(sourceUrl) {
  const mappedPath = assetMap[sourceUrl]
  if (mappedPath && (await exists(join(projectRoot, mappedPath.replace(/^\//, ""))))) {
    return mappedPath
  }

  const { buffer, contentType } = await fetchBuffer(sourceUrl)
  if (buffer.byteLength > cloudflareFileLimit) {
    throw new Error(
      `${sourceUrl} is ${(buffer.byteLength / 1024 / 1024).toFixed(2)} MiB and exceeds Cloudflare Pages' 25 MiB per-file limit`,
    )
  }

  const extension = extensionFor(contentType, sourceUrl)
  const digest = createHash("sha256").update(buffer).digest("hex").slice(0, 8)
  const relativePath = `assets/${directoryFor(extension)}/${safeStem(sourceUrl)}-${digest}${extension}`
  const filePath = join(projectRoot, relativePath)
  await mkdir(dirname(filePath), { recursive: true })
  if (!(await exists(filePath))) await writeFile(filePath, buffer)

  const publicPath = `/${relativePath}`
  assetMap[sourceUrl] = publicPath
  return publicPath
}

async function mapWithConcurrency(items, concurrency, callback) {
  const pending = [...items]
  const workers = Array.from({ length: Math.min(concurrency, pending.length) }, async () => {
    while (pending.length > 0) {
      const item = pending.shift()
      if (item !== undefined) await callback(item)
    }
  })
  await Promise.all(workers)
}

const jsFiles = (await readdir(join(projectRoot, "assets/js")))
  .filter((file) => /\.(?:js|mjs)$/.test(file) && file !== "local-cms-router.js")
  .map((file) => `assets/js/${file}`)
const textPaths = [...pagePaths, ...jsFiles]
const textByPath = new Map()
const resourceUrls = new Set()

for (const relativePath of textPaths) {
  const content = await readFile(join(projectRoot, relativePath), "utf8")
  textByPath.set(relativePath, content)
  for (const url of extractDownloadableUrls(content)) resourceUrls.add(url)
}

const cmsSourceUrls = new Set(
  Object.keys(assetMap)
    .filter((url) => url.startsWith("https://framerusercontent.com/cms/"))
    .map((url) => {
      const parsed = new URL(url)
      parsed.search = ""
      return parsed.href
    }),
)
const cmsFiles = new Map()

for (const sourceUrl of cmsSourceUrls) {
  const relativePath = `assets${new URL(sourceUrl).pathname}`
  const filePath = join(projectRoot, relativePath)
  let buffer
  if (await exists(filePath)) {
    buffer = await readFile(filePath)
  } else {
    ;({ buffer } = await fetchBuffer(sourceUrl))
  }
  cmsFiles.set(sourceUrl, { buffer, filePath })
  for (const url of extractDownloadableUrls(buffer.toString("utf8"))) resourceUrls.add(url)
}

await mapWithConcurrency(resourceUrls, 6, async (sourceUrl) => {
  await localizeResource(sourceUrl)
})

for (const [relativePath, originalContent] of textByPath) {
  const localizedContent = originalContent
    .replace(remoteUrlPattern, (rawUrl) => {
      const sourceUrl = normalizeUrl(rawUrl)
      return assetMap[sourceUrl] ?? rawUrl
    })
    .replaceAll("new URL(t.src)", "new URL(t.src,location.origin)")
  if (localizedContent !== originalContent) {
    await writeFile(join(projectRoot, relativePath), localizedContent)
  }
}

function equalLengthLocalUrl(sourceUrl, localPath) {
  const difference = Buffer.byteLength(sourceUrl) - Buffer.byteLength(localPath)
  if (difference < 0) {
    throw new Error(`Local URL is longer than CMS source URL: ${sourceUrl} -> ${localPath}`)
  }
  if (difference === 0) return localPath
  return `${localPath}?${"0".repeat(difference - 1)}`
}

for (const { buffer: originalBuffer, filePath } of cmsFiles.values()) {
  const localizedBuffer = Buffer.from(originalBuffer)
  for (const [sourceUrl, localPath] of Object.entries(assetMap).sort(
    ([left], [right]) => Buffer.byteLength(right) - Buffer.byteLength(left),
  )) {
    const source = Buffer.from(sourceUrl)
    if (!localizedBuffer.includes(source)) continue
    const replacement = Buffer.from(equalLengthLocalUrl(sourceUrl, localPath))
    let offset = 0
    while ((offset = localizedBuffer.indexOf(source, offset)) !== -1) {
      replacement.copy(localizedBuffer, offset)
      offset += replacement.length
    }
  }
  await mkdir(dirname(filePath), { recursive: true })
  await writeFile(filePath, localizedBuffer)
}

await writeFile(assetMapPath, `${JSON.stringify(assetMap, null, 2)}\n`)

const downloadedVideos = Object.values(assetMap).filter((path) => path.startsWith("/assets/videos/"))
console.log(
  `Localized ${resourceUrls.size} external resources (${new Set(downloadedVideos).size} videos) and ${cmsFiles.size} CMS files`,
)
