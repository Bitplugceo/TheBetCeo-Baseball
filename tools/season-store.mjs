/* Design: The past MLB seasons in the storage, one file a year, each game one small row as tools/mlb-games.mjs makes it. A season that is over is read once; the running one gets
   its new games every day. Everything is asked from ESPN by the job and written straight to the storage, so none of the Worker's daily requests is used.
     bz/v1/seasons/mlb-<year>.json.gz    { v, year, at, over, games: [row] } */
import { ask, rowOf } from "./mlb-games.mjs";
export const SEASONS = "bz/v1/seasons/", FIRST = 2021, BZ_LEAGUES = [{ key: "mlb", name: "MLB" }], keyOf = (y) => SEASONS + "mlb-" + y + ".json.gz", DAY = 864e5;
export const yearsOf = (now) => { const y = new Date(now).getUTCFullYear(), out = []; for (let i = FIRST; i <= y; i++) out.push(i); return out; };
const month = (y, m) => ask(`scoreboard?dates=${y}${String(m).padStart(2, "0")}&limit=1000`);
/* finished games that count: regular season and play-offs */
export const wanted = (e) => !!(e && e.season && (e.season.type === 2 || e.season.type === 3) && e.status && e.status.type && e.status.type.completed && e.status.type.name === "STATUS_FINAL");
export async function fillYear(store, y, now, opt = {}) {
  const max = opt.max || 4000, wide = opt.wide || 8, had = await store.json(keyOf(y)), file = had && had.v === 1 ? had : { v: 1, year: y, games: [] }; if (file.over) return { year: y, games: file.games.length, added: 0, left: 0, over: true };
  const d = new Date(now), seasonOver = y < d.getUTCFullYear(), last = seasonOver ? 11 : Math.min(11, d.getUTCMonth() + 1), have = new Set(file.games.map((g) => g.id)), ids = new Set();
  /* the running season: this month and the one before; the older months were read when they were new, and are looked at again once a week */
  const from = !seasonOver && file.games.length && d.getUTCDay() !== 1 ? Math.max(3, last - 1) : 3;
  for (let m = from; m <= last; m++) { const s = await month(y, m); if (!s || !Array.isArray(s.events)) throw new Error("ESPN gave no games for " + y + "-" + m); for (const e of s.events) if (wanted(e) && !have.has(String(e.id))) ids.add(String(e.id)); }
  const todo = [...ids].slice(0, max); let at = 0, bad = 0;
  await Promise.all(Array.from({ length: wide }, async () => { while (at < todo.length) { const id = todo[at++]; try { const r = rowOf(id, await ask("summary?event=" + id)); if (r && r.done) file.games.push(r); else bad++; } catch (_e) { bad++; } } }));
  const added = todo.length - bad, left = ids.size - added; file.games.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1)); if (bad > 50 && bad > todo.length / 5) throw new Error("ESPN refused " + bad + " of " + todo.length + " games of " + y + ": nothing is stored");
  file.at = now; file.over = seasonOver && left <= 25; if (opt.write && (added || file.over)) await store.save(keyOf(y), file); return { year: y, games: file.games.length, added, left, over: !!file.over };
}
export async function allGames(store, now) { const out = [], miss = []; for (const y of yearsOf(now)) { const f = await store.json(keyOf(y)); if (f && f.games) for (const g of f.games) out.push(g); else miss.push(y); } return { games: out, miss }; }
