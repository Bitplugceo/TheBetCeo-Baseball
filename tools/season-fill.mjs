/* Design: Reads the past seasons into the storage (tools/season-store.mjs).   CF_TOKEN=... R2_BUCKET=... node tools/season-fill.mjs [--write] */
import { openStore } from "./r2-store.mjs"; import { fillYear, yearsOf } from "./season-store.mjs";
const now = Date.now(), store = openStore(), write = process.argv.includes("--write"); let bad = 0;
for (const y of yearsOf(now)) { try { const r = await fillYear(store, y, now, { write }); console.log(y + ": " + r.games + " games" + (r.added ? ", " + r.added + " new" : "") + (r.left ? ", " + r.left + " could not be read" : "") + (r.over ? ", season complete" : "")); } catch (e) { bad++; console.log("::warning::" + y + ": " + String((e && e.message) || e)); } }
console.log(write ? "Stored." : "Nothing was stored."); if (bad > 2) process.exit(1);
