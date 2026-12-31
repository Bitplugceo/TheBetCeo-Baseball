/* PART of index.html. Inside , piece 6 of 15. */
function bzLeaguesForDay(dk) {
  var c = LCACHE[dk], res = { leagues: {}, total: 0, failedPages: [], at: c ? c.at : null };
  if (!c) return res;
  Object.keys(c.lists).forEach(function (k) {
    var fixtures = (c.lists[k] || []).filter(function (f) { return bzUpcomingFixture(f); }), n = fixtures.length;
    if (!n) return;
    res.total += n;
    if (BZ_LEAGUES[k]) res.leagues[k] = n;
  });
  res.failedPages = Object.keys(c.errs);
  return res;
}
/* LOCKED INPUT fetchFixtures: owner order, do not change. */
async function fetchFixtures(lg, dayOffset) {
  const b = watDayBounds(dayOffset), s = b[0], e = b[1], out = new Map(), errs = [];
  try {
    const d = await sportyTT("list?league=" + encodeURIComponent(lg.key), 30000, 20000);
    if (d && (d.error || d.err)) errs.push(lg.name + ": " + String(d.error || d.err).slice(0, 160));
    bzSportyListRows(d, lg).forEach((f) => {
      if (f.start < s || f.start >= e || f.start <= Date.now()) return;
      /* a game without a kept line stays: it is asked for before it is shown or predicted */
      if (!f.sportyBetIds.length && !/^sr:match:/i.test(String(f.bookEventId || ""))) return;
      out.set(String(f.eventId), f);
    });
  } catch (er) { errs.push(lg.name + ": " + (er && er.message || er)); }

  return { list: [...out.values()].sort((a, b) => a.start - b.start), errs, retrievalComplete: errs.length === 0, coverageVerified: false, complete: false, completenessReason: "SportyBet list pagination / total-count metadata is not exposed or independently verified by this client. Results are partial-or-unknown, never certified complete." };
}
/* END LOCKED INPUT */
function bzSamePlayer(a, b) { return bzVerifiedSamePlayer(a, b); }
function bzMatchIdentity(providerHome, providerAway, fixtureHome, fixtureAway) {
  const ph = normName(providerHome), pa = normName(providerAway);
  const hh = bzSamePlayer(providerHome, fixtureHome), ha = bzSamePlayer(providerHome, fixtureAway), ah = bzSamePlayer(providerAway, fixtureHome), aa = bzSamePlayer(providerAway, fixtureAway);
  const knownNamesMatch = (!ph || hh || ha) && (!pa || ah || aa);
  const pairMatches = !ph || !pa || (hh && aa) || (ha && ah);
  return { ok: knownNamesMatch && pairMatches, orientationVerified: !!(ph && pa && hh && aa) };
}
/* LOCKED INPUT getLines: owner order, do not change. */
async function getLines(f, fresh, verifiedEvent) {
  const reusable = verifiedEvent && verifiedEvent.ev && verifiedEvent.bookEventId &&
    Number.isFinite(Number(verifiedEvent.checkedAt)) && Date.now() - Number(verifiedEvent.checkedAt) >= 0 &&
    Date.now() - Number(verifiedEvent.checkedAt) <= AP_MARKET_TTL;
  const result = reusable ? verifiedEvent : await bzFetchVerifiedPrematchEvent(f, !!fresh);
  if (!result.ev) return { err: result.err || "SportyBet event verification failed", started: !!result.started, transient: !!result.transient, stage: "sportybet-event-verification" };
  const ev = result.ev, eventRef = result.bookEventId, markets = Array.isArray(ev.markets) ? ev.markets : [];
  const ids = BZ_ACTIVE_MARKETS.map((mk) => Number(BZ_MARKETS[mk].id));
  const _wanted = markets.filter((m) => ids.includes(Number(m.id))), _open = _wanted.filter((m) => String(m.status == null ? 0 : m.status) === "0");
  const lines = Object.assign(bzLinesFromMarkets(markets, eventRef, ev), { ownIds: _wanted.filter((m) => m.sporty === true).map((m) => String(m.id)) /* SportyBet's own list shows this line too */, marketsPresent: _wanted.length, marketsOpen: _open.length,
    openIds: _open.map((m) => Number(m.id) + (String(m.specifier || "") ? "[" + String(m.specifier).slice(0, 40) + "]" : "")).slice(0, 6).join(", "), lookupId: result.id, bookEventId: eventRef });
  const parseIssues = bzExpectedOpenTotalMarketIssues(markets, lines);
  if (parseIssues.length && !BZ_ACTIVE_MARKETS.some((mk) => lines[mk])) return { err: "SportyBet has open market(s) that could not be parsed exactly: " + parseIssues.join(", ") + ". Retry; no selection was generated from incomplete market data.", transient: true, stage: "sportybet-market-parse" };
  if (parseIssues.length) lines.marketWarning = "Open market not used because it had no exact pair: " + parseIssues.join(", ");
  return lines;
}
/* END LOCKED INPUT */
function histFor(lg, asOf, f) {
  return bzLoadMatchData(lg, f, asOf);
}
function guard(lg, f) {
  const day = watDayKey(f.start), nA = normName(f.home), nB = normName(f.away), pair = [nA, nB].sort().join("|"), out = {};
  BZ_ACTIVE_MARKETS.forEach((mk) => {
    const sameDayPicks = g_tracker.picks.filter((p) => !p.lean && p.resultStatus !== "void" && p.marketKey === mk && (p.leagueKey || leagueKeyOf(p.league)) === lg.key && watDayKey(p.eventDate || p.createdAt) === day && p.eventId !== f.eventId);
    const names = (p) => [normName(p.homeTeam), normName(p.awayTeam)];
    const pairN = sameDayPicks.filter((p) => names(p).slice().sort().join("|") === pair).length, plA = sameDayPicks.filter((p) => names(p).includes(nA)).length, plB = sameDayPicks.filter((p) => names(p).includes(nB)).length;
    if (pairN >= BZ_CONFIG.maxPairPicksPerDay) out[mk] = "Correlation guard: " + pairN + " pick(s) already on this pairing on this day.";
    else if (Math.max(plA, plB) >= BZ_CONFIG.maxPlayerPicksPerDay) out[mk] = "Correlation guard: " + Math.max(plA, plB) + " picks on this day already involve one of these teams.";
  });
  return out;
}
function trackIt(r, f, lg, plays) {
  if (Number(f.start) <= Date.now()) return; /* the game started while its line was looked at */
  const r1 = (v) => isFiniteVal(v) ? Math.round(Number(v) * 1000) / 1000 : NaNv;
  /* Design: what is tracked reaches down to the chosen lowest grade; A and B always are */
  plays = plays.filter((p) => gradeRank(p.grade) >= Math.min(gradeRank("B"), gradeRank(S.cfg.minGrade || "C"))); if (!plays.length) return;
  plays.forEach((p) => {
    const sig = f.eventId + "|" + p.mk, ex = g_tracker.picks.find((x) => x.signature === sig);
    const fields = { line: p.line, paid: p.paid || undefined, priceReceipt: p.priceReceipt || PriceReceipt.missing(p, "NO_PRICE_PASS_RECEIPT"), reach: p.reach || undefined, dq: p.dq || undefined, side: p.side, pick: p.pick, grade: p.grade, noHistory: p.noHistory === true, mv: BZ_MODEL_VERSION, modelVersion: BZ_MODEL_VERSION, proj: isFiniteVal(p.proj) ? Math.round(p.proj * 10) / 10 : NaNv, edge: isFiniteVal(p.edge) ? Math.round(p.edge * 100) / 100 : NaNv, prob: r1(p.pSide), probAdj: r1(p.pAdj), pPush: r1(p.pPush || 0) };
    if (isFiniteVal(p.midLine)) Object.assign(fields, { midLine: Number(p.midLine), midPick: p.midPick || null, bufferSteps: p.bufferSteps || null });
    if (ex || bzOnePick.firstPick([f.eventId, f.bookEventId, f.sourceEventId], p.mk)) return; /* one pick: it follows the line by itself */
    g_tracker.picks.unshift(Object.assign({ signature: sig, rule: engineRule.tag(), eventId: f.eventId, leagueKey: lg.key, league: lg.name, homeTeam: f.home, awayTeam: f.away, pairKey: [normName(f.home), normName(f.away)].sort().join("|"), eventDate: f.start, createdAt: Date.now(), marketKey: p.mk, market: BZ_MARKETS[p.mk].label, lk: lg.key, espnId: String(f.espnId || ""), hid: String(f.homeEspn || ""), sourceEventId: String(f.sourceEventId || ""), bookEventId: String(f.bookEventId || ""), sportyBetIds: Array.isArray(f.sportyBetIds) ? f.sportyBetIds.slice(0, 6) : [], resultStatus: "pending", actual: NaNv, build: BZ_BUILD }, window.BZ_SHADOW ? { src: "shadow", autoPick: true } : {}, fields));
  });
  trackerSave(); renderTracker(); syncPicksToWorker(); r.tracked = true;
}
function bzH2HRequiredHits(n) { return engineRule.need(n); }
function bzH2HLatest(h2) {
  const seen = new Set(), rows = [];
  (Array.isArray(h2) ? h2 : []).forEach((x) => {
    if (!x || x.eventId == null || !String(x.eventId).trim()) return;
    const id = String(x.eventId), t = Number(x.t);
    if (seen.has(id) || !Number.isFinite(t) || t <= 0) return;
    seen.add(id); rows.push(x);
  });
  rows.sort((a,b) => Number(b.t)-Number(a.t));
  return rows.slice(0, BZ_CONFIG.h2hMax);
}
function bzH2HEvidence(h2, mk, side, line) {
  if (h2 && h2.failed) return { status: "GAP", eligible: h2.length, used: h2.length, support: null, against: null, push: null, required: null, vetoApplied: true, reason: "MEETINGS_NOT_LOADED", meetings: [] };
  /* Design: only meetings that hold a value for this market count. Fewer than two say nothing, so the check is not applied then: two teams that never met are no reason against a pick. */
  const valueOf = (x) => { const v = x && x[mk]; return Number.isSafeInteger(v) && (bzSided(mk) ? true : mk === "ft" ? v > 0 : v >= 0) ? v : null; }, latest = bzH2HLatest((Array.isArray(h2) ? h2 : []).filter((x) => x && BZ_MARKETS[mk] && x[mk] != null && valueOf(x) != null)), n = latest.length;
  if (n < 2) return { status: "UNAVAILABLE", eligible: (Array.isArray(h2) ? h2.length : 0), used: n, support: null, against: null, push: null, required: null, vetoApplied: false, reason: "AT_LEAST_2_VALID_H2H_MEETINGS_REQUIRED", meetings: latest };
  const values = latest.map(valueOf);
  let support = 0, against = 0, push = 0;
  values.forEach((v) => {
    if (v === Number(line)) push++;
    else if ((side === "OVER") === (v > Number(line))) support++;
    else against++;
  });
  /* Design: a meeting that ended exactly on the line says nothing, so it is left out before the 60% are counted. Fewer than two that decide: the last ten games decide alone. */
  const decided = support + against;
  if (decided < 2) return { status: "UNAVAILABLE", eligible: h2.length, used: n, support, against, push, required: null, vetoApplied: false, reason: "FEWER_THAN_2_DECIDED_H2H_MEETINGS", meetings: latest };
  const required = bzH2HRequiredHits(decided);
  return { status: support >= required ? "PASS" : "FAIL", eligible: (Array.isArray(h2) ? h2.length : 0), used: n, n, support, against, push, required, requiredHits: required, vetoApplied: true, meetings: latest };
}
function bzH2HGateReason(hh) { return hh.status === "GAP" ? "the list of past meetings could not be loaded completely, try again" : hh.status === "UNAVAILABLE" ? "H2H: fewer than two meetings that decide" : "H2H " + hh.support + "/" + (hh.support + hh.against) + " (need " + hh.required + ")"; }
/* the last ten games on the pick's market, line and side: of both teams, or of the one team a team total is about. A run line or a winner: the margin seen from the home side, as its line is */
function bzFormEvidence(games, mk, side, line) {
  const val = { ft: (g) => g.pf + g.pa > 0 ? g.pf + g.pa : NaNv, h1: (g) => g.pf1 + g.pa1, tth: (g) => g.pf, tta: (g) => g.pf, hcp: (g, t) => (t === "A" ? 1 : -1) * (g.pf - g.pa), ml: (g, t) => (t === "A" ? 1 : -1) * (g.pf - g.pa) }[mk], teams = {};
  if (val) (mk === "tth" ? ["A"] : mk === "tta" ? ["B"] : ["A", "B"]).forEach((t) => { teams[t] = ((games && games[t]) || []).map((g) => (g ? val(g, t) : NaNv)); });
  return engineRule.form(teams, line, side);
}
