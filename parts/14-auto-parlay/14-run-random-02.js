/* PART of index.html. Inside , piece 13 of 15. */
var BZ_AP_INTENT_MAX_MS = 12 * 60 * 60 * 1000;
var BZ_AP_NOTIFY_ASKED_KEY = "BZ_AP_NOTIFY_ASKED_V1";
/* Design: what the table shows always belongs to the mode on the button: games filled in the other mode are filled again. Started games stay. */
/* the league records arrived, or a pause is over: what was held for it is predicted again */
document.addEventListener("league-trust", function () {
  if (!S || !S.games) return; var n = 0;
  Object.keys(S.games).forEach(function (k) { var g = S.games[k], L = g && BZ_LEAGUES[g.league]; if (!g || g.status !== "noplay" || hasStarted(g) || !bzHoldOver(JSON.stringify([g.err, g.errorDetail, g.marketResults]), L && L.name)) return; apWaitAgain(g); n++; });
  if (n) { save(); if ($("apModal")) { render(); fillSoon(); } }
});
document.addEventListener("engine-mode", function () {
  if (!S || !S.games) return;
  Object.keys(S.games).forEach(function (k) { var g = S.games[k]; if (!g || ["play", "noplay", "projection"].indexOf(g.status) < 0 || hasStarted(g)) return; apWaitAgain(g); });
  S.rule = engineRule.tag(); save(); if ($("apModal")) { render(); fillSoon(); }
});
function apIntentSet() { try { localStorage.setItem(BZ_AP_INTENT_KEY, JSON.stringify({ at: Date.now(), dk: dayKeyOf(S.cfg.day) })); } catch (_e) {} }
function apIntentClear() { try { localStorage.removeItem(BZ_AP_INTENT_KEY); } catch (_e) {} }
function apIntentGet() {
  try {
    var it = JSON.parse(localStorage.getItem(BZ_AP_INTENT_KEY) || "null");
    if (!it || typeof it !== "object" || !it.dk || !Number.isFinite(Number(it.at)) || Date.now() - Number(it.at) < 0 || Date.now() - Number(it.at) >= BZ_AP_INTENT_MAX_MS) return null;
    return it;
  } catch (_e) { return null; }
}
function apAutoResume(triesLeft) {
  var it = apIntentGet();
  if (!it) { apIntentClear(); return; }
  if (!S || ctx.running) return;
  var engineReady = !!(BZ_LEAGUES && Object.keys(BZ_LEAGUES).length && typeof discover === "function" && typeof bzFetchVerifiedPrematchEvent === "function");
  if (!engineReady) { if (triesLeft > 0) setTimeout(function () { apAutoResume(triesLeft - 1); }, 1000); return; }
  var dk = dayKeyOf(S.cfg.day);
  if (it.dk !== dk) {
    var off = keyToOffset(it.dk);
    if (!Number.isFinite(off) || off < 0 || off > 1) { apIntentClear(); return; }
    S.cfg.day = off; dk = dayKeyOf(off);
  }
  if (!Array.isArray(S.cfg.leagues) || !S.cfg.leagues.length) { apIntentClear(); return; }
  ctx.chkDay = dayKeyOf(S.cfg.day); ctx.chkNote = "Continued automatically after the page was closed";
  save(); render();
  runLoop(false).catch(function (e) { ctx.lastErr = String(e && e.message || e); apIntentClear(); render(); });
}
function apAutoResumeSoon() {
  if (apIntentGet()) setTimeout(function () { apAutoResume(30); }, 1800);
  else apIntentClear();
}
function apAskNotifyOnce() {
  try {
    if (!root.Notification || Notification.permission !== "default" || localStorage.getItem(BZ_AP_NOTIFY_ASKED_KEY)) return;
    localStorage.setItem(BZ_AP_NOTIFY_ASKED_KEY, "1");
    Notification.requestPermission().catch(function () {});
  } catch (_e) {}
}
