/* PART of index.html. */
(function () {
  var doc = document, root = doc.documentElement;
  function isStandalone() { try { return !!(window.navigator.standalone || (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches)); } catch (_e) { return false; } }
  function measureBottomGap() {
    var gap = 0;
    try { if (isStandalone()) { var portrait = window.innerHeight >= window.innerWidth, sw = window.screen.width, sh = window.screen.height, full = portrait ? Math.max(sw, sh) : Math.min(sw, sh); gap = Math.round(full - window.innerHeight); if (!(gap > 0 && gap <= 80)) gap = 0; } } catch (_e) { gap = 0; }
    root.style.setProperty("--bb-bottom-gap", gap + "px");
  }
  function measureTopRed() { try { if (!doc.body || doc.body.classList.contains("tracker-open")) return; var h = doc.querySelector(".app-header"); if (!h) return; var top = Math.max(0, Math.round(h.getBoundingClientRect().top + (window.pageYOffset || 0))); root.style.setProperty("--bb-top-red", top + 1 + "px"); } catch (_e) {} }
  function toggleTop() { try { var y = window.pageYOffset || (doc.scrollingElement && doc.scrollingElement.scrollTop) || 0; root.classList.toggle("bb-at-top", y <= 0); } catch (_e) {} }
  function all() { measureBottomGap(); measureTopRed(); toggleTop(); }
  function init() {
    all();
    window.addEventListener("resize", all); window.addEventListener("orientationchange", function () { setTimeout(all, 250); });
    window.addEventListener("pageshow", all); window.addEventListener("load", all); window.addEventListener("scroll", toggleTop, { passive: true });
    try { if (window.visualViewport) window.visualViewport.addEventListener("resize", all); } catch (_e) {}
    try { if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(all); } catch (_e) {}
    try {
      var tm = doc.getElementById("trackerModal");
      if (tm && typeof MutationObserver !== "undefined") new MutationObserver(measureBottomGap).observe(tm, { attributes: true, attributeFilter: ["class"] });
      if (typeof ResizeObserver !== "undefined") new ResizeObserver(measureTopRed).observe(doc.body);
    } catch (_e) {}
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init); else init();
})();
