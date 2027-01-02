/* === BZ-FORMULA BEGIN === */
/* Design: The one formula of the Baseball engine. The app, its learner and the backtest on past seasons all work with this file, so a setting that
   was proven is the setting that plays. The app carries a copy in index.html (node tools/build.mjs). Runs count with extra innings, as the
   bookmaker's markets do. A game is two numbers: the runs of both teams together (t) and the home side less the away side (d). They start from the
   bookmaker's own lines and chances, and our number moves them only as far as past games have shown that our difference to him is real. From the two
   numbers come the chances of every score, and from those the chance of every line of every market.
   Owner decisions 1/2 Jan 2027: no odds or price in any decision; odds are display only. The projection is our ratings
   number alone; the SportyBet catalogue main line is only compared with it. Odds may identify which line is the main
   line and are shown beside the pick, nothing else: never stored with a pick, never sent in the booking payload. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api; else root.BZFormula = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  /* PLAYED: what is predicted. The winner ("ml") is never read and never played (owner, 1 Jan 2027) */
  var MARKETS = ["ft", "h1", "tth", "tta", "hcp", "ml"], PLAYED = ["ft", "h1", "tth", "tta", "hcp"], MAX = 30;
  function fin(x) { return typeof x === "number" && isFinite(x); }
  function mean(a) { var s = 0, i; for (i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : NaN; }
  function sd(a) { if (a.length < 2) return NaN; var m = mean(a); return Math.sqrt(a.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / (a.length - 1)); }
  function hold(p) { return Math.min(0.98, Math.max(0.02, p)); }
  function lg(p) { p = hold(p); return Math.log(p / (1 - p)); }
  function sg(x) { return 1 / (1 + Math.exp(-x)); }

  /* Design: Runs come in bursts, so a side's runs spread wider than pure luck would (r: the smaller, the wider). No game ends level. The home side stops
     batting once it leads in the last inning, so it wins by exactly one run far more often than the plain curve says: one: [away wins by one, home wins by
     one]. half: the first five innings of both sides: part of the whole game's runs and their own spread. Fitted by research/shape.py on 7,100 games of
     2023 to 2025 and held on the 2,469 of 2026. */
  var SHAPE = { mlb: { r: 3.6, one: [1.13, 1.75], half: { a: 0.22, t: 0.537, r: 4 } } };
  function runs(mu, r) { var out = [], p = Math.pow(r / (r + mu), r), k; for (k = 0; k <= MAX; k++) { out[k] = p; p *= (k + r) / (k + 1) * mu / (r + mu); } return out; }
  /* the chances of every score around an expected total t and margin d: { home, away: runs of each side; total: of both; margin: home less away, from
     -30 (first) to 30; half: both sides in the first five innings; t, d } */
  function scores(lk, t, d) {
    lk = SHAPE[lk] ? lk : "mlb"; var K = SHAPE[lk], n = MAX, H = runs(Math.max(0.4, (t + d) / 2), K.r), A = runs(Math.max(0.4, (t - d) / 2), K.r), h, a, i, home = [], away = [], total = [], margin = [], all = 0;
    for (i = 0; i <= 2 * n; i++) { total[i] = 0; margin[i] = 0; if (i <= n) { home[i] = 0; away[i] = 0; } }
    for (h = 0; h <= n; h++) for (a = 0; a <= n; a++) { if (h === a) continue; var p = H[h] * A[a] * (h - a === 1 ? K.one[1] : a - h === 1 ? K.one[0] : 1); all += p; home[h] += p; away[a] += p; total[h + a] += p; margin[n + h - a] += p; }
    function part(v) { for (var j = 0; j < v.length; j++) v[j] /= all; return v; }
    return { lk: lk, t: t, d: d, home: part(home), away: part(away), total: part(total), margin: part(margin), half: runs(K.half.a + K.half.t * t, K.half.r) };
  }
  /* the list of a market and where its first entry stands. The winner is the margin with the line 0.5: home has to win by more than that */
  function listOf(m, mk) { return mk === "ft" ? [m.total, 0] : mk === "h1" ? [m.half, 0] : mk === "tth" ? [m.home, 0] : mk === "tta" ? [m.away, 0] : [m.margin, -MAX]; }
  /* the chances over and under a line, and exactly on it. The handicap's line is the margin the home side has to beat */
  function chance(m, mk, line) { var l = listOf(m, mk), o = 0, u = 0, e = 0, L = Number(line) - l[1]; for (var k = 0; k < l[0].length; k++) { if (k > L + 1e-9) o += l[0][k]; else if (k < L - 1e-9) u += l[0][k]; else e += l[0][k]; } return { over: o, under: u, push: e }; }
  function expected(m, mk) { var l = listOf(m, mk), s = 0; for (var k = 0; k < l[0].length; k++) s += (k + l[1]) * l[0][k]; return s; }
  /* chance that a side wins when a push gives the money back */
  function over(m, mk, line) { var c = chance(m, mk, line); return c.over / Math.max(1e-9, c.over + c.under); }

  /* our numbers alone: x = { t, d } from the ratings (labelled history prior). Lines and any odds never move them. */
  function honest(lk, x) {
    if (!x || !fin(x.t) || !fin(x.d)) return null;
    var m = scores(lk, x.t, x.d); m.ours = { t: x.t, d: x.d }; return m;
  }
  function honestOver(m, mk, line) { return over(m, mk, line); }
  /* the line that would be an even bet, between two half lines where it has to be */
  function lineAt(m, mk, near) {
    if (mk === "hcp" || mk === "ml") return m.d; var a = Math.max(0.5, Math.round(near) - 0.5), p = honestOver(m, mk, a), b, q, i;
    for (i = 0; i < 2 * MAX; i++) { b = a + (p > 0.5 ? 1 : -1); if (b < 0.5) return a; q = honestOver(m, mk, b); if ((p > 0.5) !== (q > 0.5)) return a + (b - a) * (p - 0.5) / (p - q); a = b; p = q; } return a;
  }

  /* Design (owner, 1 Jan 2027): percentage edge thresholds, adapted to baseball runs. Audit of the old MLB threshold:
     2.5 win-chance points at an even line is about 0.28 runs on a total of 8.5 (3.3% of the line), about 0.21 runs on a
     first-five/team total of 4.5 (4.7% of the line) and about 0.30 runs on the run line (3.4% of the expected-total base,
     since a run line near zero cannot carry a percentage of itself). Edge and need are shown in runs, with the %. */
  var EDGE_PCT = { ft: 3.3, h1: 4.7, tth: 4.7, tta: 4.7, hcp: 3.4 };
  function needRuns(mk, line, base, pct) {
    var p = fin(pct) ? pct : EDGE_PCT[mk]; if (!fin(p)) return NaN;
    var b = mk === "hcp" || mk === "ml" ? (fin(base) && base > 0 ? base : 8.5) : Math.abs(Number(line));
    return p / 100 * b;
  }
  /* All five markets play; the winner never does. No market is stopped by money/price history. */
  var OPEN = { mlb: { ft: 1, h1: 1, tth: 1, tta: 1, hcp: 1 } };
  function opened(O, lk, mk) { return PLAYED.indexOf(mk) >= 0; }
  /* fair: the line that would be an even bet on our numbers; side 1 over/home, -1 under/away;
     p: our chance of that side; edge: fair less line, in runs (below nothing for the other side); push: ends on the line */
  function view(m, mk, line) {
    var o = honestOver(m, mk, line), fair = lineAt(m, mk, line), side = fair >= line ? 1 : -1;
    return { fair: fair, edge: fair - line, side: side, p: side > 0 ? o : 1 - o,
      push: Number.isInteger(Number(line)) ? chance(m, mk, line).push : 0 };
  }

  /* Design: every pick carries the version of the formula that made it: a number, and a code made from the formula's own text, so no change goes unseen */
  function codeId(parts) {
    var s = parts.map(function (f) { return (typeof f === "string" ? f : typeof f === "function" ? String(f) : JSON.stringify(f)).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, ""); }).join("|"), h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(36);
  }
  /* Design: What was left out of that code: every number and function here plays a part too. The last word is the code of their text of today, so nothing that was
     learnt is lost now, and any change of them from now on makes a new version. */
  function plus(id, more, known) { var c = codeId(more); return c === known ? id : id + "." + c; }
  var NO = 2, ID = NO + "." + codeId([SHAPE, EDGE_PCT, runs, scores, listOf, chance, over, honest, honestOver, lineAt, view, needRuns]);
  ID = plus(ID, [MARKETS, PLAYED, MAX, OPEN, opened, expected, fin, mean, sd, hold, lg, sg], "jan1");
  return { NO: NO, ID: ID, MARKETS: MARKETS, PLAYED: PLAYED, MAX: MAX, SHAPE: SHAPE, fin: fin, mean: mean, sd: sd, lg: lg, sg: sg, scores: scores, chance: chance, expected: expected, over: over, honest: honest, honestOver: honestOver, lineAt: lineAt, view: view, EDGE_PCT: EDGE_PCT, needRuns: needRuns, OPEN: OPEN, opened: opened, codeId: codeId };
});
/* === BZ-FORMULA END === */
