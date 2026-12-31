/* PART of index.html. Inside , piece 10 of 15. */
function preflightLegs(snapshot) {
  var candidates = [], skipped = [];
  snapshot.forEach(function (g) {
    var b = g && g.best, k = b && b.book, name = legName(g);
    if (!bookComplete(k)) skipped.push(name + " (no complete SportyBet selection)");
    else if (!autoBookOk({ marketKey: b.marketKey, pick: b.pick, side: b.side, book: k })) skipped.push(name + " (not a verified selection of this market)");
    else if (b.missing && b.missing.length) skipped.push(name + " (snapshot missing " + b.missing.join(",") + ")");
    else if (hasStarted(g)) skipped.push(name + " (already started)");
    else candidates.push(g);
  });
  return { candidates: onceEach(candidates, skipped), skipped: skipped };
}
async function poolMap(items, limit, fn) {
  var res = new Array(items.length), next = 0;
  async function worker() { while (next < items.length) { var i = next++; res[i] = await fn(items[i], i); } }
  var ws = []; for (var w = 0; w < Math.min(limit, items.length); w++) ws.push(worker());
  await Promise.all(ws); return res;
}
/* what the bookmaker pays now for a leg, at its own line and side */
function bzPriceNow(fresh, v) {
  var b = v.game.best, k = v.book, x = fresh && fresh[b.marketKey], i = -1, r = x && [x].concat(x.ladder || []).filter(function (y) { if (!y.overBook || !y.underBook) return false; var n = [y.overBook, y.underBook].findIndex(function (z) { return String(z.marketId) === String(k.marketId) && String(z.specifier) === String(k.specifier) && String(z.outcomeId) === String(k.outcomeId); }); if (n >= 0) i = n; return n >= 0; })[0];
  return r ? PriceRule.price([[r.overPaid, r.underPaid][i], x.paid && r === x ? x.paid[i] : null].filter(function (p) { return PriceRule.price(p) !== null; })[0]) : null;
}
/* the lines the bookmaker offers now for one market, in the form SlipBook reads */
function bzBookRows(fresh, mk) {
  var x = fresh && fresh[mk]; if (!x) return [];
  return [x].concat(x.ladder || []).filter(function (r, i, a) { return r.overBook && r.underBook && a.findIndex(function (y) { return y.line === r.line; }) === i; }).map(function (r) { return { id: r.overBook.marketId, specifier: r.overBook.specifier, status: 0, favourite: r === x ? 1 : 0, outcomes: [{ id: r.overBook.outcomeId }, { id: r.underBook.outcomeId }] }; });
}
/* a handicap leg stays only while the engine's own margin is on its side of the new line */
function bzOwnSide(b, leg) { return function (x) { var own = b.projection == null ? NaN : Number(b.projection); return b.marketKey === "hcp" && isFinite(own) && (b.side === "OVER" ? own - x.best.line : x.best.line - own) <= 0 ? null : leg(x); }; }
async function validateLegs(candidates, skipped) {
  var results = await poolMap(candidates, 8, async function (g) {
    var k = g.best.book, name = legName(g);
    try {
      var fresh = await withTimeout(getLines({ eventId: g.value || k.eventId, home: g.home, away: g.away, start: startMs(g), lk: g.league, espnId: g.espnId || "", homeEspn: g.homeEspn || "", awayEspn: g.awayEspn || "", ns: !!g.ns, fixtureSource: g.fixtureSource }, true), 15000);
      if (fresh === "__timeout__") return { ok: false, reason: name + " (live line check timed out)" };
      if (!fresh || fresh.err) return { ok: false, reason: name + " (" + String(fresh && fresh.err || "live lines unavailable") + ")" };
      var b = g.best, live = bzFreshBookPick(fresh, { mk: b.marketKey, side: b.side, line: b.line }), leg = function (x) { return { ok: true, game: x, fresh: fresh, sure: (fresh.ownIds || []).indexOf(String(x.best.book.marketId)) >= 0, others: others, book: { eventId: x.best.book.eventId, marketId: x.best.book.marketId, specifier: x.best.book.specifier, outcomeId: x.best.book.outcomeId }, line: Number(x.best.line) }; };
      /* Design (owner's order of 23 Dec 2026): a line that has moved is no reason to leave the game out. The leg goes to the bookmaker's line of now, and is named under the code. */
      var others = function () { return root.SlipBook.others(g, bzBookRows(fresh, b.marketKey), bzOwnSide(b, leg)); };
      if ((!live || !bzSameBookSelection(k, live.book)) && others().length) return others()[0];
      if (!live || !bzSameBookSelection(k, live.book)) return { ok: false, reason: name + " (the line " + b.line + " is gone and no other line of this market fits our own number)" };
      return leg(g);
    } catch (e) { return { ok: false, reason: name + " (live validation failed: " + String(e && e.message || e) + ")" }; }
  });
  var accepted = [];
  results.forEach(function (v) {
    if (!v.ok) skipped.push(v.reason);
    else if (hasStarted(v.game)) skipped.push(legName(v.game) + " (started during live validation)");
    else accepted.push(v);
  });
  return root.SlipBook.paying(accepted, function (v) { return bzPriceNow(v.fresh, v); }, function (v, why) { skipped.push(legName(v.game) + " (" + why + ")"); });
}
/* Design: SportyBet refuses a whole slip for one leg it does not take; that leg is looked for, left out and named, and the others are booked (SlipBook, the same in all engines). */
async function bookSafe(accepted, skipped, say) {
  try {
    var r = await root.SlipBook.run(accepted, { send: async function (part) { postBook.dropped = []; var c = await postBook(part); return { code: c, dropped: postBook.dropped }; }, name: function (v) { return v.label || legName(v.game); }, sure: function (v) { return v.sure === true; }, others: function (v) { return v.others ? v.others() : []; }, say: function (t) { if (say) say.innerHTML = '<div class="apMuted">' + esc(t) + "</div>"; } });
    r.out.forEach(function (t) { skipped.push(t); }); if (!r.legs.length) throw new Error("SportyBet left out every game; nothing is on a code"); r.moved = root.SlipBook.moved(r.legs, function (v) { return legName(v.game); }); return r;
  } catch (e) { (e && e.out || []).forEach(function (t) { skipped.push(t); }); throw e; }
}
