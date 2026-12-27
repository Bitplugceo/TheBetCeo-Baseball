/* LOCKED NOTE #1012 (LOCKED #1012): issue 791, LOCKED NOTE #1023 (LOCKED #1023): issue 920, LOCKED NOTE #1048 (LOCKED #1048): issue 1425, LOCKED NOTE #1076 (LOCKED #1076): issue 2042, LOCKED NOTE #1090 (LOCKED #1090): issue 2314. Fixed for good, see LOCKED-NOTES.md. */
/* LOCK-RANK-V1 on the Baseball page: the real renderRows with the shared lock module and a synthetic tracker
   history. Synthetic numbers only; nothing leaves the page. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const browser = await chromium.launch(); const page = await browser.newPage();
await page.addInitScript(() => { try { if (!localStorage.getItem("BZ_LEAGUE_TRUST_V1")) localStorage.setItem("BZ_LEAGUE_TRUST_V1", JSON.stringify({ ok: true, leagues: {}, fetchedAt: Date.now() })); } catch (_e) {} }); /* the league records are there, as on a phone that has asked the learner; without them every pick is held (tests/league-hold-page.test.mjs) */
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort());
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForTimeout(2500);
const R = await page.evaluate(() => {
  const now = Date.now(), day = 86400e3;
  g_bzNumbers.mlb = { n: 200, first: now - 100 * day, last: now - 2 * day, avgTotal: 8.9, sdTotal: 4.4, avgH1: 5, sdH1: 3.3, avgTeam: 4.45, sdTeam: 3.2, avgTeamH1: 2.5, sdTeamH1: 2.3, sdMargin: 4.5, sdMarginH1: 3.3, homeEdge: 0.1, homeEdgeH1: 0.2, league: "USA - MLB", key: "mlb" };
  const games = (pf, pa) => Array.from({ length: 10 }, (_, i) => ({ id: "g" + i, t: now - (i + 1) * 7 * day, home: i % 2 === 0, ns: false, pf: pf + (i % 3) - 1, pa: pa + (i % 2), pf1: Math.round(pf / 2), pa1: Math.round(pa / 2), oppPF: 4, oppPA: 4, oppPF1: 2, oppPA1: 2 }));
  const gH = games(6, 3), gA = games(3, 5);
  const tot = (id, ln, o, u) => ({ id, specifier: "total=" + ln, status: 0, outcomes: [{ id: "12", desc: "Over " + ln, odds: String(o), fair: u / (o + u), isActive: 1 }, { id: "13", desc: "Under " + ln, odds: String(u), fair: o / (o + u), isActive: 1 }] });
  const hcp = (x, h, a) => ({ id: 256, specifier: "hcp=" + x, status: 0, outcomes: [{ id: "1714", desc: "Home (" + x + ")", odds: String(h), fair: a / (h + a), isActive: 1 }, { id: "1715", desc: "Away (" + (-x) + ")", odds: String(a), fair: h / (h + a), isActive: 1 }] });
  const markets = [tot(258, 8.5, 1.9, 1.9), tot(258, 9.5, 2.2, 1.65), tot(276, 4.5, 1.88, 1.92), tot(260, 4.5, 1.9, 1.9), tot(261, 3.5, 1.9, 1.9), hcp(-1.5, 2.1, 1.75), hcp(-2.5, 2.8, 1.4)];
  const ev = { homeTeamName: "Home FC", awayTeamName: "Away FC" };
  const L5 = bzLinesFromMarkets(markets, "sr:match:900", ev);
  const odds = Object.assign({ verified: true, fetchedAt: now }, L5);
  const h2h = [0, 1, 2].map((i) => ({ eventId: "m" + i, t: now - (i + 1) * 200 * day, home: 6, away: 2, h1Home: 3, h1Away: 1, ft: 8 + i, h1: 4, tth: 6, tta: 2, hcp: 4, ml: 4 }));
  const res = bzPredictLegs({ lg: BZ_LEAGUES.mlb, gH, gA, ns: false, odds, h2h, rating: { t: 11, d: 3.3, n: 9, lk: "mlb", trust: { mlb: { t: [0.3, 0.3], d: [0.6, 0.6] }, part: 0 }, open: { mlb: { ft: 1, h1: 1, tth: 1, tta: 1, hcp: 1, ml: 1 } } }, fixture: null, manual: false, learn: false, src: "test" });
  const play = res.rows.find((p) => p.pick !== "NO PLAY");
  if (!play) return { err: "no play produced" };
  const mk = (key, pS) => Object.assign({}, play, { marketKey: key, pSide: pS, grade: "C", odds: 1.9, oddsUsed: 1.9 });
  const none = { pick: "NO PLAY", side: "", reason: "made up" }, run = (hist, rows0) => {
    g_tracker.picks = hist; window.LockRankV1.resetCache();
    const rows = rows0 || [mk("ft", 0.6), mk("h1", 0.56)];
    const table = document.getElementById("results"); table.style.display = "table"; table.innerHTML = "";
    renderRows(table, rows, BZ_LEAGUES.mlb, "Home FC", "Away FC", leagueStats(BZ_LEAGUES.mlb));
    return { locks: rows.map((p) => [p.marketKey, !!p.isLock, !!p.lockOld, !!p.lockNew, p.lockRule]), text: table.textContent, was: rows.map((p) => p.pick), cells: [...table.rows].filter((r) => r.querySelector("td")).map((r) => { const c = r.cells, l = c[4].querySelector(".lock"); return [c[4].querySelector("span").textContent.replace(/\s+/g, " ").trim(), c[3].textContent.trim(), !!l && l.textContent === "🔒" && getComputedStyle(l).display !== "none"]; }) };
  };
  const a = run([]);
  const hist = [];
  for (let g = 0; g < 400; g++) {
    const t = now - (500 - g) * day;
    hist.push({ signature: "e" + g + "|ft", eventId: "e" + g, leagueKey: "mlb", mv: BZ_MODEL_VERSION, marketKey: "ft", prob: 0.6, odds: 1.9, grade: "C", eventDate: t, resultStatus: g % 10 < 4 ? "win" : "loss" });
    hist.push({ signature: "e" + g + "|h1", eventId: "e" + g, leagueKey: "mlb", mv: BZ_MODEL_VERSION, marketKey: "h1", prob: 0.56, odds: 1.9, grade: "C", eventDate: t, resultStatus: g % 10 < 7 ? "win" : "loss" });
  }
  const b = run(hist), old = run(hist.map((x) => Object.assign({}, x, { mv: "bz-model-2026-12-21-v1" })));
  const wins = Array.from({ length: 400 }, (_, g) => Object.assign({}, hist[2 * g], { signature: "e" + g + "|tth", marketKey: "tth", prob: 0.9, resultStatus: "win" })), three = () => [Object.assign(mk("ft", 0.56), { edge: 9, grade: "B" }), Object.assign(mk("h1", 0.6), { edge: 1 }), Object.assign(mk("tth", 0.9), none)], c = run([], three()), d = run(hist.concat(wins), three()), e = run([], [Object.assign(mk("ft", 0.8), none)]);
  g_tracker.picks = [];
  return { a, b, old, c, d, e };
});
await browser.close();
if (R.err) { console.log("  FAIL " + R.err); process.exit(1); }
ok("no history: the current rule's lock (highest win chance)", JSON.stringify(R.a.locks[0]) === JSON.stringify(["ft", true, true, true, "current"]), JSON.stringify(R.a.locks));
ok("no history: one lock", R.a.locks.filter((x) => x[1]).length === 1);
ok("no history: the why list names the current rule", /Chosen by the current rule/.test(R.a.text));
ok("losing market history: the evidence rule takes the lock", R.b.locks[1][1] === true && R.b.locks[1][4] === "evidence", JSON.stringify(R.b.locks));
ok("the picks of an older formula do not count for the lock", JSON.stringify(R.old.locks) === JSON.stringify(R.a.locks), JSON.stringify(R.old.locks));
ok("the current rule's choice is still recorded", R.b.locks[0][2] === true && R.b.locks[0][1] === false);
ok("the why list names the evidence rule", /Chosen by the evidence rule/.test(R.b.text));
/* weak tests of the list, part 39 */
{ const J = JSON.stringify, two = (l) => J(l.map((x) => x.slice(1)));
  ok("#791 all four marks of both rows, without a history and with one", two(R.a.locks) === '[[true,true,true,"current"],[false,false,false,"current"]]' && two(R.b.locks) === '[[false,true,false,"evidence"],[true,false,true,"evidence"]]', J([R.a.locks, R.b.locks]));
  ok("#920 the lock sign stands on the screen, only at the chosen row", J(R.a.cells.map((c) => c[2])) === "[true,false]" && J(R.b.cells.map((c) => c[2])) === "[false,true]" && R.a.cells[0][0].endsWith(" 🔒") && !R.a.cells[1][0].includes("🔒"), J([R.a.cells, R.b.cells]));
  ok("#1425 the highest win chance is the lock, not the biggest edge or the best grade", two(R.c.locks) === '[[false,false,false,"current"],[true,true,true,"current"],[false,false,false,null]]' && J(R.c.cells.map((c) => c[2])) === "[false,true,false]", J(R.c.locks));
  ok("#2042 a NO PLAY never gets the lock, however high its number and however well its market did", R.d.locks[2][1] === false && R.d.locks[2][3] === false && R.d.locks.filter((x) => x[1]).length === 1 && R.d.cells[2][2] === false && !R.e.locks[0][1] && !R.e.cells[0][2] && !/Chosen by/.test(R.e.text), J([R.d.locks, R.e.locks]));
  ok("#2314 the screen shows the pick and the grade of each row itself", R.c.cells.every((c, i) => { const no = R.c.was[i] === "NO PLAY", n = (/[\d.]+/.exec(R.c.was[i]) || [""])[0]; return no ? /^NO PLAY/.test(c[0]) && c[1] === "NaN" : c[0].includes(n) && n !== "" && c[1] === ["B", "C"][i]; }), J([R.c.was, R.c.cells])); }
ok("no page errors", errors.length === 0, errors.join(" | "));
console.log("Baseball lock-rank page tests: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
