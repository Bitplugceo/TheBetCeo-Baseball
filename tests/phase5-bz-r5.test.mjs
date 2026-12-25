/* Phase 5 cross-engine fixes, baseball, basketball issues 149-185: the analogues that were present.
   Made-up data only, no network (fetch is stubbed). Run: node tests/phase5-bz-r5.test.mjs */
import fs from "fs";
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log("FAIL:", msg); } };
function memBucket(init) {
  const m = new Map(Object.entries(init || {})); let n = 0;
  return { m,
    async get(k) { const o = m.get(k); return o ? { etag: o.etag, text: async () => o.body } : null; },
    async put(k, body, opts) { const cur = m.get(k); if (opts && opts.onlyIf && opts.onlyIf.etagDoesNotMatch === "*" && cur) return null; if (opts && opts.onlyIf && opts.onlyIf.etagMatches && (!cur || cur.etag !== opts.onlyIf.etagMatches)) return null; const etag = "e" + (++n); m.set(k, { body: typeof body === "string" ? body : JSON.stringify(body), etag }); return { etag }; },
    async delete(k) { m.delete(k); },
    async list({ prefix }) { return { objects: [...m.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })), truncated: false }; } };
}
const bucketOf = (obj) => memBucket(Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, { body: v, etag: "old" }])));

/* 152: the whole-slate run re-checks the minimum lead when a game is reached */
ok(/f\.start - Date\.now\(\) < MIN_LEAD_MIN \* 60e3/.test(fs.readFileSync(new URL("../tools/shadow-run.js", import.meta.url), "utf8")), "152 slate loop re-checks start before predicting");

/* 160/161/165: ESPN rows */
const E = await import("../worker/espn.js");
const S = await import("../worker/settle.js");
const evOf = (hs, as, qh, qa, name) => ({ events: [{ id: "1", date: "2026-07-01T00:00Z", season: { type: 2 }, status: { type: { state: "post", name: name || "STATUS_FINAL", completed: !name } }, competitions: [{ status: { type: { name: name || "STATUS_FINAL", completed: !name } }, competitors: [
  { homeAway: "home", team: { id: "1" }, score: hs, linescores: qh.map((v) => ({ value: v })) },
  { homeAway: "away", team: { id: "2" }, score: as, linescores: qa.map((v) => ({ value: v })) }] }] }] });
{ const r = E.rowsOf(evOf(null, 3, Array(9).fill(0), [3, ...Array(8).fill(0)]), "20260701")[0];
  ok(r.hs === null && !E.validFinal(r), "161 a missing score is not stored as 0"); }
{ const r = E.rowsOf(evOf(5.5, 0, [5.5, ...Array(8).fill(0)], Array(9).fill(0)), "20260701")[0];
  ok(r.hs === null && !E.validFinal(r), "161 a fractional score is refused"); }
{ const m = E.mergeRows([null, { id: "9", t: Date.now() }], { x: 1 }, [null], Date.now());
  ok(m.finals.length === 1 && m.sched.length === 0, "160 a corrupt stored slot does not throw and is dropped"); }
{ const r = E.rowsOf(evOf(0, 0, [], [], "STATUS_POSTPONED"), "20260701")[0];
  ok(r.void && r.post && S.verdict({ marketKey: "ft", side: "OVER", line: 8.5, hid: "1" }, r) === null, "165 a postponed game waits instead of voiding at once");
  ok(S.verdict({ marketKey: "ft", side: "OVER", line: 8.5, hid: "1" }, { void: true }).status === "void", "165 a cancelled game still voids at once"); }

/* 166: app mirror */
{ const w = fs.readFileSync(new URL("../worker/bz-worker.js", import.meta.url), "utf8"), src = w.slice(w.indexOf("const APP_MIRROR_ORIGIN"));
  globalThis.fetch = async () => new Response("x", { status: 200, headers: { ETag: '"a"' } });
  const route = new Function(src.replace("async function appMirrorRoute", "return async function appMirrorRoute"))();
  const ask = (p) => route(new Request("https://w" + p), new URL("https://w" + p), "/R/");
  ok((await ask("/app-mirror/x.constructor")).status === 404, "166 inherited Object names are not allowlisted extensions");
  ok((await ask("/app-mirror/%zz")).status === 400, "166 a malformed path is a clean 400");
  ok((await ask("/app-mirror/index.html")).status === 200, "166 index.html still served"); }

/* 167: Sportradar day cache */
const C = await import("../worker/cb-fallback.js");
{ const env = { BZ_BUCKET: memBucket() };
  globalThis.fetch = async () => new Response("{}", { status: 200 });
  ok((await C.srDay(env, "2026-07-01")).length === 0 && env.BZ_BUCKET.m.size === 0, "167 a wrong-shaped 200 is not cached");
  globalThis.fetch = async () => new Response(JSON.stringify({ doc: [{ data: { sport: { realcategories: [] } } }] }), { status: 200 });
  await C.srDay(env, "2026-07-01"); ok(env.BZ_BUCKET.m.size === 1, "167 a valid gismo body is cached"); }

/* 170/173: gate forgiveness and memo */
globalThis.__TN_GATE_GAP_MS = 0;
const G = await import("../worker/gate.js");
{ const gate = new G.SbGate(null, {}); gate.s.gap = 60000; gate.s.pauseMs = 600000;
  globalThis.fetch = async () => new Response("oops", { status: 500 });
  await gate.run({ path: "x", method: "GET", kind: "read", owner: "bz", reuseMs: 0, maxWaitMs: 1000 });
  ok(gate.s.gap === 60000 && gate.s.pauseMs === 600000, "170 a 500 does not narrow the gap or reset the pause");
  gate.s.nextAt = 0; globalThis.fetch = async () => new Response('{"bizCode":10000}', { status: 200 });
  await gate.run({ path: "x", method: "GET", kind: "read", owner: "bz", reuseMs: 0, maxWaitMs: 1000 });
  ok(gate.s.gap === 54000 && gate.s.pauseMs === 0, "170 a good answer still forgives"); }
{ const gate = new G.SbGate(null, {}); let calls = 0;
  globalThis.fetch = async () => { calls++; return new Response('{"bizCode":19001,"message":"booking not exist"}', { status: 200 }); };
  const req = { path: "orders/share/ABCD", method: "GET", kind: "book", owner: "bz", reuseMs: 120e3, maxWaitMs: 1000 };
  await gate.run(req); const second = await gate.run(req);
  ok(calls === 2 && !second.reused, "173 an error envelope is not reused from the memo"); }

/* 174: city alone does not pair the wrong team */
ok(C.teamSim({ name: "NY Yankees", key: "cd94-new-york-yankees" }, { n: "New York", m: "New York Mets" }) < 0.6, "174 Yankees do not score as Mets on the city alone");
ok(C.srPair([{ id: 1, uts: 1000, h: { n: "New York", m: "New York Mets" }, a: { n: "Boston", m: "Boston Red Sox" } }],
  { home: { name: "NY Yankees", key: "cd94-new-york-yankees" }, away: { name: "Boston Red Sox", key: "cd95-boston-red-sox" } }, 1000000) === null, "174 no pair for the wrong New York team");
ok(C.teamSim({ name: "PIT Pirates", key: "cd94-pittsburgh-pirates" }, { n: "Pittsburgh", m: "Pittsburgh Pirates" }) === 1, "174 the right team still matches exactly");

/* 175: dropped past the cap are counted refused */
const P = await import("../worker/picks.js");
{ const env = { BZ_BUCKET: memBucket() }, pick = (i) => ({ eventId: "sr:match:" + i, marketKey: "ft", side: "OVER", line: 8.5, eventDate: Date.now() + 864e5, lk: "mlb", espnId: "1", hid: "1", signature: "s" + i });
  const r = await P.picksPost(new Request("https://w", { method: "POST", body: JSON.stringify({ picks: Array.from({ length: 205 }, (_, i) => pick(i + 1)) }) }), env);
  ok(r.body.added === 200 && r.body.refused === 5, "175 picks past 200 are reported refused: " + JSON.stringify(r.body)); }

/* 176: corrupt stored state is quarantined before replacement */
const store = await import("../worker/store.js");
{ const env = { BZ_BUCKET: bucketOf({ "bz/v1/picks/default/2026-07-01.json": "{corrupt" }) };
  let err = ""; try { await store.update(env, "picks/default/2026-07-01.json", { rows: {} }, (d) => { d.rows = { a: 1 }; return d; }); } catch (e) { err = String(e && e.message || e); }
  const keys = [...env.BZ_BUCKET.m.keys()];
  ok(/store_corrupt/.test(err) && env.BZ_BUCKET.m.get("bz/v1/picks/default/2026-07-01.json").body === "{corrupt", "176+203 the write refuses and the corrupt original stands untouched");
  ok(keys.some((k) => k.includes(":unreadable-")) && env.BZ_BUCKET.m.get(keys.find((k) => k.includes(":unreadable-"))).body === "{corrupt", "176 the corrupt bytes are kept under a side key"); }

/* 177: corrupt stored list is a retryable error, not spliced into a 200 */
const L = await import("../worker/legacy.js");
{ const env = { BZ_BUCKET: bucketOf({ "bz/v1/sb/list/mlb.json": "{broken" }) };
  const r = await L.legacyRoute(new Request("https://w/sporty/bz/list"), env, {}, "b");
  ok(r.status === 503 && (await r.json()).error === "list_unreadable", "177 corrupt list answers 503");
  const env2 = { BZ_BUCKET: bucketOf({ "bz/v1/sb/list/mlb.json": JSON.stringify({ key: "mlb", events: [] }) }) };
  const r2 = await L.legacyRoute(new Request("https://w/sporty/bz/list"), env2, {}, "b");
  ok(r2.status === 200 && (await r2.json()).ok === true, "177 a good list still answers 200"); }

/* 163/178: push body cap is bytes, counted while reading */
const push = await import("../worker/push.js");
{ const env = { BZ_BUCKET: memBucket() }, cfg = { engine: "bz", name: "Baseball", subject: "https://x/" };
  const big = JSON.stringify({ x: "€".repeat(80000) }); /* 80,008 chars, 240,008 bytes */
  const r = await push.pushRoute(new Request("https://w/push-v1/status", { method: "POST", body: big }), new URL("https://w/push-v1/status"), env, cfg);
  ok(r.status === 413, "178 a multibyte body over the byte cap is refused 413");
  const r2 = await push.pushRoute(new Request("https://w/push-v1/status", { method: "POST", body: "{}" }), new URL("https://w/push-v1/status"), env, cfg);
  ok(r2.status === 200, "163 a small body still passes"); }

console.log("phase5 bz r5: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
