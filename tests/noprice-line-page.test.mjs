/* BZ-NOPRICE-LINE-V1 page side: a line that stands closed at every bookmaker, so without a price, is still the market's line: shown and predicted with
   its ids, never given a price, and never played (owner, 31 December 2026: a pick without a price is NO PLAY). The markets come out of worker/book-lines.js; the numbers of the lines and of the teams' games are made up. Nothing leaves the page. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { joinLines } = await import("../worker/book-lines.js");
const NOW = Date.now(), shut = {}, boxes = { 258: [7.5, 8, 8.5, 9, 9.5, 10, 10.5], 276: [4, 4.5, 5], 260: [3.5, 4.5, 5.5], 261: [2.5, 3.5, 4.5], 256: [-2.5, -1.5, 1.5], 251: [null] };
for (const [id, lines] of Object.entries(boxes)) for (const l of lines) shut[id + "|" + (l === null ? "" : l)] = NOW;
const markets = joinLines([{ book: "bangbet", at: NOW, home: "Los Angeles Dodgers", away: "San Diego Padres", p: {}, shut }], { home: "Los Angeles Dodgers", away: "San Diego Padres" }, NOW, true).markets;
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const browser = await chromium.launch(); const page = await browser.newPage();
await page.addInitScript(() => { try { if (!localStorage.getItem("BZ_LEAGUE_TRUST_V1")) localStorage.setItem("BZ_LEAGUE_TRUST_V1", JSON.stringify({ ok: true, leagues: {}, fetchedAt: Date.now() })); } catch (_e) {} }); /* the league records are there, as on a phone that has asked the learner; without them every pick is held (tests/league-hold-page.test.mjs) */
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort());
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForTimeout(2500);
const R = await page.evaluate((markets) => {
  const now = Date.now(), day = 86400e3;
  g_bzNumbers.mlb = { n: 200, first: now - 100 * day, last: now - 2 * day, avgTotal: 8.9, sdTotal: 4.4, avgH1: 5, sdH1: 3.3, avgTeam: 4.45, sdTeam: 3.2, avgTeamH1: 2.5, sdTeamH1: 2.3, sdMargin: 4.5, sdMarginH1: 3.3, homeEdge: 0.1 };
  const games = (pf, pa) => Array.from({ length: 10 }, (_, i) => ({ id: "g" + i, t: now - (i + 1) * 7 * day, home: i % 2 === 0, ns: false, pf: pf + (i % 3) - 1, pa: pa + (i % 2), pf1: Math.round(pf / 2), pa1: Math.round(pa / 2), opp: "o" + i }));
  const ev = { homeTeamName: "Los Angeles Dodgers", awayTeamName: "San Diego Padres" };
  const L5 = bzLinesFromMarkets(markets, "sr:match:71516172", ev);
  const lines = Object.fromEntries(Object.entries(L5).map(([k, v]) => [k, v && { line: v.line, keys: Object.keys(v), ob: v.overBook, ub: v.underBook }]));
  /* one open 258 line among the unopened ones becomes the main line */
  const mixed = markets.concat([{ id: "258", specifier: "total=8.5", status: 0, outcomes: [{ id: "12", isActive: 1, desc: "Over 8.5" }, { id: "13", isActive: 1, desc: "Under 8.5" }] }]);
  const mx = pickMainLine(mixed, "ft", "sr:match:71516172", ev);
  /* no favourite: the middle listed line */
  const bare = [7.5, 8.5, 9.5].map((x) => ({ id: "258", specifier: "total=" + x, status: 2, outcomes: [{ id: "12", isActive: 0, desc: "Over " + x }, { id: "13", isActive: 0, desc: "Under " + x }] }));
  const mid = pickMainLine(bare, "ft", "sr:match:1", ev);
  const noIds = pickMainLine([{ id: "258", specifier: "total=7.5", status: 2, outcomes: [{ desc: "Over 7.5" }, { desc: "Under 7.5" }] }], "ft", "sr:match:1", ev);
  engineRule.setMode("normal");
  const res = bzPredictLegs({ lg: BZ_LEAGUES.mlb, gH: games(6, 3), gA: games(3, 5), ns: false, odds: Object.assign({ verified: true, fetchedAt: now }, L5), h2h: [0, 1, 2].map((i) => ({ eventId: "m" + i, t: now - (i + 1) * 200 * day, home: 7, away: 5, h1Home: 4, h1Away: 2, ft: 12 + i, h1: 6, tth: 7, tta: 5, hcp: 2, ml: 2 })), rating: { t: 11.8, d: 1.5, n: 9, lk: "mlb", trust: { mlb: { t: [0.3, 0.3], d: [0.6, 0.6] }, part: 0 }, open: { mlb: { ft: 1, h1: 1, tth: 1, tta: 1, hcp: 1, ml: 1 } } }, fixture: null, manual: false, learn: false, src: "test" });
  const rows = res.rows.map((p) => ({ mk: p.marketKey, pick: p.pick, line: p.line, mid: p.midLine, side: p.side, why: p.reason, priced: Object.keys(p).some((k) => k !== "priceReceipt" && /odds|price|^ev$/i.test(k)), book: p.book && [p.book.marketId, p.book.specifier, p.book.outcomeId].join("|") }));
  return { lines, mx: mx && { line: mx.line }, mid: mid && mid.line, noIds, bookable: bzLineBookable(L5.ft), rows };
}, markets);
ok("the five markets and the winner chance get a line from closed lines", ["ft", "h1", "tth", "tta", "hcp", "ml"].every((k) => R.lines[k]), JSON.stringify(R.lines));
ok("the middle line of each market is taken: total 9, first five 4.5, team runs 4.5 / 3.5, winner", R.lines.ft.line === 9 && R.lines.h1.line === 4.5 && R.lines.tth.line === 4.5 && R.lines.tta.line === 3.5 && R.lines.ml.line === 0.5, JSON.stringify(R.lines));
ok("handicap main line: home -1.5 kept as margin 1.5 (page convention)", R.lines.hcp.line === 1.5);
ok("a line holds no price field", Object.values(R.lines).every((l) => !l.keys.some((k) => /odds|price|over$|under$/i.test(k))), JSON.stringify(R.lines.ft));
ok("booking ids are the SportyBet ones", R.lines.ft.ob.marketId === "258" && R.lines.ft.ob.specifier === "total=9" && R.lines.ft.ob.outcomeId === "12" && R.lines.ft.ub.outcomeId === "13" && R.lines.hcp.ob.outcomeId === "1714" && R.lines.hcp.ob.specifier === "hcp=-1.5");
ok("a line without a price counts as bookable", R.bookable === true);
ok("an open line wins over lines not opened yet", R.mx && R.mx.line === 8.5, JSON.stringify(R.mx));
ok("no favourite: the middle listed line", R.mid === 8.5, String(R.mid));
ok("outcomes without ids: no line (no line = NO PLAY)", R.noIds === null);
ok("the prediction runs on all five unpriced lines", R.rows.length === 5 && R.rows.every((r) => Number.isFinite(r.line)), JSON.stringify(R.rows));
const ft = R.rows.find((r) => r.mk === "ft"); ok("a line without a price is predicted and never played, and the reason is said", ft.mid === 9 && ft.line === 8.5 && ft.side === "OVER" && ft.pick === "NO PLAY" && /No bookmaker shows a price/.test(ft.why), JSON.stringify(R.rows));
ok("not one of the five is a pick, and no row holds a price but in the receipt the engine keeps for itself", R.rows.every((r) => r.pick === "NO PLAY" && !r.priced), JSON.stringify(R.rows));
ok("no page errors", errors.length === 0, errors.join(" | "));
await browser.close();
console.log("baseball no-price line page tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
