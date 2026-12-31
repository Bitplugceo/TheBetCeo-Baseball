/* PART of index.html. */
function bzEdgeBase(L, market) {
  const b = BZ_BASE_EDGE[L && L.key] || BZ_BASE_EDGE[leagueKeyOf(L && L.league)] || BZ_BASE_EDGE.mlb;
  return Number(b[market]) || 2.5;
}
function bzLearnLoad() { try { const q = JSON.parse(localStorage.getItem(BZ_LEARN_Q) || "{}"); return q && typeof q === "object" && !Array.isArray(q) ? q : {}; } catch (_e) { return {}; } }
function bzLearnRecord(f, L, bo, mk, p, info) {
  try {
    if (!f || !f.eventId || !(Number(f.start) > Date.now()) || !p || !L || !BZ_MARKETS[mk]) return false;
    if (!/^\d+$/.test(String(f.espnId || "")) || !/^\d+$/.test(String(f.homeEspn || "")) || !/^mlb$/.test(String(f.lk || ""))) return false;
    if (!isFiniteVal(p.line) || !isFiniteVal(p.edge) || !isFiniteVal(p.proj)) return false;
    const thr = Number(effectiveEdge(L, mk)), base = Number(bzEdgeBase(L, mk)), need = Number(p.needEdge) > 0 ? Number(p.needEdge) : thr;
    if (!(thr > 0) || !(base > 0) || !(need > 0)) return false;
    const play = p.pick !== "NO PLAY" && info && info.play === true;
    const capped = p.far === true || p.broken === true;
    const sbId = [f.bookEventId, f.eventId, f.sourceEventId].map((x) => String(x || "")).find((x) => /^sr:match:/i.test(x)) || String(f.eventId);
    const row = { id: sbId.toLowerCase(), mk, t: Number(f.start), line: Number(p.line), edge: Number(p.edge), q: isFiniteVal(p.qSide) ? Math.round(p.qSide * 1e4) / 1e4 : null, need, thr, base, proj: Number(p.proj), play, shut: p.shut === true,
      use: !capped && !(info && info.blocked), lg: L.league, lk: String(f.lk), espnId: String(f.espnId), hid: String(f.homeEspn),
      mode: engineRule.tag(), mv: BZ_MODEL_VERSION, src: window.BZ_SHADOW || window.__bzShadowRun ? "shadow" : (info && info.src) || "app", at: Date.now(), fin: info && info.fin || null };
    bzSavedPut([row]);
    const q = bzLearnLoad(); q[row.id + "|" + mk] = row;
    const ks = Object.keys(q); if (ks.length > BZ_LEARN_MAX) ks.sort((a, b) => q[a].at - q[b].at).slice(0, ks.length - BZ_LEARN_MAX).forEach((k) => delete q[k]);
    localStorage.setItem(BZ_LEARN_Q, JSON.stringify(q)); return true;
  } catch (_e) { return false; }
}
/* Design: saved predictions. Every prediction, NO PLAY included, is kept on this device and (through the learner rows) on
   the worker, where the whole-slate run puts them too. A saved prediction is shown again without predicting while nothing
   it was made from has changed: same main line, same mode, model and minimum edge, same league-pause state, under
   BZ_SAVED_MAX_AGE_MS old, and the match has not started. */
const BZ_SAVED_KEY = "BZ_SAVED_PRED_V1", BZ_SAVED_MAX_AGE_MS = 6 * 3600000, BZ_SAVED_PULL_MS = 10 * 60000;
let g_bzSaved = null, g_bzSavedPullAt = 0;
function bzSavedMap() { if (!g_bzSaved) { try { const v = JSON.parse(localStorage.getItem(BZ_SAVED_KEY) || "{}"); g_bzSaved = v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch (_e) { g_bzSaved = {}; } } return g_bzSaved; }
/* a pick that was tracked before the DQ was saved shows that of its newest saved prediction */
/* a game can be saved under more than one form of its number: the newest prediction counts */
function bzNewestSaved(ids, mk) { const m = bzSavedMap(); return ids.map((id) => m[id + "|" + mk]).filter((y) => y && y.fin).sort((a, b) => Number(b.at) - Number(a.at))[0] || null; }
function bzDqOf(p) { const ids = []; if (p && !p.dq) [p.bookEventId, p.eventId, p.sourceEventId].forEach((v) => { const b = String(v || "").trim().replace(/^sr:match:/i, ""); if (b) ids.push("sr:match:" + b, b); }); const x = ids.length ? bzNewestSaved(ids, p.marketKey) : null; return p && p.dq || x && x.fin && x.fin.dq || null; }
function bzSavedPut(rows) {
  const m = bzSavedMap(), now = Date.now(); let n = 0;
  (rows || []).forEach((x) => { if (!x || !x.id || !x.mk || !x.fin || typeof x.fin !== "object" || !(Number(x.t) > now) || !(Number(x.at) > 0 && Number(x.at) <= now + 3600000)) return; const k = x.id + "|" + x.mk; if (!m[k] || Number(x.at) > Number(m[k].at)) { m[k] = x; n++; } });
  Object.keys(m).forEach((k) => { if (!(Number(m[k].t) > now) || !(now - Number(m[k].at) <= BZ_SAVED_MAX_AGE_MS) || Number(m[k].at) > now + 3600000) { delete m[k]; n++; } });
  if (n) { try { localStorage.setItem(BZ_SAVED_KEY, JSON.stringify(m)); } catch (_e) {} }
  return n;
}
async function pullSavedPredictions(force) {
  if (!force && Date.now() - g_bzSavedPullAt < BZ_SAVED_PULL_MS) return 0;
  g_bzSavedPullAt = Date.now();
  try { const j = await bzSoon(fetch(BZ_WORKER_URL + "/bz/predictions", { cache: "no-store" }).then((r) => r.json())); return j && j.ok ? bzSavedPut(j.rows) : 0; }
  catch (e) { reportSoftFailure("saved-predictions", e); return 0; }
}
/* Design: has one of the teams played since a prediction was saved? The file with the ratings names the last five games of both and is made anew every hour */
/* LOCKED NOTE #12: chosen by the owner, see LOCKED-NOTES.md. */
function bzPlayedSince(f, at) { const own = bzRatings.games(f); return !!own && [own.gH, own.gA].some((l) => l.some((g) => g.t + 3 * 3600000 > Number(at))); }
/* the games behind the numbers of the chosen match, in the small list under the boxes */
function bzShowGames(f, d, A, B) {
  try {
    if (!d) { GamesUsed.show(null); return; }
    const start = Number(f.start) || Date.now(), names = (bzRatings.state.file || {}).names || {}, marks = {}, side = (s, name, l) => {
      const rows = l.map((g) => ({ t: g.t, done: true, home: g.ns ? null : g.home, opp: g.oppName || names[g.opp] || "", my: g.pf, their: g.pa })); marks[s] = { all: GamesUsed.season(rows, start) };
      return { name, rest: GamesUsed.rest(rows, start), rows, notes: rows.length < BZ_CONFIG.lastN ? ["Only " + rows.length + " finished games are known."] : [] };
    }, sides = [side("a", A, d.gH), side("b", B, d.gA)];
    GamesUsed.show(document.getElementById("h2hSection"), { about: "The last five games of the regular season and the play-offs, also over the end of a season. Scores are final scores, extra innings included, as the bookmaker counts them.", marks, sides, h2h: { rows: d.h2h.map((m) => ({ t: m.t, home: null, opp: A + " v " + B, my: m.home, their: m.away })), notes: [d.h2h.failed ? "A season of meetings did not load." : d.h2h.length < 2 ? "Fewer than two meetings are known, so the last five games decide alone." : ""] } });
    if (window.bzUpdateSampleCountLabels) window.bzUpdateSampleCountLabels(); /* the boxes were counted before the seasons were known */
  } catch (e) { engineDebug("the list of used games failed", { message: String(e && e.message || e) }); }
}
function bzIdsOf(f) { const ids = []; [f.bookEventId, f.eventId, f.sourceEventId].forEach((x) => { const v = String(x || "").trim(); if (!v) return; [v, v.replace(/^sr:match:/i, ""), /^\d+$/.test(v) ? "sr:match:" + v : ""].forEach((y) => { if (y && ids.indexOf(y) < 0) ids.push(y); }); }); return ids; }
function bzSavedRowsFor(f, lines, lg) {
  if (!f || !lines || !lg || lines.manual || !(Number(f.start) > Date.now())) return null;
  const m = bzSavedMap(), now = Date.now(), L = { league: lg.name, key: lg.key }, mode = engineRule.tag(), paused = !!bzLeaguePausedWhy(lg.name), out = [];
  const ids = bzIdsOf(f);
  /* the bookmaker's chance on the winner is read by the formula: another one than when the prediction was saved means predicting again (rows of before 25 December 2026 do not tell it) */
  const wNow = lines.ml && isFiniteVal(lines.ml.fair) ? Number(lines.ml.fair) : null, sameWin = (z) => z.w === undefined || (z.w === null ? wNow === null : wNow !== null && Math.abs(Number(z.w) - wNow) <= 0.0155);
  for (const mk of BZ_ACTIVE_MARKETS) {
    const q = lines[mk]; if (!q) continue;
    const x = bzNewestSaved(ids, mk), z = x && x.fin;
    if (x && x.hid && f.homeEspn && String(x.hid) !== String(f.homeEspn)) return null; /* another home team: predicted again */
    if (!z || !sameWin(z) || x.mv !== BZ_MODEL_VERSION || x.mode !== mode || Number(x.line) !== Number(q.line) || isFiniteVal(q.fair) && !(Math.abs((z.side === "OVER" ? Number(x.q) : 1 - Number(x.q)) - Number(q.fair)) <= 0.0155) || !(now - Number(x.at) <= BZ_SAVED_MAX_AGE_MS) || bzPlayedSince(f, x.at)) return null;
    if (Math.abs(Number(x.thr) - Number(effectiveEdge(L, mk))) > 1e-3 || (paused ? z.pick : /^LEAGUE (PAUSED|TRUST NOT LOADED)/.test(String(z.why || "")))) return null;
    const p = { marketKey: mk, mk, name: BZ_MARKETS[mk].label, line: Number(z.line), proj: Number(x.proj), edge: Number(z.edge), needEdge: Number(x.need), side: z.side, pSide: Number(z.p), qSide: Number(x.q), pPush: Number(z.push) || 0, reason: String(z.why || ""), h2hEvidence: z.h2h || null, formEvidence: z.form || null, reach: z.reach || null, dq: z.dq || null, saved: true };
    if (!z.pick) { out.push(Object.assign(p, { pick: "NO PLAY", grade: "NaN" })); continue; }
    if (!PriceRule.price(z.paid)) return null; /* a pick saved without its price (before the owner's order of 31 December 2026): predicted again */
    const leg = Number(z.line) === Number(q.line) ? q : Number.isInteger(Number(q.line)) && Math.abs(Number(z.line) - Number(q.line)) === 0.5 ? bzHalfLeg(q, Number(z.line), q.ladder) : null;
    /* a saved pick beside a .5 main line was made before the order "no buffer": it is predicted again */
    if (!leg || leg !== q && !(Number.isInteger(Number(q.line)) && Math.abs(Number(leg.line) - Number(q.line)) === 0.5)) return null;
    /* the price of this moment counts; when none is shown, the one it was made at */
    const shows = PriceRule.price(z.side === "OVER" ? leg.overPaid : leg.underPaid), paid = shows || PriceRule.price(z.paid); if (PriceRule.stops(Number(z.p), paid)) return null; /* it does not pay any more: predicted again */
    out.push(Object.assign(p, { pick: bzPickText(mk, z.side, Number(z.line)), grade: z.grade, book: z.side === "OVER" ? leg.overBook : leg.underBook, pAdj: Number(z.p), paid, priceReceipt: bzReceipt(mk, z.side, shows ? leg : Object.assign({}, leg, { from: null }), paid, leg === q) },
      leg === q ? {} : { midLine: Number(q.line), midPick: bzPickText(mk, z.side, Number(q.line)), midEdge: Number(x.edge), bufferSteps: 0, bufferVersion: "BZ-BUFFER-LINE-V1" }));
  }
  return out.length ? out : null;
}
