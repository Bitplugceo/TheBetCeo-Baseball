/* PART of index.html. */
const _cache = new Map();
/* LOCKED INPUT fetchJson: owner order, do not change. */
async function fetchJson(url, label, ttlMs, timeoutMs) {
  ttlMs = ttlMs == null ? 60000 : ttlMs; /* 0 is an answer that must be fresh, not "one minute" */
  if (!(_cache.get(url) && Date.now() - _cache.get(url).t < ttlMs)) engineDebug("fetch start", { request: url.replace(/^https:\/\/[^/]+/, ""), timeoutMs: timeoutMs || 15000 });
  const c = _cache.get(url); if (c && Date.now() - c.t < ttlMs) return c.d;
  const _order = (window.__bzFetchOrder = (Number(window.__bzFetchOrder) || 0) + 1);
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), timeoutMs || 15000);
  const t0 = Date.now();
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { Accept: "application/json" } });
    const txt = await r.text(); let d = null; try { d = JSON.parse(txt); } catch (_e) {}
    g_fetchLog.unshift(`${new Date().toLocaleTimeString([], { hour12: false })} ${label} ${r.status} ${Date.now() - t0}ms ${url.slice(0, 160)}`); if (g_fetchLog.length > 150) g_fetchLog.length = 150; try { BZDB.log(r.ok ? "NET" : "ERROR", label, r.status + " · " + (Date.now() - t0) + "ms", url.slice(0, 200)); } catch (_e) {}
    if (!r.ok || !d) throw new Error(label + " HTTP " + r.status + (d ? "" : " (not JSON: " + txt.slice(0, 60) + ")"));
    if (ttlMs > 1000 && !(_cache.get(url) && Number(_cache.get(url).order) > _order)) { _cache.set(url, { t: Date.now(), d, order: _order }); while (_cache.size > 120) _cache.delete(_cache.keys().next().value); }
    return d;
  } catch (e) {
    g_fetchLog.unshift(`${new Date().toLocaleTimeString([], { hour12: false })} ${label} FAIL ${String(e && e.message || e)} ${url.slice(0, 160)}`); if (g_fetchLog.length > 150) g_fetchLog.length = 150; try { BZDB.log("ERROR", label, "FAIL " + String(e && e.message || e), url.slice(0, 200)); } catch (_e) {}
    throw e;
  } finally { clearTimeout(to); }
}
/* END LOCKED INPUT */
const BZ_WORKER_URL = "https://thebetceo-baseball.dianatiaseca6.workers.dev";
let g_bzUsage = null, g_bzUsageAt = 0, g_bzUsageTimer = null;
function bzUsageFmt(n) { n = Number(n) || 0; return n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "") + "k" : String(n); }
function bzUsageBadgeHtml() {
  const u = g_bzUsage; const txt = u && u.ok ? bzUsageFmt(u.used) + "/100k" : "…/100k";
  const pct = u && u.ok ? u.used / (u.cap || 100000) : 0; const col = pct >= 0.9 ? "#ff5c61" : pct >= 0.7 ? "#ffcf73" : "#7d8590";
  return '<span id="bzUsageBadge" title="Cloudflare worker requests today (the whole account this engine runs on, UTC day)" style="position:absolute;top:3px;right:8px;font-size:9px;font-weight:800;color:' + col + ';letter-spacing:.3px;">' + txt + '</span>';
}
async function bzUsageRefresh() {
  if (g_bzUsageTimer) clearTimeout(g_bzUsageTimer);
  g_bzUsageTimer = setTimeout(() => { const ov = document.getElementById("afdbOverlay"); if (ov && ov.style.display !== "none") bzUsageRefresh(); else g_bzUsageTimer = null; }, 5 * 60e3);
  if (Date.now() - g_bzUsageAt < 60e3 && g_bzUsage) return;
  g_bzUsageAt = Date.now();
  try { const r = await fetch(BZ_WORKER_URL + "/usage/v1", { signal: AbortSignal.timeout(15000), cache: "no-store" }); const j = await r.json(); if (j && j.ok) g_bzUsage = j; } catch (_e) {}
  const el = document.getElementById("bzUsageBadge"); if (el) el.outerHTML = bzUsageBadgeHtml();
}
/* LOCKED INPUT sportyTT: owner order, do not change. */
const sportyTT = async (route, ttl, timeoutMs) => {
  const url = BZ_WORKER_URL + "/sporty/bz/" + route;
  const j = await fetchJson(url, "SportyBet(baseball worker)", ttl, timeoutMs);
  if (j && j.ok === true && j.data != null) return j.data;
  if (j && Number(j.bizCode) === 10000 && j.data != null) return j.data;
  try { _cache.delete(url); } catch (_e) {}
  const msg = String(j && (j.message || j.error) || "bad response");
  throw new Error(/^SportyBet\b/.test(msg) ? msg : "SportyBet " + msg);
};
/* END LOCKED INPUT */
/* LOCKED INPUT bzAddSportyId: owner order, do not change. */
function bzAddSportyId(out, value, allowSrSuffix) {
  if (value == null) return;
  const s = String(value).trim();
  if (!s) return;
  if (/^\d{2,}$/.test(s)) { if (!out.includes(s)) out.push(s); return; }
  if (allowSrSuffix) {
    if (/^sr:match:\d+$/i.test(s)) return;
    if (/^[A-Za-z0-9][A-Za-z0-9:._/-]{1,127}$/.test(s) && !out.includes(s)) out.push(s);
  }
}
/* END LOCKED INPUT */
/* LOCKED INPUT bzSportyIdCandidates: owner order, do not change. */
function bzSportyIdCandidates(obj) {
  if (!obj || typeof obj !== "object") return [];
  const out = [];
  ["sportyBetEventId", "sportybetEventId", "sportsbookEventId", "bookmakerEventId", "sbEventId", "sportyId"].forEach((k) => bzAddSportyId(out, obj[k], true));
  ["id", "eventId", "event_id", "matchId", "match_id", "gameId", "game_id"].forEach((k) => bzAddSportyId(out, obj[k], false));
  ["eventId", "event_id", "matchId", "match_id", "gameId", "game_id"].forEach((k) => bzAddSportyId(out, obj[k], true));
  return out;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bzSportyBookEventRef: owner order, do not change. */
function bzSportyBookEventRef(ev, fallback) {
  const vals = ev ? [ev.selectionEventId, ev.sportyBetEventId, ev.sportybetEventId, ev.eventId, ev.event_id, ev.bookEventId] : [];
  const canonical = vals.find((v) => /^sr:match:\d+$/i.test(String(v || "").trim()));
  if (canonical) return String(canonical).trim();
  const numeric = vals.find((v) => /^\d{2,}$/.test(String(v || "").trim()));
  return numeric ? String(numeric).trim() : String(fallback || "");
}
/* END LOCKED INPUT */
function bzTimestampMs(v) {
  if (v == null || v === "") return NaNv;
  const n = Number(v);
  if (Number.isFinite(n) && n > 0) return n < 1e12 ? n * 1000 : n;
  const d = Date.parse(String(v)); return Number.isFinite(d) ? d : NaNv;
}
/* LOCKED INPUT bzUpcomingFixture: owner order, do not change. */
function bzUpcomingFixture(f, now) {
  const start = bzTimestampMs(f && (f.start != null ? f.start : f.eventDate));
  const cutoff = Number.isFinite(Number(now)) ? Number(now) : Date.now();
  return Number.isFinite(start) && start > cutoff;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bzSportyPrematchStatus: owner order, do not change. */
function bzSportyPrematchStatus(ev, fixtureStart) {
  const status = ev && ev.status;
  if (status != null && String(status).trim() !== "" && Number.isFinite(Number(status)) && Number(status) !== 0)
    return { ok: false, started: Number(status) === 1, reason: Number(status) === 1 ? "SportyBet confirms this match is live/in-play; prematch prices are locked." : "SportyBet event status is " + String(status) + "; only prematch status 0 is accepted." };
  const statusText = String(ev && (ev.matchStatus || ev.statusName || ev.statusText) || "").trim();
  if (statusText && !/not[ _-]?started|scheduled|upcoming|prematch/i.test(statusText) && /live|in[ _-]?play|break|set\s*\d|ended|finished|closed|cancel|abandon|walkover|retired|suspend/i.test(statusText))
    return { ok: false, started: /live|in[ _-]?play|break|set\s*\d|ended|finished/i.test(statusText), reason: "SportyBet event status is " + statusText + "; prematch prices are not accepted." };
  const evStart = bzTimestampMs(ev && (ev.estimateStartTime != null ? ev.estimateStartTime : ev.startTime != null ? ev.startTime : ev.scheduledStartTime));
  if (!Number.isFinite(evStart)) return { ok: false, started: false, reason: "SportyBet event has no readable start time; its identity cannot be verified from the team names alone." };
  if (evStart <= Date.now()) return { ok: false, started: true, reason: "SportyBet event has reached its scheduled start; prematch prices are locked." };
  const fixtureMs = bzTimestampMs(fixtureStart);
  if (Number.isFinite(fixtureMs) && Math.abs(evStart - fixtureMs) > 2 * 36e5) return { ok: false, started: false, reason: "SportyBet event start time does not match the selected fixture; it may be another game of the same teams." };
  return { ok: true, started: false, reason: "" };
}
/* END LOCKED INPUT */
