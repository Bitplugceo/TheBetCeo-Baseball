/* BZ-PREDICT-V1 page side: the five markets and the winner chance the formula reads (258 total, 276 first five innings, 260 / 261 team runs, 256 run line, 251 winner) parsed from
   SportyBet market shapes, predicted through the one shared path (bzPredictLegs) and shown in the results table.
   Synthetic numbers only; nothing leaves the page. */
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
  const tot = (id, ln, o, u) => ({ id, specifier: "total=" + ln, status: 0, outcomes: [{ id: "12", desc: "Over " + ln, paid: o, fair: u / (o + u), isActive: 1 }, { id: "13", desc: "Under " + ln, paid: u, fair: o / (o + u), isActive: 1 }] });
  const hcp = (x, h, a) => ({ id: 256, specifier: "hcp=" + x, status: 0, outcomes: [{ id: "1714", desc: "Home (" + x + ")", paid: h, fair: a / (h + a), isActive: 1 }, { id: "1715", desc: "Away (" + (-x) + ")", paid: a, fair: h / (h + a), isActive: 1 }] });
  const markets = [tot(258, 8.5, 1.9, 1.9), tot(258, 11.5, 2.2, 1.65), tot(276, 4.5, 1.88, 1.92), tot(260, 4.5, 1.9, 1.9), tot(261, 3.5, 1.9, 1.9), hcp(-1.5, 2.1, 1.75), hcp(-2.5, 2.8, 1.4), { id: 251, specifier: "", status: 0, outcomes: [{ id: "4", desc: "Home", paid: 1.6, fair: 0.6, isActive: 1 }, { id: "5", desc: "Away", paid: 2.4, fair: 0.4, isActive: 1 }] }];
  const ev = { homeTeamName: "Home FC", awayTeamName: "Away FC" };
  const L5 = bzLinesFromMarkets(markets, "sr:match:900", ev);
  const odds = Object.assign({ verified: true, fetchedAt: now }, L5);
  const h2h = [0, 1, 2].map((i) => ({ eventId: "m" + i, t: now - (i + 1) * 200 * day, home: 6, away: 2, h1Home: 3, h1Away: 1, ft: 8 + i, h1: 4, tth: 6, tta: 2, hcp: 4, ml: 4 }));
  const res = bzPredictLegs({ lg: BZ_LEAGUES.mlb, gH, gA, ns: false, odds, h2h, rating: { t: 8.9, d: 3.7, n: 9, lk: "mlb", trust: { mlb: { t: [0.3, 0.3], d: [0.6, 0.6] }, part: 0 }, open: { mlb: { ft: 1, h1: 1, tth: 1, tta: 1, hcp: 1, ml: 1 } } }, fixture: null, manual: false, learn: false, src: "test" });
  const short = res.rows.map((p) => ({ mk: p.marketKey, pick: p.pick, side: p.side, line: p.line, proj: p.proj, edge: p.edge, grade: p.grade, priced: Object.keys(p).filter((k) => k !== "priceReceipt" && /odds|price|^ev$/i.test(k)), mid: p.midLine, book: p.book && [p.book.marketId, p.book.specifier, p.book.outcomeId].join("|"), reason: p.pick === "NO PLAY" ? p.reason : "" }));
  const lines = Object.fromEntries(Object.entries(L5).map(([k, v]) => [k, v && v.line]));
  const hh = window.__bzEngineBridge.h2hEvidence(h2h, "hcp", "OVER", 1.5);
  const hhT = window.__bzEngineBridge.h2hEvidence(h2h, "ft", "UNDER", 8.5);
  /* the home Run renders the five rows */
  const table = document.getElementById("results"); table.style.display = "table"; table.innerHTML = "";
  renderRows(table, res.rows.map((p) => Object.assign({}, p)), BZ_LEAGUES.mlb, "Home FC", "Away FC", leagueStats(BZ_LEAGUES.mlb));
  const cut = Object.assign({}, odds); delete cut.ml; const margin = (o) => computeModel("mlb", { t: 8.9, d: 3.7, n: 9, lk: "mlb", trust: { mlb: { t: [0.3, 0.3], d: [0.6, 0.6] }, part: 0 } }, o, now + 36e5);
  const num = (m) => (m && Number.isFinite(m.d) ? m.d : NaN);
  return { withWin: num(margin(odds)), noWin: num(margin(cut)), lines, short, why: res.why, hh: hh.status + " " + hh.support + "/" + hh.n, hhT: hhT.status + " " + hhT.support + "/" + hhT.n, tableRows: table.querySelectorAll("tr").length, tableText: table.textContent };
});
console.log(JSON.stringify(R.short));
ok("all six SportyBet lines parsed (hcp as home margin, the winner as margin 0.5)", R.lines.ft === 8.5 && R.lines.h1 === 4.5 && R.lines.tth === 4.5 && R.lines.tta === 3.5 && R.lines.hcp === 1.5 && R.lines.ml === 0.5, JSON.stringify(R.lines));
ok("one row per market, none for the winner", R.short.length === 5 && ["ft", "h1", "tth", "tta", "hcp"].every((k) => R.short.some((x) => x.mk === k)));
const by = Object.fromEntries(R.short.map((x) => [x.mk, x]));
ok("strong home attack: home team total is OVER", by.tth.pick.startsWith("OVER"), JSON.stringify(by.tth));
ok("weak away attack: away team total is UNDER", by.tta.pick.startsWith("UNDER"), JSON.stringify(by.tta));
ok("home far better: handicap picks HOME", /^HOME [+-]\d/.test(by.hcp.pick) && by.hcp.side === "OVER" && /^256\|hcp=-?\d+(\.\d+)?\|1714$/.test(by.hcp.book || ""), JSON.stringify(by.hcp));
ok("the winner is read as a line, never predicted; without it the expected margin is another one", !by.ml && Math.abs(R.withWin - R.noWin) > 0.05, [R.withWin, R.noWin]);
ok("played picks carry an exact SportyBet selection, and no row holds a price but in the receipt the engine keeps for itself", R.short.filter((x) => x.pick !== "NO PLAY").every((x) => x.book) && R.short.every((x) => !x.priced.length));
ok("same-market H2H on the home margin", R.hh === "PASS 3/3" && R.hhT === "FAIL 1/3", R.hh + " / " + R.hhT);
ok("results table shows the five markets and no winner", R.tableRows >= 5 && /Home Team Runs/.test(R.tableText) && /Run Line/.test(R.tableText) && !/Winner/.test(R.tableText), R.tableText);
ok("no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
console.log((fail ? "FAIL" : "PASS") + " bz-page: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
