/* PART of index.html. */
/* LOCKED INPUT bzFetchHistory: owner order, do not change. */
async function bzFetchHistory(lg, homeEspn, awayEspn, asOf) {
  if (!lg || !/^\d+$/.test(String(homeEspn || "")) || !/^\d+$/.test(String(awayEspn || "")))
    throw new Error("this SportyBet match is not matched to an ESPN game yet, so the teams' results cannot be read");
  const before = bzBucket(Math.min(Number(asOf) || Date.now(), Date.now()), BZ_HIST_TTL_MS);
  const url = BZ_WORKER_URL + "/bz/history?league=" + encodeURIComponent(lg.key) + "&home=" + encodeURIComponent(homeEspn) + "&away=" + encodeURIComponent(awayEspn) + "&before=" + before + "&n=" + BZ_CONFIG.lastN;
  const j = await fetchJson(url, "ESPN history (baseball worker)", BZ_HIST_TTL_MS, 20000);
  if (!j || j.ok !== true) throw new Error("history: " + String(j && (j.message || j.error) || "bad response"));
  if (j.numbers && Number(j.numbers.n) > 0) g_bzNumbers[lg.key] = Object.assign({}, j.numbers, { league: lg.name, key: lg.key, at: Date.now(), store: j.store || null });
  return j;
}
/* END LOCKED INPUT */
function bzTeamGames(rows, opponents, asOf) {
  const avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaNv);
  return GamesUsed.recent(Array.isArray(rows) ? rows : [], asOf).slice(0, BZ_CONFIG.lastN).filter((g) => g && isFiniteVal(g.pf) && isFiniteVal(g.pa)).map((g) => {
    const opp = ((opponents && opponents[g.opp]) || []).filter((x) => x && String(x.id) !== String(g.id) && isFiniteVal(x.pf) && isFiniteVal(x.pa)).slice(0, BZ_CONFIG.lastN);
    const enough = opp.length >= BZ_CONFIG.minOppGames, h1 = opp.filter((x) => isFiniteVal(x.pf1) && isFiniteVal(x.pa1));
    return { id: String(g.id), t: Number(g.t), home: g.home === true, ns: !!g.ns, opp: String(g.opp || ""), oppName: String(g.oppName || ""), pf: Number(g.pf), pa: Number(g.pa),
      pf1: isFiniteVal(g.pf1) ? Number(g.pf1) : NaNv, pa1: isFiniteVal(g.pa1) ? Number(g.pa1) : NaNv, ot: Number(g.ot) || 0,
      oppPF: enough ? avg(opp.map((x) => x.pf)) : NaNv, oppPA: enough ? avg(opp.map((x) => x.pa)) : NaNv,
      oppPF1: h1.length >= BZ_CONFIG.minOppGames ? avg(h1.map((x) => x.pf1)) : NaNv, oppPA1: h1.length >= BZ_CONFIG.minOppGames ? avg(h1.map((x) => x.pa1)) : NaNv };
  });
}
function bzMeetingRow(r, homeTid) {
  if (!r || !r.h || !r.a) return null;
  const tid = String(homeTid == null ? "" : homeTid), isH = tid !== "" && String(r.h.id) === tid, isA = tid !== "" && String(r.a.id) === tid;
  if (isH === isA) return null; /* an empty, prefixed or foreign team id matches neither side: never flip the meeting */
  const q = Array.isArray(r.q) ? r.q : [];
  const hs = isH ? Number(r.hs) : Number(r.as), as = isH ? Number(r.as) : Number(r.hs);
  const whole = (v) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
  const five = q.slice(0, 5), h1ok = five.length === 5 && five.every((x) => Array.isArray(x) && whole(x[0]) && whole(x[1]));
  let h1h = h1ok ? five.reduce((n, x) => n + x[isH ? 0 : 1], 0) : NaNv, h1a = h1ok ? five.reduce((n, x) => n + x[isH ? 1 : 0], 0) : NaNv;
  if (!whole(isH ? r.hs : r.as) || !whole(isH ? r.as : r.hs)) return null;
  if (h1h > hs || h1a > as) { h1h = NaNv; h1a = NaNv; }
  return { eventId: String(r.id), t: Number(r.t), day: Math.floor((Number(r.t) + 3600000) / 86400000), home: hs, away: as, h1Home: h1h, h1Away: h1a,
    ft: hs + as, h1: h1h + h1a, tth: hs, tta: as, hcp: hs - as, ml: hs - as };
}
/* LOCKED INPUT bzFetchH2H: owner order, do not change. */
async function bzFetchH2H(lg, homeEspn, awayEspn, asOf) {
  const before = bzBucket(Math.min(Number(asOf) || Date.now(), Date.now()), 3600000);
  const url = BZ_WORKER_URL + "/bz/h2h?league=" + encodeURIComponent(lg.key) + "&home=" + encodeURIComponent(homeEspn) + "&away=" + encodeURIComponent(awayEspn) + "&before=" + before;
  const j = await fetchJson(url, "ESPN H2H (baseball worker)", BZ_H2H_TTL_MS, 25000);
  if (!j || j.ok !== true) throw new Error("H2H: " + String(j && (j.message || j.error) || "bad response"));
  const rows = (j.meetings || []).map((r) => bzMeetingRow(r, homeEspn)).filter(Boolean).sort((a, b) => b.t - a.t).slice(0, BZ_CONFIG.h2hMax);
  /* a season the source did not answer for is a gap, not a season without a meeting */
  if (rows.length < BZ_CONFIG.h2hMax && (j.errors || []).some((x) => /espn_fetch_failed|espn_summary_unusable|espn_schedule_unusable|espn_http_(?!404\b|410\b)\d{3}/.test(String(x)))) rows.failed = "a season did not load";
  if (rows.failed) { try { _cache.delete(url); } catch (_e) {} } /* a retry must ask again, not reuse the incomplete answer */
  return rows;
}
/* END LOCKED INPUT */
async function bzLoadMatchData(lg, f, asOf) {
  /* the ratings file holds the last five games and the meetings too; only a team with fewer than five stored games is asked for on its own */
  await bzRatings.ready().catch(() => null);
  const own = bzRatings.games(f);
  if (own) { if (own.numbers) g_bzNumbers[lg.key] = Object.assign({}, own.numbers, { league: lg.name, key: lg.key, at: Date.now(), store: null }); return { gH: GamesUsed.recent(own.gH, f.start || asOf).slice(0, BZ_CONFIG.lastN), gA: GamesUsed.recent(own.gA, f.start || asOf).slice(0, BZ_CONFIG.lastN), h2h: own.h2h.slice(0, BZ_CONFIG.h2hMax), h2hErr: "", numbers: leagueStats(lg), store: null, asOf: Number(asOf) || Date.now() }; }
  let h2hErr = "";
  const [hist, h2h] = await Promise.all([bzFetchHistory(lg, f.homeEspn, f.awayEspn, asOf), bzFetchH2H(lg, f.homeEspn, f.awayEspn, asOf).catch((e) => { h2hErr = String(e && e.message || e); return Object.assign([], { failed: h2hErr }); })]);
  const gH = bzTeamGames(hist.home, hist.opponents, f.start || asOf), gA = bzTeamGames(hist.away, hist.opponents, f.start || asOf);
  return { gH, gA, h2h, h2hErr, numbers: leagueStats(lg), store: hist.store || null, asOf: Number(asOf) || Date.now() };
}
