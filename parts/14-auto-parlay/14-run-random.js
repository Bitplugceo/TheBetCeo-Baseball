/* PART of index.html. Inside , piece 13 of 15. */
async function runRandom(allowPartial) {
  var m = multiBegin(); if (!m) return;
  var n = multiN(), skipped = [];
  try {
    var pf = preflightLegs(m.snapshot); skipped = pf.skipped;
    m.out.innerHTML = '<div class="apMuted">Checking ' + pf.candidates.length + ' game' + (pf.candidates.length === 1 ? "" : "s") + ' on SportyBet…</div>';
    var accepted = await validateLegs(pf.candidates, skipped);
    if (slipChanged(m)) { m.out.innerHTML = '<div class="apNote">The displayed slip changed while SportyBet validation was running. Review it and tap again; nothing was submitted.</div>'; return; }
    var pool = accepted.filter(function (v) { return !usedAlready(v.game); });
    if (!accepted.length) { m.out.innerHTML = '<div class="apNote">Nothing booked: no displayed game passed the live SportyBet check.</div>' + skipHtmlOf(skipped); return; }
    if (!pool.length) { m.out.innerHTML = '<div class="apNote">All ' + accepted.length + ' valid games are already inside random codes. Tap <b>Clear random</b> to start over.</div>' + skipHtmlOf(skipped); return; }
    if (pool.length < n && !allowPartial) {
      m.out.innerHTML = '<div class="apNote">Only ' + pool.length + ' unused valid game' + (pool.length === 1 ? "" : "s") + ' left (you asked for ' + n + '). No code was booked.<div style="margin-top:8px"><button type="button" class="apTool pri" data-act="rand-partial" style="justify-content:center">🔀 Book the remaining ' + pool.length + '</button></div></div>' + skipHtmlOf(skipped);
      return;
    }
    var pick = shuffled(pool).slice(0, n);
    if (m.btn) m.btn.textContent = "Booking " + pick.length + " random leg" + (pick.length === 1 ? "" : "s") + "…";
    var bang = bangCode(pick, "Bangbet code (backup of a random code)", null).then(bangHtml);
    var asked = pick.length, booked = await bookSafe(pick, skipped, m.out).catch(async function (e) { m.bang = await bang; throw e; }), code = booked.code; pick = booked.legs;
    if (!codesLost.rnd) rndLoad(); /* another tab may have booked since: its codes stay */
    pick.forEach(function (v) { RND.used[bookIdOf(v.game)] = Date.now(); if (v.game && v.game.key) RND.used[v.game.key] = Date.now(); });
    RND.codes.push({ code: code, ts: Date.now(), legs: pick.map(function (v) { return legLine(v.game); }), out: skipped.slice(0, 50), moved: booked.moved }); if (RND.codes.length > BK_MAX) RND.codes = RND.codes.slice(-BK_MAX);
    rndSave(); renderRand();
    var left = pool.length - asked; /* a game that SportyBet refused is not left over */
    m.out.innerHTML = '<div class="apMuted" style="padding:4px 0">Random code booked · ' + pick.length + ' game' + (pick.length === 1 ? "" : "s") + ' · ' + left + ' unused valid game' + (left === 1 ? "" : "s") + ' left' + (skipped.length ? " · " + skipped.length + " skipped" : "") + "</div>" + goneOn(m) + await bang + movedHtmlOf(booked.moved) + skipHtmlOf(skipped);
    updateMultiHint();
  } catch (e) {
    m.out.innerHTML = '<div class="apNote" style="color:#d92d2a">Could not book random picks: ' + esc(e && e.message ? e.message : e) + "</div>" + (m.bang || "") + skipHtmlOf(skipped);
  } finally { multiEnd(m); }
}
function bindMulti() {
  rndLoad(); renderRand(); bkLoad(); renderBookings();
  if (!ctx.codesHeard && root.addEventListener) { ctx.codesHeard = true; root.addEventListener("storage", function (e) { if (!e) return; if (e.key === BK_KEY) { bkLoad(); renderBookings(); } else if (e.key === RND_KEY) { rndLoad(); renderRand(); updateMultiHint(); } }); } /* booked or cleared in another tab */
  var bw = $("apBookingsWrap");
  if (bw) bw.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-act="bk-clear"]') : null; if (!b) return;
    if (ctx.bookBusy || ctx.multiBusy) { root.alert("A booking is running. Clear the list when it is done."); return; }
    if (root.confirm("Clear all booked codes from this list? The codes stay valid on SportyBet; this only removes them from here.")) bkReset();
  });
  var sp = $("apSplitBtn"), sh = $("apShuffleBtn"), go = $("apMultiGo"), x = $("apMultiX"), mi = $("apMultiMinus"), pl = $("apMultiPlus"), inp = $("apMultiN"), rw = $("apRandWrap"), out = $("apSplitOut");
  if (sp) sp.addEventListener("click", function () { setMultiMode("split"); });
  if (sh) sh.addEventListener("click", function () { setMultiMode("rand"); });
  if (x) x.addEventListener("click", function () { if (multiMode) setMultiMode(multiMode); });
  if (mi) mi.addEventListener("click", function () { setMultiN(multiN() - 1); });
  if (pl) pl.addEventListener("click", function () { setMultiN(multiN() + 1); });
  if (inp) {
    inp.addEventListener("input", function () { inp.value = inp.value.replace(/\D/g, "").slice(0, 2); if (inp.value) setMultiN(parseInt(inp.value, 10) || 1); });
    inp.addEventListener("blur", function () { setMultiN(multiN()); });
  }
  if (go) go.addEventListener("click", function () { if (multiMode === "rand") runRandom(false); else if (multiMode === "split") runSplit(); });
  if (out) out.addEventListener("click", function (e) { var b = e.target && e.target.closest ? e.target.closest('[data-act="rand-partial"]') : null; if (b) runRandom(true); });
  if (rw) rw.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-act="rand-clear"]') : null; if (!b) return;
    if (ctx.bookBusy || ctx.multiBusy) { root.alert("A booking is running. Clear the list when it is done."); return; }
    if (root.confirm("Clear all random codes? The games used in them become available to the next shuffle again.")) { rndReset(); var so = $("apSplitOut"); if (so) so.innerHTML = ""; }
  });
}
function copyText(t, done) {
   
    function fallback() {
       
      try {
        var ta = document.createElement("textarea"), was = document.activeElement;
        ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; ta.style.left = "-9999px";
        document.body.appendChild(ta); var ok = false;
        try { ta.select(); ok = document.execCommand("copy"); } catch (_c) {} finally { ta.remove(); try { if (was && was !== document.body) was.focus({ preventScroll: true }); } catch (_f) {} }
        done(!!ok);
      } catch (e) { done(false); }
    }
     
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(function () { done(true); }, fallback); return; }
    } catch (e) {   }
    fallback();
  }
function availableMap(dk) {
    if (!S.run.available || typeof S.run.available !== "object" || Array.isArray(S.run.available)) S.run.available = {};
    if (!S.run.available[dk] || typeof S.run.available[dk] !== "object" || Array.isArray(S.run.available[dk])) S.run.available[dk] = {};
    return S.run.available[dk];
  }
function openLeagues() {
    ctx.readyCount = null;
    var m = $("apLeagueModal"), q = $("apLeagueSearch");
    ctx.leaguesWere = S.cfg.leagues.slice().sort().join("|"); q.value = "";
    m.classList.add("open"); m.setAttribute("aria-hidden", "false");
    allEnsureList(true);
    pullSavedPredictions(false).then(function () { ctx.readyCount = null; if (!_allLoading && m.classList.contains("open")) drawLeagues(allSearchText()); }, function () {});
  }
function closeLeagues() {
     
    var m = $("apLeagueModal");
    m.classList.remove("open"); m.setAttribute("aria-hidden", "true");
    S.cfg.leagues = S.cfg.leagues.filter(function (v, i, a) { return a.indexOf(v) === i; });
    if (ctx.leaguesWere !== S.cfg.leagues.slice().sort().join("|")) S.run.forgot = 0; /* looking at the list without a change does not fill a table that was emptied */ save(); render(); fillSoon();
  }
function drawLeagues(q) {
    q = String(q || "").toLowerCase().trim();
    drawLeaguesAll(q);
  }
function setLeague(v, on) { var i = S.cfg.leagues.indexOf(v); if (on && i < 0) S.cfg.leagues.push(v); if (!on && i >= 0) S.cfg.leagues = S.cfg.leagues.filter(function (x) { return x !== v; }); S.cfg.allMode = false; }
var BZ_AP_INTENT_KEY = "BZ_AP_RESUME_INTENT_V1";
