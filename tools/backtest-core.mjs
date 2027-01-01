/* Design (owner, 1 Jan 2027): the replay judges percentage-edge picks by win/loss only.
   Historical lines are used as lines alone; historical odds/prices are never read into a
   decision, a score or a report. The winner market is never replayed as a pick. */
import { createRequire } from "module"; const require = createRequire(import.meta.url), F = require("../shared/bz-formula.js"); import { walk, fit, rate } from "./ratings-core.mjs";
export const BOOKED = ["ft", "hcp"], MIN_GAMES = 5, LOOKS = ["first line", "last line"];
const saneLine = (v) => typeof v === "number" && Number.isFinite(v) && v > 0 && v < 30;
/* one historical bookmaker row (tools/mlb-games.mjs) -> its total and run lines only.
   Averages of many bookmakers mix run lines of both sides, so only a single bookmaker's run line counts. */
export function linesOf(c, name) {
  if (!c) return null; const L = {};
  if (saneLine(c[2])) L.ft = c[2];
  if (/draftkings|espn bet|fanduel|caesars|bet365/i.test(name || "") && Math.abs(c[5]) === 1.5) L.hcp = -c[5];
  return Object.keys(L).length ? { L } : null;
}
export function looks(g) { const b = (g.o || []).find((x) => x.o) || (g.o || []).find((x) => x.c && x.c[2]); return b ? [linesOf(b.o, b.b), linesOf(b.c, b.b)] : [null, null]; }
export const newScore = () => ({ n: 0, won: 0, sum: 0, sq: 0 });
/* a pick is scored +1 won / -1 lost / 0 push; no price ever enters */
export const scorePick = (M, net) => { M.n++; if (net > 0) M.won++; M.sum += net; M.sq += net * net; };
export const read = (M) => { const m = M.n ? M.sum / M.n : 0, v = M.n > 1 ? (M.sq - M.n * m * m) / (M.n - 1) : 0;
  return { n: M.n, won: M.n ? M.won / M.n : 0, back: m, se: M.n ? Math.sqrt(v / M.n) : 0 }; };
/* games: every stored game. Returns win/loss scores by market and look, and the last weights */
export function replay(games) {
  const { K, list } = walk(games), years = [...new Set(list.map((r) => r.g.y))].sort(), scores = {}; let judged = 0;
  for (const mk of BOOKED) scores[mk] = [0, 1].map(() => ({ all: newScore(), by: {} }));
  for (const y of years) {
    const W = fit(list.filter((r) => r.g.y < y)); if (!W) continue;
    const season = list.filter((r) => r.g.y === y && r.n >= MIN_GAMES && !r.g.ns);
    for (const r of season) {
      const L = looks(r.g), D = r.g.hs - r.g.as, all = r.g.hs + r.g.as; if (!L[0] && !L[1]) continue; judged++;
      for (const i of [0, 1]) {
        if (!L[i]) continue; const x = rate(W, i ? r.late : r.soon), m = F.honest("mlb", x); if (!m) continue;
        for (const mk of BOOKED) {
          const line = L[i].L[mk]; if (!F.fin(line)) continue;
          const V = F.view(m, mk, line), need = F.needRuns(mk, line, m.t);
          if (!V || Math.abs(V.edge) > 3 || Math.abs(V.edge) < need) continue;
          const actual = mk === "ft" ? all : D, net = actual === line ? 0 : (actual > line) === (V.side > 0) ? 1 : -1;
          const cell = scores[mk][i]; scorePick(cell.all, net); scorePick(cell.by[y] = cell.by[y] || newScore(), net);
        }
      }
    }
  }
  return { K, list, W: fit(list), scores, judged, from: list.length ? list[0].g.t : 0, to: list.length ? list[list.length - 1].g.t : 0 };
}
export const BAR = { picks: 300, sure: 2 };
export const passes = (r) => r.n >= BAR.picks && r.back > BAR.sure * r.se && r.back > 0;
export const loses = (r) => r.n >= BAR.picks && r.back < -BAR.sure * r.se && r.back < 0;
