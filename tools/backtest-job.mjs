/* Design (owner, 1 Jan 2027): the daily replay judges percentage-edge picks by win/loss only; no price, trust-of-bookmaker or money. */
import { fileURLToPath } from "url"; import path from "path"; import { createRequire } from "module"; const require = createRequire(import.meta.url), F = require("../shared/bz-formula.js");
import { openStore } from "./r2-store.mjs"; import { SEASONS, allGames } from "./season-store.mjs"; import { RATING_ID } from "./ratings-core.mjs"; import { replay, read, passes, BOOKED, LOOKS } from "./backtest-core.mjs";
const day = (t) => new Date(t).toISOString().slice(0, 10), pc = (x) => (100 * x).toFixed(1) + "%", r4 = (x) => Math.round(x * 1e4) / 1e4;
export const tidy = (M) => { const a = read(M.all); return { n: a.n, won: r4(a.won), back: r4(a.back), se: r4(a.se), by: Object.fromEntries(Object.entries(M.by).map(([y, m]) => { const b = read(m); return [y, [b.n, r4(b.back)]]; })) }; };
export async function runBacktest(store = openStore(), now = Date.now(), write = process.argv.includes("--write")) {
  const { games, miss } = await allGames(store, now); if (games.length < 4000) throw new Error("only " + games.length + " past games are stored; seasons missing: " + (miss.join(", ") || "none")); const R = replay(games); if (!R.W) throw new Error("the weights could not be found");
  const res = { v: 2, at: now, formula: F.ID, ratings: RATING_ID, games: R.list.length, judged: R.judged, from: R.from, to: R.to, scores: {}, W: R.W };
  for (const mk of BOOKED) { res.scores[mk] = R.scores[mk].map(tidy); res.scores[mk].forEach((a, i) => console.log("  " + mk + ", " + LOOKS[i] + ": " + (a.n ? a.n + " picks, won " + pc(a.won) + ", score per pick " + pc(a.back) + (passes(a) ? " PASSES" : "") : "no picks"))); }
  if (write) await store.save(SEASONS + "backtest.json.gz", res); console.log(write ? "The result is stored." : "Nothing was stored."); return res;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) runBacktest().catch((e) => { console.log("::error::Backtest: " + ((e && e.stack) || e)); process.exit(1); });
