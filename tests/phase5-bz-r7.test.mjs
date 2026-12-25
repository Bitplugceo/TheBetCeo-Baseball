/* Phase 5 cross-engine fixes, baseball issues 223-259 (the ones present here). Made-up data only. */
import fs from "node:fs";
import { createRequire } from "node:module";
const need = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const idx = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");

/* 223/224/225 backup deletions, honest save message, CSV final_score wiring */
need("../shared/data-quality.js");
const { pure } = need("../shared/edge-lab.js");
const now = Date.now();
const pick = { signature: "s1", marketKey: "ft", eventDate: now, resultStatus: "win", actual: 9, score: "5 - 4", league: "MLB", homeTeam: "H", awayTeam: "A", pick: "OVER 8.5", line: 8.5, prob: .6, grade: "A", createdAt: now };
let merged = null;
pure.use({ engine: "baseball", unit: "runs", picks: () => [pick], market: () => "Total", dq: () => ["full", 1],
  score: (p) => (/^\d{1,3} - \d{1,3}$/.test(String(p.score || "")) ? p.score : ""), trust: () => ({}),
  deleted: () => [{ sig: "gone1", eventDate: now, at: now }],
  merge: (l, d) => { merged = { l, d }; return { added: l.length, replaced: 0, deleted: (d || []).length, saved: false }; }, sync: async () => {} });
const back = JSON.parse(pure.backup());
ok(Array.isArray(back.deleted) && back.deleted[0].sig === "gone1", "223 backup carries deletions");
globalThis.confirm = () => true;
const msg = pure.restore(JSON.stringify({ kind: "thebetceo-tracker-backup", engine: "baseball", picks: [pick], deleted: [{ sig: "gone1", eventDate: now, at: now }, { sig: 5 }, null] }));
ok(merged && merged.d.length === 1 && /1 deletion\(s\) taken over/.test(msg), "223 restore hands valid deletions to merge: " + msg);
ok(/WARNING: the phone could not save/.test(msg), "224 restore says when saving failed: " + msg);
ok(pure.csv([pick]).split("\n")[1].includes(",win,5 - 4,"), "225 final_score holds the score, not actual: " + pure.csv([pick]).split("\n")[1]);
ok(idx.includes('score: (p) => bzScoreOk(p.score) ? TableView.score(p.score) : ""'), "225 page wiring uses only the kept score");
ok(idx.includes("deleted: () => bzDelOut()") && idx.includes("!have.has(x.sig)"), "223 page wiring exports deletions, keeps re-tracked picks");

/* 226 notification fallback on rejection (both places) */
ok(idx.includes("catch (_e) { /* no active worker yet"), "226 push show falls through to page Notification");
ok(idx.includes("return reg.showNotification("), "226 auto-parlay done: rejection reaches the fallback catch");

/* 232 wrong-shape cached Cloudbet supplement */
const { buildSupplement, withSupplement } = await import("../worker/cb-fallback.js");
const sup = await buildSupplement({ at: 0, events: {} }, { cbGet: async () => ({ error: "x" }), srDay: async () => [], leagueOf: () => null }, now);
ok(sup && Array.isArray(sup.events), "232 buildSupplement survives events:{}");
ok(Array.isArray(withSupplement([], { events: {} }, "mlb", now)), "232 withSupplement survives events:{}");
ok(Array.isArray(withSupplement([], "junk", "mlb", now)), "232 withSupplement survives a non-object supplement");

/* 241/242 book route fields and missing share code */
const { cleanSelections, bookReason } = await import("../worker/book.js");
ok(!!cleanSelections([{ eventId: 123, marketId: 258, outcomeId: 1, productId: { x: 1 } }]).error, "241 object productId refused");
ok(!!cleanSelections([{ eventId: 123, marketId: 258, outcomeId: 1, productId: "x".repeat(5000) }]).error, "241 huge productId refused");
ok(cleanSelections([{ eventId: 123, marketId: 258, outcomeId: 1, specifier: "total=8.5", productId: 3 }]).selections[0].productId === "3", "241 normal productId kept");
const legacy = fs.readFileSync(new URL("../worker/legacy.js", import.meta.url), "utf8");
ok(legacy.includes('> 65536') && legacy.includes('"body_too_large"') && legacy.includes('"body_must_be_object"'), "241 book route caps body and requires an object");
ok(fs.readFileSync(new URL("../worker/book.js", import.meta.url), "utf8").includes('reason: "missing_share_code"'), "242 bizCode 10000 without shareCode is not reason ok");
ok(bookReason(4300, "Market suspended") === "market_suspended", "242 other reasons unchanged");

/* 243 locked-notes check */
const { check, markdown } = await import("../tools/locked-notes.mjs");
ok(check([{ n: 1, title: "t", was: "w", now: "n", file: "index.html", has: [], gone: ["ZZZ_NOT_PRESENT"] }]).length === 0, "243 gone-only note with empty has passes");
ok(check([{ n: 1, title: "t", was: "w", now: "n", has: ["x"] }]).some((b) => /needs a file/.test(b)), "243 missing file reported, not thrown");
ok(check([{ n: 1, title: "t", was: "w", now: "n", file: "index.html", has: "x" }]).some((b) => /lists of texts/.test(b)), "243 string has reported, not thrown");
ok(!markdown([{ n: 1, title: "t", was: "w", file: "index.html" }]).includes("undefined"), "243 markdown does not print undefined");

/* 244 learner trial is not thrown away by a second change (already correct here) */
const { tuneOne } = await import("../worker/learn.js");
const rows = Array.from({ length: 200 }, (_, i) => ({ t: i + 1, status: i % 2 ? "win" : "loss", edge: 3, need: 2.5, thr: 2.5, base: 2.5, play: true, q: .5, use: true }));
const trial = tuneOne(rows, { v: 3, prev: 2.5, changedAt: 190 }, 1000);
ok(/checking the last change/.test(trial.state.status) && trial.state.prev === 2.5, "244 open trial kept, no second change: " + trial.state.status);

/* 250/259 Auto Parlay Predict */
ok(idx.includes('$("apStart").addEventListener("click", function () { apAskNotifyOnce(); ctx.chkNote = "";'), "250 manual Predict clears the continued note, 259 dead league branch gone");
ok(idx.includes('$("apStart").disabled = running || !S.cfg.leagues.length'), "259 Predict still disabled without leagues (behaviour kept)");

console.log(`phase5-bz-r7: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
