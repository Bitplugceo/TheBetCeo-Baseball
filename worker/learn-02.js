/* Split part 2 of 3 of worker/learn.js (maximum-split pilot; behaviour unchanged). */
import { getJson, putJson, update, list, del } from "./store.js";
import { verdict, finalsLookup, BZ_MARKETS, MARKET_IDS } from "./settle.js";
import { DAY, LEARN_RULES, dayOf, key, qualifies } from "./learn-01.js";
/* q: the fair chance of the side that was picked */
export function winScore(q, m = LEARN_RULES.minWinRate) { const x = Math.min(0.95, (q > 0 && q < 1 ? q : 0.5) * m / 0.5); return (1 - x) / x; }
export function scoreAt(rows, c) {
  let k = 0, w = 0, u = 0;
  rows.forEach((r) => { if (!qualifies(r, c)) return; k++; if (r.status === "win") { w++; u += winScore(r.q); } else u -= 1; });
  return { k, w, u: Math.round(u * 100) / 100 };
}
export const rowRet = (r, c) => (!qualifies(r, c) ? 0 : r.status === "win" ? winScore(r.q) : -1);
export function pairedGain(rows, b, a) {
  const d = rows.map((r) => rowRet(r, b) - rowRet(r, a)), n = d.length;
  if (!n) return { n: 0, mean: 0, p: 1 };
  const m = d.reduce((x, y) => x + y, 0) / n, v = n > 1 ? d.reduce((x, y) => x + (y - m) * (y - m), 0) / (n - 1) : 0, se = Math.sqrt(v / n);
  const z = se > 0 ? m / se : m > 0 ? Infinity : m < 0 ? -Infinity : 0, p = 0.5 * erfc(z / Math.SQRT2);
  return { n, mean: Math.round(m * 10000) / 10000, p: Math.round(p * 10000) / 10000 };
}
export function erfc(x) { const t = 1 / (1 + 0.5 * Math.abs(x)), y = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? y : 2 - y; }
export const median = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
/* the value that was taken back: it is not tried again on the same games, only after as many new plays as it took to take it back */
export const backed = (set, prev, R) => (prev && prev.rolledBack === true && Number.isFinite(prev.prev) && scoreAt(set.filter((r) => r.t > Number(prev.changedAt)), prev.prev).k < R.rollbackAfter ? prev.prev : null);
export function tuneOne(rows, prev, now, R) {
  R = R || LEARN_RULES;
  const set = rows.filter((r) => r.use !== false && (r.status === "win" || r.status === "loss")).sort((a, b) => a.t - b.t);
  const n = set.length, plays = set.filter((r) => r.play).length;
  const base = median(set.slice(-20).map((r) => r.base)), lo = Math.max(0.5, 0.5 * base) + 1e-6, hi = 3 * base - 1e-6;
  const clamp = (v) => Math.round(Math.min(hi, Math.max(lo, v)) * 100) / 100;
  const cur = prev && Number.isFinite(prev.v) ? prev.v : clamp(median(set.slice(-20).map((r) => r.thr)));
  const state = Object.assign({}, prev || {}, { v: cur, n, plays, noPlays: n - plays, checkedAt: now });
  if (prev && Number.isFinite(prev.prev) && Number.isFinite(prev.changedAt) && prev.changedAt > 0 && !prev.rolledBack) {
    const after = set.filter((r) => r.t > prev.changedAt), nw = scoreAt(after, cur), old = scoreAt(after, prev.prev);
    if (nw.k >= R.rollbackAfter) {
      if (nw.u < 0 && nw.u < old.u) {
        return { state: Object.assign(state, { v: prev.prev, prev: cur, changedAt: now, rolledBack: true, status: "rolled back" }), n,
          log: { action: "rollback", n: nw.k, from: cur, to: prev.prev, reason: `next ${nw.k} plays at ${cur}: ${nw.w}W ${nw.k - nw.w}L (${nw.u} points); ${prev.prev} would have made ${old.u} points on the same games` } };
      }
      state.prev = undefined; state.changedAt = undefined;
    } else if (!(prev.changedAt <= now && now - prev.changedAt <= R.windowDays * DAY)) { state.prev = undefined; state.changedAt = undefined; /* hardly a game passes it: the waiting ends with the window, and it is learnt again */
    } else return { state: Object.assign(state, { status: "checking the last change (" + nw.k + "/" + R.rollbackAfter + " plays)" }), log: null, n };
  }
  /* the last change was looked at first: a bad one is taken back also when there are too few games to learn anew */
  if (n < R.minRows) return { state: Object.assign(state, { status: "waiting " + n + "/" + R.minRows }), log: null, n };
  const cut = Math.floor(n * R.trainShare), train = set.slice(0, cut), test = set.slice(cut);
  const cands = [];
  const bad = backed(set, prev, R);
  for (let c = Math.ceil(lo / R.grid) * R.grid; c <= hi + 1e-9; c += R.grid) { const v = Math.round(c * 100) / 100; if (bad === null || Math.abs(v - bad) > 1e-9) cands.push(v); }
  let best = cur, bestU = scoreAt(train, cur);
  cands.forEach((c) => { if (Math.abs(c - cur) < 1e-9) return; const u = scoreAt(train, c); if (u.k < R.minTrainPlays) return;
    if (u.u > bestU.u + 1e-9 || (best !== cur && Math.abs(u.u - bestU.u) <= 1e-9 && Math.abs(c - cur) < Math.abs(best - cur))) { best = c; bestU = u; } });
  state.searched = cands.length;
  if (best === cur) return { state: Object.assign(state, { status: "kept (none of " + cands.length + " values beat " + cur + " on the older 70%)" }), log: null, n };
  const tb = scoreAt(test, best), tc = scoreAt(test, cur), g = pairedGain(test, best, cur);
  if (tb.k < R.minTestPlays || !(tb.u > tc.u)) return { state: Object.assign(state, { status: "kept (" + best + " did not beat " + cur + " on the newest 30%)" }), log: null, n };
  if (!(g.mean >= R.minGain) || !(g.p <= R.alpha)) return { state: Object.assign(state, { status: "kept (" + best + " beat " + cur + " on the newest 30% by " + g.mean + " points a row, p=" + g.p + ": not proven; needs >= " + R.minGain + " and p <= " + R.alpha + ")" }), log: null, n };
  return { state: Object.assign(state, { v: best, prev: cur, changedAt: now, rolledBack: false, status: best > cur ? "raised" : "lowered" }), n,
    log: { action: best > cur ? "raised" : "lowered", n, from: cur, to: best, reason: `${n} settled rows (${n - plays} NO PLAY), ${cands.length} values tried. Older 70%: ${bestU.u} points at ${best} vs ${scoreAt(train, cur).u} at ${cur}. Newest 30%: ${tb.u} vs ${tc.u} (gain ${g.mean} a row, p=${g.p})` } };
}
/* a game moved to another day stands in two files: the row made last counts, once */
export function oneEach(all) {
  const by = new Map(); all.forEach((r) => { const k = r.id + "|" + r.mk, ex = by.get(k); if (!ex || Number(r.at) >= Number(ex.at)) by.set(k, r); });
  all.length = 0; by.forEach((r) => all.push(r));
}
/* the formula that plays now: the background run always opens the newest page, a phone may still hold an older one */
export function playingVersion(rows, now = Date.now()) {
  const newest = (list) => list.reduce((a, r) => (r.mv && !(Number(r.at) > now + 36e5) /* a clock that is ahead */ && (!a || Number(r.at) > Number(a.at)) ? r : a), null);
  return (newest(rows.filter((r) => r.src === "shadow")) || newest(rows) || { mv: "" }).mv;
}
export async function tuneThresholds(env, now) {
  now = now || Date.now(); const R = LEARN_RULES;
  const all = [];
  for (let i = 0; i <= R.windowDays; i++) { const doc = (await getJson(env, key(dayOf(now - i * DAY)), null)).value; Object.values(doc && doc.rows || {}).forEach((r) => all.push(r)); }
  oneEach(all);
  const kept = await getJson(env, "learn/thresholds.json", null); if (kept.unreadable) throw new Error("store_corrupt:learn/thresholds.json"); /* what was learnt is not forgotten because its file can not be read */
  const old = kept.value || {}, mv = playingVersion(all, now) || old.modelVersion || "";
  const groups = new Map();
  all.filter((r) => r.mv === mv && r.lg && MARKET_IDS[r.mk]).forEach((r) => { const g = r.lg + "|" + MARKET_IDS[r.mk]; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(r); });
  const keep = old.modelVersion === mv ? old : { leagues: {}, changelog: (mv && old.modelVersion ? [{ at: now, league: "all", market: "", from: old.modelVersion, to: mv, action: "reset", reason: "new model version: thresholds start again from the page's own values" }] : []).concat(old.changelog || []) };
  const leagues = Object.create(null), counts = Object.create(null), log = (keep.changelog || []).slice();
  for (const [g, rows] of groups) {
    const [lk, mk] = g.split("|"), prev = keep.leagues && keep.leagues[lk] && keep.leagues[lk][mk];
    const res = tuneOne(rows, prev, now, R);
    (counts[lk] = counts[lk] || {})[mk] = { n: res.n, plays: res.state.plays, noPlays: res.state.noPlays, status: res.state.status };
    if (res.n >= R.minRows || prev) (leagues[lk] = leagues[lk] || {})[mk] = res.state;
    if (res.log) log.unshift(Object.assign({ at: now, league: lk }, { market: mk }, res.log));
  }
  /* a league without a game in the window keeps what it has learned until its games come back */
  for (const [lk, ms] of Object.entries(keep.leagues || {})) for (const [mk, s] of Object.entries(ms)) if (!(now - Number(s && s.checkedAt) > R.windowDays * DAY) /* later it is forgotten */ && !(leagues[lk] && leagues[lk][mk])) (leagues[lk] = leagues[lk] || {})[mk] = Object.assign({}, s, { n: 0, plays: 0, noPlays: 0, status: "waiting 0/" + R.minRows });
  /* Design: Rows are deleted after 120 days. */
  let deleted = 0;
  try { const ks = await list(env, "learn/"); for (const k of ks) { const m = /^learn\/(\d{4}-\d{2}-\d{2})\.json$/.exec(k); if (m && Date.parse(m[1] + "T00:00:00Z") < now - R.keepDays * DAY) { await del(env, k); deleted++; } } } catch (_e) {}
  const doc = { ok: true, modelVersion: mv, at: now, leagues, counts, changelog: log.slice(0, 100), rows: all.length, deleted };
  await putJson(env, "learn/thresholds.json", doc);
  return { groups: groups.size, changes: log.filter((x) => x.at === now).length, rows: all.length, deleted };
}
export async function thresholdsGet(env) {
  const d = (await getJson(env, "learn/thresholds.json", null)).value;
  if (!d || !d.modelVersion) return { ok: false, error: "not_ready", message: "The learner has not run yet: rows are still being collected (120+ settled rows per league and market are needed).", rules: LEARN_RULES };
  const th = Object.create(null); Object.entries(d.leagues || {}).forEach(([lk, ms]) => { Object.entries(ms).forEach(([mk, s]) => { if (Number.isFinite(s.v) && s.n >= LEARN_RULES.minRows) (th[lk] = th[lk] || {})[mk] = { v: s.v, n: s.n, status: s.status }; }); });
  return { ok: true, modelVersion: d.modelVersion, dataVersion: "any", at: d.at, thresholds: { leagues: th }, changelog: d.changelog || [], counts: d.counts || {}, rules: LEARN_RULES };
}
