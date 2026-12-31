/* PART of index.html. */
function scheduleLiveClockPoll(delayMs) { clearTimeout(_liveClockPollTimer); _liveClockPollTimer = setTimeout(() => { _liveClockPollTimer = null; pollLiveGameClocks(); }, Number.isFinite(delayMs) ? Math.max(0, delayMs) : bzTrackerOpen() && bzOnNow(Date.now()).length ? window.Decided.wait(60000) : 10 * 60000); }
async function pollLiveGameClocks() {
  try { await Promise.all([g_tracker.picks.some((p) => (p.resultStatus === "pending" || p.awaitFinal === true) && Date.now() > Number(p.eventDate) + 3 * 3600000) ? autoSettle(false) : null, bzTrackerOpen() ? bzLivePull() : null]); }
  catch (err) { engineDebug("settle check failed", { error: err && err.message || String(err) }); }
  finally { scheduleLiveClockPoll(); }
}
/* Design: live scores come from ESPN's free scoreboard straight to the phone, one read for a league's day, only for games that are on and only while Tracked Picks is open (or by a
   raid). A game that has ended there settles its picks at once, with the same check of the innings as on the server; in a running game a pick is settled as soon as it is decided. */
async function bzLivePull() {
  const on = bzOnNow(Date.now()), days = new Map(), seen = new Set(); let moved = false, settled = false;
  on.forEach((p) => { const k = String(p.lk || p.leagueKey) + "|" + new Date(Number(p.eventDate) - 5 * 3600000).toISOString().slice(0, 10).replace(/-/g, ""); if (!days.has(k)) days.set(k, []); days.get(k).push(p); });
  await Promise.all([...days].map(async ([k, ps]) => {
    const [lk, d] = k.split("|"); let j = null;
    try { j = await fetchJson("https://site.api.espn.com/apis/site/v2/sports/baseball/" + BZ_LIVE_SLUG[lk] + "/scoreboard?dates=" + d, "Live scores (ESPN)", 1, 8000); }
    catch (e) { ps.forEach((p) => seen.add(String(p.eventId))); return; }
    const byId = new Map((j.events || []).map((e) => [String(e.id), bzLiveRow(e)]));
    ps.forEach((p) => {
      const r = byId.get(String(p.espnId)), id = String(p.eventId); if (!r) return;
      if (r.done) { if (settlePick(p, r)) settled = true; return; }
      if (r.st !== "in") return;
      if (bzSettleLive(p, r)) settled = true;
      if (String(r.h.id) !== String(p.hid) && String(r.a.id) !== String(p.hid)) return; /* which side is home is not known: no score is better than a turned one */
      const same = String(r.a.id) !== String(p.hid), turn = (x) => (same ? x : [x[1], x[0]]), info = { period: r.period, clock: r.clock, half: r.half, score: turn([r.hs, r.as]), q: r.live.map(turn) };
      seen.add(id); if (JSON.stringify(g_liveGameStatus.get(id)) !== JSON.stringify(info)) { g_liveGameStatus.set(id, info); moved = true; }
    });
  }));
  [...g_liveGameStatus.keys()].forEach((id) => { if (!seen.has(id)) { g_liveGameStatus.delete(id); moved = true; } });
  if (settled) trackerSave(); if (settled || moved) renderTracker();
}
/* one game of the scoreboard; `done` only when at least five innings and the final score agree. The home side does not bat in the last inning when it leads */
function bzLiveRow(e) {
  const c = (e.competitions || [])[0] || {}, s = c.status || e.status || {}, t = s.type || {}, of = (w) => (c.competitors || []).find((x) => x.homeAway === w) || {}, H = of("home"), A = of("away"), n = (v) => { const x = typeof v === "number" || typeof v === "string" && v.trim() !== "" ? Number(v) : NaN; return Number.isSafeInteger(x) && x >= 0 ? x : null; };
  const line = (x) => (Array.isArray(x.linescores) ? x.linescores : []).map((l) => n(l && (l.value != null ? l.value : l.displayValue))), qh = line(H), qa = line(A), hs = n(H.score), as = n(A.score), sum = (x) => x.reduce((a, b) => a + b, 0), name = String(t.name || "");
  const live = qa.map((v, i) => [qh[i] == null ? 0 : qh[i], v]).filter((x) => x[1] != null), whole = live.length >= 5 && live.length === qa.length && hs !== as && sum(live.map((x) => x[0])) === hs && sum(live.map((x) => x[1])) === as;
  return { id: String(e.id || ""), st: String(t.state || ""), done: t.completed === true && /FINAL/.test(name) && whole, void: /POSTPONED|CANCEL|FORFEIT/.test(name), h: { id: (H.team || {}).id }, a: { id: (A.team || {}).id }, hs, as, ls: [qh, qa], stop: /SUSPENDED|DELAY/.test(name), end: /^end\b/i.test(String(t.shortDetail || t.detail || "")), q: live, hb: qh.filter((x) => x != null).length, live, period: Number(s.period) || 0, clock: String(t.shortDetail || t.detail || ""), half: false };
}
function bzLiveBlockHtml(p) {
  const i = g_liveGameStatus.get(String(p.eventId)); if (!i) return "";
  const per = (k) => String(k), row = (x, k) => `<div style="font-size:7px;font-weight:900;line-height:1.25;color:var(--text);white-space:nowrap;">${per(k + 1)}<span style="display:inline-block;min-width:13px;text-align:right;">${x[0]}</span>:<span style="display:inline-block;min-width:13px;">${x[1]}</span></div>`;
  return `<div style="color:var(--muted);font-size:8px;font-weight:900;line-height:1.0;letter-spacing:0.3px;margin-bottom:1px;">LIVE</div><div style="font-size:12px;font-weight:900;line-height:1.2;margin-bottom:2px;color:var(--tracker-strong);">${i.score.every((x) => x != null) ? i.score[0] + " : " + i.score[1] : ""}</div><div style="font-size:6px;font-weight:800;line-height:1.1;margin-bottom:1px;color:var(--muted);white-space:nowrap;">⏰ ${escapeHtml(i.clock || "Inning " + (i.period || 1))}</div>${i.q.slice(-3).map((x, k) => row(x, k + Math.max(0, i.q.length - 3))).join("")}`;
}

function raidLog(event, data) {
  const payload = Object.assign({ event, ts: Date.now() }, data || {});
  const level = /fatal|error|timeout|missing|failed/i.test(event) ? "ERROR" : /complete|verdict|passed/i.test(event) ? "VERDICT" : "INFO";
  engineDebug(`Military Raid: ${event}`, payload);
  try { if (typeof BZDB !== "undefined" && typeof BZDB.log === "function") BZDB.log(level, "RAID", event, payload); } catch (_e) {}
  return payload;
}
function bzReconcileBuckets() {
  const seen = new Map(), keep = new Set();
  g_tracker.picks.forEach((p) => {
    const sig = String(p && p.signature || "").trim();
    if (!sig) { keep.add(p); return; }
    const old = seen.get(sig);
    if (!old || (String(old.resultStatus || "pending").toLowerCase() === "pending" && String(p.resultStatus || "pending").toLowerCase() !== "pending")) seen.set(sig, p);
  });
  seen.forEach((p) => keep.add(p));
  const before = g_tracker.picks.length; g_tracker.picks = g_tracker.picks.filter((p) => keep.has(p)); return before - g_tracker.picks.length;
}
function bzPurgeZombieKeys() {
  if (BZ_TEST_MODE) return 0; let purged = 0; const have = new Set(g_tracker.picks.map((p) => p.signature));
  for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (!k || k === TRACKER_KEY || !/^BZ_TRACKER_V\d+$/.test(k)) continue; try { const j = JSON.parse(localStorage.getItem(k) || "null"); const ps = (j && j.picks) || []; if (ps.every((p) => String(p && p.signature || "").trim() && have.has(p.signature))) { localStorage.removeItem(k); purged++; } } catch (_e) {} }
  return purged;
}
/* Design: one tap repairs all that can be repaired (shared/raid.js runs the steps, most of them at the same time) */
async function triggerTrackerMilitaryRaid() {
  return window.engineRaid.run({
    log: raidLog,
    open: () => g_tracker.picks.filter((p) => String(p.resultStatus || "pending").toLowerCase() === "pending").map((p) => String(p.signature)),
    first: [["double picks", () => bzReconcileBuckets()], ["old storage keys", () => bzPurgeZombieKeys()]],
    jobs: [
      ["results", () => autoSettle(true)],
      ["live games", () => bzLivePull()],
      ["picks saved on the server", async () => { const n = await pullWorkerPicks(true); if (n) await Promise.all([autoSettle(true), bzLivePull()]); return n; }],
      ["newest predictions", () => pullSavedPredictions(true)],
      ["learned settings", () => Promise.all([loadWorkerThresholds(), loadLeagueTrust(true)])],
    ],
    last: [
      ["archive", () => archiveOldTrackedPicks(Date.now())],
      ["redraw", () => renderTracker()],
      ["save", async () => { trackerSave(); if (window.__bzSaveFailures > 0) throw new Error("the phone could not store the picks"); const bad = window.__bzSyncFailures || 0; await syncPicksToWorker(); if ((window.__bzSyncFailures || 0) > bad) throw new Error("the server did not take the picks; they are sent again by themselves"); }],
    ],
  });
}

async function pullWorkerPicks(must) {
  try {
    const key = (() => { try { return localStorage.getItem("BZ_SYNC_KEY") || ""; } catch (_e) { return ""; } })();
    /* Design: the first read on a device takes the whole month, later ones only the days a game can still settle in. */
    const known = g_tracker.picks.some((p) => p.src === "shadow") && Date.now() - Number(localStorage.getItem("BZ_PICKS_FULL_AT") || 0) < 7 * 86400000;
    const r = await fetch(BZ_WORKER_URL + "/bz/picks?since=" + (Date.now() - (known ? 9 : 30) * 86400000) + "&_=" + Date.now(), { signal: AbortSignal.timeout(15000), cache: "no-store", headers: key ? { "X-BZ-Key": key } : {} }); const j = await r.json(); if (!j || !j.ok) throw new Error("the server did not hand out the picks"); window.__bzPullFailed = false;
    let added = 0, upd = 0; const gone = new Map(); (j.deleted || []).concat(bzDelOut()).forEach((x) => { if (x && typeof x.sig === "string" && Number(x.at) > (gone.get(x.sig) || 0)) gone.set(x.sig, Number(x.at)); }); /* the newest deletion counts */
    if (gone.size) { const n = g_tracker.picks.length; g_tracker.picks = g_tracker.picks.filter((p) => !(gone.has(p.signature) && !(Math.max(Number(p.createdAt) || 0, Number(p.back) || 0) > gone.get(p.signature)))); if (g_tracker.picks.length !== n) upd++; }
    const have = new Map(g_tracker.picks.map((p) => [p.signature, p]));
    (j.rows || []).forEach((x) => {
      if (gone.has(x.sig) && !(Math.max(Number(x.created) || 0, Number(x.back) || 0) > gone.get(x.sig))) return;
      if (!x.src) return; const mk = String(x.mk || ""); if (BZ_KNOWN_MARKETS.indexOf(mk) < 0) return; const ex = have.get(x.sig);
      /* Design: Your pick and the auto run's same bet stay one row, shown as Auto. */
      if (ex && !ex.src && x.src === "shadow" && ex.side === x.side && Number(ex.line) === Number(x.line)) { ex.src = "shadow"; ex.autoPick = true; upd++; }
      if (ex && bzOnePick.take(ex, { side: x.side, dq: x.dq || undefined, movedAt: x.moved, openLine: x.open, nowOff: x.off === true ? true : undefined, nowLine: x.offLine, line: x.line, pick: x.pick, proj: x.proj, edge: x.edge, prob: x.prob, grade: x.grade })) upd++;
      if (ex && ex.manual !== true && ex.settledBy === "server" && String(x.status) !== ex.resultStatus && x.status) { const open = x.status === "pending"; ex.resultStatus = x.status; ex.actual = !open && isFiniteVal(x.actual) ? Number(x.actual) : NaNv; ["score", "settledAt", "settledBy"].forEach((k) => { delete ex[k]; }); if (!open) { ex.settledAt = Number(x.settled) || Date.now(); ex.settledBy = "server"; if (bzScoreOk(x.score)) ex.score = x.score; } upd++; }
      if (ex) { if (ex.src === x.src && ex.awaitFinal === true && x.status === "void") { bzVoid(ex); upd++; } if (ex.src === x.src && ex.awaitFinal === true && isFiniteVal(x.actual) && /^(win|loss|push)$/.test(String(x.status)) && bzFinalizeEarly(ex, x.actual, "worker-validated", x.score)) upd++; if (ex.src === x.src && ex.nowOff !== true && ex.resultStatus === "pending" && x.status && x.status !== "pending") { ex.resultStatus = x.status; ex.actual = isFiniteVal(x.actual) ? x.actual : NaNv; if (bzScoreOk(x.score)) ex.score = x.score; ex.settledAt = x.settled || Date.now(); ex.settledBy = "server"; upd++; } if (!isFiniteVal(ex.prob) && isFiniteVal(x.prob)) { ex.prob = Number(x.prob); if (isFiniteVal(x.midLine)) ex.midLine = Number(x.midLine); upd++; } return; }
      if (!BZ_IMPORT_WORKER_PICKS && x.src !== "shadow") return;
      if (x.play === false) return;
      const lean = false;
      g_tracker.picks.push({ signature: x.sig, eventId: x.id, leagueKey: leagueKeyOf(x.lg || ""), league: x.lg, lk: x.lk || leagueKeyOf(x.lg || ""), espnId: String(x.espnId || ""), hid: String(x.hid || ""), homeTeam: x.h || "Home", awayTeam: x.a || "Away", pairKey: [normName(x.h || ""), normName(x.a || "")].sort().join("|"), eventDate: x.start, createdAt: x.created, marketKey: mk, market: BZ_MARKETS[mk].label, line: x.line, paid: PriceRule.price(x.paid) || undefined, priceReceipt: PriceReceipt.clean(x.receipt) || undefined, dq: x.dq || undefined, side: x.side, pick: x.pick || bzPickText(mk, x.side, x.line), grade: x.grade || (lean ? "LEAN" : "PLAY"), proj: isFiniteVal(x.proj) ? x.proj : NaNv, edge: isFiniteVal(x.edge) ? x.edge : NaNv, autoPick: x.src === "shadow", lean, src: x.src, mv: x.mv, resultStatus: x.status || "pending", actual: isFiniteVal(x.actual) ? x.actual : NaNv, synced: true, prob: isFiniteVal(x.prob) ? Number(x.prob) : NaNv, midLine: isFiniteVal(x.midLine) ? Number(x.midLine) : undefined, score: bzScoreOk(x.score) ? x.score : undefined }); if (x.status && x.status !== "pending") Object.assign(g_tracker.picks[g_tracker.picks.length - 1], { settledAt: Number(x.settled) || Date.now(), settledBy: "server" }); if (Number(x.moved) > 0) Object.assign(g_tracker.picks[g_tracker.picks.length - 1], { movedAt: x.moved, openLine: x.open }, x.off === true ? { nowOff: true, nowLine: x.offLine } : {});
      added++;
    });
    if (bzMainLineOnly()) { upd++; syncPicksToWorker(); }
    if (added || upd) { g_tracker.picks.sort((a, b) => b.eventDate - a.eventDate); trackerSave(); renderTracker(); }
    /* only when they are really saved: the whole month is read again otherwise */
    if (!known && !(window.__bzSaveFailures > 0)) { try { localStorage.setItem("BZ_PICKS_FULL_AT", String(Date.now())); } catch (_e) {} }
    return added;
  } catch (e) { window.__bzPullFailed = true; reportSoftFailure("worker-picks-pull", e); if (must) throw e; return 0; }
}
