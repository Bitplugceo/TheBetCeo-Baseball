/* === BZ-FORMULA BEGIN === */
/* Design: The one formula of the Baseball engine. The app, its learner and the backtest on past seasons all work with this file, so a setting that
   was proven is the setting that plays. The app carries a copy in index.html (node tools/sync-formula.mjs). Runs count with extra innings, as the
   bookmaker's markets do. A game is two numbers: the runs of both teams together (t) and the home side less the away side (d). They start from the
   bookmaker's own lines and chances, and our number moves them only as far as past games have shown that our difference to him is real. From the two
   numbers come the chances of every score, and from those the chance of every line of every market.
   Baseball lines are not even bets: a run line of -1.5 or a winner may stand at 35% or 65%. So everything is measured against the bookmaker's own fair
   chance (his two prices with his margin taken out, worked out by the server; no price reaches this file), and never against one half. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api; else root.BZFormula = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  /* the winner ("ml") is only read: the bookmaker's expected margin comes from it. PLAYED: what is predicted (the owner's order of 25 December 2026: no winner market) */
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

  /* the bookmaker's own numbers: the total and margin at which the scores give his fair chances. lines: his main lines by market, lines.q: his fair chance
     of Over (home) on each. A total without a chance is an even bet; the margin is read from the winner, else from the run line, and only where he says
     how likely it is. What is missing leaves our number in its place */
  function bookNumbers(lk, lines, x) {
    var q = lines.q || {}, by = fin(q.ml) ? "ml" : fin(q.hcp) && fin(lines.hcp) ? "hcp" : null, hasT = fin(lines.ft), t = hasT ? lines.ft : x ? x.t : NaN, d = by ? 0 : x ? x.d : NaN; if (!fin(t) || !fin(d)) return null;
    var at = by === "ml" ? 0.5 : lines.hcp, qt = fin(q.ft) ? hold(q.ft) : 0.5;
    for (var round = 0; round < 8; round++) {
      var t0 = t, d0 = d;
      if (hasT) t = level(function (v) { return over(scores(lk, v, d), "ft", lines.ft) - qt; }, t);
      if (by) d = level(function (v) { return over(scores(lk, t, v), by, at) - hold(q[by]); }, d);
      if (round && Math.abs(t - t0) + Math.abs(d - d0) < 1e-3) break;
    }
    return { t: t, d: d, own: { t: !hasT, d: !by } };
  }
  /* the value at which f is nothing; f grows by about 0.09 for every run. Each step goes where the last two point to */
  function level(f, at) {
    var a = at, fa = f(a), b = a - 10 * fa, i; if (Math.abs(fa) < 1e-7) return a;
    for (i = 0; i < 7; i++) { var fb = f(b), c = b - fb * (b - a) / (fb - fa); if (Math.abs(fb) < 1e-7 || !fin(c)) break; a = b; fa = fb; b = c; } return b;
  }

  /* Design: How much of our difference to the bookmaker is real. Measured on past games beside his first line (the day before) and his last one (at the
     start), and measured again every day by tools/ratings-job.mjs, whose newest numbers go before these. t: total, d: margin, each [first line, last line];
     part: how much of the gap between a line of its own (one side, first five innings, run line) and what the game's total and winner say about it is
     real. That share starts at nothing until recorded lines have shown one */
  var TRUST = { mlb: { t: [0, 0], d: [0.2, 0.1] }, part: 0 };
  function trustOf(T, lk, what, hours) { var k = ((T && T[lk]) || TRUST[lk] || TRUST.mlb)[what], early = Math.max(0, Math.min(1, (fin(hours) ? hours : 0) / 24)); return k[1] + (k[0] - k[1]) * early; }
  /* a game: x: our numbers { t, d } or null; lines: the bookmaker's main lines by market with his chances in q; hours: until the start; T: the newest trust */
  function honest(lk, x, lines, hours, T) {
    var b = bookNumbers(lk, lines, x); if (!b) return null; var kt = x && !b.own.t ? trustOf(T, lk, "t", hours) : 0, kd = x && !b.own.d ? trustOf(T, lk, "d", hours) : 0, book = scores(lk, b.t, b.d), q = lines.q || {};
    var m = scores(lk, b.t + (x ? kt * (x.t - b.t) : 0), b.d + (x ? kd * (x.d - b.d) : 0)), part = T && fin(T.part) ? T.part : TRUST.part; m.book = b; m.of = book; m.ours = x || null; m.trust = { t: kt, d: kd, part: part }; m.move = {}; m.say = {};
    MARKETS.forEach(function (mk) { var line = mk === "ml" ? 0.5 : lines[mk]; if (!fin(line)) return; var known = fin(q[mk]), even = !known && mk !== "hcp" && mk !== "ml", by = known || even ? lg(known ? q[mk] : 0.5) - lg(over(book, mk, line)) : 0; m.say[mk] = by; m.move[mk] = (1 - part) * by; }); return m;
  }
  /* our honest chance over a line, and the bookmaker's own fair chance over it: what the scores say, moved to what he says on the market's own line */
  function honestOver(m, mk, line) { return sg(lg(over(m, mk, line)) + (m.move && m.move[mk] || 0)); }
  function bookOver(m, mk, line) { return m.of ? sg(lg(over(m.of, mk, line)) + (m.say && m.say[mk] || 0)) : 0.5; }
  /* the line that would be an even bet, between two half lines where it has to be */
  function lineAt(m, mk, near) {
    if (mk === "hcp" || mk === "ml") return m.d; var a = Math.max(0.5, Math.round(near) - 0.5), p = honestOver(m, mk, a), b, q, i;
    for (i = 0; i < 2 * MAX; i++) { b = a + (p > 0.5 ? 1 : -1); if (b < 0.5) return a; q = honestOver(m, mk, b); if ((p > 0.5) !== (q > 0.5)) return a + (b - a) * (p - 0.5) / (p - q); a = b; p = q; } return a;
  }

  /* Design: What plays. A pick needs a chance that is better than the bookmaker's fair one by more than his margin: one twentieth more of it (52.5% where
     he says 50%, 42% where he says 40%). No price is asked for anywhere. Where our number stands more than `cap` runs from the
     bookmaker's, he knows something that we do not (a changed pitcher, another game), and nothing plays. */
  var PLAY = { from: 0.525, cap: 3 };
  /* Design: All five markets play (the owner's orders of 24 and 25 December 2026), although no market had proved a profit on past games by then. The past seasons and the engine's own
     finished predictions are gone through again every day (tools/ratings-job.mjs), and a market whose picks have clearly lost money stops by itself. */
  var OPEN = { mlb: { ft: 1, h1: 1, tth: 1, tta: 1, hcp: 1 } };
  function opened(O, lk, mk) { var x = ((O && O[lk]) || OPEN[lk] || {})[mk]; return (x && x.length ? x[0] : x) === 1; }
  /* a line of a market as the app shows it: fair: the line that would be an even bet; side: 1 over or home, -1 under or away: the one we find likelier than
     the bookmaker does; p: our chance of that side, q: his; edge: over (home) our chance less his in hundredths, so it is below nothing for the other side;
     need: the edge that is asked for; push: that the money comes back; far: how far our own number stands from his, in runs */
  function view(m, mk, line, from) {
    var o = honestOver(m, mk, line), b = bookOver(m, mk, line), side = o >= b ? 1 : -1, q = side > 0 ? b : 1 - b, x = m.ours, k = m.book, t = x && k ? Math.abs(x.t - k.t) : 0, d = x && k ? Math.abs(x.d - k.d) : 0;
    return { fair: lineAt(m, mk, line), edge: 100 * (o - b), side: side, p: side > 0 ? o : 1 - o, q: q, push: Number.isInteger(Number(line)) ? chance(m, mk, line).push : 0, need: 100 * q * (2 * from - 1), far: mk === "ft" || mk === "h1" ? t : mk === "hcp" || mk === "ml" ? d : Math.max(t, d) };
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
  var NO = 1, ID = NO + "." + codeId([SHAPE, PLAY, runs, scores, listOf, chance, over, bookNumbers, level, trustOf, honest, honestOver, bookOver, lineAt, view]);
  /* LOCKED NOTE #273: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  ID = plus(ID, [MARKETS, PLAYED, MAX, TRUST, OPEN, opened, expected, fin, mean, sd, hold, lg, sg], "1gdrlbu");
  return { NO: NO, ID: ID, MARKETS: MARKETS, PLAYED: PLAYED, MAX: MAX, SHAPE: SHAPE, TRUST: TRUST, fin: fin, mean: mean, sd: sd, lg: lg, sg: sg, scores: scores, chance: chance, expected: expected, over: over, bookNumbers: bookNumbers, honest: honest, honestOver: honestOver, bookOver: bookOver, trustOf: trustOf, lineAt: lineAt, view: view, PLAY: PLAY, OPEN: OPEN, opened: opened, codeId: codeId };
});
/* === BZ-FORMULA END === */
