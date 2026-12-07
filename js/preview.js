/**
 * preview.js
 * ------------------------------------------------------------------
 * Builds the srcdoc for every component's live-preview iframe. Each
 * iframe is an isolated mini-document (none of the app shell's CSS or
 * JS reaches it) with its own copy of:
 *
 *   1. Bootstrap 4.6.1 (matches the GEP production frontend stack)
 *   2. The Azo Sans brand @font-face declarations
 *   3. FOUNDATION_CSS — the real, verbatim GEP multichannel stylesheet
 *      (data.js), which already contains both @import lines
 *   4. PREVIEW_SHIM_CSS — a small set of fallback theme variables and
 *      Angular-Material shims for things the multichannel stylesheet
 *      assumes exist elsewhere on a real Sitecore page
 * ------------------------------------------------------------------
 */

// GEP brand webfonts — loaded in every preview iframe so type renders
// exactly as it does in production instead of falling back to a system font.
const FONT_FACE_CSS = [
  "@font-face {",
  '  font-family: "Azo Sans Regular";',
  "  src: url('https://assets.henryschein.com/AzoSans-Regular.woff2') format(\"woff2\");",
  "  font-display: block;",
  "}",
  "@font-face {",
  '  font-family: "Azo Sans Bold";',
  "  src: url('https://assets.henryschein.com/AzoSans-Bold.woff2') format(\"woff2\");",
  "  font-display: block;",
  "}"
].join("\n");

// Small additions ONLY for things the multichannel stylesheet assumes will
// already exist on the page (Sitecore theme variables it references but
// doesn't define) plus tiny shims for the Angular-Material markup carried
// over as-is from source templates. Nothing here duplicates a rule that's
// already in FOUNDATION_CSS.
// `:where()` is used for the card-background fallback below so it stays at
// zero specificity — real hs-bg-* color-library classes on the same element
// win regardless of source order.
const PREVIEW_SHIM_CSS = [
  ":root{",
  "  --registration-background-color:#F5F9FC;",
  "  --filter-background-color:#F7F7F6;",
  "  --text-color:#212529;",
  "  --primary-font:'Azo Sans Regular', Arial, sans-serif;",
  "  --secondary-font-bold:'Azo Sans Bold', Arial, sans-serif;",
  "}",
  "body{font-family:var(--primary-font); color:#1A2027; padding:1.5rem; margin:0;}",
  ":where(.faq_text-container, .default-card-bg){background:#fff;}",
  "app-button, app-content-hero, app-ordering-table{display:block;}",
  "button.mat-flat-button, button.mat-stroked-button{border:none; cursor:pointer; font:inherit; -webkit-appearance:none;}",
  "button.mat-stroked-button{background:#fff; border:1px solid #0072BC;}",
  ".mat-button-wrapper{display:inline-block;}",
  "img{max-width:100%;}",
  ".vendor-logo img{max-width:100%; height:auto;}",
  "h1,h2,h3,h4,h5{font-family:var(--primary-font);}"
].join("\n");

/**
 * Build a full standalone HTML document string for a component's preview
 * iframe (used as the iframe's `srcdoc`).
 * @param {string} code - the component's raw HTML/CSS source
 * @returns {string} a complete <html> document
 */
// The production hs-icons-master.svg is hosted on henryschein.com, which
// blocks cross-origin <use> loads from the sandboxed preview iframe (CORS).
// Point previews at the local copy in /shared instead; the copyable code
// keeps the real production URL so users implement it correctly.
const HS_ICONS_URL = "https://www.henryschein.com/us-en/images/gep-icon-library/dist/hs-icons-master.svg";
const HS_ICONS_LOCAL = "shared/hs-icons-master.svg";

function buildIframeDoc(code) {
  const previewCode = code.split(HS_ICONS_URL).join(HS_ICONS_LOCAL);
  return (
    "<!DOCTYPE html><html><head><meta charset='utf-8'>" +
    "<link rel='stylesheet' href='https://cdnjs.cloudflare.com/ajax/libs/twitter-bootstrap/4.6.1/css/bootstrap.min.css'>" +
    "<style>" + FONT_FACE_CSS + "</style>" +
    "<style>" + FOUNDATION_CSS + "</style>" +
    "<style>" + PREVIEW_SHIM_CSS + "</style>" +
    "</head><body>" +
    "<section class='global-rte-container'><div class='rich-text-editor'>" +
    previewCode +
    "</div></section>" +
    "<script src='https://cdnjs.cloudflare.com/ajax/libs/jquery/3.6.0/jquery.min.js'>\x3c/script>" +
    "<script src='https://cdnjs.cloudflare.com/ajax/libs/popper.js/1.16.1/umd/popper.min.js'>\x3c/script>" +
    "<script src='https://cdnjs.cloudflare.com/ajax/libs/twitter-bootstrap/4.6.1/js/bootstrap.min.js'>\x3c/script>" +
    "</body></html>"
  );
}

/**
 * Lazy preview loading
 * ------------------------------------------------------------------
 * Every preview document pulls Bootstrap CSS/JS, jQuery, Popper, the
 * foundation @imports and two webfonts, then parses and runs all of it.
 * Doing that for 30+ iframes at page load was the app's main cost, and
 * `loading="lazy"` doesn't help: assigning `srcdoc` starts the work
 * regardless. So `srcdoc` is assigned only when a preview gets within
 * PREVIEW_ROOT_MARGIN of the viewport (or its tab is opened), once per
 * iframe. Without IntersectionObserver, every preview loads up front, as
 * before.
 */
const PREVIEW_ROOT_MARGIN = "600px 0px";

function loadPreview(frame) {
  if (!frame || frame.getAttribute("data-loaded") === "yes") return;
  const id = frame.getAttribute("data-preview");
  const comp = COMPONENTS.find(function (c) { return c.id === id; });
  if (!comp) return;
  frame.setAttribute("data-loaded", "yes");
  frame.addEventListener("load", function () {
    frame.closest(".preview-stage").classList.add("is-loaded");
  }, { once: true });
  frame.srcdoc = buildIframeDoc(comp.code);
}

/**
 * Watches every preview iframe and every initially visible code block,
 * and calls onNear(el) the first time each comes near the viewport.
 * Returns a function to observe further elements later (e.g. a pane that
 * was hidden when the observer was set up).
 */
function initLazyPanes(onNear) {
  const targets = document.querySelectorAll("iframe[data-preview], .pane-code:not([hidden]) code");

  if (!("IntersectionObserver" in window)) {
    targets.forEach(onNear);
    return function (el) { onNear(el); };
  }

  const io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      onNear(entry.target);
    });
  }, { rootMargin: PREVIEW_ROOT_MARGIN });

  targets.forEach(function (el) { io.observe(el); });
  return function (el) { io.observe(el); };
}
