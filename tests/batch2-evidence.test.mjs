/* LOCKED #54 */
import fs from "node:fs"; let pass=0,fail=0; const ok=(n,c)=>c?pass++:(fail++,console.log("FAIL "+n));
const src=fs.readFileSync(new URL("../parts/08-engine/06-bz-batch2.js",import.meta.url),"utf8");
const B=new Function("window",src+";return BZBatch2;")({});
const e=B.evidenceRow({marketKey:"ft",line:8.5,pick:"OVER",priceReceipt:{x:1},starterHome:"A"},1000);
ok("immutable id no price",Object.isFrozen(e)&&e.id&&!("price" in e)&&e.receiptHash);
ok("receipt validate",B.validateReceipt({market:"ft",side:"OVER",quoteAt:1,book:"sportybet"})&&!B.validateReceipt({}));
const c=B.closingSlots(3600000,3600001,[]); ok("closing missed never backfilled",c.every(s=>s.status==="missed_never_backfilled"&&!s.exactT2Claimed));
ok("coverage MLB denom",B.coverage(10,5).rate===0.5&&/MLB/.test(B.coverage(1,1).denominator));
ok("retention",B.RETENTION.predictions===730);
ok("listed pitcher void",B.settle({starterHome:"A",line:8.5},{actualStarterHome:"B",status:"final"}).outcome==="void");
ok("void != push",B.settle({line:8.5},{status:"postponed"}).outcome==="void"&&B.settle({line:8},{total:8,status:"final"}).outcome==="push");
ok("drift thin",!B.drift([{p:.5,y:1}]).alarm);
console.log(`batch2: ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
