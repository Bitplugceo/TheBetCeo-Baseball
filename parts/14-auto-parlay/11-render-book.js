/* PART of index.html. Inside , piece 10 of 15. */
function slipSnapshotKey(sel) {
    return JSON.stringify((Array.isArray(sel) ? sel : []).map(function (g) {
      var b = g && g.best || {}, k = b.book || {};
      return [String(g && g.key || ""), String(g && g.home || ""), String(g && g.away || ""), String(g && g.eventDate || ""), String(b.marketKey || ""), String(b.pick || ""), String(b.line == null ? "" : b.line), String(k.eventId || ""), String(k.marketId || ""), String(k.specifier || ""), String(k.outcomeId || ""), String(b.market || ""), String(b.side || ""), String(b.grade || ""), b.win == null ? "" : Number(b.win).toFixed(4), String(b.reach == null ? "" : JSON.stringify(b.reach)), String(b.projection == null ? "" : b.projection)];
    }));
  }
/* the slip holds as many games as "Parlay legs" says, from the top of the table; the split and random codes keep all of them */
function slipSel() { return (Array.isArray(ctx.tableSel) ? ctx.tableSel : []).slice(0, S.cfg.legs); }
/* Owner 2 Jan 2027 (all engines): total odds show before booking, header exactly
   "Slip · 3 Legs · Odds 5.29". Odds are the product of the legs' display odds
   (SportyBet catalogue, display only, never a decision); a leg without odds means
   no total is shown, never an invented one. */
function slipOddsOf(sel) {
  if (!Array.isArray(sel) || !sel.length) return null;
  var p = 1;
  for (var i = 0; i < sel.length; i++) { var o = Number(sel[i] && sel[i].best && sel[i].best.displayOdds); if (!(o > 1)) return null; p *= o; }
  return p;
}
function slipHeaderText(n, odds) {
  return "Slip · " + n + " Leg" + (n === 1 ? "" : "s") + (Number(odds) > 1 ? " · Odds " + Number(odds).toFixed(2) : "");
}
function renderBook() {
    var bar = $("apBookBar"), out = $("apBookOut"), sum = $("apBookSum"); if (!bar) return;
    var sel = slipSel();
    var snapshot = makeSlipSnapshot(sel), key = slipSnapshotKey(snapshot);
    if (ctx.bookKey !== key) { ctx.bookKey = key; if (out) out.innerHTML = ""; var so = $("apSplitOut"); if (so) so.innerHTML = ""; }
    renderMultiTools((ctx.tableSel || []).length);
    var anyPlay = false;
    try { anyPlay = ctx.shown > 0 && scopeGames(dayKeyOf(S.cfg.day)).some(function (g) { return g && g.status === "play" && (g.best || (Array.isArray(g.alts) && g.alts.length)); }); } catch (_e) { anyPlay = false; }
    var layout = "sportybet-single-double-bangbet-v1|" + (sel.length ? "slip" : "none") + "|" + (anyPlay ? "t" : "-");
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
    if (sum) sum.textContent = slipHeaderText(snapshot.length, slipOddsOf(sel));
    var bk = $("apBook");
    if (bk && ctx.bookBusy && !bk.disabled) { bk.disabled = true; bk.textContent = "Checking the legs…"; } /* made anew while a booking runs */
    if (bk) bk.onclick = function () {
      /* Owner 2 Jan 2027: single tap = SportyBet only; double tap same button within 350ms = Bangbet only. */
      if (ctx.bookTapTimer && ctx.bookTapKey === key) {
        clearTimeout(ctx.bookTapTimer); ctx.bookTapTimer = null; ctx.bookTapKey = "";
        bookSlip(snapshot, bk, $("apBookOut"), key, "bangbet");
        return;
      }
      if (ctx.bookTapTimer) clearTimeout(ctx.bookTapTimer);
      ctx.bookTapKey = key;
      ctx.bookTapTimer = setTimeout(function () {
        ctx.bookTapTimer = null; ctx.bookTapKey = "";
        bookSlip(snapshot, $("apBook") || bk, $("apBookOut"), key, "sportybet");
      }, 350);
    };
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
    lines.push("BASEBALL AUTO PARLAY · " + (S && S.cfg && S.cfg.day === 1 ? "Tomorrow" : "Today") + " · " + sel.length + " Leg" + (sel.length === 1 ? "" : "s") + (slipOddsOf(sel) ? " · Odds " + slipOddsOf(sel).toFixed(2) : ""));
     
    sel.forEach(function (g, i) {
      var b = g.best;
      lines.push((i + 1) + ". " + fmtTime(g) + " · " + (g.leagueLabel || g.league) + " · " + g.home + " vs " + g.away);
      lines.push("   " + marketLabel(b, g) + ": " + pickLabel(b, g) + (Number(b.displayOdds) > 1 ? " @ " + Number(b.displayOdds).toFixed(2) : "") + " · " + (b.grade ? "grade " + b.grade + " · " : "") + (fin(b.win) ? Math.round(Number(b.win) * 100) + "%" : "NaN"));
    });
     
    /* joint chance/price/return never shown (locked) */
    return lines.join("\n");
  }
function bookBaseUrl() { return (typeof WORKER_BASE_URL !== "undefined" && WORKER_BASE_URL) ? WORKER_BASE_URL : "https://thebetceo-baseball.dianatiaseca6.workers.dev"; }
function legName(g) { return (g && g.home) + " vs " + (g && g.away); }
/* used in a random code: under the SportyBet game number, or under its own while that is not known yet */
function usedAlready(g) { return !!(g && (RND.used[bookIdOf(g)] || RND.used[g.key])); }
function bookIdOf(g) { var k = g && g.best && g.best.book; return String((k && k.eventId) || (g && g.key) || ""); }
function movedHtmlOf(moved) { return moved && moved.length ? '<div class="apMuted" style="padding:6px 0">Booked on the line of now: ' + moved.map(esc).join(" · ") + "</div>" : ""; }
function skipHtmlOf(skipped) { return skipped.length ? '<div class="apMuted" style="padding:6px 0">Not booked (skipped): ' + skipped.map(esc).join(" · ") + "</div>" : ""; }
/* a match that stands twice in the slip is booked once: one SportyBet code takes one leg of a match */
function onceEach(list, skipped) {
  var seen = Object.create(null); return list.filter(function (g) {
    var k = g && g.best && g.best.book, id = String(k && k.eventId || g && g.value || "").trim().replace(/^sr:match:/i, ""); if (!/\d$/.test(id)) return true;
    if (seen[id]) { skipped.push(legName(g) + " (stands twice in the slip)"); return false; } seen[id] = 1; return true;
  });
}
