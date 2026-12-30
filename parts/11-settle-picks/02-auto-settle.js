/* PART of index.html. */
function bzResultStatusForActual(p, actual) {
  const value = Number(actual), line = Number(p && p.line), side = String(p && p.side || "").toUpperCase();
  if (!Number.isInteger(value) || !Number.isFinite(line) || !["OVER", "UNDER"].includes(side)) return null;
  return value === line ? "push" : ((value > line) === (side === "OVER") ? "win" : "loss");
}
/* Design: the runs that count for a pick in a running game, always the smaller of the two books (total, sum of the innings); over = the first five innings are over. A run line and a
   winner wait for the final. Extra innings count, so a total is over only with the final. A game that stands still (rain, stopped) says nothing: it can still end early, and then these
   bets are given back. null when it can not be said for sure. r is a row of bzLiveRow. */
function bzCountNow(p, r) {
  if (!p || !r || r.done || r.void || r.stop || r.st !== "in" || p.nowOff === true || !r.h || !r.a) return null;
  const isH = String(r.h.id) === String(p.hid); if (!isH && String(r.a.id) !== String(p.hid)) return null;
  /* the away side bats first: until the home side bats, its list is one inning shorter, and that is no run */
  const a = r.ls[1], h = r.ls[0].length === a.length - 1 && r.period === a.length ? r.ls[0].concat(0) : r.ls[0];
  const g = window.Decided.game({ part: r.period, h, a, H: r.hs, A: r.as, of: 9 }), mk = p.marketKey; if (!g) return null;
  const c = mk === "h1" ? g.read(1, 5) : mk === "ft" || mk === "tth" || mk === "tta" ? g.total() : null; if (!c) return null;
  const home = isH ? c.h : c.a, away = isH ? c.a : c.h;
  return { n: mk === "tth" ? home : mk === "tta" ? away : c.n, text: home + " - " + away, over: c.over || (mk === "h1" && r.period === 5 && r.end === true && r.ls[0].length === 5 && r.ls[1].length === 5), firm: c.firm };
}
/* Design: a pick is settled as soon as its market is decided: the line was passed, or the first five innings are over. The final checks it once more (awaitFinal). */
function bzSettleLive(p, r) {
  const D = window.Decided, c = bzCountNow(p, r), key = [p.eventId, p.marketKey, p.line, p.side].join("|"), st = c ? D.grade(p.side, p.line, c.n, c.over) : "";
  if (p.awaitFinal === true) {
    if (!c) return false; if (st === p.resultStatus) { D.forget("back|" + key); if (!p.soFar || p.soFar === c.text + " so far") return false; p.soFar = c.text + " so far"; return true; }
    if (!D.sure("back|" + key, "wrong", 0)) return false;
    /* two looks a minute apart: the score was taken back, the pick is open again */
    D.forget("back|" + key); D.forget(key); p.resultStatus = "pending"; p.actual = NaNv; ["settledAt", "settledBy", "awaitFinal", "soFar", "score"].forEach((k) => { delete p[k]; }); return true;
  }
  if (p.resultStatus !== "pending") return false;
  if (!st) { if (c) D.forget(key); return false; }
  if (!c.firm && !D.sure(key, c.n > Number(p.line) ? "past" : "over " + c.n, c.n)) return false;
  p.resultStatus = st; p.settledAt = Date.now(); p.awaitFinal = true;
  /* a score still running is only shown, the real number comes with the final */
  if (c.over) { p.actual = c.n; p.score = c.text; p.settledBy = "live (first 5 innings over)"; } else { p.actual = NaNv; p.soFar = c.text + " so far"; p.settledBy = "live (line passed)"; }
  return true;
}
/* the final has the last word on a pick settled while the game was running */
function bzFinalizeEarly(p, actual, by, score) {
  const st = bzResultStatusForActual(p, actual); if (!st) return false;
  if (st !== p.resultStatus) { engineDebug("early result corrected by the final", { signature: p.signature, was: p.resultStatus, now: st, actual }); p.resultStatus = st; p.settledAt = Date.now(); }
  p.actual = Number(actual); if (bzScoreOk(score)) p.score = score; else delete p.score; p.settledBy = by; delete p.awaitFinal; delete p.soFar; return true;
}
/* a game stopped before the ninth inning gives its totals back, also one settled while it ran: the server says so */
function bzVoid(p) { p.resultStatus = "void"; p.actual = NaNv; p.settledAt = Date.now(); p.settledBy = "worker"; delete p.awaitFinal; delete p.soFar; }
const g_bzSettleConflictSeen = new Set();
async function autoSettle(force) {
  const pend = g_tracker.picks.filter((p) => (p.resultStatus === "pending" || p.awaitFinal === true) && p.nowOff !== true && (force ? Date.now() > p.eventDate + 5 * 60000 : Date.now() > p.eventDate + 3 * 3600000)); if (!pend.length) return;
  let changed = false;
  try {
    const key = localStorage.getItem("BZ_SYNC_KEY") || ""; const r = await fetch(BZ_WORKER_URL + "/bz/picks?since=" + (Math.min.apply(null, pend.map((p) => Number(p.eventDate) || Date.now())) - 86400000), { signal: AbortSignal.timeout(15000), headers: key ? { "X-BZ-Key": key } : {} }); const j = await r.json();
    const bySig = new Map(); ((j && j.rows) || []).forEach((x) => { if (!x || x.sig == null) return; const g = bySig.get(x.sig); if (g) g.push(x); else bySig.set(x.sig, [x]); });
    const m = new Map();
    bySig.forEach((group, sig) => {
      const decisive = group.filter((x) => { const s = String(x && x.status || "").toLowerCase(); return s !== "" && s !== "pending"; });
      if (!decisive.length) return;
      const first = decisive[0], fs = String(first.status).toLowerCase(), num = (v) => (v == null || v === "" ? NaN : Number(v)), fa = num(first.actual);
      const agree = decisive.every((x) => { const s = String(x.status).toLowerCase(), a = num(x.actual); return s === fs && (fs === "void" || a === fa || (Number.isNaN(a) && Number.isNaN(fa))); });
      if (agree) m.set(sig, first);
      else { engineDebug("worker settlement conflict: duplicate rows disagree — discarded", { signature: sig }); if (!g_bzSettleConflictSeen.has(sig)) { g_bzSettleConflictSeen.add(sig); addIssue("Worker settlement conflict for " + sig + ": settle it by hand."); } }
    });
    pend.filter((p) => BZ_MARKETS[p.marketKey]).forEach((p) => {
      const x = m.get(p.signature), st = String(x && x.status || "").toLowerCase(); if (!x || !st || st === "pending") return;
      if (st === "void") { bzVoid(p); changed = true; return; }
      /* a result typed by hand on another device without a score: the result counts, the score stays empty */
      if ((x.actual == null || x.actual === "") && ["win", "loss", "push"].includes(st)) { if (p.awaitFinal === true) return; p.resultStatus = st; p.actual = NaNv; p.settledAt = Date.now(); p.settledBy = "worker"; changed = true; return; }
      const actual = Number(x.actual), expected = bzResultStatusForActual(p, actual);
      if (["win", "loss", "push"].includes(st) && Number.isInteger(actual) && (bzSided(p.marketKey) || actual >= 0) && expected === st) {
        if (p.awaitFinal === true) { changed = bzFinalizeEarly(p, actual, "worker-validated", x.score) || changed; return; }
        p.resultStatus = expected; p.actual = actual; if (bzScoreOk(x.score)) p.score = x.score; p.settledAt = Date.now(); p.settledBy = "worker-validated"; changed = true;
      } else engineDebug("worker settlement rejected: invalid score/status/line combination", { signature: p.signature, workerStatus: st, actual: x.actual, expectedStatus: expected });
    });
  } catch (e) { reportSoftFailure("worker-settle", e); }
  const left = pend.filter((x) => (x.resultStatus === "pending" || x.awaitFinal === true) && /^\d+$/.test(String(x.espnId || "")) && /^\d+$/.test(String(x.hid || "")) && /^mlb$/.test(String(x.lk || x.leagueKey || "")) && Date.now() < x.eventDate + 9 * 86400000);
  const groups = new Map();
  left.forEach((p) => { const lk = String(p.lk || p.leagueKey), d = new Date(Number(p.eventDate) - 5 * 3600000).toISOString().slice(0, 10), k = lk + "|" + d; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); });
  await Promise.all([...groups].map(async ([k, ps]) => {
    try {
      const [lk, d] = k.split("|"), from = new Date(Date.parse(d + "T00:00:00Z") - 86400000).toISOString().slice(0, 10), to = new Date(Date.parse(d + "T00:00:00Z") + 86400000).toISOString().slice(0, 10);
      const j = await fetchJson(BZ_WORKER_URL + "/bz/finals?league=" + lk + "&from=" + from + "&to=" + to, "ESPN finals (baseball worker)", 10 * 60000, 15000);
      const byId = new Map(((j && j.rows) || []).map((r) => [String(r.id), r]));
      ps.forEach((p) => { const r = byId.get(String(p.espnId)); if (r && settlePick(p, r)) changed = true; else engineDebug("auto-settle: no ESPN final yet for " + p.eventId + " — left pending, will retry"); });
    } catch (e) { engineDebug("auto-settle miss " + k, { e: e.message }); }
  }));
  if (changed) { trackerSave(); renderTracker(); }
}
const g_liveGameStatus = new Map();
let _liveClockPollTimer = null;
const bzTrackerOpen = () => !document.hidden && !!document.getElementById("trackerModal")?.classList.contains("open");
const BZ_LIVE_SLUG = { mlb: "mlb" };
/* the picks whose game is on now; one settled while the game runs is followed until the final */
function bzOnNow(now) { return g_tracker.picks.filter((p) => p && (p.resultStatus === "pending" || p.awaitFinal === true) && p.nowOff !== true && BZ_LIVE_SLUG[String(p.lk || p.leagueKey || "")] && /^\d+$/.test(String(p.espnId || "")) && now > Number(p.eventDate) - 5 * 60000 && now < Number(p.eventDate) + 6 * 3600000); }
