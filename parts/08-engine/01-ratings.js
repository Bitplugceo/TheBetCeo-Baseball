/* PART of index.html. */
(function bzRatingsInstall() {
  "use strict";
  /* Design: The numbers of the coming games, made by the server every hour from every past game and the announced starting pitchers (tools/ratings-job.mjs). The app reads that file when it starts and every hour. It
     also holds both teams' last five games over the end of a season and their last meetings, so a game needs no other request and the first weeks of a season play too. A game is found
     by its ESPN number, else by its two teams and its day. Without a rating of both teams nothing plays: the last five games alone lost on past seasons. */
  var RATING_ID = "o8ouhs", MIN_GAMES = 5, EVERY_MS = 36e5, OLD_MS = 36 * 36e5, AGAIN_MS = 60e3, st = { file: null, byId: null, at: 0, triedAt: 0, error: null, fails: 0 }, busy = null, timer = 0;
  function pull(force) {
    if (busy) return busy;
    if (!force && (st.file && Date.now() - st.at >= 0 && Date.now() - st.at < EVERY_MS || st.error && Date.now() - st.triedAt >= 0 && Date.now() - st.triedAt < (/HTTP 40[13]|abort/i.test(st.error) ? 5e3 : AGAIN_MS))) return Promise.resolve(st.file);
    st.triedAt = Date.now();
    busy = (async function () {
      var ctl = new AbortController(), stop = setTimeout(function () { ctl.abort(); }, 15000);
      try {
        var gz = typeof DecompressionStream === "function", r = await fetch(BZ_WORKER_URL + "/bz/ratings" + (gz ? "" : "?plain=1"), { credentials: "omit", signal: ctl.signal }); if (!r.ok) throw new Error("HTTP " + r.status);
        take(gz ? await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).json() : await r.json());
      } catch (e) { st.error = String(e && e.message || e); st.fails++; if (!st.file && !timer) later(/HTTP 40[13]|abort/i.test(st.error) ? 5e3 : AGAIN_MS + 1000); } finally { clearTimeout(stop); busy = null; }
      return st.file;
    })();
    return busy;
  }
  /* a prediction that needs the numbers does not go on without them after one failed try: they are asked for again five seconds later, eight seconds at most in all. After three failures in a row the minute counts again */
  function ready() {
    var wait = function (ms) { return new Promise(function (f) { setTimeout(f, ms); }); }, have = st.file && Date.now() - st.file.at < OLD_MS;
    return Promise.race([have || busy || st.fails >= 3 ? pull(false) : wait(Math.max(0, st.triedAt + 5e3 - Date.now())).then(function () { return pull(true); }), wait(8000).then(function () { return st.file; })]);
  }
  /* the server refuses while the app is locked; then it is asked again five seconds later, so it is there right after the PIN. While the PIN screen stands nothing is asked */
  function later(ms) { timer = setTimeout(function () { timer = 0; var o = document.getElementById("engineLockOverlay"); if (o && !o.classList.contains("hidden")) later(5e3); else pull(false); }, ms); }
  function take(f) {
    if (!f || f.v !== 1 || !Array.isArray(f.games)) throw new Error("not a ratings file"); if (String(f.id).split("/")[1] !== RATING_ID) throw new Error("ratings of another version");
    var first = !st.file; st.byId = new Map(f.games.map(function (g) { return [String(g[0]), g]; })); st.file = f; st.at = Date.now(); st.error = null; st.fails = 0;
    if (first && window.bzRatingsCame) window.bzRatingsCame();
  }
  function fresh() { return st.file && Date.now() - st.file.at < OLD_MS ? st.file : null; }
  /* f: a match of the list -> its row and 1, or -1 when the row holds the two teams the other way round */
  function row(f) {
    if (!fresh() || !f) return null; var h = String(f.homeEspn || ""), a = String(f.awayEspn || ""), start = Number(f.start), g = st.byId.get(String(f.espnId || "")) || null;
    var same = function (x) { return String(x[2]) === h && String(x[3]) === a ? 1 : String(x[2]) === a && String(x[3]) === h ? -1 : 0; };
    if (!h || !a) return null; if (g && !same(g)) g = null;
    if (!g && start > 0) g = st.file.games.filter(function (x) { return same(x) && Math.abs(x[1] * 1000 - start) < 3 * 36e5; }).sort(function (x, y) { return Math.abs(x[1] * 1000 - start) - Math.abs(y[1] * 1000 - start); })[0] || null;
    return g ? { g: g, side: same(g) } : null;
  }
  /* what the formula needs: our total and margin, seen from the match's home side; null = no rating of both teams */
  function find(f) { var x = row(f); if (!x || !(x.g[8] >= MIN_GAMES) || !Number.isFinite(x.g[5]) || !Number.isFinite(x.g[6])) return null; return { t: x.g[5], d: x.side * x.g[6], n: x.g[8], lk: x.g[4], trust: trust(), open: st.file.open || null }; }
  /* does the game wait for the name of a starting pitcher? */
  function waits(f) { if (!fresh() || !f) return false; var id = String(f.espnId || ""); return (st.file.wait || []).some(function (x) { return id && String(x[0]) === id; }); }
  /* the starting pitchers the numbers were made with, home side first, and whether the real line-ups were known */
  function starters(f) { var x = row(f), s = x && x.g[12]; return Array.isArray(s) ? { home: s[x.side > 0 ? 0 : 1], away: s[x.side > 0 ? 1 : 0], lineups: x.g[13] === 1 } : null; }
  /* the shares measured with this very formula; those of another version do not count */
  function trust() { return String(st.file.id).split("/")[0] === BZFormula.ID ? soundTrust(st.file.trust) : null; }
  /* a share that is no number is not taken: the built-in shares count for that league */
  function soundTrust(T) { if (!T || typeof T !== "object") return null; var ok = function (v) { return typeof v === "number" && isFinite(v); }, out = {}; Object.keys(T).forEach(function (k) { var x = T[k]; if (k === "part" ? ok(x) : x && [x.t, x.d].every(function (p) { return Array.isArray(p) && ok(p[0]) && ok(p[1]); })) out[k] = x; }); return out; }
  /* the last five games of both teams and their meetings as the app works with them; null when one team has fewer than five stored. An older file that holds more is read as its newest five only. */
  function games(f) {
    var x = row(f); if (!x) return null; var H = x.side > 0 ? x.g[9] : x.g[10], A = x.side > 0 ? x.g[10] : x.g[9]; if (!Array.isArray(H) || !Array.isArray(A) || H.length < 5 || A.length < 5) return null;
    var num = function (v) { return typeof v === "number" && isFinite(v) ? v : NaN; }, one = function (g) { return { id: String(g[0]), t: g[1] * 1000, opp: String(g[2]), oppName: "", home: !!(g[3] & 1), ns: !!(g[3] & 2), ot: 0, pf: g[4], pa: g[5], pf1: num(g[6]), pa1: num(g[7]) }; };
    var met = (x.g[11] || []).slice(0, 5).map(function (m) { var h = x.side > 0 ? [m[2], m[3], num(m[4]), num(m[5])] : [m[3], m[2], num(m[5]), num(m[4])]; return { eventId: String(m[0]), t: m[1] * 1000, day: Math.floor((m[1] * 1000 + 3600000) / 86400000), home: h[0], away: h[1], h1Home: h[2], h1Away: h[3], ft: h[0] + h[1], h1: h[2] + h[3], tth: h[0], tta: h[1], hcp: h[0] - h[1], ml: h[0] - h[1] }; });
    return { gH: H.slice(0, 5).map(one), gA: A.slice(0, 5).map(one), h2h: met, numbers: (st.file.numbers || {})[x.g[4]] || null, at: st.file.at };
  }
  window.bzRatings = { ready: ready, state: st, RATING_ID: RATING_ID, pull: pull, take: take, fresh: fresh, find: find, games: games, waits: waits, starters: starters };
  setTimeout(function () { pull(false); }, 4000);
  setInterval(function () { if (!document.hidden) pull(false); }, 30 * 60 * 1000);
})();
