/* PART of index.html. Inside , piece 7 of 15. */
function bzFreshBookPick(fresh, p) {
  if (!fresh || !p) return null;
  if (AUTO_MARKET_ID[p.mk]) {
    let x = fresh[p.mk];
    if (x && Number(x.line) !== Number(p.line) && Array.isArray(x.ladder)) x = x.ladder.find((y) => Number(y.line) === Number(p.line)) || null;
    if (!x || Number(x.line) !== Number(p.line)) return null;
    return { book: p.side === "OVER" ? x.overBook : x.underBook };
  }
  return null;
}
function pendingFor(dk) {
    var order = S.cfg.leagues;
    return Object.keys(S.games).map(function (k) { return S.games[k]; }).filter(function (g) {
      return g.status === "pending" && g.dayKey === dk && order.indexOf(g.league) >= 0 &&
        Number.isFinite(startMs(g)) && startMs(g) > Date.now();
    }).sort(function (a, b) { return (order.indexOf(a.league) - order.indexOf(b.league)) || (startMs(a) - startMs(b)); });
  }
function scopeGames(dk) {
    return Object.keys(S.games).map(function (k) { return S.games[k]; }).filter(function (g) {
      return g.dayKey === dk && S.cfg.leagues.indexOf(g.league) >= 0 &&
        g.status !== "gone" && Number.isFinite(startMs(g)) && startMs(g) > Date.now();
    });
  }
var _wakeTurn = 0, _wakeP = null;
function acquireWake() {
  if (!navigator.wakeLock || ctx.wake) return Promise.resolve();
  if (_wakeP) return _wakeP;
  var turn = _wakeTurn, own = _wakeP = navigator.wakeLock.request("screen").then(function (w) {
    if (_wakeP === own) _wakeP = null;
    if (turn !== _wakeTurn) { try { w.release(); } catch (e) {} return; }
    ctx.wake = w;
    w.addEventListener && w.addEventListener("release", function () { if (ctx.wake === w) ctx.wake = null; });
  }, function () { if (_wakeP === own) _wakeP = null; });
  return own;
}
function releaseWake() { _wakeTurn++; _wakeP = null; try { if (ctx.wake) ctx.wake.release(); } catch (e) {} ctx.wake = null; }
var AP_RECHECK_MS = 3 * 60000;
function sigOfData(ln) {
  try {
    if (!ln || ln.err) return null;
    var out = {}, n = 0;
    BZ_KNOWN_MARKETS.forEach(function (k) { var o = ln[k]; if (o && isFinite(Number(o.line))) { out[k] = [Number(o.line), bzFairSig(o)]; n++; } });
    return n ? out : null;
  } catch (e) { return null; }
}
function sigChanged(a, b) {
    if (!a || !b) return false;
    var keys = {}; Object.keys(a).concat(Object.keys(b)).forEach(function (k) { keys[k] = 1; });
    return Object.keys(keys).some(function (k) {
      var x = a[k], y = b[k];
      if (!x || !y) return true;
      return x[0] !== y[0] || x[1] !== y[1];
    });
  }
