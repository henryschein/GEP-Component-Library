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

function renderSidebar(byCategory) {
  const sidebarEl = document.getElementById("sidebar");
  let html = "";
  CATEGORY_ORDER.forEach(function (cat) {
    const items = byCategory[cat];
    if (!items) return;
    html += "<h6>" + escapeHtml(cat) + " <span class='count'>" + items.length + "</span></h6>";
    items.forEach(function (c) {
      html += "<a href='#" + c.id + "' data-target='" + c.id + "'>" + escapeHtml(c.title) + "</a>";
    });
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
      html +=
        "<section class='component' id='" + c.id + "' data-title='" + escapeHtml(c.title.toLowerCase()) +
        "' data-desc='" + escapeHtml(c.description.toLowerCase()) + "'>" +
        "  <div class='component-head'>" +
        "    <h3>" + escapeHtml(c.title) + "</h3>" +
        "    <p>" + escapeHtml(c.description) + "</p>" +
        noteHtml +
        "  </div>" +
        "  <div class='component-tabs'>" +
        "    <button class='tab-btn active' data-pane='preview-" + c.id + "'>Preview</button>" +
        "    <button class='tab-btn' data-pane='code-" + c.id + "'>Code</button>" +
        "    <button class='copy-btn' data-copy='" + c.id + "'>Copy code</button>" +
        "  </div>" +
        "  <div class='component-body'>" +
        "    <div class='pane active' id='preview-" + c.id + "'>" +
        "      <div class='preview-pane'><iframe id='frame-" + c.id + "' height='" + previewHeight + "' loading='lazy'></iframe></div>" +
        "    </div>" +
        "    <div class='pane' id='code-" + c.id + "'>" +
        "      <div class='code-pane'><pre><code>" + escapeHtml(c.code) + "</code></pre></div>" +
        "    </div>" +
        "  </div>" +
        "</section>";
    });
  });
  listEl.innerHTML = html;
}
