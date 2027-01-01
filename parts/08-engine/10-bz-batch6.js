/* PART of index.html. */
/* Batch 6 final: calibration producer from settled tracked picks, supply race
   never blocks, honesty labels. No CLV/closing (owner, 1 Jan 2027). */
const BZBatch6 = (() => {
  function calibrationProducer(settled) {
    const rows = (settled || []).filter((r) => r && (r.outcome === "win" || r.outcome === "loss"))
      .map((r) => ({ p: r.q || r.pSide, y: r.outcome === "win" ? 1 : 0, market: r.marketKey, league: "mlb" }));
    return { rows, coeff: typeof BZBatch3 !== "undefined" ? BZBatch3.fitCalibration(rows) : null };
  }
  async function supply(fetchers, timeoutMs) {
    const race = (fn) => Promise.race([Promise.resolve().then(fn).catch(() => null),
      new Promise((res) => setTimeout(() => res(null), timeoutMs || 4000))]);
    const out = {};
    for (const k of Object.keys(fetchers || {})) out[k] = await race(fetchers[k]);
    return out; /* unknown stays unknown, never blocks prediction */
  }
  const honesty = () => ({ amounts: "deleted", jointShown: false,
    labels: ["measured", "simulated", "placeholder"], unknownStaysUnknown: true });
  return { calibrationProducer, supply, honesty };
})();
if (typeof window !== "undefined") window.BZBatch6 = BZBatch6;
