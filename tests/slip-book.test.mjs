/* SportyBet moved lines (owner, 2 Jan 2027): booking run from catalogue IDs, no price gate.
   What remains: other lines of now, shift by our own number, moved names. */
import { createRequire } from "node:module"; const S = createRequire(import.meta.url)("../shared/slip-book.js");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + " — " + JSON.stringify(x)); } };
ok("SportyBet run, no price gate", typeof S.run === "function" && !("worth" in S) && !("paying" in S) && S.LIMIT === 50);
const bk = (l) => ({ eventId: "sr:match:1", marketId: "258", specifier: "total=" + l, outcomeId: "12" });
const row = (l, o, u, x) => Object.assign({ id: "258", specifier: "total=" + l, status: 0, outcomes: [{ id: "12", odds: o, isActive: 1 }, { id: "13", odds: u, isActive: 1 }] }, x);
const M = [row(8.5, 1.8, 1.95), row(9.5, 1.9, 1.88), row(10.5, 2, 1.75), row(9, 1.89, 1.89), Object.assign(row(4.5, 1.9, 1.9), { id: "260" })];
const ln = (x) => S.lines(Object.assign({ book: bk(7.5), markets: M }, x)).map((r) => r.line);
ok("main line only: the main line alone, no alternate lines", ln().join() === "9.5", ln());
ok("main line only: favourite-marked main line alone", ln({ markets: M.map((m) => m.specifier === "total=10.5" ? Object.assign({}, m, { favourite: 1 }) : m) }).join() === "10.5");
ok("main line only: exact pick line first, then main, nothing else", ln({ want: 8.5 }).join() === "8.5,9.5", ln({ want: 8.5 }));
const game = (x) => ({ home: "H", away: "A", best: Object.assign({ marketKey: "ft", pick: "OVER 7.5", line: 7.5, projection: 9.8, book: bk(7.5) }, x) });
const sh = (x, l) => { const r = S.shift(game(x), { line: l, from: 7.5, book: bk(l) }); return r ? r.best.pick + "|" + r.best.line : null; };
ok("pick stands on new line by our number", sh({}, 9.5) === "OVER 9.5|9.5", sh({}, 9.5));
ok("line beyond our number is no pick", sh({ projection: 9.2 }, 9.5) === null);
ok("others: main line only, and only if it holds", S.others(game({}), M, (g, r) => r.line).join() === "9.5", S.others(game({}), M, (g, r) => r.line));
ok("moved names old and new", S.moved([{ game: { best: { movedFrom: "OVER 7.5", pick: "OVER 9.5" } } }], () => "H").join() === "H: OVER 7.5 → OVER 9.5");
console.log("slip-book: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
