/* Owner, 2 Jan 2027 (baseball only): SportyBet catalogue only; Bangbet deleted. */
import fs from "node:fs";
const read = (f) => { try { return fs.readFileSync(new URL("../" + f, import.meta.url), "utf8"); } catch (_e) { return ""; } };
const retired = (f) => /Retired \(owner, 2 Jan 2027\)/.test(read(f));
let pass = 0, fail = 0; const ok = (n, c) => { if (c) pass++; else { fail++; console.log("  FAIL " + n); } };
ok("Bangbet slip retired and not joined", retired("shared/slip-bangbet.js") && !/slip-bangbet/.test(read("parts/ORDER-index.html")) && !/BangBook/.test(read("index.html")));
console.log("slip bangbet retired: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
