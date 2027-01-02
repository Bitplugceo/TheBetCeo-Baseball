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
/* one pick, one line: the same pick settled under two stored copies (or told twice) is one item */
export function pushDedupeItems(items) {
  const seen = new Set(), out = [];
  for (const x of (items || []).filter(Boolean)) { const k = x.id ? "id:" + x.id + "|" + x.st : [x.st, x.pk, x.mt, x.sc].join("|"); if (seen.has(k)) continue; seen.add(k); out.push(x); }
  return out;
}
export function pushSettledMessage(cfg, items) {
  items = pushDedupeItems(items); if (!items.length) return null;
  const line = (x) => (PUSH_ICON[x.st] || "") + " " + (x.pk || "pick") + (x.mt ? " · " + x.mt : "") + (x.sc ? " (" + x.sc + ")" : "");
  if (items.length === 1) {
    const x = items[0], word = { win: "WIN", loss: "LOSS", push: "PUSH", void: "VOID", final: "FINAL", off: "NOT PLAYED" }[x.st] || "";
    /* the sport's own name first (owner, 2 Jan 2027): under basketball's address the phone may name the host app, never this one */
    return { title: cfg.name + " · " + (PUSH_ICON[x.st] || "") + " " + word + " · " + (x.pk || "pick"), body: (x.mt || "") + (x.sc ? " · " + x.sc : ""), tag: cfg.engine + "-settled-" + Date.now() };
  }
  const c = (k) => items.filter((x) => x.st === k).length;
  const parts = [["win", "✅"], ["loss", "❌"], ["push", "➖"], ["void", "⚪"], ["final", "🏁"], ["off", "⏸"]].filter(([k]) => c(k)).map(([k, ic]) => c(k) + " " + ic);
  const shown = items.slice(0, 5).map(line); if (items.length > 5) shown.push("… and " + (items.length - 5) + " more in Tracked Picks");
  return { title: cfg.name + " · " + items.length + " settled: " + parts.join(" "), body: shown.join("\n"), tag: cfg.engine + "-settled-" + Date.now() };
}
/* Design (as in the owner's VCF app): a message is written down before it goes out, and it stays there until every phone has it: tried again after 1, 4, 16 and 64 minutes and then every two hours, for twelve hours.
   Each phone gets it once. A message that found no phone waits for one in the same time */
export const PUSH_KEEP_MS = 12 * 36e5, PUSH_OUT_MAX = 20;
/* Design (owner, 2 Jan 2027: no flood): the first settled batch goes at once; more settled picks inside
   PUSH_BATCH_MS are held and sent as ONE message when the window ends (the clock tick flushes them),
   or at once once PUSH_HELD_MAX are waiting. A pick already told (same id + result) is never told again,
   however many stored copies settle it; a corrected result (same id, other result) is told once. */
export const PUSH_BATCH_MS = 30 * 6e4, PUSH_HELD_MAX = 25, PUSH_SEEN_MS = 14 * 864e5;
const pushNewId = (now) => now.toString(36) + Math.random().toString(36).slice(2, 8);
function pushEnqueue(x, msg, now) { const id = pushNewId(now); x.out = x.out.concat({ id, at: now, next: now + 6e4, n: 0, had: [], msg }).slice(-PUSH_OUT_MAX); return id; }
export async function pushSettled(env, cfg, items) {
  try {
    items = pushDedupeItems(items); if (!items.length) return null;
    const now = Date.now(); let sendId = null, held = 0, fresh = 0;
    await pushChange(env, (x) => {
      sendId = null; held = 0; fresh = 0;
      x.seen = x.seen && typeof x.seen === "object" ? x.seen : {}; x.held = Array.isArray(x.held) ? x.held : [];
      for (const k of Object.keys(x.seen)) if (!(now - Number(x.seen[k]) < PUSH_SEEN_MS)) delete x.seen[k];
      const news = items.filter((it) => { if (!it.id) return true; const k = it.id + "|" + it.st; if (x.seen[k]) return false; x.seen[k] = now; return true; });
      fresh = news.length; if (!news.length) return;
      const keys = Object.keys(x.seen); if (keys.length > 600) keys.sort((a, b) => x.seen[a] - x.seen[b]).slice(0, keys.length - 600).forEach((k) => delete x.seen[k]);
      if (!x.held.length && now - (Number(x.lastSettledAt) || 0) >= PUSH_BATCH_MS) { x.lastSettledAt = now; sendId = pushEnqueue(x, pushSettledMessage(cfg, news), now); }
      else { x.held = pushDedupeItems(x.held.concat(news)); held = x.held.length; if (held >= PUSH_HELD_MAX) { const all = x.held; x.held = []; x.lastSettledAt = now; sendId = pushEnqueue(x, pushSettledMessage(cfg, all), now); held = 0; } }
    });
    if (sendId) return await pushOut(env, cfg, sendId);
    return fresh ? { held, sent: 0 } : { deduped: items.length, sent: 0 };
  } catch (e) { return { error: String(e && e.message || e) }; }
}
/* Design (owner, 2 Jan 2027: pause/reopen must not flap or flood): a league pause or reopen is only
   TOLD once it still stands at the next hourly trust pass (confirm window below). A reversal before
   that cancels both sides silently. The same news is not told again inside a day, and the opposite
   news waits at least six hours after the last told change. All confirmed changes of one pass are
   ONE batched message. The pause rules themselves are unchanged; this is only the telling. */
export const PUSH_LEAGUE_CONFIRM_MS = 50 * 6e4, PUSH_LEAGUE_SAME_MS = 24 * 36e5, PUSH_LEAGUE_FLIP_MS = 6 * 36e5;
export function pushLeagueMessage(cfg, rows) {
  if (!rows.length) return null;
  const paused = rows.filter((r) => r.kind === "paused"), open = rows.filter((r) => r.kind === "reopened");
  const title = cfg.name + " · " + (paused.length && open.length ? "League changes" : paused.length ? "⛔ League paused" + (paused.length > 1 ? " (" + paused.length + ")" : "") : "▶️ League reopened" + (open.length > 1 ? " (" + open.length + ")" : ""));
  const lines = rows.slice(0, 5).map((r) => (r.kind === "paused" ? "⛔ " + r.lg + " paused — picks NO PLAY, shadow learning continues" : "▶️ " + r.lg + " reopened — picks are back (on trial)"));
  if (rows.length > 5) lines.push("… and " + (rows.length - 5) + " more leagues");
  return { title, body: lines.join("\n"), tag: cfg.engine + "-league" };
}
export async function pushLeague(env, cfg, changes, leagues, now) {
  try {
    now = now || Date.now(); changes = Array.isArray(changes) ? changes : []; leagues = leagues || {};
    const kindOf = (c) => c && c.to === "paused" ? "paused" : c && c.from === "paused" && c.to === "probation" ? "reopened" : null;
    const changedNow = new Set(changes.map((c) => c && c.lg).filter(Boolean));
    let sendId = null, told = [], pending = 0;
    await pushChange(env, (x) => {
      sendId = null; told = [];
      x.league = x.league && typeof x.league === "object" ? x.league : {}; x.league.pending = x.league.pending || {}; x.league.told = x.league.told || {};
      const P = x.league.pending, T = x.league.told;
      /* changes first: a reversal of a still-untold change cancels BOTH sides (net state is what was
         last told, or nothing), so pause->reopen->pause inside the window never reaches the phone */
      for (const c of changes) {
        const kind = kindOf(c); if (!kind || !c.lg) continue;
        if (P[c.lg] && P[c.lg].kind !== kind) { delete P[c.lg]; if (T[c.lg] && T[c.lg].kind === kind) T[c.lg].at = now; continue; }
        if (P[c.lg]) continue; /* already waiting: the first moment stands */
        if (T[c.lg] && T[c.lg].kind === kind && now - Number(T[c.lg].at) < PUSH_LEAGUE_SAME_MS) continue;
        P[c.lg] = { kind, at: now };
      }
      /* then confirm what still stands; a league that changed again in this pass waits for the next */
      for (const lg of Object.keys(P)) {
        const p = P[lg], state = leagues[lg] && leagues[lg].state;
        const stands = p.kind === "paused" ? state === "paused" : state === "probation" || state === "ok";
        if (!stands) { delete P[lg]; continue; }
        if (changedNow.has(lg) || now - Number(p.at) < PUSH_LEAGUE_CONFIRM_MS) continue;
        if (T[lg] && T[lg].kind !== p.kind && now - Number(T[lg].at) < PUSH_LEAGUE_FLIP_MS) continue; /* opposite news too soon: it waits, and a flip back cancels it */
        told.push({ lg, kind: p.kind }); T[lg] = { kind: p.kind, at: now }; delete P[lg];
      }
      pending = Object.keys(P).length;
      if (told.length) sendId = pushEnqueue(x, pushLeagueMessage(cfg, told), now);
    });
    const out = { told: told.length, pending }; if (sendId) out.push = await pushOut(env, cfg, sendId); return out;
  } catch (e) { return { error: String(e && e.message || e) }; }
}
export async function pushOut(env, cfg, id) {
  const st = await pushLoad(env), m = st.out.find((x) => x.id === id); if (!m) return null;
  const left = st.subs.filter((s) => !s.off && m.had.indexOf(s.endpoint) < 0), r = left.length ? await pushSendAll(env, st, cfg, m.msg, true, new Set(m.had)) : null, code = (s) => (r && r.by ? r.by.get(s.endpoint) : 0), got = left.filter((s) => code(s) >= 200 && code(s) < 300).map((s) => s.endpoint), gone = left.filter((s) => [404, 410, -2].includes(code(s))).length;
  const done = st.subs.length > 0 && got.length + gone === left.length && (!left.length || m.had.length + got.length > 0);
  await pushChange(env, (x) => { const o = x.out.find((y) => y.id === id); if (!o) return; if (done) { x.out = x.out.filter((y) => y.id !== id); return; } o.had = o.had.concat(got); o.n += 1; o.next = Date.now() + Math.min(72e5, 6e4 * Math.pow(4, o.n - 1)); });
  const said = { sent: got.length, subs: st.subs.length }; if (r) said.codes = r.codes; return said;
}
/* at every tick of the clock: what is still owed, plus the held settled batch once its window ends */
export async function pushRetry(env, cfg) {
  try {
    if (!pushBucket(env)) return null; const now = Date.now(), st = await pushLoad(env);
    const heldDue = Array.isArray(st.held) && st.held.length && (st.held.length >= PUSH_HELD_MAX || now - (Number(st.lastSettledAt) || 0) >= PUSH_BATCH_MS);
    if (!heldDue && !st.out.some((m) => m.next <= now || now - m.at > PUSH_KEEP_MS)) return null;
    let mine = []; await pushChange(env, (x) => {
      mine = []; x.out = x.out.filter((m) => now - m.at <= PUSH_KEEP_MS);
      if (Array.isArray(x.held) && x.held.length && (x.held.length >= PUSH_HELD_MAX || now - (Number(x.lastSettledAt) || 0) >= PUSH_BATCH_MS)) {
        const all = x.held; x.held = []; x.lastSettledAt = now; mine.push(pushEnqueue(x, pushSettledMessage(cfg, all), now));
      }
      x.out.forEach((m) => { if (m.next <= now && !mine.includes(m.id)) { m.next = now + 10 * 6e4; mine.push(m.id); } });
    });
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
