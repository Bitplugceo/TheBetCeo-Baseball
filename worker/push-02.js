/* Split part 2 of 3 of worker/push.js (maximum-split pilot; behaviour unchanged). */
import { PUSH_HOSTS, PUSH_MAX_SUBS, pushB64u, pushBucket, pushChange, pushKeysUsable, pushLoad, pushSendOne, pushUnb64u, pushVapid } from "./push-01.js";
export async function pushSendAll(env, st, cfg, msg, settled, skip) {
  const subs = Array.isArray(st.subs) ? st.subs : []; if (!subs.length) return { sent: 0, subs: 0 };
  const vapid = await pushVapid(env, st); const res = [], codes = new Map();
  for (const s of subs) {
    if (settled && s.off) continue;
    if (skip && skip.has(s.endpoint)) continue;
    let code = 0; try { code = await pushSendOne(s, msg, vapid, cfg.subject); } catch (e) { code = await pushKeysUsable(s) ? -1 : -2; }
    res.push(code); codes.set(s.endpoint, code);
  }
  if (!res.length) return { sent: 0, subs: subs.length }; /* every phone has this kind switched off: nothing was sent, so nothing is written down */
  const gone = (s) => codes.get(s.endpoint) === 404 || codes.get(s.endpoint) === 410 || codes.get(s.endpoint) === -2;
  try { await pushChange(env, (x) => {
    x.gone = (x.subs || []).filter(gone).map((s) => ({ endpoint: s.endpoint, auth: s.keys && s.keys.auth, off: !!s.off, at: Date.now() })).concat(x.gone || []).slice(0, 12); x.subs = (x.subs || []).filter((s) => !gone(s)).map((s) => codes.has(s.endpoint) ? Object.assign(s, { lastCode: codes.get(s.endpoint), lastAt: Date.now() }) : s); x.sentAt = Date.now();
    x.log = [{ at: Date.now(), title: String(msg.title || "").slice(0, 80), codes: res }].concat(Array.isArray(x.log) ? x.log : []).slice(0, 20);
  }); } catch (_log) { /* the messages are out, so the true number goes back even if the diary could not be written */ }
  return { sent: res.filter((c) => c >= 200 && c < 300).length, subs: subs.length, codes: res, by: codes };
}
export const PUSH_ICON = { win: "✅", loss: "❌", push: "➖", void: "⚪", final: "🏁", off: "⏸" };
export function pushSettledMessage(cfg, items) {
  items = (items || []).filter(Boolean); if (!items.length) return null;
  const line = (x) => (PUSH_ICON[x.st] || "") + " " + (x.pk || "pick") + (x.mt ? " · " + x.mt : "") + (x.sc ? " (" + x.sc + ")" : "");
  if (items.length === 1) {
    const x = items[0], word = { win: "WIN", loss: "LOSS", push: "PUSH", void: "VOID", final: "FINAL", off: "NOT PLAYED" }[x.st] || "";
    return { title: (PUSH_ICON[x.st] || "") + " " + word + " · " + (x.pk || cfg.name), body: (x.mt || "") + (x.sc ? " · " + x.sc : ""), tag: cfg.engine + "-settled-" + Date.now() };
  }
  const c = (k) => items.filter((x) => x.st === k).length;
  const parts = [["win", "✅"], ["loss", "❌"], ["push", "➖"], ["void", "⚪"], ["final", "🏁"], ["off", "⏸"]].filter(([k]) => c(k)).map(([k, ic]) => c(k) + " " + ic);
  const shown = items.slice(0, 5).map(line); if (items.length > 5) shown.push("… and " + (items.length - 5) + " more in Tracked Picks");
  return { title: cfg.name + " · " + items.length + " settled: " + parts.join(" "), body: shown.join("\n"), tag: cfg.engine + "-settled-" + Date.now() };
}
/* Design (as in the owner's VCF app): a message is written down before it goes out, and it stays there until every phone has it: tried again after 1, 4, 16 and 64 minutes and then every two hours, for twelve hours.
   Each phone gets it once. A message that found no phone waits for one in the same time */
export const PUSH_KEEP_MS = 12 * 36e5, PUSH_OUT_MAX = 20;
export async function pushSettled(env, cfg, items) {
  try {
    const msg = pushSettledMessage(cfg, items); if (!msg) return null; const now = Date.now(), id = now.toString(36) + Math.random().toString(36).slice(2, 8);
    await pushChange(env, (x) => { x.out = x.out.concat({ id, at: now, next: now + 6e4, n: 0, had: [], msg }).slice(-PUSH_OUT_MAX); }); return await pushOut(env, cfg, id);
  } catch (e) { return { error: String(e && e.message || e) }; }
}
export async function pushOut(env, cfg, id) {
  const st = await pushLoad(env), m = st.out.find((x) => x.id === id); if (!m) return null;
  const left = st.subs.filter((s) => !s.off && m.had.indexOf(s.endpoint) < 0), r = left.length ? await pushSendAll(env, st, cfg, m.msg, true, new Set(m.had)) : null, code = (s) => (r && r.by ? r.by.get(s.endpoint) : 0), got = left.filter((s) => code(s) >= 200 && code(s) < 300).map((s) => s.endpoint), gone = left.filter((s) => [404, 410, -2].includes(code(s))).length;
  const done = st.subs.length > 0 && got.length + gone === left.length && (!left.length || m.had.length + got.length > 0);
  await pushChange(env, (x) => { const o = x.out.find((y) => y.id === id); if (!o) return; if (done) { x.out = x.out.filter((y) => y.id !== id); return; } o.had = o.had.concat(got); o.n += 1; o.next = Date.now() + Math.min(72e5, 6e4 * Math.pow(4, o.n - 1)); });
  const said = { sent: got.length, subs: st.subs.length }; if (r) said.codes = r.codes; return said;
}
/* at every tick of the clock: what is still owed */
export async function pushRetry(env, cfg) {
  try {
    if (!pushBucket(env)) return null; const now = Date.now(), st = await pushLoad(env); if (!st.out.some((m) => m.next <= now || now - m.at > PUSH_KEEP_MS)) return null;
    let mine = []; await pushChange(env, (x) => { mine = []; x.out = x.out.filter((m) => now - m.at <= PUSH_KEEP_MS); x.out.forEach((m) => { if (m.next <= now) { m.next = now + 10 * 6e4; mine.push(m.id); } }); });
    const all = []; for (const id of mine) all.push(await pushOut(env, cfg, id)); return { tried: mine.length, sent: all.reduce((n, r) => n + (r && r.sent || 0), 0) };
  } catch (e) { return { error: String(e && e.message || e) }; }
}
/* the address of a phone and its two keys, checked: { rec } or { error } */
export async function pushCleanSub(s, off) {
  let host = ""; try { const u = new URL(String(s && s.endpoint || "")); host = u.protocol === "https:" && !u.port && !u.username && !u.password && !u.hash ? u.hostname : ""; /* no other door, name or mark in it */ } catch (_e) { host = ""; }
  if (!PUSH_HOSTS.test(host)) return { error: "endpoint_not_a_push_service" }; if (String(s.endpoint).length > 4000) return { error: "endpoint_too_long" }; /* a cut address could never be reached and never be taken off */
  const keys = s.keys || {}; let pk = null, au = null; try { pk = pushUnb64u(keys.p256dh); au = pushUnb64u(keys.auth); if (pk.length !== 65 || au.length !== 16) throw 0; await crypto.subtle.importKey("raw", pk, { name: "ECDH", namedCurve: "P-256" }, false, []); /* a key that is none could never be written to */ } catch (_e) { return { error: "bad_keys" }; }
  return { rec: { endpoint: String(s.endpoint), keys: { p256dh: pushB64u(pk), auth: pushB64u(au) }, at: Date.now(), off: off === true } };
}
/* Design (as in the owner's VCF app): a phone that was given a new address tells it by itself, with the app closed, so without the PIN. It proves with its old address and the secret of it, which only that phone and this server know,
   that it is a phone the owner signed up. Nothing else can be done or read here. A phone whose old address is dead already is remembered for 30 days */
export async function pushRenew(request, url, env) {
  if (url.pathname !== "/push-v1/renew") return null;
  const H = { "Content-Type": "application/json", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "POST, OPTIONS" }, out = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: H });
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: H }); if (request.method !== "POST") return out({ ok: false, error: "method_not_allowed" }, 405); if (!pushBucket(env)) return out({ ok: false, error: "no_store" }, 503);
  let body = null; try { const rd = request.body.getReader(), dec = new TextDecoder(); let t = ""; for (;;) { const c = await rd.read(); if (c.done) break; t += dec.decode(c.value, { stream: true }); if (t.length > 12000) { rd.cancel().catch(() => {}); return out({ ok: false, error: "too_large" }, 413); } } body = JSON.parse(t); } catch (_e) { body = null; }
  const old = body && body.old, no = () => out({ ok: false, error: "unknown_phone" }, 403); if (!old || typeof old.endpoint !== "string" || typeof old.auth !== "string" || !old.auth) return no();
  const c = await pushCleanSub(body.sub, false); if (c.error) return out({ ok: false, error: c.error }, 400);
  const is = (s) => s && s.endpoint === old.endpoint && String(s.keys && s.keys.auth || s.auth || "") === old.auth.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  let st; try { st = await pushLoad(env); } catch (_e) { return out({ ok: false, error: "store_not_readable" }, 503); } if (!st.subs.concat(st.gone).some(is)) return no();
  let done = false; await pushChange(env, (x) => { const was = x.subs.concat(x.gone).find(is); done = !!was; if (!was) return; x.subs = [Object.assign({}, c.rec, { off: !!was.off })].concat(x.subs.filter((s) => !is(s) && s.endpoint !== c.rec.endpoint)).slice(0, PUSH_MAX_SUBS); x.gone = x.gone.filter((s) => !is(s)); });
  return done ? out({ ok: true }) : no();
}
