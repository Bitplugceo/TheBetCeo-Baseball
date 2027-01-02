/* Notifications (owner, 2 Jan 2027): pause/reopen hysteresis, batch/dedupe instead of flood,
   offline shell, background settlement/learning with the app closed, ⚾ Baseball's own name.
   Run: node tests/notifications.test.mjs */
import fs from "fs";
import { pushSettled, pushRetry, pushLeague, pushSettledMessage, pushDedupeItems, PUSH_BATCH_MS } from "../worker/push.js";
import { cronSlot, claimOwed, releaseOwed, BZ_PUSH_CFG } from "../worker/bz-worker.js";
let pass = 0, fail = 0; const ok = (c, m, x) => { if (c) pass++; else { fail++; console.log("FAIL:", m, x === undefined ? "" : JSON.stringify(x).slice(0, 400)); } };
const cfg = BZ_PUSH_CFG;
ok(cfg.name === "⚾ Baseball", "push config carries baseball's own name", cfg);

/* a storage in memory (push state + cron watermark in one bucket, as live) */
const bucket = () => { const m = new Map(); let n = 0; return { m,
  get: async (k) => m.has(k) ? { etag: m.get(k)[1], text: async () => m.get(k)[0], json: async () => JSON.parse(m.get(k)[0]) } : null,
  put: async (k, v, o) => { const c = o && o.onlyIf; if (c && (c.etagMatches ? !m.has(k) || m.get(k)[1] !== c.etagMatches : c.etagDoesNotMatch === "*" && m.has(k))) return null; m.set(k, [String(v), "e" + ++n]); return { etag: "e" + n }; },
  list: async () => ({ objects: [] }), delete: async (k) => m.delete(k) }; };
const state = (B) => JSON.parse(B.m.get("push-v1/state.json")[0]);
const setState = (B, fn) => { const s = state(B); fn(s); B.m.set("push-v1/state.json", [JSON.stringify(s), "eX" + Math.random()]); };

/* message shape: own name first, duplicates inside one batch are one line */
{ const one = pushSettledMessage(cfg, [{ id: "a", st: "win", pk: "Over 8.5", mt: "A vs B", sc: "actual 9" }]);
  ok(one.title === "⚾ Baseball · ✅ WIN · Over 8.5" && /A vs B/.test(one.body), "single settled: ⚾ Baseball first", one);
  const dup = pushDedupeItems([{ id: "a", st: "win", pk: "x" }, { id: "a", st: "win", pk: "x" }, { id: "a", st: "loss", pk: "x" }, { st: "win", pk: "y", mt: "m" }, { st: "win", pk: "y", mt: "m" }]);
  ok(dup.length === 3, "same pick+result deduped, a correction is kept", dup);
  const many = pushSettledMessage(cfg, [{ id: "1", st: "win", pk: "a" }, { id: "2", st: "loss", pk: "b" }]);
  ok(/^⚾ Baseball · 2 settled:/.test(many.title), "batched settled: ⚾ Baseball first", many); }

/* flood control: first batch at once, the rest of the window is ONE held message; told picks never repeat */
{ const B = bucket(), env = { BZ_BUCKET: B };
  const r1 = await pushSettled(env, cfg, [{ id: "p1", st: "win", pk: "Over 8.5", mt: "A vs B" }]);
  ok(state(B).out.length === 1, "first settled batch goes at once (queued for the phones)", [r1, state(B).out.length]);
  const r2 = await pushSettled(env, cfg, [{ id: "p1", st: "win", pk: "Over 8.5", mt: "A vs B" }, { id: "p2", st: "loss", pk: "Under 7.5", mt: "C vs D" }]);
  const r3 = await pushSettled(env, cfg, [{ id: "p3", st: "win", pk: "Over 9.5", mt: "E vs F" }]);
  ok(state(B).out.length === 1 && state(B).held.length === 2, "inside the window: held, not a flood; the repeat of p1 is dropped", [r2, r3, state(B).held]);
  const r4 = await pushSettled(env, cfg, [{ id: "p2", st: "loss", pk: "Under 7.5", mt: "C vs D" }]);
  ok(r4.deduped === 1 && state(B).held.length === 2, "a pick already held/told is never told again", r4);
  /* window ends: the clock tick flushes the held picks as one message */
  setState(B, (s) => { s.lastSettledAt = Date.now() - PUSH_BATCH_MS - 1000; s.out = []; });
  await pushRetry(env, cfg);
  ok(state(B).held.length === 0 && state(B).out.length === 1 && /2 settled/.test(state(B).out[0].msg.title), "held batch flushes as one ⚾ message", state(B).out.map((o) => o.msg.title));
  /* a corrected result for the same pick is new news, told once */
  setState(B, (s) => { s.lastSettledAt = 0; s.out = []; });
  await pushSettled(env, cfg, [{ id: "p1", st: "loss", pk: "Over 8.5", mt: "A vs B" }]);
  ok(state(B).out.length === 1 && /LOSS/.test(state(B).out[0].msg.title), "correction win->loss is told", state(B).out.map((o) => o.msg.title)); }

/* league pause/reopen hysteresis: confirm before telling, flap cancels, batch, no repeats */
{ const B = bucket(), env = { BZ_BUCKET: B }, t0 = Date.UTC(2027, 0, 2, 12, 45);
  let r = await pushLeague(env, cfg, [{ lg: "MLB", from: "ok", to: "paused" }], { MLB: { state: "paused" } }, t0);
  ok(r.told === 0 && r.pending === 1 && !B.m.has("push-v1/state.json") === false && state(B).out.length === 0, "a fresh pause is not told at once", r);
  r = await pushLeague(env, cfg, [], { MLB: { state: "paused" } }, t0 + 30 * 6e4);
  ok(r.told === 0 && state(B).out.length === 0, "still inside the confirm window: silent", r);
  r = await pushLeague(env, cfg, [], { MLB: { state: "paused" } }, t0 + 61 * 6e4);
  ok(r.told === 1 && state(B).out.length === 1 && state(B).out[0].msg.title === "⚾ Baseball · ⛔ League paused" && /MLB paused/.test(state(B).out[0].msg.body), "a pause that still stands an hour later is told once, ⚾ first", [r, state(B).out.map((o) => o.msg)]);
  r = await pushLeague(env, cfg, [{ lg: "MLB", from: "ok", to: "paused" }], { MLB: { state: "paused" } }, t0 + 2 * 36e5);
  r = await pushLeague(env, cfg, [], { MLB: { state: "paused" } }, t0 + 3 * 36e5);
  ok(state(B).out.length === 1, "the same pause is not told again inside a day", state(B).out.length);
  /* flap: reopen then pause again before the reopen is confirmed = silence both ways */
  const t1 = t0 + 26 * 36e5;
  await pushLeague(env, cfg, [{ lg: "MLB", from: "paused", to: "probation" }], { MLB: { state: "probation" } }, t1);
  r = await pushLeague(env, cfg, [{ lg: "MLB", from: "probation", to: "paused" }], { MLB: { state: "paused" } }, t1 + 36e5);
  r = await pushLeague(env, cfg, [], { MLB: { state: "paused" } }, t1 + 3 * 36e5);
  ok(r.pending === 0 && state(B).out.length === 1, "pause/reopen flap before telling cancels silently", [r, state(B).out.length]);
  /* a real reopen, confirmed, batched with another league's pause into one message */
  const t2 = t1 + 24 * 36e5;
  await pushLeague(env, cfg, [{ lg: "MLB", from: "paused", to: "probation" }, { lg: "NPB", from: "ok", to: "paused" }, { lg: "KBO", from: "probation", to: "ok" }, { lg: "AAA", from: "paused", to: "new" }], { MLB: { state: "probation" }, NPB: { state: "paused" }, KBO: { state: "ok" }, AAA: { state: "new" } }, t2);
  r = await pushLeague(env, cfg, [], { MLB: { state: "ok" }, NPB: { state: "paused" } }, t2 + 61 * 6e4);
  const last = state(B).out[state(B).out.length - 1];
  ok(r.told === 2 && /League changes/.test(last.msg.title) && /MLB reopened/.test(last.msg.body) && /NPB paused/.test(last.msg.body), "confirmed reopen+pause: one batched message; probation->ok and formula resets are not news", [r, last.msg]); }

/* cron slots + watermark: missed slot catches up once, overlap cannot double-run, failure retries */
{ const at = Date.UTC(2027, 0, 2, 12, 47);
  ok(cronSlot("settle", at) === Date.UTC(2027, 0, 2, 12, 40) && cronSlot("learn", at) === Date.UTC(2027, 0, 2, 12, 45) && cronSlot("trust", at) === Date.UTC(2027, 0, 2, 12, 45) && cronSlot("tune", at) === Date.UTC(2027, 0, 2, 2, 25), "slots: settle 10m, learn :05s, trust :45, tune 02:25 UTC");
  ok(cronSlot("trust", Date.UTC(2027, 0, 2, 13, 3)) === Date.UTC(2027, 0, 2, 12, 45), "a tick after :45 still owns the missed trust slot (catch-up, not lost)");
  const B = bucket(), env = { BZ_BUCKET: B };
  const due1 = await claimOwed(env, at), due2 = await claimOwed(env, at + 2 * 6e4);
  ok(Object.keys(due1).sort().join() === "learn,settle,trust,tune" && Object.keys(due2).length === 0, "first tick claims every owed slot once; the next tick claims none of them again", [due1, due2]);
  await releaseOwed(env, "trust", due1.trust);
  const due3 = await claimOwed(env, at + 10 * 6e4);
  ok(due3.trust === due1.trust && !due3.tune, "a failed job gives its slot back for the next tick", due3); }

/* offline shell + own name in the app files */
{ const sw = fs.readFileSync(new URL("../sw-app.js", import.meta.url), "utf8");
  ok(/"manifest\.json", "icons\/app-192\.png", "icons\/app-512\.png", "apple-touch-icon\.png"/.test(sw), "install lays the offline shell (page, manifest, icons) ready");
  ok(/not the engine page/.test(sw) && /ENGINE_LOCK_CFG/.test(sw), "a README from the mirror never replaces the saved offline app");
  ok(/⚾ Baseball · " \+ title/.test(sw) && !/title \|\| "TheBetCeo"/.test(sw), "push titles are prefixed with ⚾ Baseball, never the host app's name");
  ok(/TTL: "259200"/.test(fs.readFileSync(new URL("../worker/push-01.js", import.meta.url), "utf8")), "push lives 3 days at the push service: an offline phone gets it when it returns");
  const man = JSON.parse(fs.readFileSync(new URL("../manifest.json", import.meta.url), "utf8"));
  ok(man.id === "./" && man.scope === "./" && man.name === "TheBetCeo ⚾" && man.short_name === "TheBetCeo ⚾", "manifest has its own id/scope and ⚾ name", man);
  const page = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  ok(page.includes('NAME = "⚾ Baseball"') && page.includes("settled\", NAME + \" · \" + news.length + \" settled\"") || page.includes('NAME + " · " + news.length + " settled"'), "in-app settled notices are batched under ⚾ Baseball");
  const worker = fs.readFileSync(new URL("../worker/bz-worker-01.js", import.meta.url), "utf8");
  ok(worker.indexOf("claimOwed") < worker.indexOf("legacyCron(env") && /if \(!awake\) return;/.test(worker.slice(worker.indexOf("claimOwed"))), "owed jobs are claimed before the asleep/cap return that stops only list/line work"); }

console.log("notifications tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
