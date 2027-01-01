/* Owner, 1 Jan 2027 (baseball only): Bangbet lines alone; Superbet deleted entirely; SportyBet is a
   cached market catalogue only. No code names Superbet or the older removed bookmaker. */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8"), files = [];
(function walk(d) { for (const x of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const f = d ? d + "/" + x.name : x.name; if (/^(\.git|node_modules|tests)$/.test(x.name)) continue; if (x.isDirectory()) walk(f); else if (/\.(m?js|cjs|html|css|ya?ml|toml|py|sh|json)$/.test(f) && !/^tools\/locked-(notes|inputs)\.json$/.test(f)) files.push(f); } })("");
/* what may stay: the number of a game in saved picks, the cleaning up of old copies, the taking away of the key */
const PAST = /cloudbetEventId|cloudbetId|cloudbet\/v\d|cloudbet-v\d|secret delete CLOUDBET_API_KEY/g, bad = [];
for (const f of files) read(f).split("\n").forEach((l, i) => { if (/cloudbet|superbet/i.test(l.replace(PAST, ""))) bad.push(f + ":" + (i + 1) + " " + l.trim().slice(0, 120)); });
bad.slice(0, 20).forEach((b) => console.log("  FAIL still names the bookmaker that was taken out: " + b));
const books = files.filter((f) => f === "worker/books.js"); if (books.length) { const { BOOKS } = await import("../worker/books.js"), l = Object.keys(BOOKS).join(); if (l !== "bangbet") { bad.push(l); console.log("  FAIL the reader asks " + l); } } else { bad.push("worker/books.js"); console.log("  FAIL there is no reader of the bookmakers"); }
console.log((bad.length ? "FAIL" : "PASS") + " Bangbet lines only: " + files.length + " files looked through, " + bad.length + " faults"); process.exit(bad.length ? 1 : 0);
