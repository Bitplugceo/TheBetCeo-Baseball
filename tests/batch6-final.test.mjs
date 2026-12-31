import fs from "node:fs"; let pass=0,fail=0; const ok=(n,c)=>c?pass++:(fail++,console.log("FAIL "+n));
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url),"utf8");
const B=new Function("window","BZBatch3",read("parts/08-engine/10-bz-batch6.js")+";return BZBatch6;")({},{fitCalibration:r=>({n:r.length})});
ok("CLV hcp sign",B.clv("hcp","OVER",1.5,2.5).lineClv===-1&&B.clv("ft","OVER",8.5,9.5).lineClv===1);
ok("producer settled only",B.calibrationProducer([{outcome:"win",q:.6,price:2},{outcome:"push"}]).rows.length===1);
ok("honesty",!B.honesty().priceShown&&B.honesty().amounts==="deleted");
ok("ORDER batches",[5,6,7,8,9,10].every(n=>read("parts/ORDER-index.html").includes("0"+n+"-bz-batch")||read("parts/ORDER-index.html").includes(n+"-bz-batch")));
console.log(`batch6: ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
