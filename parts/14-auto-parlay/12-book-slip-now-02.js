/* PART of index.html. Inside , piece 11 of 15. */
function bkAdd(code, label, legs, batch, out, moved) {
  if (!Array.isArray(legs) || !legs.length) return;
  if (!codesLost.bk) bkLoad(); /* another tab may have booked since: its codes stay */
  BK.codes.push({ code: String(code), ts: Date.now(), batch: batch || ("b" + Date.now() + "_" + (++bkBatchSeq)), label: String(label || "SportyBet booking code"), legs: bkCut(legs),
out: bkCut(out), moved: bkCut(moved) });
  BK.codes = bkKeep(BK.codes);
  bkSave(); renderBookings();
}
function bkReset() {
  BK.codes = []; bkSave(); renderBookings();
  var bo = $("apBookOut"); if (bo) bo.innerHTML = "";
  var so = $("apSplitOut"); if (so) so.innerHTML = "";
}
/* the codes whose games are open now: they stay open when the list is drawn again */
function openGames(el) { var o = Object.create(null); if (el && el.querySelectorAll) Array.prototype.forEach.call(el.querySelectorAll("details[data-games]"), function (d) { if (d.open) o[d.getAttribute("data-games")] = 1; }); return o; }
function renderBookings() {
  var el = $("apBookingsWrap"); if (!el) return; var open = openGames(el); bindCopyBox(el);
  if (!BK.codes.length) { el.innerHTML = ""; return; }
  var games = 0; BK.codes.forEach(function (c) { games += (c.legs || []).length; });
  var html = '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0 2px"><b style="color:var(--text,#111);font-size:13px">🎫 Booked codes</b><span class="apMuted">' + BK.codes.length + " code" + (BK.codes.length === 1 ? "" : "s") + " · " + games + ' games</span><button type="button" class="apTool warn" data-act="bk-clear" style="margin-left:auto;padding:5px 9px;font-size:11px">Clear bookings</button></div>';
   
  var batches = [], idx = Object.create(null);
  BK.codes.forEach(function (c) { var k = String(c.batch || c.ts); if (idx[k] == null) { idx[k] = batches.length; batches.push([]); } batches[idx[k]].push(c); });
  for (var b = batches.length - 1; b >= 0; b--) {
    batches[b].forEach(function (c) {
      var legs = (c.legs || []).map(function (l, j) { return (j + 1) + ". " + esc(l); }).join("<br>");
      html += '<div class="apNote apCodeCard" style="text-align:center"><div class="apMuted">' + esc(c.label || "Booking code") + " · " + (c.legs || []).length + ' games</div>'
        + '<div style="font-size:28px;font-weight:900;letter-spacing:3px;margin:6px 0">' + esc(c.code) + '</div>'
        + (legs ? '<details data-games="' + esc(c.code) + '"' + (open[c.code] ? " open" : "") + ' style="text-align:left;margin:4px 0"><summary class="apMuted" style="cursor:pointer">Show games</summary><div class="apMuted" style="line-height:1.6;margin:6px 0">' + legs + '</div></details>' : "") + movedHtmlOf(c.moved) + skipHtmlOf(c.out || [])
        + '<button type="button" class="apTool pri" data-copy="' + esc(c.code) + '" style="justify-content:center">📋 Copy code</button></div>';
    });
  }
  el.innerHTML = codesLostHtml() + html;
}
var RND = { used: {}, codes: [], splitN: 8, randN: 8 }, RND_KEY = "BZ_AP_RANDOM_V1", multiMode = "";
