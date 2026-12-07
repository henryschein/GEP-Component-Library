/**
 * interactions.js
 * ------------------------------------------------------------------
 * All behaviour for the library, wired with delegated listeners (one per
 * event type, not one per component):
 *
 *   - Preview / Code / CSS-used tabs (ARIA tabs pattern, arrow keys)
 *   - Preview width switch (real iframe width, not a CSS scale)
 *   - Copy code + copy permalink, with verified success/failure feedback
 *   - Search: multi-word, cached index, counts, highlights, empty state
 *   - Sidebar: collapsible groups, scrollspy, mobile drawer
 *   - Keyboard shortcuts (/ and Ctrl/Cmd+K), deep links, back to top
 *
 * Assumes render.js has already built the DOM and preview.js is loaded.
 * ------------------------------------------------------------------
 */

const APP = {
  observePane: null,      // set by initLazy(): observe a newly shown pane
  searchIndex: [],        // [{ id, text, article, navItem }]
  query: "",
  announceTimer: null
};

function reducedMotion() {
  return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

function findComponent(id) {
  return COMPONENTS.find(function (c) { return c.id === id; });
}

/* ---------- Live announcements ---------- */

function announce(message, delay) {
  const region = document.getElementById("liveRegion");
  if (!region) return;
  clearTimeout(APP.announceTimer);
  APP.announceTimer = setTimeout(function () {
    // Clearing first makes screen readers repeat identical messages.
    region.textContent = "";
    setTimeout(function () { region.textContent = message; }, 30);
  }, delay || 0);
}

/* ---------- Header height → sticky offsets ---------- */

function initHeaderOffset() {
  const header = document.getElementById("top");
  function update() {
    document.documentElement.style.setProperty("--header-h", header.offsetHeight + "px");
  }
  update();
  if ("ResizeObserver" in window) new ResizeObserver(update).observe(header);
  else window.addEventListener("resize", update);
}

/* ---------- Lazy previews + deferred highlighting ---------- */

function activatePane(pane) {
  if (!pane) return;
  const frame = pane.querySelector("iframe[data-preview]");
  if (frame) loadPreview(frame);
  const code = pane.querySelector("code");
  if (code) highlightBlock(code);
}

function initLazy() {
  APP.observePane = initLazyPanes(function (el) {
    if (el.tagName === "IFRAME") loadPreview(el);
    else highlightBlock(el);
  });
}

/* ---------- Tabs ---------- */

function selectTab(tab, focus) {
  const list = tab.closest("[role='tablist']");
  const article = tab.closest(".component");
  list.querySelectorAll("[role='tab']").forEach(function (t) {
    const on = t === tab;
    t.setAttribute("aria-selected", String(on));
    t.tabIndex = on ? 0 : -1;
    const pane = document.getElementById(t.getAttribute("aria-controls"));
    if (pane) pane.hidden = !on;
  });
  if (focus) tab.focus();

  const pane = document.getElementById(tab.getAttribute("aria-controls"));
  activatePane(pane);

  // The width switch only applies to the preview; copy follows the tab.
  const isPreview = pane && pane.classList.contains("pane-preview");
  const widthSwitch = article.querySelector(".width-switch");
  if (widthSwitch) widthSwitch.hidden = !isPreview;
  const copyBtn = article.querySelector(".copy-btn");
  if (copyBtn && !copyBtn.classList.contains("is-busy")) {
    copyBtn.querySelector(".copy-label").textContent = copyLabelFor(article);
  }
}

function copyLabelFor(article) {
  const cssPane = article.querySelector(".pane[id^='cssused-']");
  return cssPane && !cssPane.hidden ? "Copy CSS" : "Copy code";
}

function initTabs() {
  document.addEventListener("click", function (e) {
    const tab = e.target.closest("[role='tab']");
    if (tab) selectTab(tab, false);
  });

  document.addEventListener("keydown", function (e) {
    const tab = e.target.closest && e.target.closest("[role='tab']");
    if (!tab) return;
    const tabs = Array.prototype.slice.call(tab.closest("[role='tablist']").querySelectorAll("[role='tab']"));
    const i = tabs.indexOf(tab);
    let next = null;
    if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
    else if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
    else if (e.key === "Home") next = tabs[0];
    else if (e.key === "End") next = tabs[tabs.length - 1];
    if (!next) return;
    e.preventDefault();
    selectTab(next, true);
  });
}

/* ---------- Preview width ---------- */

function initWidthSwitch() {
  document.addEventListener("click", function (e) {
    const btn = e.target.closest(".width-btn");
    if (!btn) return;
    const group = btn.closest(".width-switch");
    const frame = document.getElementById("frame-" + group.getAttribute("data-for"));
    const key = btn.getAttribute("data-width");
    const width = PREVIEW_WIDTHS.find(function (w) { return w.key === key; });
    group.querySelectorAll(".width-btn").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b === btn));
    });
    if (!frame || !width) return;
    frame.style.width = width.px ? width.px + "px" : "";
    frame.closest(".preview-stage").classList.toggle("is-constrained", !!width.px);
  });
}

/* ---------- Clipboard ---------- */

function legacyCopy(text) {
  const active = document.activeElement;
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.top = "0";
  ta.style.left = "0";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
  document.body.removeChild(ta);
  if (active && active.focus) active.focus({ preventScroll: true });
  return ok;
}

/** Resolves true only if the text really reached the clipboard. */
function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext !== false) {
    return navigator.clipboard.writeText(text).then(
      function () { return true; },
      function () { return legacyCopy(text); }
    );
  }
  return Promise.resolve(legacyCopy(text));
}

const FEEDBACK_MS = 2000;

function showCopyFeedback(btn, ok) {
  const label = btn.querySelector(".copy-label");
  const icon = btn.querySelector(".copy-icon");
  clearTimeout(btn._feedbackTimer);
  btn.classList.add("is-busy");
  btn.classList.toggle("is-copied", ok);
  btn.classList.toggle("is-failed", !ok);
  icon.innerHTML = ok ? ICONS.check : ICONS.alert;
  label.textContent = ok ? "Copied" : "Copy failed";
  btn._feedbackTimer = setTimeout(function () {
    btn.classList.remove("is-busy", "is-copied", "is-failed");
    icon.innerHTML = ICONS.copy;
    label.textContent = copyLabelFor(btn.closest(".component"));
  }, FEEDBACK_MS);
}

function initCopyButtons() {
  document.addEventListener("click", function (e) {
    const btn = e.target.closest(".copy-btn");
    if (!btn) return;
    const comp = findComponent(btn.getAttribute("data-copy"));
    if (!comp) return;

    // Copy the source behind whichever tab is showing — always the
    // original text from data.js, never highlighted DOM or preview markup.
    const article = btn.closest(".component");
    const cssPane = article.querySelector(".pane[id^='cssused-']");
    const isCssUsed = !!cssPane && !cssPane.hidden;
    const text = isCssUsed ? comp.cssUsed : comp.code;
    const what = isCssUsed ? "custom CSS" : "source code";

    copyText(text).then(function (ok) {
      showCopyFeedback(btn, ok);
      announce(ok
        ? "Copied " + comp.title + " " + what + " to the clipboard."
        : "Copy failed. Open the Code tab and select the code manually.");
    });
  });
}

/* ---------- Permalinks ---------- */

function componentUrl(id) {
  return location.href.split("#")[0] + "#" + encodeURIComponent(id);
}

function initPermalinks() {
  document.addEventListener("click", function (e) {
    const btn = e.target.closest(".permalink-btn");
    if (!btn) return;
    const id = btn.getAttribute("data-permalink");
    const comp = findComponent(id);
    if (history.replaceState) {
      try { history.replaceState(null, "", "#" + encodeURIComponent(id)); } catch (err) { /* file:// in some browsers */ }
    }
    copyText(componentUrl(id)).then(function (ok) {
      btn.classList.toggle("is-copied", ok);
      btn.classList.toggle("is-failed", !ok);
      btn.setAttribute("title", ok ? "Link copied" : "Couldn't copy link");
      clearTimeout(btn._feedbackTimer);
      btn._feedbackTimer = setTimeout(function () {
        btn.classList.remove("is-copied", "is-failed");
        btn.setAttribute("title", "Copy link to this component");
      }, FEEDBACK_MS);
      announce(ok
        ? "Link to " + (comp ? comp.title : id) + " copied."
        : "Couldn't copy the link. It's now in the address bar.");
    });
  });
}

/* ---------- Search ---------- */

function buildSearchIndex() {
  APP.searchIndex = COMPONENTS.map(function (c) {
    return {
      id: c.id,
      text: [c.title, c.description, c.category, c.id, c.note || "", c.lang || "html"].join(" \u0001 ").toLowerCase(),
      article: document.getElementById(c.id),
      navItem: document.querySelector(".nav-item[data-id='" + CSS.escape(c.id) + "']")
    };
  });
}

function tokenize(q) {
  return q.toLowerCase().split(/\s+/).filter(Boolean);
}

/** Escaped HTML for `text` with each token wrapped in <mark>. */
function markMatches(text, tokens) {
  if (!tokens.length) return escapeHtml(text);
  const lower = text.toLowerCase();
  const hits = [];
  tokens.forEach(function (t) {
    let from = 0;
    let at;
    while ((at = lower.indexOf(t, from)) !== -1) {
      hits.push([at, at + t.length]);
      from = at + t.length;
    }
  });
  if (!hits.length) return escapeHtml(text);
  hits.sort(function (a, b) { return a[0] - b[0]; });
  const merged = [hits[0]];
  hits.slice(1).forEach(function (h) {
    const last = merged[merged.length - 1];
    if (h[0] <= last[1]) last[1] = Math.max(last[1], h[1]);
    else merged.push(h);
  });
  let out = "";
  let pos = 0;
  merged.forEach(function (h) {
    out += escapeHtml(text.slice(pos, h[0])) + "<mark>" + escapeHtml(text.slice(h[0], h[1])) + "</mark>";
    pos = h[1];
  });
  return out + escapeHtml(text.slice(pos));
}

function applySearch(rawQuery) {
  const query = rawQuery.trim();
  const tokens = tokenize(query);
  APP.query = query;
  let shown = 0;

  APP.searchIndex.forEach(function (entry) {
    const match = tokens.every(function (t) { return entry.text.indexOf(t) !== -1; });
    if (match) shown++;
    if (entry.article) {
      entry.article.hidden = !match;
      const titleEl = entry.article.querySelector(".component-title");
      titleEl.innerHTML = markMatches(titleEl.getAttribute("data-text"), tokens);
    }
    if (entry.navItem) {
      entry.navItem.hidden = !match;
      const navTitle = entry.navItem.querySelector(".nav-title");
      navTitle.innerHTML = markMatches(navTitle.getAttribute("data-text"), tokens);
    }
  });

  // Category sections and nav groups: hide when empty, show live counts.
  document.querySelectorAll(".cat-section").forEach(function (sec) {
    const visible = sec.querySelectorAll(".component:not([hidden])").length;
    sec.hidden = visible === 0;
    const count = sec.querySelector(".cat-count");
    count.textContent = tokens.length ? visible + " of " + count.getAttribute("data-total") : count.getAttribute("data-total");
  });
  document.querySelectorAll(".nav-group").forEach(function (group) {
    const visible = group.querySelectorAll(".nav-item:not([hidden])").length;
    group.hidden = visible === 0;
    const count = group.querySelector(".nav-count");
    count.textContent = tokens.length ? String(visible) : count.getAttribute("data-total");
    if (tokens.length && visible) setGroupOpen(group, true);
  });

  const total = COMPONENTS.length;
  const bar = document.getElementById("resultsBar");
  const empty = document.getElementById("emptyState");
  document.getElementById("searchClear").hidden = !query;
  document.querySelector(".search").classList.toggle("has-value", !!query);

  if (tokens.length) {
    bar.hidden = false;
    document.getElementById("resultsText").innerHTML =
      "<strong>" + shown + "</strong> of " + total + " components match <q>" + escapeHtml(query) + "</q>";
  } else {
    bar.hidden = true;
  }
  empty.hidden = shown !== 0;
  if (shown === 0) document.getElementById("emptyQuery").textContent = query;

  // Newly revealed code blocks still need their deferred highlighting.
  if (APP.observePane) {
    document.querySelectorAll(".component:not([hidden]) .pane-code:not([hidden]) code:not([data-highlighted])")
      .forEach(function (el) { APP.observePane(el); });
  }

  if (tokens.length) {
    announce(shown === 0
      ? "No components match " + query + "."
      : shown + (shown === 1 ? " component matches " : " components match ") + query + ".", 450);
  }
  scheduleScrollSpy();
}

function clearSearch(focusBox) {
  const box = document.getElementById("searchBox");
  if (!box.value && !APP.query) return;
  box.value = "";
  applySearch("");
  announce("Search cleared. Showing all " + COMPONENTS.length + " components.");
  if (focusBox) box.focus();
}

function initSearch() {
  const box = document.getElementById("searchBox");
  const list = document.getElementById("componentList");
  buildSearchIndex();

  let frame = 0;
  box.addEventListener("input", function () {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(function () {
      const hadQuery = !!APP.query;
      applySearch(box.value);
      // Keep the results in view if the user typed while scrolled deep
      // into the page (filtering would otherwise leave them stranded).
      if (APP.query && !hadQuery) {
        const top = list.getBoundingClientRect().top + window.scrollY -
          (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 0) - 120;
        if (window.scrollY > top) window.scrollTo(0, Math.max(0, top));
      }
    });
  });

  box.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (box.value) { e.preventDefault(); clearSearch(true); }
      else box.blur();
    }
  });

  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-action='clear-search']")) clearSearch(true);
  });

  // A browser that restores form state on reload restores the query too.
  if (box.value) applySearch(box.value);
}

/* ---------- Keyboard shortcuts ---------- */

function isEditable(el) {
  if (!el) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag === "INPUT") {
    const type = (el.type || "text").toLowerCase();
    return ["button", "checkbox", "radio", "submit", "reset", "range", "color", "file", "image"].indexOf(type) === -1;
  }
  return false;
}

function initShortcuts() {
  const box = document.getElementById("searchBox");
  document.addEventListener("keydown", function (e) {
    if (e.defaultPrevented || isEditable(e.target)) return;
    const slash = e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey;
    const cmdK = (e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey;
    if (!slash && !cmdK) return;
    e.preventDefault();
    if (document.body.classList.contains("nav-open")) closeDrawer(false);
    box.focus();
    box.select();
  });
}

/* ---------- Sidebar groups ---------- */

function setGroupOpen(group, open) {
  const btn = group.querySelector(".nav-cat");
  const list = group.querySelector(".nav-list");
  btn.setAttribute("aria-expanded", String(open));
  list.hidden = !open;
  group.classList.toggle("is-collapsed", !open);
}

function initSidebarGroups() {
  document.getElementById("sidebarNav").addEventListener("click", function (e) {
    const btn = e.target.closest(".nav-cat");
    if (!btn) return;
    const group = btn.closest(".nav-group");
    setGroupOpen(group, btn.getAttribute("aria-expanded") !== "true");
  });
}

/* ---------- Scrollspy ---------- */

let spyFrame = 0;
let spyActiveId = null;

function scheduleScrollSpy() {
  if (spyFrame) return;
  spyFrame = requestAnimationFrame(runScrollSpy);
}

function runScrollSpy() {
  spyFrame = 0;
  const offset = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 64) + 32;

  // Reads first (no writes in this loop): the last visible component whose
  // top has scrolled past the header line is the current one.
  let currentId = null;
  const articles = document.querySelectorAll(".component:not([hidden])");
  for (let i = 0; i < articles.length; i++) {
    if (articles[i].getBoundingClientRect().top - offset <= 0) currentId = articles[i].id;
    else break;
  }
  if (!currentId && articles.length) currentId = articles[0].id;

  document.getElementById("backToTop").classList.toggle("is-visible", window.scrollY > 600);

  if (currentId === spyActiveId) return;
  spyActiveId = currentId;

  const nav = document.getElementById("sidebarNav");
  const prev = nav.querySelector(".nav-link[aria-current]");
  if (prev) prev.removeAttribute("aria-current");
  if (!currentId) return;
  const link = nav.querySelector(".nav-link[data-target='" + CSS.escape(currentId) + "']");
  if (!link) return;
  link.setAttribute("aria-current", "location");

  const group = link.closest(".nav-group");
  if (group && group.classList.contains("is-collapsed")) setGroupOpen(group, true);

  // Keep the active link visible inside the sidebar's own scroll area
  // without scrolling the page.
  const scroller = document.getElementById("sidebarScroll");
  const linkTop = link.offsetTop;
  const pad = 48;
  if (linkTop < scroller.scrollTop + pad) scroller.scrollTop = Math.max(0, linkTop - pad);
  else if (linkTop + link.offsetHeight > scroller.scrollTop + scroller.clientHeight - pad) {
    scroller.scrollTop = linkTop + link.offsetHeight - scroller.clientHeight + pad;
  }
}

function initScrollSpy() {
  window.addEventListener("scroll", scheduleScrollSpy, { passive: true });
  window.addEventListener("resize", scheduleScrollSpy, { passive: true });
  scheduleScrollSpy();
}

/* ---------- Mobile drawer ---------- */

const DRAWER_QUERY = "(max-width: 960px)";

function isDrawerMode() {
  return !!(window.matchMedia && window.matchMedia(DRAWER_QUERY).matches);
}

function setInert(el, on) {
  if (!el) return;
  if (on) el.setAttribute("inert", "");
  else el.removeAttribute("inert");
}

function openDrawer() {
  const toggle = document.getElementById("navToggle");
  document.body.classList.add("nav-open");
  toggle.setAttribute("aria-expanded", "true");
  document.getElementById("navScrim").hidden = false;
  setInert(document.getElementById("main"), true);
  setInert(document.querySelector(".topbar-main"), true);
  const current = document.querySelector("#sidebarNav .nav-link[aria-current]");
  (current || document.getElementById("navClose")).focus();
}

function closeDrawer(restoreFocus) {
  if (!document.body.classList.contains("nav-open")) return;
  const toggle = document.getElementById("navToggle");
  document.body.classList.remove("nav-open");
  toggle.setAttribute("aria-expanded", "false");
  document.getElementById("navScrim").hidden = true;
  setInert(document.getElementById("main"), false);
  setInert(document.querySelector(".topbar-main"), false);
  if (restoreFocus) toggle.focus();
}

function initDrawer() {
  const toggle = document.getElementById("navToggle");
  const sidebar = document.getElementById("sidebar");

  toggle.addEventListener("click", function () {
    if (document.body.classList.contains("nav-open")) closeDrawer(true);
    else openDrawer();
  });
  document.getElementById("navClose").addEventListener("click", function () { closeDrawer(true); });
  document.getElementById("navScrim").addEventListener("click", function () { closeDrawer(true); });

  // Choosing a component closes the drawer; the browser then follows the link.
  sidebar.addEventListener("click", function (e) {
    if (e.target.closest(".nav-link") && isDrawerMode()) closeDrawer(false);
  });

  document.addEventListener("keydown", function (e) {
    if (!document.body.classList.contains("nav-open")) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeDrawer(true);
      return;
    }
    if (e.key !== "Tab") return;
    // Keep Tab inside the open drawer (and its toggle).
    const focusables = Array.prototype.filter.call(
      sidebar.querySelectorAll("a[href], button:not([disabled])"),
      function (el) { return el.offsetParent !== null; }
    );
    focusables.unshift(toggle);
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  if (window.matchMedia) {
    const mq = window.matchMedia(DRAWER_QUERY);
    const onChange = function () { if (!mq.matches) closeDrawer(false); };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }
}

/* ---------- Deep links ---------- */

function goToHash(smooth) {
  let id = "";
  try { id = decodeURIComponent(location.hash.slice(1)); } catch (err) { id = location.hash.slice(1); }
  if (!id) return;
  const target = document.getElementById(id);
  if (!target || !target.closest("#componentList")) return;

  // A link to a component hidden by the current search clears the search.
  if (target.hidden || (target.closest(".cat-section") && target.closest(".cat-section").hidden)) {
    document.getElementById("searchBox").value = "";
    applySearch("");
  }
  target.scrollIntoView({ behavior: smooth && !reducedMotion() ? "smooth" : "auto", block: "start" });
  if (target.focus) target.focus({ preventScroll: true });
}

function initDeepLinks() {
  window.addEventListener("hashchange", function () { goToHash(false); });
  // Content is rendered by script, after the browser's own anchor jump, so
  // the initial hash is resolved here.
  if (location.hash) requestAnimationFrame(function () { goToHash(false); });
}

/* ---------- Back to top ---------- */

function initBackToTop() {
  document.getElementById("backToTop").addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" });
    const h1 = document.getElementById("pageTitle");
    if (h1) h1.focus({ preventScroll: true });
  });
}

/* ---------- Optional brand logo ---------- */

/**
 * The Henry Schein logo is shown only if an approved file exists at the
 * slot's data-logo-src (see README). Probing with an Image keeps a missing
 * file from ever rendering as a broken image, and works under file://.
 */
function initBrandLogo() {
  const slot = document.getElementById("brandLogo");
  if (!slot) return;
  const src = slot.getAttribute("data-logo-src");
  const img = new Image();
  img.onload = function () {
    img.alt = "Henry Schein";
    img.className = "brand-logo-img";
    slot.appendChild(img);
    slot.hidden = false;
    document.querySelector(".brand").classList.add("has-logo");
  };
  img.src = src;
}

/* ---------- Stats in the intro ---------- */

function renderStats(byCategory) {
  const el = document.getElementById("libraryStats");
  if (!el) return;
  const cats = orderedCategories(byCategory).length;
  el.innerHTML =
    "<li><strong>" + COMPONENTS.length + "</strong> components</li>" +
    "<li><strong>" + cats + "</strong> categories</li>" +
    "<li>Bootstrap <strong>4.6.1</strong> + jQuery + Popper</li>";
}
