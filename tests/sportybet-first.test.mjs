/* LOCKED #48 SportyBet-first bookable only. */
/* SportyBet-first (owner order 31 Dec 2026): she only plays on SportyBet.
   Catalogue first; Bangbet/Superbet fill inside the SportyBet universe only. */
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
  { id: 260, specifier: "total=4.5", book: "superbet" },
  { id: 251, specifier: "", sporty: true, book: "sportybet" }];
const cat = S && S.catalogue(markets, 1000000);
ok("catalogue records SportyBet-offered market+line only", cat && cat.known && cat.offered("ft", 8.5) && !cat.offered("ft", 9.5) && !cat.offered("hcp", -1.5), cat && [...cat.keys]);
ok("winner offered recorded but never playable (locked #3)", cat && cat.offered("ml", 0.5) && !S.playableKey("ml") && S.playableKey("ft"));
const rows = [
  { marketKey: "hcp", side: "OVER", line: -1.5, pick: "HOME -1.5", grade: "A", paid: 1.9, book: {}, reason: "x." },
  { marketKey: "ft", side: "OVER", line: 8.5, pick: "OVER 8.5", grade: "A", reason: "x." },
  { marketKey: "tth", side: "OVER", line: 4.5, pick: "OVER 4.5", grade: "B", reason: "x." }];
if (S) S.filterRows(rows, cat, { now: 1000000 });
ok("non-listed pick NO PLAY, price/book cleared, plain reason", rows[0].pick === "NO PLAY" && rows[0].paid === null && rows[0].book === null && /not listed on SportyBet/.test(rows[0].reason) && rows[0].bookable === false, rows[0]);
ok("listed pick stays bookable", rows[1].pick === "OVER 8.5" && rows[1].bookable === true && /Bookable on SportyBet/.test(rows[1].bookableLabel), rows[1]);
ok("backup non-listed also NO PLAY", rows[2].pick === "NO PLAY", rows[2]);
ok("fill-only inside universe, never introduce", S && S.fillAllowed(cat, "ft", 8.5) && !S.fillAllowed(cat, "hcp", -1.5) && !S.fillAllowed(cat, "ft", 9.5));
ok("unknown catalogue invents nothing", S && !S.catalogue([{ id: 258, specifier: "total=8.5" }], 1).known);
/* stale catalogue + limit: NO PLAY, never guess the list */
const stale = [{ marketKey: "ft", side: "OVER", line: 8.5, pick: "OVER 8.5", grade: "A", reason: "x." }];
if (S) S.filterRows(stale, cat, { now: 1000000 + 91 * 60000 });
ok("stale SportyBet list NO PLAY", stale[0].pick === "NO PLAY" && /too old/.test(stale[0].reason), stale[0]);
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
console.log(`sportybet-first: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
