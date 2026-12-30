# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev`: Astro dev server (`npm run dev:host` exposes it on the LAN)
- `npm run build`: `astro build` (output goes to `.vercel/output/`)
- `npm run preview`: preview the build

There are no tests and no linter. `mapa.md` lists where everything lives; read it first.

## Architecture

This is a personal portfolio site (sebastianjf.com) built with Astro 7 and deployed to Vercel (Node >= 22.12, see `engines` in `package.json`). It uses `output: "static"` with the `@astrojs/vercel` adapter, so every page is prerendered and no serverless functions are deployed.

**Whitespace:** `compressHTML: true` in `astro.config.mjs` keeps Astro's lossless whitespace handling. Astro 7's default (`"jsx"`) drops line breaks between text and tags, which glues words together in templates that wrap text across lines.

**Pages are composed from sections:** `src/pages/*.astro` assemble the components in `src/sections/` (Header, AboutMe, Skills, Experience, Education, Awards, Projects, Contact, Footer) inside `src/layouts/Layout.astro`. Content data (projects, experience, skills) lives in plain JS arrays in `src/consts/`, not in content collections.

**Themes:** dark and light share one set of tokens written with `light-dark()` in `styles.css`; `--dark` (0 or 1) covers what is not a colour. The system decides until the header button pins a theme (`color-scheme` meta, stored in `localStorage`). Never hardcode a colour that only works on one theme. The switch cross-fades the page to the new theme in 220ms (a same-document view transition, class `theming`); the circle that opened from the button was dropped as too much.

**Styling:** plain CSS. The font is Geist (variable, latin subset, `public/fonts/Geist/`), preloaded in `SEO.astro`; Atkinson Hyperlegible (`public/fonts/Atkinson_Hyperlegible/`) stays only as a fallback. Geist has no italic, so italics (role, organization) are synthesized by the browser. The name on the home first screen is Geist too: no serif and no italic there (the owner tried Newsreader and EB Garamond and dropped them). The page is flat: the root size is 15px (`font-size: 93.75%` on `html`), the name, section titles and entry titles are weight 500, and hierarchy comes from weight and color, not size. The content column is 640px (`--max-w`). The palette is monochrome warm ink on near-black with no accent hue (`--accent` is bright ink); gold (`--gold`) is the one hue, only for the first-place trophy in Awards and the light under the mouse in Contact. Links at rest use `--underline` (3:1). Design tokens (colors, radii, easing, z-index, `--max-w`) are defined on `:root` in `src/styles/styles.css`, and each component uses scoped `<style>` blocks that reference them. Interactive elements need a hover state, an `:active` state and the global `:focus-visible` ring, and motion must respect the `prefers-reduced-motion` rule in `styles.css`.

**Spacing:** sections are 72px apart (56px on phones) through the global `section` margin; a section title sits 16px above its content; the first screen is short of the viewport (68svh, 460 to 640px; `.intro` in `AboutMe.astro`) so Projects shows below; Contact has extra air (96px above, 88px below). Change these in `styles.css` (and `Contact.astro`), not per section.

**Home first screen (`src/sections/AboutMe.astro`):** centred, with the top of Projects showing below: the name small and the line (`hero.tagline`) large below it, the only display-size text on the page; then lowercase underlined text links. The title also answers: pressing a letter sends a wave of weight through the name and the line, and a soft one crosses them on load. No control for either, and nothing tied to a project. The dot strip was removed (copy in `preview/piezas-retiradas/`): do not bring it back. No availability, place or clock line there: the owner removed it (place and Barcelona time live in the footer). The Contact sentence and email show gold only under the mouse; the earlier violet, rose and orange glow was replaced to keep a single accent. No intro paragraph or line about studies: the owner removed it. No cards, pill buttons or floating pieces there: the owner removed them. The analog clock tooltip was removed; do not bring it back unless asked. Entries in Experience, Education and Awards share `src/styles/entries.css` (a hairline, the start year at text size in its own column, title weight 500, months on the right without the year). From 1100px up, the email also stays fixed at the bottom left (`.aside-email`); clicking it copies the address and a pill above it says so.

**Lino page (`/lino`, `src/sections/LinoCase.astro`):** a project with `page` in `projects.js` opens its own page from its card instead of its `url`. Text lives under `lino.*` in the translations. The palette piece runs a copy of Lino's `dominantColors`. Don't invent personal reasons or decisions in the text; ask the owner.

**Projects grid:** a project with `wide` spans the whole row; the rest share it in two columns. Covers are not screenshots: `src/components/Cover.astro` draws each one in HTML as the product's own little world on the same flat `--surface` (the owner rejected coloured backgrounds), fast and busy (Lino's demo rebuilt from its own photos; Tilt UI as its components redrawn in HTML on a tilted plane that fills the frame, no cursor, doing what the real ones do), playing only on hover or focus (once on touch) like a video (reference the owner gave: christina-lu.com), in both themes. A new project needs its branch there. The name and arrow go below the cover, never on it. At rest, with reduced motion and in the next-project teaser it is a still frame.

**No Lab section:** recordings of Tilt UI components (`public/img/tilt/`, each with a `-still` frame for reduced motion and pause) now close, as a captioned grid, the `/tilt-ui` page (`TiltCase.astro`). Skills is a single line of text on purpose: the owner cut it down.


**Page transition (card ↔ `/lino`):** a native cross-document view transition grows the card's screenshot into the film and back. Both elements share the `view-transition-name` `project-lino`; the rules are in `styles.css` and the inline script in `Layout.astro` skips it for every other navigation. A new project page needs its name added in both places.

**Bottom edge:** the page dissolves in a blur at the bottom of the screen (`body::after` in `styles.css`), except before scrolling, so the first project shows sharp, and at the footer.

**Scroll reveal:** elements with `data-reveal` fade in when they enter the viewport (`Layout.astro` sets `data-in`; the transition is in `styles.css`). `--i` staggers rows.

**i18n (Astro's built-in `i18n` routing):** the locales are `en` (default, no prefix) and `es` (under `/es/`), configured in `astro.config.mjs`. Components get the language from `Astro.currentLocale`, which Astro derives from the URL.
- Each page exists twice: `src/pages/foo.astro` and `src/pages/es/foo.astro`. The two files are identical apart from relative import paths, so change both when you edit a page.
- UI strings are in `public/locales/{en,es}/translation.json`, including page titles and descriptions (`meta.*`) and accessibility labels (`a11y.*`). Components create `t` with `const t = useTranslations(Astro.currentLocale)` and build links with `localizePath(path, Astro.currentLocale)`, both from `src/utils/i18n.js`. Strings with markup use `<0>…</0>` placeholders and `src/components/Trans.astro`, which fills each one with the matching element from its slot. Don't hardcode user-facing text; strings that client scripts need are passed in through `data-*` attributes (see `Contact.astro` and `Header.astro`).
- Data in `src/consts/*.js` handles translation inline with an optional `translation.es` object per entry; sections choose between it and the default using `Astro.currentLocale`.

**SEO:** `src/components/SEO.astro` derives the canonical URL from `site` in `astro.config.mjs`. Pages that should not be indexed pass `noindex` to `Layout`. The sitemap `filter` in `astro.config.mjs` excludes the 404 pages.

**Redirects:** `/resume` and `/es/resume` redirect (302) to the PDFs in `public/files/` through `redirects` in `astro.config.mjs`; the Vercel adapter turns them into routes at build time, so there is no `vercel.json`.

<!-- graphify-rules-start (managed by `graphify init`) -->
## Use Graphify before grep

This repository is indexed by Graphify: a code graph over its call, dependency, and test structure, exposed through a connected Graphify MCP server. Before reaching for grep or reading files, use the Graphify tools your MCP client lists (their exact names and descriptions are in the server's tool list) for what the graph knows and a text search does not:

- find where a symbol, function, or class is defined (instead of grepping for it)
- understand how something works, or where a behavior is handled
- find who calls a function, or what it calls
- see what a change affects (its blast radius) and which tests cover it
- map a file's dependencies and dependents

Fall back to grep or file reads only for what the graph does not model: literal string or comment matches, non-indexed files, or reading a file you have already located. If no Graphify tools are listed, check the MCP server connection.
<!-- graphify-rules-end -->