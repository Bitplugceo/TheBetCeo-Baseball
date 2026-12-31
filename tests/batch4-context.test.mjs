/* LOCKED #52 */
import fs from "node:fs"; let pass=0,fail=0; const ok=(n,c)=>c?pass++:(fail++,console.log("FAIL "+n));
const src=fs.readFileSync(new URL("../parts/08-engine/08-bz-batch4.js",import.meta.url),"utf8");
const B=new Function("window",src+";return BZBatch4;")({});
const c=B.context({weatherRuns:1,umpireRuns:.01}); ok("caps+unknown wider",c.terms.weather===B.CAPS.weather&&c.unknown>0&&c.sigmaWiden>0);
ok("mlb adapter label parse",/personal/.test(B.adapters.mlbStats.label)&&B.adapters.mlbStats.parseProbables({}).starterHome===null);
ok("met parse garbage unknown",B.adapters.metNorway.parse({}).tempC===null);
ok("odds no key",!B.adapters.oddsApi.enabled&&B.adapters.oddsApi.why==="no_key");
const g=B.budgetGuard(1,0); g.record(0); ok("budget",g.shouldCall(3600000,0,1).why==="budget");
console.log(`batch4: ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
