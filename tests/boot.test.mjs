// The small script in <head>: when it starts the page code, and the way out if that code never comes.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const code = readFileSync(new URL("../src/boot.js", import.meta.url), "utf8");

function page({ readyState = "loading", desktop = true } = {}) {
  const classes = new Set(), scripts = [], timers = [], on = {};
  let now = 0;
  const listen = (key) => (type, fn) => ((on[`${key}:${type}`] ??= []).push(fn));
  const document = {
    readyState,
    documentElement: { classList: { add: (...c) => c.forEach((x) => classes.add(x)), remove: (...c) => c.forEach((x) => classes.delete(x)) } },
    head: { append: (s) => scripts.push(s) },
    createElement: () => ({}),
    addEventListener: listen("doc"),
  };
  vm.runInNewContext(code, {
    document, history: {}, scrollTo() {}, addEventListener: listen("win"),
    matchMedia: () => ({ matches: desktop, addEventListener: listen("mq") }),
    setTimeout: (fn, ms) => timers.push({ at: now + ms, fn }),
  });
  return {
    classes, scripts,
    fire: (key) => (on[key] ?? []).forEach((fn) => fn({})),
    parsed() { document.readyState = "interactive"; this.fire("doc:DOMContentLoaded"); },
    wait(ms) {
      const end = now + ms;
      for (;;) {
        const next = timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at)[0];
        if (!next) break;
        timers.splice(timers.indexOf(next), 1);
        now = next.at;
        next.fn();
      }
      now = end;
    },
  };
}

test("page code waits until the whole page has been read", () => {
  const p = page();
  assert.equal(p.scripts.length, 0);
  p.parsed();
  assert.equal(p.scripts.length, 1);
  assert.equal(p.scripts[0].type, "module");
});

test("small screens do not download the page code", () => {
  const p = page({ desktop: false });
  p.parsed();
  assert.equal(p.scripts.length, 0);
});

test("the intro screen leaves after the page is ready", () => {
  const p = page();
  p.parsed();
  p.wait(500);
  p.fire("doc:framer:pageview");
  p.wait(1600);
  assert.deepEqual([...p.classes], ["initial-load-screen"]);
  p.wait(200);
  assert.ok(p.classes.has("initial-load-screen-exit"));
  p.wait(10000);
  assert.deepEqual([...p.classes], []);
});

test("the intro screen never stays over the page when the code does not come", () => {
  const p = page();
  p.wait(60000);
  assert.deepEqual([...p.classes], ["intro-skipped"]);
});

test("code that comes late still takes over", () => {
  const p = page();
  p.parsed();
  p.wait(9000);
  p.fire("doc:framer:pageview");
  p.wait(4000);
  assert.deepEqual([...p.classes], ["intro-skipped"]);
  p.wait(5000);
  assert.deepEqual([...p.classes], []);
});
