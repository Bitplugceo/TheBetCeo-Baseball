/* LOCKED #58: single tap SportyBet only, double tap same button within 350ms Bangbet only
   (owner, 2 Jan 2027, baseball only). No automatic Bangbet backup (Split/Random stay
   SportyBet only), a code shows once, baseball is sr:sport:3. Synthetic data, no network. */
import fs from "node:fs"; import { createRequire } from "node:module";
const read = (f) => { try { return fs.readFileSync(new URL("../" + f, import.meta.url), "utf8"); } catch (_e) { return ""; } };
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 800))); } };

const shared = read("shared/slip-bangbet.js"), order = read("parts/ORDER-index.html"), page = read("index.html");
ok("shared/slip-bangbet.js restored and joined into the page", /SLIP-BANGBET BEGIN/.test(shared) && /@@ shared\/slip-bangbet\.js/.test(order) && page.includes(shared.trim()) && /BangBook/.test(page));
ok("build no longer treats slip-bangbet as a retired stub", !/"shared\/slip-bangbet\.js"\]/.test(read("tools/build.mjs")));

const render = read("parts/14-auto-parlay/11-render-book.js");
ok("single tap waits 350ms then books SportyBet only", /bookTapTimer/.test(render) && /\}, 350\);/.test(render) && /"sportybet"\)/.test(render));
ok("second tap on same slip within the window books Bangbet only", /ctx\.bookTapKey === key/.test(render) && /clearTimeout\(ctx\.bookTapTimer\)/.test(render) && /"bangbet"\)/.test(render));

const book = read("parts/14-auto-parlay/12-book-slip-now.js");
ok("mode reaches bookSlipNow and branches once", /bookSlip\(sel, btn, out, expectedKey, mode\)/.test(book) && /single tap SportyBet only, double tap Bangbet only/.test(book) && (book.match(/bangCode\(accepted/g) || []).length === 1 && (book.match(/sportyCode\(accepted/g) || []).length === 1);
ok("bangCode uses baseball sport id 3 (worker/legacy.js SPORT)", /sport: 3/.test(book) && /sr:sport:3/.test(read("worker/legacy.js")));
ok("bangCode dedupes the same code and supplies worth/paying adapter (no price gate)", /BK\.codes = BK\.codes\.filter\(function \(c\) \{ return c\.code !== r\.code; \}\)/.test(book) && /worth: function \(\) \{ return ""; \}/.test(book));
ok("code value is not repeated in status text (shows once, in Booked codes)", !/"SportyBet code " \+ r\.code/.test(book) && !/"Bangbet code " \+ r\.code/.test(book));
ok("Split and Random make no Bangbet backup", !/bangCode|BangBook/.test(read("parts/14-auto-parlay/13-run-split-02.js") + read("parts/14-auto-parlay/14-run-random.js")));
ok("modal tells Diana the double tap", /double-tap the same button to book on Bangbet instead/.test(read("parts/14-auto-parlay/01-page-ap-modal.html")));

/* BangBook.make itself, with a made-up Bangbet: sport id, share payload, verified code. */
const BangBook = createRequire(import.meta.url)("../shared/slip-bangbet.js");
const seen = [];
const fetchMock = async (url, opts) => {
  const body = opts && opts.body ? String(opts.body) : ""; seen.push([url, body]);
  const json = (o) => ({ status: 200, json: async () => o });
  if (url.endsWith("match/odds")) { const id = JSON.parse(body).matchId.replace("sr:match:", "");
    return json({ result: 1, data: { betradarId: "sr:match:" + id, producer: 3, marketList: [{ id: "258", specifiers: "total=8.5&", active: true, outcomes: [{ id: "12", odds: 1.91, active: true }, { id: "13", odds: 1.91, active: true }] }] } }); }
  if (url.endsWith("share")) return json({ result: 1, data: "Bxyz34" });
  if (url.endsWith("bookingV2")) return json({ result: 1, data: { items: JSON.parse(seen.find((s) => s[0].endsWith("share"))[1]).items } });
  throw new Error("unexpected " + url);
};
const legs = ["7001", "7002"].map((id) => ({ game: { home: "Home " + id, away: "Away " + id, best: { marketKey: "ft", side: "OVER", pick: "OVER 8.5", line: 8.5, projection: 10, book: { eventId: "sr:match:" + id, marketId: "258", specifier: "total=8.5", outcomeId: "12" } } },
  book: { eventId: "sr:match:" + id, marketId: "258", specifier: "total=8.5", outcomeId: "12" } }));
const SlipBook = createRequire(import.meta.url)("../shared/slip-book.js");
const slip = Object.assign({}, SlipBook, { worth: () => "", paying: (l) => (l || []).slice() });
const r = await BangBook.make(legs, { sport: 3, slip, fetch: fetchMock, name: (v) => v.game.home + " vs " + v.game.away });
const oddsAsks = seen.filter((s) => s[0].endsWith("match/odds")).map((s) => JSON.parse(s[1]));
const share = JSON.parse(seen.find((s) => s[0].endsWith("share"))[1]);
ok("Bangbet asked for baseball sr:sport:3 for each game", oddsAsks.length === 2 && oddsAsks.every((a) => a.sportId === "sr:sport:3"), oddsAsks);
ok("share payload carries Bangbet spelling/odds and sport 3", share.items.length === 2 && share.items.every((x) => x.sportId === "sr:sport:3" && x.specifiers === "total=8.5&" && x.odds === 1.91 && x.outcomeId === "12"), share);
ok("code made once, both legs verified in it", r.code === "Bxyz34" && r.legs.length === 2 && r.checked === true && !r.out.length, r);

console.log("slip bangbet double-tap: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
