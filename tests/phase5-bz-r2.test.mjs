/* Phase 5 cross-engine fixes, baseball, basketball issues 38-74 (only the ones present here).
   Made-up data only; page functions are extracted from index.html and run with stubs. */
import fs from "node:fs";
import * as E from "../worker/espn.js";

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) { pass++; console.log("ok - " + name); } else { fail++; console.log("FAIL - " + name, extra ?? ""); } };
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const grab = (name) => {
  const i = html.indexOf("function " + name); if (i < 0) throw new Error("missing " + name);
  let d = 0; const j = html.indexOf("{", i);
  for (let k = j; k < html.length; k++) { if (html[k] === "{") d++; if (html[k] === "}") { d--; if (!d) return html.slice(i, k + 1); } }
  throw new Error("unbalanced " + name);
};
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
const isFiniteVal = (v) => typeof v === "number" ? Number.isFinite(v) : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v));

/* 38: an empty place keeps its place, meetings stay paired by position */
{
  const els = { aFTH2H: { value: "5,,3" }, bFTH2H: { value: "4,2,1" }, a1HH2H: { value: "" }, b1HH2H: { value: "" } };
  const f = new Function("document", "BZ_CONFIG", "NaNv", grab("parseSeries") + grab("bzH2HFromInputs") + ";return { parseSeries, bzH2HFromInputs };")(
    { getElementById: (id) => els[id] }, { h2hMax: 10 }, NaN);
  const rows = f.bzH2HFromInputs();
  ok("38 missing meeting does not pair 3 with 2", rows.length === 2 && rows[0].ft === 9 && rows[1].home === 3 && rows[1].away === 1, rows);
  ok("38 parseSeries keeps the hole", JSON.stringify(f.parseSeries("aFTH2H")) === "[5,null,3]");
}

/* 39: empty/prefixed/foreign team id matches neither side */
{
  const bzMeetingRow = new Function("isFiniteVal", "NaNv", grab("bzMeetingRow") + ";return bzMeetingRow;")(isFiniteVal, NaN);
  const r = { id: "m", t: 1, h: { id: "1" }, a: { id: "2" }, hs: 5, as: 3, q: [[1, 0], [0, 0], [0, 0], [0, 0], [0, 0]] };
  ok("39 empty id -> null", bzMeetingRow(r, "") === null);
  ok("39 prefixed id -> null", bzMeetingRow(r, "t:1") === null);
  ok("39 real id still orients", bzMeetingRow(r, "1").home === 5 && bzMeetingRow(r, "2").home === 3);
  ok("74 fractional inning -> no first-five value", Number.isNaN(bzMeetingRow({ ...r, q: [[1.5, 0], [0, 0], [0, 0], [0, 0], [0, 0]] }, "1").h1Home));
}

/* 44: a failed tracker push schedules its own retry */
{
  let timers = [], synced = 0;
  const fakeSetTimeout = (fn, ms) => { timers.push({ fn, ms }); return timers.length; };
  const f = new Function("BZ_TEST_MODE", "window", "setTimeout", "syncPicksToWorker",
    "let g_bzSyncRetryTimer = null;" + grab("bzScheduleSyncRetry") + ";return { bzScheduleSyncRetry, timer: () => g_bzSyncRetryTimer };")(
    false, { __bzSyncFailures: 1 }, fakeSetTimeout, () => { synced++; });
  f.bzScheduleSyncRetry(); f.bzScheduleSyncRetry();
  ok("44 one retry timer scheduled", timers.length === 1 && timers[0].ms >= 30000, timers);
  timers[0].fn();
  ok("44 retry fires the sync again", synced === 1 && f.timer() === null);
  ok("44 push failure path schedules the retry", /\.catch\(\(e\) => \{ window\.__bzSyncFailures[^}]*bzScheduleSyncRetry\(\)/.test(html));
}

/* 52: a 429 is never retried at once */
ok("52 immediate retry excludes HTTP 429", /attempt === 0 && !\/HTTP 429\\b\/\.test/.test(html));

/* 57: a slower older fetch never overwrites the fresh cache entry */
{
  const cache = new Map(); let calls = 0; const resolvers = [];
  const fetchStub = () => new Promise((res) => { const n = ++calls; resolvers.push(() => res({ ok: true, status: 200, text: async () => JSON.stringify({ n }) })); });
  const fetchJson = await new AsyncFunction("_cache", "engineDebug", "g_fetchLog", "BZDB", "window", "fetch",
    "async " + grab("fetchJson") + ";return fetchJson;")(cache, () => {}, [], { log() {} }, {}, fetchStub);
  const slow = fetchJson("https://x.test/a", "t", 60000, 5000);
  const fresh = fetchJson("https://x.test/a", "t", 60000, 5000);
  resolvers[1](); await fresh;
  resolvers[0](); await slow;
  ok("57 fresh answer stays in cache", cache.get("https://x.test/a").d.n === 2, cache.get("https://x.test/a"));
}

/* 57: same for the auto market cache */
{
  const AP_MARKET_CACHE = Object.create(null); let calls = 0; const resolvers = [];
  const deps = {
    autoMarketCacheKey: () => "k", AP_MARKET_CACHE, AP_MARKET_TTL: 600000, window: {},
    bzVerifiedEventFromFixtureSnapshot: () => null,
    bzFetchVerifiedPrematchEvent: () => new Promise((res) => { const n = ++calls; resolvers.push(() => res({ ev: { markets: [] }, bookEventId: "ev" + n, id: "ev" + n })); }),
    bzLinesFromMarkets: () => ({ ft: { line: 8.5, fair: 0.5, overBook: {}, underBook: {} } }),
    BZ_ACTIVE_MARKETS: ["ft"], BZ_KNOWN_MARKETS: ["ft", "ml"], AUTO_MARKET_ID: { ft: 258 }, bzAvail: () => ({}), bzMarketLines: () => ({}), pruneAutoMarketCache: () => {},
  };
  const autoTotalMarketStatus = await new AsyncFunction(...Object.keys(deps), "async " + grab("autoTotalMarketStatus") + ";return autoTotalMarketStatus;")(...Object.values(deps));
  const slow = autoTotalMarketStatus({ markets: [] }, true);
  const fresh = autoTotalMarketStatus({ markets: [] }, true);
  resolvers[1](); await fresh;
  resolvers[0](); await slow;
  ok("57 fresh market answer stays cached", AP_MARKET_CACHE.k.value.bookEventId === "ev2", AP_MARKET_CACHE.k.value.bookEventId);
}

/* 65+66+67: 401 and an unusable summary flag the meetings incomplete, and the bad answer is not cached for the retry */
{
  for (const err of ["2026: espn_http_401", "bad1: espn_summary_unusable"]) {
    const cache = new Map();
    const f = await new AsyncFunction("BZ_WORKER_URL", "BZ_H2H_TTL_MS", "BZ_CONFIG", "_cache", "fetchJson", "bzMeetingRow", "NaNv",
      grab("bzBucket") + "async " + grab("bzFetchH2H") + ";return bzFetchH2H;")(
      "https://x.test", 3600000, { h2hMax: 10 }, cache,
      async (url) => { cache.set(url, { t: Date.now(), d: {} }); return { ok: true, meetings: [], errors: [err] }; },
      () => null, NaN);
    const rows = await f({ key: "mlb" }, "27", "28", Date.now());
    ok("65/66 " + err + " -> incomplete", !!rows.failed, rows.failed);
    ok("67 incomplete answer dropped from cache", cache.size === 0, cache.size);
  }
  const env = { BZ_BUCKET: { async get() { return null; }, async put() {} } };
  const now = Date.UTC(2026, 6, 2);
  const fetch66 = async (u) => {
    u = String(u);
    if (u.includes("/schedule")) return new Response(JSON.stringify({ events: /season=2026/.test(u) && /seasontype=2/.test(u)
      ? [{ id: "bad1", date: new Date(now - 864e5).toISOString(), competitions: [{ competitors: [{ team: { id: "27" } }, { team: { id: "28" } }] }] }] : [] }), { status: 200 });
    if (u.includes("summary")) return new Response(JSON.stringify({ header: { season: { type: 2 }, competitions: [{ date: new Date(now - 864e5).toISOString(),
      status: { type: { name: "STATUS_FINAL", completed: true, state: "post" } },
      competitors: [{ homeAway: "home", team: { id: "27" }, score: "5", linescores: [1, 0, 0, 0, 0, 4, 0, 0, 0].map((value) => ({ value })) }] }] } }), { status: 200 });
    return new Response("{}", { status: 404 });
  };
  const h = await E.headToHead(env, E.LEAGUE_BY_KEY.mlb, "27", "28", now, fetch66);
  ok("66 unusable summary is reported, not silently dropped", h.errors.some((x) => /espn_summary_unusable/.test(x)), h.errors);
}

/* 74: impossible innings/scores are not a final */
{
  const comp = (id, homeAway, score, ls) => ({ homeAway, team: { id, displayName: "T" + id }, score, linescores: ls.map((value) => ({ value })) });
  const mk = (hls, als, hs = "5", as = "3") => ({ events: [{ id: "e1", date: "2026-07-01T00:00:00Z", season: { type: 2 },
    status: { type: { name: "STATUS_FINAL", completed: true, state: "post" } },
    competitions: [{ status: { type: { name: "STATUS_FINAL", completed: true, state: "post" } },
      competitors: [comp("1", "home", hs, hls), comp("2", "away", as, als)] }] }] });
  const good = E.rowsOf(mk([2, 0, 0, 0, 0, 3, 0, 0, 0], [1, 0, 0, 0, 0, 2, 0, 0, 0]), "20260701")[0];
  ok("74 a real final still counts", E.validFinal(good) === true);
  const frac = E.rowsOf(mk([1.5, 0, 0, 0, 0, 3.5, 0, 0, 0], [true, 0, 0, 0, 0, 2, 0, 0, 0]), "20260701")[0];
  ok("74 fractional/boolean innings are not a final", !frac || E.validFinal(frac) === false, frac && frac.q);
  const blank = E.rowsOf(mk([2, 0, "", 0, 0, 3, 0, 0, 0], [1, 0, 0, 0, 0, 2, 0, 0, 0]), "20260701")[0];
  ok("74 blank inning invents no period", !blank || E.validFinal(blank) === false, blank && blank.q);
  const bzLiveRow = new Function(grab("bzLiveRow") + ";return bzLiveRow;")();
  const live = bzLiveRow({ id: "e", status: { type: { name: "STATUS_FINAL", completed: true, state: "post" } },
    competitions: [{ status: { type: { name: "STATUS_FINAL", completed: true, state: "post" }, period: 9 },
      competitors: [comp("1", "home", 5, [1.5, 0, 0, 0, 0, 3.5, 0, 0, 0]), comp("2", "away", 3, [1, 0, 0, 0, 0, 2, 0, 0, 0])] }] });
  ok("74 live row with fractional innings is not done", live.done === false, live);
}

console.log(`phase5-bz-r2: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
