/* Split part 1 of 3 of worker/learn.js (maximum-split pilot; behaviour unchanged). */
import { verdict, finalsLookup, BZ_MARKETS, MARKET_IDS } from "./settle.js";
import { shadowPrices } from "./books.js";
import { getJson, putJson, update, list, del } from "./store.js";
/* Design: Settled NO PLAY games count, and the learner changes its settings by itself with a change log. */

export const DAY = 864e5, dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
/* Design: 120 settled games per league and market, never pooled across leagues; every setting is tried and the winner
   must also win on the newest games. */
export const LEARN_RULES = Object.freeze({ minRows: 120, grid: 0.25, trainShare: 0.7, minTrainPlays: 15, minTestPlays: 8, minGain: 0.02, alpha: 0.05, rollbackAfter: 20, windowDays: 60, keepDays: 120, minWinRate: 0.55 }); /* Design: no prices. A lost play costs 1 point, a won play earns by the bookmaker's fair chance q of its side: (1 - x) / x with x = q * minWinRate / 0.5. An even bet earns as in the other engines; a favourite earns less, an underdog more */
export const LEARN_SETTLE_AFTER_MS = 3 * 3600e3, LEARN_SETTLE_DAYS = 9, LEARN_VOID_AFTER_MS = 7 * DAY;
export const key = (d) => "learn/" + d + ".json";
export const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : NaN);

/* the amount of data behind a prediction: [tier, meetings] of shared/data-quality.js */
export function cleanDq(d) { return Array.isArray(d) && ["full", "thin", "insufficient"].includes(d[0]) ? [d[0], d[1] ? 1 : 0] : null; }
export function cleanFinal(f) {
  if (!f || typeof f !== "object" || !Number.isFinite(num(f.line))) return null; /* w: the bookmaker's chance on a home win that the formula read */
  const n3 = (v) => (Number.isFinite(num(v)) ? Math.round(num(v) * 1000) / 1000 : null), h = f.h2h && typeof f.h2h === "object" ? f.h2h : null;
  return { pick: f.pick === true, grade: ["A", "B", "C"].includes(f.grade) ? f.grade : "", side: f.side === "OVER" || f.side === "UNDER" ? f.side : "", line: num(f.line), edge: n3(f.edge), p: n3(f.p), push: n3(f.push), ...(Number(f.paid) > 1 && Number(f.paid) < 1000 ? { paid: n3(f.paid) } : {}), w: n3(f.w), reach: Array.isArray(f.reach) && f.reach.length === 2 && f.reach.every(Number.isFinite) ? f.reach : null, dq: cleanDq(f.dq),
    why: String(f.why || "").slice(0, 240), h2h: h ? { status: String(h.status || "").slice(0, 16), support: n3(h.support), against: n3(h.against), n: n3(h.n), required: n3(h.required) } : null, form: f.form && typeof f.form === "object" ? { status: String(f.form.status || "").slice(0, 16), text: String(f.form.text || "").slice(0, 120) } : null };
}
export function cleanLearnRow(x, now) {
  if (!x || typeof x !== "object") return null;
  const id = String(x.id || ""), mk = String(x.mk || ""), t = num(x.t), line = num(x.line), edge = num(x.edge), need = num(x.need), thr = num(x.thr), base = num(x.base), at = num(x.at) || now;
  const lk = String(x.lk || ""), espnId = String(x.espnId || ""), hid = String(x.hid || "");
  if (!/^sr:match:[\w|+=-]{1,80}$/.test(id) || !BZ_MARKETS.includes(mk) || !(t > 0) || !Number.isFinite(line) || !Number.isFinite(edge)) return null;
  if (!/^mlb$/.test(lk) || !/^\d{1,12}$/.test(espnId) || !/^\d{1,8}$/.test(hid)) return null;
  if (!(need > 0) || !(thr > 0) || !(base > 0)) return null;
  if (at > t) return null;
  if (t < now - 2 * DAY || t > now + 8 * DAY) return null;
  const proj = num(x.proj), q = num(x.q), qp = q > 0.02 && q < 0.98 ? Math.round(q * 1e4) / 1e4 : null;
  return { id, mk, t, line, edge: Math.round(edge * 100) / 100, need: Math.round(need * 1000) / 1000, thr: Math.round(thr * 1000) / 1000, base: Math.round(base * 1000) / 1000,
    proj: Number.isFinite(proj) ? Math.round(proj * 10) / 10 : null, side: edge > 0 ? "OVER" : "UNDER", play: x.play === true, use: x.use !== false, shut: x.shut === true,
    q: qp, lg: String(x.lg || "").slice(0, 80), lk, espnId, hid,
    mode: /^[a-z0-9-]{1,24}$/.test(String(x.mode || "")) ? String(x.mode) : "", mv: String(x.mv || "").slice(0, 80), src: x.src === "shadow" ? "shadow" : String(x.src || "").slice(0, 12), at, fin: cleanFinal(x.fin) };
}
/* our handicap line is the home lead that is needed, the bookmaker's is what home gets: the sign turns */
export const shadowAsk = (r) => ({ id: r.id, at: r.at, market: MARKET_IDS[r.mk], line: r.mk === "hcp" ? 0 - r.fin.line : r.fin.line, side: r.fin.side === "OVER" ? 0 : 1, put: (v) => { r.fin.shadowPrice = v; } });
export async function learnPost(request, env, now) {
  now = now || Date.now();
  let body = null; try { body = await request.json(); } catch (_e) {}
  const raw = Array.isArray(body && body.rows) ? body.rows.slice(0, 400) : null, dropped = Array.isArray(body && body.rows) ? Math.max(0, body.rows.length - 400) : 0;
  if (!raw) return { status: 400, body: { ok: false, error: "rows_array_required" } };
  const byDay = new Map(); let bad = dropped;
  raw.forEach((x) => { const r = cleanLearnRow(x, now); if (!r) { bad++; return; } const d = dayOf(r.t); if (!byDay.has(d)) byDay.set(d, []); byDay.get(d).push(r); });
  /* a good row of a game more than eight days away is not lost: the page keeps it and sends it again */
  const later = raw.filter((x) => x && Number(x.t) > now + 8 * DAY && cleanLearnRow(x, Number(x.t) - DAY)).map((x) => x.id + "|" + x.mk);
  /* a prediction without a price of its own gets the price of another bookmaker at the same line, for the shadow measurement only (worker/books.js) */
  await shadowPrices(env.BZ_BUCKET, [...byDay.values()].flat().filter((r) => r.fin && r.fin.side && !(r.fin.paid > 1)).map((r) => shadowAsk(r)), now);
  let added = 0, updated = 0;
  for (const [d, rows] of byDay) {
    await update(env, key(d), { rows: {} }, (doc) => {
      doc.rows = doc.rows || {}; let n = 0;
      rows.forEach((r) => {
        const k = r.id + "|" + r.mk, ex = doc.rows[k];
        if (ex && ex.at === r.at && ex.fin && ex.fin.shadowPrice && r.fin) r.fin.shadowPrice = ex.fin.shadowPrice; /* the same prediction sent twice: its first look stays */
        if (!ex) { doc.rows[k] = Object.assign({ status: "pending", actual: null, settled: 0 }, r); added++; n++; }
        else if (ex.status === "pending" && r.at >= ex.at && r.at <= r.t) { doc.rows[k] = Object.assign({ status: "pending", actual: null, settled: 0 }, r); updated++; n++; }
      });
      return n ? doc : false;
    });
  }
  return { status: 200, body: { ok: true, added, updated, refused: bad, later } };
}

export async function savedPredictions(env, now) {
  now = now || Date.now();
  const docs = await Promise.all([0, 1, 2, 3].map((i) => getJson(env, key(dayOf(now + i * DAY)), null))), rows = [];
  docs.forEach((d) => Object.values(d.value && d.value.rows || {}).forEach((r) => { if (r.fin && Number(r.t) > now) rows.push({ id: r.id, mk: r.mk, t: r.t, line: r.line, q: r.q, edge: r.edge, need: r.need, thr: r.thr, proj: r.proj, mode: r.mode, mv: r.mv, lk: r.lk, src: r.src, at: r.at, fin: Object.assign({}, r.fin, { shadowPrice: undefined }) }); }));
  return { ok: true, at: now, n: rows.length, rows };
}

/* Design: a whole-number line is played with the half point in the pick's favour (OVER 44 as 43.5, UNDER 44 as 44.5), so it is graded there; else only wins would be left out as returned stakes */
export function playedLine(side, line) { const n = Number(line); return line !== null && line !== "" && typeof line !== "boolean" && Number.isInteger(n) ? n + (side === "OVER" ? -0.5 : 0.5) : line; }
export async function settleLearn(env, now) {
  now = now || Date.now();
  const out = { checked: 0, settled: 0, void: 0, waiting: 0 }, finalOf = finalsLookup(env);
  for (let i = 0; i < LEARN_SETTLE_DAYS; i++) {
    const d = dayOf(now - i * DAY), doc = (await getJson(env, key(d), null)).value;
    const pend = Object.entries(doc && doc.rows || {}).filter(([, r]) => r.status === "pending" && Number(r.t) < now - LEARN_SETTLE_AFTER_MS);
    if (!pend.length) continue;
    const got = new Map();
    for (const [k, r] of pend) {
      out.checked++;
      const v = verdict({ marketKey: r.mk, side: r.side, line: playedLine(r.side, r.line), hid: r.hid }, await finalOf(r.lk, r.espnId));
      if (v) got.set(k, v); else { out.waiting++; if (now - Number(r.t) > LEARN_VOID_AFTER_MS) got.set(k, { status: "void", actual: null, why: "no ESPN final within 7 days" }); }
    }
    if (!got.size) continue;
    await update(env, key(d), { rows: {} }, (cur) => {
      let n = 0;
      got.forEach((v, k) => { const r = cur.rows && cur.rows[k]; if (!r || r.status !== "pending") return; r.status = v.status; r.actual = v.actual; r.settled = now; if (v.why) r.why = v.why; n++; if (v.status === "void") out.void++; else out.settled++; });
      return n ? cur : false;
    });
  }
  return out;
}

export const qualifies = (r, c) => Math.abs(r.edge) >= c * (r.need / r.thr) - 1e-9;
