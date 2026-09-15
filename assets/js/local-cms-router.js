;(function installLocalCmsRouter() {
  if (globalThis.__LOCAL_CMS_ROUTER_INSTALLED__) return
  globalThis.__LOCAL_CMS_ROUTER_INSTALLED__ = true

  const nativeFetch = globalThis.fetch.bind(globalThis)
  const cmsCache = new Map()

  function requestedRanges(value, byteLength) {
    if (!value) return [{ start: 0, end: byteLength - 1 }]
    return value.split(",").map((part) => {
      const [rawStart, rawEnd] = part.split("-")
      const start = Number(rawStart)
      const end = Number(rawEnd)
      if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start || end >= byteLength) {
        throw new RangeError(`Invalid local CMS range: ${part}`)
      }
      return { start, end }
    })
  }

  async function localCmsBuffer(remoteUrl, signal) {
    const localUrl = new URL(`/assets${remoteUrl.pathname}`, location.origin).href
    let pending = cmsCache.get(localUrl)
    if (!pending) {
      pending = nativeFetch(localUrl, { cache: "force-cache", signal }).then(async (response) => {
        if (!response.ok) throw new Error(`Unable to load local CMS data: ${response.status}`)
        return response.arrayBuffer()
      })
      cmsCache.set(localUrl, pending)
    }
    return pending
  }

  globalThis.fetch = async function localFirstFetch(input, init) {
    const requestUrl = new URL(typeof input === "string" || input instanceof URL ? input : input.url, location.href)
    if (requestUrl.hostname !== "framerusercontent.com" || !requestUrl.pathname.startsWith("/cms/")) {
      return nativeFetch(input, init)
    }

    const signal = init?.signal ?? (input instanceof Request ? input.signal : undefined)
    const source = new Uint8Array(await localCmsBuffer(requestUrl, signal))
    const ranges = requestedRanges(requestUrl.searchParams.get("range"), source.byteLength)
    const outputLength = ranges.reduce((total, range) => total + range.end - range.start + 1, 0)
    const output = new Uint8Array(outputLength)
    let outputOffset = 0
    for (const range of ranges) {
      const chunk = source.subarray(range.start, range.end + 1)
      output.set(chunk, outputOffset)
      outputOffset += chunk.byteLength
    }

    return new Response(output, {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=31536000, immutable",
        "Content-Type": "application/octet-stream",
      },
    })
  }
})()
