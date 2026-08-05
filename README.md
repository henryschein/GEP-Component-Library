# GEP / Sitecore Component Library

A browsable, searchable reference of Henry Schein GEP &amp; OneWeb Sitecore
templates — each with a live, sandboxed preview and a one-click "Copy code"
button. Built as a plain static app (HTML/CSS/JS, no build step) using
Bootstrap 4.6.1 to match the real GEP frontend stack.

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
├── index.html              App shell markup — topbar, sidebar, main content well
├── css/
│   └── styles.css          Styles for the APP ITSELF (not for any copyable component)
└── js/
    ├── data.js             COMPONENTS array + the verbatim GEP FOUNDATION_CSS
    ├── preview.js          Builds each component's sandboxed preview <iframe>
    ├── render.js           Renders the sidebar nav + component list from data.js
    ├── interactions.js     Tab switching, copy-to-clipboard, scrollspy, search
    └── app.js               Entry point — wires it all together on DOMContentLoaded
```

Script load order in `index.html` matters: `data.js` → `preview.js` →
`render.js` → `interactions.js` → `app.js`. They're plain scripts sharing
one global scope (no bundler, no ES modules), so each file's top-level
`const`/`function` declarations are available to the ones loaded after it.

## How previews work

Every component's preview renders inside its own sandboxed `<iframe>`
(via `srcdoc`), built by `buildIframeDoc()` in `preview.js`. Each iframe
independently loads:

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

## Adding a new component

Open `js/data.js` and add an entry to the `COMPONENTS` array:

```js
{
  id: "my-new-component",       // used for DOM ids + anchor links — keep it unique
  category: "Cards & Grids",    // must match one of CATEGORY_ORDER in js/render.js
  title: "My New Component",
  description: "One or two sentences on what this is and when to use it.",
  code: "<div class=\"...\">...</div>",  // the raw, copyable HTML/CSS source
  note: null,                   // optional callout — gotchas, dependencies, color keys, etc.
  tall: false,                  // true for long/complex markup (taller default preview height)
  extraheight: null             // optional explicit iframe height override, in px
}
```

If you're introducing a brand-new category, add it to `CATEGORY_ORDER` in
both `js/render.js` — that array controls both sidebar grouping and the
order categories render in on the page.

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
