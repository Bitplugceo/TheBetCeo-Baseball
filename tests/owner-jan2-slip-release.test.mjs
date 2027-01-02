/* LOCKED #59 Owner 2 Jan 2027 (all engines): slip header "Slip · 3 Legs · Odds 5.29" with total odds
   before booking (display only, never invented), Forget all predictions clears booking
   codes too, and a manual Release button for a paused league. */
import fs from "node:fs";
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " | " + JSON.stringify(x).slice(0, 300))); } };
const read = (p) => { try { return fs.readFileSync(new URL("../" + p, import.meta.url), "utf8"); } catch (_e) { return ""; } };

/* slip header + odds product, from the render-book part itself */
const rb = read("parts/14-auto-parlay/11-render-book.js");
const F = new Function(rb + ";return { slipOddsOf, slipHeaderText };")();
ok("header exact: Slip · 3 Legs · Odds 5.29", F.slipHeaderText(3, 5.294) === "Slip · 3 Legs · Odds 5.29", F.slipHeaderText(3, 5.294));
ok("header one leg", F.slipHeaderText(1, 1.9) === "Slip · 1 Leg · Odds 1.90", F.slipHeaderText(1, 1.9));
ok("no odds invented when a leg has none", F.slipHeaderText(2, null) === "Slip · 2 Legs", F.slipHeaderText(2, null));
const leg = (o) => ({ best: { displayOdds: o } });
ok("odds are the product of leg display odds", Math.abs(F.slipOddsOf([leg(1.9), leg(2.0), leg(1.39)]) - 5.282) < 1e-9, F.slipOddsOf([leg(1.9), leg(2.0), leg(1.39)]));
ok("a leg without odds means no total", F.slipOddsOf([leg(1.9), leg(null)]) === null && F.slipOddsOf([]) === null);
ok("renderBook shows header before booking", /sum\.textContent = slipHeaderText\(snapshot\.length, slipOddsOf\(sel\)\)/.test(rb));
ok("copy slip carries the same total odds", /Odds " \+ slipOddsOf\(sel\)/.test(rb) || /slipOddsOf\(sel\)/.test(rb.split("parlayText")[1] || ""));

/* Forget clears codes */
const bind = read("parts/14-auto-parlay/15-bind.js");
const forget = bind.slice(bind.indexOf("function forgetAll"), bind.indexOf("function bind()"));
ok("forget clears booked codes", /bkReset\(\)/.test(forget), forget.slice(0, 200));
ok("forget clears random/split codes", /rndReset\(\)/.test(forget));
ok("forget no longer says codes stay", !/booking codes stay/.test(forget) && /booking codes are cleared too/.test(forget));

/* manual Release of a paused league, behaviour from the part itself */
const lt = read("parts/12-learner/03-league-trust-html.js");
const store = new Map();
const localStorage = { getItem: (k) => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)) };
const since = Date.now() - 864e5;
store.set("BZ_LEAGUE_TRUST_V1", JSON.stringify({ fetchedAt: Date.now(), leagues: { MLB: { state: "paused", since, wins: 8, plays: 20, hit: 0.4, be: 0.55, score: -5, sincePlays: 2, sinceScore: -2 } }, rules: {}, log: [] }));
const G = new Function("localStorage", "window", "document", "escapeHtml", "fmtDT", "isFiniteVal", "BZ_WORKER_URL", "reportSoftFailure", "bzTakeThresholds", "bzLearnLoad", "BZ_LEARN_Q",
  lt + ";return { bzLeaguePausedWhy, bzReleaseLeague, leagueTrustHtml };")(
  localStorage, {}, undefined, (s) => String(s), () => "", (v) => Number.isFinite(Number(v)), "https://x", () => {}, () => {}, () => ({}), "q");
ok("paused league held before release", /LEAGUE PAUSED/.test(G.bzLeaguePausedWhy("MLB")), G.bzLeaguePausedWhy("MLB"));
ok("trust table shows a Release button", /data-bz-release="MLB"/.test(G.leagueTrustHtml()) && />Release</.test(G.leagueTrustHtml()));
G.bzReleaseLeague("MLB");
ok("released league plays again at once", G.bzLeaguePausedWhy("MLB") === "", G.bzLeaguePausedWhy("MLB"));
ok("release is remembered on the phone", JSON.parse(store.get("BZ_LEAGUE_RELEASED_V1") || "{}").MLB > since);
ok("released league no longer offers Release", !/data-bz-release="MLB"/.test(G.leagueTrustHtml()));
/* a NEW pause (since after the release) holds again: auto-pause can pause it again */
const rel = JSON.parse(store.get("BZ_LEAGUE_RELEASED_V1")).MLB;
store.set("BZ_LEAGUE_TRUST_V1", JSON.stringify({ fetchedAt: Date.now(), leagues: { MLB: { state: "paused", since: rel + 1000, wins: 8, plays: 30, hit: 0.4, be: 0.55, score: -9, sincePlays: 0, sinceScore: 0 } }, rules: {}, log: [] }));
const G2 = new Function("localStorage", "window", "document", "escapeHtml", "fmtDT", "isFiniteVal", "BZ_WORKER_URL", "reportSoftFailure", "bzTakeThresholds", "bzLearnLoad", "BZ_LEARN_Q",
  lt + ";return { bzLeaguePausedWhy };")(
  localStorage, {}, undefined, (s) => String(s), () => "", (v) => Number.isFinite(Number(v)), "https://x", () => {}, () => {}, () => ({}), "q");
ok("a later new pause holds again", /LEAGUE PAUSED/.test(G2.bzLeaguePausedWhy("MLB")), G2.bzLeaguePausedWhy("MLB"));

/* Edge Lab pause tab offers the same Release, no stale "No buttons" */
const el = read("shared/edge-lab.js");
ok("edge lab pause tab has Release", /data-bz-release/.test(el) && !/No buttons/.test(el));
ok("edge lab wired with release", /release:.*bzReleaseLeague|bzReleaseLeague/.test(read("parts/10-tracked-picks/05-render-tracker.js")));

console.log(`owner jan2 slip/release: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
