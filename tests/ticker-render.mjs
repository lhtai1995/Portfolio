import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"
import vm from "node:vm"

const root = new URL("../", import.meta.url)
const videoPath = "/assets/media/Zoom out video.mp4"
const pages = [
  {
    name: "Home",
    htmlPath: "index.html",
    modulePrefix: "8nU_ASvfw3hNL6AJVe_lDSnUOCDBr8_oXh1UT_DOdJU.",
    containerClass: "framer-t8ysze",
    nextSibling: "h(`div`,{className:`framer-2zz40p`",
    closingCharacters: 3,
  },
  {
    name: "About",
    htmlPath: "about.html",
    modulePrefix: "XiYD0G9KsHNZLodXeieKkywoAP9Z6XSKvwPFrKNUxOg.",
    containerClass: "framer-1oky7kv",
    nextSibling: "_(`div`,{className:`framer-1nv0dlt`",
    closingCharacters: 5,
  },
]

function containerMarkup(html, className) {
  const opening = [...html.matchAll(/<div\b[^>]*>/g)].find((match) => {
    const classes = match[0].match(/\bclass="([^"]*)"/)?.[1].split(/\s+/) ?? []
    return classes.includes(className)
  })
  assert.ok(opening, `Missing SSR container .${className}`)

  const divTags = /<div\b[^>]*>|<\/div\s*>/g
  divTags.lastIndex = opening.index
  let depth = 0
  for (let tag; (tag = divTags.exec(html)); ) {
    depth += tag[0].startsWith("</") ? -1 : 1
    if (depth === 0) return html.slice(opening.index, divTags.lastIndex)
  }
  assert.fail(`Unclosed SSR container .${className}`)
}

function attribute(tag, name) {
  return tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1]
}

function assertVideoProps(props, message) {
  assert.equal(decodeURIComponent(props.src), videoPath, `${message}: expected supplied video`)
  for (const property of ["autoPlay", "muted", "loop", "playsInline"]) {
    assert.equal(props[property], true, `${message}: ${property} must be enabled`)
  }
}

async function loadClientExpression(page, html) {
  const mainName = html.match(/script_main\.[^"'`\s<>/]+\.js/)?.[0]
  assert.ok(mainName, `${page.name}: missing main loader`)
  const main = await readFile(new URL(`assets/js/${mainName}`, root), "utf8")
  const imports = [...main.matchAll(/import\(`\.\/([^`]+)`\)/g)].map((match) => match[1])
  const moduleName = imports.find((name) => name.startsWith(page.modulePrefix))
  assert.ok(moduleName, `${page.name}: missing route module import`)
  const source = await readFile(new URL(`assets/js/${moduleName}`, root), "utf8")
  const prefix = `className:\`${page.containerClass}\`,children:`
  const containerAt = source.indexOf(prefix)
  assert.notEqual(containerAt, -1, `${page.name}: missing React ticker container`)
  const nextAt = source.indexOf(page.nextSibling, containerAt)
  assert.notEqual(nextAt, -1, `${page.name}: missing adjacent contact headings`)
  return {
    moduleName,
    expression: source.slice(containerAt + prefix.length, nextAt - page.closingCharacters),
  }
}

// Use the same React element factories as the bundled page modules. Evaluating
// their child expressions verifies render ownership, without a replacement
// observer or browser hydration completing first. This is not a playback test.
const react = await import(new URL("assets/js/react.73Opg4Pm-294952bc.js", root))
react.s()
const jsx = react.l
const jsxs = react.u

function renderChildren(expression, filename) {
  return vm.runInNewContext(`(${expression})`, {
    p: jsx,
    h: jsxs,
    m: jsx,
    _: jsxs,
    // Legacy component names allow old code to evaluate successfully, so the
    // regression fails because it renders ticker columns rather than a video.
    Xc: "legacy-ticker",
    Uy: "legacy-ticker",
    F: "legacy-layout",
    L: "legacy-layout",
    U: "legacy-image",
    H: "legacy-image",
    z: () => "lazy",
    B: () => "lazy",
    u: undefined,
  }, { filename, timeout: 1000 })
}

function assertClientVideo(tree, message) {
  const children = Array.isArray(tree) ? tree : [tree]
  assert.equal(children.length, 1, `${message}: container must directly render one child`)
  assert.equal(children[0]?.type, "video", `${message}: direct child must be a native video`)
  assertVideoProps(children[0].props, message)
}

for (const page of pages) {
  test(`${page.name}: initial HTML contains one complete ticker video`, async () => {
    const html = await readFile(new URL(page.htmlPath, root), "utf8")
    const markup = containerMarkup(html, page.containerClass)
    const videos = [...markup.matchAll(/<video\b[^>]*>/g)]
    assert.equal(videos.length, 1, `${page.name}: SSR ticker must contain exactly one video`)
    assert.doesNotMatch(markup, /<ul\b|class="[^\"]*\bticker-item\b/, `${page.name}: old columns remain`)
    assert.equal(decodeURIComponent(attribute(videos[0][0], "src")), videoPath)
    for (const name of ["autoplay", "muted", "loop", "playsinline"]) {
      assert.match(videos[0][0], new RegExp(`\\s${name}(?:\\s|=|>)`), `${page.name}: missing ${name}`)
    }
  })

  test(`${page.name}: the client route renders the video without a DOM replacement script`, async () => {
    const html = await readFile(new URL(page.htmlPath, root), "utf8")
    const { expression, moduleName } = await loadClientExpression(page, html)
    assertClientVideo(renderChildren(expression, moduleName), `${page.name} client render`)
  })

  test(`${page.name}: no competing ticker DOM replacement scripts remain`, async () => {
    const html = await readFile(new URL(page.htmlPath, root), "utf8")
    const scripts = [...html.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/g)].map((match) => match[0])
    const replacements = scripts.filter((script) =>
      /ticker-video-runtime|__TICKER_VIDEO_|finalTickerVideo|tickerVideoContainer/.test(script),
    )
    assert.equal(replacements.length, 0, `${page.name}: legacy ticker replacement scripts remain`)
    assert.doesNotMatch(html.slice(html.lastIndexOf("</html>") + 7), /<script\b/, `${page.name}: scripts after HTML end`)
  })
}
