/* PART of index.html. Inside , piece 1 of 15. */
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
var AUTO_MARKET_ID = Object.freeze({ ft: "258", h1: "276", tth: "260", tta: "261", hcp: "256" }); /* winner never (owner, 1 Jan 2027) */
function autoBookOk(p) {
  var mk = String(p && (p.mk || p.marketKey) || "").toLowerCase(), k = p && p.book;
  if (!AUTO_MARKET_ID[mk] || !k || String(k.marketId || "") !== AUTO_MARKET_ID[mk]) return false;
  var sp = String(k.specifier || "").toLowerCase().replace(/[;,]/g, "|");
  var specOk = mk === "hcp" ? /(^|\|)hcp\s*=/.test(sp) : /(^|\|)total\s*=/.test(sp);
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
