// Clickable area over the "Resume" label in the top bar. While it is hovered,
// the custom cursor says "Download cv" instead of "back to home".
import site from "../content/site.json";

const LABEL = '[data-framer-name="Back to Home"] p';
let frame = 0;
let stopAt = 0;
let text = "back to home";

const paint = () => {
  for (const p of document.querySelectorAll(LABEL)) if (p.textContent !== text) p.textContent = text;
  if (performance.now() < stopAt) frame = requestAnimationFrame(paint);
};
// The cursor is mounted a moment after the pointer enters, so keep the label in sync briefly.
const say = (label) => {
  text = label;
  stopAt = performance.now() + 800;
  cancelAnimationFrame(frame);
  paint();
};

export const resumeLink = (jsx) =>
  jsx(
    "a",
    {
      href: site.resume.file,
      target: "_blank",
      rel: "noopener",
      "aria-label": "Download Resume",
      "data-framer-cursor": "9ms2ix",
      style: { position: "absolute", top: 0, right: 0, left: 0, height: "40px", zIndex: 2, color: "inherit", textDecoration: "none" },
      onPointerEnter: () => say("Download cv"),
      onPointerLeave: () => say("back to home"),
      onFocus: () => say("Download cv"),
      onBlur: () => say("back to home"),
    },
    "resume",
  );
