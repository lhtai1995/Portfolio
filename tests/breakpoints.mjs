import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"
import vm from "node:vm"

const root = new URL("../", import.meta.url)
const desktopMinimum = 1365
const widths = [390, 768, 1364, 1365, 1366, 1439, 1440, 1920]
const routeSpecs = {
  augiA20Il: { component: "8nU_", metadata: "0lAoPl6" },
  iRoLtvwoz: { component: "XiYD", metadata: "1oPRI0" },
  IhqeEvgQx: { component: "zaMj", metadata: "KeL9" },
  fAeqOzOjP: { component: "QMx", metadata: "DTFs" },
  V7trANvn7: { component: "7joj", metadata: "0G4x" },
}
const pages = [
  "index.html", "about.html", "work.html", "play-ground/play-ground.html",
  "work/zoneb.html", "work/whammytech.html", "work/bulgogi.html",
  "work/zone-b.html", "work/skeleton.html",
]
const cache = new Map()
function read(path) {
  if (!cache.has(path)) cache.set(path, readFile(new URL(path, root), "utf8"))
  return cache.get(path)
}

function matches(query, width) {
  const range = query.trim().match(/^\((min|max)-width:\s*([\d.]+)px\)$/)
  assert.ok(range, `Unsupported viewport query: ${query}`)
  return range[1] === "min" ? width >= Number(range[2]) : width <= Number(range[2])
}

function assertSelection(breakpoints, desktopHash, responsiveHash, label) {
  for (const width of widths) {
    const selected = breakpoints.filter(({ mediaQuery }) => matches(mediaQuery, width))
    assert.equal(selected.length, 1, `${label} at ${width}px must select exactly one variant`)
    assert.equal(
      selected[0].hash,
      width >= desktopMinimum ? desktopHash : responsiveHash,
      `${label} at ${width}px selects the wrong layout`,
    )
  }
}

function mediaRules(source) {
  const rules = []
  const pattern = /@media\s*(\([^{}]+\))\s*\{/g
  for (let match; (match = pattern.exec(source)); ) {
    let depth = 1
    let end = pattern.lastIndex
    for (; depth > 0 && end < source.length; end++) {
      if (source[end] === "{") depth++
      if (source[end] === "}") depth--
    }
    assert.equal(depth, 0, "Unclosed media rule")
    rules.push({ query: match[1], body: source.slice(pattern.lastIndex, end - 1) })
    pattern.lastIndex = end
  }
  return rules
}

function assertResponsiveCss(source, desktopHash, responsiveHash, label) {
  // These rules either hide desktop sections or apply the page's compact
  // layout. Evaluate their actual ranges instead of checking threshold text.
  const rules = mediaRules(source).filter(({ body }) =>
    body.includes(`.hidden-${responsiveHash}`) ||
    new RegExp(`\\.framer-[\\w-]+\\.framer-${desktopHash}\\s*\\{`).test(body),
  )
  assert.ok(rules.length > 0, `${label}: missing responsive layout CSS`)
  for (const width of widths) {
    for (const { query } of rules) {
      assert.equal(matches(query, width), width < desktopMinimum, `${label}: compact CSS at ${width}px`)
    }
  }
}

function evaluate(expression, filename) {
  return vm.runInNewContext(`(${expression})`, {}, { filename, timeout: 1000 })
}

async function pageData(path) {
  const html = await read(path)
  const encoded = html.match(/data-framer-hydrate-v2="([^"]+)"/)?.[1]
  assert.ok(encoded, `${path}: missing hydration metadata`)
  const hydration = JSON.parse(encoded.replaceAll("&quot;", '"'))
  const spec = routeSpecs[hydration.routeId]
  assert.ok(spec, `${path}: unknown route ${hydration.routeId}`)
  const desktopHash = hydration.breakpoints.find(({ mediaQuery }) => mediaQuery.includes("min-width"))?.hash
  const responsiveHash = hydration.breakpoints.find(({ mediaQuery }) => mediaQuery.includes("max-width"))?.hash
  assert.ok(desktopHash && responsiveHash, `${path}: missing layout hashes`)

  const mainName = html.match(/script_main\.[^"'`\s<>/]+\.js/)?.[0]
  assert.ok(mainName, `${path}: missing main loader`)
  const main = await read(`assets/js/${mainName}`)
  const imports = [...main.matchAll(/import\(`\.\/([^`]+)`\)/g)].map((match) => match[1])
  const componentName = imports.find((name) => name.startsWith(spec.component))
  assert.ok(componentName, `${path}: missing route module`)
  const component = await read(`assets/js/${componentName}`)
  const componentImports = [...component.matchAll(/from"\.\/([^"]+)"/g)].map((match) => match[1])
  const metadataName = componentImports.find((name) => name.startsWith(spec.metadata))
  assert.ok(metadataName, `${path}: missing route metadata import`)
  const metadata = await read(`assets/js/${metadataName}`)
  return { html, hydration, desktopHash, responsiveHash, component, componentName, metadata, metadataName }
}

for (const page of pages) {
  test(`${page}: direct-load hydration selects the supported layout`, async () => {
    const { hydration, desktopHash, responsiveHash } = await pageData(page)
    assertSelection(hydration.breakpoints, desktopHash, responsiveHash, `${page} hydration`)
  })

  test(`${page}: SPA route metadata selects the same supported layout`, async () => {
    const { metadata, metadataName, desktopHash, responsiveHash } = await pageData(page)
    const expression = metadata.match(/breakpoints:(\[[^\]]+\])/)?.[1]
    assert.ok(expression, `${metadataName}: missing breakpoint array`)
    assertSelection(evaluate(expression, metadataName), desktopHash, responsiveHash, `${page} route metadata`)
  })

  test(`${page}: component media queries select the same supported layout`, async () => {
    const { component, componentName, desktopHash, responsiveHash } = await pageData(page)
    const queryExpression = component.match(/\{[\w$]+:`\((?:min|max)-width:\s*[\d.]+px\)`,[\w$]+:`\((?:min|max)-width:\s*[\d.]+px\)`\}/)?.[0]
    assert.ok(queryExpression, `${componentName}: missing page variant query map`)
    const queryMap = evaluate(queryExpression, componentName)
    const variants = [...component.matchAll(/\{[\w$]+:`framer-v-[\w-]+`,[\w$]+:`framer-v-[\w-]+`\}/g)]
      .map((match) => evaluate(match[0], componentName))
      .find((map) => Object.keys(queryMap).every((variant) => variant in map))
    assert.ok(variants, `${componentName}: missing matching variant class map`)
    const breakpoints = Object.entries(queryMap).map(([variant, mediaQuery]) => ({
      hash: variants[variant].replace("framer-v-", ""), mediaQuery,
    }))
    assertSelection(breakpoints, desktopHash, responsiveHash, `${page} component`)
  })

  test(`${page}: SSR and client CSS keep compact rules below desktop minimum`, async () => {
    const { html, component, desktopHash, responsiveHash } = await pageData(page)
    assertResponsiveCss(html, desktopHash, responsiveHash, `${page} SSR CSS`)
    assertResponsiveCss(component, desktopHash, responsiveHash, `${page} client CSS`)
  })
}
