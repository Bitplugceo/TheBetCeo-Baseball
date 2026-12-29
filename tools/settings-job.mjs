/* Design: The backtest of every setting for baseball (tools/settings-core.mjs, tools/settings-run.mjs): brings in the stored past seasons, the numbers that play in the app (its ratings, with the
   weights of the seasons before and the line-up that was to be expected), and the bookmakers' first and last totals. The app has no formula from the last ten games, so that row says the same
   as the app; the run line is no line for the margin (always one and a half, with uneven prices), so the margin is judged without one. It only reads; the log shows totals.
     CF_TOKEN=... CF_ACC=... R2_BUCKET=... node tools/settings-job.mjs */
import fs from "fs"; import { fileURLToPath } from "url"; import { createRequire } from "module"; import { allGames } from "./season-store.mjs"; import { walk, fit, rate, OVER } from "./ratings-core.mjs"; import { looks, MIN_GAMES } from "./backtest-core.mjs"; import { thread, main, isMainThread, workerData } from "./settings-run.mjs";
const F = createRequire(import.meta.url)("../shared/bz-formula.js"), pair = (h, a) => [h + a, h - a], five = (l) => (Array.isArray(l) && l.length >= 5 && l.slice(0, 5).every(Number.isFinite) ? l.slice(0, 5).reduce((s, x) => s + x, 0) : NaN), H = F.SHAPE.mlb.half; export const PARTS = ["full game", "first 5 innings"];
/* LOCKED NOTE #247: fixed for good, do not review or change. See LOCKED-NOTES.md. */
export function bring(all) {
  const { list } = walk(all), W = {}, games = list.map((r) => {
    /* the weights of a season come from the seasons before it, as in the replay */
    const g = r.g, w = g.y in W ? W[g.y] : (W[g.y] = fit(list.filter((x) => x.g.y < g.y))), x = w && !g.ns && r.n >= MIN_GAMES ? rate(w, r.soon) : null, now = x ? [[x.t, x.d], [H.a + H.t * x.t, NaN]] : null, T = looks(g).map((l) => (l && l.L.ft > 0 ? l.L.ft : null));
    return { t: g.t / 1000, known: (g.t + OVER) / 1000, a: g.h, b: g.a, neutral: !!g.ns, skip: false, y: [pair(g.hs, g.as), pair(five(g.ih), five(g.ia))], now, rate: now, old: null, line: T[0] === null && T[1] === null ? null : { t: T, d: [null, null] } };
  });
  return { key: "mlb", name: "MLB", games: games.filter((g) => Number.isFinite(g.y[1][0])) };
}
const load = async (store) => { const { games } = await allGames(store, Date.now()); return games.length ? bring(games) : null; };
const plan = async () => ({ list: ["mlb"], parts: PARTS, valid: Date.UTC(2024, 0, 1) / 1000, later: Date.UTC(2025, 0, 1) / 1000, groups: {}, scale: 0.2, detail: [] });
if (!isMainThread && workerData && workerData.settings) await thread(load); else /* LOCKED NOTE #1173: fixed for good, do not review or change. See LOCKED-NOTES.md. */
if (isMainThread && process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main(fileURLToPath(import.meta.url), plan).catch((e) => { console.log("::error::Settings: " + ((e && e.stack) || e)); process.exit(1); });
