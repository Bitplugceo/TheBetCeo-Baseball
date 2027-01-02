/* PART of index.html. Inside , piece 12 of 15. */
async function runSplit() {
  var m = multiBegin(); if (!m) return;
  var n = multiN(), skipped = [];
  try {
    var pf = preflightLegs(m.snapshot); skipped = pf.skipped;
    m.out.innerHTML = '<div class="apMuted">Checking ' + pf.candidates.length + ' game' + (pf.candidates.length === 1 ? "" : "s") + ' on SportyBet…</div>';
    var accepted = await validateLegs(pf.candidates, skipped);
    if (slipChanged(m)) { m.out.innerHTML = '<div class="apNote">The displayed slip changed while the SportyBet line check was running. Review it and tap again; nothing was submitted.</div>'; return; }
    if (!accepted.length) { m.out.innerHTML = '<div class="apNote">Nothing booked: no displayed game passed the live SportyBet line check.</div>' + skipHtmlOf(skipped); return; }
    accepted = sortByKickoff(accepted, function (v) { return v.game; });
    var chunks = []; for (var i = 0; i < accepted.length; i += n) chunks.push(accepted.slice(i, i + n));
    if (!splitIsCorrect(chunks, accepted.length, n)) { m.out.innerHTML = '<div class="apNote" style="color:#d92d2a">Split check failed: the codes were not in exact order of the start times, so nothing was booked.</div>' + skipHtmlOf(skipped); return; }
    var noTime = accepted.filter(function (v) { return !isFinite(startMs(v.game)); }).length;
    var told = 0, cards = [], failed = 0, gone = 0 /* refused while a code was booked */, okCodes = 0, batchId = "s" + Date.now() + "_" + (++bkBatchSeq);
    for (var c = 0; c < chunks.length; c++) {
      if (m.btn) m.btn.textContent = "Booking code " + (c + 1) + "/" + chunks.length + "…";
      var ch = chunks[c], times = function (l) { return l.length ? fmtTime(l[0].game) + (l.length > 1 ? " – " + fmtTime(l[l.length - 1].game) : "") : ""; }, range = times(ch);
      try {
        var booked = await sportyCode(ch, "SportyBet split code " + (c + 1) + " of " + chunks.length + " · " + range, batchId);
        if (!booked.code) throw new Error(booked.text.replace(/^No SportyBet code: /, ""));
        (booked.out || []).forEach(function (x) { skipped.push(x); }); gone += ch.length - booked.legs.length; ch = booked.legs; range = times(ch);
        okCodes++; told = skipped.length;
      } catch (e) {
        failed++; told = skipped.length; /* its games belong to this code, not to the next */ cards.push('<div class="apNote" style="color:#d92d2a">Code ' + (c + 1) + " of " + chunks.length + " (" + ch.length + " games, " + esc(range) + ") could not be booked: " + esc(e && e.message ? e.message : e) + "</div>");
      }
      m.out.innerHTML = '<div class="apMuted" style="padding:4px 0">' + (accepted.length - gone) + " valid game" + (accepted.length - gone === 1 ? "" : "s") + " → " + okCodes + "/" + chunks.length + " code" + (chunks.length === 1 ? "" : "s") + " booked" + (skipped.length ? " · " + skipped.length + " skipped" : "") + (noTime ? " · " + noTime + " without a kickoff time placed last" : "") + (okCodes ? " · codes are in Booked codes below" : "") + "</div>" + goneOn(m) + cards.join("") + skipHtmlOf(skipped);
    }
  } catch (e) {
    m.out.innerHTML = '<div class="apNote" style="color:#d92d2a">Could not split: ' + esc(e && e.message ? e.message : e) + "</div>" + skipHtmlOf(skipped);
  } finally { multiEnd(m); }
}
