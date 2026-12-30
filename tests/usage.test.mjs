/* N/100k badge: the worker's usage route (test data only, no network) */
import { readUsage, usageRoute } from "../worker/usage.js";
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x ? " — " + x : "")); } };
const json = (o, s) => new Response(JSON.stringify(o), { status: s || 200 });
let asked = null;
const fake = async (u, o) => { asked = { u, body: JSON.parse(o.body), auth: o.headers.Authorization }; return new Response(JSON.stringify({ data: { viewer: { accounts: [{ workersInvocationsAdaptive: [{ sum: { requests: 1200 } }, { sum: { requests: 345 } }] }] } } })); };
let r = await readUsage({ CF_USAGE_TOKEN: "t", CF_USAGE_ACCOUNT: "acc" }, fake);
ok("sums today's requests for the whole account", r.ok && r.used === 1545 && r.cap === 100000, JSON.stringify(r));
ok("asks Cloudflare's analytics for this account from 00:00 UTC", asked.u === "https://api.cloudflare.com/client/v4/graphql" && asked.body.variables.a === "acc" && /T00:00:00Z$/.test(asked.body.variables.s) && asked.auth === "Bearer t");
r = await readUsage({}, fake);
ok("no token: says so, asks nothing", !r.ok && r.error === "usage_token_not_set");
const res = await usageRoute({ CF_USAGE_TOKEN: "t", CF_USAGE_ACCOUNT: "acc" }, json, fake); const j = await res.json();
ok("route answers the count, never the token", res.status === 200 && j.used === 1545 && !JSON.stringify(j).includes("\"t\""), JSON.stringify(j));
/* background share: 90,000 */
{ const { backgroundAllowed } = await import("../worker/usage.js");
  const at = (n) => async () => new Response(JSON.stringify({ data: { viewer: { accounts: [{ workersInvocationsAdaptive: [{ sum: { requests: n } }] }] } } }));
  const E = { CF_USAGE_TOKEN: "t", CF_USAGE_ACCOUNT: "acc" };
  ok("89,999 used: background runs", (await backgroundAllowed(E, at(89999))).ok === true);
  ok("90,000 used: background rests (10k kept for the app)", (await backgroundAllowed(E, at(90000))).ok === false);
  ok("usage unreadable: background runs", (await backgroundAllowed({}, at(99999))).ok === true); }
/* weak tests of the list, part 3 */
{ const { backgroundAllowed } = await import("../worker/usage.js"), E = { CF_USAGE_TOKEN: "t", CF_USAGE_ACCOUNT: "acc" }, calls = [], day = () => new Date().toISOString().slice(0, 10), good = (n) => ({ data: { viewer: { accounts: [{ workersInvocationsAdaptive: [{ sum: { requests: n } }] }] } } }), F = (body, status) => async (u, o) => { calls.push({ u, o, body: JSON.parse(o.body) }); return new Response(typeof body === "string" ? body : JSON.stringify(body), { status: status || 200 }); }, boom = async () => { calls.push(0); throw new Error("no network"); };
  for (const [n, env] of [["#642 #1303 without a key nothing is asked", {}], ["#1815 a key without an account asks nothing either", { CF_USAGE_TOKEN: "t" }], ["#1815 nor an account without a key", { CF_USAGE_ACCOUNT: "acc" }]]) { calls.length = 0; const x = await readUsage(env, F(good(1))); ok(n, calls.length === 0 && x.ok === false && x.error === "usage_token_not_set", JSON.stringify([calls.length, x])); }
  calls.length = 0; const d0 = day(); await readUsage({ CF_USAGE_TOKEN: " t\n", CF_USAGE_ACCOUNT: "\tacc " }, F(good(1))); const c = calls[0], v = c.body.variables, d1 = day(), ago = Date.now() - Date.parse(v.u);
  ok("the count begins today at 00:00 UTC", v.s === d0 + "T00:00:00Z" || v.s === d1 + "T00:00:00Z", v.s); ok("it asks for the requests of the workers, until now", /workersInvocationsAdaptive\(/.test(c.body.query) && /sum\{requests\}/.test(c.body.query) && /accountTag:\$a/.test(c.body.query) && /datetime_geq:\$s,datetime_leq:\$u/.test(c.body.query) && ago >= 0 && ago < 60e3 && v.u >= v.s, JSON.stringify(v));
  ok("it is sent as a POST with JSON", c.o.method === "POST" && c.o.headers["Content-Type"] === "application/json"); ok("a space or a line end around the key does no harm", c.o.headers.Authorization === "Bearer t" && v.a === "acc", JSON.stringify([c.o.headers.Authorization, v.a]));
  const r1 = await usageRoute(E, json, F(good(1545))), b1 = await r1.json(); ok("the answer has everything the badge needs", b1.ok === true && b1.used === 1545 && b1.cap === 100000 && b1.day === day() && Math.abs(Date.now() - b1.at) < 60e3, JSON.stringify(b1)); const r2 = await usageRoute({}, json, F(good(1))), b2 = await r2.json(); ok("no key: the answer is 503", r2.status === 503 && b2.ok === false && b2.error === "usage_token_not_set", JSON.stringify([r2.status, b2]));
  const r3 = await usageRoute(E, json, boom); ok("no network: the answer is 503", r3.status === 503 && (await r3.json()).ok === false); ok("an answer with an error status is no count", (await readUsage(E, F(good(5), 500))).ok === false);
  const bg = await backgroundAllowed(E, F(good(89999))), full = await backgroundAllowed(E, F(good(95000))); ok("the background run is told how much is used and where it ends", JSON.stringify([bg, full]) === '[{"ok":true,"used":89999,"cap":90000},{"ok":false,"used":95000,"cap":90000}]', JSON.stringify([bg, full]));
  const odd = []; for (const f of [boom, F("no json"), F({ errors: [{ message: "x" }] }), F(good(-5))]) { let x; try { x = await backgroundAllowed(E, f); } catch (e) { x = "threw " + e.message; } odd.push(x); } ok("with a key and no readable answer the background goes on", odd.every((x) => x.ok === true && x.why === "usage unreadable"), JSON.stringify(odd));
  const had = Object.getOwnPropertyDescriptor(globalThis, "caches"), mem = new Map(); Object.defineProperty(globalThis, "caches", { configurable: true, value: { default: { match: async (k) => (mem.has(k.url) ? mem.get(k.url).clone() : undefined), put: async (k, r) => { mem.set(k.url, r.clone()); } } } });
  try { calls.length = 0; const a1 = await (await usageRoute(E, json, F(good(7)))).json(), a2 = await (await usageRoute(E, json, F(good(8)))).json(), a3 = await backgroundAllowed(E, F(good(99999))); ok("the count is asked once and then remembered, by the badge and by the background run", calls.length === 1 && !a1.cached && a2.cached === true && a2.used === 7 && a3.used === 7, JSON.stringify([calls.length, a1, a2, a3])); mem.clear(); calls.length = 0; await backgroundAllowed(E, F(good(5))); const a4 = await backgroundAllowed(E, F(good(6))); ok("what the background run asked is remembered too", calls.length === 1 && a4.used === 5, JSON.stringify([calls.length, a4])); }
  finally { if (had) Object.defineProperty(globalThis, "caches", had); else delete globalThis.caches; } }
console.log(`usage tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
