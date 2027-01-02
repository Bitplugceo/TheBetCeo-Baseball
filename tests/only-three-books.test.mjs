/* LOCKED #58 (owner, 2 Jan 2027, baseball only): lines from the SportyBet catalogue alone;
   Superbet/Cloudbet deleted entirely. Bangbet stands only as the double-tap booking code
   (shared/slip-bangbet.js joined, bangCode in the Auto Parlay booking part, its tap wiring
   and hint) — nowhere else, and never as a lines source or automatic backup. */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8"), files = [];
(function walk(d) { for (const x of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const f = d ? d + "/" + x.name : x.name; if (/^(\.git|\.github|node_modules|tests)$/.test(x.name)) continue; /* workflow files: the push tool cannot change them */ if (x.isDirectory()) walk(f); else if (/\.(m?js|cjs|html|css|ya?ml|toml|py|sh|json)$/.test(f) && !/^tools\/locked-(notes|inputs)\.json$/.test(f)) files.push(f); } })("");
/* what may stay: the number of a game in saved picks, the cleaning up of old copies, the taking away of the key */
const PAST = /cloudbetEventId|cloudbetId|cloudbet\/v\d|cloudbet-v\d|secret delete CLOUDBET_API_KEY/g, bad = [];
const BANG_OK = new Set(["shared/slip-bangbet.js", "parts/14-auto-parlay/12-book-slip-now.js", "parts/14-auto-parlay/11-render-book.js", "parts/14-auto-parlay/01-page-ap-modal.html", "parts/ORDER-index.html", "tools/build.mjs", "index.html", "MAP.md", "README.md", "LOCKED-NOTES.md"]);
for (const f of files) read(f).split("\n").forEach((l, i) => { const s = l.replace(PAST, ""); if (/cloudbet|superbet/i.test(s) && !/Retired \(owner, 2 Jan 2027\)|Superbet deleted|Bangbet\/Superbet deleted/.test(l)) bad.push(f + ":" + (i + 1) + " " + l.trim().slice(0, 120)); else if (/bangbet/i.test(s) && !BANG_OK.has(f) && !/Retired \(owner, 2 Jan 2027\)|Bangbet is deleted|Bangbet\/Superbet deleted|no Bangbet|Bangbet deleted|slip-bangbet/.test(l)) bad.push(f + ":" + (i + 1) + " " + l.trim().slice(0, 120)); });
bad.slice(0, 20).forEach((b) => console.log("  FAIL still names the bookmaker that was taken out: " + b));
if (!/Retired \(owner, 2 Jan 2027\)/.test(read("worker/books.js"))) bad.push("worker/books.js not retired");
console.log((bad.length ? "FAIL" : "PASS") + " SportyBet catalogue lines, Bangbet double-tap only: " + files.length + " files looked through, " + bad.length + " faults"); process.exit(bad.length ? 1 : 0);
