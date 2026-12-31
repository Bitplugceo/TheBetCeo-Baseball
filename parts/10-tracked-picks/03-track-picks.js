/* PART of index.html. */
window.bzOnePick = bzOnePick;
function trackPicks(list, lg, A, B) {
  const f = AppState.fixture; if (!f || !f.eventId) { addIssue("Pick not tracked: no verified SportyBet fixture is selected."); return; }
  if (!(Number(f.start) > Date.now())) { addIssue("Pick not tracked: the match has already started."); return; }
  list.forEach((p) => {
    const sig = f.eventId + "|" + p.marketKey; const ex = g_tracker.picks.find((x) => x.signature === sig);
    const fields = { line: p.line, paid: p.paid || undefined, priceReceipt: p.priceReceipt || PriceReceipt.missing(p, "NO_PRICE_PASS_RECEIPT"), reach: p.reach || undefined, dq: p.dq || undefined, side: p.side, pick: p.pick, grade: p.grade, noHistory: p.noHistory === true, mv: BZ_MODEL_VERSION, proj: isFiniteVal(p.proj) ? Math.round(p.proj * 10) / 10 : NaNv, edge: isFiniteVal(p.edge) ? Math.round(p.edge * 100) / 100 : NaNv, prob: isFiniteVal(p.pSide) ? Math.round(p.pSide * 1000) / 1000 : NaNv, midLine: isFiniteVal(p.midLine) ? p.midLine : undefined, midPick: p.midPick || undefined, bufferSteps: p.bufferSteps || undefined, isLock: !!p.isLock, lockOld: !!p.lockOld, lockNew: !!p.lockNew, lockRule: p.lockRule || undefined };
    /* the bookmaker moved its line, or a later run sees it otherwise: the one pick follows by itself (bzOnePick), no second row */
    if (ex || bzOnePick.firstPick([f.eventId, f.bookEventId, f.sourceEventId], p.marketKey)) return;
    g_tracker.picks.unshift(Object.assign({ signature: sig, rule: engineRule.tag(), eventId: f.eventId, leagueKey: lg.key, league: lg.name, homeTeam: A, awayTeam: B, pairKey: [normName(A), normName(B)].sort().join("|"), eventDate: f.start, createdAt: Date.now(), marketKey: p.marketKey, market: BZ_MARKETS[p.marketKey].label, lk: lg.key, espnId: String(f.espnId || ""), hid: String(f.homeEspn || ""), sourceEventId: String(f.sourceEventId || ""), bookEventId: String(f.bookEventId || ""), sportyBetIds: Array.isArray(f.sportyBetIds) ? f.sportyBetIds.slice(0, 6) : [], resultStatus: "pending", actual: NaNv, build: BZ_BUILD }, window.BZ_SHADOW ? { src: "shadow", autoPick: true } : {}, fields));
  });
  trackerSave(); renderTracker(); syncPicksToWorker();
}
function bzPickFingerprint(p) { try { return JSON.stringify(p, (k, v) => (k === "synced" ? undefined : v)); } catch (_e) { return null; } }
function bzAckSyncedPicks(sent) {
  let acked = 0;
  sent.forEach((s) => { const cur = g_tracker.picks.includes(s.ref) ? s.ref : (s.sig ? g_tracker.picks.find((x) => x && x.signature === s.sig) : null); if (cur && s.fp !== null && bzPickFingerprint(cur) === s.fp) { cur.synced = true; acked++; } });
  if (acked) trackerSave();
  return acked;
}
/* deletions the server has not heard of yet: { sig, eventDate, at } */
const BZ_DEL_KEY = "BZ_TRACKER_DELETED_OUT_V1";
let g_bzDelMem = null;
function bzDelOut(list) {
  if (list === undefined) { let stored = []; try { const j = JSON.parse(localStorage.getItem(BZ_DEL_KEY) || "[]"); if (Array.isArray(j)) stored = j; } catch (_e) {}
    if (!g_bzDelMem) return stored;
    const seen = new Set(stored.map((x) => x && x.sig + "|" + x.at)); return stored.concat(g_bzDelMem.filter((x) => x && !seen.has(x.sig + "|" + x.at))); }
  g_bzDelMem = list.slice(-5000);
  try { if (list.length) localStorage.setItem(BZ_DEL_KEY, JSON.stringify(list.slice(-5000))); else localStorage.removeItem(BZ_DEL_KEY); } catch (_e) {} return list;
}
async function bzSendDeleted() {
  if (BZ_TEST_MODE) return; const now = bzDelOut().slice(0, 200); if (!now.length) return;
  const key = (() => { try { return localStorage.getItem("BZ_SYNC_KEY") || ""; } catch (_e) { return ""; } })();
  const r = await fetch(BZ_WORKER_URL + "/bz/picks", { signal: AbortSignal.timeout(15000), method: "POST", keepalive: true, headers: Object.assign({ "Content-Type": "application/json" }, key ? { "X-BZ-Key": key } : {}), body: JSON.stringify({ deleted: now }) }), j = await r.json().catch(() => null);
  if (!r.ok || !j || !j.ok) throw new Error("the worker answered HTTP " + r.status);
  const sent = new Set(now.map((x) => x.sig + "|" + x.at)); bzDelOut(bzDelOut().filter((x) => !sent.has(x.sig + "|" + x.at)));
}
window.addEventListener("pagehide", () => { bzSendDeleted().catch(() => {}); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") bzSendDeleted().catch(() => {}); });
function bzNoteDeleted(p) { if (!p || !p.signature || !(Number(p.eventDate) > 0)) return; bzDelOut(bzDelOut().concat({ sig: String(p.signature), eventDate: Number(p.eventDate), at: Date.now() })); bzSendDeleted().catch((e) => { reportSoftFailure("pick-delete-sync", e); bzScheduleSyncRetry(); }); }
let g_bzSyncRetryTimer = null;
function bzScheduleSyncRetry() {
  if (BZ_TEST_MODE || g_bzSyncRetryTimer) return;
  const wait = Math.min(300000, 30000 * Math.pow(2, Math.min(4, Math.max(0, (Number(window.__bzSyncFailures) || 1) - 1))));
  g_bzSyncRetryTimer = setTimeout(() => { g_bzSyncRetryTimer = null; syncPicksToWorker(); }, wait);
}
function syncPicksToWorker() {
  if (BZ_TEST_MODE) return;
  if (bzDelOut().length) bzSendDeleted().catch((e) => { reportSoftFailure("pick-delete-sync", e); bzScheduleSyncRetry(); });
  const picks = g_tracker.picks.filter((p) => !p.synced && p.eventId && BZ_KNOWN_MARKETS.indexOf(p.marketKey) >= 0 && /^\d+$/.test(String(p.espnId || "")) && /^\d+$/.test(String(p.hid || ""))).slice(0, 100); if (!picks.length) return;
  const sent = picks.map((p) => ({ ref: p, sig: p.signature, fp: bzPickFingerprint(p), snap: JSON.parse(JSON.stringify(p)) }));
  const key = (() => { try { return localStorage.getItem("BZ_SYNC_KEY") || ""; } catch (_e) { return ""; } })();
  return fetch(BZ_WORKER_URL + "/bz/picks", { signal: AbortSignal.timeout(15000), method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, key ? { "X-BZ-Key": key } : {}), body: JSON.stringify({ picks: sent.map((s) => s.snap) }) })
    .then((r) => r.json().catch(() => null).then((j) => { if (!r.ok || !j || !j.ok) throw new Error("the worker refused the picks (HTTP " + r.status + ")"); window.__bzSyncFailures = 0; bzAckSyncedPicks(sent); if (g_tracker.picks.some((p) => !p.synced && p.eventId && BZ_MARKETS[p.marketKey] && /^\d+$/.test(String(p.espnId || "")) && /^\d+$/.test(String(p.hid || "")))) bzScheduleSyncRetry(); }))
    .catch((e) => { window.__bzSyncFailures = (window.__bzSyncFailures || 0) + 1; reportSoftFailure("pick-sync", e); bzScheduleSyncRetry(); });
}
