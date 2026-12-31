/* PART of index.html. Inside , piece 3 of 15. */
async function discover(league, dk) {
  var turn = ctx.clears;
  var off = keyToOffset(dk); if (!isFinite(off) || off < 0) return 0;
  var lg = BZ_LEAGUES[league]; if (!lg) throw new Error("League not available in the engine");
  var z = await fetchFixtures(lg, off);
  if (!z.list.length && z.errs && z.errs.length) throw new Error(String(z.errs[0]).slice(0, 100));
  var fresh = 0, checked = await filterTotalMarketFixtures(z.list, false), upcoming = checked.list;
  if (turn !== ctx.clears) return 0; /* the list was cleared while this was loading */
  upcoming.forEach(function (f) {
    var key = league + "|" + f.eventId;
    if (S.games[key]) {
      Object.assign(S.games[key], {
        value: f.eventId, sportyBetIds: f.sportyBetIds || [f.eventId],
        bookEventId: f.bookEventId || f.sourceEventId || f.eventId,
        sourceEventId: f.sourceEventId || "", verifiedEvent:f.verifiedEvent || null,
        fixtureSource: f.src || "SportyBet",
       
        home: f.home, away: f.away, homeId: f.homeId || "", awayId: f.awayId || "", eventDate: f.start,
        espnId: f.espnId || "", homeEspn: f.homeEspn || "", awayEspn: f.awayEspn || "", ns: !!f.ns,
        availableMarkets: f.availableMarkets || S.games[key].availableMarkets || null,
        marketLines: f.marketLines || S.games[key].marketLines || null,
        marketSnapshot: f.marketSnapshot || S.games[key].marketSnapshot || null, eligible: f.eligible === true,
        marketCheckedAt: f.marketCheckedAt || Date.now()
      });
      delete S.games[key].prediction;
      if (apToDay(S.games[key], dk)) fresh++;
      return;
    }
    S.games[key] = {
      key: key, league: league, leagueLabel: leagueLabel(league), value: f.eventId,
      sportyBetIds: f.sportyBetIds || [f.eventId],
      bookEventId: f.bookEventId || f.sourceEventId || f.eventId,
      sourceEventId: f.sourceEventId || "", fixtureSource: f.src || "SportyBet",
     
      home: f.home, away: f.away, homeId: f.homeId || "", awayId: f.awayId || "", eventDate: f.start, dayKey: dk,
      status: "pending", at: 0, espnId: f.espnId || "", homeEspn: f.homeEspn || "", awayEspn: f.awayEspn || "", ns: !!f.ns,
      availableMarkets: f.availableMarkets || null, marketLines: f.marketLines || null, marketSnapshot: f.marketSnapshot || null, eligible: f.eligible === true, marketCheckedAt: f.marketCheckedAt || Date.now()
    };
    fresh++;
  });
  S.run.info[league + "|" + dk] = { n: upcoming.length, fresh: fresh, marketCheckErrors: checked.errors, at: Date.now(), retrievalComplete: z.retrievalComplete === true, coverageVerified: z.coverageVerified === true, complete: z.complete === true, completenessReason: String(z.completenessReason || "Fixture coverage not certified."), fixtureErrors: Array.isArray(z.errs) ? z.errs.slice(0, 5) : [] };
  try { availableMap(dk)[league] = upcoming.length; } catch (e) {}
  return upcoming.length;
}
function bzDiagnostic(stage, message, retryable, code) {
  var text = String(message || "Unknown failure");
  var inferred = code || (/timeout|timed ?out|abort|network|failed to fetch|HTTP (408|429|5\d\d)/i.test(text)
    ? "SPORTYBET_TRANSIENT" : /participant|identity|do not match|ambiguous/i.test(text)
      ? "FIXTURE_IDENTITY" : /market|line|specifier|outcome/i.test(text) ? "MARKET_VERIFICATION" : "ENGINE_FAILURE");
  return { stage: String(stage || "prediction"), code: inferred, retryable: retryable === true, message: text.slice(0, 1200), at: Date.now() };
}
function setErr(g, msg, diagnostic) {
  g.status = "error"; g.err = String(msg || "failed").slice(0, 160); g.errorDetail = String(msg || "failed").slice(0, 1200);
  g.marketResults = []; g.best = null; g.alts = [];
  g.diagnostic = diagnostic || bzDiagnostic("autop-run", g.errorDetail, /timeout|network|HTTP (408|429|5\d\d)/i.test(g.errorDetail));
  g.at = Date.now();
}
/* the bookmaker's selection of one line and side in the list of now; null when that line is not listed */
/* the price that side has now at that line; the engine only knows it */
function bzPaidAt(ms, mk, line, side) {
  var bk = ms && ms.books && ms.books[mk], i = side === "OVER" ? 0 : 1; if (!bk) return null;
  if (Number(ms.marketLines && ms.marketLines[mk]) === Number(line)) return PriceRule.price(bk.paid && bk.paid[i]);
  var lr = (ms.ladders && ms.ladders[mk] || []).filter(function (y) { return Number(y.line) === Number(line); })[0]; return lr ? PriceRule.price(i ? lr.underPaid : lr.overPaid) : null;
}
function bzBookAt(ms, mk, line, side) {
  var bk = ms && ms.books && ms.books[mk]; if (!bk) return null;
  if (Number(ms.marketLines && ms.marketLines[mk]) === Number(line)) return bk[side] || null;
  var lr = (ms.ladders && ms.ladders[mk] || []).filter(function (y) { return Number(y.line) === Number(line); })[0]; return lr ? (side === "OVER" ? lr.overBook : lr.underBook) || null : null;
}
/* the published pick stands, with the line of now beside it. now: a prediction of just now, so its own numbers are the newest */
function bzPublishLegs(r, g, ms, now) {
  if (!r || !Array.isArray(r.legs)) return r;
  var ids = [g.value, g.bookEventId, g.sourceEventId].filter(Boolean), A1 = {}; if (now) r.legs.forEach(function (x) { A1[x.mk || x.marketKey] = bzOnePick.answer(Object.assign({}, x, { marketKey: x.mk || x.marketKey }), Date.now()); });
  g.pub = bzOnePick.stamp(ids); g.svAt = bzSavedAtOf(g);
  r.legs = bzOnePick.publish(r.legs.map(function (x) { return Object.assign({}, x, { bookOf: function (line, side) { return bzBookAt(ms, x.mk || x.marketKey, line, side); }, paidOf: function (line, side) { return bzPaidAt(ms, x.mk || x.marketKey, line, side); } }); }), ids, now ? function (mk) { return A1[mk]; } : null)
    .map(function (x) { delete x.bookOf; if (x.heldPick) x.no = x.reason; return x; });
  if (r.status === "play" || r.status === "noplay") { r.alts = r.legs.filter(isFullPlay); r.status = r.alts.length ? "play" : r.status === "play" ? "noplay" : r.status; if (r.status === "noplay" && !r.reason) r.reason = r.legs.map(function (x) { return x.no || ""; }).filter(Boolean).join(" | ").slice(0, 400); if (r.status === "play") r.nodata = false; }
  return r;
}
function bzSavedAtOf(g) { var m = bzSavedMap(), at = 0; [g.value, g.bookEventId, g.sourceEventId].forEach(function (i) { var b = String(i || "").replace(/^sr:match:/i, ""); if (b) BZ_ACTIVE_MARKETS.forEach(function (mk) { ["sr:match:" + b, b].forEach(function (k) { var x = m[k + "|" + mk]; if (x && Number(x.at) > at) at = Number(x.at); }); }); }); return at; }
/* Design: Auto Parlay fills from picks that were already predicted; it never predicts them again. */
function bzTrackedResult(g, ms) {
  if (!ms || !ms.eligible || !ms.books || !g) return null;
  var ids = [g.value, g.eventId, g.bookEventId, g.sourceEventId].map(function (v) { return String(v == null ? "" : v).replace(/^sr:match:/i, "").trim(); }).filter(Boolean);
  var byMk = {};
  (g_tracker && Array.isArray(g_tracker.picks) ? g_tracker.picks : []).forEach(function (p) {
    if (!p || p.lean || String(p.resultStatus || "pending").toLowerCase() !== "pending") return;
    if (engineRule.hard() && (p.rule ? p.rule !== engineRule.tag() : p.autoPick === true || p.src === "shadow")) return; /* made in Normal, or by the background run before this rule */
    var pid = [p.eventId, p.bookEventId, p.sourceEventId].map(function (v) { return String(v == null ? "" : v).replace(/^sr:match:/i, "").trim(); });
    if (!pid.some(function (x) { return x && ids.indexOf(x) >= 0; })) return;
    var mk = String(p.marketKey || ""); if (!AUTO_MARKET_ID[mk]) return;
    if (Number(p.eventDate) && Number(p.eventDate) <= Date.now()) return;
    if (!byMk[mk] || (Number(p.createdAt) || Infinity) < (Number(byMk[mk].createdAt) || Infinity)) /* one without a time is not the first */ byMk[mk] = p; /* the pick made first counts */
  });
  var mks = Object.keys(byMk); if (!mks.length) return null;
  var legs = [];
  for (var i = 0; i < mks.length; i++) {
    var mk = mks[i], t = byMk[mk], bk = ms.books[mk], side = String(t.side || "").toUpperCase();
    if (!bk) continue;
    var book = bzBookAt(ms, mk, Number(t.line), side);
    legs.push({ mk: mk, marketKey: mk, pick: String(t.pick || ""), side: side, line: Number(t.line), proj: t.proj, edge: t.edge,
      pSide: Number(t.prob), pAdj: isFiniteVal(t.probAdj) ? Number(t.probAdj) : Number(t.prob), pPush: Number(t.pPush) || 0,
      grade: t.grade, noHistory: t.noHistory === true, book: book || null, paid: t.paid, fromTracked: true, dq: bzDqOf(t),
      eventId: t.eventId, bookEventId: t.bookEventId, sourceEventId: t.sourceEventId, homeTeam: t.homeTeam, awayTeam: t.awayTeam, createdAt: t.createdAt, lk: t.lk, resultStatus: "pending", reach: t.reach, openLine: t.openLine, nowOff: t.nowOff, nowLine: t.nowLine, movedAt: t.movedAt });
  }
  var full = legs.filter(isFullPlay); if (!full.length) return null;
  return { status: "play", legs: legs, alts: full, sig: null, lineLookupError: "",
    availableMarkets: ms.availableMarkets, marketLines: ms.marketLines, reason: "" };
}
/* Design: the table fills from saved predictions first, NO PLAY results included; only a match with no valid saved
   prediction is predicted */
function bzLinesOfState(ms) { var o = {}; BZ_ACTIVE_MARKETS.forEach(function (mk) { if (ms && ms.marketLines && isFiniteVal(ms.marketLines[mk])) o[mk] = { line: ms.marketLines[mk] }; }); if (ms && ms.fairs && isFiniteVal(ms.fairs.ml)) o.ml = { line: 0.5 }; return o; }
function bzSavedResult(g, ms, f, show) {
  var lg = BZ_LEAGUES[g.league]; if (!lg || !ms || !ms.eligible || !ms.ladders) return null;
  var lines = {}; BZ_ACTIVE_MARKETS.forEach(function (mk) { var b = ms.books[mk]; if (b) lines[mk] = { line: Number(ms.marketLines[mk]), fair: ms.fairs && isFiniteVal(ms.fairs[mk]) ? ms.fairs[mk] : null, overBook: b.OVER, underBook: b.UNDER, overPaid: b.paid && b.paid[0], underPaid: b.paid && b.paid[1], from: b.from, ladder: ms.ladders[mk] || [] }; }); if (ms.fairs && isFiniteVal(ms.fairs.ml)) lines.ml = { line: 0.5, fair: ms.fairs.ml };
  var rows = bzSavedRowsFor(f, lines, lg); if (!rows) return null;
  var held = guard(lg, f), legs = rows.map(function (p) {
    if (p.pick !== "NO PLAY" && held[p.mk]) return Object.assign({}, p, { pick: "NO PLAY", no: held[p.mk] });
    return p.pick === "NO PLAY" ? Object.assign({}, p, { no: p.reason || "NO PLAY" }) : p;
  });
  var alts = legs.filter(isFullPlay);
  if (alts.length && !show) trackIt({}, f, lg, alts);
  return { status: alts.length ? "play" : "noplay", legs: legs, alts: alts, sig: null, lineLookupError: "", availableMarkets: ms.availableMarkets, marketLines: ms.marketLines,
    reason: alts.length ? "" : legs.map(function (x) { return ((BZ_MARKETS[x.mk] || {}).label || x.mk) + ": " + (x.no || "NO PLAY"); }).join(" | ").slice(0, 400) };
}
/* a game made in the other mode is an ordinary game that waits again, with no identity of the old fill */
function apWaitAgain(g) {
  g.status = "pending"; g.at = 0; g.err = ""; g.best = null; g.alts = []; delete g.projections; delete g.marketResults;
  ["src", "pub", "svAt", "nPlays", "sig", "chk"].forEach(function (k) { delete g[k]; });
}
/* ready: only what is ready (saved prediction, open pick); true when the game was filled, nothing is predicted */
async function predictOne(g, ready) {
  var tag = engineRule.tag(), done;
  for (var turn = 0; turn < 3; turn++) {
    done = await predictOneNow(g, ready);
    if (tag === engineRule.tag() || ["play", "noplay", "projection"].indexOf(g.status) < 0) return done;
    tag = engineRule.tag(); apWaitAgain(g);
  }
  return "again"; /* the mode was changed three times under this game: it waits for its next turn */
}
