/* Phase 5 baseball, basketball issues 260-296: the one present cause (278) executed; guards for already-correct equivalents. Made-up data only. */
import fs from "node:fs"; import vm from "node:vm"; import assert from "node:assert";
const read = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log("ok -", m); };

/* 278: two slow last raid steps are both named late (timers scaled x1/100: 4.6s and 9.5s vs 4s limit) */
{
  const realST = setTimeout;
  const ctx = { console, navigator: { onLine: true }, document: { getElementById: () => null },
    setTimeout: (f, ms, ...a) => realST(f, (ms || 0) / 100, ...a), clearTimeout, Promise, Date, Set, Map };
  ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext(read("shared/raid.js"), ctx);
  const wait = (ms) => new Promise((r) => realST(r, ms));
  const rep = await ctx.window.engineRaid.run({ log() {}, open: () => [], first: [], jobs: [],
    last: [["one", () => wait(46)], ["two", () => wait(95)]], after: [] });
  ok(JSON.stringify(rep.late) === '["one","two"]', "278 both slow last steps named late");
  ok(read("index.html").includes("{ let open = true, one = cfg.last[i];"), "278 page copy synced");
}
/* 263: baseball horizon setting is really used */
ok(read("tools/shadow-run.js").includes("now + HORIZON_H * 3600e3"), "263 horizon_h limits the slate window");
/* 262: waiting excludes void/cancelled (status-based, no settlementNote) */
ok(read("index.html").includes('const bzWaiting = (p) => p.nowOff !== true && String(p.resultStatus || "pending").toLowerCase() === "pending";'), "262 void picks are not waiting");
/* 264: extra-innings final still gives WIN/LOSS from the worker verdict */
{
  const { verdict } = await import("../worker/settle.js");
  const f = { void: false, done: true, hs: 6, as: 5, qt: [6,5], h: { id: "1" }, a: { id: "2" },
    q: [[1,0],[0,1],[2,0],[0,2],[1,1],[0,0],[0,0],[0,0],[1,1],[0,0],[0,0]] };
  const v = verdict({ marketKey: "ft", side: "OVER", line: 10.5, hid: "1" }, f);
  ok(v && v.status === "win" && v.actual === 11, "264 extra-innings total verdict is win, not FINAL");
}
/* 269: booking and read pauses are separate lanes */
ok(read("worker/gate.js").includes('const book = this.laneOf(req) === "book", L = book ? this.s.book : this.s;'), "269 separate pause lanes");
/* 279/281: ratings pull aborts at 15s; brain-watch limit has play */
ok(/bz-ratings-v1[\s\S]{0,3000}AbortController\(\), stop = setTimeout\(function \(\) \{ ctl\.abort\(\); \}, 15000\)/.test(read("index.html")), "279 ratings request has 15s limit");
ok(read("shared/brain-watch.js").includes("Date.now() - st.at < EVERY - AGAIN"), "281 pull limit has play");
/* 287: every market id has a name */
{
  const html = read("index.html");
  for (const id of ["258","276","260","261","256","251"]) ok(html.includes('"' + id + '":'), "287 market " + id + " named");
}
/* absent subsystems stay absent (no invented equivalents) */
for (const s of ["lineMemory", "w_ou", "noOt", "settlementNote", "horizonMs", "ENGINE_USER", "repairtick"])
  ok(!read("index.html").includes(s) && !read("worker/bz-worker.js").includes(s), "absent: " + s);
console.log(n + " checks passed");
