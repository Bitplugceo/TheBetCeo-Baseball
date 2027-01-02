/* PART of index.html. Inside , piece 4 of 15. */
async function predictOneNow(g, ready) {
  var off = keyToOffset(g.dayKey);
  if (!isFinite(off) || off < 0) { g.status = "gone"; g.err = "Match day already passed"; g.at = Date.now(); return; }
  if (hasStarted(g)) { g.status = "gone"; g.err = "Already started"; g.at = Date.now(); return; }
  if (!BZ_LEAGUES[g.league]) { setErr(g, "League is not available in the engine", bzDiagnostic("fixture-validation", "League is not available in the engine", false, "UNKNOWN_LEAGUE")); return; }
  var f = {
    eventId: g.value, sportyBetIds: g.sportyBetIds || [g.value],
    bookEventId: g.bookEventId || g.sourceEventId || g.value,
    sourceEventId: g.sourceEventId || "", fixtureSource: g.fixtureSource || "",
    home: g.home, away: g.away, homeId: g.homeId || "", awayId: g.awayId || "", start: startMs(g),
    espnId: g.espnId || "", homeEspn: g.homeEspn || "", awayEspn: g.awayEspn || "", ns: !!g.ns, lk: g.league
  };

  /* a line list that is newer than the lines read earlier counts */
  { var _k = autoMarketCacheKey(f); [AP_PREFETCH_MAP, AP_MARKET_CACHE].forEach(function (m) { if (m[_k] && g.verifiedEvent && Number(m[_k].at) < Number(g.marketCheckedAt)) delete m[_k]; }); }
  var marketState;
  try {
    var preflightPromise = takeAutoMarketPreflight(g) || startAutoMarketPreflight(g);
    if (!ready) prefetchAutoMarketsAhead(g.dayKey, g);
    marketState = await preflightPromise;
  } catch (e) { marketState = { eligible: false, error: String(e && e.message || e), transient: /timeout|network|HTTP (408|429|5\d\d)/i.test(String(e && e.message || e)), stage: "sportybet-preflight" }; }
  if (ready ? ctx.running : !ctx.want) return;
  if (ready && !(marketState && marketState.eligible)) return;
  if (!marketState || !marketState.eligible) {
    var message = String(marketState && marketState.error || "No open SportyBet line in a SportyBet-listed market among the five markets.");
    var retryable = !!(marketState && marketState.transient);
    g.availableMarkets = marketState && marketState.availableMarkets || bzAvail(null);
    g.marketLines = marketState && marketState.marketLines || null;
    g.status = marketState && marketState.error ? "error" : "noline";
    g.lineStatus = g.status === "error" ? "unverified" : "missing";
    g.lineErr = message; g.err = message.slice(0, 160); g.errorDetail = message;
    g.diagnostic = bzDiagnostic(marketState && marketState.stage || "sportybet-market-preflight", message, retryable,
      retryable ? "SPORTYBET_TRANSIENT" : (g.status === "noline" ? "NO_OPEN_TARGET_MARKET" : "SPORTYBET_PREFLIGHT_FAILED"));
    g.at = Date.now(); g.prediction = null; delete g.projections; g.marketResults = []; g.best = null; g.alts = []; return;
  }

  if (hasStarted(g)) { if (!ready) { g.status = "gone"; g.err = "Already started"; g.at = Date.now(); } return; }
  var r = null; try { r = bzSavedResult(g, marketState, f, ready) || bzTrackedResult(g, marketState); } catch (_eTr) { r = null; }
  if (ready && !r) return;
  g.src = r ? "tracked" : ""; var _ran = !r;
  if (!r) r = await bzPredictCore(f, { verifiedEvent: marketState.verifiedEvent || null });
  if (!ready && !ctx.want) return;
  try { r = bzPublishLegs(r, g, marketState, _ran); } catch (_pub) {}
  g.at = Date.now(); g.err = ""; g.errorDetail = ""; g.diagnostic = r.diagnostic || null; g.eventId = String(g.value);
  if (r.status === "started") { g.marketResults = []; g.best = null; g.alts = []; g.status = "gone"; g.err = String(r.reason || "Already started").slice(0, 160); return; }
  if (r.status === "noline" || r.status === "error") {
    var confirmedNoLines = r.status === "noline" && !/do not match/i.test(String(r.reason || ""));
    g.status = confirmedNoLines ? "noline" : "error";
    g.lineStatus = confirmedNoLines ? "missing" : "unverified";
    g.lineErr = String(r.reason || "No verified active market line").slice(0, 1200);
    g.err = g.lineErr.slice(0, 160); g.errorDetail = g.lineErr;
    if (!g.diagnostic) g.diagnostic = bzDiagnostic("sportybet-market-lookup", g.lineErr, !!r.retry, r.status === "noline" ? "NO_OPEN_TARGET_MARKET" : "SPORTYBET_LOOKUP_FAILED");
    g.prediction = null; delete g.projections; g.marketResults = []; g.best = null; g.alts = []; return;
  }
  g.lineErr = r.lineLookupError || "";
  var legs = Array.isArray(r.legs) ? r.legs : [];
  g.availableMarkets = r.availableMarkets || g.availableMarkets || null;
  g.marketLines = r.marketLines || g.marketLines || null;
  g.marketResults = legs.map(function (x) { return Object.assign({}, x); });
  delete g.prediction;
  delete g.projections;
  g.lineStatus = r.lineLookupError ? "unverified" : (r.sig || g.src === "tracked" ? "loaded" : "no-open-markets");
  g.sig = r.sig || sigOfData(bzLinesOfState(marketState)); g.sbId = String(g.value); g.chk = Date.now();
  if (r.status === "noplay" && r.nodata === true) {
    g.status = "nodata"; g.err = String(r.reason || "No recent stats found").slice(0, 160); g.errorDetail = String(r.reason || "No recent stats found").slice(0, 1200); g.best = null; g.alts = []; g.nPlays = 0; return;
  }
  var res = bestOfGame(Array.isArray(r.alts) ? r.alts : []);
  if (res.best) {
    g.status = "play"; g.best = res.best; g.alts = res.alts && res.alts.length ? res.alts : [res.best];
  } else {
    g.best = null; g.alts = [];
    g.status = "noplay";
    g.err = String(r.reason || "No pick in the five markets cleared the engine's eligibility rules").slice(0, 160);
    g.errorDetail = String(r.reason || g.err).slice(0, 1200);
  }
  return true;
}
/* Design: a chosen league fills the table by itself with what is ready: the background run's predictions and the open picks. Nothing is predicted here, and a game without
   anything ready waits for Predict without being shown as unfinished. */
var fillTurn = 0; document.addEventListener("engine-mode", function () { fillTurn++; });
