/* PART of index.html. */
/* Batch 6 final: CLV sign correct per market, calibration producer from
   settled tracked picks, supply race never blocks, honesty labels. */
const BZBatch6 = (() => {
  function clv(market, side, openLine, closeLine, openPrice, closePrice) {
    /* run line: home OVER line is margin to beat; closing higher margin = worse */
    let lineClv = Number(closeLine) - Number(openLine);
    if (market === "hcp" || market === "h1hcp") lineClv = side === "OVER" ? -lineClv : lineClv;
    else lineClv = side === "OVER" ? lineClv : -lineClv;
    const priceClv = openPrice > 1 && closePrice > 1 ? (1 / closePrice) - (1 / openPrice) : null;
    return { lineClv, priceClv };
  }
  function calibrationProducer(settled) {
    const rows = (settled || []).filter((r) => r && (r.outcome === "win" || r.outcome === "loss"))
      .map((r) => ({ p: r.q || r.pSide, y: r.outcome === "win" ? 1 : 0, market: r.marketKey, league: "mlb",
        ev: r.ev, ret: r.outcome === "win" ? (r.price - 1) : -1 }));
    return { rows, coeff: typeof BZBatch3 !== "undefined" ? BZBatch3.fitCalibration(rows) : null,
      evRows: rows.filter((r) => Number.isFinite(r.ev)) };
  }
  async function supply(fetchers, timeoutMs) {
    const race = (fn) => Promise.race([Promise.resolve().then(fn).catch(() => null),
      new Promise((res) => setTimeout(() => res(null), timeoutMs || 4000))]);
    const out = {};
    for (const k of Object.keys(fetchers || {})) out[k] = await race(fetchers[k]);
    return out; /* unknown stays unknown, never blocks prediction */
  }
  const honesty = () => ({ priceShown: false, amounts: "deleted", jointShown: false,
    labels: ["measured", "simulated", "placeholder"], unknownStaysUnknown: true });
  return { clv, calibrationProducer, supply, honesty };
})();
if (typeof window !== "undefined") window.BZBatch6 = BZBatch6;
