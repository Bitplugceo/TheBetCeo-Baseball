/* PART of index.html. Inside , piece 2 of 15. */
function candFromPick(p, s, lock) {
  var mk = String(p.mk || p.marketKey || "").toLowerCase(), total = !!AUTO_MARKET_ID[mk], k = p.book;
  var pickProbability = p.noHistory === true && isFiniteVal(p.pAdj) ? Number(p.pAdj) : s;
  if (!total || !autoBookOk(p)) return null;
  var bk = k && k.eventId != null && k.marketId != null && k.outcomeId != null && (String(k.specifier == null ? "" : k.specifier).trim() || String(k.marketId) === "251")
    ? { eventId: String(k.eventId), marketId: String(k.marketId), specifier: String(k.specifier == null ? "" : k.specifier), outcomeId: String(k.outcomeId) } : null;
  return {
    market: (BZ_MARKETS[mk] || {}).label || mk.toUpperCase(), marketKey: mk, pick: String(p.pick || "").trim(),
    line: total && isFiniteVal(p.line) ? Number(p.line) : null,
    grade: normGrade(p.grade), win: pickProbability, paid: PriceRule.price(p.paid) || undefined, edge: isFiniteVal(p.edge) ? Number(p.edge) : null, lock: !!lock, reach: engineRule.hard() ? p.reach || null : undefined, dq: DataQuality.pack(p),
    side: String(p.side || ""),
    projection: isFiniteVal(p.proj) ? Number(p.proj) : null, reason: String(p.reason || ""),
    noHistory: p.noHistory === true, book: bk, lineNote: String(p.lineNote || ""), lineNoteLong: String(p.lineNoteLong || ""),
    pAdj: isFiniteVal(p.pAdj) ? Number(p.pAdj) : null, pPush: isFiniteVal(p.pPush) ? Number(p.pPush) : 0
  };
}
function bestOfGame(legs) {
  var ok = (Array.isArray(legs) ? legs : []).filter(function (p) { return isFullPlay(p) && abGrade(p.grade); }).map(function (p) { return { p: p, s: strength(p) }; }).filter(function (x) { return isFinite(x.s); });
  if (!ok.length) return { best: null, alts: [], n: 0 };
  var had = ok.filter(function (x) { return x.p.isLock === true; }), lockPlay = had.length === 1 ? had[0].p : bzSelectLock(ok.map(function (x) { return x.p; }));
  ok.forEach(function (x) { x.lock = x.p === lockPlay; });
  ok.sort(function (a, b) { return (Number(!!b.lock) - Number(!!a.lock)) || (b.s - a.s) || (gradeRank(b.p.grade) - gradeRank(a.p.grade)) || (edgePct(b.p) - edgePct(a.p)); });
  var seen = {}, uniq = [];
  ok.forEach(function (x) { var c = candFromPick(x.p, x.s, x.lock), k = c.marketKey + "|" + c.pick + "|" + String(c.line); if (seen[k]) return; seen[k] = 1; uniq.push(c); });
  return { n: uniq.length, best: uniq[0], alts: uniq };
}
function dirOfCand(c) { return bzSideOfPick(c && c.pick); }
function leagueTier(lk) {
  var lg = BZ_LEAGUES[lk] || Object.values(BZ_LEAGUES).find(function (x) { return x.name === lk; });
  var d = lg && leagueStats(lg);
  return d && Number(d.n) >= BZ_CONFIG.minLeagueGames ? 2 : 1;
}
function candKey(c) {
    var b = c && c.book || {};
    return String(c && c.marketKey || "") + "|" + String(c && c.pick || "") + "|" + String(c && c.line) + "|" +
      [b.eventId, b.marketId, b.specifier, b.outcomeId].map(function (x) { return String(x == null ? "" : x).trim(); }).join("|");
  }
function pickLabel(b, g) {
    var t = String(b && b.pick || "").trim(), ln = b && b.line;
    if (g) t = t.replace(/\bTEAM A\b/gi, String(g.home || "Team A")).replace(/\bTEAM B\b/gi, String(g.away || "Team B"));
    if (ln == null || !isFinite(Number(ln))) return t;
    /* a handicap holds the line of the picked side already; the stored one may stand from the other side */
    var nums = t.match(/-?\d+(?:\.\d+)?/g) || [];
    if (nums.some(function (x) { return Math.abs(Math.abs(Number(x)) - Math.abs(Number(ln))) < 1e-9; })) return t;
var trail = t.match(/\s-?\d+(?:\.\d+)?$/);
if (trail) return t.slice(0, trail.index) + " " + ln;
return (t + " " + ln).trim();
}
function marketLabel(b, g) { return String(b && b.market || (BZ_MARKETS[String(b && b.marketKey || "").toLowerCase()] || {}).label || ""); }
function fmtPct(x) { return (x * 100 < 10 ? (x * 100).toFixed(1) : String(Math.round(x * 100))) + "%"; }
function leagueOptions() { return Object.values(BZ_LEAGUES).map(function (l) { return { v: l.key, t: l.name }; }); }
function spFresh() { return leagueCacheFresh(dayKeyOf(S.cfg.day)); }
var _allTok = 0, _allLoading = false, _allErr = "", _allT0 = 0, _allTimer = null;
function allStopTimer() { if (_allTimer) { try { clearInterval(_allTimer); } catch (e) {} _allTimer = null; } }
function allSearchText() { var s = $("apLeagueSearch"); return (s && s.value) || ""; }
function allEnsureList(force) {
  var tok = ++_allTok; _allErr = ""; _allLoading = true; _allT0 = Date.now(); allStopTimer();
  _allTimer = setInterval(function () { var el = $("apLeagueCount"); if (_allLoading && el) el.textContent = "Loading… " + Math.round((Date.now() - _allT0) / 1000) + "s"; }, 1000);
  drawLeagues(allSearchText());
  var done = function (err) {
    if (tok !== _allTok) return;
    _allLoading = false; _allErr = err ? String(err && err.message || err) : ""; allStopTimer();
    if (!_allErr) {
      var activeDay = dayKeyOf(S.cfg.day);
      seedAvailableGames(activeDay);
      if (S.cfg.allMode) {
        var available = bzLeaguesForDay(activeDay);
        S.cfg.leagues = Object.keys(available.leagues).sort();
      }
      save(); render();
    }
    drawLeagues(allSearchText());
  };
  try { scanDay(dayKeyOf(S.cfg.day), !!force).then(function () { done(null); }, function (e) { done(e || "SportyBet list failed"); }); } catch (e) { done(e); }
}
function updateLeagueCount() { var l = $("apLeagueList"), el = $("apLeagueCount"); if (!l || !el) return; el.textContent = l.querySelectorAll("input").length + " shown · " + S.cfg.leagues.length + " selected"; }
  /* the letter a league stands under: a letter with an accent goes with its own letter */
  function apLetter(t) { var c = String(t || "").trim().charAt(0).normalize("NFD").charAt(0).toUpperCase(); c = { "Ø": "O", "Ł": "L", "Đ": "D", "Æ": "A", "Þ": "T" }[c] || c; return /^[A-Z]$/.test(c) ? c : "#"; }
/* Design (owner's order of 30 December 2026, as in basketball): the list says how many games of a league are ready, asked by the same check that fills the table. Counted once in ten seconds, not
   at every letter typed. */
function bzReadyCounts(dk) {
  var key = dk + "|" + engineRule.tag() + "|" + g_bzSavedPullAt, was = ctx.readyCount; if (was && was.key === key && Date.now() - was.at < 10000) return was.n;
  var n = {};
  var c = LCACHE[dk]; if (c) Object.keys(c.lists).forEach(function (k) { (c.lists[k] || []).forEach(function (f) {
    var v = f.verifiedEvent; if (!bzUpcomingFixture(f) || !v || !v.ev) return;
    try {
      var L = bzLinesFromMarkets(v.ev.markets || [], v.bookEventId, v.ev), books = {}, ladders = {};
      BZ_ACTIVE_MARKETS.forEach(function (mk) { var x = L[mk]; books[mk] = x ? { OVER: x.overBook || null, UNDER: x.underBook || null } : null; ladders[mk] = x && x.ladder || null; });
      if (bzSavedRowsFor(f, L, BZ_LEAGUES[k]) || bzTrackedResult({ value: f.eventId, bookEventId: f.bookEventId, sourceEventId: f.sourceEventId }, { eligible: true, books: books, ladders: ladders })) n[k] = (n[k] || 0) + 1;
    } catch (_r) {}
  }); });
  ctx.readyCount = { key: key, at: Date.now(), n: n }; return n;
}
