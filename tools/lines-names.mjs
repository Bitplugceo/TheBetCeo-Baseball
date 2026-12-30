/* Design: For the log of the line history: how SportyBet's list of games is doing. */
import { PREFIX } from "../worker/store.js";
/* when SportyBet last answered the Worker: times and counts only */
export async function sportyHealth(store, now) {
  const s = (await store.json(PREFIX + "sb/state.json")) || {}, p = (await store.json(PREFIX + "sb/snapshot.json")) || {}, jobs = s.jobs || [], ok = jobs.filter((x) => x.res && x.res.ok), ago = (t) => (Number(t) > 0 ? Math.round((now - t) / 60e3) + " min ago" : "never");
  return "SportyBet list: asked " + ago(jobs[0] && jobs[0].at) + ", last answer " + ago(ok[0] && ok[0].at) + ", " + Object.values(p.pages || {}).reduce((n, x) => n + (x.events || []).length, 0) + " games on " + (p.nPages || 0) + " pages; last error " + ((jobs.find((x) => !(x.res && x.res.ok)) || { res: {} }).res.error || "none") + "; answered " + ok.length + " of its last " + jobs.length + " reads.";
}
