/* LOCKED #43, as superseded 1 Jan 2027: slip mixed over leagues/markets, ranked by win
   chance alone; no EV, no price. */
import fs from "fs"; import { createRequire } from "node:module"; const need = createRequire(import.meta.url), at = (f) => new URL("../" + f, import.meta.url).pathname;
const M = { exports: {} }; new Function("module", fs.readFileSync(at("shared/slip-mix.js"), "utf8"))(M); const S = M.exports;
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + " — " + JSON.stringify(x)); } };
const x = (game, league, market, p, push) => ({ game, league, market, p, push }), J = JSON.stringify;
ok("no EV helper", !("ev" in S));
ok("known chance only", [[0.6], [0.5], [NaN], [undefined], [0]].map(([p]) => S.allows(x(1, "a", "b", p))).join() === "true,true,false,false,false");
ok("worth is chance less push", Math.abs(S.worth(x(1, "a", "b", 0.6, 0.5)) - 0.3) < 1e-9);
{ const P = [x(1, "de", "ft", 0.70), x(2, "de", "ft", 0.698), x(3, "de", "ft", 0.697), x(4, "es", "ft", 0.697), x(5, "au", "h1", 0.696)];
  ok("best chance first, mix of league/market among near equals", J(S.pick(P, 3)) === "[0,4,3]", S.pick(P, 3));
  ok("every game once, never filled up", J(S.pick(P, 50).slice().sort()) === "[0,1,2,3,4]" && S.pick(P.concat(P), 50).length === 5); }
ok("box/step/keep", S.box(S.MAX) === "All" && S.typed("all") === S.MAX && S.step(5, 1, 12) === 6);
ok("said names unknown-chance games", /without a known chance/.test(S.said(2)) && S.said(0) === "");
{ const page = fs.readFileSync(at("index.html"), "utf8"); ok("page uses it", page.includes("SLIP-MIX BEGIN")); }
console.log("slip mix: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
