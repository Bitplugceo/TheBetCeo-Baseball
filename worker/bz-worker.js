import { createEngineLock } from "./engine-lock.js";
/* Design: Every engine is locked by its worker. */
const BZ_LOCK = createEngineLock({ pinVars: ["BZ_ENGINE_PIN"], salt: "bz", bucket: (env) => env && env.BZ_BUCKET });
import { hasStore, PREFIX } from "./store.js";
import { cbKeyed } from "./cb-fallback.js";
import { usageRoute, backgroundAllowed } from "./usage.js";
import { picksGet, picksPost, settlePicks, SETTLE_EVERY_MIN } from "./picks.js";
import { legacyRoute, legacyCron, writeLists } from "./legacy.js";
import { seasonStep } from "./season.js";
import { espnCron } from "./espn.js";
import { linesRound, linesPage } from "./lines.js"; import { booksLast } from "./books.js";
import { pushRoute, pushRenew, pushRetry, pushSettled } from "./push.js";
import { learnPost, settleLearn, tuneThresholds, thresholdsGet, savedPredictions, leagueTrustPass, leagueTrustGet } from "./learn.js";
const BZ_PUSH_CFG = { engine: "bz", name: "Baseball", subject: "https://bitplugceo.github.io/TheBetCeo-Baseball/" };

export const BUILD = "bz-worker-v1.0.0";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, X-BZ-Admin, X-BZ-Key, X-Engine-Proxy-Token" };
const json = (body, status) => new Response(JSON.stringify(body), { status: status || 200, headers: Object.assign({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, CORS) });

/* in a browser only the engines' own pages may read the answers; the public copy of the app stays open to all */
const OWN_PAGE = /^https:\/\/(([a-z0-9-]+\.)?thebetceo-(basketball|ice-hockey|american-football|tennis|baseball|football)\.pages\.dev|bitplugceo\.github\.io)$|^http:\/\/127\.0\.0\.1(:\d+)?$/; /* 127.0.0.1: the hourly robots open the page on their own machine */
export function ownPagesOnly(request, res) {
  const from = request.headers.get("Origin");
  if (!from || res.headers.get("Access-Control-Allow-Origin") !== "*") return res;
  const own = OWN_PAGE.test(from) || from === new URL(request.url).origin;
  const put = (r) => { if (own) r.headers.set("Access-Control-Allow-Origin", from); else r.headers.delete("Access-Control-Allow-Origin"); r.headers.append("Vary", "Origin"); return r; };
  try { return put(res); } catch (_e) { return put(new Response(res.body, res)); } /* an answer of another server can not be changed itself */
}
export default {
  async fetch(request, env, ctx) { const res = await engine.fetch(request, env, ctx); return new URL(request.url).pathname.startsWith("/app-mirror/") ? res : ownPagesOnly(request, res); },
  scheduled: (event, env, ctx) => engine.scheduled(event, env, ctx),
};
const engine = {
  async fetch(request, env, ctx) {
    { const _mu = new URL(request.url); if (_mu.pathname.startsWith("/app-mirror/")) return await appMirrorRoute(request, _mu, "/TheBetCeo-Baseball/"); }
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    try {
      { const u0 = new URL(request.url); const lr = await BZ_LOCK.route(request, env, u0); if (lr) return lr;
        const rn = await pushRenew(request, u0, env); if (rn) return rn; /* a phone with a new address: tells it with the app closed, proves itself with its old one */
        const g = await BZ_LOCK.gate(request, env, u0); if (g.response) return g.response; request = g.request; }
      const p = new URL(request.url).pathname;
      if (p === "/usage/v1") return usageRoute(env, json);
      if (p === "/health") return json({ ok: true, build: BUILD, sport: "Baseball", store: hasStore(env), cloudbetKey: cbKeyed(env), see: "/bz/health" });
      { const _pu = new URL(request.url); const pr = await pushRoute(request, _pu, env, BZ_PUSH_CFG); if (pr) return pr; }
      if (p === "/bz/ratings") return ratingsRoute(request, env);
      if (p === "/bz/learn" || p === "/bz/thresholds" || p === "/bz/league-trust" || p === "/bz/predictions") {
        if (!hasStore(env)) return json({ ok: false, error: "no_r2_binding" }, 503);
        if (p === "/bz/thresholds") return json(await thresholdsGet(env));
        if (p === "/bz/predictions") return json(await savedPredictions(env));
        if (p === "/bz/league-trust") return json(Object.assign({}, await leagueTrustGet(env), { learnt: await thresholdsGet(env) /* both or none */ }));
        if (request.method !== "POST") return json({ ok: false, error: "post_required" }, 405);
        const r = await learnPost(request, env); return json(r.body, r.status);
      }
      if (p === "/bz/picks") {
        if (!hasStore(env)) return json({ ok: false, error: "no_r2_binding" }, 503);
        const r = request.method === "POST" ? await picksPost(request, env) : request.method === "GET" ? await picksGet(request, new URL(request.url), env) : { status: 405, body: { ok: false, error: "method_not_allowed" } };
        return json(r.body, r.status);
      }
      const lr = await legacyRoute(request, env, ctx, BUILD); if (lr) return lr;
      return json({ ok: false, error: "not_found" }, 404);
    } catch (e) { return json({ ok: false, error: "worker_exception", detail: String(e && e.message || e) }, 500); }
  },
  async scheduled(event, env, ctx) {
    /* Design: two more bookmakers are read for the shadow measurement (worker/books.js), after everything else of this run */
    const last = booksLast(ctx); ctx = last.ctx;
    const at = (event && event.scheduledTime) || Date.now();
    /* no game close by: nothing else runs; after each look the app still gets its (empty) list */
    if (hasStore(env)) { const S = await seasonStep(env, at).catch((e) => ({ awake: true, error: String(e && e.message || e) }));
      if (!S.awake) { if (S.looked) { await writeLists(env, null).catch((e) => console.log("lists failed", String(e && e.message || e))); console.log("no MLB games close by: sleeping"); } return; } }
    const bg = await backgroundAllowed(env);
    if (!bg.ok) { console.log("background paused: account used " + bg.used + " of the " + bg.cap + " background share today"); return; }
    if (hasStore(env)) ctx.waitUntil(pushRetry(env, BZ_PUSH_CFG).then((r) => { if (r) console.log("push again", JSON.stringify(r)); }));
    if (hasStore(env) && new Date(at).getUTCMinutes() % SETTLE_EVERY_MIN === 0) ctx.waitUntil(settlePicks(env, at).then(async (r) => { const items = r.notify || []; delete r.notify; if (items.length) r.push = await pushSettled(env, BZ_PUSH_CFG, items); console.log("settle", JSON.stringify(r)); }).catch((e) => console.log("settle failed", String(e && e.message || e))));
    { const _d = new Date(at), _m = _d.getUTCMinutes();
      if (hasStore(env) && _m % 10 === 5) ctx.waitUntil(settleLearn(env, at).then((r) => console.log("learn settle", JSON.stringify(r))).catch((e) => console.log("learn settle failed", String(e && e.message || e))));
      if (hasStore(env) && _m === 45) ctx.waitUntil(leagueTrustPass(env, at).then((r) => console.log("league trust", JSON.stringify(r))).catch((e) => console.log("league trust failed", String(e && e.message || e))));
      if (hasStore(env) && _d.getUTCHours() === 2 && _m === 25) ctx.waitUntil(tuneThresholds(env, at).then((r) => console.log("learn tune", JSON.stringify(r))).catch((e) => console.log("learn tune failed", String(e && e.message || e)))); }
    /* Design: The line recorder works on its own: it puts away the page SportyBet has just answered with, and reads Cloudbet's list once. */
    if (hasStore(env)) ctx.waitUntil(linesRound(env, env.BZ_BUCKET, at).then((r) => { if (r.task) console.log("lines", JSON.stringify(r)); }).catch((e) => console.log("lines failed", String(e && e.message || e))));
    ctx.waitUntil(legacyCron(env, at, espnCron, (page) => linesPage(env.BZ_BUCKET, page)).then((r) => console.log("cron", JSON.stringify(r).slice(0, 600))).catch((e) => console.log("cron failed", String(e && e.message || e))));
    try { last.run(env.BZ_BUCKET, at); } catch (_b) {}
  },
};

/* Design: The numbers of the coming games, with both teams' last games and meetings (tools/ratings-job.mjs writes the file every day). It goes out as it is stored, so it costs no computing time. */
async function ratingsRoute(request, env) {
  if (request.method !== "GET") return json({ ok: false, error: "method_not_allowed" }, 405);
  /* ?brain=1: how far the private brain is with its own test, totals only */
  if (new URL(request.url).searchParams.get("brain") === "1") { const b = hasStore(env) ? await env.BZ_BUCKET.get("brain/v1/baseball/status.json") : null; return b ? new Response(b.body, { headers: Object.assign({}, CORS, { "Content-Type": "application/json", "Cache-Control": "private, max-age=300" }) }) : json({ ok: false, error: "no_status_yet" }, 404); }
  const o = hasStore(env) ? await env.BZ_BUCKET.get(PREFIX + "seasons/next.json.gz") : null; if (!o) return json({ ok: false, error: "no_ratings_yet" }, 404);
  const plain = new URL(request.url).searchParams.get("plain") === "1";
  return new Response(plain ? o.body.pipeThrough(new DecompressionStream("gzip")) : o.body, { headers: Object.assign({}, CORS, { "Content-Type": plain ? "application/json" : "application/gzip", "Cache-Control": "private, max-age=3600" }) });
}
/* Design: The page is also served by this worker, so the Home Screen app updates without a VPN. */
const APP_MIRROR_ORIGIN = "https://bitplugceo.github.io";
const APP_MIRROR_TYPES = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", json: "application/json", webmanifest: "application/manifest+json", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml", css: "text/css; charset=utf-8" };
async function appMirrorRoute(request, url, repoPath) {
  if (!url.pathname.startsWith("/app-mirror/")) return null;
  const H = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store", "X-App-Mirror": "1" };
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: Object.assign({ "Access-Control-Allow-Methods": "GET", "Access-Control-Allow-Headers": "*" }, H) });
  if (request.method !== "GET") return new Response("method not allowed", { status: 405, headers: H });
  let rel = null; try { rel = decodeURIComponent(url.pathname.slice("/app-mirror/".length)); } catch (_e) { return new Response("bad path", { status: 400, headers: H }); }
  if (!/^[A-Za-z0-9._\/-]{0,200}$/.test(rel) || rel.indexOf("..") >= 0 || rel.indexOf("//") >= 0) return new Response("bad path", { status: 400, headers: H });
  const file = rel === "" || rel.endsWith("/") ? rel + "index.html" : rel;
  const ext = (/\.([a-z0-9]+)$/i.exec(file) || [])[1] || "";
  if (!Object.prototype.hasOwnProperty.call(APP_MIRROR_TYPES, ext.toLowerCase())) return new Response("not served", { status: 404, headers: H });
  let r;
  try { r = await fetch(APP_MIRROR_ORIGIN + repoPath + file, { signal: AbortSignal.timeout(15000), cf: { cacheTtl: 20, cacheEverything: true } }); }
  catch (_e) { return new Response("github unreachable", { status: 502, headers: H }); }
  if (!r.ok) return new Response("github " + r.status, { status: r.status === 404 ? 404 : 502, headers: H });
  const tag = String(r.headers.get("ETag") || "").replace(/^W\//, "");
  if (tag && url.searchParams.get("have") === tag) { try { await r.body.cancel(); } catch (_c) {} return new Response(null, { status: 204, headers: H }); }
  H["X-App-Tag"] = tag; H["Access-Control-Expose-Headers"] = "X-App-Tag";
  return new Response(r.body, { status: 200, headers: Object.assign({ "Content-Type": APP_MIRROR_TYPES[ext.toLowerCase()] }, H) });
}
