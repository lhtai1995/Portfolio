// Runs first, inline in <head>. Keep it tiny.
(() => {
  const root = document.documentElement;
  const desktop = matchMedia("(min-width:1365px)");

  // Below 1365px only the notice shows, so the page code is not downloaded at all.
  let started = false;
  const start = () => {
    if (started || !desktop.matches) return;
    started = true;
    const s = document.createElement("script");
    s.type = "module";
    s.src = "__ENTRY__";
    document.head.append(s);
  };
  // The code looks for #main straight away, so wait until the whole page has been read.
  // With the code already in the browser cache it would otherwise run too early and stop.
  const whenParsed = () => document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", start, { once: true }) : start();
  desktop.addEventListener("change", whenParsed);

  // Intro screen: slides away 1.7s after the page is ready, as designed.
  const top = () => scrollTo(0, 0);
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  root.classList.add("initial-load-screen");
  addEventListener("pageshow", top);
  let leaving = false;
  let skipped = false;
  const leave = (wait) => {
    if (leaving) return;
    leaving = true;
    setTimeout(() => {
      top();
      root.classList.add("initial-load-screen-exit");
      setTimeout(() => root.classList.remove("initial-load-screen", "initial-load-screen-exit"), 1150);
    }, wait);
  };
  document.addEventListener("framer:pageview", () => {
    if (skipped) setTimeout(() => root.classList.remove("intro-skipped"), 5000); // by then its own exit is over
    leave(1700);
  }, { once: true });
  // Code late or failed: show the page anyway and keep the intro screen hidden.
  setTimeout(() => {
    if (leaving) return;
    skipped = true;
    leave(0);
    setTimeout(() => root.classList.add("intro-skipped"), 1100);
  }, 6000);

  // Gallery placeholders shimmer until their picture or video is there.
  const ready = (e) => e.target.closest?.(".gallery-item")?.classList.add("ready");
  addEventListener("load", ready, true);
  addEventListener("loadeddata", ready, true);

  whenParsed();
})();
