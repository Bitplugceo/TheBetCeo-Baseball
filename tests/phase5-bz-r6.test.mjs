import "./no-pin-open.mjs";
import { readSplit } from "../tools/split-text.mjs";
/* Phase 5 cross-engine fixes (baseball), issues 186-222: the ones present here. Made-up data only. */
import fs from "node:fs";
const retired = (f) => { try { return /^\/\* Retired/.test(fs.readFileSync(new URL("../" + f, import.meta.url), "utf8")); } catch (_e) { return true; } }; /* a retired stub holds no code: the push tool cannot delete a file */
import vm from "node:vm";
let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " " + JSON.stringify(x))); } };
const root = new URL("..", import.meta.url).pathname;
const read = (f) => readSplit(f);

/* the browser-free DQ checks stand before the Playwright skip */
{
  const t = read("tests/match-open-page.test.mjs");
  ok("DQ checks before the skip", t.indexOf("DQ.level") > 0 && t.indexOf("DQ.level") < t.indexOf("the page part is skipped"));
  ok("no early exit before them", !/if \(!pw\)[^\n]*process\.exit\(0\)/.test(t.slice(0, t.indexOf("DQ.level"))));
}

/* line recorder deleted (owner, 1 Jan 2027): no packSporty, raw pages not stored */
ok(retired("tools/lines-core.mjs"), "lines-core deleted");

/* the locked-notes guard can fail on a guard text that guards nothing */
{
  const { check } = await import("../tools/locked-notes.mjs");
  const note = (has, file = "index.html") => [{ n: 1, title: "t", was: "was wrong", now: "holds now", file, has }];
  ok("trivial guard text fails", check(note(["<html"])).length > 0);
  ok("a text both kept and gone fails", check([{ n: 1, title: "t", was: "was wrong", now: "holds now", file: "index.html", has: ["a long enough guard text"], gone: ["a long enough guard text"] }]).some((b) => /both kept and gone/.test(b)));
  const dup = [note(["a long enough guard text"])[0], { n: 2, title: "u", was: "was wrong", now: "holds now", file: "index.html", has: ["a long enough guard text"] }];
  ok("one text guarding two notes fails", check(dup).some((b) => /already guards/.test(b)));
  ok("the real notes still pass", check().length === 0, check());
}

/* the no-play edge reason never prints the same number on both sides */
{
  const m = /function bzEdgeText\(v, other\) \{[^\n]*/.exec(read("index.html"));
  const isFiniteVal = (v) => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v));
  const bzEdgeText = vm.runInNewContext(m[0] + "; bzEdgeText", { isFiniteVal });
  ok("close values differ in print", bzEdgeText(9.4989, 9.5) !== bzEdgeText(9.5, 9.4989), [bzEdgeText(9.4989, 9.5), bzEdgeText(9.5, 9.4989)]);
  ok("ordinary values keep one decimal", bzEdgeText(2.34, 5) === "2.3" && bzEdgeText(5, 2.34) === "5.0");
}

/* a locked part that is not in the list is named by the guard */
{
  const { check, lockedFiles } = await import("../tools/lock-inputs.mjs");
  ok("locked files are found by scanning", lockedFiles().includes("index.html") && lockedFiles().includes("worker/legacy.js"), lockedFiles());
  const fixture = root + "tools/phase5-locked-fixture.js";
  fs.writeFileSync(fixture, "/* LOCKED INPUT phase5Fixture: owner order, do not change. */\nconst x = 1;\n/* END LOCKED INPUT */\n");
  try {
    const r = check();
    ok("unlisted locked part fails and is named", r.bad.some((b) => b.includes("phase5-locked-fixture.js") && b.includes("phase5Fixture")), r.bad);
  } finally { fs.unlinkSync(fixture); }
  ok("the real list passes again", check().bad.length === 0, check().bad);
}

/* a corrupt stored file is never overwritten as if it were empty */
{
  const { update, getJson } = await import("../worker/store.js");
  let stored = "{corrupt: deleted rows were here";
  const env = { BZ_BUCKET: { get: async () => ({ text: async () => stored, etag: "e1" }), put: async (k, v) => { stored = v; return {}; } } };
  let err = "";
  try { await update(env, "picks/x.json", { rows: {} }, (d) => { d.rows = { fresh: 1 }; return d; }); } catch (e) { err = e.message; }
  ok("corrupt file refuses the write and stands untouched", /store_corrupt/.test(err) && stored.startsWith("{corrupt"), [err, stored]);
  ok("a plain read still answers the default, marked corrupt", (await getJson(env, "picks/x.json", null)).unreadable === true);
}

/* a first raid step is not waited on past the limit */
{
  globalThis.window = globalThis;
  globalThis.document = { getElementById: () => null };
  Object.defineProperty(globalThis, "navigator", { value: { onLine: true }, configurable: true });
  globalThis.fetch = async () => ({ status: 200 });
  vm.runInThisContext(read("shared/raid.js"));
  const t0 = Date.now();
  const rep = await window.engineRaid.run({ log: () => {}, open: () => [], first: [["slow", () => new Promise((r) => setTimeout(r, 20000))]], jobs: [], last: [], after: [] });
  const took = Date.now() - t0;
  ok("first step cut at about 6 seconds", rep && took >= 5500 && took < 9000, took);
}

/* single-slip and split/random booking share one guard */
{
  const t = read("index.html");
  ok("bookSlip refuses while a multi booking runs", /if \(ctx\.multiBusy\) \{ out\.innerHTML = '<div class="apNote">A booking is still running/.test(t));
  ok("multiBegin refuses while a single booking runs", t.includes("if (ctx.multiBusy || ctx.bookBusy) return null;"));
}

/* fingerprint covers line and score; CSV formulas stay text */
{
  await import("../shared/data-quality.js");
  vm.runInThisContext(read("shared/edge-lab.js"));
  const picks = [{ signature: "a|ft", resultStatus: "win", pick: "OVER 8.5", line: 8.5, openLine: 8.5, actual: 9, score: "5-4" }];
  EdgeLab.pure.use({ engine: "baseball", picks: () => picks, market: () => "Total", score: (p) => p.score, dq: () => null });
  const c1 = EdgeLab.pure.print().code;
  picks[0].line = 9.5; picks[0].score = "9-0"; picks[0].actual = 9;
  ok("a changed line/score changes the code", EdgeLab.pure.print().code !== c1);
  ok("formula text is neutralised, numbers stay numbers",
    EdgeLab.pure.cell("=2+5") === "'=2+5" && EdgeLab.pure.cell(" =2+5") === "' =2+5" && EdgeLab.pure.cell(-4.5) === "-4.5" && EdgeLab.pure.cell("@SUM(A1)") === "'@SUM(A1)");
}

console.log("phase5 bz r6: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
