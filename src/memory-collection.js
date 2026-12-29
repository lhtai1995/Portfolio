// A tiny in-memory data source with the interface the page runtime expects.
// Content comes from /content (edited in /admin), so nothing is fetched at runtime.
export class MemoryCollection {
  constructor({ items, id, schema, resolveRichText, resolveVectorSetItem }) {
    this.id = id;
    this.schema = schema;
    this.indexes = [];
    this.resolveRichText = resolveRichText;
    this.resolveVectorSetItem = resolveVectorSetItem;
    this.items = items.map((data, i) => ({ pointer: String(i), data }));
  }
  async scanItems() {
    return this.items;
  }
  async resolveItems(pointers) {
    return pointers.map((p) => this.items[Number(p)]);
  }
  compareItems(a, b) {
    return Number(a.pointer) - Number(b.pointer);
  }
  compareValues(a, b) {
    const x = a?.value;
    const y = b?.value;
    return x === y ? 0 : x > y ? 1 : -1;
  }
}

export const str = (value = "") => ({ type: "string", value });
export const link = (value) => (value ? { type: "link", value } : undefined);
export const bool = (value) => ({ type: "boolean", value: !!value });
export const color = (value) => ({ type: "color", value });
export const image = (value) => (value ? { type: "responsiveimage", value } : undefined);
/** Plain text (blank line = new paragraph) to the runtime's rich text format. */
export const richText = (text = "") => ({
  type: "richtext",
  value: JSON.stringify([
    1,
    ...text.trim().split(/\n{2,}/).map((p) => [4, "p", { dir: "auto" }, [5, p.replace(/\s*\n\s*/g, " ")]]),
  ]),
});
