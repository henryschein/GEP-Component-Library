# GEP / Sitecore Component Library

A browsable, searchable reference of Henry Schein GEP Sitecore
templates — each with a live, isolated preview and a one-click "Copy code"
button. Built as a plain static app (HTML/CSS/JS, no build step). Previews
use Bootstrap 4.6.1 to match the real GEP frontend stack; the app shell
itself has no framework dependency.

**Live site:** https://henryschein.github.io/GEP-Component-Library/

### What works offline

Browsing, search, the Code tabs and copying all work with no network
(including from `file://`). **Previews** need a connection: each one loads
Bootstrap 4.6.1, jQuery, Popper, the Azo Sans webfonts and the Henry Schein
stylesheets from their CDNs. The app shell's Azo Sans also comes from
`assets.henryschein.com`, falling back to system fonts offline.

### Using it

- **Search:** press `/` or `Ctrl`/`Cmd` + `K` from anywhere. Every word must
  match somewhere in a component's title, description, category, id or
  note (case-insensitive). `Esc` clears it.
- **Preview / Code / Custom CSS used:** tabs on each card (arrow keys move
  between them). The **Full / 768 / 375** switch sets the preview iframe's
  real width, so the component's own media queries respond.
- **Copy code** copies the original source of whichever tab is showing
  (the CSS-used tab copies that CSS). The link icon copies a permalink
  (`…/#component-id`); existing `#id` links keep working.
- Under 960px wide the sidebar becomes a drawer (menu button, top left).

### Henry Schein logo

There's no approved Henry Schein logo file in this repo, so the header
shows the library's own mark and name. To add the logo, place the approved
file at **`assets/brand/henry-schein-logo.svg`** — the header picks it up
automatically (30px tall, with a divider before the product name). Until
that file exists nothing is shown, so there's never a broken image. To use
a different file name or format, change `data-logo-src` on `#brandLogo` in
`index.html`.

## Running it

It's fully static — no server-side code, no build step.

**Quickest:** double-click `index.html` to open it directly in a browser.

**Recommended:** serve it from any static file server so the preview
iframes' relative asset requests behave exactly like they would in
production. For example, from this folder:

```bash
python3 -m http.server 8080
# then open http://localhost:8080
```

or with Node:

```bash
npx serve .
```

## Folder structure

```
gep-component-library/
├── index.html              App shell markup — header, sidebar/drawer, main content well
├── site.webmanifest        App name, colours and icons for home-screen installs
├── sitemap.xml             Single-URL sitemap for search engines
├── assets/
│   ├── favicon/            Favicons, Apple touch icon, Android icons (from icon.ai)
│   ├── og-image.png        1200×630 social share image
│   └── brand/              (optional) henry-schein-logo.svg — see "Henry Schein logo"
├── css/
│   └── styles.css          Styles for the APP ITSELF (not for any copyable component)
├── components/             SOURCE OF TRUTH for every component — edit here
│   └── 01-foundation/
│       └── 01-foundation-imports/
│           ├── meta.json   id, category, title, description, note, tall, extraheight
│           └── code.html   the raw, copyable HTML/CSS source
├── shared/
│   ├── multichannel.css    verbatim GEP multichannel stylesheet (single source of
│   │                       truth for FOUNDATION_CSS and the "Base Multichannel CSS
│   │                       Reference" component — see embedFile/embedWrap below)
│   └── color-library.css   verbatim hs-color-library.css, same deal
├── scripts/
│   └── build-data.js       regenerates js/data.js from components/ + shared/
├── package.json            `npm run build` → node scripts/build-data.js
└── js/
    ├── highlight.js        Vendored highlight.js (common-languages bundle)
    ├── data.js             AUTO-GENERATED — do not hand-edit, see below
    ├── preview.js          Builds each component's preview <iframe> document; lazy loading
    ├── render.js           Renders the sidebar nav + component list from data.js
    ├── interactions.js     Tabs, width switch, copy, permalinks, search, scrollspy,
    │                       drawer, keyboard shortcuts, deep links
    └── app.js               Entry point — wires it all together on DOMContentLoaded
```

Script load order in `index.html` matters: `data.js` → `preview.js` →
`render.js` → `interactions.js` → `app.js`. They're plain scripts sharing
one global scope (no bundler, no ES modules), so each file's top-level
`const`/`function` declarations are available to the ones loaded after it.

The app itself is still 100% static/zero-build — `js/data.js` is a plain
generated JS file, `file://` double-click still works, nothing fetches at
runtime. The only new step is a one-line **content** build (below) you run
after touching a component's source files.

## Code tab syntax highlighting

`js/highlight.js` is a vendored copy of the highlight.js "common
languages" bundle (xml/html + css among others), loaded in `index.html`
before the app scripts. Highlighting is deferred: `highlightBlock()` (in
`render.js`) runs `hljs.highlightElement()` on a block the first time its
tab is opened or, for code-only components, when it scrolls near the
viewport — never twice. Copy always uses the original text from
`data.js`, not the highlighted DOM. The theme
colors live in `css/styles.css` under the `.hljs*` rules, tuned to match
the existing dark code-pane background rather than using a stock
highlight.js theme file.

## How previews work

Every component's preview renders inside its own `<iframe>` (via
`srcdoc`), built by `buildIframeDoc()` in `preview.js`, so none of the app
shell's CSS or JS reaches it. The iframes have no `sandbox` attribute:
they need same-origin access to load `shared/hs-icons-master.svg` for
`<use>` icons, and the component code is our own reviewed source.

Previews load lazily: `srcdoc` is only assigned when a preview comes within
600px of the viewport (an `IntersectionObserver` in `preview.js`), or when
its Preview tab is opened. `loading="lazy"` alone doesn't help here —
assigning `srcdoc` starts the work immediately. Each iframe keeps its fixed
height from `tall`/`extraheight`, so nothing shifts as previews load. Each
iframe independently loads:

1. Bootstrap 4.6.1 CSS/JS + jQuery + Popper (CDN) — matches the real GEP
   frontend stack (Bootstrap **4**, not 5 — `data-toggle`/`data-target`,
   not `data-bs-*`)
2. The Azo Sans Regular/Bold `@font-face` declarations
3. `FOUNDATION_CSS` from `data.js` — the **verbatim** production GEP
   multichannel stylesheet (both `@import` lines plus every shared
   component rule: `col-registration-bg`, `offer-pill`, the arrow CTA,
   the regular button, the wireblock mask effect, ordering-table
   overlays, RTE fixes, responsive video embeds, etc.)
4. `PREVIEW_SHIM_CSS` — a small set of fallback values for Sitecore theme
   variables the multichannel stylesheet references but doesn't define
   (`--registration-background-color`, `--text-color`, etc.), plus tiny
   display shims for the Angular-Material markup (`app-button`,
   `mat-flat-button`, ...) carried over as-is from source templates

Nothing in step 4 duplicates a rule already in step 3 — it only fills
gaps that would otherwise come from Sitecore's page-level theme.

## Adding or editing a component

Components live under `components/<NN-category>/<NN-id>/`, one folder per
component. To add one:

1. Pick the category folder (e.g. `components/04-cards-grids/`) and create
   a new subfolder, numbered to control its position in that category —
   e.g. `08-my-new-component/`.
2. Add `meta.json`:

   ```json
   {
     "id": "my-new-component",
     "category": "Cards & Grids",
     "title": "My New Component",
     "description": "One or two sentences on what this is and when to use it.",
     "note": null,
     "tall": false,
     "extraheight": null
   }
   ```

   - `id` — used for DOM ids + anchor links, keep it unique
   - `category` — must match one of `CATEGORY_ORDER` in `js/render.js`
   - `note` — optional callout (gotchas, dependencies, color keys, etc.)
   - `tall` — true for long/complex markup (taller default preview height)
   - `extraheight` — optional explicit iframe height override, in px
   - `lang` — optional, highlight.js language for the Code tab; defaults to
     `"html"` (handles embedded `<style>`/`<script>` sub-highlighting too).
     Set `"css"` for a component whose `code` is raw CSS with no wrapping tag.
   - `view` — optional, which tab(s) render: `"both"` (default), `"preview"`,
     or `"code"`. When only one is shown, the Preview/Code tab switcher is
     omitted (nothing to switch between) — the Copy code button still shows.
3. Add `code.html` — the raw, copyable HTML/CSS source, written as plain
   HTML (no JS-string escaping needed).
4. Regenerate `js/data.js`:

   ```bash
   npm run build
   # or: node scripts/build-data.js
   ```

If you're introducing a brand-new category, add it to `CATEGORY_ORDER` in
`js/render.js` — that array controls both sidebar grouping and the order
categories render in on the page. (A category missing from the array still
shows, sorted last, rather than disappearing.)

To edit an existing component, edit its `meta.json`/`code.html` under
`components/` and re-run `npm run build`. Never hand-edit `js/data.js` —
it's generated and will be overwritten.

**Reusing a shared CSS file verbatim:** a component can skip `code.html`
and instead set `embedFile`/`embedWrap` in `meta.json` to source its code
from a file under `shared/` (this is how the Foundation category's CSS
reference components stay in sync with `FOUNDATION_CSS` — one canonical
copy of the stylesheet, not two):

```json
{
  "...": "...",
  "embedFile": "shared/multichannel.css",
  "embedWrap": "style"
}
```

`embedWrap: "raw"` uses the file's contents as-is; `"style"` wraps it in
`<style type="text/css">...</style>`.

## Notes / known limitations

- This is a documentation tool, not a page builder — copy the `code` from
  a component's **Code** tab into the actual Sitecore RTE / component
  where you need it.
- A few `<svg><use href="https://.../hs-icons-master.svg#...">` pictograph
  icons may not render inside the preview iframe when the app is opened
  via `file://` (some browsers restrict cross-origin SVG `<use>` fetches
  from a null-origin `srcdoc` frame). This doesn't affect the copied code
  itself, and resolves once the icon's parent page has a real origin (as
  it does in production).
- Card grids with a very large number of repeated products
  (`cards-basic-RTE`, `Cards-PLP-Borders` in the source templates) are
  trimmed to 4 representative cards in `data.js` for page performance —
  each notes how many total cards the original source contained.
