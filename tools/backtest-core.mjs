/* Design: The replay. Every past game is worked out again as the app would have done it before it began: with the ratings of that morning, with weights
   learnt from earlier seasons and trust from games that were over, and at the bookmaker's own lines. Two looks at each game: his first line with the line-up that was to be expected,
   and his last line with the real one. Two things are asked: how much of our difference to him is real (the trust), and what the picks would have earned.
   A bet earns at the bookmaker's real price; the price is used here, after the pick is made, and nowhere in making it. */
import { createRequire } from "module"; const require = createRequire(import.meta.url), F = require("../shared/bz-formula.js"); import { walk, fit, rate } from "./ratings-core.mjs";
export const BOOKED = ["ft", "hcp", "ml"], MIN_GAMES = 5, LOOKS = ["first line", "last line"];
const ok = (o) => typeof o === "number" && Math.abs(o) >= 100, chance = (o) => (o > 0 ? 100 / (o + 100) : -o / (100 - o)), price = (o) => (o > 0 ? 1 + o / 100 : 1 - 100 / o), fair = (a, b) => chance(a) / (chance(a) + chance(b)), sane = (a, b) => { const s = chance(a) + chance(b); return s > 1 && s < 1.12; };
/* one bookmaker's row (tools/mlb-games.mjs) -> the lines the formula takes and their prices. Averages of many bookmakers ("consensus") mix run lines of both sides, so only a single
   bookmaker's run line counts */
export function linesOf(c, name) {
  if (!c || !ok(c[0]) || !ok(c[1]) || !sane(c[0], c[1])) return null; const L = { q: { ml: fair(c[0], c[1]) } }, pay = { ml: [price(c[0]), price(c[1])] };
  if (c[2] > 0 && ok(c[3]) && ok(c[4]) && sane(c[3], c[4])) { const q = fair(c[3], c[4]); if (q > 0.35 && q < 0.65) { L.ft = c[2]; L.q.ft = q; pay.ft = [price(c[3]), price(c[4])]; } }
  if (/draftkings|espn bet|fanduel|caesars|bet365/i.test(name) && Math.abs(c[5]) === 1.5 && ok(c[6]) && ok(c[7]) && sane(c[6], c[7])) { L.hcp = -c[5]; L.q.hcp = fair(c[6], c[7]); pay.hcp = [price(c[6]), price(c[7])]; }
  return { L, pay };
}
export function looks(g) { const b = (g.o || []).find((x) => x.o) || (g.o || []).find((x) => x.c && x.c[0] && x.c[2]); return b ? [linesOf(b.o, b.b), linesOf(b.c, b.b)] : [null, null]; }
/* the share of our difference that is real: k in result = his number + k x (ours less his) */
const newSum = () => ({ xy: 0, xx: 0, n: 0, s: 0 }), add = (S, ours, his, end) => { const x = ours - his, y = end - his; S.xy += x * y; S.xx += x * x; S.n++; S.s += x * x * y * y; };
export const HOLD = 300; /* that many games of nothing real stand beside the seen ones */
const share = (S, size) => (S.n ? Math.max(0, Math.min(0.6, S.xy / (S.xx + HOLD * size))) : 0);
export function trustFrom(sums) { return { t: [0, 1].map((i) => Math.round(1000 * share(sums.t[i], 1)) / 1000), d: [0, 1].map((i) => Math.round(1000 * share(sums.d[i], 0.4)) / 1000) }; }
export const newMoney = () => ({ n: 0, won: 0, sum: 0, sq: 0 });
export const pay = (M, net) => { M.n++; if (net > 0) M.won++; M.sum += net; M.sq += net * net; };
export const read = (M) => { const m = M.n ? M.sum / M.n : 0, v = M.n > 1 ? (M.sq - M.n * m * m) / (M.n - 1) : 0; return { n: M.n, won: M.n ? M.won / M.n : 0, back: m, se: M.n ? Math.sqrt(v / M.n) : 0 }; };
/* games: every stored game. Returns the trust of today, the picks' money by market and look, and the last weights */
export function replay(games) {
  const { K, list } = walk(games), years = [...new Set(list.map((r) => r.g.y))].sort(), sums = { t: [newSum(), newSum()], d: [newSum(), newSum()] }, money = {}, miss = {}; let judged = 0;
  for (const mk of BOOKED) { money[mk] = [0, 1].map(() => ({ all: newMoney(), by: {} })); }
  for (const y of years) {
    const W = fit(list.filter((r) => r.g.y < y)), after = []; if (!W) continue; let from = 0;
    const season = list.filter((r) => r.g.y === y && r.n >= MIN_GAMES && !r.g.ns);
    for (const r of season) {
      const L = looks(r.g), D = r.g.hs - r.g.as, all = r.g.hs + r.g.as; if (!L[0] && !L[1]) continue; judged++; while (from < after.length && after[from][4] < r.g.t - 12 * 36e5) { const [S, a, b, c] = after[from++]; add(S, a, b, c); } const T = { mlb: trustFrom(sums), part: 0 };
      for (const i of [0, 1]) {
        if (!L[i]) continue; const x = rate(W, i ? r.late : r.soon), m = F.honest("mlb", x, L[i].L, i ? 0 : 24, T); if (!m) continue; if (!m.book.own.t) after.push([sums.t[i], x.t, m.book.t, all, r.g.t]); if (!m.book.own.d) after.push([sums.d[i], x.d, m.book.d, D, r.g.t]);
        const z = miss[y] || (miss[y] = [0, 1].map(() => [0, 0, 0])); if (!m.book.own.d) { const ll = (p) => -Math.log(D > 0 ? p : 1 - p); z[i][0]++; z[i][1] += ll(F.bookOver(m, "ml", 0.5)); z[i][2] += ll(F.honestOver(m, "ml", 0.5)); }
        for (const mk of BOOKED) {
          const line = mk === "ml" ? 0.5 : L[i].L[mk], pr = L[i].pay[mk]; if (!pr || !F.fin(line)) continue; const V = F.view(m, mk, line, F.PLAY.from); if (V.far > F.PLAY.cap || Math.abs(V.edge) < V.need) continue; const v = mk === "ft" ? all : D, net = v === line ? 0 : (v > line) === V.side > 0 ? pr[V.side > 0 ? 0 : 1] - 1 : -1, M = money[mk][i]; pay(M.all, net); pay(M.by[y] || (M.by[y] = newMoney()), net);
        }
      }
    }
    while (from < after.length) { const [S, a, b, c] = after[from++]; add(S, a, b, c); }
  }
  return { K, list, W: fit(list), trust: trustFrom(sums), raw: { t: sums.t.map(tell), d: sums.d.map(tell) }, money, miss, judged, from: list.length ? list[0].g.t : 0, to: list.length ? list[list.length - 1].g.t : 0 };
}
const tell = (S) => ({ n: S.n, k: S.xx ? S.xy / S.xx : 0, se: S.xx ? Math.sqrt(S.s) / S.xx : 0 });
/* Design: When a market has proved itself: its picks earned money clearly beyond luck, at least 300 of them, and a gain of more than twice
   its own uncertainty. The same bar counts for the replay of past seasons and for the engine's own finished predictions. */
export const BAR = { picks: 300, sure: 2 };
export const passes = (r) => r.n >= BAR.picks && r.back > BAR.sure * r.se && r.back > 0;
/* and when it has clearly lost: the same bar, the other way round */
export const loses = (r) => r.n >= BAR.picks && r.back < -BAR.sure * r.se && r.back < 0;
