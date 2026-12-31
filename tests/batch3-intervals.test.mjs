/* LOCKED #51 */
import fs from "node:fs"; let pass=0,fail=0; const ok=(n,c)=>c?pass++:(fail++,console.log("FAIL "+n));
const src=fs.readFileSync(new URL("../parts/08-engine/07-bz-batch3.js",import.meta.url),"utf8");
const B=new Function("window",src+";return BZBatch3;")({});
const iv=B.interval(.6,20,false); ok("interval",iv.qLo<.6&&iv.qHi>.6&&/\(/.test(iv.label));
ok("grade lower",B.grade(.66)==="A"&&B.grade(.6)==="B");
ok("devig sums 1",Math.abs(B.devig([1.9,1.9]).reduce((a,b)=>a+b,0)-1)<1e-6);
ok("calibration identity thin",B.fitCalibration([{p:.5,y:1}]).identity);
ok("calibrate bounded demoted identity",Math.abs(B.calibrate(.6,.5,{a:0,b:1,gamma:0,demoted:true})-.6)<1e-9);
ok("ev margin zero unproven",B.evMargin([]).delta===0);
const row={pSide:.7,pick:"OVER",nEff:50}; B.applyRow(row); ok("row qLo rank grade",row.qLo<row.q&&row.rankKey===row.qLo&&row.grade);
console.log(`batch3: ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
