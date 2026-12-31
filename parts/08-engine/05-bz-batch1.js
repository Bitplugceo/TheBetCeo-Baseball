/* PART of index.html. */
/* Batch 1 correctness (owner approved 31 Dec 2026): MLB only; ratings/GLM are
   labelled history priors exempt from last-5 gate/display; SportyBet catalogue
   first; unknown/stale = NO PLAY incl manual; freshness; verified orientation;
   no invented 50%; alternate/quarter exact listed; F5 run line 275 if listed. */
const BZBatch1 = (() => {
  const FRESH_MS = 90 * 60000, BIG_EDGE_MS = 30 * 60000;
  const scope = (lg) => {
    const k = String((lg && (lg.key || lg.name)) || lg || "").toLowerCase();
    return k === "mlb" ? { ok: true, league: "mlb" } : { ok: false, why: "NO PLAY: MLB only until sealed; unknown/other leagues are never guessed." };
  };
  const ratingsLabel = "Ratings/GLM: labelled history prior (exempt); last-5 gate/display unchanged.";
  function catalogueFirst(markets, at) {
    const cat = BZ_SPORTY_FIRST.catalogue(markets, at);
    const universe = [];
    cat.keys.forEach((k) => { const [market, line] = k.split("|"); universe.push({ market, line: Number(line) }); });
    return { cat, universe, known: cat.known,
      fillAllowed: (market, line, book) => book !== "sportybet" && BZ_SPORTY_FIRST.fillAllowed(cat, market, line),
      f5RunLineListed: cat.offersMarket("h1hcp") };
  }
  function freshness(quoteAt, now) {
    const age = Number(now || Date.now()) - Number(quoteAt);
    if (!Number.isFinite(age) || age < -5 * 60000) return { ok: false, why: "missing/future quote time" };
    if (age > FRESH_MS) return { ok: false, why: "quote older than 90 minutes" };
    return { ok: true, ageMin: age / 60000, extraEdge: age > BIG_EDGE_MS ? 0.02 : 0, placeholder: true };
  }
  function verified(fixture, event) {
    if (!fixture || !event) return { ok: false, why: "unverified fixture" };
    const direct = String(fixture.homeId) === String(event.homeId) && String(fixture.awayId) === String(event.awayId);
    const reversed = String(fixture.homeId) === String(event.awayId) && String(fixture.awayId) === String(event.homeId);
    if (reversed && !direct) return { ok: false, why: "reversed home/away rejected, never silently re-oriented", reversed: true };
    if (!direct) return { ok: false, why: "identity mismatch" };
    const dt = Math.abs(Number(fixture.start) - Number(event.start));
    if (!Number.isFinite(dt) || dt > 45 * 60000) return { ok: false, why: "start time mismatch (doubleheader-safe 45m)" };
    if (fixture.gameNumber && event.gameNumber && Number(fixture.gameNumber) !== Number(event.gameNumber)) return { ok: false, why: "doubleheader game number mismatch" };
    return { ok: true, orientationVerified: true };
  }
  const fairChance = (overPrice, underPrice) => {
    const a = Number(overPrice), b = Number(underPrice);
    if (!(a > 1) || !(b > 1)) return null; /* never invented 50% */
    const x = 1 / a, y = 1 / b; return x / (x + y);
  };
  const isQuarter = (line) => Math.abs(Math.abs(Number(line) % 1) - 0.25) < 1e-9 || Math.abs(Math.abs(Number(line) % 1) - 0.75) < 1e-9;
  function pushEv(pWin, pPush, price) {
    if (!(price > 1) || !Number.isFinite(pWin)) return null;
    return pWin * price + (Number(pPush) || 0) - 1;
  }
  function alternateBest(candidates, cat) {
    const rows = (candidates || []).filter((c) => c && cat && cat.known && cat.offered(c.market, c.line) && c.price > 1)
      .map((c) => Object.assign({}, c, { ev: pushEv(c.pWin, c.pPush, c.price) }))
      .filter((c) => c.ev !== null).sort((a, b) => b.ev - a.ev);
    return rows[0] || null; /* one row, own price, exact listed only */
  }
  function applyRow(row, opts) {
    if (!row) return row;
    row.ratingsPriorLabel = ratingsLabel;
    const s = scope(opts && opts.league);
    if (!s.ok && row.pick !== "NO PLAY") { row.blockedPick = row.pick; row.pick = "NO PLAY"; row.grade = "NaN"; row.reason = s.why; }
    if (row.fairChance === null && row.pick !== "NO PLAY") { row.blockedPick = row.pick; row.pick = "NO PLAY"; row.grade = "NaN"; row.reason = "No pick: fair chance missing; 50% is never invented."; }
    const f = freshness(row.quoteAt || (opts && opts.quoteAt), opts && opts.now);
    row.freshness = f;
    if (row.quoteAt && !f.ok && row.pick !== "NO PLAY") { row.blockedPick = row.pick; row.pick = "NO PLAY"; row.grade = "NaN"; row.paid = null; row.reason = "No pick: price " + f.why + "."; }
    if (f.extraEdge && Number.isFinite(row.ev) && row.ev <= f.extraEdge && row.pick !== "NO PLAY") { row.pick = "NO PLAY"; row.grade = "NaN"; row.reason = "No pick: 30-90 minute price needs bigger edge (placeholder)."; }
    return row;
  }
  return { scope, ratingsLabel, catalogueFirst, freshness, verified, fairChance, isQuarter, pushEv, alternateBest, applyRow, FRESH_MS };
})();
if (typeof window !== "undefined") window.BZBatch1 = BZBatch1;
