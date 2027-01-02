/* PART of index.html. */
/* Batch 1 correctness: MLB only; ratings/GLM are labelled history priors exempt
   from last-5 gate/display; SportyBet market-level check; unknown/stale = NO
   PLAY that market; SportyBet line freshness; verified orientation. No odds or
   price in any decision (owner, 1 Jan 2027). */
const BZBatch1 = (() => {
  const FRESH_MS = 90 * 60000;
  const scope = (lg) => {
    const k = String((lg && (lg.key || lg.name)) || lg || "").toLowerCase();
    return k === "mlb" ? { ok: true, league: "mlb" } : { ok: false, why: "NO PLAY: MLB only until sealed; unknown/other leagues are never guessed." };
  };
  const ratingsLabel = "Ratings/GLM: labelled history prior (exempt); last-5 gate/display unchanged.";
  function catalogueFirst(markets, at) {
    const cat = BZ_SPORTY_FIRST.catalogue(markets, at);
    const universe = [];
    cat.markets.forEach((market) => universe.push({ market }));
    return { cat, universe, known: cat.known,
      fillAllowed: (market, line, book) => book === "sportybet" && BZ_SPORTY_FIRST.fillAllowed(cat, market),
      f5RunLineListed: cat.offersMarket("h1hcp") };
  }
  function freshness(quoteAt, now) {
    const age = Number(now || Date.now()) - Number(quoteAt);
    if (!Number.isFinite(age) || age < -5 * 60000) return { ok: false, why: "missing/future line time" };
    if (age > FRESH_MS) return { ok: false, why: "line older than 90 minutes" };
    return { ok: true, ageMin: age / 60000 };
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
  const isQuarter = (line) => Math.abs(Math.abs(Number(line) % 1) - 0.25) < 1e-9 || Math.abs(Math.abs(Number(line) % 1) - 0.75) < 1e-9;
  /* main line only (owner, 1 Jan 2027): no alternate-line chooser */
  function applyRow(row, opts) {
    if (!row) return row;
    row.ratingsPriorLabel = ratingsLabel;
    const s = scope(opts && opts.league);
    if (!s.ok && row.pick !== "NO PLAY") { row.blockedPick = row.pick; row.pick = "NO PLAY"; row.grade = "NaN"; row.reason = s.why; }
    const f = freshness(row.quoteAt || (opts && opts.quoteAt), opts && opts.now);
    row.freshness = f;
    if (row.quoteAt && !f.ok && row.pick !== "NO PLAY") { row.blockedPick = row.pick; row.pick = "NO PLAY"; row.grade = "NaN"; row.reason = "No pick: SportyBet " + f.why + "."; }
    return row;
  }
  return { scope, ratingsLabel, catalogueFirst, freshness, verified, isQuarter, applyRow, FRESH_MS };
})();
if (typeof window !== "undefined") window.BZBatch1 = BZBatch1;
