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

