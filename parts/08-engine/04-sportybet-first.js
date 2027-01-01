/* PART of index.html. */
/* Main line only, SportyBet market only (owner, 1 Jan 2027, LOCKED #56).
   SportyBet market check (owner decisions 1 Jan 2027): lines come from Bangbet
   only. Before a market is predicted, the cached SportyBet catalogue is checked
   at MARKET level only: if SportyBet does not list that market for this game,
   or the catalogue is stale/absent, that market alone is NO PLAY (the rest of
   the game still plays). The exact SportyBet line is never required and no
   SportyBet price is read. The catalogue is the existing snapshot read, cached
   in the worker; no extra SportyBet calls are made for this check. Winner is
   never played even when listed. */
const BZ_SPORTY_FIRST = (() => {
  const STALE_MS = 90 * 60000;
  /* catalogue from already-read joined markets: sporty===true marks a market
     SportyBet lists (worker/book-list.js). No flags at all = unknown/absent. */
  function catalogue(markets, at) {
    const listed = new Set();
    let known = false;
    (Array.isArray(markets) ? markets : []).forEach((m) => {
      if (!m || (typeof m.sporty !== "boolean" && !m.book)) return;
      const mk = BZ_MARKET_OF_ID[Number(m.id)]; if (!mk) return;
      known = true;
      if (m.sporty === true) listed.add(mk);
    });
    return { known, markets: listed, at: Number(at) || null, exact: false,
      offered: (k) => listed.has(String(k)),
      offersMarket: (k) => listed.has(String(k)) };
  }
  function catalogueFromOwnIds(ids, at) {
    const listed = new Set();
    (Array.isArray(ids) ? ids : []).forEach((id) => { const mk = BZ_MARKET_OF_ID[Number(id)]; if (mk) listed.add(mk); });
    return { known: Array.isArray(ids), markets: listed, at: Number(at) || null, exact: false,
      offered: (k) => listed.has(String(k)),
      offersMarket: (k) => listed.has(String(k)) };
  }
  const playableKey = (k) => k !== "ml"; /* no winner market, ever */
  const fillAllowed = (cat, k) => !!(cat && cat.known && playableKey(k) && cat.offersMarket(k));
  function filterRows(rows, cat, opts) {
    const now = Number(opts && opts.now) || Date.now();
    const stale = !cat || !cat.known || !cat.at || now - cat.at > STALE_MS;
    (rows || []).forEach((row) => { if (!row || !row.marketKey) return;
      const okMarket = !stale && playableKey(row.marketKey) && cat.offersMarket(row.marketKey);
      row.bookable = okMarket;
      row.bookableLabel = okMarket ? "Market listed on SportyBet" : stale ? "SportyBet list not verified" : "Market not listed on SportyBet";
      if (!okMarket && row.pick && row.pick !== "NO PLAY") {
        row.blockedPick = row.blockedPick || row.pick;
        row.pick = "NO PLAY"; row.grade = "NaN"; row.book = null;
        row.reason = (stale
          ? "No pick: the SportyBet market list is stale or absent, so this market is NO PLAY. The list is never guessed."
          : "No pick: SportyBet does not list this market for this game, so this market is NO PLAY.")
          + (row.reason ? " " + row.reason : "");
      } });
    return rows;
  }
  /* Rate-limit guard for SportyBet reads: cache first, daily budget, spacing,
     refusal backoff (degrade to cache, then stale = NO PLAY that market). */
  function guard(opts) {
    const o = Object.assign({ dailyCap: 150, spacingMs: 60000, ttlMs: 240000, backoffMs: 900000 }, opts || {});
    let calls = [], lastCall = -Infinity, backoffUntil = 0, refusals = 0;
    const day = (t) => new Date(t).toISOString().slice(0, 10);
    return {
      shouldCall(now, cacheAt) {
        if (cacheAt && now - cacheAt < o.ttlMs) return { call: false, why: "cache" };
        if (now < backoffUntil) return { call: false, why: "backoff", retryAt: backoffUntil };
        if (calls.filter((t) => day(t) === day(now)).length >= o.dailyCap) return { call: false, why: "budget" };
        if (now - lastCall < o.spacingMs) return { call: false, why: "spacing", retryAt: lastCall + o.spacingMs };
        return { call: true, why: "stale" };
      },
      recordCall(now) { calls.push(now); lastCall = now; },
      recordRefusal(now) { refusals++; backoffUntil = now + Math.min(3600000, o.backoffMs * Math.pow(2, refusals - 1)); },
      recordOk() { refusals = 0; backoffUntil = 0; },
      state: () => ({ calls: calls.length, backoffUntil, refusals }) };
  }
  return { catalogue, catalogueFromOwnIds, playableKey, fillAllowed, filterRows, guard, STALE_MS };
})();
