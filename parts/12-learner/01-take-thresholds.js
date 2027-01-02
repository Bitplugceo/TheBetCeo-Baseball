/* PART of index.html. */
const BZ_MODEL_VERSION = "bz-" + BZFormula.ID + "-" + bzRatings.RATING_ID;
const BZ_DATA_VERSION = "any";
function noPlay(market, line, proj, reason, extra) { return Object.assign({ marketKey: market, name: (BZ_MARKETS[market] || {}).label || market, line, proj, edge: NaNv, prob: NaNv, pick: "NO PLAY", grade: "NaN", reason }, extra || {}); }
function readTeam(s) {
  const pf = parseSeries(s + "FTScored"), pa = parseSeries(s + "FTAllowed"), pf1 = parseSeries(s + "1HScored"), pa1 = parseSeries(s + "1HAllowed");
  const okFT = pf.length > 0 && pf.length === pa.length && seriesValid(pf) && seriesValid(pa);
  const okH1 = pf1.length === pf.length && pa1.length === pa.length && pf1.concat(pa1).every((x) => Number.isNaN(x) || Number.isSafeInteger(x) && x >= 0);
  const n = okFT ? Math.min(pf.length, BZ_CONFIG.lastN) : 0, games = [];
  for (let i = 0; i < n; i++) games.push({ id: "typed" + i, t: NaNv, home: null, ns: false, pf: pf[i], pa: pa[i], pf1: okH1 && Number.isSafeInteger(pf1[i]) ? pf1[i] : NaNv, pa1: okH1 && Number.isSafeInteger(pa1[i]) ? pa1[i] : NaNv, oppPF: NaNv, oppPA: NaNv, oppPF1: NaNv, oppPA1: NaNv });
  return { ok: okFT, n, games, h1: okH1 };
}
/* Design (owner, 1 Jan 2027): the projection is our ratings number alone. SportyBet lines are only compared
   with it; no odds, price or winner line moves it. R: the game's rating from bzRatings.find. */
function computeModel(lk, R, lines, start) {
  if (!R) return null;
  const m = BZFormula.honest(lk, { t: R.t, d: R.d }); if (!m) return null;
  return { honest: m, lk, ours: { t: R.t, d: R.d, n: R.n }, t: m.t, d: m.d };
}
const BZ_THRESH_CACHE = "BZ_THRESH_CACHE_V1";
const BZ_THRESH_MAX_AGE_MS = 7 * 86400000;
let g_bzThresh = (() => {
  try {
    const v = JSON.parse(localStorage.getItem(BZ_THRESH_CACHE) || "null");
    if (!v || v.schema !== 3 || v.modelVersion !== BZ_MODEL_VERSION || v.dataVersion !== BZ_DATA_VERSION || !isFiniteVal(v.at) || Date.now() - Number(v.at) > BZ_THRESH_MAX_AGE_MS || Number(v.at) > Date.now() + 60000 || !v.thresholds || typeof v.thresholds !== "object") return null;
    return v;
  } catch (_e) { return null; }
})();
/* an answer within 15 seconds, or a fault: a request that hangs never holds the others up */
function bzSoon(p) { return typeof setTimeout === "function" ? Promise.race([p, new Promise((_r, no) => setTimeout(() => no(new Error("no answer in time")), 15000))]) : p; }
function bzTakeThresholds(j) {
  if (j && j.ok && j.modelVersion === BZ_MODEL_VERSION && (j.dataVersion === BZ_DATA_VERSION || j.dataVersion === "any") && j.thresholds && typeof j.thresholds === "object") { g_bzThresh = { schema: 3, at: Date.now(), modelVersion: BZ_MODEL_VERSION, dataVersion: BZ_DATA_VERSION, thresholds: j.thresholds, changelog: Array.isArray(j.changelog) ? j.changelog : [], rules: j.rules || null, counts: j.counts || null, tunedAt: Number(j.at) || null }; try { localStorage.setItem(BZ_THRESH_CACHE, JSON.stringify(g_bzThresh)); } catch (_e) {} }
  else if (j && j.ok === false) window.__bzLearnStatus = { at: Date.now(), message: j.message || j.error || "", rules: j.rules || null };
  else if (j && j.ok && j.modelVersion !== BZ_MODEL_VERSION) window.__bzLearnStatus = { at: Date.now(), message: "The learner's figures are for another model version (" + j.modelVersion + "); this page keeps its own thresholds until rows for this version settle.", counts: null };
}
async function loadWorkerThresholds() {
  try { bzTakeThresholds(await bzSoon(fetch(BZ_WORKER_URL + "/bz/thresholds", { cache: "no-store" }).then((r) => r.json()))); } catch (e) { reportSoftFailure("worker-thresholds", e); }
}
/* Design: Settled NO PLAY games with lines count toward the learner; it changes its settings by itself and shows a
   change log. */
const BZ_LEARN_Q = "BZ_LEARN_Q_V1", BZ_LEARN_MAX = 400;
