/* PART of index.html. Inside , piece 6 of 15. */
function bzH2HEvidence(h2, mk, side, line) {
  if (h2 && h2.failed) return { status: "GAP", eligible: h2.length, used: h2.length, support: null, against: null, push: null, required: null, vetoApplied: true, reason: "MEETINGS_NOT_LOADED", meetings: [] };
  /* Design: only meetings that hold a value for this market count. Fewer than two say nothing, so the check is not applied then: two teams that never met are no reason against a pick. */
  const valueOf = (x) => { const v = x && x[mk]; return Number.isSafeInteger(v) && (bzSided(mk) ? true : mk === "ft" ? v > 0 : v >= 0) ? v : null; }, latest = bzH2HLatest(h2).filter((x) => BZ_MARKETS[mk] && x[mk] != null && valueOf(x) != null), n = latest.length;
  if (n < 2) return { status: "UNAVAILABLE", eligible: (Array.isArray(h2) ? h2.length : 0), used: n, support: null, against: null, push: null, required: null, vetoApplied: false, reason: "AT_LEAST_2_VALID_H2H_MEETINGS_REQUIRED", meetings: latest };
  const values = latest.map(valueOf);
  let support = 0, against = 0, push = 0;
  values.forEach((v) => {
    if (v === Number(line)) push++;
    else if ((side === "OVER") === (v > Number(line))) support++;
    else against++;
  });
  /* Design: a meeting that ended exactly on the line says nothing, so it is left out before the 60% are counted. Fewer than two that decide: the last five games decide alone. */
  const decided = support + against;
  if (decided < 2) return { status: "UNAVAILABLE", eligible: h2.length, used: n, support, against, push, required: null, vetoApplied: false, reason: "FEWER_THAN_2_DECIDED_H2H_MEETINGS", meetings: latest };
  const required = bzH2HRequiredHits(decided);
  return { status: support >= required ? "PASS" : "FAIL", eligible: (Array.isArray(h2) ? h2.length : 0), used: n, n, support, against, push, required, requiredHits: required, vetoApplied: true, meetings: latest };
}
function bzH2HGateReason(hh) { return hh.status === "GAP" ? "the list of past meetings could not be loaded completely, try again" : hh.status === "UNAVAILABLE" ? "H2H: fewer than two meetings that decide" : "H2H " + hh.support + "/" + (hh.support + hh.against) + " (need " + hh.required + ")"; }
/* the last five games on the pick's market, line and side: of both teams, or of the one team a team total is about. A run line or a winner: the margin seen from the home side, as its line is */
function bzFormEvidence(games, mk, side, line) {
  const val = { ft: (g) => g.pf + g.pa > 0 ? g.pf + g.pa : NaNv, h1: (g) => g.pf1 + g.pa1, tth: (g) => g.pf, tta: (g) => g.pf, hcp: (g, t) => (t === "A" ? 1 : -1) * (g.pf - g.pa), ml: (g, t) => (t === "A" ? 1 : -1) * (g.pf - g.pa) }[mk], teams = {};
  if (val) (mk === "tth" ? ["A"] : mk === "tta" ? ["B"] : ["A", "B"]).forEach((t) => { teams[t] = ((games && games[t]) || []).slice(0, BZ_CONFIG.lastN).map((g) => (g ? val(g, t) : NaNv)); });
  return engineRule.form(teams, line, side);
}
