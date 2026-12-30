/* PART of index.html. Inside , piece 1 of 15. */
(function (root) {
"use strict";
var LS_KEY = "BZ_AUTOPARLAY_V1";
var S = null;
var ctx = { want: false, running: false, wake: null, loadedKey: "", lastErr: "", fullView: false };
root.__apRunning = function () { return !!ctx.running; };
function $(id) { return document.getElementById(id); }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function fin(x) { return (typeof x === "number" && isFinite(x)) || (typeof x === "string" && x.trim() !== "" && isFinite(Number(x))); }
function clampInt(v, lo, hi, d) { var n = parseInt(v, 10); if (!isFinite(n)) return d; return Math.max(lo, Math.min(hi, n)); }
function withTimeout(p, ms) { return Promise.race([Promise.resolve(p), sleep(ms).then(function () { return "__timeout__"; })]); }
function dayKeyOf(offset) {
  var s = watDayBounds(offset)[0], d = new Date(s + 3600000);
  return "" + d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, "0") + String(d.getUTCDate()).padStart(2, "0");
}
function keyToOffset(key) {
  var m = String(key || "").match(/^(\d{4})(\d{2})(\d{2})$/); if (!m) return NaN;
  var day = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))); if (day.getUTCMonth() !== Number(m[2]) - 1 || day.getUTCDate() !== Number(m[3])) return NaN;
  var q = dayKeyOf(0).match(/^(\d{4})(\d{2})(\d{2})$/);
  return Math.round((Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) - Date.UTC(Number(q[1]), Number(q[2]) - 1, Number(q[3]))) / 86400000);
}
function startMs(g) {
  var v = g && g.eventDate; if (v == null || v === "") return NaN;
  var n = Number(v); if (isFinite(n) && n > 0) return n < 1e12 ? n * 1000 : n;
  var t = Date.parse(String(v)); return isFinite(t) ? t : NaN;
}
function hasStarted(g) { var t = startMs(g); return isFinite(t) && t <= Date.now(); }
function fmtTime(g) { var t = startMs(g); return isFinite(t) ? fmtT(t) : "NaN"; }
/* LOCKED NOTE #23: chosen by the owner, see LOCKED-NOTES.md. */
function freshCfg() { return { legs: 8, day: 0, allMode: true, leagues: [], minGrade: "C", rankBy: "WIN", ev: "OFF" }; }
function load(srcObj) {
    var s = null;
    if (srcObj && typeof srcObj === "object") s = srcObj;
    else { try { s = JSON.parse(localStorage.getItem(LS_KEY) || "null"); } catch (e) { s = null; } }
    if (!s || typeof s !== "object" || s.v !== 1) s = { v: 1 };
    s.cfg = Object.assign(freshCfg(), s.cfg && typeof s.cfg === "object" ? s.cfg : {});
    s.cfg.legs = clampInt(s.cfg.legs, 1, 50, 8);
    s.cfg.day = s.cfg.day === 1 ? 1 : 0;
    if (!Array.isArray(s.cfg.leagues)) s.cfg.leagues = [];
    s.cfg.leagues = s.cfg.leagues.filter(function (v, i, a) { return typeof v === "string" && v && a.indexOf(v) === i; });
    s.cfg.allMode = s.cfg.allMode !== false;
    s.cfg.minGrade = ["A", "B", "C"].indexOf(String(s.cfg.minGrade || "C").toUpperCase()) >= 0 ? String(s.cfg.minGrade || "C").toUpperCase() : "C";
    /* Design: a win chance is an honest one now, 52.5% to 58% as a rule, which is grade C. So the lowest grade starts at C; a stored B was the old start and is changed once. */
    if (s.formula === undefined && s.cfg.minGrade === "B") s.cfg.minGrade = "C";
     
    s.cfg.rankBy = s.cfg.rankBy === "TIME" ? "TIME" : "WIN";
     
    s.cfg.ev = SlipMix.level(s.cfg.ev);
    delete s.cfg.skipNegEv; delete s.cfg.onlyPriced; delete s.odds;
    if (!s.games || typeof s.games !== "object" || Array.isArray(s.games)) s.games = {};
    s.run = Object.assign({ active: false, discovered: {}, info: {}, available: {} }, s.run && typeof s.run === "object" ? s.run : {});
    s.run.active = false;  
    if (!s.run.discovered || typeof s.run.discovered !== "object" || Array.isArray(s.run.discovered)) s.run.discovered = {};
    if (!s.run.available || typeof s.run.available !== "object" || Array.isArray(s.run.available)) s.run.available = {};
    if (!s.run.info || typeof s.run.info !== "object" || Array.isArray(s.run.info)) s.run.info = {};
     
    var cutoff = dayKeyOf(-1);
    /* what was asked on days that are over goes too */
    [s.run.discovered, s.run.info, s.run.available].forEach(function (o) { Object.keys(o).forEach(function (k) { if (String(k).split("|").pop() < cutoff) delete o[k]; }); });
    Object.keys(s.games).forEach(function (k) {
      var g = s.games[k];
      if (!g || !g.dayKey || String(g.dayKey) < cutoff || String(g.dayKey) > dayKeyOf(1)) { delete s.games[k]; return; }
      if (["pending", "play", "noplay", "projection", "nodata", "noline", "error", "gone", "started"].indexOf(g.status) < 0) apWaitAgain(g);
      delete g.prediction;
      if (g.best && BZ_ACTIVE_MARKETS.indexOf(String(g.best.marketKey || g.best.mk || "").toLowerCase()) < 0) {
        g.best = null; g.status = "pending"; g.at = 0; g.err = "";
      }
      if (Array.isArray(g.alts)) g.alts = g.alts.filter(function (x) { return x && BZ_ACTIVE_MARKETS.indexOf(String(x.marketKey || x.mk || "").toLowerCase()) >= 0; });
      if (g.status === "play" && !g.best) g.status = "pending";
      /* once: games stored before the order "main line only", those of another formula, and those of the other mode, are predicted again */
      if ((s.lineRule !== "main" || s.formula !== BZ_MODEL_VERSION || s.rule !== engineRule.tag()) && (g.status === "play" || g.status === "noplay" || g.status === "projection")) apWaitAgain(g);
    });
    s.lineRule = "main"; s.formula = BZ_MODEL_VERSION; s.rule = engineRule.tag();
    return s;
  }
var IDB_NAME = "BZ_AUTOPARLAY_DB", IDB_STORE = "kv", _idbP = null, _idbLatest = null, _idbT = null, _lsFailed = false;
function idbOpen() {
    if (_idbP) return _idbP;
    _idbP = new Promise(function (res, rej) {
      try {
        var rq = root.indexedDB.open(IDB_NAME, 1);
        rq.onupgradeneeded = function () { try { rq.result.createObjectStore(IDB_STORE); } catch (e) {} };
        rq.onsuccess = function () { rq.result.onclose = function () { _idbP = null; }; res(rq.result); };
        rq.onerror = function () { rej(rq.error || new Error("IndexedDB open failed")); };
        rq.onblocked = function () { rej(new Error("IndexedDB blocked")); };
      } catch (e) { rej(e); }
    });
    _idbP.catch(function () { _idbP = null; });
    return _idbP;
  }
function idbPut(json) {
    return idbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(json, LS_KEY);
        tx.oncomplete = function () { res(); };
        tx.onerror = tx.onabort = function () { rej(tx.error || new Error("IndexedDB write failed")); };
      });
    });
  }
function idbGet() {
    return idbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        var rq = db.transaction(IDB_STORE, "readonly").objectStore(IDB_STORE).get(LS_KEY);
        rq.onsuccess = function () { res(rq.result == null ? null : rq.result); };
        rq.onerror = function () { rej(rq.error); };
      });
    });
  }
var _idbDirty = false, _idbTries = 0;
function idbFlush() {
    _idbT = null;
    var json = _idbLatest; if (json == null) return;
    idbPut(json).then(function () { if (json === _idbLatest) _idbDirty = false; _idbTries = 0; if (_lsFailed && ctx.lastErr === "Could not save memory (storage full?)") ctx.lastErr = ""; },
      function () { if (_lsFailed) ctx.lastErr = "Could not save memory (storage full?)"; if (!_idbT) _idbT = setTimeout(idbFlush, Math.min(6e4, 2e3 * Math.pow(2, _idbTries++))); });
  }
function save(keepStamp) {
    var json;
    try { if (!keepStamp) S.savedAt = Date.now(); json = JSON.stringify(S); } catch (e) { return; }
    try { localStorage.setItem(LS_KEY, json); _lsFailed = false; } catch (e) { _lsFailed = true; }
    _idbLatest = json; _idbDirty = true; _idbTries = 0;
    if (!_idbT) _idbT = setTimeout(idbFlush, 300);
  }
function hydrateFromIdb() {
    idbGet().then(function (json) {
      if (!json || !S || ctx.running) return;
      var o = null; try { o = JSON.parse(json); } catch (e) { o = null; }
      if (!o || typeof o !== "object" || o.v !== 1 || !(Number(o.savedAt) > Number(S.savedAt || 0))) return;
      S = load(o); S.run.active = false; save(true); render();
    }).catch(function () {});
  }
root.addEventListener && root.addEventListener("pagehide", function () { try { if (_idbT || _idbDirty) { clearTimeout(_idbT); idbFlush(); } } catch (e) {} });
document.addEventListener && document.addEventListener("visibilitychange", function () { try { if (document.visibilityState === "hidden" && (_idbT || _idbDirty)) { clearTimeout(_idbT); idbFlush(); } } catch (e) {} });
var GRADE_RANK = { "A": 8, "B": 5, "C": 2 };
function gradeRank(g) { var k = normGrade(g); return GRADE_RANK[k] != null ? GRADE_RANK[k] : 0; }
function abGrade(g) { var k = normGrade(g); return k === "A" || k === "B" || k === "C"; }
var AUTO_MARKET_ID = Object.freeze({ ft: "258", h1: "276", tth: "260", tta: "261", hcp: "256", ml: "251" });
function autoBookOk(p) {
  var mk = String(p && (p.mk || p.marketKey) || "").toLowerCase(), k = p && p.book;
  if (!AUTO_MARKET_ID[mk] || !k || String(k.marketId || "") !== AUTO_MARKET_ID[mk]) return false;
  var sp = String(k.specifier || "").toLowerCase().replace(/[;,]/g, "|");
  var specOk = mk === "ml" ? !sp : mk === "hcp" ? /(^|\|)hcp\s*=/.test(sp) : /(^|\|)total\s*=/.test(sp);
  var side = String(p.side || "").toUpperCase();
  return !!(String(k.eventId || "").trim() && String(k.outcomeId || "").trim() && specOk &&
    (side === "OVER" || side === "UNDER") && bzSideOfPick(p.pick) === side);
}
function isFullPlay(p) {
  var mk = String(p && p.mk || p && p.marketKey || "").toLowerCase();
  return !!(p && !p.projectionOnly && AUTO_MARKET_ID[mk] && autoBookOk(p) && isFiniteVal(p.line) &&
    p.pick && p.pick !== "NO PLAY" && isFiniteVal(p.pSide) && Number(p.pSide) > 0 && Number(p.pSide) < 1 &&
    abGrade(p.grade) && bookComplete(p.book));
}
function strength(p) { var s = Number(p && p.pSide); return isFinite(s) ? s : NaN; }
