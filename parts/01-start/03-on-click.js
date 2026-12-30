/* PART of index.html. */
document.addEventListener("click", function (ev) {
  var t = ev.target && ev.target.closest ? ev.target : null; if (!t) return;
  if (t.closest("[data-bz-learn-refresh]")) { ev.preventDefault(); if (typeof bzLearnRefresh === "function") bzLearnRefresh(true); return; }
  var c = t.closest("[data-bz-learn-copy]");
  if (c) {
    ev.preventDefault();
    var panel = document.getElementById("trackerAnalyticsPanel"); if (!panel) return;
    panel.querySelectorAll("details.sec").forEach(function (d) { d.open = true; });
    var text = panel.innerText;
    var done = function () { c.textContent = "Copied ✓"; setTimeout(function () { c.textContent = "Copy entire Learning page"; }, 1500); };
    try { navigator.clipboard.writeText(text).then(done, function () { window.prompt("Copy the Learning page:", text); }); } catch (_e) { window.prompt("Copy the Learning page:", text); }
  }
});
