import assert from "node:assert/strict";
import test from "node:test";
import { fourHighlights, pickRecent } from "../scripts/content.mjs";
import { projectItems } from "../src/collections.js";
import { highlight, lines, plain, tel } from "../src/text.js";

const p = (slug, recent) => ({ slug, title: slug, recent, cover: `${slug}.png`, highlights: [], description: "a\n\nb" });

test("Home always gets 3 recent works, marked ones first", () => {
  assert.deepEqual([...pickRecent([p("a"), p("b", true), p("c"), p("d", true)])], ["b", "d", "a"]);
  assert.deepEqual([...pickRecent([p("a", true), p("b", true), p("c", true), p("d", true)])], ["a", "b", "c"]);
});

test("missing highlights fall back to the cover", () => {
  assert.deepEqual(fourHighlights(p("a")), ["a.png", "a.png", "a.png", "a.png"]);
  assert.deepEqual(fourHighlights({ highlights: ["1", "2"] }), ["1", "2", "1", "2"]);
});

test("next project follows the order and wraps around", () => {
  const items = projectItems([p("a"), p("b")]);
  assert.equal(items[0].B7AcUdIEE.value, "b");
  assert.equal(items[1].B7AcUdIEE.value, "a");
  assert.deepEqual(JSON.parse(items[0].UJDZPugsx.value).length, 3);
});

test("hero highlights", () => {
  const hero = "Hey **Tai**, a **designer**.";
  assert.equal(plain(hero), "Hey Tai, a designer.");
  assert.deepEqual(highlight(hero, 1, (t) => `[${t}]`), ["Hey Tai, a ", "[designer]", "."]);
  assert.deepEqual(highlight(hero, 5, (t) => t), ["Hey Tai, a designer."]);
  assert.deepEqual(lines("a\nb", () => "|"), ["a", "|", "b"]);
  assert.equal(tel("(+84) 969 041 651"), "tel:+84969041651");
});
