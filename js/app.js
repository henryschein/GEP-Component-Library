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
  populateIframes();
  highlightCode();

  initTabs();
  initCopyButtons();
  initSidebarAccordion();
  initScrollSpy();
  initSearch();
});
