/* Owner, 2 Jan 2027 (baseball only): SportyBet catalogue alone; Bangbet and Superbet deleted
   entirely. No runtime code names a removed bookmaker (retired stubs and locked notes aside). */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8"), files = [];
(function walk(d) { for (const x of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const f = d ? d + "/" + x.name : x.name; if (/^(\.git|\.github|node_modules|tests)$/.test(x.name)) continue; /* workflow files: the push tool cannot change them */ if (x.isDirectory()) walk(f); else if (/\.(m?js|cjs|html|css|ya?ml|toml|py|sh|json)$/.test(f) && !/^tools\/locked-(notes|inputs)\.json$/.test(f)) files.push(f); } })("");
/* what may stay: the number of a game in saved picks, the cleaning up of old copies, the taking away of the key */
const PAST = /cloudbetEventId|cloudbetId|cloudbet\/v\d|cloudbet-v\d|secret delete CLOUDBET_API_KEY/g, bad = [];
for (const f of files) read(f).split("\n").forEach((l, i) => { if (/cloudbet|superbet|bangbet/i.test(l.replace(PAST, "")) && !/Retired \(owner, 2 Jan 2027\)|Bangbet is deleted|Bangbet\/Superbet deleted|no Bangbet|Bangbet deleted|slip-bangbet/.test(l)) bad.push(f + ":" + (i + 1) + " " + l.trim().slice(0, 120)); });
bad.slice(0, 20).forEach((b) => console.log("  FAIL still names the bookmaker that was taken out: " + b));
if (!/Retired \(owner, 2 Jan 2027\)/.test(read("worker/books.js"))) bad.push("worker/books.js not retired");
console.log((bad.length ? "FAIL" : "PASS") + " SportyBet catalogue only: " + files.length + " files looked through, " + bad.length + " faults"); process.exit(bad.length ? 1 : 0);
