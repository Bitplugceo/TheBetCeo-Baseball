/* Design (owner, 1 Jan 2027): the engine's own baseball predictions at SportyBet catalogue main lines, played or not, judged by win/loss only. Odds display only, no EV, money or shadow price. bz/v1/seasons/own.json.gz: the table of the Learning page.   CF_TOKEN=... R2_BUCKET=... node tools/own-job.mjs [--write] */
import { fileURLToPath } from "url"; import path from "path"; import { createRequire } from "module"; const require = createRequire(import.meta.url), F = require("../shared/bz-formula.js");
import { openStore } from "./r2-store.mjs"; import { SEASONS } from "./season-store.mjs"; import { table, score } from "./honest-core.mjs";
export const LEARN = "bz/v1/learn/", OWN_KEY = SEASONS + "own.json.gz", LG = { mlb: "MLB" };
export function betsOf(rows) {
  const out = []; for (const r of rows) {
    /* a whole-number line is graded at the half point the pick gets: a chance at that half line fits as it is; one at the whole number leaves the returned stake out on both sides */
    const f = r.fin, side = r.side === "UNDER" ? -1 : 1, whole = Number.isInteger(Number(r.line)), atHalf = !!f && whole && Math.abs(Number(f.line) - (Number(r.line) - side * 0.5)) < 1e-6, same = !!f && !(Math.abs(Number(f.line) - Number(r.line)) > 1e-6);
    const end = whole && !atHalf && r.actual !== null && r.actual !== undefined && Number(r.actual) === Number(r.line) ? null : r.status === "win" ? 1 : r.status === "loss" ? 0 : null, own = f && f.p > 0 && f.p < 1 && (!f.side || f.side === r.side) && (same || atHalf) ? f.p / (1 - (Number(f.push) || 0)) : null; if (!(Number(r.at) <= Number(r.t))) continue;
    /* an old record without a chance still says which side it took */
    const p = own !== null && own < 1 ? own : 0.501; out.push({ g: String(r.id), k: r.mk, lg: LG[r.lk] || r.lk, t: Number(r.t), at: Number(r.at) - 1, p: side > 0 ? p : 1 - p, won: end === null ? null : side > 0 ? end : 1 - end, push: end === null && r.actual !== null && r.actual !== undefined && Number(r.actual) === Number(r.line), play: r.play === true, c: own, good: Number.isFinite(Number(r.need)) && Number(r.need) > 0 && Math.abs(Number(r.edge)) >= Number(r.need), old: own, side, line: r.mk === "ml" ? 0 : (r.mk === "hcp" ? -1 : 1) * (atHalf ? Number(f.line) : Number(r.line)), v: (/^bz-(\d+\.[a-z0-9]+(?:\.[a-z0-9]+)?)/.exec(r.mv || "") || [])[1] || "before versions" }); }
  return out;
}
export async function run(store = openStore(), WRITE = process.argv.includes("--write"), now = Date.now()) {
  const keys = (await store.list(LEARN)).filter((k) => /\d{4}-\d\d-\d\d\.json$/.test(k)).sort(), rows = []; for (let i = 0; i < keys.length; i += 8) for (const f of await Promise.all(keys.slice(i, i + 8).map((k) => store.json(k)))) rows.push(...Object.values((f && f.rows) || {}));
  const bets = betsOf(rows), done = bets.filter((b) => b.won !== null), wait = rows.filter((r) => r.status === "pending" && Number(r.t) < now - 864e5).length, T = table(bets),
    S = score(done.filter((b) => b.old > 0 && b.v === F.ID).map((b) => ({ b, h: b.p }))), out = ["Saved predictions: " + new Set(bets.map((b) => b.g)).size + " games in " + keys.length + " days; finished " + T.games + ", older than a day without a result: " + wait + " predictions.", ...T.out,
    S.n ? "The formula of today: called " + (100 * S.called).toFixed(1) + "%, won " + (100 * S.won).toFixed(1) + "% of " + S.n + " (" + S.games + " games), error score " + S.score + " (a coin toss: 0.25)." : "The formula of today has no finished game yet."];
  out.forEach((x) => console.log(x)); if (WRITE) await store.save(OWN_KEY, { v: 2, at: now, formula: F.ID, games: T.games, play: T.play, all: T.all, now: S.n ? S : null, text: out }); console.log(WRITE ? "Stored for the app." : "Nothing was stored."); return { bets, T, S };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run().catch((e) => { console.log("::error::Own games: " + ((e && e.stack) || e)); process.exit(1); });
