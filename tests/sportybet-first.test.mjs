/* LOCKED #48 SportyBet catalogue check (owner, 2 Jan 2027): SportyBet lines only;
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
ok("page books SportyBet directly", /Book on SportyBet/.test(page) && /\/sporty\/book/.test(page) && !/Bangbet|BangBook/.test(page));
ok("odds shown display only on slip", /Odds are display only/.test(page) && /displayOdds/.test(page));
const runtime = ["worker/legacy.js", "worker/bz-worker-01.js", "worker/book.js", "shared/slip-book.js",
  "parts/14-auto-parlay/12-book-slip-now.js", "parts/08-engine/04-sportybet-first.js"].map(read).join("\n");
ok("no Bangbet in runtime", !/bangbet/i.test(runtime.replace(/Bangbet is deleted|Bangbet\/Superbet deleted/g, "")));
ok("booking payload carries no odds", !/odds/.test(read("parts/14-auto-parlay/12-book-slip-now.js").split("async function postBook")[1].split("async function sportyCode")[0].replace(/Odds are display only and are never sent/, "")));
const tracker = read("parts/14-auto-parlay/07-track-it.js") + read("worker/picks-01.js");
ok("odds never stored with a pick", !/displayOdds/.test(tracker));
const notes57 = JSON.parse(read("tools/locked-notes.json"));
ok("locked note 57 recorded", notes57.some((n) => n.n === 57 && /catalogue IDs/.test(n.title)));
}
console.log(`sportybet-first: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
