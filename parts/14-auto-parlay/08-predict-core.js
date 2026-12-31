/* PART of index.html. Inside , piece 7 of 15. */
/* Design: Hard: a pick, in every market, stays only when the meetings and the last five games both back it; without two meetings that decide the form decides alone (shared/one-rule.js).
   Normal: both are only shown. The page and the background run always start in Hard. */
function bzDecideLeg(k, L, model, line, ctx, h2, games) {
  const p = evaluate(k, L, model, line, ctx); if (!p.side) return { p, hh: null, gated: false };
  const hh = bzH2HEvidence(h2, k, p.side, p.line), form = bzFormEvidence(games, k, p.side, p.line);
  /* how far the line may move before the 60% break, for OVER and for UNDER; counted for a NO PLAY too, because an easier line can bring the pick back */
  p.reach = engineRule.reach(p.line, (l, up) => { const s = up ? "OVER" : "UNDER", m = bzH2HEvidence(h2, k, s, l); return !engineRule.agree({ status: m.status, decided: (m.support || 0) + (m.against || 0) }, bzFormEvidence(games, k, s, l)); });
  const no = engineRule.agree({ status: hh.status, decided: (hh.support || 0) + (hh.against || 0) }, form), why = no === "meetings" ? bzH2HGateReason(hh) : no ? "Recent form: the last five games do not back this pick: " + form.text : "";
  p.h2hEvidence = hh; p.formEvidence = form;
  if (no && p.pick !== "NO PLAY") {
    if (engineRule.hard()) return { p: Object.assign({}, p, { pick: "NO PLAY", grade: "NaN", reason: why, blockedPick: p.pick }), hh, gated: true, why };
    p.reason = (p.reason || "") + " Normal mode: " + why + ", not applied.";
  }
  return { p, hh, gated: false };
}
root.__bzEngineBridge = Object.freeze({
  matchIdentity: bzMatchIdentity,
  bookComplete: bookComplete,
  h2hGateReason: bzH2HGateReason,
  decideLeg: bzDecideLeg,
  h2hEvidence: bzH2HEvidence,
  formEvidence: bzFormEvidence
});
async function bzPredictCore(f, opts) {
  opts = opts || {};
  await bzTrustReady();
  const lg = BZ_LEAGUES[f.lk];
  if (!lg) return { eventId: f.eventId, lk: f.lk, league: String(f.league || f.lk), home: f.home, away: f.away, start: f.start, status: "noplay", reason: "League mapping is unavailable." };
  const r = { eventId: f.eventId, lk: f.lk, league: lg.name, home: f.home, away: f.away, start: f.start, at: Date.now() };
  if (f.start <= Date.now()) { r.status = "started"; r.reason = "match has started; prematch predictions are locked"; return r; }
  let ln;
  try { ln = await getLines(f, false, opts.verifiedEvent || null); }
  catch (e) { ln = { err: String(e && e.message || e || "SportyBet market lookup failed"), stage: "sportybet-market-lookup", transient: /timeout|network|HTTP (408|429|5\d\d)/i.test(String(e && e.message || e)) }; }
  if (ln.err) {
    if (ln.started) { r.status = "started"; r.reason = ln.err; return r; }
    r.status = "error"; r.retry = !!ln.transient; r.reason = ln.err;
    r.diagnostic = bzDiagnostic(ln.stage || "sportybet-market-lookup", ln.err, !!ln.transient, ln.transient ? "SPORTYBET_TRANSIENT" : "SPORTYBET_LOOKUP_FAILED");
    return r;
  }
  const lineLookupError = String(ln.marketWarning || "");
  const have = BZ_ACTIVE_MARKETS.filter((mk) => !!ln[mk]);
  r.availableMarkets = bzAvail(ln); r.marketLines = bzMarketLines(ln);
  if (!have.length) { r.status = "noline"; r.reason = "No active, verified line in the five markets (total, first 5 innings, team runs, run line)."; return r; }
  r.lineLookupError = lineLookupError;
  r.sig = sigOfData(ln); r.bookEventId = ln.bookEventId || f.bookEventId || "";
  const noplayAll = (reason, code, retry, stage) => {
    r.status = "noplay"; r.reason = String(reason); r.alts = []; r.best = null; if (retry) r.retry = true;
    r.legs = have.map((mk) => ({ mk, marketKey: mk, pick: "NO PLAY", no: r.reason, line: Number(ln[mk].line) }));
    if (code) r.diagnostic = bzDiagnostic(stage || "espn-history", r.reason, !!retry, code);
    return r;
  };
  if (!/^\d+$/.test(String(f.homeEspn || "")) || !/^\d+$/.test(String(f.awayEspn || ""))) {
    r.nodata = true; return noplayAll("No ESPN game is linked to this game yet (the worker links them by team names and start time), so there is no team history; NO PLAY.", "ESPN_UNMATCHED", false);
  }
  let D;
  try { D = await histFor(lg, Date.now(), f); }
  catch (e) { return noplayAll("ESPN history retrieval failed: " + String(e && e.message || e), "TARGETED_HISTORY_INCOMPLETE", true); }
  if (D.h2h && D.h2h.failed && engineRule.hard()) return noplayAll("The list of past meetings could not be loaded completely: " + D.h2h.failed, "TARGETED_HISTORY_INCOMPLETE", true);
  await tick();
  const odds = { verified: true, fetchedAt: Date.now() }; have.forEach((mk) => { odds[mk] = ln[mk]; }); if (ln.ml) odds.ml = ln.ml; /* only read by the formula */
  const guardInfo = guard(lg, f);
  const res = bzPredictLegs({ lg, gH: D.gH, gA: D.gA, ns: !!f.ns, odds, h2h: D.h2h, fixture: f, manual: false, learn: true, src: window.BZ_SHADOW ? "shadow" : "ap" });
  if (res.why && !res.model && /last \d+ incomplete|there are no numbers for this game|starting pitcher/i.test(res.why)) r.nodata = true;
  if (!bzRatings.fresh()) return noplayAll("The team ratings of today have not been loaded yet; this game is tried again.", "RATINGS_NOT_LOADED", true, "ratings");
  const legs = res.rows.map((p) => {
    const base = { mk: p.marketKey, marketKey: p.marketKey, line: p.line, proj: p.proj, edge: p.edge, pSide: p.pSide, h2hEvidence: p.h2hEvidence || null, formEvidence: p.formEvidence || null, reach: p.reach || null, dq: p.dq || undefined };
    if (p.pick === "NO PLAY") return Object.assign(base, { pick: "NO PLAY", no: p.reason || "NO PLAY" });
    if (guardInfo[p.marketKey]) return Object.assign(base, { pick: "NO PLAY", no: guardInfo[p.marketKey] });
    const leg = Object.assign(base, { pick: p.pick, side: p.side, pPush: p.pPush || 0, pAdj: p.pAdj, grade: p.grade, book: p.book || null, reason: p.reason || "", paid: p.paid || undefined });
    if (isFiniteVal(p.midLine)) Object.assign(leg, { midLine: p.midLine, midPick: p.midPick, midEdge: p.midEdge, bufferSteps: p.bufferSteps, bufferVersion: p.bufferVersion });
    return leg;
  });
  r.legs = legs; r.alts = legs.filter(isFullPlay);
  r.alts = r.alts.filter((x, i, a) => a.findIndex((y) => candidateKey(y) === candidateKey(x)) === i);
  r.best = r.alts.slice().sort((a, b) => b.pAdj - a.pAdj)[0] || null;
  if (r.alts.length) { if (f.start <= Date.now()) { r.status = "started"; r.reason = "match started while the prediction was computed; prematch picks are locked"; return r; } r.status = "play"; if (!opts.noTrack) trackIt(r, f, lg, r.alts); }
  else {
    r.status = "noplay";
    r.reason = lineLookupError ? "SportyBet market lookup warning: " + lineLookupError : legs.map((x) => ((BZ_MARKETS[x.mk] || {}).label || x.mk) + ": " + (x.no || "NO PLAY")).join(" | ").slice(0, 400);
  }
  return r;
}
function bzAvail(ln) { var o = {}; BZ_ACTIVE_MARKETS.forEach(function (mk) { o[mk] = !!(ln && ln[mk]); }); return o; }
/* LOCKED INPUT bzMarketLines: owner order, do not change. */
function bzMarketLines(ln) { var o = {}; BZ_ACTIVE_MARKETS.forEach(function (mk) { o[mk] = ln && ln[mk] ? Number(ln[mk].line) : null; }); return o; }
/* END LOCKED INPUT */
function autoAvailableMarketLabel(mk) {
  return String((BZ_MARKETS[String(mk || "").toLowerCase()] || {}).label || "");
}
function bzSameBookSelection(a, b) {
  return !!(a && b && String(a.eventId) === String(b.eventId) && String(a.marketId) === String(b.marketId) && String(a.specifier) === String(b.specifier) && String(a.outcomeId) === String(b.outcomeId));
}
function bzFreshBookPick(fresh, p) {
  if (!fresh || !p) return null;
  if (AUTO_MARKET_ID[p.mk]) {
    let x = fresh[p.mk];
    if (x && Number(x.line) !== Number(p.line) && Array.isArray(x.ladder)) x = x.ladder.find((y) => Number(y.line) === Number(p.line)) || null;
    if (!x || Number(x.line) !== Number(p.line)) return null;
    return { book: p.side === "OVER" ? x.overBook : x.underBook };
  }
  return null;
}
function pendingFor(dk) {
    var order = S.cfg.leagues;
    return Object.keys(S.games).map(function (k) { return S.games[k]; }).filter(function (g) {
      return g.status === "pending" && g.dayKey === dk && order.indexOf(g.league) >= 0 &&
        Number.isFinite(startMs(g)) && startMs(g) > Date.now();
    }).sort(function (a, b) { return (order.indexOf(a.league) - order.indexOf(b.league)) || (startMs(a) - startMs(b)); });
  }
function scopeGames(dk) {
    return Object.keys(S.games).map(function (k) { return S.games[k]; }).filter(function (g) {
      return g.dayKey === dk && S.cfg.leagues.indexOf(g.league) >= 0 &&
        g.status !== "gone" && Number.isFinite(startMs(g)) && startMs(g) > Date.now();
    });
  }
var _wakeTurn = 0, _wakeP = null;
function acquireWake() {
  if (!navigator.wakeLock || ctx.wake) return Promise.resolve();
  if (_wakeP) return _wakeP;
  var turn = _wakeTurn, own = _wakeP = navigator.wakeLock.request("screen").then(function (w) {
    if (_wakeP === own) _wakeP = null;
    if (turn !== _wakeTurn) { try { w.release(); } catch (e) {} return; }
    ctx.wake = w;
    w.addEventListener && w.addEventListener("release", function () { if (ctx.wake === w) ctx.wake = null; });
  }, function () { if (_wakeP === own) _wakeP = null; });
  return own;
}
function releaseWake() { _wakeTurn++; _wakeP = null; try { if (ctx.wake) ctx.wake.release(); } catch (e) {} ctx.wake = null; }
var AP_RECHECK_MS = 3 * 60000;
function sigOfData(ln) {
  try {
    if (!ln || ln.err) return null;
    var out = {}, n = 0;
    BZ_KNOWN_MARKETS.forEach(function (k) { var o = ln[k]; if (o && isFinite(Number(o.line))) { out[k] = [Number(o.line), bzFairSig(o)]; n++; } });
    return n ? out : null;
  } catch (e) { return null; }
}
function sigChanged(a, b) {
    if (!a || !b) return false;
    var keys = {}; Object.keys(a).concat(Object.keys(b)).forEach(function (k) { keys[k] = 1; });
    return Object.keys(keys).some(function (k) {
      var x = a[k], y = b[k];
      if (!x || !y) return true;
      return x[0] !== y[0] || x[1] !== y[1];
    });
  }
