/* The shared SportyBet gate (worker/gate.js) used by the baseball AND ice hockey workers:
   one queue, one gap, and the two engines take turns. Run: node tests/gate-turns.test.mjs */
const G = await import("../worker/gate.js");
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log("FAIL:", msg); } };

/* a fake clock: sleep() inside the gate is setTimeout, so short gaps keep the test fast */
const GAP = 300;
globalThis.__TN_GATE_GAP_MS = GAP;
const sent = [];
globalThis.fetch = async (url, init) => { sent.push({ url: String(url), at: Date.now(), method: (init && init.method) || "GET" }); return { status: 200, text: async () => JSON.stringify({ bizCode: 10000, data: {} }) }; };
const mem = () => { const m = new Map(); return { storage: { get: async (k) => m.get(k), put: async (k, v) => { m.set(k, JSON.parse(JSON.stringify(v))); } } }; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rd = (owner, wait) => ({ path: "factsCenter/x?o=" + owner, method: "GET", kind: "read", owner, maxWaitMs: wait == null ? 1 : wait });

ok(G.ownerOf({}) === "bz" && G.ownerOf({ owner: "IH" }) === "ih" && G.ownerOf({ owner: "zz" }) === "bz", "owner defaults to baseball; unknown owners count as baseball");
ok(G.turnHolder({ last: "bz", at: 100, want: { ih: 150 } }, "bz", 200, 1000) === "ih", "baseball went last and ice hockey asked since: ice hockey's turn");
ok(G.turnHolder({ last: "bz", at: 100, want: { ih: 50 } }, "bz", 200, 1000) === null, "ice hockey's ask was before the last request: baseball may go");
ok(G.turnHolder({ last: "ih", at: 100, want: { bz: 150 } }, "bz", 200, 1000) === null, "the engine that did not go last is never held");
ok(G.turnHolder({ last: "bz", at: 100, want: { ih: 150 } }, "bz", 150 + 1000 + 120e3 + 1, 1000) === null, "an old ask (gap + 2 min ago) no longer holds the turn");

/* 1. baseball goes, ice hockey asks during the gap (busy), baseball asks again after the gap: refused, ice hockey goes */
{
  sent.length = 0; const g = new G.SbGate(mem(), {});
  const a = await g.run(rd("bz"));
  ok(a.gate === "ok", "first request served (" + a.gate + ")");
  const b = await g.run(rd("ih"));
  ok(b.gate === "busy" && sent.length === 1, "ice hockey inside the gap is refused and sends nothing");
  await sleep(GAP + 30);
  const c = await g.run(rd("bz"));
  ok(c.gate === "busy" && c.turn === "ih" && /ice hockey engine's turn/.test(c.reason) && sent.length === 1, "baseball again after the gap: refused, it is ice hockey's turn (" + JSON.stringify(c) + ")");
  const d = await g.run(rd("ih"));
  ok(d.gate === "ok" && sent.length === 2, "ice hockey goes next");
  ok((await g.run(rd("bz"))).gate === "busy", "baseball inside ice hockey's gap waits");
  await sleep(GAP + 30);
  const e = await g.run(rd("ih"));
  ok(e.gate === "busy" && e.turn === "bz", "ice hockey again: refused, baseball asked after ice hockey's request, so it is baseball's turn");
  const f = await g.run(rd("bz"));
  ok(f.gate === "ok" && sent.length === 3, "baseball goes");
  ok(sent[1].at - sent[0].at >= GAP - 5 && sent[2].at - sent[1].at >= GAP - 5, "never two SportyBet requests closer than the gap, whoever asks");
  const st = g.status();
  ok(st.byOwner.bz === 2 && st.byOwner.ih === 1 && st.count === 3 && st.turn.read.last === "bz", "status counts each engine's requests (" + JSON.stringify(st.byOwner) + ")");
}
/* 2. a quiet engine never holds the other up: baseball alone goes every gap */
{
  sent.length = 0; const g = new G.SbGate(mem(), {});
  for (let i = 0; i < 3; i++) { const r = await g.run(rd("bz", GAP + 100)); ok(r.gate === "ok", "baseball alone, request " + (i + 1) + " served"); }
  ok(sent.length === 3, "three requests, all baseball");
}
/* 3. both engines asking at the same moment: one request, then the other after the gap, never together */
{
  sent.length = 0; const g = new G.SbGate(mem(), {});
  const [x, y] = await Promise.all([g.run(rd("bz", GAP + 200)), g.run(rd("ih", GAP + 200))]);
  ok(x.gate === "ok" && y.gate === "ok" && sent.length === 2 && sent[1].at - sent[0].at >= GAP - 5, "asked together: served one after the other, a full gap apart");
}
/* 4. a rate-limit answer to either engine pauses both */
{
  sent.length = 0; const g = new G.SbGate(mem(), {});
  const keep = globalThis.fetch;
  globalThis.fetch = async (url) => { sent.push({ url: String(url), at: Date.now() }); return { status: 200, text: async () => JSON.stringify({ bizCode: 19411, message: "rate limit exceeded" }) }; };
  const a = await g.run(rd("ih"));
  globalThis.fetch = keep;
  ok(a.gate === "limited", "ice hockey gets the rate-limit answer");
  const b = await g.run(rd("bz", 60e3));
  ok(b.gate === "paused" && sent.length === 1, "baseball is paused too and sends nothing");
}
/* 5. bookings: own lane, same turn rule with the 10-s gap */
{
  sent.length = 0; const g = new G.SbGate(mem(), {});
  const bk = (owner) => ({ path: "orders/share", method: "POST", body: "{}", kind: "book", owner, maxWaitMs: 1 });
  ok((await g.run(bk("ih"))).gate === "ok", "ice hockey booking served");
  ok((await g.run(rd("bz"))).gate === "ok", "a baseball read is not held up by a booking (separate lane)");
}
/* 6. the turn survives a restart (kept in Durable Object storage) */
{
  const st = mem(); const g1 = new G.SbGate(st, {});
  await g1.run(rd("bz")); await g1.run(rd("ih"));
  await sleep(GAP + 30);
  const g2 = new G.SbGate(st, {});
  const r = await g2.run(rd("bz"));
  ok(r.gate === "busy" && r.turn === "ih", "after a restart baseball still waits for ice hockey's turn");
}
console.log("shared gate turn tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
