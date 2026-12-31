/* PART of index.html. */
    });
  } catch (_e) {}
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") { hiddenAt = Date.now(); return; }
    if (document.visibilityState === "visible" && hiddenAt && Date.now() - hiddenAt >= HIDDEN_MS) { if (pendingReload && !held()) { pendingReload = false; if (reloadOnce()) return; } check("foreground"); }
  });
  window.addEventListener("pageshow", function (e) { if (e && e.persisted) check("pageshow"); });
  document.addEventListener("focusout", function () {
    if (pendingReload) setTimeout(function () { if (pendingReload && !held()) { pendingReload = false; reloadOnce(); } }, 1000);
  });
  window.__refreshOnOpen = { standalone: standalone, check: check, reloadOnce: reloadOnce, held: held };
  setTimeout(function () { check("open"); }, 800);
})();
/* REFRESH-ON-OPEN END */
