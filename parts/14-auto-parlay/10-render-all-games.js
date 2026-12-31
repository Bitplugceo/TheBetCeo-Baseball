/* PART of index.html. Inside , piece 9 of 15. */
function lineOf(b, g) {
  if (!b) return "NaN";
  var mk = String(b.marketKey || "").toLowerCase(); if (mk === "ml") return "NaN";
  if (isFiniteVal(b.line)) return String(Number(b.line));
  var m = String(b.pick || "").match(/-?\d+(?:\.\d+)?/g);
  return m && m.length ? m[m.length - 1] : "NaN";
}
function renderAllGames(dk, c) {
    /* LOCKED NOTE #8: chosen by the owner, see LOCKED-NOTES.md. */
    function _moved(g) { try { return !!(g.sig && BZ_ACTIVE_MARKETS.some(function (mk) { var v = g.marketLines && g.marketLines[mk]; return isFiniteVal(v) && (!g.sig[mk] || g.sig[mk][0] !== Number(v)); })); } catch (_m) { return false; } } /* predicted at another line than the bookmaker has now: nothing is predicted again by itself, it is only said */
    var wrap = $("apAllWrap"); if (!wrap) return;
    var all = scopeGames(dk).slice();
    if (!all.length) { ctx.tableSel = []; wrap.innerHTML = '<div class="apEmpty">' + (!S.cfg.leagues.length ? "Choose a league. Its ready games stand here at once." : S.run.forgot ? "All predictions are forgotten. Tap Predict to analyse the games again." : ctx.filling || ctx.running ? "Looking for ready games…" : "No ready games for " + (S.cfg.day ? "tomorrow" : "today") + " in the chosen leagues. Tap Predict to check them.") + '</div>'; return; }

    function candidates(g) {
      



      var src = [];
      function addCandidate(v) {
        if (!v) return;
        var c = v.c && typeof v.c === "object" ? Object.assign({}, v.c) :
          (v.pick && typeof v === "object" ? Object.assign({}, v) : null);
        if (!c) return;
        c.marketKey = String(c.marketKey || c.mk || "").toLowerCase(); if (BZ_ACTIVE_MARKETS.indexOf(c.marketKey) < 0) return;
        if (!fin(c.win) && fin(v.p)) c.win = Number(v.p);
        var legacyGrade = String(c.grade || c.confidenceDisplay || c.confidence || c.confidenceGrade || "").trim();
        var normalizedLegacyGrade = normGrade(legacyGrade).charAt(0); /* the ranks know A, B and C only */
        if (/^(?:A|B|C|D)[+-]?$/i.test(legacyGrade)) {
          c.grade = normalizedLegacyGrade; c.confidence = normalizedLegacyGrade;
          c.confidenceDisplay = normalizedLegacyGrade; c.confidenceGrade = normalizedLegacyGrade;
        }  
        var pick = String(c.pick || "").trim();
        if (!pick || /^NO PLAY$/i.test(pick) || /^LEAN\b/i.test(pick) || !fin(c.win)) return;
        src.push(c);
      }
      if (Array.isArray(g.alts)) g.alts.forEach(addCandidate);
      addCandidate(g.best);
      var seen = {};
      src = src.filter(function (x) {
        if (gradeRank(x.grade) < gradeRank(S.cfg.minGrade || "C")) return false;
        var k = String(x.marketKey || "") + "|" + String(x.pick || "") + "|" + String(x.line == null ? "" : x.line);
        if (seen[k]) return false; seen[k] = 1; return true;
      });
      return src.sort(function (a, b) {
        return (Number(!!b.lock) - Number(!!a.lock))
          || (Number(b.win) - Number(a.win))
          || (gradeRank(b.grade) - gradeRank(a.grade));
      });
    }

    var groups = all.map(function (g) {
      var picks = g && g.status === "play" ? candidates(g) : [];
      var main = picks.filter(function (x) { return !!x.lock; })[0] || picks[0] || null;
      return { g: g, picks: picks, main: main, backups: main ? picks.filter(function (x) { return x !== main; }) : [] };
    }).filter(function (gr) { return !!gr.main; });

    groups.sort(function (a, b) {
      var al = !!(a.main && a.main.lock), bl = !!(b.main && b.main.lock);
      if (al !== bl && !(ctx.sortTime === true || S.cfg.rankBy === "TIME")) return al ? -1 : 1; /* Kickoff: by the start alone. Strongest: the LOCK games first, then by the chance */
      var ap = a.main && fin(a.main.win) ? Number(a.main.win) : -1;
      var bp = b.main && fin(b.main.win) ? Number(b.main.win) : -1;
      if (ctx.sortTime === true || S.cfg.rankBy === "TIME") return (startMs(a.g) || 9e15) - (startMs(b.g) || 9e15) || (bp - ap);
      return (bp - ap) || ((startMs(a.g) || 9e15) - (startMs(b.g) || 9e15));
    });

     
    /* LOCKED NOTE #43: chosen by the owner, see LOCKED-NOTES.md. */
    groups = SlipMix.table(groups, S.cfg.legs, ctx.sortTime === true || S.cfg.rankBy === "TIME"); var evOut = groups.filter(function (gr) { return gr.off; }).length;
    ctx.tableSel = groups.filter(function (gr) { return !gr.off; }).map(function (gr) {
      var lockPick = gr.main;
    var lockP = fin(lockPick.pAdj) ? Number(lockPick.pAdj) : (fin(lockPick.win) ? Number(lockPick.win) : 0);
    var cal = { p: lockP, raw: fin(lockPick.win) ? Number(lockPick.win) : 0,
        adj: 0, pen: 0, n: 0, nDir: 0, tier: leagueTier(gr.g.league), lg: String(gr.g.league || ""),
        dir: dirOfCand(lockPick), ck: candKey(lockPick) };
      return Object.assign({}, gr.g, { best: lockPick, cal: cal });
    });

    

    function availableMarketRows() {
      var rows = [];
      all.slice().sort(function (a, b) { return (startMs(a) || 9e15) - (startMs(b) || 9e15); }).forEach(function (g) {
        if (!g) return;
        var active = g.availableMarkets || {}, lines = g.marketLines || {}, results = Array.isArray(g.marketResults) ? g.marketResults : [];
        BZ_ACTIVE_MARKETS.forEach(function (mk) {
          if (!active[mk]) return;
          var predicted = g.status === "play" && candidates(g).some(function (x) { return String(x.marketKey || x.mk || "").toLowerCase() === mk; });
          if (predicted) return;
          var leg = results.filter(function (x) { return String(x && x.mk || x && x.marketKey || "").toLowerCase() === mk; })[0] || null;
          var st = g.status === "pending" ? "PENDING" : g.status === "error" ? "CHECK FAILED" : g.status === "noline" ? "MARKET CLOSED" : g.status === "nodata" ? "NO MODEL DATA" : "NO PLAY";
          var hidden = g.status === "play" && (g.alts || []).filter(function (x) { return String(x && (x.marketKey || x.mk) || "").toLowerCase() === mk; })[0];
          /* Design (owner's order of 23 Dec 2026): NO PLAY is not in the table; it stands under ☰, as in the other engines. */
          if (st === "NO PLAY" && ctx.fullView !== true) return;
          var reason = String(leg && (leg.no || leg.reason) || g.errorDetail || g.err || "");
          if (!leg && g.diagnostic) reason = String(g.diagnostic.stage || "failure") + " / " + String(g.diagnostic.code || "UNKNOWN") + ": " + String(g.diagnostic.message || reason);
          if (hidden) { st = "HIDDEN BY YOUR GRADE"; reason = hidden.pick + ", grade " + (hidden.grade || "NaN"); }
          var line = bzIsWin(mk) ? "NaN" : leg && leg.line != null && isFinite(Number(leg.line)) ? bzLineBoxValue(mk, leg.line) : (lines[mk] != null && isFinite(Number(lines[mk])) ? bzLineBoxValue(mk, lines[mk]) : "NaN");
          var pickText = st;
          var gradeText = "NaN";
          var probability = leg && typeof leg.pSide === "number" && isFinite(leg.pSide) && Number(leg.pSide) >= 0 && Number(leg.pSide) <= 1 ? fmtPct(Number(leg.pSide)) : "NaN";
          rows.push({ g: g, mk: mk, status: st, reason: reason, line: line, pickText: pickText, gradeText: gradeText, probability: probability });
        });
      });
      return rows.map(function (x) {
        var g = x.g, why = x.reason ? " · " + esc(x.reason) : "";
        return '<tr class="apStatusRow"><td>' + esc(fmtTime(g)) + '</td><td>' + esc(g.leagueLabel || g.league || 'NaN') + '</td><td>'
          + esc((g.home || 'NaN') + ' vs ' + (g.away || 'NaN')) + '</td><td>' + esc(autoAvailableMarketLabel(x.mk)) + '</td><td>' + esc(x.line)
          + '</td><td>' + esc(x.pickText) + why + '</td><td>' + esc(x.gradeText) + '</td><td>' + esc(x.probability) + '</td></tr>';
      });
    }
    var marketRows = availableMarketRows();

    /* the lock of the game; when a setting hides that pick, the pick that is shown first carries it */
    function isLocked(b, g) { var gr = groups.filter(function (x) { return x.g === g; })[0]; if (!gr) return false; var real = gr.picks.filter(function (x) { return x.lock; })[0]; return real ? b === real : b === gr.main && [].concat(g.alts || [], g.best || []).some(function (x) { return x && !!(x.lock || x.c && x.c.lock); }); } /* a game without a lock shows none */
    function row(it, g, isBackup, rank, pickCount) {
      var b = it;
      var match = MatchOpen.link({ league: g.league, id: g.value, home: g.home, away: g.away, start: startMs(g) });
       
      var first = isBackup
        ? '<td>↳ Backup<br>' + esc(fmtTime(g)) + '</td><td>' + esc(g.leagueLabel || g.league || 'NaN') + '</td><td>' + MatchOpen.link({ league: g.league, id: g.value, home: g.home, away: g.away, start: startMs(g) }) + '</td>'
        : '<td>' + (rank ? '<b>#' + Number(rank) + '</b><br>' : '') + esc(fmtTime(g)) + '</td><td>' + esc(g.leagueLabel || g.league || 'NaN') + '</td><td>' + match + '</td>';
      return '<tr' + (isBackup ? ' class="apSub"' : (b.lock ? ' class="apTop apMain"' : ' class="apMain"')) + '>'
        + first
        + '<td>' + esc(marketLabel(b, g)) + '</td>'
        + '<td>' + esc(String(b.marketKey) === "hcp" && fin(b.line) ? bzLineText(b) : lineOf(b, g)) + '</td>'
        + '<td>' + esc(pickLabel(b, g)) + (isLocked(b, g) ? ' <span class="lock">🔒</span>' : "") + (b.lineNote ? '<div class="line-note" style="font-size:9px;font-weight:600;opacity:.75;white-space:normal">' + esc(b.lineNote) + '</div>' : '') + (!b.lineNote && !isBackup && _moved(g) ? '<div class="line-note" style="font-size:9px;font-weight:600;opacity:.75;white-space:normal">The line moved, tap Predict</div>' : '') + '</td>'
        + '<td>' + esc(b.grade || 'NaN') + DataQuality.html(b) + '</td>'
        + '<td class="apWin">' + (fin(b.win) ? Math.round(Number(b.win) * 100) + '%' : 'NaN') + '</td></tr>';
    }

    var rows = [], rowRank = 0;
    groups.forEach(function (gr) {
      [gr.main].concat(gr.backups).forEach(function (pick) { /* the pick that goes on the slip first */
        rowRank++;
        rows.push(row(pick, gr.g, false, rowRank, 1));
      });
    });

    if (marketRows.length) rows.push.apply(rows, marketRows);
    ctx.shown = groups.length;
    if (!groups.length && !marketRows.length) {
      ctx.tableSel = [];
      wrap.innerHTML = '<div class="apEmpty">' + (!S.cfg.leagues.length ? "Choose a league. Its ready games stand here at once." : S.run.forgot ? "All predictions are forgotten. Tap Predict to analyse the games again." : ctx.filling || ctx.running ? "Looking for ready games…" : "No ready games for " + (S.cfg.day ? "tomorrow" : "today") + " in the chosen leagues. Tap Predict to check them.") + '</div>';
      return;
    }

    var countHead = '<div class="apSectionTitle">' + "Qualifying plays · " + ctx.tableSel.length + " · Selected legs · " + slipSel().length + " (" + (ctx.sortTime === true || S.cfg.rankBy === "TIME" ? "TIME" : "WIN") + SlipMix.said(evOut) + ")" + '</div>';
    wrap.innerHTML = countHead + '<div class="apTblWrap"><table id="apAllTbl"' + (ctx.fullView === true ? ' class="apFull"' : '') + '><thead><tr>'
      + '<th>Time</th><th>League</th><th>Match</th><th>Market</th><th>Line</th><th>Pick</th><th>Grade</th><th>Win%</th>'
      + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  }
function makeSlipSnapshot(sel) {
    return Object.freeze((Array.isArray(sel) ? sel : []).map(function (g) {
      g = g || {}; var b = g.best || {}, k = b.book || {};
      var bk = Object.freeze({ eventId: String(k.eventId || ""), marketId: String(k.marketId || ""), specifier: k.specifier == null ? null : String(k.specifier), outcomeId: String(k.outcomeId || "") });
      var missing = ["pAdj", "win"].filter(function (n) { return !isFiniteVal(b[n]); });
      var best = Object.freeze({ evp: Number(b.evp != null ? b.evp : b.pAdj != null ? b.pAdj : b.win), projection: b.projection == null ? null : b.projection, market: b.market, marketKey: String(b.marketKey || ""), pick: String(b.pick || ""), side: String(b.side || ""), line: b.line, reach: b.reach, dq: b.dq || null, grade: b.grade, win: b.win, pAdj: isFiniteVal(b.pAdj) ? Number(b.pAdj) : NaN, pPush: isFiniteVal(b.pPush) ? Math.max(0, Math.min(1, Number(b.pPush))) : 0, missing: Object.freeze(missing), book: bk });
      return Object.freeze({ key: String(g.key || ""), value: String(g.value || ""), league: String(g.league || ""), leagueLabel: String(g.leagueLabel || g.league || ""), home: String(g.home || ""), away: String(g.away || ""), eventDate: String(g.eventDate || ""), best: best });
    }));
  }
