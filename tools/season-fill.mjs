/* Design: Reads the past seasons into the storage (tools/season-store.mjs).   CF_TOKEN=... R2_BUCKET=... node tools/season-fill.mjs [--write] */
import { openStore } from "./r2-store.mjs"; import { fillYear, yearsOf } from "./season-store.mjs"; import { fileURLToPath } from "url";
export async function runFill(store, now, write, fill = fillYear) {
  let bad = 0;
  for (const y of yearsOf(now)) { try { const r = await fill(store, y, now, { write }); console.log(y + ": " + r.games + " games" + (r.added ? ", " + r.added + " new" : "") + (r.left ? ", " + r.left + " could not be read" : "") + (r.over ? ", season complete" : "")); } catch (e) { bad++; console.log("::warning::" + y + ": " + String((e && e.message) || e)); } }
  console.log(write ? "Stored." : "Nothing was stored.");
  /* LOCKED NOTE #132: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (bad) throw new Error(bad + " seasons could not be read whole");
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await runFill(openStore(), Date.now(), process.argv.includes("--write"));
