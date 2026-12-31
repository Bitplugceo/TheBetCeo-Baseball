/* PART of index.html. Inside , piece 5 of 15. */
function startAutoMarketPreflight(g) {
  var f = autoFixtureFromGame(g), key = autoMarketCacheKey(f), existing = AP_PREFETCH_MAP[key];
  if (existing && Date.now() - existing.at <= AP_PREFETCH_MAX_AGE) return existing.promise;
  var promise = autoTotalMarketStatus(f, false).catch(function (e) {
    var msg = String(e && e.message || e || "SportyBet preflight failed");
    return { eligible: false, availableMarkets: bzAvail(null), error: msg,
      transient: /timeout|network|HTTP (408|429|5\d\d)/i.test(msg), stage: "sportybet-preflight" };
  });
  AP_PREFETCH_MAP[key] = { at: Date.now(), promise: promise };
  return promise;
}
function takeAutoMarketPreflight(g) {
  var key = autoMarketCacheKey(autoFixtureFromGame(g)), entry = AP_PREFETCH_MAP[key];
  if (!entry) return null;
  delete AP_PREFETCH_MAP[key];
  return Date.now() - entry.at <= AP_PREFETCH_MAX_AGE ? entry.promise : null;
}
function prefetchAutoMarketsAhead(dk, current) {
  if (!ctx.want || !AP_PREFETCH_AHEAD) return;
  var queue = pendingFor(dk), started = 0;
  for (var i = 0; i < queue.length && started < AP_PREFETCH_AHEAD; i++) {
    var g = queue[i];
    if (!g || g === current || g.key === current.key || g.status !== "pending" || hasStarted(g)) continue;
    var key = autoMarketCacheKey(autoFixtureFromGame(g));
    if (AP_PREFETCH_MAP[key]) continue;
    started++;
    startAutoMarketPreflight(g);
  }
}
async function autoTotalMarketStatus(f, fresh) {
  var key = autoMarketCacheKey(f), cached = AP_MARKET_CACHE[key], _order = (window.__bzMarketOrder = (Number(window.__bzMarketOrder) || 0) + 1);
  var listed = f && Array.isArray(f.markets) && f.markets.length ? bzVerifiedEventFromFixtureSnapshot(f) : null;
  if (!bzListYoung(listed) && !fresh && cached && Date.now() - cached.at >= 0 && Date.now() - cached.at < AP_MARKET_TTL) return cached.value;
  /* lines of the list that were read more than ten minutes ago count only when nobody answers now */
  var kept = listed || (f && f.verifiedEvent && f.verifiedEvent.ev ? f.verifiedEvent : null), checked = !fresh && bzListYoung(kept) ? kept : await bzFetchVerifiedPrematchEvent(f, !!fresh);
  if (kept && kept !== checked && !(checked && (checked.rejected || checked.ev && Array.isArray(checked.ev.markets) && checked.ev.markets.length))) checked = kept;
  if (!checked || !checked.ev) {
    var fail = { eligible: false, availableMarkets: bzAvail(null), error: String(checked && checked.err || "SportyBet market verification failed"), transient: !!(checked && checked.transient), stage: "sportybet-preflight" };
    if (!fail.transient && !(AP_MARKET_CACHE[key] && Number(AP_MARKET_CACHE[key].order) > _order)) { AP_MARKET_CACHE[key] = { at: Date.now(), value: fail, order: _order }; pruneAutoMarketCache(); }
    return fail;
  }
  var markets = Array.isArray(checked.ev.markets) ? checked.ev.markets : [];
  var L5 = bzLinesFromMarkets(markets, checked.bookEventId, checked.ev);
  var checkedAt = Date.now();
  var verifiedEvent = Object.assign({}, checked, { checkedAt: checkedAt });
  var books = {}, ladders = {}, snap = {};
  BZ_ACTIVE_MARKETS.forEach(function (mk) {
    var x = L5[mk];
    books[mk] = x ? { OVER: x.overBook || null, UNDER: x.underBook || null, paid: [x.overPaid || null, x.underPaid || null], from: x.from } : null;
    ladders[mk] = x && Array.isArray(x.ladder) ? x.ladder : null;
    snap[AUTO_MARKET_ID[mk]] = x ? { found: true, active: true, line: x.line, specifier: x.overBook.specifier, overId: x.overBook.outcomeId, underId: x.underBook.outcomeId, selectionsVerified: true } : null;
  });
  var value = {
    eligible: BZ_ACTIVE_MARKETS.some(function (mk) { return !!L5[mk]; }),
    availableMarkets: bzAvail(L5),
    marketLines: bzMarketLines(L5),
    bookEventId: String(checked.bookEventId || ""),
    books: books, ladders: ladders, fairs: Object.fromEntries(BZ_KNOWN_MARKETS.map(function (mk) { return [mk, L5[mk] ? L5[mk].fair : null]; })),
    checkedAt: checkedAt,
    verifiedEvent: verifiedEvent,
    marketSnapshot: snap,
    error: "", transient: false
  };
  if (!(AP_MARKET_CACHE[key] && Number(AP_MARKET_CACHE[key].order) > _order)) { AP_MARKET_CACHE[key] = { at: checkedAt, value: value, order: _order }; pruneAutoMarketCache(); }
  return value;
}
async function filterTotalMarketFixtures(fixtures, fresh) {
  var input = (Array.isArray(fixtures) ? fixtures : []).filter(function (f) { return bzUpcomingFixture(f); });
  var out = [], errors = 0, i = 0;
  async function lane() {
    while (i < input.length) {
      var f = input[i++];
      try {
        var state = await autoTotalMarketStatus(f, !!fresh);
        if (state.eligible) out.push(Object.assign({}, f, { availableMarkets: state.availableMarkets, marketLines: state.marketLines,
          marketCheckedAt: state.checkedAt || Date.now(), verifiedEvent: state.verifiedEvent || null, marketSnapshot: state.marketSnapshot || f.marketSnapshot || null, eligible: true }));
        else if (state.error) errors++;
      } catch (_e) { errors++; }
    }
  }
  await Promise.all([lane(), lane(), lane(), lane(), lane(), lane()]);
  out.sort(function (a, b) { return Number(a.start) - Number(b.start); });
  return { list: out, errors: errors, checked: input.length };
}
