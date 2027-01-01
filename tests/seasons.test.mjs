/* The formula, the ratings of both teams, the replay of past seasons and the rule that opens a market. Made-up games only; nothing is asked from the network.
   Run: node tests/seasons.test.mjs */
import { createRequire } from "module"; const F = createRequire(import.meta.url)("../shared/bz-formula.js");
import { walk, fit, rate, real, RATING_ID } from "../tools/ratings-core.mjs"; import { replay, passes, read, linesOf, newScore, scorePick } from "../tools/backtest-core.mjs";
import { runBacktest } from "../tools/backtest-job.mjs"; import { runRatings, openOf, comingOf } from "../tools/ratings-job.mjs"; import { fillYear, keyOf, wanted, allGames } from "../tools/season-store.mjs";
let pass = 0, fail = 0; const ok = (c, m, x) => { if (c) pass++; else { fail++; console.log("FAIL: " + m + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 500))); } }, near = (a, b, d) => Math.abs(a - b) <= d, sum = (a) => a.reduce((x, y) => x + y, 0), DAY = 864e5;

/* 1. the formula */
const S = F.scores("mlb", 8.9, 0.4); ok([S.home, S.away, S.total, S.margin, S.half].every((l) => near(sum(l), 1, 1e-3)), "the chances of all scores add up to one", [S.home, S.half].map(sum));
ok(S.margin[F.MAX] === 0 && S.margin[F.MAX + 1] > S.margin[F.MAX + 2] && S.margin[F.MAX + 1] > 0.15, "no game ends level, and home wins by one run most often", S.margin.slice(F.MAX - 1, F.MAX + 3));
{ const m = F.honest("mlb", { t: 9.4, d: 0.8 }); ok(m.t === 9.4 && m.d === 0.8, "projection is ratings alone; lines/odds never move it");
  const v = F.view(m, "ft", 8.5); ok(v.edge > 0.3 && v.edge < 0.45 && !("q" in v) && !("need" in v), "edge is fair line less Bangbet line, in runs", v);
  ok(Math.abs(F.needRuns("ft", 8.5, 9.4) - 0.2805) < 1e-9 && Math.abs(F.needRuns("hcp", 1.5, 9.4) - 0.3196) < 1e-9, "percentage thresholds in runs"); }
ok(F.PLAYED.length === 5 && F.PLAYED.every((mk) => F.opened(null, "mlb", mk)) && !F.opened(null, "mlb", "ml"), "all five markets play, the winner never");

/* 2. made-up seasons: thirty teams of different strength; the bookmaker knows the true strength, so nobody can beat him */
let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const draw = (mu) => { let k = 0, p = Math.exp(-mu), s = p, u = rnd(); while (u > s && k < 25) { k++; p *= mu / k; s += p; } return k; }, strong = Array.from({ length: 31 }, () => 0.85 + 0.3 * rnd()), odds = (p) => { const q = Math.min(0.95, p * 1.045); return Math.round(q >= 0.5 ? -100 * q / (1 - q) : 100 * (1 - q) / q); };
function make(year, n) {
  const out = [], start = Date.UTC(year, 3, 1, 23); for (let i = 0; i < n; i++) { const h = 1 + (i * 7) % 30, a = 1 + (i * 7 + 1 + i % 13) % 30; if (h === a) continue; const mh = 4.5 * strong[h] / strong[a] * 1.02, ma = 4.5 * strong[a] / strong[h]; let hs = draw(mh), as = draw(ma); if (hs === as) { if (rnd() < 0.5) hs++; else as++; }
    const spread = (r) => { const l = new Array(9).fill(0); for (let k = 0; k < r; k++) l[Math.floor(rnd() * 9)]++; return l; }, pit = (t, r) => [[t * 100 + i % 5, 1, 17, 5, r, r, 2, 5, r > 5 ? 1 : 0, 90, "Ace " + t], [t * 100 + 50, 0, 10, 3, 0, 0, 1, 3, 0, 30, "Pen " + t]], bats = (t) => Array.from({ length: 9 }, (_, b) => [t * 1000 + b, 1, b + 1, 4, 1, b % 5 ? 0 : 1, 0, 1]), box = (r) => [38, 34, 8, 1, 0, 1, 3, 8, 0, 0];
    const b = F.scores("mlb", mh + ma, mh - ma), pm = F.over(b, "ml", 0.5), line = Math.floor(mh + ma) + 0.5, pt = F.over(b, "ft", line), pr = F.over(b, "hcp", 1.5), row = [odds(pm), odds(1 - pm), line, odds(pt), odds(1 - pt), -1.5, odds(pr), odds(1 - pr)];
    out.push({ id: String(year * 10000 + i), t: start + i * 2.2 * 36e5, y: year, ty: 2, ns: 0, done: 1, v: String(h), h: String(h), a: String(a), hs, as, ih: spread(hs), ia: spread(as), ph: pit(h, as), pa: pit(a, hs), bh: bats(h), ba: bats(a), th: box(hs), ta: box(as), o: [{ b: "DraftKings", c: row, o: row }] }); }
  return out;
}
const Y = [2024, 2025, 2026], seasons = Object.fromEntries(Y.map((y) => [y, make(y, 1450)])), all = Y.flatMap((y) => seasons[y]); ok(all.every(real), "the made-up games are whole");
{ const A = walk(all.slice(0, 400)), later = all.slice(0, 400).map((g, i) => (i < 300 ? g : Object.assign({}, g, { hs: g.hs + 9, th: [60, 50, 25, 5, 1, 9, 9, 1, 0, 0] }))), B = walk(later); ok(A.list.slice(0, 300).every((r, i) => JSON.stringify([r.soon, r.late]) === JSON.stringify([B.list[i].soon, B.list[i].late])) && JSON.stringify(A.list[399].soon) !== JSON.stringify(B.list[399].soon), "a game's numbers know nothing of what came after it"); }
const R = replay(all), pick = Object.fromEntries(Object.entries(R.scores).map(([k, l]) => [k, l.map((m) => read(m.all))])); ok(R.W && R.judged > 1500, "the weights are found and the games judged", R.judged);
ok(Object.keys(pick).join() === "ft,hcp", "winner never replayed as a pick", pick);

/* 3. the bar */
const run = (n, won) => { const M = newScore(); for (let i = 0; i < n; i++) scorePick(M, i < won ? 1 : -1); return read(M); };
ok(!passes(run(299, 250)) && passes(run(300, 200)) && !passes(run(400, 215)), "300 picks and a win/loss score beyond twice its uncertainty", [run(300, 200), run(400, 215)]);
{ const o = openOf(); ok(Object.values(o).every((x) => x[0] === 1), "every played market plays; none stopped by money", o); }
{ const L = linesOf([-150, 130, 8.5, -110, -110, -1.5, 130, -150], "DraftKings"), C = linesOf([-150, 130, 8.5, -110, -110, -1.5, 130, -150], "consensus"); ok(L.L.ft === 8.5 && L.L.hcp === 1.5 && !("q" in L.L) && !("pay" in L) && C.L.ft === 8.5 && !("hcp" in C.L), "historical lines only, no odds/q/pay", [L, C]); }

/* 4. the jobs, one after the other, on a storage in memory */
const M = new Map(), store = { json: async (k) => (M.has(k) ? JSON.parse(M.get(k)) : null), save: async (k, v) => { M.set(k, JSON.stringify(v)); } }, quiet = async (f) => { const log = console.log; console.log = () => {}; try { return await f(); } finally { console.log = log; } };
const now = seasons[2026][1200].t + 60e3; for (const y of Y) M.set(keyOf(y), JSON.stringify({ v: 1, year: y, over: y < 2026, games: y < 2026 ? seasons[y] : seasons[y].slice(0, 1201) }));
const refuse = async (f) => { try { await quiet(f); return ""; } catch (e) { return e.message; } };
ok(/run the backtest first/.test(await refuse(() => runRatings(store, now, true, async () => ({})))), "no ratings before the past games were played again"); ok(/only 0 past games/.test(await refuse(() => runBacktest({ json: async () => null }, now, true))), "no backtest on an empty storage");
const B = await quiet(() => runBacktest(store, now, true)); ok(B.formula === F.ID && B.ratings === RATING_ID && B.scores.ft.length === 2 && !("money" in B) && !("trust" in B) && M.has("bz/v1/seasons/backtest.json.gz"), "the backtest is stored with its version");
const ev = (id, g, hours, sp) => ({ id: String(id), date: new Date(now + hours * 36e5).toISOString(), season: { type: 2 }, status: { type: { state: "pre", name: "STATUS_SCHEDULED" } }, competitions: [{ venue: { id: g.v }, competitors: [["home", g.h, g.ph], ["away", g.a, g.pa]].map(([homeAway, t, p], i) => ({ homeAway, team: { id: t }, probables: sp[i] ? [{ athlete: { id: p[0][0], shortName: p[0][10] } }] : [] })) }] });
const g1 = seasons[2026][1210], asks = async (u) => (u.startsWith("score") ? { events: [ev(1, g1, 20, [1, 1]), ev(2, g1, 44, [1, 0]), ev(3, g1, -2, [1, 1])] } : { rosters: [] }), N = await quiet(() => runRatings(store, now, true, asks));
ok(N.games.length === 1 && N.games[0][0] === 1 && N.games[0][9].length === 5 && N.games[0][10].length === 5 && N.games[0][5] > 5 && N.games[0][5] < 14 && /^Ace/.test(N.games[0][12][0]), "a game with both starting pitchers gets its numbers and last fives", N.games); ok(N.wait.length === 1 && N.wait[0][0] === 2, "a game without a named pitcher waits; one that has begun is left out", N.wait);
ok(N.id === F.ID + "/" + RATING_ID && Object.keys(N.open.mlb).join() === F.PLAYED.join() && Object.values(N.open.mlb).every((x) => x[0] === 1) && N.numbers.mlb.n > 500, "the file carries its version, and all five markets play", N.open); ok((await store.json("bz/v1/seasons/rated.json.gz")).games["1"][0] === N.games[0][5], "the numbers are kept for the learner");
{ const spring = ev(9, g1, 5, [1, 1]); spring.season.type = 1; const off = ev(9, g1, 5, [1, 1]); off.status.type.name = "STATUS_POSTPONED"; ok(comingOf(ev(9, g1, 5, [1, 1])).hn !== undefined && !comingOf(spring) && !comingOf(off) && comingOf(ev(9, g1, 5, [1, 1])).sp[0].id === g1.ph[0][0], "spring games and postponed games are left out"); }

/* 5. filling the storage from ESPN (a made-up answer) */
{ const keep = globalThis.fetch, asked = []; const list = { events: [{ id: "11", season: { type: 2 }, status: { type: { completed: true, name: "STATUS_FINAL" } } }, { id: "12", season: { type: 1 }, status: { type: { completed: true, name: "STATUS_FINAL" } } }] };
  globalThis.fetch = async (u) => { asked.push(String(u)); const side = (homeAway, id) => ({ homeAway, team: { id, displayName: "T" + id }, score: homeAway === "home" ? "3" : "1", linescores: [] }); return new Response(JSON.stringify(/scoreboard/.test(u) ? (/202505/.test(u) ? list : { events: [] }) : { header: { season: { year: 2025, type: 2 }, competitions: [{ date: "2025-05-02T00:00Z", status: { type: { name: "STATUS_FINAL" } }, competitors: [side("home", "5"), side("away", "7")] }] } })); };
  const m = new Map(), st = { json: async (k) => m.get(k) || null, save: async (k, v) => { m.set(k, v); } }, a = await fillYear(st, 2025, Date.UTC(2026, 5, 1), { write: true }), n = asked.length, b = await fillYear(st, 2025, Date.UTC(2026, 5, 1), { write: true }); globalThis.fetch = keep;
  ok(a.added === 1 && a.over && m.get(keyOf(2025)).games[0].hs === 3 && !wanted(list.events[1]), "a finished season is read, spring games left out", a); ok(b.over && b.added === 0 && asked.length === n, "and never asked for again"); ok((await allGames(st, Date.UTC(2026, 5, 1))).miss.includes(2024), "a missing season is named"); }
/* 6. asleep without games: the jobs */
{ const { near, look } = await import("../tools/season-now.mjs"), at = Date.UTC(2027, 2, 30, 12), e = (h, type, name) => ({ date: new Date(at + h * 36e5).toISOString(), season: { type }, status: { type: { name: name || "STATUS_SCHEDULED" } } });
  ok(near([e(20, 1)], at, 60, 48) === 0 && near([e(20, 2, "STATUS_POSTPONED")], at, 60, 48) === 0 && near([e(61, 2)], at, 60, 48) === 0 && near([e(59, 2)], at, 60, 48) === 1 && near([e(-40, 3)], at, 60, 48) === 1 && near([e(-2, 2)], at, 48, 0) === 0, "spring games and far games wake nothing, a close one does");
  const asked = [], none = await look(at, 60, 48, async (u) => { asked.push(u); return { events: [] }; }), down = await look(at, 60, 48, async () => { throw new Error("down"); }); ok(!none.awake && asked.length === 2 && down.awake, "no games: asleep; ESPN down: working as usual", [none, asked, down]); }
console.log((fail ? "FAIL" : "PASS") + " formula, ratings and past seasons: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
