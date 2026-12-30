/* PART of index.html. */

(function () {
  "use strict";
  if (typeof window.installResultsView !== "function") return;
  /* Design: Results read "label : value". */
  function actualText(p, A, B) {
    var k = String(p.marketKey || ""), a = Number(p.actual), sc = String(p.score || "");
    if (p.actual == null || typeof p.actual === "boolean" || String(p.actual).trim() === "" || !Number.isFinite(a)) return "";
    if (k === "h1") return "First 5 innings : " + a;
    if (k === "tth") return A + " runs : " + a;
    if (k === "tta") return B + " runs : " + a;
    if (k === "hcp" || k === "ml") return (a > 0 ? A + " won by " + a : a < 0 ? B + " won by " + (-a) : "Tied") + " : " + (sc || (a > 0 ? "+" : "") + a);
    return "Total runs : " + a;
  }
  function winPct(p) { var w = Number(p.noHistory === true && p.probAdj != null && p.probAdj !== "" ? p.probAdj : p.prob); return Number.isFinite(w) && w > 0 && w <= 1 ? w : null; }
  function rows() {
    var list = (typeof g_tracker !== "undefined" && g_tracker && Array.isArray(g_tracker.picks)) ? g_tracker.picks : [];
    return list.filter(function (p) {
      var st = String((p && p.resultStatus) || "pending").toLowerCase();
      return p && p.nowOff !== true && !p.lean && st !== "superseded" && st.indexOf("lean") !== 0 && !/^\s*(NO PLAY|NAN)?\s*$/i.test(String(p.pick || ""));
    }).map(function (p) {
      var A = p.homeTeam || "Home team", B = p.awayTeam || "Away team";
      var st = String(p.resultStatus || "pending").toLowerCase();
      var lv = null; try { lv = st === "pending" && p.eventId && typeof g_liveGameStatus !== "undefined" ? g_liveGameStatus.get(String(p.eventId)) : null; } catch (_e) { lv = null; }
      var t = Number(p.eventDate) || Number(p.createdAt) || 0;
      var act = actualText(p, A, B);
      if (!act && lv) act = "Live :" + (Array.isArray(lv.score) ? " " + lv.score.join(" - ") : "");
      return {
        matchKey: String(p.eventId || (A + "|" + B + "|" + (Math.abs(Number(t) || 0) < 8e15 ? new Date(Number(t) || 0).toISOString().slice(0, 10) : ""))),
        t: t, league: String(p.leagueKey || p.league || ""), leagueLabel: String(p.league || p.leagueKey || "Other"),
        match: A + " vs " + B, pick: (p.market ? p.market + " · " : "") + bzTableText(p), actual: act,
        status: TableView.isVoid(p) ? "void" : /^(win|loss|push|void)$/.test(st) ? st : lv ? "live" : "pending",
        grade: p.grade, edge: p.edge, isLock: !!(window.bzOnePick && window.bzOnePick.locked(p)), win: winPct(p)
      };
    });
  }
  window.installResultsView({ storageKey: "bz_results_leagues_v1", rows: rows });
})();
