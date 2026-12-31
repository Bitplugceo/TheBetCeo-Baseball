/* Supply wiring: context live inputs, MLB Stats/MET budgeted fetch,
   evidence/closing worker persistence, calibration producer, alternate ladder.
   SportyBet-listed only, price never shown, unknown wider, placeholders labelled. */
import fs from "node:fs";
let pass = 0, fail = 0;
const ok = (n, c) => c ? pass++ : (fail++, console.log("FAIL " + n));
const read = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");

/* page supply part, loaded with its batch neighbours */
const win = {};
const src = read("parts/08-engine/06-bz-batch2.js") + read("parts/08-engine/07-bz-batch3.js")
  + read("parts/08-engine/08-bz-batch4.js") + read("parts/08-engine/10-bz-batch6.js")
  + read("parts/08-engine/11-bz-supply.js");
const M = new Function("window", src + ";return {S:BZSupply,B4:BZBatch4};")(win);

/* context: live inputs become capped terms; unknown stays null -> wider */
const ctx = M.S.deriveContext({
  weather: { tempC: 31, windMs: 8, precipMm: 0 },
  umpire: { name: "A Ump", tendencyRuns: 0.05 },
  platoon: { advantage: 0.3 },
  bullpen: { homeReliefInnings3d: 12, awayReliefInnings3d: 6 },
});
ok("context live terms", ctx.weatherRuns > 0 && ctx.umpireRuns === 0.05 && ctx.platoonRuns > 0 && ctx.bullpenRuns !== null && ctx.placeholder === true);
const unk = M.S.deriveContext({ umpire: { name: "Name Only" } });
ok("unknown wider, never invented", unk.weatherRuns === null && unk.umpireRuns === null && unk.platoonRuns === null && unk.bullpenRuns === null
  && M.B4.context(unk).sigmaWiden > M.B4.context(ctx).sigmaWiden);
ok("roof closed weather known zero", M.S.deriveContext({ weather: { tempC: 35, windMs: 12, roof: "closed" } }).weatherRuns === 0);

/* alternate ladder: exact SportyBet-listed only, own price, no quarter/whole, best EV */
const cat = { known: true, exact: true, offered: (k, l) => k === "ft" && [8.5, 9.5].includes(l) };
const best = M.S.alternateLadder([
  { market: "ft", line: 8.5, side: "OVER", pick: "OVER 8.5", pSide: 0.55, pPush: 0, price: 2 },
  { market: "ft", line: 9.5, side: "OVER", pick: "OVER 9.5", pSide: 0.45, pPush: 0, price: 2.6 },
  { market: "ft", line: 7.5, side: "OVER", pick: "OVER 7.5", pSide: 0.9, pPush: 0, price: 2 },
  { market: "ft", line: 8.25, side: "OVER", pick: "x", pSide: 0.99, pPush: 0, price: 2 },
  { market: "ft", line: 9, side: "OVER", pick: "x", pSide: 0.99, pPush: 0.1, price: 2 },
  { market: "ml", line: 0.5, side: "OVER", pick: "x", pSide: 0.99, pPush: 0, price: 2 },
], cat);
ok("alternate best exact listed", best && best.line === 9.5);
ok("alternate unknown catalogue none", M.S.alternateLadder([{ market: "ft", line: 8.5, pick: "x", pSide: .9, price: 2 }], { known: false, exact: false, offered: () => true }) === null);
ok("alternate no price none", M.S.alternateLadder([{ market: "ft", line: 8.5, pick: "x", pSide: .9, price: null }], cat) === null);

/* calibration producer wiring from settled tracked picks, live-immediately */
const tracked = Array.from({ length: 120 }, (_, i) => ({ resultStatus: i % 2 ? "win" : "loss", prob: 0.6, paid: 2, marketKey: "ft" }))
  .concat([{ resultStatus: "push", prob: .6, paid: 2 }, { resultStatus: "pending", prob: .6, paid: 2 }]);
const cal = M.S.refreshCalibration(tracked, win);
ok("calibration producer wired", cal.rows.length === 120 && win.__bzCalibration && win.__bzCalibration.n === 120 && Array.isArray(win.__bzEvMarginRows) && win.__bzEvMarginRows.length === 120);
ok("calibration thin identity", M.S.refreshCalibration(tracked.slice(0, 5), {}).coeff.identity === true);

/* evidence payload: no price value anywhere */
const ev = M.S.evidenceRows([{ marketKey: "ft", line: 8.5, pick: "OVER 8.5", q: .6, qLo: .55, qHi: .65, bookable: true, paid: 1.91, priceReceipt: { price: 1.91, book: "sportybet" } }],
  { eventId: "sr:match:1", start: 2000000000000, home: "H", away: "A" }, 1000);
ok("evidence no price", ev.length === 1 && ev[0].id && !JSON.stringify(ev).includes("1.91") && !("paid" in ev[0]));

/* wiring in the live paths */
ok("ORDER supply part", read("parts/ORDER-index.html").includes("parts/08-engine/11-bz-supply.js"));
ok("predict legs alternate+context+calibration+evidence", /alternateLadder/.test(read("parts/08-engine/03-predict-legs-02.js"))
  && /refreshCalibration/.test(read("parts/08-engine/03-predict-legs-02.js"))
  && /postEvidence/.test(read("parts/08-engine/03-predict-legs-02.js")));
ok("run engine supply context", /BZSupply\.(cachedContext|contextFor)/.test(read("parts/09-predict/04-run-engine.js")));
ok("auto parlay supply context", /BZSupply\.contextFor/.test(read("parts/14-auto-parlay/08-predict-core.js")));
ok("worker routes wired", /supplyRoute/.test(read("worker/bz-worker-01.js")) && /\/bz\/supply/.test(read("worker/bz-worker-01.js")));
ok("tests.yml names supply test", read(".github/workflows/tests.yml").includes("tests/supply-wiring.test.mjs"));
ok("no invented odds key", !/ODDS_API_KEY|apiKey/.test(read("worker/supply.js")));

/* worker: budgeted MLB Stats + MET, cache, backoff, persistence */
const W = await import("../worker/supply.js");
function memBucket() {
  const m = new Map(); let n = 0;
  return { m,
    async get(k) { const o = m.get(k); return o ? { etag: o.etag, text: async () => o.body } : null; },
    async put(k, body, opts) { const cur = m.get(k); if (opts?.onlyIf?.etagDoesNotMatch === "*" && cur) return null;
      if (opts?.onlyIf?.etagMatches && (!cur || cur.etag !== opts.onlyIf.etagMatches)) return null;
      const etag = "e" + (++n); m.set(k, { body: String(body), etag }); return { etag }; },
    async list({ prefix }) { return { objects: [...m.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })), truncated: false }; } };
}
const start = Date.UTC(2026, 6, 2, 23, 0), now = start - 6 * 3600000;
const mlbJson = { dates: [{ games: [{ gamePk: 1, gameDate: new Date(start).toISOString(), doubleHeader: "N",
  teams: { home: { team: { name: "Colorado Rockies" }, probablePitcher: { fullName: "H Pitch", pitchHand: { code: "R" } } },
           away: { team: { name: "Miami Marlins" }, probablePitcher: { fullName: "A Pitch", pitchHand: { code: "L" } } } },
  venue: { name: "Coors Field", location: { defaultCoordinates: { latitude: 39.7559, longitude: -104.9942 } } },
  weather: { temp: "86", condition: "Clear", wind: "8 mph, Out To CF" },
  officials: [{ official: { fullName: "Plate Ump" }, officialType: "Home Plate" }],
  lineups: { homePlayers: [{ batSide: { code: "L" } }, { batSide: { code: "R" } }], awayPlayers: [{ batSide: { code: "R" } }, { batSide: { code: "R" } }] },
}] }] };
const metJson = { properties: { timeseries: [{ time: new Date(start).toISOString(), data: { instant: { details: { air_temperature: 30, wind_speed: 7 } },
  next_1_hours: { details: { precipitation_amount: 0 } } } }] } };
const calls = [];
const fetchFn = async (url, opts) => { calls.push({ url: String(url), ua: opts?.headers?.["User-Agent"] || "" });
  return new Response(JSON.stringify(String(url).includes("api.met.no") ? metJson : mlbJson), { status: 200, headers: { "Content-Type": "application/json" } }); };
const env = { BZ_BUCKET: memBucket() };
const req = () => new Request("https://x.test/bz/supply?home=" + encodeURIComponent("Colorado Rockies") + "&away=" + encodeURIComponent("Miami Marlins") + "&start=" + start);
let r = await W.supplyRoute(req(), env, { fetchFn, now });
let j = await r.json();
ok("supply live inputs", j.ok && j.live.weather.tempC === 30 && j.live.umpire.name === "Plate Ump" && j.live.umpire.tendencyRuns === null
  && j.live.platoon.advantage !== null && j.live.bullpen === null && j.placeholder === true && /MET Norway/.test(j.labels.join(" ")));
ok("mlb+met endpoints budgeted shape", calls.length === 2 && calls[0].url.startsWith("https://statsapi.mlb.com/api/v1/schedule?sportId=1")
  && calls[1].url.startsWith("https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=39.7559&lon=-104.9942") && /TheBetCeo/.test(calls[1].ua));
r = await W.supplyRoute(req(), env, { fetchFn, now: now + 60000 }); j = await r.json();
ok("supply cached, no new calls", j.ok && calls.length === 2);

/* refusal -> persisted backoff, unknown wider, no retry storm */
const env2 = { BZ_BUCKET: memBucket() }; let n2 = 0;
const refuse = async () => { n2++; return new Response("slow down", { status: 429, headers: { "Retry-After": "3600" } }); };
j = await (await W.supplyRoute(req(), env2, { fetchFn: refuse, now })).json();
ok("refusal unknown wider", j.ok && j.live.weather === null && /backoff|refused/.test(j.why));
j = await (await W.supplyRoute(req(), env2, { fetchFn: refuse, now: now + 60000 })).json();
ok("backoff stops calls", n2 === 1 && /backoff/.test(j.why));

/* evidence + closing persistence: immutable dedupe, no price, missed never backfilled */
const post = (path, body) => new Request("https://x.test" + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
j = await (await W.supplyRoute(post("/bz/evidence", { rows: ev }), env, { fetchFn, now })).json();
ok("evidence stored", j.ok && j.added === 1);
j = await (await W.supplyRoute(post("/bz/evidence", { rows: [Object.assign({}, ev[0], { pick: "CHANGED", paid: 9.99 })] }), env, { fetchFn, now })).json();
const evGet = await (await W.supplyRoute(new Request("https://x.test/bz/evidence?date=" + new Date(ev[0].start).toISOString().slice(0, 10)), env, { fetchFn, now })).json();
ok("evidence immutable dedupe no price", j.added === 0 && evGet.rows.length === 1 && evGet.rows[0].pick === "OVER 8.5" && !JSON.stringify(evGet).includes("9.99"));
j = await (await W.supplyRoute(post("/bz/closing", { rows: [
  { eventId: "sr:match:1", market: "ft", line: 8.5, at: start - 14 * 60000, start },
  { eventId: "sr:match:1", market: "ft", line: 9.5, at: start + 60000, start },
] }), env, { fetchFn, now })).json();
ok("closing after start refused", j.ok && j.added === 1 && j.refused === 1);
const cl = await (await W.supplyRoute(new Request("https://x.test/bz/closing?eventId=sr:match:1&start=" + (start) + "&now=" + (start + 60000)), env, { fetchFn, now: start + 60000 })).json();
ok("closing slots missed never backfilled", cl.observations.length === 1
  && cl.slots.find((s) => s.slot === "T-15").status === "captured"
  && cl.slots.find((s) => s.slot === "T-60").status === "missed_never_backfilled"
  && cl.slots.every((s) => !s.exactT2Claimed));

console.log(`supply-wiring: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
