/* PART of index.html. */
function runEngine() {
  setEngineAlert(false);
  const table = document.getElementById("results"), lg = curLeague();
  table.style.display = "table"; table.innerHTML = "<tr><th>Pick</th><th>Projection</th><th>Edge</th><th>Model Grade</th><th>Prediction</th></tr>";
  const rows = [], bridge = window.__bzEngineBridge;
  const nameA = document.getElementById("teamAName").value.trim(), nameB = document.getElementById("teamBName").value.trim();
  const render = () => renderRows(table, rows, lg, nameA, nameB, lg ? leagueStats(lg) : null);
  if (!bridge) { table.innerHTML += '<tr><td colspan="5">NO PLAY — shared market validator did not initialise. Reload the engine.</td></tr>'; return; }
  if (!lg) { BZ_ACTIVE_MARKETS.forEach((mk) => rows.push(noPlay(mk, NaNv, NaNv, "No league selected."))); render(); return; }
  let odds = AppState.odds || {};
  const manual = bzManualOdds();
  const same = (mk) => odds.verified === true && odds[mk] && manual && manual[mk] && Number(odds[mk].line) === Number(manual[mk].line);
  if (manual && BZ_ACTIVE_MARKETS.some((mk) => manual[mk] && !same(mk))) {
    odds = { verified: true, manual: true, fetchedAt: Date.now() };
    BZ_KNOWN_MARKETS.forEach((mk) => { odds[mk] = manual[mk] || null; });
    addIssue("Manual lines used: " + BZ_ACTIVE_MARKETS.filter((mk) => odds[mk]).map((mk) => BZ_MARKETS[mk].label + " " + bzLineBoxValue(mk, odds[mk].line)).join("; ") + ".");
  }
  if (odds.verified !== true || !BZ_ACTIVE_MARKETS.some((mk) => odds[mk])) {
    BZ_ACTIVE_MARKETS.forEach((mk) => rows.push(noPlay(mk, NaNv, NaNv, "No line for this market. Select a match (or type the line) first.")));
    render(); return;
  }
  const blockWhy = odds.manual ? (AppState.fixture && Number(AppState.fixture.start) <= Date.now() ? "ALREADY STARTED: this match reached its scheduled start; select a different match." : "") : bzRunBlockReason(AppState.fixture);
  if (blockWhy) {
    BZ_ACTIVE_MARKETS.forEach((mk) => { if (odds[mk]) rows.push(noPlay(mk, Number(odds[mk].line), NaNv, blockWhy, { keepTracked: true })); });
    render(); return;
  }
  const f = AppState.fixture, lf = AppState.lastFetch;
  const fetchedOk = !!(lf && lf.league === lg.key && normName(lf.A) === normName(nameA) && normName(lf.B) === normName(nameB));
  const statsEdited = fetchedOk && lf.sig !== statsSig();
  let gH, gA, h2h;
  if (fetchedOk && !statsEdited && AppState.hist) { gH = AppState.hist.gH; gA = AppState.hist.gA; h2h = AppState.h2hSets || []; const manualH2H = bzH2HFromInputs(), usableH2H = (rows) => rows.filter((x) => x && isFiniteVal(x.ft)).length; if (usableH2H(h2h) < 2 && usableH2H(manualH2H) > usableH2H(h2h)) h2h = manualH2H; }
  else {
    const A = readTeam("a"), B = readTeam("b"); gH = A.ok ? A.games : []; gA = B.ok ? B.games : [];
    h2h = bzH2HFromInputs();
    if (statsEdited) addIssue("Typed scores differ from the fetched ones: they count only for the check of the last 5 games and the meetings. The projection stays on the team ratings.");
  }
  const corr = trackerCorrelationBlock(lg, nameA, nameB);
  const snap = AppState.marketSnapshot;
  const sportyCat = odds.manual ? BZ_SPORTY_FIRST.catalogue(null, null) : (snap && snap.ev && f && String(snap.fixtureId) === String(f.eventId) ? BZ_SPORTY_FIRST.catalogue(snap.ev.markets, snap.ev.sportyAt || snap.checkedAt) : BZ_SPORTY_FIRST.catalogue(null, null));
  const supplyContext = f && !odds.manual ? BZSupply.cachedContext(f) : null;
  if (f && !odds.manual && !supplyContext) BZSupply.contextFor(f).then((c) => {
    const key = f.home + "|" + f.away + "|" + f.start;
    if (c && AppState.fixture === f && window.__bzSupplyRerun !== key) { window.__bzSupplyRerun = key; runEngine(); }
  }).catch(() => {});
  const res = bzPredictLegs({ lg, gH, gA, ns: !!(f && f.ns), odds, h2h, fixture: f, manual: !!odds.manual, learn: !odds.manual && !!f && !bzOnlyShown(), src: "app", sportyCat, context: supplyContext });
  res.rows.forEach((p) => {
    if (p.pick !== "NO PLAY" && corr[p.marketKey]) { p.blockedPick = p.pick; p.pick = "NO PLAY"; p.grade = "NaN"; p.reason = corr[p.marketKey]; }
    if (p.pick !== "NO PLAY") {
      if (odds.manual) {
        p.manualLine = true; p.reason = (p.reason || "") + " Manual line; not added to Tracked Picks.";
      } else if (!bridge.bookComplete(p.book)) { p.pick = "NO PLAY"; p.grade = "NaN"; p.reason = "Only a listed line is played. " + (p.reason || ""); }
    }
    rows.push(p);
  });
  window.__bzLastModel = { league: lg.name, model: res.model, L: res.L, why: res.why };
  { const h = rows.find((p) => /^LEAGUE (TRUST NOT LOADED|PAUSED)/.test(String(p.reason || ""))); window.__bzHeld = h && f ? { f, lg: lg.name, why: String(h.reason) } : null; }
  render();
  bzRefreshLinesBeside(odds);
  setTimeout(() => { try { table.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (_e) {} }, 300);
}
/* the ratings came after the match was opened: it is predicted once more by itself */
window.bzRatingsCame = () => { const m = window.__bzLastModel, f = AppState.fixture, gen = window.__bzMatchGen || 0; if (m && /team ratings of today/.test(String(m.why || "")) && f && !window.BZ_SHADOW) withErrorBoundary(fetchStats, "fetchStats_ratings")().then(() => { if (AppState.fixture === f && (window.__bzMatchGen || 0) === gen) runEngine(); }); };
function bzH2HFromInputs() {
  const a = parseSeries("aFTH2H"), b = parseSeries("bFTH2H"), a1 = parseSeries("a1HH2H"), b1 = parseSeries("b1HH2H");
  const n = Math.min(a.length, b.length, BZ_CONFIG.h2hMax), out = [];
  for (let i = 0; i < n; i++) {
    if (!Number.isSafeInteger(a[i]) || !Number.isSafeInteger(b[i]) || a[i] < 0 || b[i] < 0 || a[i] === b[i]) continue; /* baseball has no level final score */
    let h1h = Number.isSafeInteger(a1[i]) && a1[i] >= 0 ? a1[i] : NaNv, h1a = Number.isSafeInteger(b1[i]) && b1[i] >= 0 ? b1[i] : NaNv;
    if (h1h > a[i] || h1a > b[i]) { h1h = NaNv; h1a = NaNv; }
    out.push({ eventId: "typed" + i, t: Date.now() - (i + 1) * 86400000, home: a[i], away: b[i], h1Home: h1h, h1Away: h1a, ft: a[i] + b[i], h1: h1h + h1a, tth: a[i], tta: b[i], hcp: a[i] - b[i], ml: a[i] - b[i] });
  }
  return out;
}
