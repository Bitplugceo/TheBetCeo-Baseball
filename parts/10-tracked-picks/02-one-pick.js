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
function trackerParse(raw) {
  if (!raw) return null; let j = null; try { j = JSON.parse(raw); } catch (_e) {}
  if (j && Array.isArray(j.picks)) { j.picks = j.picks.filter((p) => p && typeof p === "object"); return j; }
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
function trackerSave() { trackerDebug("tracker save", { picks: g_tracker.picks.length, testMode: !!BZ_TEST_MODE }); if (BZ_TEST_MODE) return; try { if (g_trackerUnread) trackerJoinUnread(); localStorage.setItem(TRACKER_KEY, JSON.stringify(g_tracker)); if (window.__bzSaveFailures > 0) { window.__bzSaveFailures = 0; setEngineAlert(false); } window.__bzSaveFailures = 0; } catch (e) { window.__bzSaveFailures = (window.__bzSaveFailures || 0) + 1; addIssue("Tracker save failed: " + e.message); } }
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
const bzOnePick = (() => {
  const fin = (v) => (typeof v === "number" && Number.isFinite(v)) || (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))), AP = () => window.TTAutoParlay, isH = (p) => bzIsHcp(p && (p.marketKey || p.mk));
  const sideOf = (p) => { const t = String(p && p.side || "").toLowerCase(); return !/^(over|under)$/.test(t) ? "" : isH(p) ? (t === "over" ? "home" : "away") : t; }, bookLine = (mk, v) => (bzIsHcp(mk) ? -Number(v) : Number(v));
  /* the reach in home lines, as LineWatch reads it, and back */
  const homeReach = (mk, r) => (r && bzIsHcp(mk) ? [0 - r[1], 0 - r[0]] : r || null);
  /* here an edge is a win chance above the bookmaker's own, so the watcher gets chances: ours, the one that is needed, and how far the market swings */
  const chanceOf = (m) => { const v = [m.pSide, m.prob].filter(fin).map(Number).find((x) => x > 0 && x < 1); return v === undefined ? null : v; };
  const answer = (m, at) => (m && fin(m.line) ? { at: at || 0, line: bookLine(m.marketKey || m.mk, m.line), side: sideOf(m), plays: !!m.pick && m.pick !== "NO PLAY", reach: engineRule.hard() ? homeReach(m.marketKey || m.mk, m.reach) : undefined, edge: null, pts: fin(m.edge) ? Number(m.edge) : null, chance: chanceOf(m), need: chanceOf(m) !== null && fin(m.edge) && Number(m.needEdge) > 0 ? Math.min(0.99, Math.max(0.01, chanceOf(m) - (Math.abs(Number(m.edge)) - Number(m.needEdge)) / 100)) : null, sd: BZ_SWING[m.marketKey || m.mk] || 4, win: [m.pSide, m.prob].filter(fin).map(Number).find((v) => v > 0 && v < 1) || null, grade: String(m.grade || ""), proj: fin(m.proj) ? Number(m.proj) : null } : null);
  const needOf = (p) => { const L = BZ_LEAGUES[p.lk || p.leagueKey]; try { return L ? Number(effectiveEdge({ league: L.name, key: L.key }, p.marketKey)) : null; } catch (_e) { return null; } };
  /* the fields of a pick that change when it moves with the line; the stored line of a handicap is the home side's margin */
  const MOVES = ["openLine", "nowOff", "nowLine", "movedAt", "line", "pick", "proj", "edge", "prob", "probAdj", "grade", "midLine", "midPick", "reach", "side", "dq"], /* the side too: the text of a pick and its result always speak of the same bet */ stored = (p, v) => (isH(p) ? 0 - v : v);
  const move = (p, x) => {
    if (p.openLine == null) p.openLine = stored(p, x.first);
    p.movedAt = x.at; p.synced = false; if (!x.play) { p.nowOff = true; p.nowLine = stored(p, x.line); return; }
    const line = stored(p, x.line), moved = Math.abs(line - Number(p.line)) > 1e-6; delete p.nowOff; delete p.nowLine; p.line = line; p.pick = bzPickText(p.marketKey, String(p.side).toUpperCase(), line);
    if (moved) ["midLine", "midPick", "probAdj"].forEach((k) => delete p[k]);
    if (x.m && x.m.reach !== undefined) { if (x.m.reach) p.reach = homeReach(p.marketKey, x.m.reach); else delete p.reach; }
    if (x.m && fin(x.m.pts) && fin(x.m.line) && Math.abs(Number(x.m.line) - x.line) < 1e-6) p.edge = Math.round(x.m.pts * 100) / 100; if (x.m && fin(x.m.proj)) p.proj = Math.round(x.m.proj * 10) / 10;
    if (fin(x.chance)) p.prob = Math.round(x.chance * 1000) / 1000; if (x.grade || fin(x.chance)) p.grade = x.grade || bzGradeOf(x.chance);
  };
  /* the same pick from the Worker: the copy that moved last says where it stands */
  const take = (p, o) => { if (!o || !o.side || !(Number(o.movedAt) > (Number(p.movedAt) || 0)) || String(p.resultStatus || "pending") !== "pending") return false; MOVES.forEach((k) => { if (o[k] === undefined || o[k] === null) delete p[k]; else p[k] = o[k]; }); return true; };
  const canSync = (p) => /^\d+$/.test(String(p.espnId || "")) && /^\d+$/.test(String(p.hid || ""));
  const forms = (ids) => ids.flatMap((i) => { const b = String(i || "").replace(/^sr:match:/i, ""); return b ? ["sr:match:" + b, b] : []; });
  let memo = { at: 0, m: new Map() };
  /* the lines of the match list that Auto Parlay holds in memory */
  const listed = (ids) => { if (Date.now() - memo.at > 5e3) { memo = { at: Date.now(), m: new Map() }; const S = AP() && AP()._state && AP()._state(); Object.values(S && S.games || {}).forEach((g) => { if (g && g.marketLines) [g.value, g.bookEventId, g.sourceEventId].forEach((i) => { if (i) memo.m.set(String(i).replace(/^sr:match:/i, ""), g); }); }); }
    return ids.map((i) => memo.m.get(String(i || "").replace(/^sr:match:/i, ""))).find(Boolean); };
  const P = window.LineWatch.page({
    picks: () => (g_tracker && g_tracker.picks) || [], open: (p) => !p.lean && String(p.resultStatus || "pending") === "pending", ids: (p) => [p.eventId, p.bookEventId, p.sourceEventId], market: (p) => p.marketKey || p.mk, side: sideOf, line: (p) => (fin(p.line) ? bookLine(p.marketKey || p.mk, p.line) : null), at: (p) => Number(p.createdAt) || 0,
    steps: (mk) => (mk === "hcp" ? [1, 3] : mk === "ml" ? [1, 9] : [0.5, 1.5]),
    newest: (ids, mk) => { const m = bzSavedMap(), x = forms(ids).map((i) => m[i + "|" + mk]).find(Boolean), z = x && x.mv === BZ_MODEL_VERSION && x.mode === engineRule.tag() && Number(x.t) > Date.now() ? x.fin : null, lg = z && BZ_LEAGUES[x.lk]; if (!lg || !(Math.abs(Number(x.thr) - Number(effectiveEdge({ league: lg.name, key: lg.key }, mk))) <= 1e-3) || (bzLeaguePausedWhy(lg.name) ? z.pick : /^LEAGUE (PAUSED|TRUST NOT LOADED)/.test(String(z.why || "")))) return null; /* only an answer of the rules of now counts */ return z ? answer({ marketKey: mk, line: z.line, side: z.side, pick: z.pick ? "yes" : "NO PLAY", edge: z.edge, reach: z.reach, needEdge: x.need, prob: z.p, grade: z.grade, proj: x.proj }, Number(x.at)) : null; },
    now: (p, mk) => { const g = listed([p.eventId, p.bookEventId, p.sourceEventId]), v = g && g.marketLines[mk]; if (!fin(v)) return null; const id = Number((BZ_MARKETS[mk] || {}).id), M = g.verifiedEvent && g.verifiedEvent.ev && g.verifiedEvent.ev.markets, x = (Array.isArray(M) ? M : []).find((m) => m && Number(m.id) === id && Number(m.at) > 0); /* a market with a reading time of its own */ return { at: Number(x ? x.at : g.marketCheckedAt) || 0, line: bookLine(mk, v) }; },
    self: (p) => answer(Object.assign({}, p, { needEdge: Number(p.needEdge) > 0 ? p.needEdge : needOf(p) }), 0), name: (p) => String(bzTableText(p) || ""), plays: (m) => !!sideOf(m) && !!m.pick && m.pick !== "NO PLAY",
    start: (p) => Number(p.eventDate), opened: (p) => (fin(p.openLine) ? bookLine(p.marketKey, p.openLine) : null), off: (p) => p.nowOff === true, seen: (p) => p.movedAt, shown: (p) => (fin(p.nowLine) ? bookLine(p.marketKey, p.nowLine) : null), quiet: () => !!window.BZ_SHADOW, move,
    /* a pick that was NO PLAY at the start goes out once the Worker knows it too */
    twin: (list) => { list.forEach((p) => { if (g_tracker.picks.some((q) => !list.includes(q) && q.signature === p.signature)) return; if (canSync(p)) bzNoteDeleted(p); }); g_tracker.picks = g_tracker.picks.filter((p) => !list.includes(p)); }, drop: (list) => { const out = list.filter((p) => p.synced || !canSync(p) || Date.now() - Number(p.eventDate) > 864e5); if (!out.length) return false; out.forEach((p) => { if (!p.synced && canSync(p)) bzNoteDeleted(p); }); /* one that the server never heard about is taken away there too */ g_tracker.picks = g_tracker.picks.filter((p) => !out.includes(p)); }, save: () => { trackerSave(); renderTracker(); syncPicksToWorker(); },
    none: (m) => m,
    /* m.bookOf(line, side): the bookmaker's selection of that line in the list of now */
    wear: (m, f) => Object.assign({}, m, { pick: String(f.pick || ""), line: Number(f.line), side: f.side, proj: fin(f.proj) ? Number(f.proj) : m.proj, edge: fin(f.edge) ? Number(f.edge) : m.edge, pSide: fin(f.prob) ? Number(f.prob) : m.pSide, pAdj: fin(f.probAdj) ? Number(f.probAdj) : fin(f.prob) ? Number(f.prob) : m.pAdj, pPush: Number(f.pPush) || 0, grade: f.grade, noHistory: f.noHistory === true, no: "", reason: "", book: m.bookOf ? m.bookOf(Number(f.line), String(f.side || "").toUpperCase()) : Number(f.line) === Number(m.line) && f.side === m.side ? m.book : null }),
    redraw: () => { AP().fillReady(); }
  });
  let asked = false;
  /* the tracker asks for the background run's newest predictions; pullSavedPredictions itself waits between two questions */
  const fresh = () => { if (window.BZ_SHADOW || asked || document.hidden || !P.any()) return; asked = true; Promise.resolve(pullSavedPredictions(false)).then((n) => { asked = false; if (n) renderTracker(); }, () => { asked = false; }); };
  const boxLine = (p, ids) => { const n = answer(p, 0); return n ? P.boxLine(Object.assign({}, p, { createdAt: 0 }), n, ids) : ""; };
  return Object.assign({}, P, { answer, boxLine, fresh, take });
})();
