/* PART of index.html. */
/* SportyBet-first (owner order 31 Dec 2026): she only plays
   on SportyBet. The SportyBet catalogue is seen FIRST (from the existing snapshot
   read, no new scraping): listed games/markets/lines define the prediction
   universe. Bangbet/Superbet only complete a line or confirm a price inside that
   universe; they never introduce a market SportyBet does not list. A pick, backup,
   alternate or parlay leg outside the universe is NO PLAY. Winner stays never
   played (locked #3) even when SportyBet lists it. A stale list (rate limit /
   no fresh read) is NO PLAY, never a guessed list. */
const BZ_SPORTY_FIRST = (() => {
  const STALE_MS = 90 * 60000;
  const key = (k, line) => String(k) + "|" + (line === null || line === undefined ? "" : Number(line));
  /* catalogue from already-read joined markets: sporty===true is SportyBet's own
     list; a book name without sporty is another book filling. No flags at all =
     unknown, never invented. Suspended SportyBet lines still count as listed
     market+line (the price gate handles suspension). */
  function catalogue(markets, at) {
    const keys = new Set(), listed = new Set();
    let known = false;
    (Array.isArray(markets) ? markets : []).forEach((m) => {
      if (!m || (typeof m.sporty !== "boolean" && !m.book)) return;
      const mk = BZ_MARKET_OF_ID[Number(m.id)]; if (!mk) return;
      known = true;
      if (m.sporty === true) { listed.add(mk); const line = bzSpecLine(mk, m.specifier); if (Number.isFinite(line)) keys.add(key(mk, line)); }
    });
    return { known, keys, markets: listed, at: Number(at) || null, exact: true,
      offered: (k, line) => keys.has(key(k, line)),
      offersMarket: (k) => listed.has(String(k)) };
  }
  /* auto-parlay getLines returns ownIds (SportyBet-listed market ids) without
     lines: market-level catalogue, still never expands the universe. */
  function catalogueFromOwnIds(ids, at) {
    const listed = new Set();
    (Array.isArray(ids) ? ids : []).forEach((id) => { const mk = BZ_MARKET_OF_ID[Number(id)]; if (mk) listed.add(mk); });
    return { known: Array.isArray(ids), keys: new Set(), markets: listed, at: Number(at) || null, exact: false,
      offered: (k) => listed.has(String(k)),
      offersMarket: (k) => listed.has(String(k)) };
  }
  const playableKey = (k) => k !== "ml"; /* locked #3: no winner market */
  const fillAllowed = (cat, k, line) => !!(cat && cat.known && playableKey(k) && cat.offered(k, line));
  function filterRows(rows, cat, opts) {
    const now = Number(opts && opts.now) || Date.now();
    if (!cat || !cat.known || cat.exact === false) { (rows || []).forEach((r) => { if (r) { r.bookable = false; r.bookableLabel = "SportyBet list not verified"; if (r.pick && r.pick !== "NO PLAY") { r.blockedPick = r.blockedPick || r.pick; r.pick = "NO PLAY"; r.grade = "NaN"; r.paid = null; r.book = null; r.priceReceipt = null; r.reason = "No pick: SportyBet list unknown or not exact-line verified, manual lines included; she only plays SportyBet-listed games and the list is never guessed."; } } }); return rows; }
    const stale = cat.at && now - cat.at > STALE_MS;
    (rows || []).forEach((row) => { if (!row || !row.marketKey) return;
      const okLine = !stale && playableKey(row.marketKey) && cat.offered(row.marketKey, row.line);
      row.bookable = okLine;
      row.bookableLabel = okLine ? "Bookable on SportyBet" : stale ? "SportyBet list too old" : "Not listed on SportyBet";
      if (!okLine && row.pick && row.pick !== "NO PLAY") {
        row.blockedPick = row.blockedPick || row.pick;
        row.pick = "NO PLAY"; row.grade = "NaN"; row.paid = null; row.book = null; row.priceReceipt = null;
        row.reason = (stale
          ? "No pick: the SportyBet list is too old (rate limit or no fresh read), and she only plays games SportyBet listed. The list is never guessed."
          : "No pick: this market/line is not listed on SportyBet, and she only plays there. Other bookmakers only complete SportyBet lines.")
          + (row.reason ? " " + row.reason : "");
      } });
    return rows;
  }
  /* Rate-limit guard for SportyBet reads: cache first, daily budget, spacing,
     refusal backoff that stops calling until the window passes (degrade to
     cache, then stale = NO PLAY). Design budgets, not promised SportyBet
     limits (terms unverified). The worker gate already enforces server-side. */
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
