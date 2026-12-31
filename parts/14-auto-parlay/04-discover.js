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
