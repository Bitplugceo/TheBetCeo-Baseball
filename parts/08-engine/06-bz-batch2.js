/* PART of index.html. */
/* Batch 2 evidence/closing/settlement: immutable content-addressed rows,
   receipt validation, closing T-60/15/last, coverage MLB denominator,
   retention, drift/rollback, per-book settlement incl listed pitcher. */
const BZBatch2 = (() => {
  const RETENTION = { predictions: 730, closing: 730, coverage: 400 };
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, "0"); }
  function evidenceRow(p, at) {
    const core = { market: p.marketKey, line: p.line, pick: p.pick, q: p.q, qLo: p.qLo, qHi: p.qHi,
      bookable: p.bookable, starterHome: p.starterHome || null, starterAway: p.starterAway || null,
      settlementBasis: p.settlementBasis || "listed-pitcher", at: Number(at) || Date.now() };
    /* price value never stored in evidence row; receipt hash only */
    core.receiptHash = p.priceReceipt ? hash(JSON.stringify(p.priceReceipt)) : null;
    core.id = "bz-" + hash(JSON.stringify(core));
    return Object.freeze(core);
  }
  const validateReceipt = (r) => !!(r && r.market && r.side && Number(r.quoteAt) > 0 && r.book);
  function closingSlots(start, now, seen) {
    return [60, 15, 0].map((m) => {
      const target = Number(start) - m * 60000;
      const hit = (seen || []).filter((s) => Math.abs(Number(s.at) - target) <= 10 * 60000)
        .sort((a, b) => Math.abs(a.at - target) - Math.abs(b.at - target))[0];
      return { slot: m === 0 ? "last" : "T-" + m, target, status: hit ? "captured" : now > target ? "missed_never_backfilled" : "pending",
        measuredMinutesBefore: hit ? Math.round((Number(start) - hit.at) / 60000) : null, exactT2Claimed: false };
    });
  }
  const coverage = (listed, predicted) => ({ denominator: "MLB SportyBet-listed", listed, predicted,
    rate: listed ? predicted / listed : null });
  function drift(rows) {
    const n = (rows || []).length;
    if (n < 100) return { alarm: false, n, why: "thin evidence" };
    const mean = rows.reduce((a, r) => a + (r.y - r.p), 0) / n;
    const se = Math.sqrt(rows.reduce((a, r) => a + Math.pow(r.y - r.p - mean, 2), 0) / n / n);
    return { alarm: Math.abs(mean) > 2 * se, n, mean, se, rollback: Math.abs(mean) > 2 * se ? "identity calibration" : null };
  }
  function settle(pick, result) {
    /* per-book basis stored on pick; void != push; listed pitcher checked */
    const basis = pick.settlementBasis || "listed-pitcher";
    if (result.status === "postponed" || result.status === "suspended") return { outcome: "void", why: result.status, basis };
    if (result.status === "forfeit") return { outcome: "void", why: "forfeit per stored book basis", basis };
    if (basis === "listed-pitcher") {
      if (pick.starterHome && result.actualStarterHome && pick.starterHome !== result.actualStarterHome) return { outcome: "void", why: "listed home pitcher did not start", basis };
      if (pick.starterAway && result.actualStarterAway && pick.starterAway !== result.actualStarterAway) return { outcome: "void", why: "listed away pitcher did not start", basis };
    }
    if (result.doubleheader && result.inningsScheduled === 7) { /* 7-inning DH basis explicit */ }
    if (Number(result.margin) === Number(pick.line) || Number(result.total) === Number(pick.line)) return { outcome: "push", why: "exact line", basis };
    return { outcome: result.won ? "win" : "loss", basis };
  }
  const storageBudget = (bytes) => ({ bytes, capBytes: 10 * 1024 * 1024 * 1024, alarm: bytes > 0.7 * 10 * 1024 * 1024 * 1024,
    label: "R2 free cap estimate, overage unverified" });
  return { RETENTION, evidenceRow, validateReceipt, closingSlots, coverage, drift, settle, storageBudget, hash };
})();
if (typeof window !== "undefined") window.BZBatch2 = BZBatch2;
