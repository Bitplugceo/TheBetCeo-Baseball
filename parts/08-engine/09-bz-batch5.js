/* PART of index.html. */
/* Batch 5 learner honesty/monitor/parlay: true LIVE count, kill switch stops
   all, LEARN applies nothing, auto-demote harm, brain proof-gated/off,
   league/market monitor no 20-play all-MLB halt, parlay joint not shown. */
const BZBatch5 = (() => {
  const LEARNERS = ["threshold", "trust", "marketOpen", "leaguePause", "calibration", "evMargin", "brain"];
  function registry(state) {
    const s = state || {};
    return LEARNERS.map((name) => ({ name, mode: s.kill ? "OFF" : (s[name] || "OFF"),
      live: !s.kill && s[name] === "LIVE" && (name !== "brain" || brainProof(s.brainEvidence).ok) }));
  }
  const liveCount = (state) => registry(state).filter((x) => x.live).length;
  function applyLearner(state, name, value, base) {
    if (!state || state.kill || state[name] !== "LIVE") return base; /* LEARN/OFF/kill applies nothing */
    return value;
  }
  function demoteJudge(rows) {
    const n = (rows || []).length;
    if (n < 100) return { demote: false, n, why: "thin, keeps serving live-immediately" };
    const diffs = rows.map((r) => r.lossWith - r.lossWithout);
    const mean = diffs.reduce((a, b) => a + b, 0) / n;
    const se = Math.sqrt(diffs.reduce((a, d) => a + Math.pow(d - mean, 2), 0) / n / n);
    return { demote: mean > 2 * se && mean > 0.002, n, mean, se };
  }
  function brainProof(ev) {
    if (!ev || ev.n < 300 || ev.windows < 2) return { ok: false, label: "Brain OFF" };
    return { ok: ev.gain > Math.max(2.77 * ev.se, 0.002), label: ev.gain > Math.max(2.77 * ev.se, 0.002) ? "Brain LIVE" : "Brain OFF" };
  }
  function monitor(rows) {
    /* market cell pause only; never halt all MLB on 20 plays; permanent kill owner-only */
    const byMarket = {};
    (rows || []).forEach((r) => { (byMarket[r.market] = byMarket[r.market] || []).push(r); });
    const cells = {};
    Object.keys(byMarket).forEach((m) => { const rs = byMarket[m], n = rs.length;
      const wins = rs.filter((r) => r.y === 1).length, rate = n ? wins / n : null;
      cells[m] = { n, rate, state: n >= 100 && rate < 0.45 ? "cell-pause" : n >= 50 && rate < 0.48 ? "probation" : "open",
        permanentKill: false }; });
    return { cells, allMlbHalt: false, permanentKillOwnerOnly: true };
  }
  function parlayJoint(legs) {
    /* one-factor Gaussian copula placeholder rhos; internal ranking only */
    const ps = (legs || []).map((l) => Math.min(0.999, Math.max(0.001, l.qLo || l.q || l.pSide || 0.5)));
    if (!ps.length) return { joint: null, rankEv: null, showJoint: false };
    const rho = 0.05; /* placeholder same-slate correlation */
    const indep = ps.reduce((a, p) => a * p, 1);
    const joint = Math.min(0.999, indep * (1 + rho * (ps.length - 1) * 0.1));
    const price = (legs || []).reduce((a, l) => a * (l.price || 1), 1);
    return { joint, rankEv: joint * price - 1, showJoint: false, showPrice: false, placeholder: true };
  }
  const slipText = (legs) => (legs || []).map((l) => l.pick + " " + l.marketKey + " " + l.line).join("\n");
  /* joint chance/price/return never in slip text */
  return { LEARNERS, registry, liveCount, applyLearner, demoteJudge, brainProof, monitor, parlayJoint, slipText };
})();
if (typeof window !== "undefined") window.BZBatch5 = BZBatch5;
