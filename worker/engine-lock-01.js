/* Split part 1 of 2 of worker/engine-lock.js (maximum-split pilot; behaviour unchanged). */
/* Design: The PIN lives only in this worker's secrets; one lock is shared by every engine. */
export const TTL_MS = 12 * 3600e3, FREE_TRIES = 4, FREE_TRIES_ALL = 20;
export const enc = (s) => new TextEncoder().encode(String(s));
export const hex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
export async function sha256Hex(t) { return hex(await crypto.subtle.digest("SHA-256", enc(t))); }
export async function hmacHex(key, msg) { const k = await crypto.subtle.importKey("raw", enc(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return hex(await crypto.subtle.sign("HMAC", k, enc(msg))); }
export function sameHex(a, b) { a = String(a || ""); b = String(b || ""); if (a.length !== b.length || !a.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

/* no more of a question is read than a PIN can need, however long it is */
export async function shortText(request, max) {
  const r = request.body && request.body.getReader ? request.body.getReader() : null; if (!r) return (await request.text()).slice(0, max);
  const d = new TextDecoder(); let t = ""; for (;;) { const x = await r.read(); if (x.done) break; t += d.decode(x.value, { stream: true }); if (t.length >= max) { r.cancel().catch(() => {}); break; } } return t.slice(0, max);
}
/* the callers of one home network count as one: of the new kind of address (IPv6) only the first half says which home it is, and one home has endlessly many. An IPv4 address counts as it is */
export function callerOf(ip) {
  ip = String(ip || "unknown").toLowerCase(); if (ip.indexOf(":") < 0 || ip.indexOf(".") >= 0) return ip;
  const two = ip.split("::"), head = two[0] ? two[0].split(":") : [], tail = two[1] ? two[1].split(":") : [];
  const all = two.length > 1 ? head.concat(new Array(Math.max(0, 8 - head.length - tail.length)).fill("0"), tail) : head;
  return "v6:" + all.slice(0, 4).map((g) => (g || "0").replace(/^0+(?=.)/, "")).join(":");
}
/* a stored count that is damaged starts clean; no wait is ever longer than an hour */
export function soundCount(v, now) {
  const o = v && typeof v === "object" && !Array.isArray(v) ? v : {}, num = (x) => (typeof x === "number" && Number.isFinite(x) && x > 0 ? x : 0), until = num(o.until), at = num(o.at);
  return { n: num(o.n), until: until > now + 3600e3 ? 0 : until, at: at > now ? 0 : at };
}
