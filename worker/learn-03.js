/* Split part 3 of 3 of worker/learn.js (maximum-split pilot; behaviour unchanged). */
import { configLab, ruleName } from "./config-lab.js";
import { evaluateLeagues, LEAGUE_TRUST_RULES } from "./league-trust.js";
import { getJson, putJson, update, list, del } from "./store.js";
import { DAY, dayOf, key } from "./learn-01.js";
import { oneEach, playingVersion } from "./learn-02.js";

/* the settled picks of all versions, each with the settings it was made under, for the Config lab */
export const LAB_NAME = { ft: "Total Runs", h1: "First 5 Innings", tth: "Home Team Runs", tta: "Away Team Runs", hcp: "Run Line" };
export function labRows(all) { return all.filter((r) => LAB_NAME[r.mk] && r.shut !== true && r.use !== false && (r.status === "win" || r.status === "loss") && (r.fin ? r.fin.pick === true : r.play === true)).map((r) => ({ win: r.status === "win", set: { "Rule of the engine": ruleName(r.mode), "Formula": r.mv, ["Minimum edge, " + r.lg + ", " + LAB_NAME[r.mk]]: r.thr } })); }
export async function leagueTrustPass(env, now) {
  now = now || Date.now();
  const rows = [], all = [];
  for (let i = 0; i <= LEAGUE_TRUST_RULES.WINDOW_DAYS; i++) { const doc = (await getJson(env, key(dayOf(now - i * DAY)), null)).value; Object.values(doc && doc.rows || {}).forEach((r) => all.push(r)); }
  oneEach(all);
  /* Design: only the formula that plays now is judged, and only its markets that may play. A new version starts with a clean record; a pause belongs to the version that earned it. */
  const mv = playingVersion(all, now);
  all.forEach((r) => { if ((r.mv || "") !== mv || r.shut === true || r.use === false || (r.status !== "win" && r.status !== "loss")) return;
    rows.push({ lg: r.lg, t: r.t, win: r.status === "win", q: r.q, play: Math.abs(Number(r.edge)) >= Number(r.need) - 1e-9 }); });
  const kept = await getJson(env, "learn/league-trust.json", null); if (kept.unreadable) throw new Error("store_corrupt:learn/league-trust.json"); /* a pause is not forgotten because its file can not be read */
  let prev = kept.value;
  if (prev && mv && prev.mv !== mv) prev = { leagues: {}, log: Object.keys(prev.leagues || {}).filter((lg) => ["paused", "probation"].includes(prev.leagues[lg].state)).map((lg) => ({ at: now, lg, from: prev.leagues[lg].state, to: "new", why: "new formula: the record starts again" })).concat(prev.log || []) };
  const next = Object.assign(evaluateLeagues(rows, prev, now), { mv: mv || prev && prev.mv || "", config: configLab(labRows(all)) });
  await putJson(env, "learn/league-trust.json", next);
  const changes = next.log.filter((x) => x.at === now).map((x) => ({ lg: x.lg, from: x.from, to: x.to, why: x.why, at: x.at }));
  return { rows: rows.length, counts: next.counts, changes: changes.length, changed: changes, leagues: next.leagues };
}
export async function leagueTrustGet(env) {
  const got = await getJson(env, "learn/league-trust.json", null), d = got.value; if (got.unreadable) return { ok: false, error: "store_corrupt" };
  return d ? Object.assign({ ok: true }, d) : { ok: true, at: 0, leagues: {}, log: [], counts: {}, rules: LEAGUE_TRUST_RULES, note: "first check runs within the hour" };
}
