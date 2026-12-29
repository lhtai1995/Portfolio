// Project gallery: any number of image / video blocks, laid out on 6 columns
// (full = 6, half = 3, third = 2) in the order set in the CMS.
import { E as React } from "../framer/lib/react.js";
import { Video } from "./video.js";

const SPAN = { full: 6, half: 3, third: 2 };
const HOVER = { scale: 1.03, transition: { type: "spring", damping: 20, mass: 0.1, stiffness: 200 } };
const LIGHTBOX = {
  backdrop: "rgba(44, 46, 42, 0.8)",
  maxWidth: 1200,
  padding: 48,
  transition: { type: "tween", duration: 0.4, delay: 0, ease: [0.44, 0, 0.56, 1] },
  zIndex: 10,
};

export function Gallery({ blocks, slug, Image, layoutClass }) {
  const h = React.createElement;
  return h(
    "div",
    { className: "gallery", "data-framer-name": "Gallery" },
    blocks.map((block, i) =>
      h(
        "div",
        { key: `${slug}-${i}`, className: "gallery-item", style: { gridColumn: `span ${SPAN[block.width] || 6}` } },
        block.type === "video"
          ? h(Video, { ...block.media, title: block.alt })
          : h(Image, {
              id: `gallery-${slug}-${i}`,
              layoutId: `gallery-${slug}-${i}`,
              className: "gallery-image",
              "data-framer-name": "Image",
              background: {
                ...block.media,
                alt: block.alt || "",
                fit: "fit",
                sizes: "1200px",
                loading: i === 0 ? "eager" : "lazy",
                positionX: "center",
                positionY: "center",
              },
              fitImageDimension: "height",
              lightbox: LIGHTBOX,
              lightboxClassName: layoutClass,
              whileHover: HOVER,
            }),
      ),
    ),
  );
}
