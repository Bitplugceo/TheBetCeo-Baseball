/* LOCKED #46: last five games and last five meetings only, honestly. A push or a missing number pulls in no older game, a wider ask to the
   worker still gets five, and the page rule stands after the shared file with its own tag. Synthetic data only. */
import fs from "node:fs";
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 600))); } };
const page = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
ok("LOCKED #46 the page config is five, five, five", /lastN: 5, minGames: 5, h2hMax: 5/.test(page));
ok("LOCKED #46 the DQ badge calls five games full", page.includes("DATA_QUALITY_CFG") && page.includes("5 for each"));
ok("LOCKED #46 the boxes say last five, max five, five numbers in the example", (page.match(/\(Last 5\)/g) || []).length === 8 && (page.match(/max 5\)/g) || []).length === 4 && page.includes('placeholder="5,3,7,2,4"'));
ok("LOCKED #46 no wider window is named anywhere in the page outside the shared files", !/last (?:ten|1\d) games|Last 1\d\b|last-1\d\b/i.test(page.replace(/\/\* === (?:ONE-RULE|TABLE-VIEW|LINE-WATCH|GAMES-USED|SLIP-BOOK) BEGIN === \*\/[\s\S]*?\/\* === (?:ONE-RULE|TABLE-VIEW|LINE-WATCH|GAMES-USED|SLIP-BOOK) END === \*\//g, "")));

/* the rule itself, as the page runs it: the override part after the shared file */
await import("../parts/01-start/04-one-rule-last5.js").catch(() => null);
const R = globalThis.engineRule;
ok("LOCKED #46 the rule is meetings five, form five, four that decide, its own tag", R && R.MEETINGS === 5 && R.FORM === 5 && R.MIN === 4 && R.tag() === "meetings-form-last5-1", R && [R.MEETINGS, R.FORM, R.MIN, R.tag()]);
ok("LOCKED #46 three of five backs a pick, two does not, both teams are asked", R.form({ A: [9, 9, 9, 1, 1], B: [9, 9, 9, 1, 1] }, 5.5, "OVER").status === "PASS" && R.form({ A: [9, 9, 1, 1, 1], B: [9, 9, 9, 1, 1] }, 5.5, "OVER").status === "FAIL");
ok("LOCKED #46 a sixth, older game is never read, however good it was", R.form({ A: [1, 1, 1, 9, 9, 9, 9, 9], B: [9, 9, 9, 9, 9] }, 5.5, "OVER").status === "FAIL" && R.count([1, 1, 1, 9, 9, 9], 5.5, "OVER", 10).used === 5);
ok("LOCKED #46 a push and a missing number pull in no older game; four that decide can still pass, three cannot", R.form({ A: [9, 9, 9, 5.5, 1, 9], B: [9, 9, 9, 9, 1] }, 5.5, "OVER").status === "PASS" && R.form({ A: [9, 9, NaN, NaN, 1, 9, 9], B: [9, 9, 9, 9, 1] }, 5.5, "OVER").status === "UNAVAILABLE");
ok("LOCKED #46 the meetings need 2 of 2, 2 of 3, 3 of 4, 3 of 5 and nothing wider", [2, 3, 4, 5].map((n) => R.need(n)).join() === "2,2,3,3" && R.need(1) !== R.need(1));

/* the opponent averages behind a game read the newest five opponent games only, never a wider list handed in */
{ const code = fs.readFileSync(new URL("../parts/06-form-and-meetings/01-meeting-row.js", import.meta.url), "utf8");
  const bzTeamGames = new Function("GamesUsed", "BZ_CONFIG", "isFiniteVal", "NaNv", code + "; return bzTeamGames;")({ recent: (r) => r }, { lastN: 5, minOppGames: 3 }, (v) => Number.isFinite(Number(v)), NaN);
  const opp = Array.from({ length: 10 }, (_, i) => ({ id: "o" + i, pf: i < 5 ? 10 : 0, pa: i < 5 ? 2 : 8, pf1: i < 5 ? 6 : 0, pa1: i < 5 ? 1 : 5 }));
  const g = bzTeamGames([{ id: "g1", t: 1, home: true, opp: "9", pf: 5, pa: 3, pf1: 2, pa1: 1 }], { 9: opp }, 2)[0];
  ok("LOCKED #46 opponent averages are sliced to the last five", g.oppPF === 10 && g.oppPA === 2 && g.oppPF1 === 6 && g.oppPA1 === 1, g); }

/* the worker: history and meetings are capped at five even when a wider window is asked for */
const E = await import("../worker/espn.js");
const fin = (id, t, h, a) => ({ id: String(id), t, done: true, void: false, ty: 2, ns: false, h: { id: String(h), n: "H" + h }, a: { id: String(a), n: "A" + a }, hs: 6, as: 4, q: [[1, 0], [1, 1], [1, 1], [1, 1], [1, 0], [0, 0], [0, 0], [0, 0], [1, 1]], hb: 9, ot: 0, qt: [6, 4] });
const now = Date.now(), finals = Array.from({ length: 12 }, (_, i) => fin(i, now - (i + 1) * 864e5, 27, 28));
ok("LOCKED #46 the worker history gives the newest five, and no more when asked for more", E.lastGames(finals, "27", now).length === 5 && E.lastGames(finals, "27", now, 99).length === 5 && E.lastGames(finals, "27", now, 99)[0].id === "0");
ok("LOCKED #46 the worker meetings cap is five", E.H2H_MAX === 5);

/* the ratings file the server makes: last five games, last five meetings */
const J = await import("../tools/ratings-job.mjs");
const games = Array.from({ length: 12 }, (_, i) => ({ id: i, t: now - (12 - i) * 864e5, h: "27", a: "28", hs: 6, as: 4, ns: 0, ih: [1, 1, 1, 1, 1, 0, 0, 0, 1], ia: [0, 1, 1, 1, 0, 0, 0, 0, 1] }));
const lg = J.lastGames(games, now);
ok("LOCKED #46 the ratings file holds five games and five meetings, newest first", lg.last("27").length === 5 && lg.met("27", "28").length === 5 && lg.last("27")[0][0] === 11 && lg.met("27", "28")[0][0] === 11, [lg.last("27").length, lg.met("27", "28").length]);

/* the settings research rule reads the same five, and its meetings input is the last five only */
const K = await import("../tools/settings-core.mjs");
ok("LOCKED #46 the research/backtest settings try last five only, no wider window", JSON.stringify(K.WIN) === "[5]" && K.CFG.length > 0 && K.CFG.every((c) => c[0] === 5) && K.CFG.every((c) => !/last (?:[6-9]|\d\d)/.test(K.cfgText(c))), [K.WIN, K.CFG.slice(0,3)]);
ok("LOCKED #46 the research rule is the last-5 rule", K.needOf(5) === 3 && K.both60(3, 5, 3)[2] === true && K.both60(2, 5, 5)[2] === false && K.INPUT.includes("meetings, last 5") && !K.INPUT.some((x) => /1\d/.test(x)), K.INPUT);

/* the shared files stand as the other engines have them: one-rule (ice hockey), data quality (football), games used (American football) */
await import("../shared/data-quality.js"); await import("../shared/games-used.js"); await import("../shared/one-rule.js");
{ const S = globalThis.engineRule, D = globalThis.DataQuality, G = globalThis.GamesUsed;
  ok("LOCKED #46 shared one-rule: nothing wider than five, count capped at five, reach stops before a line that does not stand", S.need(6) !== S.need(6) && S.count([9, 9, 9, 9, 9, 9, 9], 5.5, "OVER", 10).used === 5 && S.reach(5.5, (l, up) => up ? l !== 6 : true)[0] === 5.5, [S.need(6), S.count([9, 9, 9, 9, 9, 9, 9], 5.5, "OVER", 10).used]);
  ok("LOCKED #46 data quality: five is full, four is thin, three is too few, a wider ask is capped at five", D.count(5, 1)[0] === "full" && D.count(4, 1)[0] === "thin" && D.count(3, 1)[0] === "insufficient" && D.count(5, 0, 8)[0] === "full" && D.why(["thin", 0]).includes("4 (few)") && page.includes('thin: "4 (few)"'));
  ok("LOCKED #46 games used: the count beside a box is out of five, not ten", G.count({ n: 3, season: 3 }) === "3/5 THIS SEASON" && G.count({ n: 5, season: 5 }) === ""); }

console.log((fail ? "FAIL" : "PASS") + " last-5 strip: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
