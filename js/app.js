/**
 * app.js
 * ------------------------------------------------------------------
 * Entry point. Loaded last, after data.js / preview.js / render.js /
 * interactions.js. Wires everything up once the DOM is ready.
 * ------------------------------------------------------------------
 */

document.addEventListener("DOMContentLoaded", function () {
  const byCategory = groupByCategory(COMPONENTS);

  renderSidebar(byCategory);
  renderComponentList(byCategory);
  renderStats(byCategory);

  initHeaderOffset();
  initBrandLogo();
  initLazy();          // previews + code highlighting load as they near view

  initTabs();
  initWidthSwitch();
  initCopyButtons();
  initPermalinks();
  initSidebarGroups();
  initDrawer();
  initSearch();
  initShortcuts();
  initScrollSpy();
  initBackToTop();
  initDeepLinks();
});
