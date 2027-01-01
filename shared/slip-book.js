/* === SLIP-BOOK BEGIN === */
/* Design (owner, 1 Jan 2027, baseball): booking is a Bangbet code only (slip-bangbet.js), at most 50 legs.
   No odds/price decides anything: what remains is reading Bangbet's lines of now and whether a pick whose
   line has moved still holds by our own number, form and meetings reach. Odds are read transiently only to
   identify the main line (closest to even) and go no further. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(); else root.SlipBook = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var LIMIT = 50;
  /* === the line has moved === */
  var LINE = /((?:^|[|&;,\s])(?:total|hcp|handicap)\s*=\s*)([+-]?\d+(?:\.\d+)?)/i;
  function lineIn(spec) { var m = LINE.exec(String(spec || "")); return m ? Number(m[2]) : NaN; }
  function bare(spec) { return String(spec || "").replace(/&/g, "|").replace(/\s+/g, "").replace(LINE, "$1#").toLowerCase().split("|").map(function (x) { return x.replace(/=0+(?=\d)/, "="); }).filter(Boolean).sort().join("|"); /* other order, blanks or a leading 0: the same market */ }
  function on(o) { var shut = function (v) { return v === false || String(v) === "0" || String(v).toLowerCase() === "false"; }; return !!o && (!("odds" in o) /* the server of that engine looks at the price itself and sends none */ || Number(o.odds) > 1) && !shut(o.isActive) && !shut(o.active) && !shut(o.open) && (o.status == null || Number(o.status) === 0); }
  /* the other lines the bookmaker offers now for the same market and side: x = { book, markets: [{ id, specifier, status, suspended, favourite, cbMain, outcomes: [{ id, odds, … }] }],
     want: the line of the pick when the saved selection stands on an older one }. Main line only: the line of the pick first, then the main line of now, and no alternate line. Never a line that is closed or that
     belongs to another market, and a whole number for a pick on a .5 line only when no .5 line is offered. Returns [{ book, line, from }] */
  function lines(x) {
    var k = x && x.book || {}, from = lineIn(k.specifier), base = bare(k.specifier), want = x && x.want == null ? NaN : Number(x.want), half = !(Math.abs(from - Math.round(from)) < 1e-9), rows = [];
    if (!k.marketId || !k.outcomeId || !isFinite(from)) return [];
    (x.markets || []).forEach(function (m) {
      if (!m || String(m.id) !== String(k.marketId) || m.suspended === true || m.derived === true || m.status != null && Number(m.status) !== 0 || bare(m.specifier) !== base) return;
      var line = lineIn(m.specifier), outs = m.outcomes || m.outcomeList || m.selections || [], me = outs.filter(function (o) { return o && String(o.id) === String(k.outcomeId); })[0], live = outs.filter(on), q = live.map(function (o) { return Number(o.odds) > 1 ? 1 / o.odds : NaN; });
      if (!isFinite(line) || !on(me) || live.length < 2) return;
      rows.push({ line: line, m: m, own: Number(m.favourite) === 1, cb: m.cbMain === true || m.main === true, gap: q.length === 2 && isFinite(q[0]) && isFinite(q[1]) ? Math.abs(q[0] - q[1]) : Infinity });
    });
    if (half && rows.some(function (r) { return r.line % 1 !== 0; })) rows = rows.filter(function (r) { return r.line % 1 !== 0; });
    rows = rows.filter(function (r, i) { return rows.findIndex(function (q) { return q.line === r.line; }) === i; });
    var best = function (a) { return a.slice().sort(function (p, q) { return p.gap === q.gap ? p.line - q.line : p.gap - q.gap; })[0]; }, sorted = rows.slice().sort(function (p, q) { return p.line - q.line; });
    var main = best(rows.filter(function (r) { return r.own; })) || best(rows.filter(function (r) { return r.gap < Infinity; })) || best(rows.filter(function (r) { return r.cb; })) || sorted[Math.floor((sorted.length - 1) / 2)];
    /* main line only (owner, 1 Jan 2027): exact pick line or main line of now */
    return rows.filter(function (r) { return Math.abs(r.line - from) > 1e-9 && (Math.abs(r.line - main.line) < 1e-9 || Math.abs(r.line - want) < 1e-9); }).sort(function (p, q) {
      return (Math.abs(q.line - want) < 1e-9) - (Math.abs(p.line - want) < 1e-9) || Math.abs(p.line - main.line) - Math.abs(q.line - main.line) || Math.abs(p.line - from) - Math.abs(q.line - from);
    }).map(function (r) { return { line: r.line, from: from, book: { eventId: k.eventId, marketId: k.marketId, specifier: String(r.m.specifier).replace(/&/g, "|"), outcomeId: k.outcomeId } }; });
  }
  function keyOf(v) { var k = v && v.book || {}; return [String(k.eventId == null ? "" : k.eventId).replace(/^sr:match:/i, ""), k.marketId, bare(k.specifier).replace("#", String(lineIn(k.specifier))), k.outcomeId].join("|"); }
  function turnedOf(b, from) { var was = Number(b.line), p = b.providerLine; return p != null && p !== "" ? Math.abs(Number(p) - was) > 1e-9 : Math.abs(from + was) < Math.abs(from - was); }
  /* the win chance of a pick on another line, out of the engine's own number and the chance it had: the farther the number stands from the line, the surer it is. On an easier line the old chance is the least it is worth;
     on a harder one, without a number of our own, nobody knows it (NaN), and a pick without a chance is no pick */
  function normal(z) { var t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989422804 * Math.exp(-z * z / 2), p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - p : p; }
  function chanceOn(p, before, after) {
    if (!(p > 0 && p < 1)) return NaN; if (Math.abs(after - before) < 1e-9 || after > before) return p; if (!(before > 0 && after > 0 && p > 0.5)) return NaN;
    var lo = 0, hi = 8; for (var i = 0; i < 60; i++) { var m = (lo + hi) / 2; if (normal(m) < p) lo = m; else hi = m; } return normal(lo * after / before);
  }
  /* the game with its pick on that line; null when the engine's own number stands on the other side of it, or when the
     meetings or the last five games do not back it with 60% on that line, because then it is no pick any more. A handicap may be written from the other
     team's side (providerLine): the pick's line then moves the other way. */
  function shift(g, r) {
    var b = g.best, was = b.line == null || b.line === "" ? NaN : Number(b.line), hcp = /handicap|hcp/i.test(String(b.marketKey || "")), turned = hcp && turnedOf(b, r.from);
    var now = hcp && turned ? -r.line : r.line, side = /\bOVER\b/i.test(String(b.pick)) ? 1 : /\bUNDER\b/i.test(String(b.pick)) ? -1 : 0, own = b.projection == null || b.projection === "" ? NaN : Number(b.projection);
    if (!hcp && side && isFinite(own) && side * (own - now) <= 0) return null;
    /* the 60% must hold on that line too: reach = [up, down] of shared/one-rule.js, in the lines of this pick; left out in Normal, null when nobody has counted it (then no harder line is taken) */
    var who = String(b.side || "").toLowerCase(), h = side || (/^(over|b|away|team_b|team b)$/.test(who) ? 1 : /^(under|a|home|team_a|team a)$/.test(who) ? -1 : 0), cap = h && b.reach ? Number(b.reach[h > 0 ? 0 : 1]) : NaN;
    if (hcp && h && isFinite(own) && h * (/^(over|under)$/.test(who) ? now - own : own + now) >= 0) return null; /* own is the home margin. With HOME or AWAY, now is the home line: together they are the edge of the home team; with OVER or UNDER it is the margin that must be beaten */
    if (h && b.reach !== undefined && (isFinite(cap) ? h * (now - cap) > 1e-9 : h * (now - was) > 1e-9)) return null;
    var text = String(b.pick || ""), at = /[+-]?\d+(?:\.\d+)?(?!.*\d)/.exec(text), said = at ? Number(at[0]) : NaN, tell = hcp ? (Math.abs(said - was) < 1e-9 ? now : -now) : now;
    var best = Object.assign({}, b, { line: now, pick: at ? text.slice(0, at.index) + (hcp && tell > 0 ? "+" : "") + tell + text.slice(at.index + at[0].length) : text, push: now % 1 ? 0 : was % 1 ? null : b.push, pushProbability: now % 1 ? 0 : was % 1 ? null : b.pushProbability, pPush: now % 1 ? 0 : was % 1 ? null : b.pPush, back: !(now % 1), book: r.book, movedFrom: b.movedFrom || text });
    if (b.evp !== undefined) { var far = function (l) { return hcp && !/^(over|under)$/.test(who) ? -h * (own + l) : h * (own - l); }; best.evp = h && isFinite(own) ? chanceOn(b.evp, far(was), far(now)) : h * (was - now) >= 0 && h ? chanceOn(b.evp, 0, 0) : NaN; } /* without our own number only an easier line keeps its chance */
    if (b.providerLine != null && b.providerLine !== "") best.providerLine = r.line;
    return Object.assign({}, g, { best: best });
  }
  /* the legs of a game on its other lines, the best one first. leg(game, row) makes the engine's own leg */
  function others(g, markets, leg) {
    var b = g.best, want = b.line == null || b.line === "" ? null : Number(b.line);
    if (want !== null && /handicap|hcp/i.test(String(b.marketKey || ""))) want = b.providerLine != null && b.providerLine !== "" ? Number(b.providerLine) : turnedOf(b, lineIn(b.book && b.book.specifier)) ? -want : want;
    return lines({ book: b.book, markets: markets, want: want }).map(function (r) { var n = shift(g, r); return n && leg(n, r); }).filter(Boolean);
  }
  /* what was changed, for the text under the code */
  function moved(legs, name) { return (legs || []).filter(function (v) { return v && v.game && v.game.best && v.game.best.movedFrom; }).map(function (v) { return name(v) + ": " + v.game.best.movedFrom + " → " + v.game.best.pick + (v.game.best.back ? " (money back when it lands exactly on it)" : ""); }); }
  return { keyOf: keyOf, chanceOn: chanceOn, lines: lines, shift: shift, others: others, moved: moved, LIMIT: LIMIT };
});
/* === SLIP-BOOK END === */
