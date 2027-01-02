/* Owner, 2 Jan 2027 (baseball only): SportyBet catalogue only; Bangbet deleted. */
import fs from "node:fs";
const read = (f) => { try { return fs.readFileSync(new URL("../" + f, import.meta.url), "utf8"); } catch (_e) { return ""; } };
const retired = (f) => /Retired \(owner, 2 Jan 2027\)/.test(read(f));
let pass = 0, fail = 0; const ok = (n, c) => { if (c) pass++; else { fail++; console.log("  FAIL " + n); } };
ok("Bangbet reader retired", ["worker/books.js","worker/books-01.js","worker/books-02.js","worker/books-03.js","worker/book-lines.js","worker/book-list.js"].every(retired));
ok("timer reads no other bookmaker", !/booksLast|bangbet/i.test(read("worker/bz-worker-01.js")));
console.log("books retired: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
