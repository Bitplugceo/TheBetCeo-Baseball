/* PART of index.html. */

const BZDB = (function () {
  const LOG_LIMIT = 600; let _log = []; let _isOpen = false; let _currentLogLevel = "ALL";
  const LEVELS = { BOOT: { color: "#7aa6ff" }, NET: { color: "#4ea9ff" }, FETCH: { color: "#49d45f" }, FILL: { color: "#2aff9e" }, PICK: { color: "#d4af37" }, H2H: { color: "#c678dd" }, SUCCESS: { color: "#49d45f" }, WARN: { color: "#ffcf73" }, ERROR: { color: "#ff5c61" }, INFO: { color: "#aaa" }, ENGINE: { color: "#d4af37" }, TRACKER: { color: "#4ea9ff" }, VERDICT: { color: "#49d45f" } };
  const ICONS = { BOOT: "\u2699\ufe0f", NET: "\ud83c\udf10", FETCH: "\ud83d\udce1", FILL: "\u270f\ufe0f", PICK: "\ud83d\udccc", H2H: "\ud83d\udd04", SUCCESS: "\u2705", WARN: "\u26a0\ufe0f", ERROR: "\u274c", INFO: "\u2139\ufe0f", ENGINE: "\u2699\ufe0f", TRACKER: "\ud83d\udcca", VERDICT: "\ud83c\udf96\ufe0f" };
  const esc = (s) => escapeHtml(s);
  function log(level, section, msg, data) { _log.unshift({ ts: fmtT(Date.now()).replace(/ (AM|PM)$/, ":" + String(new Date().getSeconds()).padStart(2, "0") + " $1"), level, section: section || "CORE", msg, data: data !== undefined ? data : null }); if (_log.length > LOG_LIMIT) _log = _log.slice(0, LOG_LIMIT); if (_isOpen) _render(); }
  function clear() { _log = []; _render(); }
  function toggleFilter() { const levels = ["ALL", "ERROR", "WARN"]; _currentLogLevel = levels[(levels.indexOf(_currentLogLevel) + 1) % levels.length]; _render(); }
  /* what the chosen level shows; the copy takes the same rows */
  const onScreen = (e) => _currentLogLevel === "ALL" || e.level === _currentLogLevel || e.level === "VERDICT" || (_currentLogLevel === "WARN" && e.level === "ERROR");
  function copy(btnEl) {
    const vis = _log.filter(onScreen);
    const text = vis.slice().reverse().map((e) => { let line = "[" + e.ts + "] [" + e.level + "] [" + e.section + "] " + e.msg; if (e.data !== null) { try { line += " | " + JSON.stringify(e.data); } catch (x) { line += " | " + String(e.data); } } return line; }).join("\n\n");
    const say = (w) => { if (btnEl) { btnEl.textContent = w; setTimeout(() => { btnEl.textContent = "📋 Copy Log"; }, 1500); } };
    copyText(text).then(() => say("\u2705 COPIED!"), () => say("\u26a0 NOT COPIED"));
  }
  function _render() {
    const panel = document.getElementById("afdbPanel"); if (!panel) return;
    const visibleLogs = _log.filter(onScreen);
    const logRows = visibleLogs.map((e) => {
      const def = LEVELS[e.level] || LEVELS.INFO; const icon = ICONS[e.level] || "\u2022"; let dataHtml = "";
      if (e.data !== null) { let ds; try { ds = typeof e.data === "object" ? JSON.stringify(e.data, null, 2) : String(e.data); } catch (x) { ds = String(e.data); } dataHtml = '<pre style="color:#888;font-size:9px;margin:4px 0 0 0;padding:6px;background:#070707;border-left:2px solid #222;white-space:pre-wrap;word-break:break-all;">' + esc(ds) + "</pre>"; }
      return '<div style="padding:8px;border-bottom:1px solid #151515;"><div style="display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap;"><span style="color:#555;font-size:9px;min-width:65px;flex-shrink:0;">' + esc(e.ts) + '</span><span style="color:' + def.color + ';font-size:10px;font-weight:900;min-width:75px;flex-shrink:0;">' + icon + " " + esc(e.level) + '</span><span style="color:#777;font-size:9px;min-width:80px;flex-shrink:0;">[' + esc(e.section) + ']</span><span style="color:' + def.color + ';font-size:11px;font-weight:700;flex:1;white-space:pre-wrap;">' + esc(e.msg) + "</span></div>" + dataHtml + "</div>";
    }).join("");
    const headerBtns = '<button onclick="BZDB.copy(this)" style="background:#111;border:1px solid #333;color:#49d45f;padding:6px 12px;font-size:11px;font-weight:700;cursor:pointer;border-radius:4px;">📋 Copy Log</button><button onclick="BZDB.clear()" style="background:#111;border:1px solid #333;color:#ff5c61;padding:6px 12px;font-size:11px;font-weight:700;cursor:pointer;border-radius:4px;">🗑️ Clear</button><button onclick="triggerTrackerMilitaryRaid()" style="background:#2a0608;border:1px solid #d91f26;color:#fff;padding:6px 12px;font-size:11px;font-weight:900;cursor:pointer;border-radius:4px;box-shadow:0 0 8px rgba(217,31,38,0.4);">🚨 MILITARY RAID</button><button onclick="window.openVisualReportFromDebug()" style="background:#111;border:1px solid #333;color:#d4af37;padding:6px 12px;font-size:11px;font-weight:700;cursor:pointer;border-radius:4px;">📊 Tracker Report</button><button onclick="BZDB.close()" style="background:#111;border:1px solid #555;color:#ccc;padding:6px 12px;font-size:11px;font-weight:900;cursor:pointer;border-radius:4px;">✕ Close</button>';
    const emptyMsg = _log.length ? "No entries at this level." : "No log entries yet. Run a fetch.";
    const filterLabel = `\ud83c\udfaf LEVEL: ${_currentLogLevel}`;
    const wasAt = panel.children[1] ? panel.children[1].scrollTop : 0, wasHigh = panel.children[1] ? panel.children[1].scrollHeight : 0;
    panel.innerHTML = '<div style="background:#080808;border-bottom:1px solid #222;padding:12px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;flex-shrink:0;position:relative;">' + bzUsageBadgeHtml() + '<div style="display:flex;align-items:center;gap:6px;"><button type="button" id="appNotifyBtn" title="Notifications" aria-label="Notifications" onclick="window.appNotifyPanel&&window.appNotifyPanel()" style="background:none;border:0;font-size:18px;padding:0 2px;cursor:pointer;line-height:1;">\ud83d\udd14</button><div style="color:#d4af37;font-size:14px;font-weight:900;letter-spacing:1px;">\ud83d\udd2c AUTO-FETCH DEBUG BRAIN (BZ)</div></div><div style="display:flex;gap:8px;flex-wrap:wrap;">' + headerBtns + "</div></div>" + 
      '<div style="display:flex;flex-direction:column;flex:1;overflow-y:auto;background:#0a0a0a;"><div style="flex:1;"><div style="padding:10px 12px;background:#111;color:#d4af37;font-size:11px;font-weight:900;text-transform:uppercase;position:sticky;top:0;z-index:10;border-bottom:1px solid #222;display:flex;justify-content:space-between;align-items:center;"><span>\ud83d\udce1 FETCH & ENGINE LOGS</span><button onclick="BZDB.toggleFilter()" style="background:none;border:none;color:#4ea9ff;font-size:14px;font-weight:bold;cursor:pointer;">' + filterLabel + '</button></div><div style="padding-bottom:15px;">' +
      (logRows || '<div style="color:#555;font-size:12px;text-align:center;padding:30px;font-weight:bold;">' + emptyMsg + "</div>") + "</div></div></div>";
    if (wasAt && panel.children[1]) panel.children[1].scrollTop = wasAt + Math.max(0, panel.children[1].scrollHeight - wasHigh); /* new lines come in at the top: the line that is being read stays in its place */
  }
  function open() { _isOpen = true; const ov = document.getElementById("afdbOverlay"); if (ov) { ov.style.display = "flex"; _render(); } bzUsageRefresh(); }
  function close() { _isOpen = false; const ov = document.getElementById("afdbOverlay"); if (ov) ov.style.display = "none"; }
  return { log, clear, copy, toggleFilter, open, close, get isOpen() { return _isOpen; }, get logs() { return _log; } };
})();
window.BZDB = BZDB;
window.openVisualReportFromDebug = function () { BZDB.close(); if (typeof window.__bzOpenTracker === "function") window.__bzOpenTracker(); setTrackerModalView("report"); };

let g_trackerView = "picks";
const isTrackerPicksView = () => g_trackerView === "picks", isTrackerReportView = () => g_trackerView === "report", isTrackerConfigsView = () => g_trackerView === "config", isTrackerHealthView = () => g_trackerView === "health", isTrackerDebugView = () => g_trackerView === "debug";
function syncTrackerModalView() {
  const panel = document.querySelector(".tracker-panel"); if (!panel) return;
  panel.classList.toggle("analytics-view", g_trackerView !== "picks"); panel.classList.toggle("health-view", g_trackerView === "health");
  const w = document.getElementById("trackedPicksWrap"); if (w) w.style.display = "block";
}
function updateTrackerInsightsButton() {
  const copyBtn = document.getElementById("trackerCopyDataBtn"), configBtn = document.getElementById("trackerConfigBtn"), militaryBtn = document.getElementById("trackerMilitaryRaidBtn"), titleEl = document.getElementById("trackerHeadTitle");
  if (titleEl) { if (isTrackerPicksView()) titleEl.textContent = "Tracked Picks"; else if (isTrackerReportView()) titleEl.textContent = "Engine Report"; else if (isTrackerConfigsView()) titleEl.textContent = "Self-Learning Engine"; else if (isTrackerHealthView()) titleEl.textContent = "Engine Health"; else if (isTrackerDebugView()) titleEl.textContent = "System Logs"; }
  if (militaryBtn) militaryBtn.style.display = isTrackerConfigsView() || isTrackerHealthView() ? "none" : "";
  if (copyBtn) { copyBtn.style.display = isTrackerReportView() || isTrackerConfigsView() ? "" : "none"; copyBtn.textContent = "📋"; copyBtn.title = isTrackerReportView() ? "Copy tracker report" : "Copy config data"; }
  if (configBtn) configBtn.style.display = isTrackerReportView() || isTrackerConfigsView() ? "" : "none";
}
function setTrackerModalView(v) { g_trackerView = ["picks", "report", "debug", "config", "health"].includes(v) ? v : "picks"; renderTracker(); }
const _pct = (w, l) => (w + l ? (w / (w + l)) * 100 : NaN);
const formatPctTT = (v) => (isFinite(v) ? v.toFixed(1) + "%" : "NaN");
const bzQualified = () => g_tracker.picks.filter((p) => p && !p.lean);
const bzWaiting = (p) => p.nowOff !== true && String(p.resultStatus || "pending").toLowerCase() === "pending";
function _rec(list) { const status = (p) => String(p && p.resultStatus || "pending").toLowerCase(); const w = list.filter((p) => status(p) === "win").length, l = list.filter((p) => status(p) === "loss").length, pu = list.filter((p) => status(p) === "push" && !TableView.isVoid(p)).length; return { wins: w, losses: l, pushes: pu, settled: w + l + pu, winPct: _pct(w, l) }; }
function _groupRows(list, keyFn) { const g = Object.create(null); list.forEach((p) => { const k = keyFn(p); if (k == null) return; (g[k] = g[k] || []).push(p); }); return Object.keys(g).map((k) => Object.assign({ label: k }, _rec(g[k]))).sort((a, b) => b.settled - a.settled); }
function _table(head, rows, empty, cols) { return `<div class="table-wrap tracker-report-table-wrap"><table class="tracker-analytics-table"${cols >= 9 ? ' style="min-width:760px"' : ""}><thead><tr>${head}</tr></thead><tbody>${rows || `<tr><td colspan="${cols}" class="note">${empty}</td></tr>`}</tbody></table></div>`; }
function _card(title, meta, body) { return `<div class="tracker-analytics-card"><div class="tracker-analytics-card-head"><div class="tracker-analytics-card-title">${title}</div><div class="tracker-analytics-card-meta">${meta}</div></div><div class="tracker-analytics-card-body">${body}</div></div>`; }
const _wlHead = '<th class="num">Settled</th><th class="num">Wins</th><th class="num">Losses</th><th class="num">Pushes</th><th class="rate">Win rate</th>';
const _wlRow = (r) => `<tr><td>${escapeHtml(r.label)}</td><td class="num">${r.settled}</td><td class="num">${r.wins}</td><td class="num">${r.losses}</td><td class="num">${r.pushes}</td><td class="rate">${formatPctTT(r.winPct)}</td></tr>`;
/* the tables by league and by team, and the word beside a team, as in basketball */
const _wlpHead = _wlHead.replace('<th class="num">Settled</th>', "");
const _wlpRow = (r, word) => `<tr><td>${escapeHtml(r.label)}</td><td class="num">${r.wins}</td><td class="num">${r.losses}</td><td class="num">${r.pushes}</td><td class="rate">${formatPctTT(r.winPct)}</td>${word ? `<td>${word}</td>` : ""}</tr>`;
const _teamStatus = (r) => (r.wins + r.losses < 2 ? "Building" : r.winPct >= 70 ? "Strong" : !(r.winPct > 50) ? "Watch" : "Steady");
