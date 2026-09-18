/**
 * interactions.js
 * ------------------------------------------------------------------
 * All event wiring for the component library: Preview/Code tab
 * switching, copy-to-clipboard, sidebar scrollspy, and live search.
 * Assumes render.js has already built the DOM.
 * ------------------------------------------------------------------
 */

function initTabs() {
  document.addEventListener("click", function (e) {
    const btn = e.target.closest(".tab-btn");
    if (!btn) return;
    const section = btn.closest(".component");
    section.querySelectorAll(".tab-btn").forEach(function (b) { b.classList.remove("active"); });
    section.querySelectorAll(".pane").forEach(function (p) { p.classList.remove("active"); });
    btn.classList.add("active");
    document.getElementById(btn.getAttribute("data-pane")).classList.add("active");
  });
}

function initCopyButtons() {
  document.addEventListener("click", function (e) {
    const btn = e.target.closest(".copy-btn");
    if (!btn) return;
    const id = btn.getAttribute("data-copy");
    const comp = COMPONENTS.find(function (c) { return c.id === id; });
    if (!comp) return;

    // Copy whichever tab is currently active: the "CSS used" tab copies
    // comp.cssUsed instead of the component's HTML/CSS source.
    const section = btn.closest(".component");
    const activePane = section && section.querySelector(".pane.active");
    const isCssUsed = !!activePane && activePane.id.indexOf("cssused-") === 0;
    const textToCopy = isCssUsed ? comp.cssUsed : comp.code;

    const finish = function (ok) {
      const original = "Copy code";
      btn.textContent = ok ? "Copied!" : "Copy failed";
      btn.classList.toggle("copied", ok);
      setTimeout(function () {
        btn.textContent = original;
        btn.classList.remove("copied");
      }, 1600);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(textToCopy).then(
        function () { finish(true); },
        function () { finish(false); }
      );
    } else {
      try {
        const ta = document.createElement("textarea");
        ta.value = textToCopy;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        finish(true);
      } catch (err) {
        finish(false);
      }
    }
  });
}

/**
 * Opens exactly one sidebar accordion group (the rest collapse), updating
 * both the .collapsed class and the toggle button's aria-expanded state.
 */
function setActiveSidebarGroup(sidebarEl, activeGroup) {
  sidebarEl.querySelectorAll(".sidebar-group").forEach(function (group) {
    const open = group === activeGroup;
    group.classList.toggle("collapsed", !open);
    const toggle = group.querySelector(".sidebar-cat-toggle");
    if (toggle) toggle.setAttribute("aria-expanded", String(open));
  });
}

function initSidebarAccordion() {
  const sidebarEl = document.getElementById("sidebar");
  sidebarEl.addEventListener("click", function (e) {
    const btn = e.target.closest(".sidebar-cat-toggle");
    if (!btn) return;
    const group = btn.closest(".sidebar-group");
    const wasCollapsed = group.classList.contains("collapsed");
    // Clicking the already-open group just closes it; clicking a closed
    // group opens it and closes the rest (single-open accordion).
    if (wasCollapsed) {
      setActiveSidebarGroup(sidebarEl, group);
    } else {
      group.classList.add("collapsed");
      btn.setAttribute("aria-expanded", "false");
    }
  });
}

function initScrollSpy() {
  const sidebarEl = document.getElementById("sidebar");
  const backBtn = document.getElementById("backToTop");
  const sections = COMPONENTS.map(function (c) { return document.getElementById(c.id); }).filter(Boolean);
  const links = {};
  sidebarEl.querySelectorAll("a").forEach(function (a) {
    links[a.getAttribute("data-target")] = a;
  });

  function onScroll() {
    let best = null;
    let bestTop = -Infinity;
    sections.forEach(function (sec) {
      const top = sec.getBoundingClientRect().top;
      if (top <= 90 && top > bestTop) {
        bestTop = top;
        best = sec;
      }
    });
    Object.values(links).forEach(function (a) { a.classList.remove("active"); });
    if (best && links[best.id]) {
      const activeLink = links[best.id];
      activeLink.classList.add("active");
      // Keep the accordion in sync with scroll position so the active
      // link is never hidden inside a collapsed group.
      const group = activeLink.closest(".sidebar-group");
      if (group && group.classList.contains("collapsed")) {
        setActiveSidebarGroup(sidebarEl, group);
      }
    }

    backBtn.classList.toggle("show", window.scrollY > 500);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

function initSearch() {
  const searchBox = document.getElementById("searchBox");
  const emptyEl = document.getElementById("emptyState");

  searchBox.addEventListener("input", function () {
    const q = searchBox.value.trim().toLowerCase();
    let anyVisible = false;

    document.querySelectorAll(".component").forEach(function (sec) {
      const match = !q ||
        sec.getAttribute("data-title").indexOf(q) !== -1 ||
        sec.getAttribute("data-desc").indexOf(q) !== -1;
      sec.style.display = match ? "" : "none";
      if (match) anyVisible = true;
    });

    document.querySelectorAll(".category-heading").forEach(function (h) {
      // Hide a category heading if every component under it (until the next
      // heading) is currently hidden.
      let el = h.nextElementSibling;
      let hasVisible = false;
      while (el && !el.classList.contains("category-heading")) {
        if (el.classList.contains("component") && el.style.display !== "none") hasVisible = true;
        el = el.nextElementSibling;
      }
      h.style.display = hasVisible ? "" : "none";
    });

    emptyEl.style.display = anyVisible ? "none" : "";
  });
}
