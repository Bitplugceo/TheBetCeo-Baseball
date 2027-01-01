/* LOCKED #1 LOCKED #19 LOCKED #20 LOCKED #21 LOCKED #42 LOCKED #43 LOCKED #44 LOCKED #47 LOCKED #48 LOCKED #50 LOCKED #51 LOCKED #53 LOCKED #54 LOCKED #55
   Owner decisions 1 Jan 2027: no odds/price in decisions, no Superbet,
   Bangbet lines + Bangbet code (max 50), SportyBet market-level check only,
   winner never, last-5, percentage edge thresholds (runs). */
import fs from "node:fs"; import { createRequire } from "node:module";
const need = createRequire(import.meta.url);
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " | " + JSON.stringify(x).slice(0, 300))); } };
const read = (p) => { try { return fs.readFileSync(new URL("../" + p, import.meta.url), "utf8"); } catch (_e) { return ""; } };
const F = need("../shared/bz-formula.js");
/* formula: projection from ratings only; lines/q do not move it */
const m1 = F.honest("mlb", { t: 9.4, d: 0.8 }, { ft: 8.5, hcp: 1.5, q: { ft: 0.9, ml: 0.9, hcp: 0.9 } }, 5, null);
const m2 = F.honest("mlb", { t: 9.4, d: 0.8 }, { ft: 12.5, hcp: -2.5, q: { ft: 0.1, ml: 0.1, hcp: 0.1 } }, 5, null);
ok("odds/q and line do not move projection", m1 && m2 && Math.abs(m1.t - 9.4) < 1e-9 && Math.abs(m1.d - 0.8) < 1e-9 && Math.abs(m1.t - m2.t) < 1e-9 && Math.abs(m1.d - m2.d) < 1e-9, [m1 && m1.t, m2 && m2.t]);
const v = F.view(m1, "ft", 8.5);
ok("view edge is runs vs line, no bookmaker chance", v && Math.abs(v.edge - (v.fair - 8.5)) < 1e-6 && v.q === undefined && v.need === undefined, v);
ok("percentage thresholds adapted baseball", F.EDGE_PCT && F.EDGE_PCT.ft === 3.3 && F.EDGE_PCT.h1 === 4.7 && F.EDGE_PCT.tth === 4.7 && F.EDGE_PCT.tta === 4.7 && F.EDGE_PCT.hcp === 3.4, F.EDGE_PCT);
ok("need runs = pct of line (totals) / base (run line)", F.needRuns && Math.abs(F.needRuns("ft", 8.5, 9.4) - 0.2805) < 1e-9 && Math.abs(F.needRuns("hcp", 1.5, 9.4) - 0.3196) < 1e-9 && Math.abs(F.needRuns("h1", 4.5, 9.4) - 0.2115) < 1e-9, F.needRuns && [F.needRuns("ft", 8.5, 9.4), F.needRuns("hcp", 1.5, 9.4)]);
/* SportyBet market-level catalogue */
const src = read("parts/08-engine/04-sportybet-first.js");
const S = new Function("BZ_MARKET_OF_ID", "bzSpecLine", src + ";return BZ_SPORTY_FIRST;")({ 258: "ft", 276: "h1", 260: "tth", 261: "tta", 256: "hcp", 251: "ml" }, (mk, spec) => { const m = String(spec || "").match(/total=([\d.]+)/); return m ? Number(m[1]) : NaN; });
const cat = S.catalogue([{ id: 258, specifier: "total=9.5", sporty: true }, { id: 251, specifier: "", sporty: true }], 1000000);
const rows = [
  { marketKey: "ft", line: 8.5, pick: "OVER 8.5", grade: "A", reason: "x" },
  { marketKey: "hcp", line: 1.5, pick: "HOME -1.5", grade: "A", reason: "x" },
  { marketKey: "ml", line: 0.5, pick: "HOME WIN", grade: "A", reason: "x" }];
S.filterRows(rows, cat, { now: 1000000 });
ok("market listed at another line still plays (market-level)", rows[0].pick === "OVER 8.5" && rows[0].bookable === true, rows[0]);
ok("market not listed = NO PLAY that market only", rows[1].pick === "NO PLAY" && rows[0].pick !== "NO PLAY", rows[1]);
ok("winner never even when listed", rows[2].pick === "NO PLAY", rows[2]);
const stale = [{ marketKey: "ft", line: 8.5, pick: "OVER 8.5", grade: "A", reason: "x" }, { marketKey: "hcp", line: 1.5, pick: "HOME -1.5", grade: "A", reason: "x" }];
S.filterRows(stale, cat, { now: 1000000 + 91 * 60000 });
ok("stale catalogue = NO PLAY each market", stale.every((r) => r.pick === "NO PLAY"), stale);
const absent = [{ marketKey: "ft", line: 8.5, pick: "OVER 8.5", grade: "A", reason: "x" }];
S.filterRows(absent, S.catalogue(null, null), { now: 1000000 });
ok("absent catalogue = NO PLAY", absent[0].pick === "NO PLAY", absent[0]);
/* no Superbet / price decision surfaces in runtime code */
const runtime = ["parts/08-engine/03-predict-legs.js", "parts/08-engine/03-predict-legs-02.js", "parts/08-engine/05-bz-batch1.js", "parts/08-engine/06-bz-batch2.js", "parts/08-engine/07-bz-batch3.js", "parts/08-engine/09-bz-batch5.js", "parts/08-engine/10-bz-batch6.js", "parts/08-engine/11-bz-supply.js", "shared/slip-mix.js", "shared/slip-book.js", "shared/edge-lab.js", "worker/books-01.js", "worker/books-02.js", "worker/book-lines.js", "worker/book-list.js", "worker/lines.js"].map(read).join("\n");
ok("no Superbet in runtime", !/superbet/i.test(runtime));
ok("no EV/CLV/closing/receipt/value door in runtime decisions", !/\bevMargin\b|\bclv\b|closingSlots|postClosing|PriceReceipt|PriceRule\.stops|shadowPrice/.test(runtime));
ok("price-rule/receipt modules deleted from page order", !/price-rule|price-receipt/.test(read("parts/ORDER-index.html")));
ok("Bangbet booking only, max 50", /Book on Bangbet/.test(read("parts/14-auto-parlay/11-render-book.js")) && !/postBook|bookSafe/.test(read("parts/14-auto-parlay/12-book-slip-now.js")) && need("../shared/slip-bangbet.js").LIMIT === 50);
ok("last-5 unchanged", /lastN: 5/.test(read("parts/16-debug/01-engine-debug.js")));
ok("edge shown in runs with % threshold", /runs/.test(read("parts/09-predict/05-render-rows.js")) && /needPct/.test(read("parts/08-engine/03-predict-legs.js")));
/* residual display/settings/history surfaces */
const modal = read("parts/14-auto-parlay/01-page-ap-modal.html");
ok("Auto Parlay text has no EV/value check", !/Value check|chance times its odds|brings back more than you pay/i.test(modal) && /No odds or price/i.test(modal));
const splitHint = read("parts/14-auto-parlay/13-run-split.js");
ok("split hint is Bangbet, not SportyBet booking", !/SportyBet (no longer offers|refuses)/.test(splitHint) && /Bangbet/.test(splitHint));
ok("line-recorder sport constants carry no winner/F5 run line", !/251|275/.test(read("worker/lines-sport.js")));
const { rowOf } = await import("../tools/mlb-games.mjs");
const hist = rowOf("1", { header: { season: { year: 2026, type: 2 }, competitions: [{ date: "2026-04-01T00:00:00Z", status: { type: { name: "STATUS_FINAL" } }, competitors: [{ homeAway: "home", score: "5", team: { id: 1, displayName: "H" }, linescores: [] }, { homeAway: "away", score: "3", team: { id: 2, displayName: "A" }, linescores: [] }] }] }, boxscore: { players: [], teams: [] }, gameInfo: {}, pickcenter: [{ provider: { name: "Book" }, homeTeamOdds: { favorite: true, moneyLine: -150, spreadOdds: -110 }, awayTeamOdds: { moneyLine: 130, spreadOdds: -110 }, overUnder: 8.5, overOdds: -105, underOdds: -115, spread: 1.5, total: { home: { close: { line: 8.5, odds: -105 }, open: { line: 8, odds: -110 } } }, pointSpread: { home: { close: { line: -1.5, odds: -110 }, open: { line: -1.5, odds: -105 } } }, moneyline: { home: { close: { odds: -150 }, open: { odds: -140 } }, away: { close: { odds: 130 }, open: { odds: 120 } } } }] });
ok("historical ingestion keeps lines only, no odds stored", hist && hist.o[0].c[2] === 8.5 && hist.o[0].c[5] === -1.5 && [0,1,3,4,6,7].every((i) => hist.o[0].c[i] === null && hist.o[0].o[i] === null), hist && hist.o);
const locked = JSON.parse(read("tools/locked-notes.json")), notes = Array.isArray(locked) ? locked : locked.notes;
const n43 = notes.find((n) => n.n === 43), n47 = notes.find((n) => n.n === 47);
ok("locked notes 43/47 superseded for no-price slip", n43 && !/EV gate|worth its price|Value check/.test(n43.title + n43.now + JSON.stringify(n43.has)) && n47 && !/least price .* stays/i.test(n47.now), [n43 && n43.title, n47 && n47.now]);

/* LOCKED #56 main line only + SportyBet market only */
ok("no alternate ladder anywhere in predict/supply/batch1", !/alternateLadder|alternateBest/.test(runtime));
ok("predict always applies SportyBet market check (absent = NO PLAY)", /filterRows\(\[p\], o\.sportyCat \|\| null\)/.test(read("parts/08-engine/03-predict-legs-02.js")));
ok("locked note 56 recorded", notes.some((n) => n.n === 56 && /Main line only/.test(n.title)));
/* price receipt entirely gone (owner): UI/counts/storage writing deleted, settlement kept */
{
  const store = new Map();
  const ls = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const T = new Function("localStorage", "TRACKER_KEY", "BZ_TEST_MODE", "trackerDebug", "addIssue", "setEngineAlert", "window", "isFiniteVal", "bzHalfLine", "normCdf", "bzPickText", "bzGradeOf",
    read("parts/10-tracked-picks/02-one-pick.js") + ";return { trackerParse, trackerSave, set: (v) => { g_tracker = v; } };")(ls, "BZ_TRACKER", false, () => {}, () => {}, () => {}, {}, Number.isFinite, (m) => m, () => .5, () => "", () => "A");
  const old = T.trackerParse(JSON.stringify({ picks: [{ signature: "s1", resultStatus: "win", actual: 9, priceReceipt: { price: 1.91 }, receipt: { price: 1.91 }, receiptHash: "abcd1234" }] }));
  ok("stored pick read back without any price receipt, settlement kept", old.picks[0].resultStatus === "win" && old.picks[0].actual === 9 && !("priceReceipt" in old.picks[0]) && !("receipt" in old.picks[0]) && !("receiptHash" in old.picks[0]), old.picks[0]);
  T.set({ picks: [{ signature: "s2", resultStatus: "pending", priceReceipt: { price: 1.91 }, receiptHash: "abcd1234" }] });
  T.trackerSave();
  ok("tracker storage writing never writes a price receipt", !/priceReceipt|receiptHash|"receipt"/.test(store.get("BZ_TRACKER") || ""), store.get("BZ_TRACKER"));
  const { cleanPick } = await import("../worker/picks.js");
  const kept = cleanPick({ marketKey: "ft", side: "OVER", line: 8.5, eventDate: Date.now() + 9e6, eventId: "sr:match:9", lk: "mlb", espnId: "1", hid: "2", resultStatus: "pending", createdAt: Date.now(), priceReceipt: { price: 1.91 }, receipt: { price: 1.91 }, receiptHash: "abcd1234" });
  ok("worker storage writing never stores a price receipt", !!kept && !("priceReceipt" in kept.p) && !("receipt" in kept.p) && !("receiptHash" in kept.p), kept && kept.p);
  const ui = read("parts/10-tracked-picks/05-render-tracker.js") + read("parts/10-tracked-picks/03-track-picks.js") + read("parts/14-auto-parlay/07-track-it.js") + read("parts/10-tracked-picks/04-pull-worker-picks-02.js");
  ok("no receipt UI or counts anywhere in tracker/track paths", !/PriceReceipt|priceReceipt|priced receipts|receiptHash/.test(ui));
  ok("settlement kept after receipt deletion", /function settlePick/.test(read("parts/11-settle-picks/01-actual-of.js")) && /export async function settlePicks/.test(read("worker/picks-02.js")));
}
console.log(`jan1 decisions: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
