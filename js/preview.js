/**
 * preview.js
 * ------------------------------------------------------------------
 * Builds the srcdoc for every component's live-preview iframe. Each
 * iframe is a fully sandboxed mini-document with its own copy of:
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
 * Populate every component's iframe with its preview document.
 * Called once after the component list has been rendered into the DOM.
 */
function populateIframes() {
  COMPONENTS.forEach(function (c) {
    const frame = document.getElementById("frame-" + c.id);
    if (frame) frame.srcdoc = buildIframeDoc(c.code);
  });
}
