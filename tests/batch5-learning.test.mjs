/* LOCKED #53 */
import fs from "node:fs"; let pass=0,fail=0; const ok=(n,c)=>c?pass++:(fail++,console.log("FAIL "+n));
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url),"utf8");
const B=new Function("window",read("parts/08-engine/09-bz-batch5.js")+";return BZBatch5;")({});
ok("live count kill",B.liveCount({threshold:"LIVE",brain:"LIVE"})===1&&B.liveCount({threshold:"LIVE",kill:true})===0);
ok("LEARN applies nothing",B.applyLearner({threshold:"LEARN"},"threshold",9,2)===2&&B.applyLearner({threshold:"LIVE",kill:true},"threshold",9,2)===2);
ok("brain proof",!B.brainProof({n:10}).ok);
ok("monitor no all halt",!B.monitor(Array.from({length:20},()=>({market:"ft",y:0}))).allMlbHalt);
const j=B.parlayJoint([{qLo:.6,price:2},{qLo:.6,price:2}]); ok("joint internal not shown",j.joint>0&&!j.showJoint&&!/%/.test(B.slipText([{pick:"OVER",marketKey:"ft",line:8.5}])));
ok("parlay copy no joint",!/All-leg win probability/.test(read("parts/14-auto-parlay/11-render-book.js")));
console.log(`batch5: ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
