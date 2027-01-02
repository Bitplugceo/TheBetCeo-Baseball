/* Split part 2 of 2 of worker/picks.js (maximum-split pilot; behaviour unchanged). */
import { getJson, update, list } from "./store.js";
import { verdict, finalsLookup, BZ_MARKETS, MARKET_IDS, SIDES } from "./settle.js";
import { pushItemOf } from "./push.js";
import { DAY, SETTLE_AFTER_MS, SETTLE_DAYS, SETTLE_EVERY_MIN, VOID_AFTER_MS, dayOf, goneKey, key, userOf } from "./picks-01.js";
/* Design: a game moved to another day leaves its pick in two files. A deletion counts first, unless the pick was brought back after it; then a result, then the newest move, then the time of storing */
export const goneNow = (x, y) => Number(x.del) > 0 && !(Number(y.del) >= Number(x.del)) && !(!y.del && Math.max(Number(y.back) || 0, Number(y.p && y.p.created) || 0) > Number(x.del));
export const newerPick = (a, b) => (goneNow(a, b) - goneNow(b, a) || (Number(b.del) > 0) - (Number(a.del) > 0) || (Number(a.settled) > 0) - (Number(b.settled) > 0) || (Number(a.p && a.p.moved) || 0) - (Number(b.p && b.p.moved) || 0) || (Number(a.at) || 0) - (Number(b.at) || 0)) >= 0;
export const newestOf = (docs) => { const out = new Map(); docs.forEach((doc) => Object.entries(doc && doc.rows || {}).forEach(([sig, r]) => { const ex = out.get(sig); if (!ex || newerPick(r, ex)) out.set(sig, r); })); return out; };
export async function picksGet(request, url, env) {
  const user = await userOf(request), now = Date.now();
  const since = Math.max(now - 35 * DAY, Number(url.searchParams.get("since")) || now - 30 * DAY);
  const rows = [], deleted = [];
  /* Design: a game is picked up to a week before the game, so the coming ten days are handed out too */
  const days = []; for (let t = since - DAY; t <= now + 10 * DAY; t += DAY) days.push(dayOf(t));
  const docs = []; for (let i = 0; i < days.length; i += 12) docs.push(...await Promise.all(days.slice(i, i + 12).map((d) => getJson(env, key(user, d), null).then((x) => x.value))));
  const newest = newestOf(docs);
  for (const doc of docs) {
    Object.entries(doc && doc.rows || {}).filter(([sig, r]) => newest.get(sig) === r).map((x) => x[1]).forEach((r) => { if (r.status === "deleted") { deleted.push({ sig: r.sig, at: r.del }); return; } if (Number(r.p && r.p.eventDate) >= since - DAY && !(r.p.off === true && Number(r.p.eventDate) <= now)) rows.push(Object.assign({ sig: r.sig, status: r.status, actual: r.actual, score: r.score, settled: r.settled || 0, mk: r.p.marketKey, mid: MARKET_IDS[r.p.marketKey] || "", lk: r.p.lk, espnId: r.p.espnId, hid: r.p.hid, id: r.p.eventId, t: r.p.eventDate, line: r.p.line, side: r.p.side,
      src: r.p.src || "", lg: r.p.league,  h: r.p.home, a: r.p.away, start: r.p.eventDate, created: r.p.created || r.at, pick: r.p.pick || "", grade: r.p.grade || "", proj: r.p.proj == null ? null : r.p.proj, edge: r.p.edge == null ? null : r.p.edge, mv: r.p.mv || "", prob: r.p.prob == null ? null : r.p.prob, midLine: r.p.mid == null ? null : r.p.mid, play: true }, r.p.dq ? { dq: r.p.dq } : {}, r.p.moved ? { moved: r.p.moved, open: r.p.open } : {}, r.p.off === true ? { off: true, offLine: r.p.offLine } : {})); });
  }
  Object.entries(((await getJson(env, goneKey(user), null)).value || {}).rows || {}).forEach(([sig, at]) => { if (!newest.has(sig)) deleted.push({ sig, at: Number(at) }); });
  return { status: 200, body: { ok: true, n: rows.length, rows, deleted } };
}

export async function settlePicks(env, now) {
  now = now || Date.now();
  /* thirty people a run, the next thirty at the next run, so nobody is left out */
  const all = Object.keys(((await getJson(env, "picks/users.json", { users: {} })).value || {}).users || {}).sort(), from = all.length > 30 ? Math.floor(now / (SETTLE_EVERY_MIN * 60e3)) * 30 % all.length : 0, users = all.slice(from).concat(all.slice(0, from)).slice(0, 30);
  const out = { users: users.length, checked: 0, settled: 0, void: 0, waiting: 0, notify: [] };
  const finalOf = finalsLookup(env);
  for (const user of users) {
    /* the coming days are read only when a day behind holds something open: a game moved forward has its newer copy there */
    const days = Array.from({ length: SETTLE_DAYS }, (_, i) => dayOf(now - i * DAY)), docs = []; for (const d of days) docs.push((await getJson(env, key(user, d), null)).value);
    const late = (r) => r.status === "pending" && r.p && r.p.off !== true && Number(r.p.eventDate) < now - SETTLE_AFTER_MS, some = docs.some((doc) => Object.values(doc && doc.rows || {}).some(late));
    const ahead = []; if (some) for (let i = 1; i <= 7; i++) ahead.push((await getJson(env, key(user, dayOf(now + i * DAY)), null)).value);
    const newest = newestOf(docs.concat(ahead));
    for (let i = 0; i < SETTLE_DAYS; i++) {
      const d = days[i], doc = docs[i];
      const pend = Object.entries(doc && doc.rows || {}).filter(([sig, r]) => newest.get(sig) === r).map((x) => x[1]).filter((r) => r.status === "pending" && r.p && r.p.off !== true && Number(r.p.eventDate) < now - SETTLE_AFTER_MS);
      if (!pend.length) continue;
      const got = new Map();
      for (const r of pend) {
        out.checked++;
        const v = verdict(r.p, await finalOf(r.p.lk, r.p.espnId));
        if (v) got.set(r.sig, Object.assign({ of: r.p }, v));
        else if (now - Number(r.p.eventDate) > VOID_AFTER_MS) got.set(r.sig, { status: "void", actual: null, why: "no ESPN final 7 days after the start" });
        else out.waiting++;
      }
      if (!got.size) continue;
      /* what is told and counted belongs to the write that got through: a write that met another one is made again from the start */
      let told = [], voids = 0;
      const kept = await update(env, key(user, d), { rows: {} }, (cur) => {
        let n = 0; told = []; voids = 0;
        got.forEach((v, sig) => { const r = cur.rows && cur.rows[sig]; if (r && r.p) { delete r.p.priceReceipt; delete r.p.receipt; delete r.p.receiptHash; } if (!r || r.status !== "pending" || r.p.off === true) return; if (v.of && !(v.of.marketKey === r.p.marketKey && v.of.side === r.p.side && Number(v.of.line) === Number(r.p.line))) return; /* the result of the old line never goes to a pick that was moved meanwhile */ r.status = v.status; r.actual = v.actual; if (v.score) r.score = v.score; else delete r.score; r.settled = now; if (v.why) r.why = v.why; n++; told.push(pushItemOf(r.p, v.status, v.actual, r.sig)); if (v.status === "void") voids++; });
        return n ? cur : false;
      });
      if (kept) { out.notify.push(...told); out.void += voids; out.settled += told.length - voids; }
    }
  }
  return out;
}
