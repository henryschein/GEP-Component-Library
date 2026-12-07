/**
 * render.js
 * ------------------------------------------------------------------
 * Builds the sidebar navigation and the main component list from
 * COMPONENTS (data.js). Pure DOM construction — no event handling here
 * (see interactions.js for tabs / copy / search / scrollspy / drawer).
 *
 * Everything that comes from component metadata or source is treated as
 * content: it goes through escapeHtml() before reaching innerHTML, ids
 * included. Component source is only ever executed inside its preview
 * iframe (preview.js), never in the app shell.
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

// Preview widths offered in each preview toolbar. "full" fills the card;
// the others set the iframe's real width, so media queries inside the
// preview respond exactly as they would on that device width.
const PREVIEW_WIDTHS = [
  { key: "full", label: "Full", px: null, title: "Full width" },
  { key: "tablet", label: "768", px: 768, title: "Tablet width, 768px" },
  { key: "mobile", label: "375", px: 375, title: "Mobile width, 375px" }
];

const LANG_LABELS = { html: "HTML", css: "CSS", javascript: "JavaScript", xml: "XML" };

const ICONS = {
  copy: "<svg viewBox='0 0 16 16' width='16' height='16' aria-hidden='true' focusable='false'><path fill='currentColor' d='M5 2.75C5 1.78 5.78 1 6.75 1h6.5c.97 0 1.75.78 1.75 1.75v6.5c0 .97-.78 1.75-1.75 1.75h-6.5C5.78 11 5 10.22 5 9.25v-6.5Zm1.75-.25a.25.25 0 0 0-.25.25v6.5c0 .14.11.25.25.25h6.5c.14 0 .25-.11.25-.25v-6.5a.25.25 0 0 0-.25-.25h-6.5ZM2.75 5H3.5v1.5h-.75a.25.25 0 0 0-.25.25v6.5c0 .14.11.25.25.25h6.5c.14 0 .25-.11.25-.25v-.75H11v.75c0 .97-.78 1.75-1.75 1.75h-6.5C1.78 15 1 14.22 1 13.25v-6.5C1 5.78 1.78 5 2.75 5Z'/></svg>",
  check: "<svg viewBox='0 0 16 16' width='16' height='16' aria-hidden='true' focusable='false'><path fill='currentColor' d='M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.75.75 0 1 1 1.06-1.06L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z'/></svg>",
  alert: "<svg viewBox='0 0 16 16' width='16' height='16' aria-hidden='true' focusable='false'><path fill='currentColor' d='M8 1a7 7 0 1 1 0 14A7 7 0 0 1 8 1Zm0 1.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM8 4a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 8 4Zm0 6.25a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z'/></svg>",
  link: "<svg viewBox='0 0 16 16' width='16' height='16' aria-hidden='true' focusable='false'><path fill='currentColor' d='M7.78 2.97a3.25 3.25 0 0 1 4.6 4.6l-1.5 1.5a.75.75 0 1 1-1.06-1.06l1.5-1.5a1.75 1.75 0 0 0-2.48-2.48l-1.5 1.5a.75.75 0 0 1-1.06-1.06l1.5-1.5Zm-2.66 3.6a.75.75 0 0 1 0 1.06l-1.5 1.5a1.75 1.75 0 1 0 2.48 2.48l1.5-1.5a.75.75 0 1 1 1.06 1.06l-1.5 1.5a3.25 3.25 0 0 1-4.6-4.6l1.5-1.5a.75.75 0 0 1 1.06 0Zm4.41-1.1a.75.75 0 0 1 0 1.06l-3 3a.75.75 0 0 1-1.06-1.06l3-3a.75.75 0 0 1 1.06 0Z'/></svg>",
  info: "<svg viewBox='0 0 16 16' width='16' height='16' aria-hidden='true' focusable='false'><path fill='currentColor' d='M8 1a7 7 0 1 1 0 14A7 7 0 0 1 8 1Zm0 1.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM8 7a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 8 7Zm0-3a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z'/></svg>",
  chevron: "<svg viewBox='0 0 16 16' width='14' height='14' aria-hidden='true' focusable='false'><path fill='currentColor' d='M4.22 6.22a.75.75 0 0 1 1.06 0L8 8.94l2.72-2.72a.75.75 0 1 1 1.06 1.06l-3.25 3.25a.75.75 0 0 1-1.06 0L4.22 7.28a.75.75 0 0 1 0-1.06Z'/></svg>"
};

function escapeHtml(s) {
  return String(s == null ? "" : s)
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
 * Categories in display order: CATEGORY_ORDER first, then any category
 * found in the data but missing from CATEGORY_ORDER (so a new category
 * never silently disappears — it just sorts last until it's added above).
 */
function orderedCategories(byCategory) {
  const extra = Object.keys(byCategory).filter(function (cat) {
    return CATEGORY_ORDER.indexOf(cat) === -1;
  });
  return CATEGORY_ORDER.filter(function (cat) { return !!byCategory[cat]; }).concat(extra);
}

function countLines(text) {
  if (!text) return 0;
  return text.replace(/\n$/, "").split("\n").length;
}

/**
 * Sidebar: one collapsible group per category (all expanded by default),
 * each with an accurate count and one link per component.
 */
function renderSidebar(byCategory) {
  const navEl = document.getElementById("sidebarNav");
  let html = "";
  orderedCategories(byCategory).forEach(function (cat) {
    const items = byCategory[cat];
    const catSlug = slug(cat);
    html +=
      "<div class='nav-group' data-cat='" + escapeHtml(catSlug) + "'>" +
      "<h2 class='nav-heading'>" +
      "<button type='button' class='nav-cat' aria-expanded='true' aria-controls='navlist-" + escapeHtml(catSlug) + "'>" +
      "<span class='nav-cat-label'>" + escapeHtml(cat) + "</span>" +
      "<span class='nav-count' data-total='" + items.length + "'>" + items.length + "</span>" +
      "<span class='nav-chev'>" + ICONS.chevron + "</span>" +
      "</button></h2>" +
      "<ul class='nav-list' id='navlist-" + escapeHtml(catSlug) + "'>";
    items.forEach(function (c) {
      html +=
        "<li class='nav-item' data-id='" + escapeHtml(c.id) + "'>" +
        "<a class='nav-link' href='#" + escapeHtml(c.id) + "' data-target='" + escapeHtml(c.id) + "'>" +
        "<span class='nav-title' data-text='" + escapeHtml(c.title) + "'>" + escapeHtml(c.title) + "</span></a></li>";
    });
    html += "</ul></div>";
  });
  navEl.innerHTML = html;
}

function renderTabs(c, showCssUsed) {
  const id = escapeHtml(c.id);
  const tabs = [
    { key: "preview", label: "Preview" },
    { key: "code", label: "Code" }
  ];
  if (showCssUsed) tabs.push({ key: "cssused", label: "Custom CSS used" });

  return (
    "<div class='tablist' role='tablist' aria-label='" + escapeHtml(c.title) + " views'>" +
    tabs.map(function (t, i) {
      const selected = i === 0;
      return (
        "<button type='button' role='tab' class='tab-btn' id='tab-" + t.key + "-" + id + "'" +
        " aria-controls='" + t.key + "-" + id + "'" +
        " aria-selected='" + selected + "' tabindex='" + (selected ? "0" : "-1") + "'" +
        " data-pane='" + t.key + "-" + id + "'>" + t.label + "</button>"
      );
    }).join("") +
    "</div>"
  );
}

function renderWidthSwitch(c) {
  return (
    "<div class='width-switch' role='group' aria-label='Preview width' data-for='" + escapeHtml(c.id) + "'>" +
    PREVIEW_WIDTHS.map(function (w, i) {
      return (
        "<button type='button' class='width-btn' data-width='" + w.key + "' aria-pressed='" + (i === 0) + "'" +
        " title='" + w.title + "' aria-label='" + w.title + "'>" + w.label + "</button>"
      );
    }).join("") +
    "</div>"
  );
}

function renderCodePane(paneId, labelledBy, isTab, active, code, lang, ariaLabel) {
  const langKey = lang || "html";
  const lines = countLines(code);
  return (
    "<div class='pane pane-code' id='" + paneId + "'" +
    (isTab ? " role='tabpanel' aria-labelledby='" + labelledBy + "'" : "") +
    (active ? "" : " hidden") + ">" +
    "<div class='code-pane'>" +
    "<div class='code-meta'><span>" + escapeHtml(LANG_LABELS[langKey] || langKey.toUpperCase()) + "</span>" +
    "<span>" + lines + (lines === 1 ? " line" : " lines") + "</span></div>" +
    "<pre tabindex='0' aria-label='" + escapeHtml(ariaLabel) + "'><code class='language-" + escapeHtml(langKey) + "'>" +
    escapeHtml(code) + "</code></pre>" +
    "</div></div>"
  );
}

function renderComponent(c) {
  const id = escapeHtml(c.id);
  const title = escapeHtml(c.title);
  const previewHeight = c.tall ? (c.extraheight || 460) : (c.extraheight || 300);

  // view: "both" (default) shows Preview + Code tabs; "preview"/"code"
  // renders only that one pane, with no tab-switcher (nothing to switch).
  const showPreview = c.view !== "code";
  const showCode = c.view !== "preview";
  const showTabs = showPreview && showCode;

  // "Custom CSS used" is a third tab, only offered alongside a real
  // Preview/Code pair — it documents which base-library CSS the markup uses.
  const showCssUsed = showTabs && !!c.cssUsed;

  let panes = "";
  if (showPreview) {
    panes +=
      "<div class='pane pane-preview' id='preview-" + id + "'" +
      (showTabs ? " role='tabpanel' aria-labelledby='tab-preview-" + id + "'" : "") + ">" +
      "<div class='preview-pane'><div class='preview-stage'>" +
      "<iframe id='frame-" + id + "' data-preview='" + id + "' title='Live preview: " + title + "'" +
      " height='" + escapeHtml(previewHeight) + "' style='height:" + escapeHtml(previewHeight) + "px'></iframe>" +
      "</div></div></div>";
  }
  if (showCode) {
    panes += renderCodePane(
      "code-" + id, "tab-code-" + id, showTabs, !showPreview,
      c.code, c.lang, c.title + " source code"
    );
  }
  if (showCssUsed) {
    panes += renderCodePane(
      "cssused-" + id, "tab-cssused-" + id, true, false,
      c.cssUsed, "css", c.title + " custom CSS used"
    );
  }

  let toolbarStart;
  if (showTabs) toolbarStart = renderTabs(c, showCssUsed);
  else toolbarStart = "<span class='view-label'>" + (showPreview ? "Preview" : "Code") + "</span>";

  const toolbarEnd =
    (showPreview ? renderWidthSwitch(c) : "") +
    // Preview-only components have no code view, so no copy action.
    (showCode
      ? "<button type='button' class='copy-btn' data-copy='" + id + "'>" +
        "<span class='copy-icon'>" + ICONS.copy + "</span>" +
        "<span class='copy-label'>Copy code</span></button>"
      : "");

  const note = c.note
    ? "<div class='component-note'>" + ICONS.info +
      "<p><strong class='note-label'>Note</strong> " + escapeHtml(c.note) + "</p></div>"
    : "";

  return (
    "<article class='component' id='" + id + "' tabindex='-1' aria-labelledby='" + id + "-title'>" +
    "<header class='component-head'>" +
    "<div class='component-titlebar'>" +
    "<h3 class='component-title' id='" + id + "-title' data-text='" + title + "'>" + title + "</h3>" +
    "<button type='button' class='icon-btn permalink-btn' data-permalink='" + id + "'" +
    " aria-label='Copy link to " + title + "' title='Copy link to this component'>" + ICONS.link + "</button>" +
    "</div>" +
    "<p class='component-desc'>" + escapeHtml(c.description) + "</p>" +
    note +
    "</header>" +
    "<div class='component-toolbar'>" +
    "<div class='toolbar-start'>" + toolbarStart + "</div>" +
    "<div class='toolbar-end'>" + toolbarEnd + "</div>" +
    "</div>" +
    "<div class='component-body'>" + panes + "</div>" +
    "</article>"
  );
}

function renderComponentList(byCategory) {
  const listEl = document.getElementById("componentList");
  let html = "";
  orderedCategories(byCategory).forEach(function (cat) {
    const items = byCategory[cat];
    const catSlug = escapeHtml(slug(cat));
    html +=
      "<section class='cat-section' data-cat='" + catSlug + "' aria-labelledby='cat-" + catSlug + "'>" +
      "<h2 class='category-heading' id='cat-" + catSlug + "' tabindex='-1'>" + escapeHtml(cat) +
      " <span class='cat-count' data-total='" + items.length + "'>" + items.length + "</span></h2>";
    items.forEach(function (c) { html += renderComponent(c); });
    html += "</section>";
  });
  listEl.innerHTML = html;
}

/**
 * Syntax-highlight one code block, once. Called lazily the first time a
 * code pane is scrolled near or switched to (see interactions.js), so the
 * ~65 blocks aren't all highlighted on page load.
 */
function highlightBlock(codeEl) {
  if (!codeEl || codeEl.getAttribute("data-highlighted") === "yes") return;
  if (typeof hljs === "undefined" || !hljs.highlightElement) return;
  try {
    hljs.highlightElement(codeEl);
  } catch (err) {
    // Unhighlighted code is still correct, readable and copyable.
  }
  codeEl.setAttribute("data-highlighted", "yes");
}
