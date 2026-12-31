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

    
