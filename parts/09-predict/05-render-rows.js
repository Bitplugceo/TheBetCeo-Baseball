/* PART of index.html. */
function explainDetails(p, L, nameA, nameB) {
  const d = document.createElement("details"); d.className = "why-pick-details";
  const s = document.createElement("summary"); s.style.display = "none"; d.appendChild(s);
  const b = document.createElement("div"); b.className = "why-pick-body";
  const isNo = p.pick === "NO PLAY" || p.predictionOnly === true, more = [], hh = p.h2hEvidence, sided = bzSided(p.marketKey), A = nameA || "Home", B = nameB || "Away";
  let need = Number(p.needEdge);
  { let S = null; try { S = AppState.fixture && bzRatings.starters(AppState.fixture); } catch (_s) {} if (S) more.push("Starting pitchers: " + S.home + " (home), " + S.away + " (away)" + (S.lineups ? "; line-ups known" : "; line-ups expected")); }
  if (!window.BZ_SHADOW && AppState.fixture && AppState.fixture.eventId && !p.manualLine) { let ln = ""; try { const F = AppState.fixture; ln = bzOnePick.boxLine(Object.assign({}, p, { needEdge: need }), [F.eventId, F.bookEventId, F.sourceEventId]); } catch (_ln) {} if (ln) more.push(ln); }
  const facts = TableView.why({ lockWhy: p.isLock && !isNo ? p.lockWhy : "", grade: isNo ? "" : p.grade || "NaN", noPlay: p.reason, chance: p.pSide,
    h2h: !hh ? "OFF" : hh.status === "GAP" ? "GAP" : hh.status === "UNAVAILABLE" ? "NONE" : { hits: hh.support, used: hh.support + hh.against, need: hh.required, result: hh.status === "PASS" ? "passed" : "failed" }, form: p.formEvidence,
    projection: sided ? TableView.margin(p.proj, A, B) : TableView.num(p.proj), line: !isFiniteVal(p.line) || bzIsWin(p.marketKey) ? "" : sided ? TableView.hcpPick(p.side === "UNDER" ? "away" : "home", A, B, -Number(p.line)) : String(p.line),
    edge: isFiniteVal(p.edge) ? TableView.edge((p.side === "UNDER" ? -1 : 1) * Math.abs(Number(p.edge)), need) : "", unit: " runs" + (isFiniteVal(p.edgePct) ? " (" + Math.abs(Number(p.edgePct)).toFixed(1) + "%)" : ""), required: need > 0 ? "edge " + TableView.edge(need, p.edge).slice(1) + " runs" + (isFiniteVal(p.needPct) ? " (" + Number(p.needPct) + "% of " + (bzIsHcp(p.marketKey) ? "the expected-total base" : "the line") + ")" : "") : "", more });
  const ul = document.createElement("ul"); ul.className = "why-pick-list"; facts.forEach((t) => { const li = document.createElement("li"); li.textContent = t; ul.appendChild(li); }); b.appendChild(ul); d.appendChild(b); return d;
}
function bzLockHistory() {
  let h = 0;
  const rows = ((typeof g_tracker !== "undefined" && g_tracker && g_tracker.picks) || []).map((r) => {
    if (!r || !r.marketKey || r.lean || r.resultStatus === "void" || r.mv !== BZ_MODEL_VERSION) return null; /* picks of another formula say nothing about this one */
    const match = String(r.leagueKey || r.league || "") + "|" + String(r.eventId || r.signature || "");
    const res = String(r.resultStatus || "pending").toLowerCase(), old = typeof r.lockOld === "boolean" && r.lockRule ? r.lockOld : null;
    const k = match + "|" + r.marketKey + "|" + res + "|" + old + "|" + r.eventDate + "|" + r.prob + "|" + r.grade;
    for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0;
    return { match: match, at: Number(r.eventDate) || Number(r.createdAt) || NaNv, league: r.leagueKey || r.league, market: r.marketKey, p: Number(r.prob), grade: r.grade, result: res, oldLock: old };
  }).filter(Boolean);
  return { rows: rows, sig: rows.length + ":" + h };
}
function bzLockOldChoose(g) { let best = -1; g.forEach((r, i) => { if (isFiniteVal(r.p) && (best < 0 || r.p > g[best].p)) best = i; }); return best; }
function bzLockRankChoose(rows, oldLock, lg) {
  const elig = rows.filter((p) => p.pick !== "NO PLAY" && isFiniteVal(p.pSide));
  elig.forEach((p) => { p.lockOld = p === oldLock; p.lockNew = false; p.lockRule = "current"; p.lockWhy = ""; });
  if (!oldLock || !window.LockRankV1) return oldLock;
  try {
    const hist = bzLockHistory(), lgKey = lg && (lg.key || lg.name) || "";
    const cands = elig.map((p) => ({ p: Number(p.pSide), grade: p.grade, market: p.marketKey, league: lgKey }));
    const res = window.LockRankV1.choose(cands, elig.indexOf(oldLock), hist.rows, { sig: hist.sig, oldChoose: bzLockOldChoose, gameMs: 4 * 3600e3 });
    elig.forEach((p, i) => { p.lockNew = i === res.newIdx; p.lockRule = res.rule; });
    const chosen = res.idx >= 0 ? elig[res.idx] : oldLock;
    chosen.lockWhy = window.LockRankV1.describe(res);
    return chosen;
  } catch (_e) { return oldLock; }
}
function renderRows(table, rows, lg, nameA, nameB, L) {
  const toTrack = [];
  let lock = null; rows.forEach((p) => { if (p.pick !== "NO PLAY" && isFiniteVal(p.pSide) && (!lock || p.pSide > lock.pSide)) lock = p; });
  lock = bzLockRankChoose(rows, lock, lg);
  rows.forEach((p) => {
    const isNo = p.pick === "NO PLAY";
    const row = table.insertRow();
    const sided = bzSided(p.marketKey), v = isFiniteVal(p.edge) && isFiniteVal(p.line) ? (p.side === "UNDER" ? -1 : 1) * Math.abs(Number(p.edge)) : NaNv;
    const td1 = document.createElement("td"); td1.textContent = p.name; row.appendChild(td1);
    const td2 = document.createElement("td"); td2.textContent = !isFiniteVal(p.proj) ? "NaN" : sided ? (p.side === "OVER" || p.side === "UNDER" ? TableView.side(p.side === "OVER", isNo) : "NaN") : TableView.num(p.proj); row.appendChild(td2);
    const td3 = document.createElement("td"); td3.textContent = isFiniteVal(v) ? TableView.edge(v, p.needEdge) + " runs" + (isFiniteVal(p.edgePct) ? " (" + Math.abs(Number(p.edgePct)).toFixed(1) + "%)" : "") : "NaN"; row.appendChild(td3);
    const td4 = document.createElement("td"); td4.className = isNo ? "conf-none" : "conf-" + String(p.grade || "").toLowerCase(); td4.textContent = isNo ? "NaN" : TableView.shown(p.grade); row.appendChild(td4);
    const td5 = document.createElement("td"); td5.className = isNo ? "pred-noplay" : sided ? (p.side === "UNDER" ? "pred-away" : "pred-home") : p.side === "UNDER" ? "pred-under" : "pred-over"; td5.style.whiteSpace = "nowrap"; td5.style.fontSize = "11px"; if (isNo) td5.style.opacity = "0.85";
    const wrap = document.createElement("div"); wrap.style.display = "inline-block"; const sp = document.createElement("span");
    sp.textContent = isNo ? "NO PLAY ⓘ" : bzTableText({ marketKey: p.marketKey, pick: p.pick, homeTeam: nameA, awayTeam: nameB }) + (Number(p.displayOdds) > 1 ? " @ " + Number(p.displayOdds).toFixed(2) : "");
    p.isLock = p === lock; if (p.isLock && !isNo) { sp.appendChild(document.createTextNode(" ")); const lk = document.createElement("span"); lk.className = "lock"; lk.textContent = "🔒"; sp.appendChild(lk); }
    const det = explainDetails(p, L, nameA, nameB); det.open = false; TableView.toggle(sp, det);
    wrap.appendChild(sp); wrap.appendChild(det); td5.appendChild(wrap); td5.title = p.reason; row.appendChild(td5);
    if (!isNo && !p.manualLine && (p.grade === "A" || p.grade === "B" || p.grade === "C") && window.__bzEngineBridge && window.__bzEngineBridge.bookComplete(p.book)) toTrack.push(p);
  });
  if (toTrack.length && lg && !bzOnlyShown()) trackPicks(toTrack, lg, nameA, nameB);
}
let g_tracker = { picks: [] };
