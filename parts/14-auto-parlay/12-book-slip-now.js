/* PART of index.html. Inside , piece 11 of 15. */
/* Design (owner, 2 Jan 2027, baseball only): a single tap books SportyBet only, a double tap of
   the same button books Bangbet only (bangCode below); no backup code is made beside either.
   The SportyBet code is made from
   the SportyBet catalogue IDs of each pick (event, market, specifier, outcome), main line/market
   only, at most 50 legs. Odds are display only and are never sent. A leg SportyBet refuses may
   move only to the exact pick line or the main line of now (slip-book.js); a game it takes on
   neither is left out and named. The code stands in Booked codes as soon as it is there.
   Returns {text, code, legs, out, moved}. */
async function postBook(accepted) {
  var legs = accepted.map(function (v) { return { eventId: String(v.book.eventId), marketId: String(v.book.marketId), specifier: String(v.book.specifier), outcomeId: String(v.book.outcomeId) }; });
  var lastErr = "", refused = false;
  try {
    var res = await fetchT(bookBaseUrl() + "/sporty/book", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ selections: legs }), cache: "no-store" }, 45000);
    var js = await res.json().catch(function () { return null; });
    var code = js && js.ok && js.data && js.data.shareCode;
    if (res.ok && code) return String(code);
    refused = root.SlipBook.refused(js, res.status);
    lastErr = root.SlipBook.why(js, res.status);
  } catch (e) { lastErr = e && e.message ? e.message : String(e); }
  var err = new Error(lastErr || "booking failed"); err.refused = refused; throw err;
}
async function bookSafe(legs) {
  var r = await root.SlipBook.run(legs, { send: postBook, name: function (v) { return legName(v.game); },
    sure: function (v) { return v.sure === true; }, others: function (v) { return typeof v.others === "function" ? v.others() : []; } });
  return { code: r.code, legs: r.legs, out: r.out || [], moved: root.SlipBook.moved(r.legs, function (v) { return legName(v.game); }) };
}
async function sportyCode(legs, label, batch) {
  if (legs.length > 50) return { text: "No SportyBet code: one code holds at most 50 games (this slip has " + legs.length + "). Use Split into codes; nothing was sent", code: "", legs: [], out: [], moved: [] };
  try {
    var r = await bookSafe(legs), moved = r.moved;
    if (!codesLost.bk) bkLoad(); BK.codes = BK.codes.filter(function (c) { return c.code !== r.code; }); bkSave();
    bkAdd(r.code, label, sortByKickoff(r.legs, function (v) { return v.game; }).map(function (v) { return legLine(v.game); }), batch, r.out, moved);
    return { text: "SportyBet code holds " + r.legs.length + " of " + legs.length + " game" + (legs.length === 1 ? "" : "s") + ": it is in Booked codes below, ready to book on SportyBet", code: r.code, legs: r.legs, out: r.out || [], moved: moved };
  } catch (e) { return { text: "No SportyBet code: " + String(e && e.message || e) + (e && e.out && e.out.length ? " · " + e.out.slice(0, 5).join(" · ") : ""), code: "", legs: [], out: (e && e.out) || [], moved: [] }; }
}
/* Owner 2 Jan 2027: Bangbet code only when Diana double-taps Book on SportyBet; a single tap
   shows SportyBet's own code alone, no Bangbet backup beside it. Baseball is sr:sport:3
   (worker/legacy.js SPORT). Odds in the Bangbet payload are Bangbet's own of now, for its
   code only; they never decide a pick. This engine's SlipBook has no worth/paying (no price
   gate), so bangCode hands BangBook a slip adapter whose worth is "" (never a price refusal). */
async function bangCode(legs, label, batch) {
  if (legs.length > 50) return { text: "No Bangbet code: one code holds at most 50 games (this slip has " + legs.length + "). Use Split into codes; nothing was sent", code: "", legs: [], out: [], moved: [] };
  try {
    var slip = Object.assign({}, root.SlipBook, { worth: function () { return ""; }, paying: function (l) { return (l || []).slice(); } });
    var r = await root.BangBook.make(legs, { sport: 3, slip: slip, name: function (v) { return legName(v.game); } });
    if (!codesLost.bk) bkLoad(); BK.codes = BK.codes.filter(function (c) { return c.code !== r.code; }); bkSave(); /* the same slip has the same code: it stands in the list once */
    bkAdd(r.code, label, sortByKickoff(r.legs, function (v) { return v.game; }).map(function (v) { return legLine(v.game); }), batch, r.out, r.moved);
    return { text: "Bangbet code holds " + r.legs.length + " of " + legs.length + " game" + (legs.length === 1 ? "" : "s") + ": it is in Booked codes below", code: r.code, legs: r.legs, out: r.out || [], moved: r.moved || [] };
  } catch (e) { return { text: "No Bangbet code: " + String(e && e.message || e) + (e && e.out && e.out.length ? " · " + e.out.slice(0, 5).join(" · ") : ""), code: "", legs: [], out: (e && e.out) || [], moved: [] }; }
}
function codeHtml(t) { var x = t && typeof t === "object" ? t.text : t; return x ? '<div class="apMuted" data-code="1" style="padding:2px 0">' + esc(x) + "</div>" : ""; }
function sortByKickoff(items, gameOf) {
  return items.map(function (x, i) { var t = startMs(gameOf(x)); return { x: x, i: i, t: isFinite(t) ? t : 9e15 }; })
    .sort(function (a, b) { return (a.t - b.t) || (a.i - b.i); }).map(function (o) { return o.x; });
}
function splitIsCorrect(chunks, total, n) {
  var count = 0, prev = -1, seen = {};
  for (var c = 0; c < chunks.length; c++) {
    if (!chunks[c].length || chunks[c].length > n || (c < chunks.length - 1 && chunks[c].length !== n)) return false;
    for (var j = 0; j < chunks[c].length; j++) {
      var g = chunks[c][j].game, t = startMs(g), id = bookIdOf(g) + "|" + (g.best && g.best.book ? g.best.book.marketId + "|" + g.best.book.specifier + "|" + g.best.book.outcomeId : "");
      t = isFinite(t) ? t : 9e15;
      if (t < prev || seen[id]) return false;
      seen[id] = 1; prev = t; count++;
    }
  }
  return count === total;
}
function legLine(g) { var o = Number(g.best && g.best.displayOdds); return fmtTime(g) + " · " + legName(g) + " — " + marketLabel(g.best, g) + " " + pickLabel(g.best, g) + (o > 1 ? " @ " + o.toFixed(2) : ""); }
function bindCopyBox(el) {
  if (!el || el._bbCopyBound) return; el._bbCopyBound = true;
  el.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("[data-copy]") : null; if (!b) return;
    var code = b.getAttribute("data-copy"), label = "📋 Copy code";
    copyText(code, function (ok) { b.textContent = ok ? "✅ Copied" : "Copy not available"; clearTimeout(b._back); b._back = setTimeout(function () { b.textContent = label; }, 1800); });
  });
}
async function bookSlip(sel, btn, out, expectedKey, mode) {
/* the running booking is remembered here, not in its button: the button is made anew when the list changes */
if (!out) return;
if (ctx.bookBusy) { out.innerHTML = '<div class="apNote">A booking is still running. Wait for its code.</div>'; return; }
if (ctx.multiBusy) { out.innerHTML = '<div class="apNote">A booking is still running. Wait for its code.</div>'; return; }
ctx.bookBusy = true;
try { return await bookSlipNow(sel, btn, out, expectedKey, mode); } finally { ctx.bookBusy = false; var nowBk = $("apBook"); if (nowBk && nowBk !== btn) { nowBk.disabled = false; nowBk.textContent = "🎫 Book on SportyBet"; } }
}
async function bookSlipNow(sel, btn, out, expectedKey, mode) {
  var bangbetOnly = mode === "bangbet"; /* single tap SportyBet only, double tap Bangbet only (owner 2 Jan 2027) */
  if (!out) return;
  var snapshot = Object.freeze((Array.isArray(sel) ? sel : []).slice());
  var snapshotKey = expectedKey || slipSnapshotKey(snapshot);
  if (slipSnapshotKey(makeSlipSnapshot(slipSel())) !== snapshotKey) {
    out.innerHTML = '<div class="apNote">The displayed slip changed before validation. Review it and tap Book again; nothing was submitted.</div>'; return;
  }
  bindCopyBox(out);
  var old = btn ? btn.textContent : ""; if (btn) { btn.disabled = true; btn.textContent = "Validating live lines…"; }
  var pf = preflightLegs(snapshot), skipped = pf.skipped;
  if (!pf.candidates.length) {
    out.innerHTML = '<div class="apNote">Nothing to book: none of the ' + snapshot.length + ' displayed games has a complete, not-started selection.</div>' + skipHtmlOf(skipped);
    if (btn) { btn.disabled = false; btn.textContent = old; }
    return;
  }
  var batch = "";
  out.innerHTML = '<div class="apMuted">Checking current ' + (bangbetOnly ? "Bangbet" : "SportyBet") + ' fixture, market, line and outcome for each leg…</div>';
  try {
    var accepted = await validateLegs(pf.candidates, skipped);
    if (slipSnapshotKey(makeSlipSnapshot(slipSel())) !== snapshotKey) {
      out.innerHTML = '<div class="apNote">The displayed slip changed while the line check was running. Review it and tap Book again; nothing was submitted.</div>';
      return;
    }
    if (!accepted.length) {
      out.innerHTML = '<div class="apNote">Nothing booked: no displayed game passed the live line check.</div>' + skipHtmlOf(skipped);
      return;
    }
    btn && (btn.textContent = "Booking " + accepted.length + " valid leg" + (accepted.length === 1 ? "" : "s") + "…");
    batch = "b" + Date.now() + "_" + (++bkBatchSeq);
    if (bangbetOnly) {
      var bang = await bangCode(accepted, "Bangbet code", batch);
      if (!bang.code) throw new Error(bang.text.replace(/^No Bangbet code: /, ""));
      accepted = bang.legs; (bang.out || []).forEach(function (x) { skipped.push(x); });
      out.innerHTML = '<div class="apMuted" style="padding:4px 0">Booked on Bangbet · ' + accepted.length + " validated leg" + (accepted.length === 1 ? "" : "s") + (skipped.length ? " · " + skipped.length + " skipped" : "") + " · code is in Booked codes below</div>" + codeHtml(bang) + movedHtmlOf(bang.moved) + skipHtmlOf(skipped);
      return;
    }
    var booked = await sportyCode(accepted, "SportyBet booking code", batch);
    if (!booked.code) throw new Error(booked.text.replace(/^No SportyBet code: /, ""));
    accepted = booked.legs; (booked.out || []).forEach(function (x) { skipped.push(x); });
    out.innerHTML = '<div class="apMuted" style="padding:4px 0">Booked on SportyBet · ' + accepted.length + " validated leg" + (accepted.length === 1 ? "" : "s") + (skipped.length ? " · " + skipped.length + " skipped" : "") + " · code is in Booked codes below, ready to book on SportyBet</div>" + codeHtml(booked) + movedHtmlOf(booked.moved) + skipHtmlOf(skipped);
  } catch (e) {
    out.innerHTML = '<div class="apNote" style="color:#d92d2a">Could not book on ' + (bangbetOnly ? "Bangbet" : "SportyBet") + ": " + esc(e && e.message ? e.message : e) + "</div>" + skipHtmlOf(skipped);
  } finally { if (btn) { btn.disabled = false; btn.textContent = old; } }
}
var BK = { codes: [] }, BK_KEY = "BZ_AP_BOOKINGS_V1", BK_MAX = 60, bkBatchSeq = 0;
function bkLoad() {
  try {
    var raw = root.localStorage && root.localStorage.getItem(BK_KEY), o = raw ? JSON.parse(raw) : null;
    if (o && Array.isArray(o.codes)) BK.codes = bkKeep(o.codes.filter(function (c) { return c && typeof c === "object" && typeof c.code === "string" && c.code; }).map(function (c) { var strs = function (a) { return Array.isArray(a) ? a.filter(function (x) { return typeof x === "string"; }).slice(0, 51) : []; }; return { code: c.code, ts: Number(c.ts) || 0, batch: typeof c.batch === "string" || typeof c.batch === "number" ? String(c.batch) : "", label: typeof c.label === "string" ? c.label : "Booking code", legs: strs(c.legs), out: strs(c.out), moved: strs(c.moved) }; }));
  } catch (_e) { BK.codes = []; }
}
/* a phone that is full cannot keep the codes: that is said above them */
var codesLost = {};
function codesLostHtml() { return codesLost.bk || codesLost.rnd ? '<div class="apNote" style="color:#d92d2a">This phone could not save the codes (its storage is full or closed). Copy them now: they are gone after a reload.</div>' : ""; }
function bkSave() { try { if (root.localStorage) root.localStorage.setItem(BK_KEY, JSON.stringify(BK)); codesLost.bk = false; } catch (_e) { codesLost.bk = true; } }
/* out: the games that are not on the code, with the reason; moved: the legs whose line has moved. Both stay with the code, also after a reload. */
/* only older codes make room: the codes of the newest split all stay, however many they are */
function bkKeep(list) { var b = list.length ? list[list.length - 1].batch : null, n = b ? list.filter(function (c) { return c.batch === b; }).length : 0; return list.slice(-Math.max(BK_MAX, n)); }
/* fifty names at most are kept with a code; the rest are counted, so nothing goes unsaid */
function bkCut(a) { return !Array.isArray(a) ? [] : a.length > 51 ? a.slice(0, 50).concat("+" + (a.length - 50) + " more") : a; }
