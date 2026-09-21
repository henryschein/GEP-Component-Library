/**
 * render.js
 * ------------------------------------------------------------------
 * Renders the sidebar navigation and the main component list from
 * COMPONENTS (data.js). Pure DOM construction — no event handling here
 * (see interactions.js for tabs / copy / search / scrollspy).
 * ------------------------------------------------------------------
 */

const CATEGORY_ORDER = [
  "Foundation",
  "Colors",
  "Buttons & CTAs",
  "Cards & Grids",
  "Content Blocks",
  "Galleries & Interactive",
  "Interactive — Bootstrap JS",
  "Utilities"
];

function escapeHtml(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function slug(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function groupByCategory(components) {
  const map = {};
  components.forEach(function (c) {
    (map[c.category] = map[c.category] || []).push(c);
  });
  return map;
}

/**
 * Renders each category as a collapsible accordion group: a <h6>-wrapped
 * toggle button, followed by its links in a collapsible body. The first
 * group starts expanded, the rest start collapsed (see initSidebarAccordion
 * in interactions.js for the click/scrollspy behavior).
 */
function renderSidebar(byCategory) {
  const sidebarEl = document.getElementById("sidebar");
  let html = "";
  let isFirst = true;
  CATEGORY_ORDER.forEach(function (cat) {
    const items = byCategory[cat];
    if (!items) return;
    const expanded = isFirst;
    isFirst = false;

    html +=
      "<div class='sidebar-group" + (expanded ? "" : " collapsed") + "'>" +
      "<h6><button type='button' class='sidebar-cat-toggle' aria-expanded='" + expanded + "'>" +
      "<span class='cat-label'>" + escapeHtml(cat) + "</span>" +
      "<span class='count'>" + items.length + "</span>" +
      "<span class='chev' aria-hidden='true'></span>" +
      "</button></h6>" +
      "<div class='sidebar-group-body'><div class='sidebar-group-inner'>";
    items.forEach(function (c) {
      html += "<a href='#" + c.id + "' data-target='" + c.id + "'>" + escapeHtml(c.title) + "</a>";
    });
    html += "</div></div></div>";
  });
  sidebarEl.innerHTML = html;
}

function renderComponentList(byCategory) {
  const listEl = document.getElementById("componentList");
  let html = "";
  CATEGORY_ORDER.forEach(function (cat) {
    const items = byCategory[cat];
    if (!items) return;
    html += "<h2 class='category-heading' id='cat-" + slug(cat) + "'>" + escapeHtml(cat) + "</h2>";
    items.forEach(function (c) {
      const noteHtml = c.note
        ? "<div class='component-note'>" + escapeHtml(c.note) + "</div>"
        : "";
      const previewHeight = c.tall ? (c.extraheight || 460) : (c.extraheight || 300);

      // view: "both" (default) shows Preview + Code tabs; "preview"/"code"
      // renders only that one pane, with no tab-switcher (nothing to switch).
      const showPreview = c.view !== "code";
      const showCode = c.view !== "preview";
      const showTabs = showPreview && showCode;

      // "CSS used" is a third tab, only offered alongside a real Preview/Code
      // pair — it documents which base-library CSS that markup depends on.
      const showCssUsed = showTabs && !!c.cssUsed;

      let tabsHtml = "";
      if (showTabs) {
        tabsHtml =
          "<button class='tab-btn active' data-pane='preview-" + c.id + "'>Preview</button>" +
          "<button class='tab-btn' data-pane='code-" + c.id + "'>Code</button>";
        if (showCssUsed) {
          tabsHtml += "<button class='tab-btn' data-pane='cssused-" + c.id + "'>Custom CSS used</button>";
        }
      }

      let panesHtml = "";
      if (showPreview) {
        panesHtml +=
          "<div class='pane active' id='preview-" + c.id + "'>" +
          "  <div class='preview-pane'><iframe id='frame-" + c.id + "' height='" + previewHeight + "' loading='lazy'></iframe></div>" +
          "</div>";
      }
      if (showCode) {
        panesHtml +=
          "<div class='pane" + (showPreview ? "" : " active") + "' id='code-" + c.id + "'>" +
          "  <div class='code-pane'><pre><code class='language-" + c.lang + "'>" + escapeHtml(c.code) + "</code></pre></div>" +
          "</div>";
      }
      if (showCssUsed) {
        panesHtml +=
          "<div class='pane' id='cssused-" + c.id + "'>" +
          "  <div class='code-pane'><pre><code class='language-css'>" + escapeHtml(c.cssUsed) + "</code></pre></div>" +
          "</div>";
      }

      // Preview-only components have no code to copy, so the whole tab/copy
      // bar is dropped rather than leaving a dangling "Copy code" button.
      const tabsBarHtml = showCode
        ? "  <div class='component-tabs'>" +
        tabsHtml +
        "    <button class='copy-btn' data-copy='" + c.id + "'>Copy code</button>" +
        "  </div>"
        : "";

      html +=
        "<section class='component' id='" + c.id + "' data-title='" + escapeHtml(c.title.toLowerCase()) +
        "' data-desc='" + escapeHtml(c.description.toLowerCase()) + "'>" +
        "  <div class='component-head'>" +
        "    <h3>" + escapeHtml(c.title) + "</h3>" +
        "    <p>" + escapeHtml(c.description) + "</p>" +
        noteHtml +
        "  </div>" +
        tabsBarHtml +
        "  <div class='component-body'>" +
        panesHtml +
        "  </div>" +
        "</section>";
    });
  });
  listEl.innerHTML = html;
}

/**
 * Syntax-highlight every component's Code tab via highlight.js (js/highlight.js).
 * Called once after renderComponentList() has built the DOM.
 */
function highlightCode() {
  document.querySelectorAll(".code-pane code").forEach(function (block) {
    hljs.highlightElement(block);
  });
}
