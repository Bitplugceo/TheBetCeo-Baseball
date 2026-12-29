/* Design: The PIN lives only in this worker's secrets; one lock is shared by every engine. */
const TTL_MS = 12 * 3600e3, FREE_TRIES = 4, FREE_TRIES_ALL = 20;
const enc = (s) => new TextEncoder().encode(String(s));
const hex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
async function sha256Hex(t) { return hex(await crypto.subtle.digest("SHA-256", enc(t))); }
async function hmacHex(key, msg) { const k = await crypto.subtle.importKey("raw", enc(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return hex(await crypto.subtle.sign("HMAC", k, enc(msg))); }
function sameHex(a, b) { a = String(a || ""); b = String(b || ""); if (a.length !== b.length || !a.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

/* no more of a question is read than a PIN can need, however long it is */
async function shortText(request, max) {
  const r = request.body && request.body.getReader ? request.body.getReader() : null; if (!r) return (await request.text()).slice(0, max);
  const d = new TextDecoder(); let t = ""; for (;;) { const x = await r.read(); if (x.done) break; t += d.decode(x.value, { stream: true }); if (t.length >= max) { r.cancel().catch(() => {}); break; } } return t.slice(0, max);
}
/* the callers of one home network count as one: of the new kind of address (IPv6) only the first half says which home it is, and one home has endlessly many. An IPv4 address counts as it is */
export function callerOf(ip) {
  ip = String(ip || "unknown").toLowerCase(); if (ip.indexOf(":") < 0 || ip.indexOf(".") >= 0) return ip;
  const two = ip.split("::"), head = two[0] ? two[0].split(":") : [], tail = two[1] ? two[1].split(":") : [];
  const all = two.length > 1 ? head.concat(new Array(Math.max(0, 8 - head.length - tail.length)).fill("0"), tail) : head;
  /* LOCKED NOTE #1122: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  return "v6:" + all.slice(0, 4).map((g) => (g || "0").replace(/^0+(?=.)/, "")).join(":");
}
/* a stored count that is damaged starts clean; no wait is ever longer than an hour */
export function soundCount(v, now) {
  const o = v && typeof v === "object" && !Array.isArray(v) ? v : {}, num = (x) => (typeof x === "number" && Number.isFinite(x) && x > 0 ? x : 0), until = num(o.until), at = num(o.at);
  /* LOCKED NOTE #1103: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  return { n: num(o.n), until: until > now + 3600e3 ? 0 : until, at: at > now ? 0 : at };
}
export function createEngineLock(opt) {
  const salt = String(opt && opt.salt || "engine"), vars = (opt && opt.pinVars) || ["ENGINE_PIN"];
  const bucket = (env) => (opt && typeof opt.bucket === "function" ? opt.bucket(env) : env && env.BRAIN_BUCKET) || null;
  const passed = new WeakSet();
  const pinOf = (env) => { for (const k of vars) { const v = String(env && env[k] || "").trim(); if (/^\d{4,8}$/.test(v)) return v; } return ""; };
  /* a PIN is saved but it is no PIN (not 4 to 8 digits): the engine stays shut and says so, it never stands open without a word */
  const badPin = (env) => !pinOf(env) && vars.some((k) => String(env && env[k] || "").trim() !== "");
  /* the unlock is signed with a random secret that only the engine's own store holds: a token that got out never gives the PIN away */
  /* LOCKED NOTE #453: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const secrets = new WeakMap(), SECRET = "lock/v1/secret";
  async function key(env) {
    const B = bucket(env); if (!B) return null; let k = (secrets.get(B) || {}).k || "";
    if (!k) {
      const read = async () => { const o = await B.get(SECRET), t = o ? String(await o.text()).trim() : ""; return /^[0-9a-f]{64}$/.test(t) ? t : ""; };
      try { k = await read(); if (!k) { await B.put(SECRET, hex(crypto.getRandomValues(new Uint8Array(32))), { onlyIf: { etagDoesNotMatch: "*" } }); k = await read(); } } catch (_e) { k = ""; }
      if (k) secrets.set(B, { k, at: Date.now() });
    }
    return k ? k + "|" + salt + "-lock-v3|" + pinOf(env) : null;
  }
  const H = { "Content-Type": "application/json", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "*" };
  const J = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: H });
  async function makeToken(env, now) { const k = await key(env); if (!k) return null; const exp = now + TTL_MS, body = "v3." + exp; return { token: body + "." + await hmacHex(k, body), exp }; }
  async function valid(env, token, now) {
    const m = /^v3\.(\d{10,16})\.([0-9a-f]{64})$/.exec(String(token || "")); if (!m || !(Number(m[1]) > (now || Date.now()))) return false;
    const k = await key(env); if (!k) return false;
    if (sameHex(m[2], await hmacHex(k, "v3." + m[1]))) return true;
    /* the secret may have been made anew since this copy of it: it is read again, once a minute at most */
    /* LOCKED NOTE #461: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const B = bucket(env); if (Date.now() - ((secrets.get(B) || {}).at || 0) < 60e3) return false;
    secrets.delete(B); const k2 = await key(env); return !!k2 && k2 !== k && sameHex(m[2], await hmacHex(k2, "v3." + m[1]));
  }
  async function route(request, env, url) {
    if (!url.pathname.startsWith("/lock/v1/")) return null;
    const now = Date.now(), bad = badPin(env), configured = bad || !!pinOf(env);
    if (url.pathname === "/lock/v1/check") return configured ? J({ ok: true, configured: true, valid: !bad && await valid(env, url.searchParams.get("token"), now) }) : J({ ok: true, configured: false });
    if (url.pathname !== "/lock/v1/unlock" || request.method !== "POST") return J({ ok: false, error: "not_found" }, 404);
    /* the PIN can be typed on the engine's own page only (also on the copy of it that this server hands out): another website the owner visits can neither try PINs nor read an answer. Without an Origin it is one of our own jobs */
    /* LOCKED NOTE #564: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    /* LOCKED NOTE #669: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    /* the engines are opened from Cloudflare Pages (thebetceo-<sport>.pages.dev) and from GitHub Pages: both are their own page */
    const OWN_PAGES = /^https:\/\/(?:bitplugceo\.github\.io|(?:[a-z0-9-]+\.)?thebetceo-(?:basketball|ice-hockey|american-football|baseball|tennis|football)\.pages\.dev)$/;
    const from = request.headers.get("Origin"); if (from && !OWN_PAGES.test(from) && from !== url.origin && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(from)) return J({ ok: false, configured, error: "not_the_engines_page" }, 403);
    if (!configured) return J({ ok: false, configured: false });
    if (bad) return J({ ok: false, configured: true, error: "pin_not_4_to_8_digits" }, 503);
    /* LOCKED NOTE #603: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    let body = null; try { body = JSON.parse(await shortText(request, 200)); } catch (_e) { body = null; }
    const pin = String(body && body.pin || ""), ip = request.headers.get("CF-Connecting-IP") || "unknown", B = bucket(env);
    const failKey = "lock/v1/fails/" + (await sha256Hex(salt + "-lock|" + callerOf(ip))).slice(0, 32);
    /* LOCKED NOTE #125: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    /* the try is counted before the PIN is looked at, and only one of several at the same moment gets its place */
    const count = async (k, free, quiet) => {
      let f = { n: 0, until: 0 };
      for (let i = 0; i < 5; i++) {
        let o = null; try { o = await B.get(k); f = soundCount(o && JSON.parse(await o.text()), now); } catch (_e) { f = { n: 0, until: 0 }; }
        if (Number(f.until) > now) return { wait: Number(f.until) - now };
        if (quiet && now - (Number(f.at) || now) > quiet) f = { n: 0, until: 0 };
        f = { n: (Number(f.n) || 0) + 1, until: 0, at: now }; if (f.n > free) f.until = now + Math.min(3600e3, 30e3 * Math.pow(2, f.n - free - 1));
        try { if (await B.put(k, JSON.stringify(f), { onlyIf: o ? { etagMatches: o.etag } : { etagDoesNotMatch: "*" } }) !== null) return f; } catch (_e) {} /* null: somebody else was first */
      }
      return { wait: 5000 };
    };
    if (!B) return J({ ok: false, configured: true, error: "lock_unavailable" }, 503); /* without a place to count the tries nobody is let in */
    const fails = await count(failKey, FREE_TRIES); if (fails.wait) return J({ ok: false, configured: true, locked: true, retryInMs: fails.wait }, 429);
    /* and all callers together: many addresses do not make many more tries. A day without a wrong one starts it anew */
    /* LOCKED NOTE #403: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const allKey = "lock/v1/fails/all", all = await count(allKey, FREE_TRIES_ALL, 864e5); if (all.wait) return J({ ok: false, configured: true, locked: true, retryInMs: all.wait }, 429);
    const good = /^\d{4,8}$/.test(pin) && sameHex(await sha256Hex(salt + "-pin|" + pin), await sha256Hex(salt + "-pin|" + pinOf(env)));
    if (good) {
      try { await B.delete(failKey); } catch (_e) { }
      try { const o = await B.get(allKey), f = o ? soundCount(JSON.parse(await o.text()), now) : null; if (f) await B.put(allKey, JSON.stringify({ n: Math.max(0, f.n - 1), until: 0, at: f.at || now }), { onlyIf: { etagMatches: o.etag } }); } catch (_e) { } /* a right PIN is no wrong try */
      const t = await makeToken(env, now); if (!t) return J({ ok: false, configured: true, error: "lock_key_unavailable" }, 503); return J({ ok: true, configured: true, token: t.token, exp: t.exp });
    }
    /* LOCKED NOTE #556: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    return J({ ok: false, configured: true, wrong: true, triesLeft: Math.max(0, FREE_TRIES + 1 - fails.n), retryInMs: Math.max(fails.until, all.until) ? Math.max(fails.until, all.until) - now : 0 }, 403);
  }
  /* the tests of the other parts run a server without a PIN. Only code inside the same process can set this mark; no setting, address or request can */
  const testMark = (env) => !pinOf(env) && !badPin(env) && globalThis[Symbol.for("engine-lock.tests")] === true;
  async function gate(request, env, url) {
    let lk = url.searchParams.get("lk");
    if (lk !== null) { url = new URL(url.toString()); url.searchParams.delete("lk"); request = new Request(url.toString(), request); }
    /* LOCKED NOTE #1199: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    /* Owner's order (29 Dec 2026): without a PIN the engine locks itself. It never stands open because a PIN is gone. */
    if (testMark(env) || request.method === "OPTIONS" || url.pathname.startsWith("/lock/v1/") || url.pathname === "/health") { passed.add(request); return { request, url }; }
    /* LOCKED NOTE #482: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const head = String(request.headers.get("X-Engine-Proxy-Token") || ""), tok = lk && (!head || await valid(env, lk, Date.now())) ? String(lk) : head; /* an old token in the address does not stand in the way of a good one beside it */
    /* LOCKED NOTE #375: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (tok && pinOf(env) && await valid(env, tok, Date.now())) { passed.add(request); return { request, url }; }
    return { response: J({ ok: false, error: "pin_required", locked: true }, 401) };
  }
  const allowed = (request, env) => testMark(env) || passed.has(request);
  return { pinOf, configured: (env) => badPin(env) || !!pinOf(env), route, gate, valid, makeToken, allowed };
}
