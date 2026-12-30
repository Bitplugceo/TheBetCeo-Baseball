/* PART of index.html. */
/* LOCKED INPUT fetchStats: owner order, do not change. */
async function fetchStats(_retry) {
  const lg = curLeague(), A = document.getElementById("teamAName").value.trim(), B = document.getElementById("teamBName").value.trim();
  if (!lg) return fetchDone("❌ Select a league first.", true);
  if (!normName(A) || !normName(B) || normName(A) === normName(B)) return fetchDone("❌ Enter two different teams (home first, then away).", true);
  const f = AppState.fixture;
  if (!f) return fetchDone("❌ Select a SportyBet match from the list: the teams' results are read by their ESPN ids, which come with the match.", true);
  if (!f.homeEspn || !f.awayEspn) return fetchDone("⚠ " + f.home + " v " + f.away + " is not matched to an ESPN game yet (the worker re-checks every few minutes). Try again later.", true);
  const btn = document.getElementById("fetchBtn"), _gen = window.__bzMatchGen || 0, stale = () => (window.__bzMatchGen || 0) !== _gen;
  const _bound = { a: normName(A), b: normName(B), gen: _gen }; g_bzFetchBound = _bound;
  if (btn) { btn.disabled = true; btn._owner = _bound; }
  const asOf = Date.now();
  fetchSpin("Reading the last 10 and H2H for " + A + " and " + B + "…");
  try {
    const d = await bzLoadMatchData(lg, f, asOf);
    if (stale()) { engineDebug("stats for " + A + " v " + B + " discarded (match changed while loading)"); return; }
    const fill = (side, games) => {
      setVal(side + "FTScored", games.map((g) => g.pf).join(",")); setVal(side + "FTAllowed", games.map((g) => g.pa).join(","));
      setVal(side + "1HScored", games.map((g) => isFiniteVal(g.pf1) ? g.pf1 : "").join(",")); setVal(side + "1HAllowed", games.map((g) => isFiniteVal(g.pa1) ? g.pa1 : "").join(","));
      setTag(side + "AutoTag", games.length > 0);
      const it = document.getElementById(side + "IntegrityTag");
      if (it) { it.style.display = games.length ? "inline" : "none"; it.style.color = games.length >= BZ_CONFIG.lastN ? "#2f8f4a" : "#d98a00"; it.textContent = "· " + games.length + "/" + BZ_CONFIG.lastN; }
    };
    fill("a", d.gH); fill("b", d.gA); bzShowGames(f, d, A, B);
    AppState.h2hSets = d.h2h;
    setVal("aFTH2H", d.h2h.map((x) => x.home).join(",")); setVal("bFTH2H", d.h2h.map((x) => x.away).join(","));
    setVal("a1HH2H", d.h2h.map((x) => isFiniteVal(x.h1Home) ? x.h1Home : "").join(",")); setVal("b1HH2H", d.h2h.map((x) => isFiniteVal(x.h1Away) ? x.h1Away : "").join(","));
    setTag("h2hAutoTag", d.h2h.length > 0);
    const N = d.numbers, nOk = !!(N && Number(N.n) >= BZ_CONFIG.minLeagueGames);
    const incomplete = d.gH.length < BZ_CONFIG.minGames || d.gA.length < BZ_CONFIG.minGames;
    AppState.hist = { lk: lg.key, homeEspn: f.homeEspn, awayEspn: f.awayEspn, gH: d.gH, gA: d.gA, at: asOf };
    AppState.lastFetch = { at: asOf, league: lg.key, A, B, nA: d.gH.length, nB: d.gA.length, nH2H: d.h2h.length, sig: statsSig(), truncated: incomplete || !nOk, historySource: "espn", storeNote: nOk ? "" : "ESPN results for " + lg.name + " are still loading (" + (N ? N.n : 0) + "/" + BZ_CONFIG.minLeagueGames + " games)" };
    const msg = (incomplete ? "⚠️ " : "✅ ") + A + " " + d.gH.length + "/" + BZ_CONFIG.lastN + ", " + B + " " + d.gA.length + "/" + BZ_CONFIG.lastN + " · H2H " + d.h2h.length + (d.h2hErr ? " (H2H: " + d.h2hErr + ")" : "") + " · " + lg.name + " · league games " + (N ? N.n : 0);
    try { BZDB.log(incomplete || !nOk ? "WARN" : "SUCCESS", "FETCH", msg); } catch (_e) {}
    if (!nOk) setStatusHTML('<div style="font-weight:bold;">' + escapeHtml("⚠ " + AppState.lastFetch.storeNote + " — NO PLAY until they are in.") + "</div>", "err");
    else if (incomplete) setStatusHTML('<div style="font-weight:bold;">' + escapeHtml("⚠ Last 10 incomplete: " + A + " " + d.gH.length + "/10, " + B + " " + d.gA.length + "/10 — NO PLAY.") + "</div>", "err");
    else setStatusHTML('<div style="font-weight:bold;">' + escapeHtml("Last 10 loaded for both teams ✅" + (d.h2h.length ? " · H2H " + d.h2h.length : "")) + "</div>", "ok");
  } catch (e) {
    AppState.hist = null; AppState.h2hSets = []; bzShowGames();
    AppState.lastFetch = { at: Date.now(), league: lg.key, A, B, nA: 0, nB: 0, nH2H: 0, sig: statsSig(), truncated: true, failed: true, historySource: "espn" };
    ["aAutoTag", "bAutoTag", "h2hAutoTag"].forEach((id) => setTag(id, false));
    ["a", "b"].forEach((side) => PLAYER_FIELDS.forEach((field) => setVal(side + field, "")));
    BZ_H2H_IDS.forEach((id) => setVal(id, ""));
    engineDebug("Fetch Stats exception", { message: String(e && e.message || e) });
    fetchDone("❌ Team history failed: " + (e.message || e) + ". Retry in a moment.", true);
  } finally { if (btn && btn._owner === _bound) { btn._owner = null; btn.disabled = false; } /* the fetch that greyed the button gives it back */ if (g_bzFetchBound === _bound) g_bzFetchBound = null; }
}
/* END LOCKED INPUT */
