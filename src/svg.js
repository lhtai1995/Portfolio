// Large icons live in /assets/svg/*.svg and are drawn with <use>, so they are
// cached files instead of code. `<svg data-ext="URL" viewBox="...">` marks them.
const cache = new Map();
export const ext = (svg) => {
  if (typeof svg !== "string" || !svg.startsWith("<svg data-ext")) return null;
  let hit = cache.get(svg);
  if (!hit) cache.set(svg, (hit = svg.match(/data-ext="([^"]+)"(?: viewBox="([^"]+)")?/)));
  return hit;
};
export const href = (url) => url;
