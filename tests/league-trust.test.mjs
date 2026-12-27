/* LOCKED NOTE #675 (LOCKED #675): issue 786, LOCKED NOTE #676 (LOCKED #676): issue 787, LOCKED NOTE #679 (LOCKED #679): issue 915, LOCKED NOTE #681 (LOCKED #681): issue 1148, LOCKED NOTE #682 (LOCKED #682): issue 1149, LOCKED NOTE #683 (LOCKED #683): issue 1150, LOCKED NOTE #684 (LOCKED #684): issue 1151, LOCKED NOTE #689 (LOCKED #689): issue 1350, LOCKED NOTE #694 (LOCKED #694): issue 1730, LOCKED NOTE #696 (LOCKED #696): issue 1848, LOCKED NOTE #698 (LOCKED #698): issue 2028, LOCKED NOTE #699 (LOCKED #699): issue 2029, LOCKED NOTE #700 (LOCKED #700): issue 2030, LOCKED NOTE #701 (LOCKED #701): issue 2031, LOCKED NOTE #705 (LOCKED #705): issue 2189, LOCKED NOTE #706 (LOCKED #706): issue 2308, LOCKED NOTE #707 (LOCKED #707): issue 2421. Fixed for good, see LOCKED-NOTES.md. */
/* LEAGUE-TRUST-V1: leagues are judged on their own record (consistent / inconsistent), paused when they lose beyond bad
   luck or collapse, keep being scored in the background while paused, and come back after earning trust.
   Run: node tests/league-trust.test.mjs */
import { evaluateLeagues, leagueStats, wilson, leaguePaused, LEAGUE_TRUST_RULES as R } from "../worker/league-trust.js";
import { leagueTrustPass, leagueTrustGet } from "../worker/learn.js";
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const DAY = 864e5, now = Date.parse("2026-12-19T12:00:00Z");
const mk = (lg, pattern, t0, step) => pattern.split("").map((c, i) => ({ lg, t: t0 + i * (step || 3600e3), win: c === "W", odds: 1.85, play: true }));
const [lo, hi] = wilson(8, 25); ok(hi < 0.54 && lo > 0.15, "Wilson 80% range of 8/25: " + lo.toFixed(3) + "-" + hi.toFixed(3));
/* a league losing beyond bad luck: 9 of 25 */
const bad = mk("Bad League", "WLLLWLLLLWLLWLLLLWLLWLLWW".replace(/./g, (c, i) => (i % 3 === 0 ? "W" : "L")).slice(0, 25), now - 20 * DAY, 12 * 3600e3);
let st = evaluateLeagues(bad, null, now - 7 * DAY);
ok(st.leagues["Bad League"].state === "paused" && leaguePaused(st, "Bad League"), "9 of 25: paused (" + JSON.stringify(st.leagues["Bad League"]).slice(0, 200) + ")");
ok(st.log[0] && st.log[0].to === "paused" && /beyond bad luck/.test(st.log[0].why), "the pause is logged with its numbers: " + (st.log[0] && st.log[0].why));
/* shadow plays after the pause: 11 of 15 -> probation */
const shadow = mk("Bad League", "WWLWWWLWWLWWLWW", now - 6 * DAY, 6 * 3600e3);
st = evaluateLeagues(bad.concat(shadow), st, now - 2 * DAY);
ok(st.leagues["Bad League"].state === "probation", "15 shadow plays since the pause, 11 won: probation, picks come back (" + st.leagues["Bad League"].state + ")");
/* probation passed */
const after = mk("Bad League", "WLWWLWWLWWLWWLW", now - 2 * DAY + 3600e3, 3600e3);
st = evaluateLeagues(bad.concat(shadow, after), st, now);
ok(st.leagues["Bad League"].state === "ok", "probation passed after 15 more plays in profit (" + st.leagues["Bad League"].state + ")");
/* a consistent winner -> trusted */
const good = mk("Good League", "WWLWWLWLWW".repeat(4), now - 30 * DAY, 12 * 3600e3);
st = evaluateLeagues(good, null, now);
ok(st.leagues["Good League"].state === "trusted" && st.leagues["Good League"].consistency === "consistent", "40 plays, every 10-play block above break-even: trusted / consistent");
/* too few plays: not judged */
st = evaluateLeagues(mk("Small", "LLLLLLLLLLLLLLL", now - 5 * DAY), null, now);
ok(st.leagues["Small"].state === "new", "15 straight losses but under 20 plays: not judged yet");
/* inconsistent: alternating hot and cold blocks */
const swing = mk("Swing", "WWWWWWWWWL" + "LLLLLLLLWL" + "WWWWWWWWWL" + "LLLLLLLLLW", now - 30 * DAY, 12 * 3600e3);
const ss = leagueStats(swing.map((x) => ({ t: x.t, win: x.win, odds: 1.85 })));
ok(ss.consistency === "inconsistent", "hot and cold blocks: inconsistent (" + ss.consistency + ", swing " + ss.swing + ")");
/* a collapse after a decent start */
const col = mk("Collapse", "WWLWWLWWLW" + "WLWWLWWLWL" + "LLLLWLLLLL" + "LLLLWLLLLL", now - 20 * DAY, 8 * 3600e3);
st = evaluateLeagues(col, null, now);
ok(st.leagues["Collapse"].state === "paused" && /collapse|bad luck/.test(st.log[0].why), "last 20 plays 2/20: paused (" + st.log[0].why + ")");
/* NO PLAY rows and old rows are not scored */
st = evaluateLeagues(mk("Old", "L".repeat(30), now - 100 * DAY).concat(mk("NoPlay", "L".repeat(30), now - 5 * DAY).map((x) => Object.assign(x, { play: false }))), null, now);
ok(!st.leagues["Old"] && !st.leagues["NoPlay"], "rows older than " + R.WINDOW_DAYS + " days and NO PLAY rows are not scored");
/* worker pass over stored learner rows */
const store = new Map(); const env = { BZ_BUCKET: { get: async (k) => store.has(k) ? { text: async () => store.get(k), etag: "e" } : null, put: async (k, v) => { store.set(k, String(v)); return {}; } } };
const day = new Date(now - DAY).toISOString().slice(0, 10), rows = {};
for (let i = 0; i < 24; i++) rows["sr:match:" + i + "|ft"] = { id: "sr:match:" + i, mk: "ft", t: now - DAY + i * 60e3, lg: "USA - NCAA", edge: 3, need: 2, status: i % 4 === 0 ? "win" : "loss", price: 1.85 };
store.set("bz/v1/learn/" + day + ".json", JSON.stringify({ rows }));
const pr = await leagueTrustPass(env, now), got = await leagueTrustGet(env);
ok(pr.rows === 24 && got.leagues["USA - NCAA"].state === "paused", "worker pass: 6/24 settled rows -> league paused (" + JSON.stringify(pr) + ")");
/* a new formula starts with a clean record; its markets that are not open yet are not judged */
rows["sr:match:90|ft"] = { id: "sr:match:90", mk: "ft", t: now - 36e5, at: now, mv: "bz-new", lg: "USA - NCAA", edge: 3, need: 2, status: "win" };
for (let i = 0; i < 24; i++) rows["sr:match:" + (100 + i) + "|hcp"] = { id: "sr:match:" + (100 + i), mk: "hcp", t: now - 36e5, at: now - 1, mv: "bz-new", shut: true, lg: "USA - NCAA", edge: 3, need: 2, status: "loss" };
store.set("bz/v1/learn/" + day + ".json", JSON.stringify({ rows }));
const p2 = await leagueTrustPass(env, now), g2 = await leagueTrustGet(env), p3 = await leagueTrustPass(env, now + 1);
ok(p2.rows === 1 && g2.leagues["USA - NCAA"].state === "new" && g2.leagues["USA - NCAA"].plays === 1 && g2.mv === "bz-new" && /new formula/.test(g2.log[0].why) && p3.changes === 0, "a new formula: pause gone, only its own open markets count (" + JSON.stringify([p2, g2.leagues]) + ")");
/* weak tests of the list, part 1 */
{ const near = (a, b) => Math.abs(a - b) < 1e-3, w8 = wilson(8, 25); ok(near(w8[0], 0.2147) && near(w8[1], 0.4475) && JSON.stringify(wilson(0, 0)) === "[0,1]" && wilson(0, 10)[0] < 1e-9 && wilson(10, 10)[1] > 1 - 1e-9, "#786 the 80% range of 8 of 25 is 21.5% to 44.8% (" + w8 + ")");
  ok(bad.filter((x) => x.win).length === 9, "#787 the losing league of this test has 9 of 25");
  const at = (n, wins) => mk("L", "L".repeat(n - wins) + "W".repeat(wins), now - 20 * DAY, 3600e3), go = (rows, prev, t) => evaluateLeagues(rows, prev || null, t || now), L = (s, k) => s.leagues[k || "L"];
  /* a good start and then 2 of 20: only the collapse rule can see it */
  let s = go(mk("L", "WWWLW".repeat(14) + "LLLLWLLLLLLLLLWLLLLL", now - 40 * DAY, 6 * 3600e3)); ok(L(s).state === "paused" && L(s).score > 0 && /^collapse: last 20 plays hit 10% \(needs 55%\), -16\.36 points$/.test(s.log[0].why), "#915 #1350 a collapse after a good record pauses by itself (" + s.log[0].why + ")");
  ok(JSON.stringify([19, 20].map((n) => L(go(at(n, 0))).state)) === '["new","paused"]', "#1730 19 losses are not judged, 20 are");
  s = go(at(25, 15)); ok(L(s).state === "ok" && !s.log.length, "#1150 25 plays with 15 won: ok"); ok(JSON.stringify(Object.assign({}, s.counts)) === '{"ok":1}' && JSON.stringify(Object.assign({}, go(at(25, 9).concat(mk("M", "L".repeat(24), now - 9 * DAY))).counts)) === '{"paused":2}', "#1151 the leagues of each state are counted");
  ok(!L(go(mk("L", "L".repeat(30), now + 3600e3))), "#1149 plays that are still to come do not count");
  /* the whole road: paused, on trial, back; the plays before each step are not counted again */
  const t1 = now - 9 * DAY, t2 = now - 6 * DAY, a = mk("L", "LLWLLWLLWLLWLLWLLWLLWLLWL", now - 20 * DAY, 3600e3), b = mk("L", "WWLWWWLWWLWWLWW", t1 + 3600e3, 3600e3), p1 = go(a, null, t1), p2 = go(a.concat(b), p1, t2);
  ok(p1.log.length === 1 && p1.log[0].lg === "L" && p1.log[0].from === "new" && p1.log[0].at === t1 && /^losing beyond bad luck: 8\/25 \(32%, needs 55%\), -10\.45 points;/.test(p1.log[0].why), "#2031 the note of a pause has the league, the moment and the numbers (" + JSON.stringify(p1.log[0]) + ")");
  ok(p2.log[0].from === "paused" && p2.log[0].to === "probation" && p2.log[0].at === t2 && /15 plays since the pause, 11 won/.test(p2.log[0].why), "#2421 the way back is noted (" + p2.log[0].why + ")");
  const few = mk("L", "WWLWW", t2 + 3600e3, 3600e3), p3 = go(a.concat(b, few), p2, t2 + DAY); ok(L(p2).since === t2 && L(p2).sincePlays === 0 && L(p3).state === "probation" && L(p3).sincePlays === 5, "#2028 a trial counts only the plays since it began (" + JSON.stringify([L(p2).sincePlays, L(p3).state, L(p3).sincePlays]) + ")");
  const p4 = go(a.concat(b, mk("L", "L".repeat(15), t2 + 3600e3, 3600e3)), p2, t2 + DAY); ok(L(p4).state === "paused" && p4.log[0].from === "probation" && p4.log[0].why === "lost 15 points again on probation" && L(p4).since === t2 + DAY, "#1148 #1350 a league that loses on trial is paused again (" + p4.log[0].why + ")");
  const p5 = go(a.concat(b, mk("L", "WLWWLWWLWWLWWLW", t2 + 3600e3, 3600e3)), p2, t2 + DAY); ok(L(p5).state === "ok" && p5.log[0].to === "ok" && /^probation passed: 15 plays/.test(p5.log[0].why) && p5.log.length === 3, "#2421 the end of a trial is noted too");
  const tr1 = go(mk("L", "WWLWWLWLWW".repeat(4), now - 30 * DAY, 12 * 3600e3)); ok(L(tr1).state === "trusted" && tr1.log[0].to === "trusted" && /^consistent and winning: 28\/40/.test(tr1.log[0].why), "#2421 a league that is trusted now is noted");
  ok(leaguePaused(p1, "L") === true && [p2, p5, tr1, go(at(5, 0))].every((x) => leaguePaused(x, "L") === false) && leaguePaused(null, "L") === false, "#1848 only a paused league keeps its picks back");
  s = go(mk("L", ("W".repeat(10) + "WWWWLLLLLL" + "W".repeat(10)).repeat(2), now - 30 * DAY, 6 * 3600e3)); ok(L(s).state === "ok" && L(s).consistency === "inconsistent" && L(s).score > 0, "#2029 a league that wins in jumps is not trusted (" + L(s).state + ", " + L(s).consistency + ")");
  ok(L(go(mk("L", "L".repeat(5), now - 59 * DAY, 60e3))).plays === 5 && !L(go(mk("L", "L".repeat(5), now - 61 * DAY, 60e3))), "#2030 a play of 59 days ago counts, one of 61 days ago does not");
  ok(JSON.stringify(R) === '{"WINDOW_DAYS":60,"BLOCK":10,"MIN_JUDGE":20,"MIN_TRUST":30,"RECENT":20,"COLLAPSE":0.12,"RECENT_SCORE":5,"REGAIN_PLAYS":15,"PROBATION_PLAYS":15,"PROBATION_LOSS":4,"SWING":0.2,"Z":1.2816,"MIN_WIN_RATE":0.55,"LOG_KEEP":200}', "#2030 the numbers of the rule");
  const x = leagueStats([7, 5, 6, 8, 4, 6].flatMap((w) => Array.from({ length: 10 }, (_, i) => ({ t: 1, win: i < w })))), wl = wilson(36, 60); ok(JSON.stringify([x.plays, x.wins, x.hit, x.be, x.score, x.blocks, x.blockScore, x.swing, x.consistency, x.recent]) === '[60,36,0.6,0.55,5.45,6,0.667,0.141,"consistent",{"plays":20,"hit":0.5,"be":0.55,"score":-1.82}]' && near(x.lo, wl[0]) && near(x.hi, wl[1]), "#2189 every number of a league, worked out by hand (" + JSON.stringify(x) + ")"); }
/* weak tests of the list, part 1 */
{ store.clear(); const root = Object.keys(env)[0] === "TT_BUCKET" ? "af" : "bz"; for (let d = 1; d <= 30; d++) { const id = "sr:match:" + d; store.set(root + "/v1/learn/" + new Date(now - d * DAY).toISOString().slice(0, 10) + ".json", JSON.stringify({ rows: { [id + "|ft"]: { id, mk: "ft", t: now - d * DAY, lg: "USA - NCAA", edge: 3, need: 2, status: "win", price: 1.85 } } })); }
  const p30 = await leagueTrustPass(env, now); ok(p30.rows === 30, "#2308 thirty days of results are all read (" + p30.rows + ")"); }
console.log("league trust tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
