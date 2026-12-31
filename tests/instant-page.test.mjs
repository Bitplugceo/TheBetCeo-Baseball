/* LOCKED #38: A chosen match that is predicted already shows its table at once */
/* Browser regression: nothing on the page waits for anything it does not need. Lines show while the stats are still
   loading, Run pressed early starts by itself once, a saved prediction (NO PLAY included) fills Auto Parlay without a
   request or a new prediction, it is dropped as soon as something it was made from changes, and an automatic pick from the
   worker reaches Auto Parlay with its win chance. Synthetic data only, nothing leaves the page. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import zlib from "node:zlib"; import path from "path"; import { RATING_ID } from "../tools/ratings-core.mjs"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 900))); } };
const DAY = 864e5, DAY_END = Math.ceil((Date.now() + 36e5) / DAY) * DAY - 36e5, KO = Math.min(Date.now() + 2 * 36e5, DAY_END - 5000); /* always today in the page's day (UTC+1), so the league is listed late in the evening too */
const tot = (id, l, fav) => ({ id: String(id), specifier: "total=" + l, status: 0, favourite: fav, outcomes: [{ id: "12", isActive: 1, paid: 1.95, desc: "Over " + l }, { id: "13", isActive: 1, paid: 1.95, desc: "Under " + l }] });
const hcp = (x, fav) => ({ id: "256", specifier: "hcp=" + x, status: 0, favourite: fav, outcomes: [{ id: "1714", isActive: 1, fair: 0.4, desc: "Home (" + x + ")" }, { id: "1715", isActive: 1, fair: 0.6, desc: "Away (" + -x + ")" }] });
const markets = [tot(258, 7.5, 0), tot(258, 8.5, 1), tot(258, 9.5, 0), tot(276, 4.5, 1), tot(260, 4.5, 1), tot(261, 3.5, 1), hcp(-1.5, 1), { id: "251", specifier: "", status: 0, favourite: 1, outcomes: [{ id: "4", isActive: 1, paid: 1.95, desc: "Home", fair: 0.6 }, { id: "5", isActive: 1, paid: 1.95, desc: "Away", fair: 0.4 }] }];
const event = { eventId: "sr:match:900", homeTeamName: "Los Angeles Dodgers", awayTeamName: "San Diego Padres", homeTeamId: "sr:competitor:1", awayTeamId: "sr:competitor:2", estimateStartTime: KO, status: 0, matchStatus: "Not start", markets, lk: "mlb", src: "cloudbet", cbId: "1", checkedAt: Date.now(), espn: { id: "401", home: "12", away: "17" } };
const games = (pf, pa) => Array.from({ length: 10 }, (_, i) => ({ id: "g" + pf + i, t: Date.now() - (i + 1) * 7 * DAY, home: i % 2 === 0, opp: "9", oppName: "X", pf: pf + (i % 3) - 1, pa: pa + (i % 2), pf1: Math.round(pf / 2), pa1: Math.round(pa / 2) }));
const F = require("../shared/bz-formula.js"), last = (pf, pa) => Array.from({ length: 10 }, (_, i) => [500 + pf * 20 + i, Math.floor(Date.now() / 1000) - (i + 1) * 7 * 86400, 9, i % 2 === 0 ? 1 : 0, pf + (i % 3) - 1, pa + (i % 2), Math.round(pf / 2), Math.round(pa / 2)]), all = { ft: 1, h1: 1, tth: 1, tta: 1, hcp: 1, ml: 1 };
const ratings = zlib.gzipSync(JSON.stringify({ v: 1, id: F.ID + "/" + RATING_ID, at: Date.now(), trust: { mlb: { t: [0.3, 0.3], d: [0.6, 0.6] }, part: 0 }, open: { mlb: all }, numbers: { mlb: { n: 200, first: Date.now() - 100 * DAY, last: Date.now() - DAY, avgTotal: 8.9, sdTotal: 4.4, avgH1: 5, sdH1: 3.3, avgTeam: 4.45, sdTeam: 3.2, sdMargin: 4.5, homeEdge: 0.1 } }, games: [[401, Math.floor(KO / 1000), 12, 17, "mlb", 11.4, 2.6, 0, 9, last(6, 3), last(3, 5), [], ["Ace One", "Ace Two"], 0]], past: null }));
let calls = [], slow = 0;
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.addInitScript(() => { try { if (!localStorage.getItem("BZ_LEAGUE_TRUST_V1")) localStorage.setItem("BZ_LEAGUE_TRUST_V1", JSON.stringify({ ok: true, leagues: {}, fetchedAt: Date.now() })); } catch (_e) {} }); /* the league records are there, as on a phone that has asked the learner; without them every pick is held (tests/league-hold-page.test.mjs) */
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.addInitScript(() => { try { localStorage.setItem("BZ_LOCK_TOKEN_V3", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })); } catch (_e) {} });
const json = (r, b, status = 200) => r.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(b) });
await page.route("**/*", async (r) => {
  const u = r.request().url(); if (u.startsWith("file:")) return r.continue();
  const p = new URL(u).pathname; calls.push(p);
  if (p.includes("/lock/v1/")) return json(r, { ok: true, configured: true, valid: true });
  if (/\/list$/.test(p)) return json(r, { bizCode: 10000, data: [{ id: "", key: "mlb", name: "MLB", categoryName: "USA", at: Date.now(), events: [event] }] });
  if (p === "/bz/ratings") { if (slow) await new Promise((s) => setTimeout(s, slow)); return r.fulfill({ status: 200, contentType: "application/gzip", headers: { "access-control-allow-origin": "*" }, body: ratings }); }
  if (p === "/bz/history") { if (slow) await new Promise((s) => setTimeout(s, slow)); return json(r, { ok: true, home: games(6, 3), away: games(3, 5), opponents: {}, numbers: { n: 200, first: Date.now() - 100 * DAY, last: Date.now() - DAY, avgTotal: 8.9, sdTotal: 4.4, avgH1: 5, sdH1: 3.3, avgTeam: 4.45, sdTeam: 3.2, avgTeamH1: 2.5, sdTeamH1: 2.3, sdMargin: 4.5, sdMarginH1: 3.3, homeEdge: 0.1, homeEdgeH1: 0.2 } }); }
  if (p === "/bz/h2h") { if (slow) await new Promise((s) => setTimeout(s, slow)); return json(r, { ok: true, meetings: [] }); }
  return r.abort();
});
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForFunction(() => window.TTAutoParlay && typeof bzRequestRun === "function", { timeout: 40000 }); await page.waitForTimeout(1500);

/* 1. lines at once, stats still loading, Run queued */
slow = 2500; calls = [];
const A = await page.evaluate(async () => {
  engineRule.setMode("normal");
  window.__runs = 0; const real = runEngine; runEngine = function () { window.__runs++; window.__hist = !!(AppState.hist && AppState.hist.gH.length); return real.apply(this, arguments); };
  const ls = document.getElementById("leagueSelect"); ls.value = "mlb"; clearInputs();
  AppState.fixtures = bzSportyListRows(await sportyTT("list?league=mlb", 1, 9000), curLeague()).filter((f) => f.start > Date.now());
  const s = document.getElementById("fixtureSelect"); s.innerHTML = '<option value="">-</option><option value="0">KC</option>'; s.value = "0";
  const t0 = performance.now(); onFixtureSelect();
  while (!document.getElementById(BZ_LINE_IDS.ft[0]).value && performance.now() - t0 < 4000) await new Promise((r) => setTimeout(r, 20));
  const line = document.getElementById(BZ_LINE_IDS.ft[0]).value, lineMs = performance.now() - t0;
  const p = [bzRequestRun(), bzRequestRun(), bzRequestRun()], early = window.__runs;
  const done = await Promise.all(p);
  return { n: AppState.fixtures.length, line, lineMs, early, runs: window.__runs, done, hist: window.__hist, text: document.getElementById("results").textContent };
});
ok("the line is on screen while the stats still load", A.line === "8.5" && A.lineMs < 1500, A);
ok("Run pressed early is remembered, not refused", A.early === 0 && A.runs === 1 && A.hist === true, A);
ok("only the last press runs", JSON.stringify(A.done) === "[false,false,true]", A.done);
ok("the result is on screen", /Home Team Runs/.test(A.text) && !/Predicting as soon/.test(A.text), A.text);

/* 2. Auto Parlay: first a prediction, then the saved one */
slow = 0; calls = [];
const G = `(() => { const f = AppState.fixtures[0]; return { key: "k", value: f.eventId, sportyBetIds: f.sportyBetIds, bookEventId: f.bookEventId, home: f.home, away: f.away, eventDate: f.start, dayKey: TTAutoParlay._t.dayKeyOf(new Date(f.start + 3600000).getUTCDate() === new Date(Date.now() + 3600000).getUTCDate() ? 0 : 1), league: "mlb", espnId: f.espnId, homeEspn: f.homeEspn, awayEspn: f.awayEspn, status: "pending", verifiedEvent: f.verifiedEvent, marketCheckedAt: f.marketCheckedAt, eligible: true }; })()`;
const one = (prep) => page.evaluate(async ({ G, prep }) => {
  const T = TTAutoParlay._t; T.ctx.want = true; if (prep) (0, eval)(prep);
  const g = (0, eval)(G); await T.predictOne(g);
  return { status: g.status, src: g.src || "", err: g.err, legs: (g.marketResults || []).map((x) => ({ mk: x.mk, pick: x.pick, line: x.line, grade: x.grade, p: x.pSide, book: !!x.book, no: x.no, odds: Object.keys(x).some((k) => /odds|price/i.test(k)) })), alts: (g.alts || []).length };
}, { G, prep });
const reads = () => calls.filter((p) => p === "/bz/history" || p === "/bz/h2h" || /event$/.test(p)).length;
const wipe = "g_tracker.picks.length = 0; ";
const first = await one(wipe + "bzSavedMap(); g_bzSaved = {}; localStorage.removeItem(BZ_SAVED_KEY)");
ok("without a saved prediction the match is predicted", first.status === "play" && first.src === "" && first.legs.length === 5, first);
ok("no price in any leg", first.legs.every((l) => !l.odds), first.legs);
calls = [];
const again = await one(wipe);
ok("the second time it comes from the saved prediction, without a request", again.src === "tracked" && again.status === "play" && reads() === 0, { again, calls });
const cmp = (r) => JSON.stringify(r.legs.map((l) => [l.mk, l.pick, l.line, l.pick === "NO PLAY" ? "" : l.grade]).sort());
ok("same picks, lines and grades as the prediction itself (NO PLAY included)", cmp(first) === cmp(again) && again.legs.some((l) => l.pick === "NO PLAY"), [first.legs, again.legs]);
const saved = await page.evaluate(() => JSON.stringify(bzSavedMap()));
const restore = "g_bzSaved = " + saved + "; " + wipe;
const np = await one(restore + "Object.values(g_bzSaved).forEach((x) => { x.fin = Object.assign({}, x.fin, { pick: false, grade: '', why: 'Below threshold' }); })");
ok("a match that is all NO PLAY is not predicted again either", np.src === "tracked" && np.status === "noplay" && np.alts === 0, np);

/* 3. anything it was made from changed: predicted again */
const used = (prep) => page.evaluate(({ restore, prep }) => { (0, eval)(restore); (0, eval)(prep || "0"); const f = AppState.fixtures[0], r = bzSavedRowsFor(f, bzLinesFromMarkets(f.markets, f.eventId, f.verifiedEvent.ev), BZ_LEAGUES.mlb); return !!r; }, { restore, prep });
ok("unchanged: used", await used() === true);
ok("main line moved: not used", await used("g_bzSaved['sr:match:900|ft'].line = 9.5") === false);
ok("other mode: not used", await used("Object.values(g_bzSaved).forEach((x) => { x.mode = 'another-rule'; })") === false);
ok("other model version: not used", await used("g_bzSaved['sr:match:900|h1'].mv = 'old'") === false);
ok("minimum edge changed: not used", await used("g_bzSaved['sr:match:900|ft'].thr += 0.5") === false);
ok("league pause changed: not used", await used("g_bzSaved['sr:match:900|ft'].fin.why = 'LEAGUE PAUSED: x'") === false);
ok("a pick saved without its price: not used", await used("Object.assign(g_bzSaved['sr:match:900|ft'].fin, { pick: true, grade: 'B', paid: undefined })") === false);
ok("with its price: used", await used("Object.assign(g_bzSaved['sr:match:900|ft'].fin, { pick: true, grade: 'B', paid: 1.95 })") === true);
ok("a price that does not pay for its chance any more: not used", await used("Object.assign(g_bzSaved['sr:match:900|ft'].fin, { pick: true, grade: 'B', paid: 1.95, p: 0.4 })") === false);
ok("too old: not used", await used("Object.values(g_bzSaved).forEach((x) => { x.at = Date.now() - BZ_SAVED_MAX_AGE_MS - 1; })") === false);
ok("one listed market without a saved prediction: not used", await used("delete g_bzSaved['sr:match:900|hcp']") === false);

/* 4. an automatic pick from the worker carries its win chance and fills Auto Parlay */
calls = [];
const W = await one(wipe + "g_bzSaved = {}; localStorage.removeItem(BZ_SAVED_KEY); g_tracker.picks.push({ signature: 'sr:match:900|tth', eventId: 'sr:match:900', eventDate: AppState.fixtures[0].start, createdAt: Date.now(), marketKey: 'tth', side: 'OVER', pick: 'OVER 4.5', line: 4.5, grade: 'A', prob: 0.66, edge: 4, autoPick: true, src: 'shadow', resultStatus: 'pending' })");
ok("a worker pick fills the table with its win chance, without a request", W.src === "tracked" && W.status === "play" && W.legs[0].p === 0.66 && reads() === 0, W);

/* 5. grade C is tracked only when C is the chosen lowest grade */
const cAt = async (min) => { await one("TTAutoParlay._state().cfg.minGrade = '" + min + "'; " + restore + "Object.values(g_bzSaved).forEach((x) => { if (x.fin.pick) x.fin.grade = 'C'; })"); return page.evaluate(() => { const n = g_tracker.picks.length; TTAutoParlay._state().cfg.minGrade = "B"; return n; }); };
const cB = await cAt("B"), cC = await cAt("C");
ok("grade C is tracked only when C is the chosen lowest grade", cB === 0 && cC > 0, { cB, cC });
/* found on 30 Dec 2026 (owner: "choosing a match that is predicted already must show its table at once, as if Run was pressed; Run reads only the new lines"): the table came only after Run */
calls = []; const V = await page.evaluate(async (saved) => {
  const wait = async (f) => { for (let i = 0; i < 300 && !f(); i++) await new Promise((r) => setTimeout(r, 20)); return !!f(); }, t = document.getElementById("results"), s = document.getElementById("fixtureSelect"), sent = [], learn = window.bzPredictLegs || bzPredictLegs;
  bzPredictLegs = function (o) { sent.push(o.learn); return learn.apply(this, arguments); }; g_bzSaved = JSON.parse(saved); g_tracker.picks.length = 0; t.style.display = "none"; t.innerHTML = "";
  const choose = async () => { s.value = ""; await onFixtureSelect(); t.style.display = "none"; t.innerHTML = ""; s.value = "0"; const load = onFixtureSelect(); const early = await wait(() => t.rows.length > 4); await load; await new Promise((r) => setTimeout(r, 400)); return early && t.style.display === "table" && t.rows.length > 4; };
  const shown = await choose(), picks = g_tracker.picks.length, learnt = sent.slice(), odds = AppState.odds; odds.fetchedAt = Date.now() - 9e4; let read = 0; const real = fetchLines; fetchLines = async function (f) { if (f) read++; };
  document.getElementById("runBtn").click(); await new Promise((r) => setTimeout(r, 500)); const after = g_tracker.picks.length, learnt2 = sent.slice(learnt.length); fetchLines = real;
  g_bzSaved = {}; g_tracker.picks.length = 0; s.value = ""; await onFixtureSelect(); t.style.display = "none"; t.innerHTML = ""; s.value = "0"; await onFixtureSelect(); await new Promise((r) => setTimeout(r, 400)); const none = t.style.display;
  bzPredictLegs = learn; return { shown, picks, learnt, read, after, learnt2, none, plays: JSON.parse(saved) && Object.values(JSON.parse(saved)).filter((q) => q.fin && q.fin.pick).length };
}, saved);
ok("a chosen match that is predicted already shows its table by itself; nothing is saved and nothing learnt from it", V.shown && V.picks === 0 && V.learnt.every((q) => q === false), V);
ok("Run reads the lines of now, saves the picks and lets the learner see them", V.read === 1 && V.after > 0 && V.learnt2.includes(true), V);
ok("a match without a prediction waits for Run", V.none === "none", V);
ok("no page errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
console.log((fail ? "FAIL" : "PASS") + " baseball instant page: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
