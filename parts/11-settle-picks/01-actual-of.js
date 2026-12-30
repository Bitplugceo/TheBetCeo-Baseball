/* PART of index.html. */
function bzActualOf(mk, r, hid) {
  if (!r || !r.h || !r.a || !Array.isArray(r.q) || r.q.length < 5) return NaNv;
  const isH = String(r.h.id) === String(hid); if (!isH && String(r.a.id) !== String(hid)) return NaNv;
  const hs = Number(isH ? r.hs : r.as), as = Number(isH ? r.as : r.hs); if (!Number.isInteger(hs) || !Number.isInteger(as)) return NaNv;
  /* a game that was stopped before the ninth inning: only its winner and its first five innings count */
  if (r.q.length < 9 && mk !== "ml" && mk !== "h1") return NaNv;
  if (mk === "h1") { const f = r.q.slice(0, 5); return f.every((x) => Array.isArray(x) && x[0] != null && x[1] != null) && !(r.hb != null && r.hb < 5) ? f.reduce((n, x) => n + x[0] + x[1], 0) : NaNv; }
  return mk === "ft" ? hs + as : mk === "tth" ? hs : mk === "tta" ? as : bzSided(mk) ? hs - as : NaNv;
}
/* Design: a settled pick shows the score of its own part of the game, home first: "24 - 17", for the first five innings the score of that part */
function bzScoreOf(mk, r, hid) {
  const isH = String(r.h.id) === String(hid), five = mk === "h1" ? r.q.slice(0, 5) : null, h = five ? five.reduce((n, x) => n + x[0], 0) : Number(r.hs), a = five ? five.reduce((n, x) => n + x[1], 0) : Number(r.as);
  return Number.isInteger(h) && Number.isInteger(a) ? (isH ? h + " - " + a : a + " - " + h) : "";
}
const bzScoreOk = (v) => /^\d{1,3} - \d{1,3}$/.test(String(v || ""));
/* what stands under WIN or LOSS; a pick settled before the score was kept shows its number or the margin */
function bzResultText(p) {
  if (!p || /^(void|pending)$/.test(String(p.resultStatus || "pending").toLowerCase())) return "";
  if (p.awaitFinal === true && p.soFar) return String(p.soFar); if (p.score) return TableView.score(p.score);
  if (!isFiniteVal(p.actual)) return typeof p.actual === "string" ? p.actual : ""; const n = Number(p.actual);
  return !bzSided(p.marketKey) ? String(n) : n === 0 ? "level" : ((n > 0 ? p.homeTeam : p.awayTeam) || (n > 0 ? "Home" : "Away")) + " by " + Math.abs(n);
}
function settlePick(p, r) {
  if (!p || !r || r.done !== true || r.void === true) return false;
  const actual = bzActualOf(p.marketKey, r, p.hid), st = bzResultStatusForActual(p, actual);
  if (!st) return false;
  if (p.awaitFinal === true) bzFinalizeEarly(p, actual, "espn-final");
  p.actual = actual; p.resultStatus = st; p.settledAt = Date.now(); p.settledBy = "espn-final";
  p.score = bzScoreOf(p.marketKey, r, p.hid);
  return true;
}
