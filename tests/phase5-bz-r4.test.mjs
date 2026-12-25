/* Phase 5 cross-engine fixes, baseball, basketball issues 112-148 (present ones).
   Run: node tests/phase5-bz-r4.test.mjs */
import fs from "fs";
import { createRequire } from "module";
const req = createRequire(import.meta.url);
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log("FAIL:", msg); } };
const grab = (re) => { const m = html.match(re); if (!m) throw new Error("not found: " + re); return m[0]; };

/* 113/114: mode switch re-predicts the in-flight game; reset clears old-fill identity */
{
  let tag = "hard", calls = 0;
  const engineRule = { tag: () => tag };
  const src = grab(/function apWaitAgain\(g\) \{[\s\S]*?\n\}\n\/\* ready:[\s\S]*?async function predictOneNow\(g, ready\) \{/);
  const predictOneNow = async (g) => { calls++; if (calls === 1) tag = "hard-n"; g.status = "play"; g.best = { pick: tag }; g.src = "tracked"; g.pub = "x"; return true; };
  const predictOne = eval(src.replace(/async function predictOneNow\(g, ready\) \{$/, "") + "; predictOne");
  const g = { status: "pending" };
  await predictOne(g);
  ok(calls === 2 && g.best.pick === "hard-n", "113 in-flight game re-predicted in new mode");
  const g2 = { status: "play", best: {}, alts: [1], src: "tracked", pub: "p", svAt: 1, nPlays: 2, sig: {}, marketResults: [1] };
  eval(grab(/function apWaitAgain\(g\) \{[\s\S]*?\n\}/) + "; apWaitAgain")(g2);
  ok(g2.status === "pending" && !("src" in g2) && !("pub" in g2) && !("marketResults" in g2), "114 reset clears old-fill identity");
}

/* 115: failed IndexedDB save retries; dirty flush */
ok(/_idbDirty = true/.test(html) && /setTimeout\(idbFlush, Math\.min\(6e4/.test(html) && /_idbT \|\| _idbDirty/.test(html), "115 dirty flag, backoff retry and page-hide flush present");

/* 117: booking with every leg dropped throws in bookSafe; bkAdd refuses empty legs */
ok(/if \(!r\.legs\.length\) throw new Error\("SportyBet left out every game/.test(html), "117 bookSafe throws on zero accepted legs");
ok(/function bkAdd\(code, label, legs, batch, out, moved\) \{\s*if \(!Array\.isArray\(legs\) \|\| !legs\.length\) return;/.test(html), "117 bkAdd refuses empty legs");

/* 118: wake-lock race */
{
  const ctx = { wake: null }; let reqs = 0; const resolvers = [];
  Object.defineProperty(globalThis, "navigator", { value: { wakeLock: { request: () => { reqs++; return new Promise((res) => resolvers.push(res)); } } }, configurable: true });
  const lines = html.split("\n"), at = lines.findIndex((l) => l.startsWith("var _wakeTurn"));
  const end = lines.findIndex((l, i) => i > at && l.startsWith("function releaseWake")); const src = lines.slice(at, end + 1).join("\n");
  const fns = eval(src + "; ({ acquireWake, releaseWake })");
  const p1 = fns.acquireWake(), p2 = fns.acquireWake();
  ok(reqs === 1, "118 concurrent acquires issue one request");
  fns.releaseWake();
  let released = 0; resolvers.forEach((res) => res({ release: () => released++, addEventListener: () => {} }));
  await Promise.all([p1, p2]);
  ok(released === 1 && !ctx.wake, "118 acquire-then-release-before-resolve leaves nothing held");
}

/* 119: saved prediction found under any known id form */
ok(/const ids = \[\]; \[f\.bookEventId, f\.eventId, f\.sourceEventId\]/.test(html) && /ids\.map\(\(id\) => m\[id \+ "\|" \+ mk\]\)/.test(html), "119 saved rows try every known id");

/* 120/121: booking/random loaders sanitize and cap */
ok(/idx = Object\.create\(null\)/.test(html), "120 booking batch grouping is prototype-safe");
ok(/RND\.codes = Array\.isArray\(o\.codes\) \? o\.codes\.filter/.test(html) && /slice\(-BK_MAX\) : \[\]/.test(html), "120/121 random codes sanitized and capped on load");
ok(/if \(RND\.codes\.length > BK_MAX\) RND\.codes = RND\.codes\.slice\(-BK_MAX\)/.test(html), "121 random codes capped after push");
ok(/typeof v !== "number" \|\| !isFinite\(v\)/.test(html), "120 non-timestamp random used values dropped");

/* 132: invalid rollback changedAt does not stall tuning */
{
  const Lm = await import("../worker/learn.js"); const now = Date.now(), rows = [];
  for (let i = 0; i < 130; i++) rows.push({ t: now - (130 - i) * 864e5, edge: 5, need: 2.5, thr: 2.5, base: 2.5, use: true, play: true, status: i % 2 ? "win" : "loss", q: .5 });
  const r = Lm.tuneOne(rows, { v: 3, prev: 4, changedAt: "bogus" }, now);
  ok(!/checking the last change/.test(r.state.status), "132 invalid changedAt is skipped, tuning proceeds: " + r.state.status);
}

/* 133/141/147: Edge Lab backup, fingerprint, prototype league grouping */
{
  const EL = req("../shared/edge-lab.js"); const now = Date.now();
  let threw = false;
  try { EL.pure.use({ engine: "baseball", picks: () => [], market: () => "", dq: () => null, score: () => "" });
    EL.pure.read(JSON.stringify({ kind: "thebetceo-tracker-backup", engine: "baseball", picks: [null, { signature: "x", marketKey: "ft", eventDate: now, resultStatus: "win" }] })); } catch (e) { threw = /not a pick/.test(e.message); }
  ok(threw, "133 backup with a non-object element fails clearly");
  EL.pure.use({ engine: "baseball", picks: () => [{ signature: "s", resultStatus: "win", line: 8.5, edge: 1, side: "OVER", pick: "OVER 8.5", marketKey: "ft", eventDate: now }], market: () => "", dq: () => null, score: () => "" });
  const a = EL.pure.print().code;
  EL.pure.use({ engine: "baseball", picks: () => [{ signature: "s", resultStatus: "win", line: 9.5, edge: 2, side: "OVER", pick: "OVER 9.5", marketKey: "ft", eventDate: now }], market: () => "", dq: () => null, score: () => "" });
  ok(a !== EL.pure.print().code, "141 fingerprint changes with line/edge");
  ok(/var m = Object\.create\(null\)/.test(fs.readFileSync(new URL("../shared/edge-lab.js", import.meta.url), "utf8")), "147 league grouping is prototype-safe");
}

/* 139/144/146: prototype market names and malformed learned entries */
ok(/hasOwnProperty\.call\(BZ_MK_NAME/.test(html), "139 market-name lookup checks own property");
ok(/BZ_ACTIVE_MARKETS\.indexOf\(p\.marketKey\) < 0/.test(html), "144 restore guard rejects prototype-named markets");
ok(/T\.leagues\[k\] && typeof T\.leagues\[k\] === "object"/.test(html) && /g_bzTrust\.leagues\[l\] && g_bzTrust\.leagues\[l\]\.state/.test(html), "146 malformed trust entries are skipped");

console.log("phase5-bz-r4: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
