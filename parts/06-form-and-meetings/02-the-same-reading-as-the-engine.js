/* PART of index.html. */
(function (root) {
  "use strict";
  var REQUIRED = 10;
  function parseCount(raw) {
    if (raw == null) return 0;
    /* the same reading as the engine: whole numbers with a comma, a semicolon or a space between them */
    return String(raw).split(/[,;\s]+/).filter(function (x) { return /^\d+$/.test(x); }).length;
  }
  /* what the engine would refuse: a word, a sign, a broken number, or more numbers than it reads */
  function badCount(raw, req) { var p = String(raw == null ? "" : raw).split(/[,;\s]+/).filter(Boolean); return p.length > req || p.some(function (x) { return !/^\d+$/.test(x); }); }
  function updateLabels() {
    var doc = root.document; if (!doc || !doc.querySelectorAll) return 0;
    var nodes = doc.querySelectorAll(".last5-label-note[data-count-for]"), updated = 0;
    for (var i = 0; i < nodes.length; i++) {
      var span = nodes[i], input = doc.getElementById(span.getAttribute("data-count-for"));
      if (!input) continue;
      var n = parseCount(input.value);
      var req = parseInt(span.getAttribute("data-required"), 10) || REQUIRED;
      /* two teams do not meet ten times in every league: a shorter list of meetings is no fault */
      var h2h = /H2H$/.test(span.getAttribute("data-count-for"));
      var label = h2h ? n + "/" + req + " USED" : badCount(input.value, req) ? n + "/" + req + " CHECK THE NUMBERS" : n >= req ? (n + "/" + req + " VERIFIED") : (n + "/" + req + " INCOMPLETE");
      /* Design: a box never calls the games of an earlier season verified: it says how many are of this one */
      /* LOCKED NOTE #13: chosen by the owner, see LOCKED-NOTES.md. */
      var own = !h2h && root.GamesUsed && !badCount(input.value, req) && root.GamesUsed.label(input.id, n, req); if (own) label = own;
      var short = !own && !h2h && n > 0 && n < req && !badCount(input.value, req);
      if (span.textContent !== label) {
        if (short) span.innerHTML = '<span class="l10-count-short">' + n + '</span>/' + req + ' INCOMPLETE';
        else span.textContent = label;
        updated++;
      }
    }
    return updated;
  }
  function updateAll() { try { updateLabels(); } catch (_e1) {} }
  root.bzUpdateSampleCountLabels = updateLabels;
  if (root.document && root.document.addEventListener) {
    root.document.addEventListener("input", updateAll, true);
    root.document.addEventListener("change", updateAll, true);
    setInterval(function () { if (!document.hidden) updateAll(); }, 1500);
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", updateAll); else updateAll();
  }
})(window);
