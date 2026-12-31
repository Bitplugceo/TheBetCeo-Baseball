/* PART of index.html. Inside , piece 10 of 15. */
function slipSnapshotKey(sel) {
    return JSON.stringify((Array.isArray(sel) ? sel : []).map(function (g) {
      var b = g && g.best || {}, k = b.book || {};
      return [String(g && g.key || ""), String(g && g.home || ""), String(g && g.away || ""), String(g && g.eventDate || ""), String(b.marketKey || ""), String(b.pick || ""), String(b.line == null ? "" : b.line), String(k.eventId || ""), String(k.marketId || ""), String(k.specifier || ""), String(k.outcomeId || ""), String(b.market || ""), String(b.side || ""), String(b.grade || ""), b.win == null ? "" : Number(b.win).toFixed(4), String(b.reach == null ? "" : JSON.stringify(b.reach)), String(b.projection == null ? "" : b.projection)];
    }));
  }
/* the slip holds as many games as "Parlay legs" says, from the top of the table; the split and random codes keep all of them */
function slipSel() { return (Array.isArray(ctx.tableSel) ? ctx.tableSel : []).slice(0, S.cfg.legs); }
function renderBook() {
    var bar = $("apBookBar"), out = $("apBookOut"), sum = $("apBookSum"); if (!bar) return;
    var sel = slipSel();
    var snapshot = makeSlipSnapshot(sel), key = slipSnapshotKey(snapshot);
    if (ctx.bookKey !== key) { ctx.bookKey = key; if (out) out.innerHTML = ""; var so = $("apSplitOut"); if (so) so.innerHTML = ""; }
    renderMultiTools((ctx.tableSel || []).length);
    var anyPlay = false;
    try { anyPlay = ctx.shown > 0 && scopeGames(dayKeyOf(S.cfg.day)).some(function (g) { return g && g.status === "play" && (g.best || (Array.isArray(g.alts) && g.alts.length)); }); } catch (_e) { anyPlay = false; }
    var layout = "restored-two-view-v2|" + (sel.length ? "slip" : "none") + "|" + (anyPlay ? "t" : "-");
    if (bar.dataset.h !== layout) {
      bar.dataset.h = layout;
      var toggle = anyPlay ? '<button type="button" class="apTool" id="apAllToggle" title="All predictions and backups" aria-label="All predictions and backups" aria-pressed="false"><span>☰</span><small>C</small></button>' : "";
      bar.innerHTML = (sel.length ? '<button type="button" class="apTool pri" id="apBook">🎫 Book on SportyBet</button>' + toggle + '<button type="button" class="apTool" id="apCopySlip">📋 Copy slip</button>' : toggle);
    }
    var tg = $("apAllToggle");
    if (tg) {
      var onNow = ctx.fullView === true;
      tg.className = "apTool" + (onNow ? " on" : "");
      tg.setAttribute("aria-pressed", onNow ? "true" : "false");
      tg.onclick = function () { ctx.fullView = ctx.fullView !== true; render(); };
    }
    if (!sel.length) { if (sum) sum.textContent = ""; return; }
    if (sum) sum.textContent = "Slip · " + snapshot.length + " leg" + (snapshot.length === 1 ? "" : "s");
    var bk = $("apBook");
    if (bk && ctx.bookBusy && !bk.disabled) { bk.disabled = true; bk.textContent = "Checking the legs…"; } /* made anew while a booking runs */
    if (bk) bk.onclick = function () { bookSlip(snapshot, bk, $("apBookOut"), key); };
    var cp = $("apCopySlip");
    if (cp) cp.onclick = function () { copyText(parlayText(sel, dayKeyOf(S.cfg.day)), function (ok) { cp.textContent = ok ? "✅ Copied" : "Copy not available"; clearTimeout(cp._back); cp._back = setTimeout(function () { cp.textContent = "📋 Copy slip"; }, 1800); /* only the newest tap turns the words back */ }); };
  }
const BZ_PARLAY_LABEL = "independent-leg approximation; joint probability unverified";
function bzParlayGroupCounts(sel) {
  var groups = {};
  (sel || []).forEach(function (g) {
    var c = g.cal || { lg: g.league, dir: dirOfCand(g.best) };
    var key = String(c.lg || g.league) + "|" + String(c.dir || "");
    groups[key] = (groups[key] || 0) + 1;
  });
  return groups;
}
function slipStats(sel) {
  var combined = 1, raw = 1, groups = bzParlayGroupCounts(sel);
  sel.forEach(function (g) {
    var c = g.cal || { p: g.best.win, raw: g.best.win, lg: g.league, dir: dirOfCand(g.best) };
    var push = Math.max(0, Math.min(1, Number(g.best && g.best.pPush) || 0));
    combined *= Math.max(0, Number(c.p) || 0) * (1 - push);
    raw *= Math.max(0, Number(c.raw) || 0) * (1 - push);
  });
  var stress = sel.reduce(function (p, g) {
    var c = g.cal || { p: g.best.win, lg: g.league, dir: dirOfCand(g.best) };
    var key = String(c.lg || g.league) + "|" + String(c.dir || "");
    var k = groups[key] || 1, push = Math.max(0, Math.min(1, Number(g.best && g.best.pPush) || 0));
    return p * Math.max(0, Number(c.p) - 0.02 - 0.01 * Math.min(k - 1, 3)) * (1 - push);
  }, 1);
  return { combined: combined, raw: raw, stress: stress };
}
function parlayText(sel, dk) {
    var st = slipStats(sel), lines = [];
    lines.push("BASEBALL AUTO PARLAY · " + (S && S.cfg && S.cfg.day === 1 ? "Tomorrow" : "Today") + " · " + sel.length + " leg" + (sel.length === 1 ? "" : "s"));
     
    sel.forEach(function (g, i) {
      var b = g.best;
      lines.push((i + 1) + ". " + fmtTime(g) + " · " + (g.leagueLabel || g.league) + " · " + g.home + " vs " + g.away);
      lines.push("   " + marketLabel(b, g) + ": " + pickLabel(b, g) + " · " + (b.grade ? "grade " + b.grade + " · " : "") + (fin(b.win) ? Math.round(Number(b.win) * 100) + "%" : "NaN"));
    });
     
    lines.push("All-leg win probability ≈ " + fmtPct(st.combined) + " (" + BZ_PARLAY_LABEL + "; model " + fmtPct(st.raw) + ", stress " + fmtPct(st.stress) + ")");
    return lines.join("\n");
  }
function bookBaseUrl() { return (typeof WORKER_BASE_URL !== "undefined" && WORKER_BASE_URL) ? WORKER_BASE_URL : "https://thebetceo-baseball.dianatiaseca6.workers.dev"; }
function legName(g) { return (g && g.home) + " vs " + (g && g.away); }
/* used in a random code: under the number of SportyBet, or under its own while that is not known yet */
function usedAlready(g) { return !!(g && (RND.used[bookIdOf(g)] || RND.used[g.key])); }
function bookIdOf(g) { var k = g && g.best && g.best.book; return String((k && k.eventId) || (g && g.key) || ""); }
function movedHtmlOf(moved) { return moved && moved.length ? '<div class="apMuted" style="padding:6px 0">Booked on the line of now: ' + moved.map(esc).join(" · ") + "</div>" : ""; }
function skipHtmlOf(skipped) { return skipped.length ? '<div class="apMuted" style="padding:6px 0">Not booked (skipped): ' + skipped.map(esc).join(" · ") + "</div>" : ""; }
/* a match that stands twice in the slip is booked once: SportyBet refuses a slip with two legs of one match */
function onceEach(list, skipped) {
  var seen = Object.create(null); return list.filter(function (g) {
    var k = g && g.best && g.best.book, id = String(k && k.eventId || g && g.value || "").trim().replace(/^sr:match:/i, ""); if (!/\d$/.test(id)) return true;
    if (seen[id]) { skipped.push(legName(g) + " (stands twice in the slip)"); return false; } seen[id] = 1; return true;
  });
}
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
