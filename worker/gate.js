/* LOCKED INPUT FILE. Owner order (21 Dec 2026): this code fetches or reads stats, fixtures or market lines. No AI model or developer may
   change, rename, refactor or "fix" it unless the owner asks for that change in their own words.
   tests/locked-inputs.test.mjs fails, and the worker is not deployed, when it is changed. */
/* Design: This is the only door to SportyBet for this worker; every request waits its turn here. */

/* LOCKED NOTE #1192: fixed for good, do not review or change. See LOCKED-NOTES.md. */
/* one line page every 10 minutes (owner's order of 29 Dec 2026), so that every page of lines is new within 30 minutes to an hour. The lines still come from Cloudbet first. Booking has its own lane and does not wait for it */
export const GAP_MS = 10 * 60e3;
export const BOOK_GAP_MS = 10000;
export const DAILY_CAP = 400;
const PAUSE_MIN_MS = 10 * 60e3, PAUSE_MAX_MS = 30 * 60e3;
const SB_BASE = "https://www.sportybet.com/api/ng/";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
export const READ_HEADERS = { "User-Agent": UA, Accept: "application/json", Referer: "https://www.sportybet.com/ng/", clientid: "web", operid: "2", platform: "web" };
export const BOOK_HEADERS = { "Content-Type": "application/json", Accept: "application/json", clientid: "web", operid: "2", platform: "web", "User-Agent": "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Mobile Safari/537.36" };

const gapMs = () => (typeof globalThis.__TN_GATE_GAP_MS === "number" ? globalThis.__TN_GATE_GAP_MS : GAP_MS);
const bookGapMs = () => (typeof globalThis.__TN_GATE_GAP_MS === "number" ? globalThis.__TN_GATE_GAP_MS : BOOK_GAP_MS);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/* LOCKED NOTE #1098: fixed for good, do not review or change. See LOCKED-NOTES.md. */
export const OWNERS = { bz: "baseball", ih: "ice hockey" };
export function ownerOf(req) { const o = String((req && req.owner) || "bz").toLowerCase(); return Object.prototype.hasOwnProperty.call(OWNERS, o) ? o : "bz"; }
export function turnHolder(T, owner, now, gap) {
  if (!T || T.last !== owner) return null;
  for (const o of Object.keys(T.want || {})) { if (o === owner) continue; const w = T.want[o] || 0; if (w >= (T.at || 0) && w > 0 && now - w <= gap + 120e3) return o; }
  return null;
}
const today = () => new Date().toISOString().slice(0, 10);
function limitedAnswer(status, text) {
  if (status === 429) return true;
  /* LOCKED NOTE #1105: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (/"bizCode"\s*:\s*19411(?![0-9])/.test(text || "") || /rate limit exceeded/i.test(text || "")) return true;
  if (status === 403 && /request blocked|could not be satisfied/i.test(text || "")) return true;
  return false;
}

/* what the storage gives back, repaired where it is damaged */
/* LOCKED NOTE #1112: fixed for good, do not review or change. See LOCKED-NOTES.md. */
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v), sound = (v) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0);
function cleanState(v) {
  const o = Object.assign({}, isObj(v) ? v : null);
  for (const k of ["nextAt", "pausedUntil", "pauseMs", "count", "limited", "lastLimitAt"]) o[k] = sound(o[k]);
  if (!/^\d{4}-\d\d-\d\d$/.test(String(o.day || ""))) { o.day = today(); }
  o.book = isObj(o.book) ? { nextAt: sound(o.book.nextAt), pausedUntil: sound(o.book.pausedUntil), pauseMs: sound(o.book.pauseMs) } : null;
  for (const k of ["last", "lastLimit"]) if (!isObj(o[k])) o[k] = null;
  if (!isObj(o.where)) o.where = null; if (!isObj(o.byOwner)) o.byOwner = null; else for (const k of Object.keys(o.byOwner)) if (k !== "day") o.byOwner[k] = sound(o.byOwner[k]);
  const T = isObj(o.turn) ? o.turn : {}, turn = (t) => ({ last: t && typeof t.last === "string" ? t.last : null, at: sound(t && t.at), want: Object.fromEntries(Object.entries(t && isObj(t.want) ? t.want : {}).map(([k, x]) => [k, sound(x)])) }); o.turn = { read: turn(T.read), book: turn(T.book) };
  delete o.gap; return o;
}

export class SbGate {
  constructor(state, env) {
    this.state = state; this.env = env; this.chains = { read: Promise.resolve(), book: Promise.resolve() }; this.memo = new Map();
    this.s = { nextAt: 0, pausedUntil: 0, pauseMs: 0, day: today(), count: 0, last: null, limited: 0, lastLimitAt: 0, book: null };
    this.fix = () => {
      if (!this.s.book) this.s.book = { nextAt: 0, pausedUntil: 0, pauseMs: 0 };
      if (!this.s.turn) this.s.turn = { read: { last: null, at: 0, want: {} }, book: { last: null, at: 0, want: {} } };
      if (!this.s.byOwner || this.s.byOwner.day !== today()) this.s.byOwner = { day: today() };
    };
    this.fix(); this.ready = this.load();
  }
  gap() { return gapMs(); }
  laneOf(req) { return req.kind === "book" ? "book" : "read"; }
  /* the state from the storage. When the storage fails, the gate goes on with the numbers in memory and asks the storage again at the next request; what was counted meanwhile is added */
  async load() {
    if (this.known || !(this.state && this.state.storage)) return;
    /* LOCKED NOTE #1102: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    let v; try { v = await this.state.storage.get("gate"); } catch (_e) { return; }
    if (this.known) return; this.known = true; const m = this.s; if (!v) return;
    this.s = Object.assign({}, m, cleanState(v)); this.fix();
    /* LOCKED NOTE #1111: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (m.count && m.day === this.s.day) this.s.count += m.count; else if (m.count && m.day > this.s.day) { this.s.day = m.day; this.s.count = m.count; }
    for (const [a, b] of [[this.s, m], [this.s.book, m.book]]) for (const k of ["nextAt", "pausedUntil", "pauseMs"]) a[k] = Math.max(a[k] || 0, b[k] || 0);
  }
  /* a storage that fails never takes an answer away */
  /* LOCKED NOTE #1120: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  async save() { if (!(this.state && this.state.storage)) return; await this.load(); if (!this.known) return; try { await this.state.storage.put("gate", this.s); } catch (_e) { } }
  newDay() { if (this.s.day !== today()) { this.s.day = today(); this.s.count = 0; } }
  async locate() {
    const w = this.s.where; if (w && Date.now() - w.at < 6 * 3600e3) return;
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 5000);
      const txt = await (await fetch("https://www.cloudflare.com/cdn-cgi/trace", { signal: ctl.signal })).text(); clearTimeout(t);
      const kv = Object.fromEntries(txt.split("\n").map((l) => l.split("=")).filter((a) => a.length === 2));
      this.s.where = { at: Date.now(), colo: kv.colo || null, loc: kv.loc || null }; await this.save();
    } catch (_e) { }
  }
  /* LOCKED NOTE #1115: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  status() { return { where: this.s.where || null, nextAt: this.s.nextAt, pausedUntil: this.s.pausedUntil, pauseMs: this.s.pauseMs, today: today(), count: this.s.day === today() ? this.s.count : 0, cap: DAILY_CAP, gapMs: this.gap(), baseGapMs: gapMs(), last: this.s.last, limitedTotal: this.s.limited, lastLimitAt: this.s.lastLimitAt, book: this.s.book, turn: this.s.turn, byOwner: this.s.byOwner && this.s.byOwner.day === today() ? this.s.byOwner : { day: today() }, owners: OWNERS }; }

  run(req) {
    const lane = this.laneOf(req);
    /* LOCKED NOTE #1121: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const since = Date.now(), p = this.chains[lane].then(() => this.one(req, since));
    this.chains[lane] = p.catch(() => {});
    return p;
  }
  async one(req, since) {
    await this.ready; await this.load();
    const now0 = Date.now(), held = Math.max(0, now0 - (since || now0)), most = req.maxWaitMs == null || !Number.isFinite(Number(req.maxWaitMs)) ? 30000 : Number(req.maxWaitMs), key = (req.method || "GET") + " " + req.path;
    this.newDay();
    if (!this.s.byOwner || this.s.byOwner.day !== today()) this.s.byOwner = { day: today() };
    const owner = ownerOf(req);
    if ((req.method || "GET") === "GET" && req.reuseMs > 0) { const m = this.memo.get(key); if (m && now0 - m.at < req.reuseMs) return { gate: "ok", status: m.status, text: m.text, at: m.at, reused: true }; }
    const book = this.laneOf(req) === "book", L = book ? this.s.book : this.s;
    if (now0 < L.pausedUntil) return { gate: "paused", retryAt: L.pausedUntil, reason: "SportyBet asked us to slow down; " + (book ? "booking" : "reading") + " paused until " + new Date(L.pausedUntil).toISOString() };
    if (this.s.count >= DAILY_CAP) return { gate: "cap", reason: "daily SportyBet request ceiling (" + DAILY_CAP + ") reached" };
    const laneGap = book ? bookGapMs() : this.gap(), T = this.s.turn[book ? "book" : "read"];
    T.want = T.want || {}; T.want[owner] = now0;
    const next = turnHolder(T, owner, now0, laneGap);
    if (next) { const retryAt = Math.max(L.nextAt, now0) + laneGap; await this.save(); return { gate: "busy", turn: next, retryAt, reason: "the " + OWNERS[next] + " engine's turn at SportyBet (the " + OWNERS[owner] + " engine went last)" }; }
    const wait = Math.max(0, L.nextAt - now0);
    /* the time in the queue counts too: a booking that waited longer than its page does is refused, not sent late. 0 is: do not wait */
    /* LOCKED NOTE #1104: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    /* LOCKED NOTE #1110: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (held + wait > most && (wait || held > 1000)) { await this.save(); return { gate: "busy", retryAt: Math.max(L.nextAt, now0), reason: "SportyBet queue busy for " + Math.round((held + wait) / 1000) + " s" }; }
    /* the request is counted before the wait, and written down before it is sent: neither the other lane nor a restart can forget it */
    this.s.count++; if (wait) { await sleep(wait); if (this.s.day !== today()) this.newDay(), this.s.count++; }
    if (this.s.byOwner.day !== today()) this.s.byOwner = { day: today() };
    L.nextAt = Date.now() + laneGap;
    /* LOCKED NOTE #1113: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    /* LOCKED NOTE #1119: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    T.last = owner; T.at = Date.now(); this.s.byOwner[owner] = (this.s.byOwner[owner] || 0) + 1; await this.save();
    let status = 0, text = "";
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), req.kind === "book" ? 15000 : 20000);
      const res = await fetch(SB_BASE + req.path, { method: req.method || "GET", headers: req.method === "POST" ? BOOK_HEADERS : READ_HEADERS, body: req.body || undefined, signal: ctl.signal });
      status = res.status; text = await res.text(); clearTimeout(t);
    } catch (e) { this.s.last = { at: Date.now(), path: req.path, kind: req.kind, error: String(e && e.message || e) }; await this.save(); return { gate: "error", error: "sportybet_fetch_failed: " + String(e && e.message || e) }; }
    const at = Date.now();
    if (limitedAnswer(status, text)) {
      L.pauseMs = Math.min(PAUSE_MAX_MS, L.pauseMs ? L.pauseMs * 2 : PAUSE_MIN_MS);
      L.pausedUntil = at + L.pauseMs; this.s.limited++; this.s.lastLimitAt = at;
      this.s.last = { at, path: req.path.slice(0, 120), kind: req.kind, owner, status, limited: true, sample: String(text || "").replace(/\s+/g, " ").slice(0, 240) };
      await this.save();
      return { gate: "limited", status, text: text.slice(0, 300), retryAt: L.pausedUntil, reason: "SportyBet rate limit; " + (book ? "booking" : "SportyBet reads") + " paused for " + Math.round(L.pauseMs / 60000) + " min" };
    }
    const good = status === 200 && !/"bizCode"\s*:\s*(?!10000\b)\d+/.test(text || ""); /* only a good answer forgives: a 5xx or an error envelope breaks the run */
    /* LOCKED NOTE #197: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (good) L.pauseMs = 0; this.s.last = { at, path: req.path.slice(0, 120), kind: req.kind, owner, status };
    /* LOCKED NOTE #198: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if ((req.method || "GET") === "GET" && good && req.reuseMs > 0) { this.memo.set(key, { at, status, text }); if (this.memo.size > 12) this.memo.delete(this.memo.keys().next().value); }
    await this.save();
    return { gate: "ok", status, text, at };
  }

  async fetch(request) {
    const u = new URL(request.url);
    if (u.pathname === "/status") { await this.ready; await this.locate(); return Response.json(this.status()); }
    const req = await request.json();
    const r = await this.run(req); const text = r.text || ""; const meta = Object.assign({}, r); delete meta.text;
    return new Response(text, { headers: { "X-Gate": JSON.stringify(meta) } });
  }
}

let localGate = null;
/* Design: Baseball stands in the tennis engine's Cloudflare account and shares its one door to SportyBet: binding SB_SHARED_GATE, class SbGate of the worker thebetceo-tennis. The
   ten minutes between two reads and the daily cap are counted there, for both engines together. Without that binding nothing is sent at all: this worker never goes to SportyBet by
   itself. The gate in this file runs in the tests only (env.TEST_LOCAL_GATE). */
export const SHARED_GATE_NAME = "tennis";
const shared = (env) => !!(env && env.SB_SHARED_GATE && typeof env.SB_SHARED_GATE.idFromName === "function");
const gateStub = (env) => env.SB_SHARED_GATE.get(env.SB_SHARED_GATE.idFromName(SHARED_GATE_NAME));
export function gateMode(env) { return shared(env) ? "shared with tennis" : env && env.TEST_LOCAL_GATE ? "in-process (tests only)" : "closed: no shared gate"; }
export async function sbGate(env, req) {
  if (shared(env)) {
    let timer = 0;
    try {
      /* the gate waits at most maxWaitMs and gives SportyBet at most 20 seconds more; one that is still silent 5 seconds later hangs */
      /* LOCKED NOTE #1094: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      const wait = req.maxWaitMs == null || !Number.isFinite(Number(req.maxWaitMs)) ? 30000 : Math.max(0, Number(req.maxWaitMs));
      return await Promise.race([(async () => {
        const r = await gateStub(env).fetch("https://gate/run", { method: "POST", body: JSON.stringify(Object.assign({ owner: "bz" }, req)) }), text = await r.text();
        let meta; try { meta = JSON.parse(r.headers.get("X-Gate") || "{}"); } catch (_e) { meta = { gate: "error", error: "gate_reply_unreadable" }; }
        if (!meta.gate) meta = { gate: "error", error: "gate_reply_unreadable" }; meta.text = text; return meta;
      })(), new Promise((_ok, no) => { timer = setTimeout(() => no(new Error("gate_timeout")), wait + 25000); })]);
    } catch (e) { return { gate: "error", error: "shared_gate_unreachable: " + String(e && e.message || e).slice(0, 120) }; } finally { clearTimeout(timer); }
  }
  if (!(env && env.TEST_LOCAL_GATE)) return { gate: "error", error: "shared SportyBet gate binding missing" };
  if (!localGate) localGate = new SbGate(null, env);
  return localGate.run(req);
}
export async function gateStatus(env) {
  if (shared(env)) { try { return await (await gateStub(env).fetch("https://gate/status")).json(); } catch (e) { return { error: String(e && e.message || e).slice(0, 120), pausedUntil: Date.now() + 60e3 }; } }
  if (!(env && env.TEST_LOCAL_GATE)) return { error: "shared SportyBet gate binding missing", pausedUntil: Date.now() + 60e3 };
  if (!localGate) localGate = new SbGate(null, env);
  return localGate.status();
}
export function _resetLocalGate() { localGate = null; }
export async function sbJson(env, path, opt) {
  const r = await sbGate(env, Object.assign({ path, method: "GET", kind: "read", reuseMs: 0, maxWaitMs: 30000 }, opt || {}));
  if (r.gate !== "ok") return { error: "gate_" + r.gate, reason: r.reason || r.error || null, retryAt: r.retryAt || null };
  let body; try { body = JSON.parse(r.text); } catch (_e) { return { error: "sportybet_http_" + r.status + "_not_json", reason: String(r.text || "").slice(0, 160) }; }
  if (!body || body.bizCode !== 10000) return { error: "sportybet_bizcode_" + (body && body.bizCode), reason: body && (body.message || body.innerMsg) || null };
  /* LOCKED NOTE #1118: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (r.status && (r.status < 200 || r.status > 299)) return { error: "sportybet_http_" + r.status, reason: "an error page with a good code in it" };
  return { body, at: r.at, reused: !!r.reused, text: r.text };
}
