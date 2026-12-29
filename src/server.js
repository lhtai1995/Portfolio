// Entry used at build time to render every page to HTML.
import { E as React } from "../framer/lib/react.js";
globalThis.__REACT__ = React;
export { getPageRoot } from "../framer/main.js";
export { M as styleSheet } from "../framer/lib/framer.js";
