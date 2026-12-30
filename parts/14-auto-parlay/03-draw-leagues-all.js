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
function drawLeaguesAll(q) {
    var list = $("apLeagueList"); if (!list) return;
    var countEl = $("apLeagueCount"), az = $("apLeagueAZ");
    q = String(q || "").toLowerCase().trim();
    var msg = function (t, extra) { list.innerHTML = '<div class="apMuted" style="padding:18px 8px">' + t + (extra || "") + "</div>"; };
    if (_allLoading) {
      msg("Loading SportyBet matches…");
      if (countEl) countEl.textContent = "Loading… " + Math.round((Date.now() - _allT0) / 1000) + "s";
      if (az) az.innerHTML = "";
      return;
    }
    if (!spFresh()) {
      if (!_allErr) { allEnsureList(false); return; }
      msg("Could not load SportyBet matches (" + esc(_allErr) + "). ", '<button type="button" class="apLeagueRetry">Retry</button>');
      if (countEl) countEl.textContent = "0 shown · " + S.cfg.leagues.length + " selected";
      if (az) az.innerHTML = "";
      return;
    }
    var dk = dayKeyOf(S.cfg.day), day = bzLeaguesForDay(dk), dayName = S.cfg.day === 1 ? "Tomorrow" : "Today";
    

    var rows = leagueOptions().filter(function (l) {
      return Object.prototype.hasOwnProperty.call(day.leagues, l.v) &&
        (!q || l.t.toLowerCase().indexOf(q) >= 0 || l.v.toLowerCase().indexOf(q) >= 0);
    });
    var collator;
    try { collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" }); } catch (_e) { collator = null; }
    rows.sort(function (a, b) {
      var na = apLetter(a.t) === "#", nb = apLetter(b.t) === "#"; if (na !== nb) return na ? -1 : 1; /* numbers and signs stand together, first */
var byName = collator ? collator.compare(a.t, b.t) : (a.t.toLowerCase() < b.t.toLowerCase() ? -1 : a.t.toLowerCase() > b.t.toLowerCase() ? 1 : 0);
      if (byName) return byName;
      return a.v < b.v ? -1 : a.v > b.v ? 1 : 0;
    });
    list.innerHTML = "";
    list.scrollTop = 0;
    var have = {}, last = null, ready = bzReadyCounts(dk);
    rows.forEach(function (l) {
var letter = apLetter(l.t);
      if (letter !== last) {
        var h = document.createElement("div"); h.className = "aplh"; h.textContent = letter;
        if (!have[letter]) h.id = "apLL_" + letter; list.appendChild(h); have[letter] = 1; last = letter;
      }
      var n = Number(day.leagues[l.v]) || 0;
      var lab = document.createElement("label"), cb = document.createElement("input");
      cb.type = "checkbox"; cb.value = l.v; cb.checked = S.cfg.leagues.indexOf(l.v) >= 0;
      lab.appendChild(cb);
      lab.appendChild(document.createTextNode(l.t + "  ·  " + n + " game" + (n === 1 ? "" : "s") + (ready[l.v] ? "  ·  ⚡ " + ready[l.v] + " ready" : "")));
      list.appendChild(lab);
    });
    var extra = "";
    if (!rows.length) {
      var noMatches = q ? "No leagues match your search for " + dayName + "." :
        (day.total === 0 ? "No Baseball games found for " + dayName + "." :
        "The list has " + day.total + " match" + (day.total === 1 ? "" : "es") + " for " + dayName + ", but none map to a league in your engine (see below).");
      extra += '<div class="apMuted" style="padding:18px 8px">' + esc(noMatches) + "</div>";
    }
    if (day.failedPages.length) extra += '<div class="apMuted" style="padding:10px 8px">Some pages of the list failed to load. List may be incomplete. <button type="button" class="apLeagueRetry">Retry</button></div>';
    if (extra) list.insertAdjacentHTML("beforeend", extra);
    if (az) {
      az.innerHTML = "";
      ((have["#"] ? "#" : "") + "ABCDEFGHIJKLMNOPQRSTUVWXYZ").split("").forEach(function (L) {
        var b = document.createElement("b"); b.textContent = L; b.dataset.l = L;
        if (!have[L]) b.className = "off";
        az.appendChild(b);
      });
    }
    if (countEl) countEl.textContent = rows.length + " shown · " + S.cfg.leagues.length + " selected";
  }
function leagueLabel(v) { var l = leagueOptions().filter(function (x) { return x.v === v; })[0]; return l ? l.t : v; }
function discoveryCoverageWarning(dk) {
  var unverified = (S.cfg.leagues || []).filter(function (league) {
    var info = S.run.info && S.run.info[league + "|" + dk];
    return !!info && info.complete !== true;
  }).length;
  return unverified ? " · ⚠ fixture coverage not certified for " + unverified + " selected league" + (unverified === 1 ? "" : "s") : "";
}
/* a game that was moved to another day goes to the list of that day and is predicted anew */
function apToDay(g, dk) { if (g.dayKey === dk) return false; apWaitAgain(g); g.dayKey = dk; return true; }
