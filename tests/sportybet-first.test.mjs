/* LOCKED #48 LOCKED #50 SportyBet catalogue check (owner, 2 Jan 2027): SportyBet lines only;
   cached SportyBet catalogue at market level; unlisted/stale/absent = NO PLAY that market only. */
import fs from "node:fs";
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " | " + JSON.stringify(x).slice(0, 300))); } };
let src = ""; try { src = fs.readFileSync(new URL("../parts/08-engine/04-sportybet-first.js", import.meta.url), "utf8"); } catch (_e) {}
const S = src ? new Function("BZ_MARKET_OF_ID", "bzSpecLine", src + ";return BZ_SPORTY_FIRST;")({ 258: "ft", 276: "h1", 260: "tth", 261: "tta", 256: "hcp", 251: "ml" },
  (mk, spec) => { const sp = String(spec || ""); if (mk === "ml") return 0.5; const m = sp.match(mk === "hcp" ? /hcp=([+-]?[\d.]+)/ : /total=([\d.]+)/); return m ? (mk === "hcp" ? -Number(m[1]) : Number(m[1])) : NaN; }) : null;
/* SportyBet lists total 8.5 + winner; run line  -1.5 and team total come only from other books */
const markets = [
  { id: 258, specifier: "total=8.5", sporty: true, book: "sportybet" },
  { id: 258, specifier: "total=9.5", book: "bangbet" },
  { id: 256, specifier: "hcp=1.5", book: "bangbet" },
  { id: 260, specifier: "total=4.5", book: "bangbet" },
  { id: 251, specifier: "", sporty: true, book: "sportybet" }];
const cat = S && S.catalogue(markets, 1000000);
ok("catalogue records SportyBet-listed markets only", cat && cat.known && cat.offered("ft", 9.5) && !cat.offered("hcp", -1.5) && cat.exact === false, cat && [...cat.markets]);
ok("winner never playable (locked #3)", cat && !S.playableKey("ml") && S.playableKey("ft"));
const rows = [
  { marketKey: "hcp", side: "OVER", line: -1.5, pick: "HOME -1.5", grade: "A", paid: 1.9, book: {}, reason: "x." },
  { marketKey: "ft", side: "OVER", line: 8.5, pick: "OVER 8.5", grade: "A", reason: "x." },
  { marketKey: "tth", side: "OVER", line: 4.5, pick: "OVER 4.5", grade: "B", reason: "x." }];
if (S) S.filterRows(rows, cat, { now: 1000000 });
ok("non-listed market NO PLAY only, book cleared, plain reason", rows[0].pick === "NO PLAY" && rows[0].book === null && /does not list this market/.test(rows[0].reason) && rows[0].bookable === false, rows[0]);
ok("listed market stays playable", rows[1].pick === "OVER 8.5" && rows[1].bookable === true && /SportyBet catalogue main line/.test(rows[1].bookableLabel), rows[1]);
ok("other non-listed market NO PLAY, game not blocked", rows[2].pick === "NO PLAY" && rows[1].pick !== "NO PLAY", rows[2]);
ok("fill only inside listed market", S && S.fillAllowed(cat, "ft") && !S.fillAllowed(cat, "hcp"));
ok("unknown catalogue invents nothing", S && !S.catalogue([{ id: 258, specifier: "total=8.5" }], 1).known);
/* stale catalogue + limit: NO PLAY, never guess the list */
const stale = [{ marketKey: "ft", side: "OVER", line: 8.5, pick: "OVER 8.5", grade: "A", reason: "x." }];
if (S) S.filterRows(stale, cat, { now: 1000000 + 91 * 60000 });
ok("stale SportyBet list NO PLAY that market", stale[0].pick === "NO PLAY" && /not verified|too old|stale/i.test(stale[0].reason), stale[0]);
/* market-level catalogue from ownIds (auto-parlay getLines) */
const cat2 = S && S.catalogueFromOwnIds(["258"], 1000000);
ok("ownIds catalogue: listed market only", cat2 && cat2.known && cat2.offered("ft", 9.5) && !cat2.offered("hcp", -1.5));
/* guard: cache, budget, spacing, backoff */
const g = S && S.guard({ dailyCap: 3, spacingMs: 60000, ttlMs: 240000 });
ok("fresh cache reused, no call", g && !g.shouldCall(100000, 50000).call);
ok("stale cache allows one call", g && g.shouldCall(400000, 50000).call);
if (g) { g.recordCall(400000); g.recordCall(460000); g.recordCall(520000); }
ok("daily budget stops calls", g && g.shouldCall(900000, 50000).why === "budget");
const g2 = S && S.guard({});
if (g2) { g2.recordCall(0); g2.recordRefusal(1000); }
ok("refusal backoff stops calling", g2 && g2.shouldCall(120000, 0).why === "backoff" && g2.shouldCall(4000000, 0).call);
/* wiring present */
const read = (p) => { try { return fs.readFileSync(new URL("../" + p, import.meta.url), "utf8"); } catch (_e) { return ""; } };
ok("run-engine passes catalogue", /sportyCat/.test(read("parts/09-predict/04-run-engine.js")));
ok("predict-core passes catalogue", /sportyCat/.test(read("parts/14-auto-parlay/08-predict-core.js")));
ok("predict-legs filters rows", /BZ_SPORTY_FIRST\.filterRows/.test(read("parts/08-engine/03-predict-legs-02.js")));
ok("part named in ORDER", /04-sportybet-first\.js/.test(read("parts/ORDER-index.html")));
/* LOCKED #1 LOCKED #42 LOCKED #43 LOCKED #57 SportyBet booking direct, catalogue IDs, odds display only */
{
const { createRequire } = await import("node:module"); const need = createRequire(import.meta.url);
const read = (f) => { try { return fs.readFileSync(new URL("../" + f, import.meta.url), "utf8"); } catch (_e) { return ""; } };
const { cleanSelections, bookReason, MAX_BOOK_SELECTIONS } = await import("../worker/book.js");
ok("one code holds at most 50", MAX_BOOK_SELECTIONS === 50);
const good = cleanSelections([{ eventId: "sr:match:123", marketId: "258", specifier: "total=8.5", outcomeId: "12" }]);
ok("catalogue IDs accepted as the selection", good.selections && good.selections[0].marketId === "258" && !("odds" in good.selections[0]), good);
ok("winner market never booked", !!cleanSelections([{ eventId: "sr:match:123", marketId: "251", specifier: "", outcomeId: "4" }]).error);
ok("51 legs refused", !!cleanSelections(Array.from({ length: 51 }, (_, i) => ({ eventId: "sr:match:" + (100 + i), marketId: "258", specifier: "total=8.5", outcomeId: "12" }))).error);
ok("same game and market twice refused", !!cleanSelections([
  { eventId: "sr:match:123", marketId: "258", specifier: "total=8.5", outcomeId: "12" },
  { eventId: "sr:match:123", marketId: "258", specifier: "total=9.5", outcomeId: "13" }]).error);
ok("rate limit is no refused selection", bookReason(19411, "Rate limit exceeded") === "rate_limited");

const { linesOnly } = await import("../worker/legacy.js");
const cat = linesOnly([
  { id: "251", specifier: "", outcomes: [{ id: "4", odds: 1.8 }, { id: "5", odds: 2.0 }] },
  { id: "258", specifier: "total=7.5", outcomes: [{ id: "12", odds: 2.6, probability: 0.4, paid: 2.6 }, { id: "13", odds: 1.45 }] },
  { id: "258", specifier: "total=8.5", outcomes: [{ id: "12", odds: 1.91 }, { id: "13", odds: 1.91 }] },
  { id: "258", specifier: "total=9.5", outcomes: [{ id: "12", odds: 1.45 }, { id: "13", odds: 2.6 }] },
]);
ok("winner never read from catalogue", cat.every((m) => m.id !== "251"), cat.map((m) => m.id));
ok("main line is the balanced catalogue line", cat.filter((m) => Number(m.favourite) === 1).map((m) => m.specifier).join() === "total=8.5", cat);
ok("odds kept for display, fair chance stripped", cat[0].outcomes[0].odds === 2.6 && !("probability" in cat[0].outcomes[0]) && !("paid" in cat[0].outcomes[0]), cat[0]);
ok("catalogue markets marked SportyBet", cat.every((m) => m.book === "sportybet" && m.sporty === true));

const Slip = need("../shared/slip-book.js");
ok("slip limit 50", Slip.LIMIT === 50);
{ /* a refused leg moves only to the main line of now, never an alternate */
  const game = { home: "A", away: "B", best: { marketKey: "ft", side: "OVER", pick: "OVER 8.5", line: 8.5, projection: 10.5, reach: [11, 6], book: { eventId: "sr:match:1", marketId: "258", specifier: "total=8.5", outcomeId: "12" } } };
  const rows = [7.5, 8.5, 9.5].map((l) => ({ id: "258", specifier: "total=" + l, status: 0, favourite: l === 9.5 ? 1 : 0,
    outcomes: [{ id: "12", odds: l === 9.5 ? 1.91 : 1.5 }, { id: "13", odds: l === 9.5 ? 1.91 : 2.5 }] }));
  const others = Slip.others(game, rows, (x, r) => ({ game: x, book: r.book }));
  ok("moved leg goes to main line only", others.length === 1 && others[0].book.specifier === "total=9.5", others);
  let sent = [];
  const r = await Slip.run([{ game, book: game.best.book, sure: true, others: () => others }], {
    name: () => "A vs B", sure: (v) => v.sure === true, others: (v) => typeof v.others === "function" ? v.others() : [],
    send: async (part) => { sent.push(part.map((v) => v.book.specifier)); if (part[0].book.specifier === "total=8.5") { const e = new Error("refused"); e.refused = true; throw e; } return "CODE57"; },
  });
  ok("refused leg booked on main line, code returned", r.code === "CODE57" && r.legs[0].book.specifier === "total=9.5" && sent.length >= 2, [r.code, sent]);
}

const page = read("index.html");
ok("page books SportyBet directly; Bangbet only on double tap (LOCKED #58)", /Book on SportyBet/.test(page) && /\/sporty\/book/.test(page) && /BangBook/.test(page) && /double-tap the same button to book on Bangbet instead/.test(page));
ok("odds shown display only on slip", /Odds are display only/.test(page) && /displayOdds/.test(page));
const runtime = ["worker/legacy.js", "worker/bz-worker-01.js", "worker/book.js", "shared/slip-book.js",
  "parts/14-auto-parlay/12-book-slip-now.js", "parts/08-engine/04-sportybet-first.js"].map(read).join("\n");
ok("Bangbet in runtime only as the double-tap code, no backup", /bangbetOnly/.test(runtime) && (runtime.match(/bangCode\(accepted/g) || []).length === 1 && !/bangCode/.test(read("parts/14-auto-parlay/13-run-split-02.js") + read("parts/14-auto-parlay/14-run-random.js")));
ok("booking payload carries no odds", !/odds/.test(read("parts/14-auto-parlay/12-book-slip-now.js").split("async function postBook")[1].split("async function sportyCode")[0].replace(/Odds are display only and are never sent/, "")));
const tracker = read("parts/14-auto-parlay/07-track-it.js") + read("worker/picks-01.js");
ok("odds never stored with a pick", !/displayOdds/.test(tracker));
const notes57 = JSON.parse(read("tools/locked-notes.json"));
ok("locked note 57 recorded", notes57.some((n) => n.n === 57 && /catalogue IDs/.test(n.title)));
}
/* LOCKED #19 LOCKED #20 LOCKED #21 LOCKED #44 LOCKED #47 LOCKED #51 LOCKED #53 LOCKED #54 LOCKED #55 LOCKED #56
   Owner decisions 1 Jan 2027, as superseded by #57: percentage edges, winner never, last-5, no price receipt. */
{
const { createRequire } = await import("node:module");
const need = createRequire(import.meta.url);
let passJ = 0, failJ = 0; const okJ = (n, c, x) => { if (c) passJ++; else { failJ++; console.log("  FAIL " + n + (x === undefined ? "" : " | " + JSON.stringify(x).slice(0, 300))); } };
const readJ = (p) => { try { return fs.readFileSync(new URL("../" + p, import.meta.url), "utf8"); } catch (_e) { return ""; } };
const F = need("../shared/bz-formula.js");
/* formula: projection from ratings only; lines/q do not move it */
const m1 = F.honest("mlb", { t: 9.4, d: 0.8 }, { ft: 8.5, hcp: 1.5, q: { ft: 0.9, ml: 0.9, hcp: 0.9 } }, 5, null);
const m2 = F.honest("mlb", { t: 9.4, d: 0.8 }, { ft: 12.5, hcp: -2.5, q: { ft: 0.1, ml: 0.1, hcp: 0.1 } }, 5, null);
okJ("odds/q and line do not move projection", m1 && m2 && Math.abs(m1.t - 9.4) < 1e-9 && Math.abs(m1.d - 0.8) < 1e-9 && Math.abs(m1.t - m2.t) < 1e-9 && Math.abs(m1.d - m2.d) < 1e-9, [m1 && m1.t, m2 && m2.t]);
const v = F.view(m1, "ft", 8.5);
okJ("view edge is runs vs line, no bookmaker chance", v && Math.abs(v.edge - (v.fair - 8.5)) < 1e-6 && v.q === undefined && v.need === undefined, v);
okJ("percentage thresholds adapted baseball", F.EDGE_PCT && F.EDGE_PCT.ft === 3.3 && F.EDGE_PCT.h1 === 4.7 && F.EDGE_PCT.tth === 4.7 && F.EDGE_PCT.tta === 4.7 && F.EDGE_PCT.hcp === 3.4, F.EDGE_PCT);
okJ("need runs = pct of line (totals) / base (run line)", F.needRuns && Math.abs(F.needRuns("ft", 8.5, 9.4) - 0.2805) < 1e-9 && Math.abs(F.needRuns("hcp", 1.5, 9.4) - 0.3196) < 1e-9 && Math.abs(F.needRuns("h1", 4.5, 9.4) - 0.2115) < 1e-9, F.needRuns && [F.needRuns("ft", 8.5, 9.4), F.needRuns("hcp", 1.5, 9.4)]);
/* SportyBet market-level catalogue */
const src = readJ("parts/08-engine/04-sportybet-first.js");
const S = new Function("BZ_MARKET_OF_ID", "bzSpecLine", src + ";return BZ_SPORTY_FIRST;")({ 258: "ft", 276: "h1", 260: "tth", 261: "tta", 256: "hcp", 251: "ml" }, (mk, spec) => { const m = String(spec || "").match(/total=([\d.]+)/); return m ? Number(m[1]) : NaN; });
const cat = S.catalogue([{ id: 258, specifier: "total=9.5", sporty: true }, { id: 251, specifier: "", sporty: true }], 1000000);
const rows = [
  { marketKey: "ft", line: 8.5, pick: "OVER 8.5", grade: "A", reason: "x" },
  { marketKey: "hcp", line: 1.5, pick: "HOME -1.5", grade: "A", reason: "x" },
  { marketKey: "ml", line: 0.5, pick: "HOME WIN", grade: "A", reason: "x" }];
S.filterRows(rows, cat, { now: 1000000 });
okJ("market listed at another line still plays (market-level)", rows[0].pick === "OVER 8.5" && rows[0].bookable === true, rows[0]);
okJ("market not listed = NO PLAY that market only", rows[1].pick === "NO PLAY" && rows[0].pick !== "NO PLAY", rows[1]);
okJ("winner never even when listed", rows[2].pick === "NO PLAY", rows[2]);
const stale = [{ marketKey: "ft", line: 8.5, pick: "OVER 8.5", grade: "A", reason: "x" }, { marketKey: "hcp", line: 1.5, pick: "HOME -1.5", grade: "A", reason: "x" }];
S.filterRows(stale, cat, { now: 1000000 + 91 * 60000 });
okJ("stale catalogue = NO PLAY each market", stale.every((r) => r.pick === "NO PLAY"), stale);
const absent = [{ marketKey: "ft", line: 8.5, pick: "OVER 8.5", grade: "A", reason: "x" }];
S.filterRows(absent, S.catalogue(null, null), { now: 1000000 });
okJ("absent catalogue = NO PLAY", absent[0].pick === "NO PLAY", absent[0]);
/* no Superbet / price decision surfaces in runtime code */
const runtime = ["parts/08-engine/03-predict-legs.js", "parts/08-engine/03-predict-legs-02.js", "parts/08-engine/05-bz-batch1.js", "parts/08-engine/06-bz-batch2.js", "parts/08-engine/07-bz-batch3.js", "parts/08-engine/09-bz-batch5.js", "parts/08-engine/10-bz-batch6.js", "parts/08-engine/11-bz-supply.js", "shared/slip-mix.js", "shared/slip-book.js", "shared/edge-lab.js", "worker/books-01.js", "worker/books-02.js", "worker/book-lines.js", "worker/book-list.js", "worker/lines.js"].map(read).join("\n");
okJ("no Superbet in runtime", !/superbet/i.test(runtime));
okJ("no EV/CLV/closing/receipt/value door in runtime decisions", !/\bevMargin\b|\bclv\b|closingSlots|postClosing|PriceReceipt|PriceRule\.stops|shadowPrice/.test(runtime));
okJ("price-rule/receipt modules deleted from page order", !/price-rule|price-receipt/.test(readJ("parts/ORDER-index.html")));
okJ("SportyBet booking direct, max 50", /Book on SportyBet/.test(readJ("parts/14-auto-parlay/11-render-book.js")) && /postBook/.test(readJ("parts/14-auto-parlay/12-book-slip-now.js")) && need("../shared/slip-book.js").LIMIT === 50);
okJ("last-5 unchanged", /lastN: 5/.test(readJ("parts/16-debug/01-engine-debug.js")));
okJ("edge shown in runs with % threshold", /runs/.test(readJ("parts/09-predict/05-render-rows.js")) && /needPct/.test(readJ("parts/08-engine/03-predict-legs.js")));
/* residual display/settings/history surfaces */
const modal = readJ("parts/14-auto-parlay/01-page-ap-modal.html");
okJ("Auto Parlay text has no EV/value check", !/Value check|chance times its odds|brings back more than you pay/i.test(modal) && /Odds are display only/i.test(modal));
const splitHint = readJ("parts/14-auto-parlay/13-run-split.js");
okJ("split hint is SportyBet booking direct", /SportyBet booking code/.test(splitHint) && !/Bangbet|convert/.test(splitHint));
okJ("line-recorder sport constants carry no winner/F5 run line", !/251|275/.test(readJ("worker/lines-sport.js")));
const { rowOf } = await import("../tools/mlb-games.mjs");
const hist = rowOf("1", { header: { season: { year: 2026, type: 2 }, competitions: [{ date: "2026-04-01T00:00:00Z", status: { type: { name: "STATUS_FINAL" } }, competitors: [{ homeAway: "home", score: "5", team: { id: 1, displayName: "H" }, linescores: [] }, { homeAway: "away", score: "3", team: { id: 2, displayName: "A" }, linescores: [] }] }] }, boxscore: { players: [], teams: [] }, gameInfo: {}, pickcenter: [{ provider: { name: "Book" }, homeTeamOdds: { favorite: true, moneyLine: -150, spreadOdds: -110 }, awayTeamOdds: { moneyLine: 130, spreadOdds: -110 }, overUnder: 8.5, overOdds: -105, underOdds: -115, spread: 1.5, total: { home: { close: { line: 8.5, odds: -105 }, open: { line: 8, odds: -110 } } }, pointSpread: { home: { close: { line: -1.5, odds: -110 }, open: { line: -1.5, odds: -105 } } }, moneyline: { home: { close: { odds: -150 }, open: { odds: -140 } }, away: { close: { odds: 130 }, open: { odds: 120 } } } }] });
okJ("historical ingestion keeps lines only, no odds stored", hist && hist.o[0].c[2] === 8.5 && hist.o[0].c[5] === -1.5 && [0,1,3,4,6,7].every((i) => hist.o[0].c[i] === null && hist.o[0].o[i] === null), hist && hist.o);
const locked = JSON.parse(readJ("tools/locked-notes.json")), notes = Array.isArray(locked) ? locked : locked.notes;
const n43 = notes.find((n) => n.n === 43), n47 = notes.find((n) => n.n === 47);
okJ("locked notes 43/47 superseded for no-price slip", n43 && !/EV gate|worth its price|Value check/.test(n43.title + n43.now + JSON.stringify(n43.has)) && n47 && !/least price .* stays/i.test(n47.now), [n43 && n43.title, n47 && n47.now]);

/* LOCKED #56 main line only + SportyBet market only */
okJ("no alternate ladder anywhere in predict/supply/batch1", !/alternateLadder|alternateBest/.test(runtime));
okJ("predict always applies SportyBet market check (absent = NO PLAY)", /filterRows\(\[p\], o\.sportyCat \|\| null\)/.test(readJ("parts/08-engine/03-predict-legs-02.js")));
okJ("locked note 56 recorded", notes.some((n) => n.n === 56 && /Main line only/.test(n.title)));
/* price receipt entirely gone (owner): UI/counts/storage writing deleted, settlement kept */
{
  const store = new Map();
  const ls = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const T = new Function("localStorage", "TRACKER_KEY", "BZ_TEST_MODE", "trackerDebug", "addIssue", "setEngineAlert", "window", "isFiniteVal", "bzHalfLine", "normCdf", "bzPickText", "bzGradeOf",
    readJ("parts/10-tracked-picks/02-one-pick.js") + ";return { trackerParse, trackerSave, set: (v) => { g_tracker = v; } };")(ls, "BZ_TRACKER", false, () => {}, () => {}, () => {}, {}, Number.isFinite, (m) => m, () => .5, () => "", () => "A");
  const old = T.trackerParse(JSON.stringify({ picks: [{ signature: "s1", resultStatus: "win", actual: 9, priceReceipt: { price: 1.91 }, receipt: { price: 1.91 }, receiptHash: "abcd1234" }] }));
  ok("stored pick read back without any price receipt, settlement kept", old.picks[0].resultStatus === "win" && old.picks[0].actual === 9 && !("priceReceipt" in old.picks[0]) && !("receipt" in old.picks[0]) && !("receiptHash" in old.picks[0]), old.picks[0]);
  T.set({ picks: [{ signature: "s2", resultStatus: "pending", priceReceipt: { price: 1.91 }, receiptHash: "abcd1234" }] });
  T.trackerSave();
  ok("tracker storage writing never writes a price receipt", !/priceReceipt|receiptHash|"receipt"/.test(store.get("BZ_TRACKER") || ""), store.get("BZ_TRACKER"));
  const { cleanPick } = await import("../worker/picks.js");
  const kept = cleanPick({ marketKey: "ft", side: "OVER", line: 8.5, eventDate: Date.now() + 9e6, eventId: "sr:match:9", lk: "mlb", espnId: "1", hid: "2", resultStatus: "pending", createdAt: Date.now(), priceReceipt: { price: 1.91 }, receipt: { price: 1.91 }, receiptHash: "abcd1234" });
  ok("worker storage writing never stores a price receipt", !!kept && !("priceReceipt" in kept.p) && !("receipt" in kept.p) && !("receiptHash" in kept.p), kept && kept.p);
  const ui = readJ("parts/10-tracked-picks/05-render-tracker.js") + readJ("parts/10-tracked-picks/03-track-picks.js") + readJ("parts/14-auto-parlay/07-track-it.js") + readJ("parts/10-tracked-picks/04-pull-worker-picks-02.js");
  ok("no receipt UI or counts anywhere in tracker/track paths", !/PriceReceipt|priceReceipt|priced receipts|receiptHash/.test(ui));
  ok("settlement kept after receipt deletion", /function settlePick/.test(readJ("parts/11-settle-picks/01-actual-of.js")) && /export async function settlePicks/.test(readJ("worker/picks-02.js")));
}
pass += passJ; fail += failJ;
}
console.log(`sportybet-first: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
