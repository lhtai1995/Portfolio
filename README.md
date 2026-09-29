# Tai Lam Portfolio

Standalone static export of `lamhuutai.com`. Runtime images, videos, fonts, search indexes,
and CMS payloads are stored in this repository, so page views do not consume Framer asset
bandwidth.

## 📁 Exported Pages
- [index.html](./index.html) (Source route: `/index`)
- [about.html](./about.html) (Source route: `/about`)
- [play-ground/play-ground.html](./play-ground/play-ground.html) (Source route: `/play-ground/play-ground`)
- [work.html](./work.html) (Source route: `/work`)
- [work/whammytech.html](./work/whammytech.html) (Source route: `/work/whammytech`)
- [work/bulgogi.html](./work/bulgogi.html) (Source route: `/work/bulgogi`)
- [work/zone-b.html](./work/zone-b.html) (Source route: `/work/zone-b`)
- [work/skeleton.html](./work/skeleton.html) (Source route: `/work/skeleton`)
- [work/zoneb.html](./work/zoneb.html) (Source route: `/work/zoneb`)

## Run locally

```bash
npm run preview
```

Open `http://localhost:3000`. Viewports below 1365 px intentionally show the desktop
experience notice. All routes use the same desktop breakpoint from 1365 px, including
direct loads and client-side navigation. Keep the HTML hydration metadata, route metadata,
React variant queries, and responsive CSS in sync when changing this threshold.

## Validate a release

```bash
npm run optimize
npm test
```

`npm run optimize` is safe to run repeatedly. It localizes any newly introduced Framer
assets, preserves the static UI optimizations, and removes unreferenced duplicate files.
The test suite checks all nine pages, clean routes, local media URLs, deployment file
integrity, and the Vercel configuration. It also checks the initial HTML and compiled
React render output for the Home and About contact videos. Browser playback and scroll
effects still need a visual check. Breakpoint regressions cover all nine pages across
mobile widths, the desktop boundary, and larger desktop widths in all four rendering layers.

The contact video replaces the ticker children in both the exported HTML and the
corresponding React page bundles. Keep the surrounding Framer scroll transforms intact;
do not replace React-owned children with a timer or DOM observer. When changing a page
bundle, update its content hash and references, then the main loader's hash and references,
because Vercel caches these assets as immutable.

## Deploy with Vercel and GitHub

1. Commit and push this folder to GitHub.
2. In Vercel, select **Add New** → **Project**, then import the GitHub repository.
3. Use these project settings:
   - Framework preset: `Other`
   - Production branch: `main`
   - Build command: `npm run build`
   - Output directory: `.`
   - Root directory: leave empty
4. Deploy. `vercel.json` provides clean URLs and long-lived caching for content-addressed
   assets.
5. In **Project Settings** → **Domains**, add `lamhuutai.com` and follow Vercel's DNS prompt.

No environment variables, Framer token, database, or paid media service is required.

## Google Analytics

All nine HTML pages include the Google tag for the **My Portfolio** GA4 web stream
(`G-6RXBHV60E2`). Enhanced measurement is enabled in the Google Analytics stream
settings; no additional manual page-view event is sent by this integration.

Deploy the updated HTML files to publish the tag. Then open `https://lamhuutai.com`
and check the stream's **Test** button and the **Realtime** report in Google Analytics.
Local previews also load the tag, so preview visits can appear in this property.
