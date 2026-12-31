/* PART of index.html. */
/* Batch 3 intervals/calibration/EV margin: 80% interval, grade/LOCK/rank on
   lower end, one hierarchical calibration + power de-vig market prior live
   bounded auto-demote, price never shown, EV margin proven losing band only. */
const BZBatch3 = (() => {
  const Z = 1.2816, logit = (p) => Math.log(p / (1 - p)), inv = (x) => 1 / (1 + Math.exp(-x));
  const clampP = (p) => Math.min(0.999, Math.max(0.001, Number(p)));
  function interval(p, nEff, thin) {
    const q = clampP(p), n = Math.max(1, Number(nEff) || 10);
    let sig = Math.sqrt(q * (1 - q) / n) + (thin ? 0.10 : 0); /* placeholder thin widen */
    return { q, qLo: clampP(q - Z * sig), qHi: clampP(q + Z * sig), nEff: n, sig, placeholder: true,
      label: Math.round(q * 100) + "% (" + Math.round(clampP(q - Z * sig) * 100) + "-" + Math.round(clampP(q + Z * sig) * 100) + "%)" };
  }
  const grade = (qLo) => qLo >= 0.65 ? "A" : qLo >= 0.58 ? "B" : "C";
  function devig(prices) { /* power de-vig */
    const raw = prices.map((p) => 1 / p); let lo = 0.5, hi = 2;
    for (let i = 0; i < 60; i++) { const k = (lo + hi) / 2, s = raw.reduce((a, r) => a + Math.pow(r, k), 0); if (s > 1) lo = k; else hi = k; }
    const k = (lo + hi) / 2, out = raw.map((r) => Math.pow(r, k)), s = out.reduce((a, b) => a + b, 0);
    return out.map((x) => x / s);
  }
  function fitCalibration(rows) {
    const usable = (rows || []).filter((r) => r && Number.isFinite(r.p) && (r.y === 0 || r.y === 1));
    if (usable.length < 100) return { a: 0, b: 1, gamma: 0, n: usable.length, identity: true };
    /* shrunk intercept/slope toward identity, bounded move; placeholders */
    const shrink = usable.length / (usable.length + 200);
    const meanP = usable.reduce((a, r) => a + r.p, 0) / usable.length;
    const meanY = usable.reduce((a, r) => a + r.y, 0) / usable.length;
    const a = Math.max(-0.08, Math.min(0.08, shrink * (logit(clampP(meanY)) - logit(clampP(meanP)))));
    return { a, b: 1, gamma: 0.15 * shrink, n: usable.length, identity: false, placeholder: true,
      demoted: false };
  }
  function calibrate(p, marketP, coeff) {
    const c = coeff || { a: 0, b: 1, gamma: 0 };
    if (c.demoted) return clampP(p);
    let x = c.a + c.b * logit(clampP(p));
    if (Number.isFinite(marketP)) x += Math.min(0.35, c.gamma || 0) * logit(clampP(marketP));
    const out = inv(x);
    return clampP(p + Math.max(-0.08, Math.min(0.08, out - p))); /* bounded, never resurrects NO PLAY: caller gates */
  }
  function evMargin(rows) {
    const band = (rows || []).filter((r) => r && r.ev > 0 && r.ev < 0.05 && Number.isFinite(r.ret));
    if (band.length < 300) return { delta: 0, n: band.length, why: "zero start, unproven" };
    const mean = band.reduce((a, r) => a + r.ret, 0) / band.length;
    const se = Math.sqrt(band.reduce((a, r) => a + Math.pow(r.ret - mean, 2), 0) / band.length / band.length);
    return mean + 2 * se < 0 ? { delta: 0.02, n: band.length, why: "proven losing thin band" } : { delta: 0, n: band.length };
  }
  function applyRow(row, opts) {
    if (!row || !Number.isFinite(Number(row.pSide))) return row;
    const iv = interval(row.pSide, row.nEff || 10, row.thin);
    const coeff = (typeof window !== "undefined" && window.__bzCalibration) || null;
    const q = calibrate(iv.q, row.marketP, coeff);
    row.q = q; row.qLo = Math.min(q, iv.qLo); row.qHi = Math.max(q, iv.qHi); row.nEff = iv.nEff;
    row.chanceLabel = iv.label; row.rankKey = row.qLo;
    if (row.pick !== "NO PLAY") row.grade = grade(row.qLo);
    const margin = evMargin((typeof window !== "undefined" && window.__bzEvMarginRows) || []);
    row.evMargin = margin.delta;
    if (row.pick !== "NO PLAY" && Number.isFinite(row.ev) && row.ev <= margin.delta) { row.pick = "NO PLAY"; row.grade = "NaN"; row.reason = "No pick: EV below proven margin."; }
    return row;
  }
  return { interval, grade, devig, fitCalibration, calibrate, evMargin, applyRow, Z };
})();
if (typeof window !== "undefined") window.BZBatch3 = BZBatch3;
