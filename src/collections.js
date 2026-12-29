// Maps content files to the field ids used by the page components.
import { str, link, bool, color, image, richText } from "./memory-collection.js";

export const projectItems = (projects) =>
  projects.map((p, i) => ({
    id: str(p.slug),
    vDcDLj2Qo: str(p.slug),
    j8y10XrWM: str(p.title),
    UJDZPugsx: richText(p.description),
    ueawP_CK4: str(p.category),
    qw4AWo4Vx: str(p.role),
    qv2tkWAd1: str(p.year),
    B7AcUdIEE: str(projects[(i + 1) % projects.length].slug),
    bY0qNTGAq: image(p.cover),
    AQa5IASoM: image(p.highlights[0]),
    pBixBe3Hb: image(p.highlights[1]),
    H0sPjsZ5v: image(p.highlights[2]),
    IgTsNTQ_8: image(p.highlights[3]),
    HYEi4dM2x: link(p.link),
    ZDm1bHU6B: bool(p.recent),
    zUlfHwh7Q: color(p.color),
  }));

export const experienceItems = (items) =>
  items.map((e, i) => ({
    id: str(`experience-${i + 1}`),
    xUm9WFV1Z: str(`experience-${i + 1}`),
    yAKP1oqQE: str(e.company),
    vHNeJEsLX: link(e.link),
    QZDKR_8oe: str(e.role),
    SXEeZpy4i: str(e.period),
    pD2S4F94W: richText(e.text),
    EkdvYLGTf: bool(i === items.length - 1),
  }));

export const industryItems = (names) =>
  names.map((name, i) => ({ id: str(`industry-${i + 1}`), h_2w59nik: str(`industry-${i + 1}`), MbqDZuyLd: str(name) }));

export const playgroundItems = () => [{ id: str("play-ground"), uBj7yctXW: str("play-ground"), J035xkFvv: { type: "array", value: [] } }];
