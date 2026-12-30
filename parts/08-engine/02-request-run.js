/* PART of index.html. */
/* Design: Run answers at once. Pressed while the match is still loading it is remembered and runs the moment the stats
   are in; after BZ_RUN_WAIT_MS it runs with what is there, so it can never hang. */
let g_bzLoad = null, g_bzRunQueued = 0;
const BZ_RUN_WAIT_MS = 12000;
function bzHomeEligible(rows, lg, A, B) {
  if (!rows || !lg) return null;
  const held = trackerCorrelationBlock(lg, A, B);
  return rows.map((p) => {
    if (p.pick === "NO PLAY") return p;
    const why = held[p.marketKey];
    return why ? Object.assign({}, p, { pick: "NO PLAY", grade: "NaN", blockedPick: p.pick, reason: why }) : p;
  });
}
/* Owner's order of 30 Dec 2026: a chosen match that is predicted already shows its table by itself, as if Run was pressed. Until Run is pressed it is only shown: no pick is saved and the learner writes nothing. */
let g_bzShown = null;
function bzOnlyShown() { return !!g_bzShown && g_bzShown === AppState.fixture; }
function bzShowPredicted(f) {
  if (window.BZ_SHADOW || AppState.fixture !== f || g_bzRunFor === f || !BZ_ACTIVE_MARKETS.some((mk) => bzNewestSaved(bzIdsOf(f), mk))) return;
  g_bzShown = f; bzRequestRun().catch((e) => reportSoftFailure("show-predicted", e));
}
/* the Run button */
let g_bzRunFor = null;
function bzRunPressed() { g_bzShown = null; g_bzRunFor = AppState.fixture; return bzRequestRun(); }
function bzRequestRun() {
  const f0 = AppState.fixture, lf0 = AppState.lastFetch, id = ++g_bzRunQueued, gen = window.__bzMatchGen || 0;
  if (!g_bzLoad && f0 && lf0 && lf0.failed) { const load = withErrorBoundary(fetchStats, "fetchStats_runRetry")(); g_bzLoad = { f: f0, load }; load.then(() => { if (g_bzLoad && g_bzLoad.load === load) g_bzLoad = null; }); }
  const L = g_bzLoad;
  if (!L || L.f !== AppState.fixture) { runEngine(); return Promise.resolve(true); }
  const table = document.getElementById("results"), saved = bzHomeEligible(bzSavedRowsFor(L.f, AppState.odds, curLeague()), curLeague(), L.f.home, L.f.away);
  if (table && saved) { table.style.display = "table"; table.innerHTML = "<tr><th>Pick</th><th>Projection</th><th>Edge</th><th>Model Grade</th><th>Prediction</th></tr>"; renderRows(table, saved, curLeague(), L.f.home, L.f.away, leagueStats(curLeague())); }
  else if (table) { table.style.display = "table"; table.innerHTML = '<tr><td colspan="5"><span class="spinner"></span>Predicting as soon as the last 10 are in…</td></tr>'; }
  return Promise.race([L.load, new Promise((r) => setTimeout(r, BZ_RUN_WAIT_MS))]).then(() => { if (id !== g_bzRunQueued || AppState.fixture !== L.f || gen !== (window.__bzMatchGen || 0)) return false; runEngine(); return true; });
}
window.bzRequestRun = bzRequestRun;
function relabel() {
  const a = String((document.getElementById("teamAName") || {}).value || "").trim() || "Home team", b = String((document.getElementById("teamBName") || {}).value || "").trim() || "Away team";
  [["aFTH2H", a, "runs"], ["bFTH2H", b, "runs"], ["a1HH2H", a, "first five innings"], ["b1HH2H", b, "first five innings"]].forEach((x) => { const el = document.getElementById(x[0]); if (el) { el.placeholder = x[1] + " " + x[2] + " in H2H, newest first"; el.setAttribute("aria-label", x[1] + " " + x[2] + " in H2H, newest to oldest, max " + BZ_CONFIG.h2hMax); } });
  const ha = document.getElementById("teamAHead"), hb = document.getElementById("teamBHead");
  if (ha) ha.textContent = a + " - Overall"; if (hb) hb.textContent = b + " - Overall";
}

let g_bzFetchBound = null;
function bzBoundNames() {
  const f = AppState.fixture, lf = AppState.lastFetch;
  if (f) return [normName(f.home), normName(f.away)];
  if (lf) return [normName(lf.A), normName(lf.B)];
  if (g_bzFetchBound) return [g_bzFetchBound.a, g_bzFetchBound.b];
  return null;
}
function bzInvalidateMatchup() {
  window.__bzMatchGen = (window.__bzMatchGen || 0) + 1;
  g_bzFetchBound = null;
  AppState.fixture = null; AppState.lastFetch = null; AppState.hist = null; AppState.h2hSets = null; AppState.odds = null; AppState.sportyEvent = null; AppState.marketSnapshot = null;
  setVal("fixtureSelect", "");
  [["aAutoTag", false], ["bAutoTag", false], ["h2hAutoTag", false], ["mAutoTag", false]].forEach((x) => setTag(x[0], x[1]));
  ["a", "b"].forEach((side) => PLAYER_FIELDS.forEach((field) => setVal(side + field, "")));
  BZ_H2H_IDS.concat(BZ_ALL_LINE_INPUTS).forEach((id) => setVal(id, ""));
  ["aIntegrityTag", "bIntegrityTag"].forEach((id) => { const el = document.getElementById(id); if (el) el.textContent = ""; });
  ["fetchStatus", "marketAutoStatus"].forEach((id) => setStatus(id, ""));
}
