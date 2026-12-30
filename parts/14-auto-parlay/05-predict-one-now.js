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
    var message = String(marketState && marketState.error || "SportyBet no longer has an open, parseable line in any of the five markets.");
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
async function fillReady() {
  if (!S || S.run.forgot || ctx.running || ctx.filling || !S.cfg.leagues.length || !$("apModal").classList.contains("open")) return 0;
  ctx.filling = true; var dk = dayKeyOf(S.cfg.day), n = 0, had = {}, fillTag = engineRule.tag(), wish = function () { return [dayKeyOf(S.cfg.day), S.cfg.leagues.join(), engineRule.tag(), fillTurn].join("|"); }, asked = wish(), stop = function () { return ctx.running || S.run.forgot || dk !== dayKeyOf(S.cfg.day); };
  try {
    try { await Promise.race([pullSavedPredictions(false), sleep(4000)]); } catch (_p) {}
    Object.keys(S.games).forEach(function (k) { had[k] = 1; });
    for (var i = 0; i < S.cfg.leagues.length && !stop(); i++) { try { await discover(S.cfg.leagues[i], dk); } catch (_d) { var _say = "Games of " + leagueLabel(S.cfg.leagues[i]) + " could not be loaded, tap Build my slip again"; if (String(ctx.lastErr).indexOf(_say) < 0) ctx.lastErr = (ctx.lastErr ? ctx.lastErr + "; " : "") + _say; } }
    var list = stop() ? [] : scopeGames(dk);
    for (var j = 0; j < list.length && !stop(); j++) {
      var g = list[j], ids = [g.value, g.bookEventId, g.sourceEventId].filter(Boolean), pub = bzOnePick.stamp(ids), at = bzSavedAtOf(g), done = false;
      var again = g.status !== "play" && g.status !== "noplay" || g.src === "tracked" && (Date.now() - Number(g.at) > 6e5 || at !== Number(g.svAt || 0) || pub !== g.pub || g.sig && BZ_ACTIVE_MARKETS.some(function (mk) { var v = g.marketLines && g.marketLines[mk]; return isFiniteVal(v) && (!g.sig[mk] || g.sig[mk][0] !== Number(v)); }));
      if (!again) continue;
      if (pub || at) { try { done = await predictOne(g, true) === true; } catch (_g) {} }
      if (done) n++; else if (g.status === "pending" && !had[g.key]) delete S.games[g.key];
    }
    if (!S.run.forgot) save(); /* also what only went out or was brought up to date */ if (n) render();
  } finally { ctx.filling = false; if (S && S.run.forgot) S.games = {}; if (S) render(); }
  if (fillTag !== engineRule.tag() && S && !S.run.forgot) fillSoon(); /* the mode changed while filling: what it reset waits to be filled in the new mode */
  else if (S && !S.run.forgot && asked !== wish()) fillSoon(); /* another day, other leagues or a mode that went there and back while filling: the new choice is filled too */
  return n;
}
function fillSoon() { fillReady().catch(function (e) { ctx.lastErr = String(e && e.message || e); }); }
function normGrade(g) { var k = String(g == null ? "" : g).trim().toUpperCase(); return k === "NAN" ? "" : k; }
function candidateKey(p) { return String(p && p.mk || p && p.marketKey || "") + "|" + String(p && p.pick || "") + "|" + (isFiniteVal(p && p.line) ? String(Number(p.line)) : ""); }
function edgePct(p) { var l = Number(p && p.line), e = Number(p && p.edge); return isFinite(l) && l !== 0 && isFinite(e) ? Math.abs(e / l) * 100 : 0; }
function h2hPass(p) { return !!(p && p.h2hEvidence && p.h2hEvidence.status === "PASS"); }
function bzSelectLock(plays) {
  var valid = (plays || []).filter(function (p) { return isFullPlay(p) && isFinite(strength(p)); });
  if (!valid.length) return null;
  var pool = valid;
  if (pool.length === 1) return pool[0];
  return pool.reduce(function (a, b) {
    var ap = strength(a), bp = strength(b);
    if (Math.abs(bp - ap) > 0.000001) return bp > ap ? b : a;
    var ag = gradeRank(a.grade), bg = gradeRank(b.grade);
    if (bg !== ag) return bg > ag ? b : a;
    var ae = edgePct(a), be = edgePct(b);
    if (Math.abs(be - ae) > 0.0001) return be > ae ? b : a;
    if (h2hPass(b) !== h2hPass(a)) return h2hPass(b) ? b : a;
    return Math.abs(Number(b.edge) || 0) > Math.abs(Number(a.edge) || 0) ? b : a;
  });
}
var LCACHE = {}, LTTL = 300000;
var AP_MARKET_CACHE = Object.create(null), AP_MARKET_TTL = 10 * 60000;
var AP_PREFETCH_MAP = Object.create(null), AP_PREFETCH_AHEAD = 3, AP_PREFETCH_MAX_AGE = 10 * 60000;
function pruneAutoMarketCache() {
  var keys = Object.keys(AP_MARKET_CACHE), cutoff = Date.now() - AP_MARKET_TTL * 8;
  keys.forEach(function (k) { if (!AP_MARKET_CACHE[k] || Number(AP_MARKET_CACHE[k].at) < cutoff) delete AP_MARKET_CACHE[k]; });
  keys = Object.keys(AP_MARKET_CACHE);
  if (keys.length > 300) keys.sort(function (a, b) { return Number(AP_MARKET_CACHE[a].at) - Number(AP_MARKET_CACHE[b].at); })
    .slice(0, keys.length - 300).forEach(function (k) { delete AP_MARKET_CACHE[k]; });
}
var tick = function () { return new Promise(function (r) { setTimeout(r, 0); }); };
function bookComplete(k) { return !!(k && k.eventId && k.marketId && k.outcomeId && (String(k.specifier == null ? "" : k.specifier).trim() || String(k.marketId) === "251")); }
/* LOCKED INPUT fetchT: owner order, do not change. */
function fetchT(url, init, ms) {
  var ctl = new AbortController(), to = setTimeout(function () { ctl.abort(); }, ms || 15000);
  return fetch(url, Object.assign({}, init || {}, { signal: ctl.signal })).finally(function () { clearTimeout(to); });
}
/* END LOCKED INPUT */
function leagueCacheFresh(dk) { var c = LCACHE[dk]; return !!(c && Date.now() - c.at < LTTL); }
function autoMarketCacheKey(f) {
  var ids = (Array.isArray(f && f.sportyBetIds) ? f.sportyBetIds : []).concat([f && f.eventId, f && f.bookEventId, f && f.sourceEventId]);
  return ids.map(function (x) { return String(x == null ? "" : x).trim(); }).filter(Boolean).join("|") || String(f && f.home || "") + "|" + String(f && f.away || "");
}
function autoFixtureFromGame(g) {
  return { eventId: g.value, sportyBetIds: g.sportyBetIds || [g.value], bookEventId: g.bookEventId || g.sourceEventId || g.value,
    sourceEventId: g.sourceEventId || "", home: g.home, away: g.away, homeId: g.homeId || g.homeTeamId || "", awayId: g.awayId || g.awayTeamId || "",
    start: startMs(g), lk: g.league, espnId: g.espnId || "", homeEspn: g.homeEspn || "", awayEspn: g.awayEspn || "", ns: !!g.ns, fixtureSource: g.fixtureSource || "",
    verifiedEvent: g.verifiedEvent || null, marketSnapshot: g.marketSnapshot || null, marketCheckedAt: g.marketCheckedAt || 0, eligible: g.eligible === true };
}
