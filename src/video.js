import { E as React } from "../framer/lib/react.js";

/** Loads a video only when it is about to be seen, and pauses it when it is not. */
export function Video({ src, poster, width, height, title, fill }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const load = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.preload = "auto";
        if (!el.src) el.src = src;
        load.disconnect();
      },
      { rootMargin: "600px 0px" },
    );
    const play = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        if (!el.src) el.src = src;
        el.play()?.catch(() => {});
      } else el.pause();
    });
    load.observe(el);
    play.observe(el);
    return () => {
      load.disconnect();
      play.disconnect();
    };
  }, [src]);
  return React.createElement("video", {
    ref,
    className: fill ? "video-fill" : "video",
    poster,
    width,
    height,
    preload: "none",
    muted: true,
    loop: true,
    playsInline: true,
    "aria-label": title || undefined,
  });
}
