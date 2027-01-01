/* PART of index.html. */
/* Batch 3 intervals/calibration: 80% interval, grade/LOCK/rank on lower end,
   one calibration of our own chance, bounded. No market prior, no de-vig, no
   EV margin: no odds or price in decisions (owner, 1 Jan 2027). */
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
  function fitCalibration(rows) {
    const usable = (rows || []).filter((r) => r && Number.isFinite(r.p) && (r.y === 0 || r.y === 1));
    if (usable.length < 100) return { a: 0, b: 1, n: usable.length, identity: true };
    /* shrunk intercept/slope toward identity, bounded move; placeholders */
    const shrink = usable.length / (usable.length + 200);
    const meanP = usable.reduce((a, r) => a + r.p, 0) / usable.length;
    const meanY = usable.reduce((a, r) => a + r.y, 0) / usable.length;
    const a = Math.max(-0.08, Math.min(0.08, shrink * (logit(clampP(meanY)) - logit(clampP(meanP)))));
    return { a, b: 1, n: usable.length, identity: false, placeholder: true,
      demoted: false };
  }
  function calibrate(p, coeff) {
    const c = coeff || { a: 0, b: 1 };
    if (c.demoted) return clampP(p);
    const out = inv(c.a + c.b * logit(clampP(p)));
    return clampP(p + Math.max(-0.08, Math.min(0.08, out - p))); /* bounded, never resurrects NO PLAY: caller gates */
  }
  function applyRow(row, opts) {
    if (!row || !Number.isFinite(Number(row.pSide))) return row;
    const iv = interval(row.pSide, row.nEff || 10, row.thin);
    const coeff = (typeof window !== "undefined" && window.__bzCalibration) || null;
    const q = calibrate(iv.q, coeff);
    row.q = q; row.qLo = Math.min(q, iv.qLo); row.qHi = Math.max(q, iv.qHi); row.nEff = iv.nEff;
    row.chanceLabel = iv.label; row.rankKey = row.qLo;
    if (row.pick !== "NO PLAY") row.grade = grade(row.qLo);
    return row;
  }
  return { interval, grade, fitCalibration, calibrate, applyRow, Z };
})();
if (typeof window !== "undefined") window.BZBatch3 = BZBatch3;
