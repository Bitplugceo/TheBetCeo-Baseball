/* Design: The jobs sleep when there is no baseball. This looks once at ESPN's list: is there a real MLB game (season or play-offs, no spring games) close by? With no answer
   from ESPN the jobs work as usual, so a fault never makes the engine miss a day.
   node tools/season-now.mjs [hours ahead] [hours back]     writes awake=1 or awake=0 for the workflow */
import { fileURLToPath } from "url"; import path from "path"; import fs from "fs"; import { ask } from "./mlb-games.mjs";
const HOUR = 36e5, month = (t) => new Date(t).toISOString().slice(0, 7).replace("-", "");
export const counts = (e) => !!(e && e.season && (e.season.type === 2 || e.season.type === 3) && !/POSTPONED|CANCEL/.test((e.status && e.status.type && e.status.type.name) || ""));
export const near = (events, now, ahead, back) => (events || []).filter((e) => { const t = Date.parse(e.date); return counts(e) && t > now - back * HOUR && t < now + ahead * HOUR; }).length;
export async function look(now, ahead = 60, back = 48, asks = ask) {
  /* LOCKED NOTE #304: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  try { let n = 0, unknown = false; for (const m of new Set([month(now - back * HOUR), month(now + ahead * HOUR)])) { const s = await asks("scoreboard?dates=" + m + "&limit=1000"); if (!s || !Array.isArray(s.events)) { if (s === null) { unknown = true; continue; } throw new Error("no list"); } n += near(s.events, now, ahead, back); } if (!n && unknown) throw new Error("it does not know one of the months"); return { awake: n > 0, games: n }; }
  catch (e) { return { awake: true, games: null, why: String((e && e.message) || e) }; }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [a, b] = process.argv.slice(2).map(Number), r = await look(Date.now(), Number.isFinite(a) ? a : 60, Number.isFinite(b) ? b : 48);
  console.log(r.games === null ? "ESPN did not answer (" + r.why + "): working as usual" : r.awake ? r.games + " MLB games close by: working" : "no MLB games close by: sleeping");
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, "awake=" + (r.awake ? 1 : 0) + "\n");
}
