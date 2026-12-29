/* LOCKED NOTE #909 (LOCKED #909): issue 706, LOCKED NOTE #910 (LOCKED #910): issue 948, LOCKED NOTE #911 (LOCKED #911): issue 1072, LOCKED NOTE #912 (LOCKED #912): issue 1074, LOCKED NOTE #913 (LOCKED #913): issue 1075, LOCKED NOTE #914 (LOCKED #914): issue 1076, LOCKED NOTE #915 (LOCKED #915): issue 1467, LOCKED NOTE #916 (LOCKED #916): issue 1796, LOCKED NOTE #917 (LOCKED #917): issue 1797, LOCKED NOTE #918 (LOCKED #918): issue 1798, LOCKED NOTE #919 (LOCKED #919): issue 1799, LOCKED NOTE #920 (LOCKED #920): issue 1800, LOCKED NOTE #921 (LOCKED #921): issue 1895, LOCKED NOTE #922 (LOCKED #922): issue 1896, LOCKED NOTE #923 (LOCKED #923): issue 1897. Fixed for good, see LOCKED-NOTES.md. */
/* LOCKED NOTE #1094 (LOCKED #1094): issue 125, LOCKED NOTE #1098 (LOCKED #1098): issue 343, LOCKED NOTE #1102 (LOCKED #1102): issue 480, LOCKED NOTE #1104 (LOCKED #1104): issue 566, LOCKED NOTE #1105 (LOCKED #1105): issue 567, LOCKED NOTE #1110 (LOCKED #1110): issue 1366, LOCKED NOTE #1111 (LOCKED #1111): issue 1389, LOCKED NOTE #1112 (LOCKED #1112): issue 1554, LOCKED NOTE #1113 (LOCKED #1113): issue 1702, LOCKED NOTE #1115 (LOCKED #1115): issue 1965, LOCKED NOTE #1118 (LOCKED #1118): issue 2224, LOCKED NOTE #1119 (LOCKED #1119): issue 2464, LOCKED NOTE #1120 (LOCKED #1120): issue 2465, LOCKED NOTE #1121 (LOCKED #1121): issue 2466. Fixed for good, see LOCKED-NOTES.md. */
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
/* weak tests of the list, part 11 */
{ const okd = (n, c, d) => ok(c, n + (d ? " — " + d : "")), GM = await import("../worker/gate.js"), j = JSON.stringify, was = globalThis.fetch, wasGap = globalThis.__TN_GATE_GAP_MS, good = { bizCode: 10000, data: {} }; let sent = [], reply = () => [200, j(good)]; globalThis.__TN_GATE_GAP_MS = 0;
  globalThis.fetch = async (u, o) => { sent.push({ u: String(u), m: o.method, h: o.headers, b: o.body, s: o.signal }); const x = reply(String(u), o); if (x instanceof Error) throw x; return new Response(x[1], { status: x[0] }); };
  const gate = (st) => new GM.SbGate(st || null, {}), get = (g, path, o) => g.run(Object.assign({ path, method: "GET", kind: "read" }, o)), post = (g, o) => g.run(Object.assign({ path: "orders/share", method: "POST", body: '{"a":1}', kind: "book" }, o)), free = (g) => { g.s.nextAt = 0; g.s.pausedUntil = 0; g.s.book.nextAt = 0; g.s.book.pausedUntil = 0; }, SLOW = [200, '{"bizCode":19411,"message":"Rate limit exceeded"}'];
  /* what is asked, and how */
  { const g = gate(); await get(g, "factsCenter/x?day=1"); await post(g); const [a, b] = sent; okd("#948 #1896 a read goes to SportyBet's own address, with its headers and a time limit", a.u === "https://www.sportybet.com/api/ng/factsCenter/x?day=1" && a.m === "GET" && a.b === undefined && j(a.h) === j(GM.READ_HEADERS) && a.h.clientid === "web" && a.h.operid === "2" && a.h.platform === "web" && /Mozilla/.test(a.h["User-Agent"]) && a.h.Referer === "https://www.sportybet.com/ng/" && a.s instanceof AbortSignal && !a.s.aborted, j(a)); okd("#1796 #1896 a booking is sent as a booking, with what is booked in it", b.u === "https://www.sportybet.com/api/ng/orders/share" && b.m === "POST" && b.b === '{"a":1}' && j(b.h) === j(GM.BOOK_HEADERS) && b.h["Content-Type"] === "application/json" && b.s instanceof AbortSignal, j(b)); }
  /* the memory: the answer itself, how long, for which address, what never goes in, how many */
  { const g = gate(); let n = 0; reply = () => [200, j(Object.assign({ n: ++n }, good))]; const R = { reuseMs: 60e3 }, one = await get(g, "a?day=1", R), two = await get(g, "a?day=1", R), three = await get(g, "a?day=2", R); okd("#706 the answer from memory is the one that was given", two.reused === true && two.gate === "ok" && two.status === 200 && two.text === one.text && two.at === one.at && JSON.parse(two.text).n === 1, j(two)); okd("#1797 another day in the address is another question", !three.reused && JSON.parse(three.text).n === 2, j(three));
    const k = [...g.memo.keys()][0], age = (ms) => { g.memo.get(k).at = Date.now() - ms; return get(g, "a?day=1", R); }; okd("#1467 after its time the answer is asked for anew", (await age(59e3)).reused === true && !(await age(60e3 + 1)).reused && n === 3, String(n));
    const h = gate(), bad = [[500, j(good)], [200, '{"bizCode":19000}'], SLOW, [404, "no"]], left = []; for (const x of bad) { reply = () => x; free(h); await get(h, "bad" + left.length, R); left.push(h.memo.size); } reply = () => [200, j(good)]; free(h); const again = await get(h, "bad0", R); okd("#1897 only a good answer is remembered", left.join() === "0,0,0,0" && !again.reused && again.status === 200, j([left, again])); for (let i = 0; i < 15; i++) await get(h, "many" + i, R); okd("#1897 twelve answers at most, the oldest goes first", h.memo.size === 12 && (await get(h, "many14", R)).reused === true && !(await get(h, "many0", R)).reused, String(h.memo.size)); }
  /* the ways SportyBet can say no */
  { const kinds = [[[429, "x"], "limited"], [[403, "<html>Forbidden</html>"], "ok"], [[403, "Request blocked"], "limited"], [[500, "x"], "ok"], [new Error("no net"), "error"]], got = []; for (const [x] of kinds) { const g = gate(); reply = () => x; const r = await get(g, "x"); got.push(r.gate); reply = () => [200, j(good)]; const paused = g.s.pausedUntil > Date.now(); free(g); const n = await get(g, "y"); got.push(paused, n.gate, g.s.pauseMs); if (x instanceof Error) okd("#1074 a question that never arrived is told, and the next one goes out", r.gate === "error" && /^sportybet_fetch_failed: .*no net/.test(r.error) && /no net/.test(r.error), j(r)); } okd("#1074 too many, forbidden, blocked, broken, no network: only the first and the third pause", j(got) === j(["limited", true, "ok", 0, "ok", false, "ok", 0, "limited", true, "ok", 0, "ok", false, "ok", 0, "error", false, "ok", 0]), j(got)); }
  { const g = gate(), len = []; reply = () => SLOW; for (let i = 0; i < 7; i++) { free(g); const t = Date.now(), r = await get(g, "x"); len.push(Math.round((g.s.pausedUntil - t) / 60e3)); if (r.retryAt !== g.s.pausedUntil) len.push("not told"); } okd("#1798 the pause really gets longer: 10, 20 and then 30 minutes, by the order of 29 December 2026", len.join() === "10,20,30,30,30,30,30", len.join()); const b = []; for (let i = 0; i < 3; i++) { free(g); const t = Date.now(); await post(g); b.push(Math.round((g.s.book.pausedUntil - t) / 60e3)); } okd("#1798 the bookings have a pause of their own that grows the same way", b.join() === "10,20,30", b.join()); }
  /* the daily limit */
  { reply = () => [200, j(good)]; const g = gate(); okd("#1072 four hundred requests a day at the most", GM.DAILY_CAP === 400); g.s.count = 399; const last = await get(g, "x"), n = sent.length, no = [await get(g, "y"), await post(g)]; okd("#1800 the last one goes, then neither a read nor a booking", last.gate === "ok" && no.every((x) => x.gate === "cap") && sent.length === n && g.s.count === 400, j([last.gate, no.map((x) => x.gate), g.s.count]));
    g.s.day = "2000-01-01"; const day = []; for (let i = 0; i < 3; i++) { free(g); await get(g, "d" + i); day.push(g.s.count); } okd("#1799 the new day is written down, so its requests add up", day.join() === "1,2,3" && g.s.day === new Date().toISOString().slice(0, 10), j([day, g.s.day]));
    const c = g.s.count; g.s.nextAt = Date.now() + 9e4; const busy = await get(g, "x", { maxWaitMs: 1 }); g.s.pausedUntil = Date.now() + 9e4; const paused = await get(g, "x"); g.memo.set("GET kept", { at: Date.now(), status: 200, text: "x" }); const kept = await get(g, "kept", { reuseMs: 6e4 }); okd("#1895 what was not sent does not count", busy.gate === "busy" && paused.gate === "paused" && kept.reused === true && g.s.count === c, j([busy.gate, paused.gate, g.s.count, c])); }
  /* the waiting time of each lane, as it is without a test's own */
  { delete globalThis.__TN_GATE_GAP_MS; const g = gate(), t = Date.now(); await get(g, "x"); await post(g); const near = (x, y) => Math.abs(x - t - y) < 3000; okd("#1075 after a read the next one waits ten minutes, after a booking the next booking ten seconds", near(g.s.nextAt, 10 * 60e3) && near(g.s.book.nextAt, 10e3), j([g.s.nextAt - t, g.s.book.nextAt - t])); globalThis.__TN_GATE_GAP_MS = 0; }
  /* a restart, with a storage that takes its time */
  { const kept = new Map(), later = () => new Promise((f) => setTimeout(f, 15)), st = { storage: { get: async (k) => { await later(); return kept.get(k); }, put: async (k, v) => { const x = JSON.parse(j(v)); await later(); kept.set(k, x); } } }, a = gate(st); reply = () => SLOW; await get(a, "x"); const b0 = await post(a); okd("#1076 an answer is given when the state is stored, not before", b0.gate === "limited" && kept.get("gate") && kept.get("gate").count === 2 && kept.get("gate").book.pausedUntil === a.s.book.pausedUntil, j(kept.get("gate")));
    const b = gate(st), n = sent.length, r = await get(b, "y"), q = await post(b); okd("#1076 after a restart everything is as it was: both pauses, the count, what was last", r.gate === "paused" && q.gate === "paused" && sent.length === n && ["count", "pauseMs", "pausedUntil", "nextAt", "limited", "lastLimitAt", "day"].every((k) => b.s[k] === a.s[k]) && j(b.s.book) === j(a.s.book) && j(b.s.last) === j(a.s.last) && b.s.count === 2 && b.s.pauseMs === 10 * 60e3, j([a.s, b.s])); }

  globalThis.fetch = was; globalThis.__TN_GATE_GAP_MS = wasGap; }
/* weak tests of the list, part 50 */
{ /* the repairs of the locked gate, with a storage and a clock of our own */
  const GN = await import("../worker/gate.js"), OKF = (n, c, d) => ok(c, n + (c ? "" : " — " + d)), j = JSON.stringify, wasF = globalThis.fetch, wasG = globalThis.__TN_GATE_GAP_MS, realNow = Date.now, day = () => new Date(Date.now()).toISOString().slice(0, 10), GOOD = '{"bizCode":10000,"data":{}}', nap = (ms) => new Promise((f) => setTimeout(f, ms));
  let sent = 0, reply = [200, GOOD]; globalThis.__TN_GATE_GAP_MS = 0; globalThis.fetch = async (u) => { if (/cdn-cgi/.test(String(u))) return new Response("colo=X"); sent++; return new Response(reply[1], { status: reply[0] }); };
  const box = (v) => { const m = new Map(v === undefined ? [] : [["gate", v]]), b = { m, bad: { get: 0, put: 0 }, puts: 0, storage: { get: async (k) => { if (b.bad.get) { b.bad.get--; throw new Error("storage"); } return m.get(k); }, put: async (k, x) => { b.puts++; if (b.bad.put) { b.bad.put--; throw new Error("storage"); } m.set(k, JSON.parse(j(x))); }, delete: async (k) => m.delete(k) } }; return b; }, own = "bz";
  const get = (g, o) => g.run(Object.assign({ path: "a", method: "GET", kind: "read", owner: own }, o)).catch((e) => ({ gate: "threw " + e })), book = (g, o) => g.run(Object.assign({ path: "orders/share", method: "POST", body: "{}", kind: "book", owner: own }, o)).catch((e) => ({ gate: "threw " + e })), free = (g) => { if (typeof g.s.book !== "object") g.s.book = {}; g.s.nextAt = 0; g.s.book.nextAt = 0; if (g.s.turn) g.s.turn = { read: { last: null, at: 0, want: {} }, book: { last: null, at: 0, want: {} } }; };
  { const b = box({ day: day(), count: 7, nextAt: 0, limited: 3, book: { nextAt: 0, pausedUntil: 0, pauseMs: 0 } }); b.bad.get = 2; const g = new GN.SbGate(b, {}), r1 = await get(g), mid = g.s.count; free(g); const r2 = await get(g); OKF("#480 #1389 a storage that fails for a moment does not close the gate, and what it knew is found again", r1.gate === "ok" && r2.gate === "ok" && g.s.count === 9 && g.s.limited === 3 && b.m.get("gate").count === 9, j([r1.gate, mid, r2.gate, g.s.count, b.m.get("gate")])); }
  { const b = box({ day: day(), count: 50, pausedUntil: Date.now() + 6e5, pauseMs: 6e5 }); b.bad.get = 1e9; const g = new GN.SbGate(b, {}); await get(g); free(g); await get(g); OKF("#480 an unread storage is never written over", b.puts === 0 && b.m.get("gate").count === 50 && g.s.count === 2, j([b.puts, g.s.count])); b.bad.get = 0; const p = await get(g); OKF("#480 the pause that was stored holds as soon as the storage answers", p.gate === "paused" && g.s.count === 52, j([p, g.s.count])); }
  { const b = box(); b.bad.put = 1e9; const g = new GN.SbGate(b, {}), r = await book(g); OKF("#2465 the answer comes also when it can not be stored", r.gate === "ok" && r.text === GOOD && g.s.count === 1, j(r)); }
  { const b = box(), g = new GN.SbGate(b, {}); let seen = null; const f = globalThis.fetch; globalThis.fetch = async (u) => { if (!/cdn-cgi/.test(String(u))) seen = JSON.parse(j(b.m.get("gate") || null)); return f(u); }; globalThis.__TN_GATE_GAP_MS = 5000; await get(g); globalThis.__TN_GATE_GAP_MS = 0; globalThis.fetch = f; OKF("#2464 a request is written down before it is sent", !!seen && seen.count === 1 && seen.nextAt > Date.now() + 3000, j(seen)); }
  { const D = { day: "yesterday", count: "x", nextAt: null, pausedUntil: "soon", pauseMs: -5, days: [1], recent: { a: 1 }, book: "no", last: 4, lastLimit: "x", turn: [], byOwner: 7, where: 3 }, b = box(D), g = new GN.SbGate(b, {}), r = await get(g); free(g); const q = await book(g), s = g.status(); OKF("#1554 a damaged state is repaired when it is read", r.gate === "ok" && q.gate === "ok" && s.count === 2 && g.s.day === day() && s.pausedUntil === 0 && s.pauseMs === 0 && s.last.status === 200 && Number.isFinite(b.m.get("gate").nextAt) && Number.isFinite(b.m.get("gate").book.nextAt), j([r, q, b.m.get("gate")]));
    for (const v of ["text", 5, [1], { turn: { read: { want: [3], at: "x" } }, days: { "2026-01-01": null }, recent: [null, 3] }]) { const h = new GN.SbGate(box(v), {}), x = await get(h); OKF("#1554 also this one: " + j(v), x.gate === "ok" && h.status().count === 1, j([v, x])); } }
  { reply = [200, '{"bizCode":194110}']; const g = new GN.SbGate(null, {}), a = await get(g); reply = [200, '{"bizCode":19411}']; free(g); const c = await get(g); OKF("#567 only the very number of a limit is a limit", a.gate === "ok" && c.gate === "limited", j([a.gate, c.gate])); reply = [200, GOOD]; }
  { const g = new GN.SbGate(null, {}); await get(g); g.s.nextAt = Date.now() + 400; const n = sent, a = await get(g, { maxWaitMs: 0, path: "b" }); g.s.nextAt = 0; if (g.s.turn) free(g); const c = await get(g, { maxWaitMs: 0, path: "c" }); OKF("#1702 no waiting time is no waiting", a.gate === "busy" && c.gate === "ok" && sent === n + 1, j([a.gate, c.gate, sent - n])); }
  { const g = new GN.SbGate(null, {}), f = globalThis.fetch; globalThis.fetch = async (u) => { await nap(1300); return f(u); }; const n = sent, [a, b, c] = await Promise.all([book(g, { maxWaitMs: 1500 }), book(g, { maxWaitMs: 1500 }), book(g, { maxWaitMs: 1500 })]); globalThis.fetch = f; OKF("#2466 a booking that stood in the queue too long is refused with a time, not sent late", a.gate === "ok" && b.gate === "ok" && c.gate === "busy" && c.retryAt >= Date.now() - 200 && /busy for 3 s/.test(c.reason) && sent === n + 2, j([a.gate, b.gate, c, sent - n])); }
  { const g = new GN.SbGate(null, {}); g.s.count = GN.DAILY_CAP - 1; g.s.nextAt = Date.now() + 300; const n = sent, [a, c] = await Promise.all([get(g), nap(100).then(() => book(g))]); OKF("#566 #1366 a request that waits has its place in the daily number already", a.gate === "ok" && c.gate === "cap" && g.s.count === GN.DAILY_CAP && sent === n + 1, j([a.gate, c.gate, g.s.count])); }
  { const g = new GN.SbGate(null, {}); g.s.count = 9; g.s.nextAt = Date.now() + 300; const p = get(g); await nap(100); const D = Date; const next = 26 * 3600e3; globalThis.Date = class extends D { constructor(...x) { super(...(x.length ? x : [D.now() + next])); } static now() { return D.now() + next; } }; let r; try { r = await p; } finally { globalThis.Date = D; } OKF("#566 a request that waited over midnight counts for the new day", r.gate === "ok" && g.s.count === 1 && g.s.day === new D(D.now() + next).toISOString().slice(0, 10), j([r.gate, g.s.count, g.s.day])); }
  { const g = new GN.SbGate(null, {}); await get(g); g.s.day = "2020-01-01"; if (g.s.byOwner) g.s.byOwner = { day: "2020-01-01", [own]: 9 }; const s = g.status(); OKF("#1965 after midnight the status shows today, with nothing asked yet", s.today === day() && s.count === 0 && g.s.day === "2020-01-01" && (!s.byOwner || j(s.byOwner) === j({ day: day() })), j([s.today, s.count, s.byOwner])); }
  { GN._resetLocalGate(); reply = [502, GOOD]; const r = await GN.sbJson({ TEST_LOCAL_GATE: 1 }, "x"); OKF("#2224 an error page with a good code in it is an error", r.error === "sportybet_http_502" && !r.body, j(r)); GN._resetLocalGate(); reply = [200, GOOD]; }
  { const g = new GN.SbGate(null, {}), t = Date.now(); OKF("#343 baseball has its own name in the queue", GN.OWNERS[GN.ownerOf({ owner: "bz" })] === "baseball" && GN.OWNERS[GN.ownerOf({})] === "baseball"); g.s.turn.read = { last: "ih", at: t - 1000, want: { bz: t - 500 } }; const r = await get(g, { owner: "ih" }); OKF("#343 and is named to who waits for it", r.gate === "busy" && r.turn === "bz" && r.reason.startsWith("the baseball engine's turn at SportyBet (the ice hockey engine went last)"), j(r)); }
  globalThis.fetch = wasF; globalThis.__TN_GATE_GAP_MS = wasG; }
/* locked repairs */
{ const G = await import("../worker/gate.js"), was = globalThis.setTimeout, asked = []; globalThis.setTimeout = (f, ms, ...a) => (ms >= 25000 ? (asked.push(ms), was(f, 20)) : was(f, ms, ...a));
  const env = (f) => { const ns = { idFromName: () => 1, get: () => ({ fetch: f }) }; return { SB_GATE: ns, TT_GATE: ns, SB_SHARED_GATE: ns }; }, go = async (f, q) => { const r = await G.sbGate(env(f), Object.assign({ path: "x" }, q)); return [r.gate, String(r.error || r.text)]; }, out = [await go(() => new Promise(() => {}), { maxWaitMs: 9000 }), await go(() => new Promise(() => {}), {}), await go(async () => ({ headers: { get: () => '{"gate":"ok"}' }, text: () => new Promise(() => {}) }), { maxWaitMs: 0 }), await go(async () => new Response("hello", { headers: { "X-Gate": '{"gate":"ok"}' } }), { maxWaitMs: 1000 })]; globalThis.setTimeout = was;
  ((n, c, d) => ok(c, n + (c ? "" : " — " + d)))("#125 a gate that hangs is given up after its own wait, SportyBet's 20 seconds and 5 more; one that answers is not touched", JSON.stringify([out.map(([g, t]) => [g, /gate_timeout$/.test(t) || t]), asked]) === JSON.stringify([[["error", true], ["error", true], ["error", true], ["ok", "hello"]], [34000, 55000, 25000, 26000]]), JSON.stringify([out, asked])); }
console.log("shared gate turn tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
