import { serverSaysUnlocked } from "./page-unlocked.mjs";
/* Booking a slip (the owner's order of 23 Dec 2026): a line that has moved is booked on the line of now and named, a game is left out only when nothing of its market fits, and one refused leg
   does not stop the others. The page's own code runs over a made-up line list; nothing leaves the page. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 1200))); } };
const browser = await chromium.launch(), page = await browser.newPage(), errors = [], sent = [], KO = Math.floor(Date.now() / 1000) * 1000 + 5 * 36e5; let bad = () => false;
page.on("pageerror", (e) => errors.push(String(e)));
await page.addInitScript(serverSaysUnlocked, true);
let paused = false;
await page.route("**/*", async (r) => { const u = r.request().url(); if (u.startsWith("file:")) return r.continue(); if (u.includes("/lock/v1/check")) return r.fulfill({ status: 200, headers: { "Access-Control-Allow-Origin": "*" }, contentType: "application/json", body: JSON.stringify({ ok: true, configured: false }) }); if (paused && u.includes("/sporty/book")) return r.fulfill({ status: r.request().method() === "OPTIONS" ? 204 : 429, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" }, contentType: "application/json", body: JSON.stringify({ ok: false, error: "rate_limited", retryAfter: 600 }) }); if (!u.includes("/sporty/book")) return r.abort();
  const H = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" }; if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: H });
  const S = JSON.parse(r.request().postData()).selections; sent.push(S); return S.some(bad) ? r.fulfill({ status: 422, headers: H, contentType: "application/json", body: JSON.stringify({ ok: false, error: "invalid event data, no market there", reason: "selection_not_found", bizCode: 19000 }) }) : r.fulfill({ status: 200, headers: H, contentType: "application/json", body: JSON.stringify({ ok: true, data: { shareCode: "CODE01" } }) }); });
await page.goto("file://" + new URL("../index.html", import.meta.url).pathname); await page.waitForTimeout(2500);
const args = { KO };
await page.evaluate(({ KO }) => {
  const T = window.TTAutoParlay._book, run = async (games) => { const pf = T.preflightLegs(games), skipped = pf.skipped, a = await T.validateLegs(pf.candidates, skipped); let b = { legs: [], moved: [] }; if (a.length) try { b = await T.bookSafe(a); (b.out || []).forEach((x) => skipped.push(x)); } catch (e) { b.err = String(e); } return { code: b.code, err: b.err, legs: b.legs.map((v) => [v.game.home, v.book.specifier, v.book.outcomeId].join(" ")), moved: b.moved, skipped }; };
  const m = (id, k, l, st, fav) => ({ id, specifier: (id === "256" ? "hcp=" : "total=") + l, status: st || 0, favourite: fav ? 1 : 0, outcomes: (id === "256" ? [["1714", "Home (" + l + ")"], ["1715", "Away (" + -l + ")"]] : [["12", "Over " + l], ["13", "Under " + l]]).map((x) => ({ id: x[0], desc: x[1], isActive: 1, paid: 1.95 })) });
  const lists = { 1: [m("258", 0, 8.5, 0, 1), m("258", 0, 9.5)], 2: [m("258", 0, 9.5), m("258", 0, 10.5, 0, 1), m("258", 0, 11.5)], 3: [m("258", 0, 13.5, 0, 1)], 4: [m("256", 0, -2.5, 0, 1), m("256", 0, -3.5)], 5: [m("256", 0, -5.5, 0, 1)], 6: [m("258", 0, 6.5, 0, 1), m("258", 0, 7.5)] };
  bzFetchVerifiedPrematchEvent = async (f) => { const id = String(f.eventId).replace(/\D/g, ""), l = lists[id]; return l ? { ev: { homeTeamName: "Home " + id, awayTeamName: "Away " + id, markets: l }, id, bookEventId: "sr:match:" + id } : { err: "no such game" }; };
  const G = (id, mk, side, line, own, spec, oc) => ({ key: "k" + id, value: "sr:match:" + id, home: "Home " + id, away: "Away " + id, league: "mlb", eventDate: new Date(KO).toISOString(), best: { marketKey: mk, side, pick: mk === "hcp" ? (side === "OVER" ? "HOME " + (line > 0 ? -line : "+" + -line) : "AWAY " + (line > 0 ? "+" + line : line)) : side + " " + line, line, projection: own, win: 0.75, pAdj: 0.75, evp: 0.75, missing: [], book: { eventId: "sr:match:" + id, marketId: AUTO_MARKET_ID_T[mk], specifier: spec, outcomeId: oc } } });
  const AUTO_MARKET_ID_T = { ft: "258", hcp: "256" }; window.__run = run; window.__G = G;
}, args);
let R = await page.evaluate(() => __run([__G(1, "ft", "OVER", 8.5, 12, "total=8.5", "12"), __G(2, "ft", "OVER", 8.5, 12, "total=8.5", "12"), __G(3, "ft", "OVER", 8.5, 12, "total=8.5", "12"), __G(4, "hcp", "OVER", 1.5, 4, "hcp=-1.5", "1714"), __G(5, "hcp", "OVER", 1.5, 4, "hcp=-1.5", "1714")]));
const slip = (S) => (S || []).map((s) => [String(s.eventId).replace("sr:match:", ""), s.marketId, s.specifier, s.outcomeId].join(" "));
ok("one slip went out, and it holds the right match, market, line and side of every leg and nothing else", sent.length === 1 && slip(sent[0]).join(";") === "1 258 total=8.5 12;2 258 total=10.5 12;4 256 hcp=-2.5 1714" && R.legs.length === sent[0].length && R.legs.every((x, i) => slip(sent[0])[i].endsWith(x.split(" ").slice(-2).join(" "))), sent);
ok("exactly the legs that moved are named as moved, with the old and the new line", R.moved.join(";") === "Home 2 vs Away 2: OVER 8.5 → OVER 10.5;Home 4 vs Away 4: HOME -1.5 → HOME -2.5", R.moved);
ok("what is left out is named with its own reason", /^Home 3 vs Away 3 \(the line 8\.5 is gone and no other line of this market fits our own number\);Home 5 vs Away 5 \(the line 1\.5 is gone and no other line of this market fits our own number\)$/.test(R.skipped.join(";")), R.skipped);
ok("the line that stands is booked as it is", R.legs.includes("Home 1 total=8.5 12"), R);
ok("a total that moved is booked on the main line of now", R.legs.includes("Home 2 total=10.5 12") && R.moved.some((t) => /OVER 8\.5 → OVER 10\.5/.test(t)), R);
ok("a handicap that moved goes along, with the right sign", R.legs.includes("Home 4 hcp=-2.5 1714") && R.moved.some((t) => /HOME -1\.5 → HOME -2\.5/.test(t)), R);
ok("a line beyond the engine's own number is no pick any more and is named", R.code === "CODE01" && R.legs.length === 3 && R.skipped.length === 2 && R.skipped.some((t) => /Home 3/.test(t)) && R.skipped.some((t) => /Home 5/.test(t)), R);
bad = (s) => s.specifier === "total=6.5"; sent.length = 0;
R = await page.evaluate(() => __run([__G(1, "ft", "OVER", 8.5, 12, "total=8.5", "12"), __G(6, "ft", "OVER", 6.5, 12, "total=6.5", "12")]));
ok("a refused main-line leg never moves to an alternate line", R.code === "CODE01" && R.legs.join() === "Home 1 total=8.5 12" && R.moved.length === 0, R);
ok("the refused leg is named as left out", R.skipped.some((t) => /Home 6 vs Away 6/.test(t)), R.skipped);
/* SportyBet asks for a pause: no code is made and no other bookmaker is asked (owner, 2 Jan 2027) */
bad = () => false; paused = true; const Z = await page.evaluate(async () => { const T = window.TTAutoParlay._book, out = document.createElement("div"), btn = document.createElement("button"); document.body.appendChild(out); await T.bookSlip([__G(1, "ft", "OVER", 8.5, 12, "total=8.5", "12")], btn, out, T.snapKey()); return { text: out.textContent, codes: (JSON.parse(localStorage.getItem("BZ_AP_BOOKINGS_V1") || "{}").codes || []) }; });
ok("SportyBet pauses: no code, plain words, nothing booked elsewhere", Z.codes.length === 0 && /Could not book on SportyBet/.test(Z.text) && /slow down/.test(Z.text), Z);
ok("no page errors", errors.length === 0, errors); await browser.close(); console.log("booking: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
