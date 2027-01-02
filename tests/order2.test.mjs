/* Holds the owner's choices: LOCKED #16, LOCKED #17, LOCKED #18, LOCKED #19, LOCKED #20, LOCKED #21, LOCKED #22, LOCKED #23. */
/* The checks for the owner's order of 29 December 2026. Each one runs the engine's own code on made-up data; nothing is fetched. */
import fs from "node:fs";
const retired = (f) => { try { return /^\/\* Retired/.test(fs.readFileSync(new URL("../" + f, import.meta.url), "utf8")); } catch (_e) { return true; } }; /* a retired stub holds no code: the push tool cannot delete a file */
const file = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8"), page = file("index.html");
const worker = file("worker/bz-worker.js"), finite = (v) => typeof v === "number" && Number.isFinite(v);
/* one function out of a file, by its name */
const cut = (name, src = page, from = "") => { const s = from ? src.indexOf(from) : 0, re = new RegExp("(?:async\\s+)?function\\s*\\*?\\s*" + name.replace(/\$/g, "\\$") + "\\s*\\(", "g"); re.lastIndex = Math.max(0, s); const m = re.exec(src); if (!m || s < 0) throw new Error("no function " + name); for (let e = src.indexOf("}", m.index); e > 0 && e < m.index + 400000; e = src.indexOf("}", e + 1)) { const t = src.slice(m.index, e + 1); try { new Function("return (" + t + ")"); return t; } catch (_e) { /* not the end yet */ } } throw new Error("no end of " + name); };
/* the named functions together, with stand-ins for what they use */
const make = (names, env = {}, src = page, more = "") => new Function(...Object.keys(env), names.map((n) => cut(n, src)).join("\n") + "\n" + more + "\nreturn {" + names.join(",") + "};")(...Object.values(env));
let good = 0, bad = 0; const same = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) good++; else { bad++; console.log("  FAIL " + n + "\n    got  " + JSON.stringify(a) + "\n    want " + JSON.stringify(b)); } };
const group = async (n, f) => { try { await f(); } catch (e) { bad++; console.log("  FAIL " + n + " threw " + (e && e.stack || e)); } };
await group("games used, siren line", async () => { const { createRequire } = await import("node:module"), G = createRequire(import.meta.url)("../shared/games-used.js"); G.show({}, { sides: [{ name: "Alpha", rows: [] }], marks: { a: { all: 3 } } });
  same("the engine still knows the games, the page has no list", [/Alpha/.test(G.known()), G.label("aFTScored", 5, 5), (G.show(null), G.known())], [true, "3/5 THIS SEASON + 2 OLDER", ""]); same("no such list and no siren line on the page", [/id\s*=\s*"gamesUsed"/.test(page), /double-tap again/.test(page)], [false, false]); });
await group("a blocked robot", async () => { const { createRequire } = await import("node:module"), { runFault, watchOwn } = createRequire(import.meta.url)("../tools/run-end.js"), f = (o) => runFault(o) !== "";
  same("shut out: red. Quiet day, a part lost, something predicted, a dry run: green", [f({ asked: 20, lost: 20, useful: 0 }), f({ asked: 20, lost: 10, useful: 0, games: 36 }), f({ asked: 20, lost: 0, useful: 0 }), f({ asked: 20, lost: 4, useful: 0 }), f({ asked: 20, lost: 20, useful: 3 }), f({ dry: true, asked: 9, lost: 9 })], [true, true, false, false, false, false]);
  const on = {}, q = (u, e, m) => ({ url: () => u, method: () => m || "GET", failure: () => ({ errorText: e }) }), c = watchOwn({ on: (n, g) => { on[n] = g; } }, (u) => /own/.test(u)), a = (u, s) => ({ status: () => s, request: () => q(u) });
  for (const x of [q("own/1"), q("own/2"), q("own/3", "", "OPTIONS"), q("other")]) on.request(x); on.requestfailed(q("own/1", "net::ERR_FAILED")); on.requestfailed(q("own/2", "net::ERR_ABORTED")); on.requestfailed(q("other", "net::ERR_FAILED")); [401, 403, 404, 200, 429, 502].forEach((s) => on.response(a("own/2", s))); on.response(a("other", 500)); same("what counts as lost", c, { asked: 2, lost: 5 });
  same("the robot hands both numbers over", /lost: (own|asked)\.lost, useful: /.test(file("tools/shadow-run.js")), true); });
await group("LOCKED #18", async () => { const { createRequire } = await import("node:module"), { recent } = createRequire(import.meta.url)("../shared/games-used.js"), D = 864e5, now = Date.UTC(2026, 11, 29), ago = (...d) => d.map((x) => ({ t: now - x * D })), days = (l) => l.map((g) => Math.round((now - g.t) / D));
  same("LOCKED #18 this season and the last one count, the one before does not", days(recent(ago(5, 60, 250, 300, 370, 420, 560, 640), now)), [5, 60, 250, 300, 370, 420]);
  same("LOCKED #18 a team that left out a season has none of the season before last", days(recent(ago(2, 30, 600, 610), now)), [2, 30]);
  same("LOCKED #18 national teams have long breaks: a year always counts, two years never", days(recent(ago(40, 130, 260, 364, 500, 731), now)), [40, 130, 260, 364]);
  same("LOCKED #18 tennis: this year and the last one", days(recent(ago(3, 100, 400, 727, 730), now, null, true)), [3, 100, 400, 727]); });
await group("LOCKED #19 LOCKED #20 LOCKED #21 no price (owner, 1 Jan 2027)", async () => {
  same("price rule, money and recorder deleted", ["shared/price-rule.js", "shared/price-receipt.js", "tools/money-core.mjs", "tools/lines-core.mjs", "tools/ev-lab.mjs"].map((f) => retired(f)), [true, true, true, true, true]);
  const W = await import("../worker/legacy.js");
  const out = W.linesOnly([{ id: 258, status: 0, outcomes: [{ id: "12", isActive: 1, odds: "1.85" }, { id: "13", isActive: 0, odds: "1.95" }] }])[0].outcomes;
  same("server keeps odds display only, strips paid/fair from catalogue", out.map((o) => ["odds" in o, "paid" in o, "fair" in o]), [[true, false, false], [true, false, false]]);
  same("page has no price gate", [/PriceRule/.test(page), /bzPaidAt/.test(page)], [false, false]);
  const F = await import("../worker/learn.js"); same("saved prediction carries no paid", ["paid" in F.cleanFinal({ line: 44.5, paid: 1.85 }), "w" in F.cleanFinal({ line: 44.5, w: 0.6 })], [false, false]);
});
await group("LOCKED #22 a wide range is a line", async () => { let v = ""; const F = new Function("document", "BZ_LINE_IDS", "bzIsHcp", "NaNv", cut("bzReadLine", page) + ";return bzReadLine;")({ getElementById: () => ({ value: v }) }, { ft: ["x"], hcp: ["y"] }, (m) => m === "hcp", NaN), go = (x, m) => { v = x; return F(m || "ft"); };
  same("the middle is the line", ["34.5-54.5", "54.5 \u2013 34.5", "44.5-45", "44.5", "abc", "0-5"].map((x) => { const n = go(x); return Number.isNaN(n) ? "none" : n; }), [44.5, 44.5, 45, 44.5, "none", "none"]); same("a handicap is a plain number", [go("-3.5", "hcp"), Number.isNaN(go("1-2", "hcp"))], [3.5, true]); });
same("LOCKED #23 stands as the owner chose it", file("index.html").split("freshCfg() { return { legs: 8,").length > 1, true);
/* CHECKS */
await group("the lines of all open picks", async () => { const { createRequire } = await import("node:module"), W = createRequire(import.meta.url)("../shared/line-watch.js"), on = [], P = (step) => W.page({ picks: () => [{ id: 1 }, { id: 2 }], open: step, move: () => {}, hold: (v) => on.push(v), quiet: () => false, start: () => 0, off: () => false, ids: () => [], market: () => "ft", side: () => "over", line: () => 1, at: () => 0, steps: () => [1], newest: () => null, now: () => null, drop: () => {}, save: () => {} });
  P(() => false).follow(); same("the page may weigh its lists once for all picks", on, [true, false]); on.length = 0; let threw = false; try { P(() => { throw new Error("x"); }).follow(); } catch (_e) { threw = true; } same("and never keeps them after a fault", [threw, on], [true, [true, false]]); });
console.log("the order of 29 December: " + good + " passed, " + bad + " failed"); process.exit(bad ? 1 : 0);
