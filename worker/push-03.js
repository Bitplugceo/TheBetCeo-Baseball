/* Split part 3 of 3 of worker/push.js (maximum-split pilot; behaviour unchanged). */
import { PUSH_MAX_SUBS, pushBucket, pushChange, pushLoad, pushVapid } from "./push-01.js";
import { pushCleanSub, pushSendAll } from "./push-02.js";
export async function pushRoute(request, url, env, cfg) {
  if (!url.pathname.startsWith("/push-v1/")) return null;
  const H = { "Content-Type": "application/json", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
  const out = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: H });
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: H });
  if (!pushBucket(env)) return out({ ok: false, error: "no_store" }, 503);
  const op = url.pathname.slice("/push-v1/".length);
  let body = {}; if (request.method === "POST") {
    /* the cap is bytes, counted while reading: a body over it is refused without being buffered whole */
    const parts = []; let n = 0, tooLarge = false;
    try { const rd = request.body && request.body.getReader ? request.body.getReader() : null;
      if (rd) { for (;;) { const c = await rd.read(); if (c.done) break; n += c.value.length; if (n > 200000) { tooLarge = true; try { await rd.cancel(); } catch (_c) {} break; } parts.push(c.value); } }
      else { const buf = new Uint8Array(await request.arrayBuffer()); n = buf.length; tooLarge = n > 200000; if (!tooLarge) parts.push(buf); }
    } catch (_e) { return out({ ok: false, error: "bad_json" }, 400); }
    if (tooLarge) return out({ ok: false, error: "too_large" }, 413);
    try { const buf = new Uint8Array(n); let at = 0; for (const p of parts) { buf.set(p, at); at += p.length; } const t = new TextDecoder().decode(buf); body = t ? JSON.parse(t) : {}; } catch (_e) { return out({ ok: false, error: "bad_json" }, 400); }
  }
  let st; try { st = await pushLoad(env); } catch (_e) { return out({ ok: false, error: "store_not_readable" }, 503); }
  if (op === "key") { const v = await pushVapid(env, st); return out({ ok: true, key: v.pub }); }
  if (op === "status") return out({ ok: true, subs: (st.subs || []).length, sentAt: st.sentAt || 0, log: (st.log || []).slice(0, 5) });
  if (request.method !== "POST") return out({ ok: false, error: "method_not_allowed" }, 405);
  if (op === "subscribe") {
    const c = await pushCleanSub(body && body.sub, body.settled === false); if (c.error) return out({ ok: false, error: c.error }, 400); const rec = c.rec;
    let full = false; await pushVapid(env, st); st = await pushChange(env, (x) => { const others = (x.subs || []).filter((s) => s.endpoint !== rec.endpoint); full = others.length >= PUSH_MAX_SUBS; if (!full) x.subs = [rec].concat(others); });
    if (full) return out({ ok: false, error: "subscriptions_full", max: PUSH_MAX_SUBS }, 409);
    return out({ ok: true, subs: st.subs.length });
  }
  if (op === "unsubscribe") { const e = String(body && body.endpoint || ""); st = await pushChange(env, (y) => { y.subs = (y.subs || []).filter((x) => x.endpoint !== e); }); return out({ ok: true, subs: st.subs.length }); }
  if (op === "test") { const r = await pushSendAll(env, st, cfg, { title: cfg.name, body: "Notifications are working, even with the app closed.", tag: cfg.engine + "-test" }); return out(Object.assign({ ok: r.sent > 0 }, r)); }
  if (op === "watch") return out({ ok: false, error: "settled_on_worker" }, 400); /* pages from before this engine settled on its own server */
  return out({ ok: false, error: "not_found" }, 404);
}
export function pushItemOf(p, status, actual, sig) {
  p = p || {}; const side = String(p.side || "").toLowerCase(), line = p.line == null || p.line === "" ? NaN : Number(p.line);
  const pk = String(p.displayPick || p.pick || ((side ? side.charAt(0).toUpperCase() + side.slice(1) : "") + (Number.isFinite(line) ? " " + line : ""))).slice(0, 60);
  const a = p.homeTeam || p.home || p.playerA || "", b = p.awayTeam || p.away || p.playerB || "";
  return { id: sig ? String(sig) : "", st: status, pk: pk, mt: (a && b ? a + " vs " + b : "").slice(0, 120), sc: (actual !== null && actual !== undefined && actual !== "" ? "actual " + actual : "").slice(0, 60) };
}

