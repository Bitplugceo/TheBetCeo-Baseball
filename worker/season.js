/* Design: The server sleeps when there is no baseball. One look at ESPN's list of the day in three days' time: every hour while games are on, every six hours while there are
   none. A real MLB game there (season or play-offs, no spring games) wakes everything, and two days after the last one everything sleeps again: no SportyBet, no Cloudbet, no
   line recorder, no learner. Asleep, a timer run is one small read of the storage. */
import { getJson, putJson } from "./store.js"; import { BZ_LEAGUES, fetchDay, usDay, DAY } from "./espn.js";
const KEY = "season.json", HOUR = 36e5;
export const LOOK_AWAKE = HOUR, LOOK_ASLEEP = 6 * HOUR, AFTER = 2 * DAY, realGame = (g) => !!g && !g.void && (g.ty === 2 || g.ty === 3);
export async function seasonStep(env, now, fetchImpl) {
  const s = (await getJson(env, KEY, null)).value || { last: 0, checkedAt: 0 }, on = () => now < s.last + AFTER; let looked = false;
  if (now - s.checkedAt >= (on() ? LOOK_AWAKE : LOOK_ASLEEP)) {
    for (const L of BZ_LEAGUES) { const r = await fetchDay(L, usDay(now + 3 * DAY), fetchImpl); if (r.error) return { awake: on(), looked: false, last: s.last, error: r.error }; s.last = Math.max(s.last, ...r.rows.filter(realGame).map((g) => g.t)); }
    s.checkedAt = now; looked = true; await putJson(env, KEY, s);
  }
  return { awake: on(), looked, last: s.last };
}
