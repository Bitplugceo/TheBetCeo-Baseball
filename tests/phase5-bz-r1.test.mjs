/* Phase 5 cross-engine fixes (basketball issues 1-37) in baseball. Made-up data only, no live services. */
import fs from "fs"; import vm from "vm"; import { createRequire } from "module";
const req = createRequire(import.meta.url), root = new URL("../", import.meta.url);
const html = fs.readFileSync(new URL("index.html", root), "utf8");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x))); } };

/* 2: unavailable form is not "failed" */
const why = req(new URL("shared/table-view.js", root).pathname).why({ grade: "A", chance: .7, h2h: "NONE", form: { status: "UNAVAILABLE", text: "Team A 3/3 (5 games needed)" }, projection: "9", line: "8.5", edge: "+.5", unit: " runs", required: "edge" }).join(" | ");
ok("2 why UNAVAILABLE says not enough games", why.includes("not enough games") && !why.includes("— failed"), why);
/* 3: missing match is plain text, not a throw */
ok("3 MatchOpen.link(null) is plain text", req(new URL("shared/match-open.js", root).pathname).link(null) === "NaN vs NaN");
/* 4: inherited names are not tiers */
const dq = req(new URL("shared/data-quality.js", root).pathname);
ok("4 tier constructor rejected, full kept", dq.make("constructor", 1) === null && JSON.stringify(dq.make("full", 1)) === '["full",1]');

/* index functions, extracted and executed */
function extract(name) { const i = html.indexOf("function " + name + "("); let d = 0; const j = html.indexOf("{", i); for (let k = j; k < html.length; k++) { if (html[k] === "{") d++; if (html[k] === "}") { d--; if (!d) return html.slice(i, k + 1); } } throw new Error(name); }
const boxes = {}; const ctx = { console, NaNv: NaN, BZ_CONFIG: { h2hMax: 10 }, BZ_MARKETS: { ft: 1, h1: 1, tth: 1, tta: 1, hcp: 1, ml: 1 }, BZ_LEAGUE_LIST: [{ key: "mlb", name: "USA - MLB" }],
  bzSided: (m) => m === "hcp" || m === "ml", isFiniteVal: (v) => typeof v === "number" ? Number.isFinite(v) : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)),
  _pct: (w, l) => w + l ? w / (w + l) * 100 : NaN, PLAYER_FIELDS: ["FTScored", "FTAllowed", "1HScored", "1HAllowed"], BZ_H2H_IDS: ["aFTH2H", "bFTH2H", "a1HH2H", "b1HH2H"],
  document: { getElementById: (id) => ({ value: boxes[id] || "" }) }, TableView: req(new URL("shared/table-view.js", root).pathname) };
vm.createContext(ctx); vm.runInContext(fs.readFileSync(new URL("shared/one-rule.js", root), "utf8"), ctx);
for (const f of ["bzH2HRequiredHits", "bzH2HLatest", "bzH2HEvidence", "bzFormEvidence", "bzMeetingRow", "leagueKeyOf", "normLeagueName", "_rec", "statsSig"]) vm.runInContext(extract(f), ctx);
const now = Date.now();
/* 1 (already correct): incomplete meetings are GAP and block */
ok("1 GAP blocks, failed list is GAP", ctx.engineRule.agree({ status: "GAP" }, { status: "PASS" }) === "meetings" && ctx.bzH2HEvidence(Object.assign([], { failed: "x" }), "ft", "OVER", 8.5).status === "GAP");
/* 15: editing the meeting boxes changes the signature, so typed meetings are read */
boxes.aFTH2H = "5,4"; const sig1 = ctx.statsSig(); boxes.aFTH2H = "9,9";
ok("15 statsSig covers the H2H boxes", sig1 !== ctx.statsSig());
/* 22: true / half runs are not scores; a real meeting still counts */
ok("22 meetingRow rejects true and half scores", ctx.bzMeetingRow({ id: "1", t: now, h: { id: "1" }, a: { id: "2" }, hs: true, as: 2.5, q: [[.5, 0], [0, 1], [0, 0], [0, 0], [0, 0]] }, "1") === null);
const real = ctx.bzMeetingRow({ id: "1", t: now, h: { id: "1" }, a: { id: "2" }, hs: 5, as: 3, q: [[1, 0], [0, 1], [2, 0], [0, 0], [1, 1]] }, "1");
ok("22 meetingRow keeps a real score", real && real.ft === 8 && real.h1 === 6, real);
/* 23: an impossible 0 total is not form/meetings evidence (0 in first five still is) */
const meet = (ft, i) => ({ eventId: "m" + i, t: now - i * 864e5, ft, h1: 0, tth: 0, tta: 0, hcp: 0, ml: 1 });
ok("23 zero ft meetings do not pass", ctx.bzH2HEvidence([meet(0, 1), meet(0, 2), meet(9, 3)], "ft", "UNDER", 8.5).status === "UNAVAILABLE");
const zeroGames = Array.from({ length: 10 }, () => ({ pf: 0, pa: 0, pf1: 0, pa1: 0 }));
ok("23 zero ft form is unavailable, zero h1 form still counts", ctx.bzFormEvidence({ A: zeroGames, B: zeroGames }, "ft", "UNDER", 8.5).status === "UNAVAILABLE" && ctx.bzFormEvidence({ A: zeroGames, B: zeroGames }, "h1", "UNDER", 4.5).status === "PASS");
/* 35: a void push is not a settled push */
const rec = ctx._rec([{ resultStatus: "push", actualScore: "VOID" }, { resultStatus: "push", actualScore: "4 - 4" }, { resultStatus: "void" }]);
ok("35 void push not counted as push/settled", rec.pushes === 1 && rec.settled === 1, rec);
/* 36 (already correct): league key of "constructor" is the string */
ok("36 leagueKeyOf constructor", ctx.leagueKeyOf("constructor") === "constructor");

/* phone-room: 5 retry, 6 clear, 9 second flush, 10 deleted value returns */
class Storage { constructor() { this.m = new Map(); this.quota = Infinity; } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(String(k)) ? this.m.get(String(k)) : null; }
  setItem(k, v) { k = String(k); v = String(v); let n = v.length + k.length; for (const [a, b] of this.m) if (a !== k) n += a.length + b.length; if (n > this.quota) throw new Error("quota"); this.m.set(k, v); }
  removeItem(k) { this.m.delete(String(k)); } clear() { this.m.clear(); } }
function makeIdb() { const data = new Map(); const idb = { data, fail: false, hold: false, pending: [],
  open() { const rq = {}; queueMicrotask(() => { rq.result = { createObjectStore() {}, transaction() { const t = {};
    t.objectStore = () => ({ put(v, k) { t._put = [k, v]; }, delete(k) { t._del = k; },
      openCursor() { const cur = {}; queueMicrotask(() => { for (const [k, v] of data) { cur.result = { key: k, value: v, continue() {} }; cur.onsuccess && cur.onsuccess(); } cur.result = null; cur.onsuccess && cur.onsuccess(); }); return cur; } });
    const finish = () => { if (idb.fail) { t.onerror && t.onerror(); return; } if (t._put) data.set(t._put[0], t._put[1]); if (t._del) data.delete(t._del); t.oncomplete && t.oncomplete(); };
    if (idb.hold) idb.pending.push(finish); else queueMicrotask(finish); return t; } }; rq.onsuccess && rq.onsuccess(); }); return rq; } }; return idb; }
function makeEnv(shared) { const timers = []; let tid = 0;
  const win = { localStorage: shared.ls, sessionStorage: shared.ss, PHONE_ROOM_CFG: { name: "BZ" }, location: { pathname: "/" }, addEventListener() {}, stop() {}, indexedDB: shared.idb };
  const c = { window: win, document: { cookie: "", addEventListener() {} }, Storage, console,
    setTimeout: (fn, ms) => { const id = ++tid; timers.push({ id, fn, ms }); return id; }, clearTimeout: (id) => { const i = timers.findIndex(t => t.id === id); if (i >= 0) timers.splice(i, 1); } };
  vm.createContext(c); vm.runInContext(fs.readFileSync(new URL("shared/phone-room.js", root), "utf8"), c);
  return { win, timers, runTimers() { timers.splice(0).forEach(t => t.fn()); } }; }
const tick = async (n = 15) => { for (let i = 0; i < n; i++) await Promise.resolve(); };
{ const ls = new Storage(), ss = new Storage(), idb = makeIdb(); ls.quota = 2000;
  const e = makeEnv({ ls, ss, idb }); await tick(); await e.win.phoneRoom.ready;
  ls.setItem("KEY", "v".repeat(500));
  idb.hold = true; const f1 = e.win.phoneRoom.flush(); let f2v = "pending"; const f2 = e.win.phoneRoom.flush().then(v => f2v = v);
  await tick(25); ok("9 second flush waits for the first", f2v === "pending" && !idb.data.has("KEY"), f2v);
  idb.hold = false; idb.pending.splice(0).forEach(f => f());
  ok("9 both flushes then report saved", await f1 === true && await f2 === true && (idb.data.get("KEY") || "").length === 500);
  ls.removeItem("KEY"); /* close before the delete flush runs */
  const e2 = makeEnv({ ls, ss, idb }); await tick(25); await e2.win.phoneRoom.ready; await tick();
  ok("10 deleted overflow value does not return", !ls.getItem("KEY"));
  await e2.win.phoneRoom.flush(); ok("10 large-storage copy is deleted", !idb.data.has("KEY"));
  ls.setItem("BZ_LOCK_TOKEN_V3", "t".repeat(600)); await e2.win.phoneRoom.flush(); await tick(); const held = ls.getItem("BZ_LOCK_TOKEN_V3") !== null; ls.removeItem("BZ_LOCK_TOKEN_V3"); const e3 = makeEnv({ ls, ss, idb }); await tick(25); await e3.win.phoneRoom.ready; await tick();
  ok("10 an unlock deleted just before closing does not return", held && ls.getItem("BZ_LOCK_TOKEN_V3") === null, held); /* the whole story: tests/pin-full-phone.test.mjs */ }
{ const ls = new Storage(), ss = new Storage(), idb = makeIdb(); ls.quota = 2000; idb.fail = true;
  const e = makeEnv({ ls, ss, idb }); await tick(); ls.setItem("KEY", "v".repeat(500));
  for (let i = 0; i < 12; i++) { e.runTimers(); await tick(25); }
  ok("5 a failed large-storage write keeps being retried", e.timers.length > 0, e.timers.length); }
{ const ls = new Storage(), ss = new Storage(), idb = makeIdb(); idb.data.set("ONLY", "x".repeat(100));
  ls.m.set("BZ_PHONE_ROOM_V1", JSON.stringify({ k: { ONLY: 1 }, r: 0 })); ss.m.set("BZ_PHONE_ROOM_V1#start", String(Date.now()));
  const e = makeEnv({ ls, ss, idb }); ls.clear(); await tick(30); await e.win.phoneRoom.ready; await tick();
  ok("6 clear() does not let a large-storage-only value return", !ls.getItem("ONLY"));
  await e.win.phoneRoom.flush(); ok("6 clear() deletes it from large storage", !idb.data.has("ONLY")); }

/* 26: a failed delete of the unlock token does not leave it readable */
{ const store = new Map([["BZ_LOCK_TOKEN_V3", JSON.stringify({ token: "old", exp: Date.now() + 36e5 })]]);
  const win = { ENGINE_LOCK_CFG: { base: "https://lock.test", key: "BZ_LOCK_TOKEN_V3", title: "Baseball" },
    fetch: async () => ({ status: 200, json: async () => ({ configured: false, locked: false }), clone() { return this; } }), addEventListener() {} };
  const c = { window: win, console, setInterval: () => 0, setTimeout, clearTimeout, URL, Request: class {},
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: () => { throw new Error("full"); } },
    document: { readyState: "loading", addEventListener() {}, getElementById: () => null, body: null } };
  c.globalThis = c; vm.createContext(c); vm.runInContext(fs.readFileSync(new URL("tools/engine-lock.client.js", root), "utf8"), c);
  ok("26 token readable before relock", win.__engineLock.token() === "old");
  win.engineRelock();
  ok("26 failed delete does not return the stale token", win.__engineLock.token() === "", win.__engineLock.token()); }

console.log((fail ? "FAIL" : "PASS") + " phase5 bz r1: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
