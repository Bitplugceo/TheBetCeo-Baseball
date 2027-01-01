/* PART of index.html. */
/* Design: open picks stored before the order "no buffer" stand one listed line beside the bookmaker's main line. They go back to it, with the edge and the chance they had there (every
   one of them was a pick on the main line too). A game that has started stays as it was played. */
function bzMainLineOnly() {
  const now = Date.now(); let n = 0;
  (g_tracker.picks || []).forEach((p) => {
    if (!p || p.lean || p.resultStatus !== "pending" || !(Number(p.eventDate) > now) || !isFiniteVal(p.midLine) || Math.abs(Number(p.line) - Number(p.midLine)) <= 0.5) return;
    const side = String(p.side || "").toUpperCase(), mid = Number(p.midLine), was = Number(p.line), line = bzHalfLine(mid, side), a = Number(p.proj) - was, b = Number(p.proj) - line, pr = Number(p.prob); if (side !== "OVER" && side !== "UNDER") return;
    /* the spread of the game is the same at both lines */
    let prob = pr; if (pr > 0.5 && pr < 1 && a !== 0) { let lo = 0, hi = 8; for (let i = 0; i < 50; i++) { const z = (lo + hi) / 2; if (normCdf(z) < pr) lo = z; else hi = z; } prob = Math.round(normCdf((side === "OVER" ? 1 : -1) * lo * b / Math.abs(a)) * 1000) / 1000; }
    p.lineCorrected = { from: was, prob: pr, grade: p.grade }; p.line = line; p.pick = bzPickText(p.marketKey, side, line); p.prob = prob; if (isFiniteVal(prob)) p.grade = bzGradeOf(prob); if (isFiniteVal(p.edge)) p.edge = Math.round((Number(p.edge) + was - line) * 10) / 10;
    if (line === mid) { delete p.midLine; delete p.midPick; } delete p.bufferSteps; delete p.probAdj; p.synced = false; n++;
  });
  return n;
}
/* a stored copy that can not be opened by the phone is never written over: the next save reads it again first and joins it. One that opens but holds no list is kept once under its own name */
let g_trackerUnread = false;
/* No price receipt (owner, 1 Jan 2027): an old stored pick loses it on read and it is never written again; settlement fields stay. */
function bzStripReceipt(p) { if (p && typeof p === "object") { delete p.priceReceipt; delete p.receipt; delete p.receiptHash; } return p; }
function trackerParse(raw) {
  if (!raw) return null; let j = null; try { j = JSON.parse(raw); } catch (_e) {}
  if (j && Array.isArray(j.picks)) { j.picks = j.picks.filter((p) => p && typeof p === "object").map(bzStripReceipt); return j; }
  if (raw !== "null") { try { localStorage.setItem(TRACKER_KEY + "_UNREADABLE", raw); } catch (_s) {} addIssue("The stored picks were unreadable. A raw copy is kept on this phone; the picks come back from the server."); }
  return null;
}
function trackerJoinUnread() {
  const old = trackerParse(localStorage.getItem(TRACKER_KEY)); g_trackerUnread = false; if (!old) return;
  const have = new Set(g_tracker.picks.map((p) => p.signature)), gone = new Set(bzDelOut().map((x) => x && x.sig));
  old.picks.forEach((p) => { if (!have.has(p.signature) && !gone.has(p.signature)) g_tracker.picks.push(p); });
}
function trackerLoad() { try { setTimeout(() => { const st = g_tracker.picks.reduce((o, p) => { o[p.resultStatus] = (o[p.resultStatus] || 0) + 1; return o; }, {}); engineDebug("hydrate state snapshot", { local: { totalCount: g_tracker.picks.length, pending: st.pending || 0, wins: st.win || 0, losses: st.loss || 0, pushes: st.push || 0 } }); }, 0); g_trackerUnread = true; const raw = localStorage.getItem(TRACKER_KEY); g_trackerUnread = false; g_tracker = trackerParse(raw) || { picks: [] }; } catch (_e) { g_tracker = { picks: [] }; } if (bzMainLineOnly()) { trackerSave(); setTimeout(() => { renderTracker(); syncPicksToWorker(); }, 0); } }
function bzEventTimeMs(value) { const n = Number(value); if (Number.isFinite(n) && n > 0) return n < 1e12 ? n * 1000 : n; const parsed = Date.parse(String(value || "")); return Number.isFinite(parsed) ? parsed : NaNv; }
const BZ_TRACKER_ARCHIVE_AGE_MS = 10 * 60 * 60 * 1000;
function archiveOldTrackedPicks(nowMs) {
  const now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now(); let changed = false;
  (g_tracker.picks || []).forEach((p) => {
    if (!p || p.archived) return;
    const eventMs = bzEventTimeMs(p.eventDate || p.startTime || p.createdAt);
    if (isFiniteVal(eventMs) && now - eventMs >= BZ_TRACKER_ARCHIVE_AGE_MS) {
      p.archived = true; p.archivedAt = now; p.archiveReason = "event-start-older-than-10-hours"; changed = true;
    }
  });
  return changed;
}
function trackerSave() { trackerDebug("tracker save", { picks: g_tracker.picks.length, testMode: !!BZ_TEST_MODE }); if (BZ_TEST_MODE) return; try { if (g_trackerUnread) trackerJoinUnread(); (g_tracker.picks || []).forEach(bzStripReceipt); localStorage.setItem(TRACKER_KEY, JSON.stringify(g_tracker)); if (window.__bzSaveFailures > 0) { window.__bzSaveFailures = 0; setEngineAlert(false); } window.__bzSaveFailures = 0; } catch (e) { window.__bzSaveFailures = (window.__bzSaveFailures || 0) + 1; addIssue("Tracker save failed: " + e.message); } }
function watDayKey(ms) { return Math.floor((ms + 3600000) / 86400000); }
function trackerCorrelationBlock(lg, A, B) {
  const f = AppState.fixture; const day = watDayKey(f && f.start ? f.start : Date.now());
  const nA = normName(A), nB = normName(B), pair = [nA, nB].sort().join("|"); const out = {};
  BZ_ACTIVE_MARKETS.forEach((mk) => {
    const sameDayPicks = g_tracker.picks.filter((p) => !p.lean && p.resultStatus !== "void" && p.marketKey === mk && (p.leagueKey || leagueKeyOf(p.league)) === lg.key && watDayKey(p.eventDate || p.createdAt) === day && p.eventId !== (f && f.eventId));
    const names = (p) => [normName(p.homeTeam), normName(p.awayTeam)];
    const pairN = sameDayPicks.filter((p) => names(p).slice().sort().join("|") === pair).length;
    const plA = sameDayPicks.filter((p) => names(p).includes(nA)).length, plB = sameDayPicks.filter((p) => names(p).includes(nB)).length;
    if (pairN >= BZ_CONFIG.maxPairPicksPerDay) out[mk] = `Correlation guard: already ${pairN} ${BZ_MARKETS[mk].label} pick(s) on this day for this same pairing.`;
    else if (Math.max(plA, plB) >= BZ_CONFIG.maxPlayerPicksPerDay) out[mk] = `Correlation guard: ${BZ_CONFIG.maxPlayerPicksPerDay}+ ${BZ_MARKETS[mk].label} picks on this day already involve one of these teams.`;
  });
  return out;
}
/* Design: one pick per game and market, the same on every screen. It moves with the bookmaker's line, or becomes NO PLAY; the background run's newest prediction and the bookmaker's list bring the line of now.
   A handicap is stored as the home side's margin (OVER = home, UNDER = away); here it becomes the home side's line, like the bookmaker writes it. */
