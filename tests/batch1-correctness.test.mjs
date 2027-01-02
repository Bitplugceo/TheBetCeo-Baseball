/* LOCKED #50 */
/* LOCKED #49 */
import fs from "node:fs"; let pass=0,fail=0; const ok=(n,c)=>c?pass++:(fail++,console.log("FAIL "+n));
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url),"utf8");
const src=read("parts/08-engine/04-sportybet-first.js")+read("parts/08-engine/05-bz-batch1.js");
const M=new Function("BZ_MARKET_OF_ID","bzSpecLine","window",src+";return {S:BZ_SPORTY_FIRST,B:BZBatch1};")({258:"ft",275:"h1hcp",251:"ml"},(mk,s)=>{const m=String(s).match(/total=([\d.]+)|hcp=([+-]?[\d.]+)/);return m?Number(m[1]||-m[2]):0.5},{});
ok("MLB only",M.B.scope({key:"mlb"}).ok&&!M.B.scope({key:"npb"}).ok);
ok("ratings exempt label",/history prior/.test(M.B.ratingsLabel));
const cf=M.B.catalogueFirst([{id:258,specifier:"total=8.5",sporty:true},{id:275,specifier:"hcp=0.5",sporty:true}],1000);
ok("catalogue first universe+F5 275",cf.universe.length===2&&cf.f5RunLineListed);
ok("fill only SportyBet catalogue inside listed market",cf.fillAllowed("ft",8.5,"sportybet")&&!cf.fillAllowed("ft",9.5,"bangbet")&&!cf.fillAllowed("ml",0.5,"sportybet"));
const rows=[{marketKey:"ft",line:8.5,pick:"OVER",grade:"A"}]; M.S.filterRows(rows,M.S.catalogue(null,null),{now:1000});
ok("unknown NO PLAY manual incl",rows[0].pick==="NO PLAY");
const rows2=[{marketKey:"ft",line:8.5,pick:"OVER"}]; M.S.filterRows(rows2,M.S.catalogueFromOwnIds(["258"],1000),{now:1000});
ok("market-level: listed market plays at SportyBet line",rows2[0].pick==="OVER");
ok("freshness >90 no, 60 ok no price edge",!M.B.freshness(0,91*60000).ok&&M.B.freshness(0,60*60000).ok);
ok("verified reversed rejected",!M.B.verified({homeId:1,awayId:2,start:0},{homeId:2,awayId:1,start:0}).ok);
ok("verified DH tolerance",!M.B.verified({homeId:1,awayId:2,start:0},{homeId:1,awayId:2,start:2*3600000}).ok);
ok("no fair-chance/EV helpers",!("fairChance" in M.B)&&!("pushEv" in M.B));
ok("quarter line",M.B.isQuarter(8.25)&&!M.B.isQuarter(8.5));
ok("alternate-line chooser deleted (main line only)",M.B.alternateBest===undefined);
ok("fix-for-all deleted",!/fix for one is a fix for all/i.test(read("AGENTS.md"))&&/this engine only/.test(read("AGENTS.md")));
ok("manual catalogue wired",/odds\.manual \? BZ_SPORTY_FIRST\.catalogue\(null/.test(read("parts/09-predict/04-run-engine.js")));
console.log(`batch1: ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
