/* Split part 1 of 2 of worker/bz-worker.js (maximum-split pilot; behaviour unchanged). */
import { createEngineLock } from "./engine-lock.js";
import { pushRoute, pushRenew, pushRetry, pushSettled, pushLeague } from "./push.js";
import { usageRoute, backgroundAllowed } from "./usage.js";
import { hasStore, PREFIX, update } from "./store.js";
import { learnPost, settleLearn, tuneThresholds, thresholdsGet, savedPredictions, leagueTrustPass, leagueTrustGet } from "./learn.js";
import { picksGet, picksPost, settlePicks, SETTLE_EVERY_MIN } from "./picks.js";
import { legacyRoute, legacyCron, writeLists } from "./legacy.js";
import { seasonStep } from "./season.js";
import { espnCron } from "./espn.js";
import { linesPage, linesBooks } from "./lines.js";
import { appMirrorRoute } from "./bz-worker-02.js";
import { supplyRoute } from "./supply.js";
/* Design: Every engine is locked by its worker. */
export const BZ_LOCK = createEngineLock({ pinVars: ["BZ_ENGINE_PIN"], salt: "bz", bucket: (env) => env && env.BZ_BUCKET });
export const BZ_PUSH_CFG = { engine: "bz", name: "⚾ Baseball", subject: "https://bitplugceo.github.io/TheBetCeo-Baseball/" };

export const BUILD = "bz-worker-v1.0.0";
export const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, X-BZ-Admin, X-BZ-Key, X-Engine-Proxy-Token" };
export const json = (body, status) => new Response(JSON.stringify(body), { status: status || 200, headers: Object.assign({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, CORS) });

/* in a browser only the engines' own pages may read the answers; the public copy of the app stays open to all */
export const OWN_PAGE = /^https:\/\/(([a-z0-9-]+\.)?thebetceo-(basketball|ice-hockey|american-football|tennis|baseball|football)\.pages\.dev|bitplugceo\.github\.io)$|^http:\/\/127\.0\.0\.1(:\d+)?$/; /* 127.0.0.1: the hourly robots open the page on their own machine */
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

/* the newest slot of a job at or before `at` (UTC): settle :00/:10/…, learn :05/:15/…, trust :45 hourly, tune 02:25 daily */
export function cronSlot(job, at) {
  const d = new Date(at), base = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours());
  if (job === "settle") return base + Math.floor(d.getUTCMinutes() / SETTLE_EVERY_MIN) * SETTLE_EVERY_MIN * 6e4;
  if (job === "learn") { const m = d.getUTCMinutes(); return base + (m >= 5 ? Math.floor((m - 5) / 10) * 10 + 5 : -55) * 6e4; }
  if (job === "trust") return base + (d.getUTCMinutes() >= 45 ? 45 : -15) * 6e4;
  if (job === "tune") { const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 2, 25); return at >= t ? t : t - 864e5; }
  return 0;
}
export const CRON_STATE_KEY = "cron/owed.json";
export const OWED_JOBS = ["settle", "learn", "trust", "tune"];
/* claim every due slot in one atomic write: overlapping ticks cannot run the same slot twice,
   and a tick where nothing is due writes nothing */
export async function claimOwed(env, at) {
  const due = {};
  await update(env, CRON_STATE_KEY, {}, (cur) => {
    for (const k of Object.keys(due)) delete due[k];
    for (const job of OWED_JOBS) { const slot = cronSlot(job, at); if (slot && !(Number(cur[job]) >= slot)) { cur[job] = slot; due[job] = slot; } }
    return Object.keys(due).length ? cur : false;
  });
  return due;
}
/* a failed job gives its slot back, so the next tick retries it instead of losing the hour/day */
export async function releaseOwed(env, job, slot) {
  return update(env, CRON_STATE_KEY, {}, (cur) => { if (Number(cur[job]) === slot) { cur[job] = slot - 1; return cur; } return false; });
}
export const engine = {
  async fetch(request, env, ctx) {
    { const _mu = new URL(request.url); if (_mu.pathname.startsWith("/app-mirror/")) return await appMirrorRoute(request, _mu, "/TheBetCeo-Baseball/"); }
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    try {
      { const u0 = new URL(request.url); const lr = await BZ_LOCK.route(request, env, u0); if (lr) return lr;
        const rn = await pushRenew(request, u0, env); if (rn) return rn; /* a phone with a new address: tells it with the app closed, proves itself with its old one */
        const g = await BZ_LOCK.gate(request, env, u0); if (g.response) return g.response; request = g.request; }
      const p = new URL(request.url).pathname;
      if (p === "/usage/v1") return usageRoute(env, json);
      if (p === "/health") return json({ ok: true, build: BUILD, sport: "Baseball", store: hasStore(env), see: "/bz/health" });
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
      if (p === "/bz/supply" || p === "/bz/evidence") {
        if (!hasStore(env)) return json({ ok: false, error: "no_r2_binding" }, 503);
        return supplyRoute(request, env);
      }
      const lr = await legacyRoute(request, env, ctx, BUILD); if (lr) return lr;
      return json({ ok: false, error: "not_found" }, 404);
    } catch (e) { return json({ ok: false, error: "worker_exception", detail: String(e && e.message || e) }, 500); }
  },
  async scheduled(event, env, ctx) {
    /* Design (owner, 2 Jan 2027): SportyBet catalogue only; no other bookmaker is read.
       Settlement, learning, league trust and owed notifications are OWED work: they run with the app
       closed, in the off-season sleep and over the background cap too. Only the heavy list/line work
       (legacyCron) sleeps without games or over the cap. Each owed job has a slot (settle every
       10 min, learn-settle at :05/:15/…, trust at :45 hourly, tune 02:25 UTC daily) and a stored
       watermark: a missed slot runs once at the next tick instead of being lost for the hour/day,
       and overlapping ticks cannot run the same slot twice. */
    const at = (event && event.scheduledTime) || Date.now();
    let awake = true;
    if (hasStore(env)) { const S = await seasonStep(env, at).catch((e) => ({ awake: true, error: String(e && e.message || e) }));
      awake = !!S.awake;
      if (!awake && S.looked) { await writeLists(env, null).catch((e) => console.log("lists failed", String(e && e.message || e))); console.log("no MLB games close by: lists sleep, owed settlement/learning/notifications still run"); } }
    const bg = awake ? await backgroundAllowed(env).catch(() => ({ ok: true })) : { ok: false, why: "asleep" };
    if (!hasStore(env)) return;
    ctx.waitUntil((async () => {
      const r0 = await pushRetry(env, BZ_PUSH_CFG).catch((e) => ({ error: String(e && e.message || e) }));
      if (r0) console.log("push again", JSON.stringify(r0));
      const due = await claimOwed(env, at);
      const run = async (job, fn) => { if (!due[job]) return; try { await fn(); } catch (e) { console.log(job + " failed", String(e && e.message || e)); await releaseOwed(env, job, due[job]).catch(() => {}); } };
      await run("settle", async () => { const r = await settlePicks(env, at); const items = r.notify || []; delete r.notify; if (items.length) r.push = await pushSettled(env, BZ_PUSH_CFG, items); console.log("settle", JSON.stringify(r)); });
      await run("learn", async () => { console.log("learn settle", JSON.stringify(await settleLearn(env, at))); });
      await run("trust", async () => { const r = await leagueTrustPass(env, at); const changed = r.changed || [], leagues = r.leagues || {}; delete r.changed; delete r.leagues; r.leaguePush = await pushLeague(env, BZ_PUSH_CFG, changed, leagues, at); console.log("league trust", JSON.stringify(r)); });
      await run("tune", async () => { console.log("learn tune", JSON.stringify(await tuneThresholds(env, at))); });
    })().catch((e) => console.log("owed jobs failed", String(e && e.message || e))));
    if (!awake) return;
    if (!bg.ok) { console.log("background list/line work paused: account used " + bg.used + " of the " + bg.cap + " background share today (owed settlement/learning/notifications still ran)"); return; }
    ctx.waitUntil(legacyCron(env, at, espnCron, (page) => linesPage(env.BZ_BUCKET, page)).then((r) => console.log("cron", JSON.stringify(r).slice(0, 600))).catch((e) => console.log("cron failed", String(e && e.message || e))));
  },
};

/* Design: The numbers of the coming games, with both teams' last games and meetings (tools/ratings-job.mjs writes the file every day). It goes out as it is stored, so it costs no computing time. */
export async function ratingsRoute(request, env) {
  if (request.method !== "GET") return json({ ok: false, error: "method_not_allowed" }, 405);
  /* ?brain=1: how far the private brain is with its own test, totals only */
  if (new URL(request.url).searchParams.get("brain") === "1") { const b = hasStore(env) ? await env.BZ_BUCKET.get("brain/v1/baseball/status.json") : null; return b ? new Response(b.body, { headers: Object.assign({}, CORS, { "Content-Type": "application/json", "Cache-Control": "private, max-age=300" }) }) : json({ ok: false, error: "no_status_yet" }, 404); }
  const o = hasStore(env) ? await env.BZ_BUCKET.get(PREFIX + "seasons/next.json.gz") : null; if (!o) return json({ ok: false, error: "no_ratings_yet" }, 404);
  const plain = new URL(request.url).searchParams.get("plain") === "1";
  return new Response(plain ? o.body.pipeThrough(new DecompressionStream("gzip")) : o.body, { headers: Object.assign({}, CORS, { "Content-Type": plain ? "application/json" : "application/gzip", "Cache-Control": "private, max-age=3600" }) });
}
/* Design: The page is also served by this worker, so the Home Screen app updates without a VPN. */
export const APP_MIRROR_ORIGIN = "https://bitplugceo.github.io";
export const APP_MIRROR_TYPES = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", json: "application/json", webmanifest: "application/manifest+json", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml", css: "text/css; charset=utf-8" };
