/* Design: The numbers of the coming baseball games, made anew every hour of the season: all past games are followed in order of time (tools/ratings-core.mjs), then the coming ones
   get their expected runs from both starting pitchers, the relief, the line-ups and the ground. A game whose starting pitcher is not named yet gets no numbers: he
   counts more than anybody else. It asks ESPN and the storage directly and uses none of the Worker's daily requests.
     bz/v1/seasons/next.json.gz    { v, id, at, trust, open, numbers, names: { team: name }, games: [[game, start (s), home, away, league, total, margin, 1 neutral, earlier games of the team that has
                                   fewer, home's last ten games, away's, last meetings, [home's starter, away's], 1 real line-ups]], wait: [games without a named starter], own }
                                   a last game: [game, start (s), opponent, 1 home + 2 neutral ground, for, against, first five innings for, against]
                                   a meeting: [game, start (s), runs of the coming game's home side, of its away side, first five innings home, away]
     bz/v1/seasons/rated.json.gz   { v, id, at, games: { "<game>": [total, margin, null, earlier games, league] } }: as they stood last before the start
     open: { mlb: { ft: [1 or 0, picks on past games, earned by each, its uncertainty, the engine's own finished picks, earned by each, its uncertainty] } }
   CF_TOKEN=... R2_BUCKET=... node tools/ratings-job.mjs [--write] */
import { fileURLToPath } from "url"; import path from "path"; import { createRequire } from "module"; const require = createRequire(import.meta.url), F = require("../shared/bz-formula.js");
import { openStore } from "./r2-store.mjs"; import { SEASONS, allGames } from "./season-store.mjs"; import { leagueNumbers, h1Of, H2H_MAX, H2H_SEASONS } from "../worker/espn.js"; import { follow, rate, real, OVER, RATING_ID } from "./ratings-core.mjs"; import { passes, loses, MIN_GAMES } from "./backtest-core.mjs"; import { ask } from "./mlb-games.mjs";
/* what only stands beside the ratings (tables, the honest chance) never holds them back: when it can not be read it is left out and told */
/* LOCKED NOTE #587: fixed for good, do not review or change. See LOCKED-NOTES.md. */
const beside = async (what, get) => { try { return await get(); } catch (e) { console.log("::warning::" + what + " could not be read and is left out: " + String((e && e.message) || e).slice(0, 160)); return null; } };
export const ID = F.ID + "/" + RATING_ID, DAY = 864e5, AHEAD = 10; const day = (ms) => new Date(ms).toISOString().slice(0, 10), r2 = (x) => Math.round(x * 100) / 100, r4 = (x) => Math.round(x * 1e4) / 1e4;
/* Design: Every market plays (the owner's order of 24 December 2026). One whose picks have clearly lost money (300 of them, a loss of more than twice its uncertainty) stops by
   itself, in the replay of the past seasons at the bookmaker's real prices or in the engine's own finished predictions, and comes back when that is no longer so. */
export function openOf(past, own) {
  const out = {}; for (const mk of F.PLAYED) { const looks = (past && past.money && past.money[mk]) || [], a = looks.find(loses) || looks.find(passes) || looks.slice().sort((x, y) => y.n - x.n)[0] || { n: 0, back: 0, se: 0 }, o = (own && own.markets && own.markets[mk]) || { n: 0, back: 0, se: 0 }; out[mk] = [loses(a) || loses(o) ? 0 : 1, a.n, r4(a.back), r4(a.se), o.n, r4(o.back), r4(o.se)]; }
  return out;
}
const five = (g) => h1Of({ q: g.ia.map((x, i) => [g.ih[i] == null && i === g.ia.length - 1 && i >= 4 ? 0 : g.ih[i], x]), hb: g.ih.filter((x) => x != null).length }) || [null, null];
export function lastGames(games, before) {
  const of = new Map(), put = (k, x) => { if (!of.has(k)) of.set(k, []); of.get(k).push(x); }, pair = (a, b) => [String(a), String(b)].sort().join("/");
  for (const g of games) { if (g.t + OVER > before) break; const f = five(g), s = Math.round(g.t / 1000), id = Number(g.id), ns = g.ns ? 2 : 0; put(g.h, [id, s, Number(g.a), 1 + ns, g.hs, g.as, f[0], f[1]]); put(g.a, [id, s, Number(g.h), ns, g.as, g.hs, f[1], f[0]]); put(pair(g.h, g.a), [g.h, [id, s, g.hs, g.as, f[0], f[1]], [id, s, g.as, g.hs, f[1], f[0]]]); }
  return { last: (t) => (of.get(String(t)) || []).slice(-10).reverse(), met: (h, a) => (of.get(pair(h, a)) || []).filter((x) => x[1][1] * 1000 > before - H2H_SEASONS * 365 * DAY).slice(-H2H_MAX).reverse().map((x) => (x[0] === String(h) ? x[1] : x[2])) };
}
export const numbersOf = (games, now) => leagueNumbers(games.filter((g) => g.t > now - 365 * DAY && g.ia.every((x) => x != null)).map((g) => ({ id: g.id, t: g.t, done: true, ty: g.ty, ns: !!g.ns, ot: Math.max(0, g.ia.length - 9), hs: g.hs, as: g.as, hb: g.ih.filter((x) => x != null).length, q: g.ia.map((x, i) => [g.ih[i] == null ? 0 : g.ih[i], x]), qt: [g.hs, g.as] })));
/* a coming game from ESPN's list: teams, ground and the announced starting pitchers */
export function comingOf(e) {
  const c = e && e.competitions && e.competitions[0], st = (e && e.status && e.status.type) || {}, S = (w) => c.competitors.find((x) => x.homeAway === w), ty = e && e.season && e.season.type; if (!c || !S("home") || !S("away") || !(ty === 2 || ty === 3)) return null; if (st.state !== "pre" || /POSTPONED|CANCEL|SUSPENDED/.test(st.name || "")) return null;
  const who = (x) => { const p = (x.probables || []).find((q) => q && (q.athlete || q.playerId)), a = p && (p.athlete || {}); const id = p && Number(a.id || p.playerId); return id > 0 ? { id, name: String(a.shortName || a.displayName || a.fullName || "").slice(0, 40) } : null; }, h = S("home"), a = S("away"); if (!(Number(h.team.id) <= 30 && Number(a.team.id) <= 30)) return null;
  return { id: String(e.id), t: Date.parse(c.date || e.date), sure: c.timeValid !== false, h: String(h.team.id), a: String(a.team.id), hn: String(h.team.displayName || ""), an: String(a.team.displayName || ""), ns: c.neutralSite ? 1 : 0, v: c.venue && c.venue.id ? String(c.venue.id) : null, sp: [who(h), who(a)] };
}
/* both line-ups once they are posted, a few hours before the start */
export function lineupsOf(d) { const l = ["home", "away"].map((w) => { const r = ((d && d.rosters) || []).find((x) => x.homeAway === w); return ((r && r.roster) || []).filter((p) => p && p.starter && Number(p.batOrder) > 0 && p.athlete).map((p) => Number(p.athlete.id)); }); return l.every((x) => x.length >= 9 && x.length <= 10) ? l : null; }
export async function coming(now, asks = ask) {
  const months = [...new Set([0, AHEAD].map((n) => day(now + n * DAY).slice(0, 7).replace("-", "")))], games = new Map(); for (const m of months) { const s = await asks(`scoreboard?dates=${m}&limit=1000`); for (const e of (s && s.events) || []) { const g = comingOf(e); if (g && g.t > now && g.t < now + AHEAD * DAY) games.set(g.id, g); } }
  const list = [...games.values()].sort((a, b) => a.t - b.t); for (const g of list.filter((x) => x.t - now < 5 * 36e5).slice(0, 20)) { try { g.line = lineupsOf(await asks("summary?event=" + g.id)); } catch (_e) { g.line = null; } } return list;
}
export function rateNext(games, W, list, now) {
  const K = follow(), past = games.filter(real).sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1)), { last, met } = lastGames(past, now), out = [], wait = []; for (const g of past) if (g.t + OVER <= now) K.learn(g);
  for (const g of list) { if (!g.sp[0] || !g.sp[1]) { wait.push([Number(g.id), Math.round(g.t / 1000), Number(g.h), Number(g.a)]); continue; } const r = rate(W, K.rows(g, [g.sp[0].id, g.sp[1].id], g.line)); if (!Number.isFinite(r.t + r.d)) continue; out.push([Number(g.id), Math.round(g.t / 1000), Number(g.h), Number(g.a), "mlb", r2(r.t), r2(r.d), g.ns, K.games(g), last(g.h), last(g.a), met(g.h, g.a), [g.sp[0].name, g.sp[1].name], g.line ? 1 : 0]); }
  return { games: out, wait };
}
export async function runRatings(store = openStore(), now = Date.now(), WRITE = process.argv.includes("--write"), asks = ask) {
  const B = await store.json(SEASONS + "backtest.json.gz"), past = B && B.formula === F.ID && B.ratings === RATING_ID ? B : null; if (!past) throw new Error("the past seasons have not been played again with this version yet: run the backtest first");
  const { games } = await allGames(store, now), O = await beside("the table of the own games", () => store.json(SEASONS + "own.json.gz")), list = await coming(now, asks), N = rateNext(games, past.W, list, now), trust = { mlb: past.trust, part: F.TRUST.part }, open = { mlb: openOf(past, O && O.formula === F.ID ? O : null) }, numbers = { mlb: numbersOf(games.filter(real), now) };
  const old = await store.json(SEASONS + "rated.json.gz"), rated = {}; for (const [k, v] of Object.entries((old && old.id === ID && old.games) || {})) if (!(v[5] < (now - 120 * DAY) / 1000)) rated[k] = v; for (const g of N.games) rated[g[0]] = [g[5], g[6], null, g[8], "mlb", g[1]];
  console.log("Ratings " + ID + ". Games to come: " + list.length + ", with numbers " + N.games.length + " (" + N.games.filter((g) => g[13]).length + " with real line-ups, " + N.games.filter((g) => g[8] < MIN_GAMES).length + " of teams with fewer than " + MIN_GAMES + " games), waiting for a starting pitcher " + N.wait.length + "."); console.log("Markets that play: " + (Object.entries(open.mlb).filter(([, x]) => x[0]).map(([k]) => k).join(", ") || "none yet") + ". Trust " + JSON.stringify(trust) + ".");
  const own = O ? { at: O.at, games: O.games, play: O.play, all: O.all, money: O.money || null, now: O.now ? { n: O.now.n, games: O.now.games, called: O.now.called, won: O.now.won } : null } : null, file = { v: 1, id: ID, at: now, trust, open, numbers, names: Object.fromEntries(list.flatMap((g) => [[g.h, g.hn], [g.a, g.an]]).filter((x) => x[1])), games: N.games, wait: N.wait, past: { mlb: { games: past.judged, from: past.from, to: past.to } }, own };
  if (WRITE) { await store.save(SEASONS + "rated.json.gz", { v: 1, id: ID, at: now, games: rated }); await store.save(SEASONS + "next.json.gz", file); } console.log(WRITE ? "Stored for the learner and the app." : "Nothing was stored."); return file;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) runRatings().catch((e) => { console.log("::error::Ratings: " + ((e && e.stack) || e)); process.exit(1); });
