/* PART of index.html. */
function bzSyncBodyScrollLock() {
  const anyOpen = !!document.querySelector(".tracker-modal.open, #trackerExportChooser.open");
  const locked = document.body.classList.contains("tracker-open");
  if (anyOpen && !locked) { g_scrollLockY = window.pageYOffset || document.documentElement.scrollTop || 0; document.body.style.top = (-g_scrollLockY) + "px"; document.body.classList.add("tracker-open"); }
  else if (!anyOpen && locked) { document.body.classList.remove("tracker-open"); document.body.style.top = ""; window.scrollTo(0, g_scrollLockY); }
}
function closeTrackerExportChooser() { const modal = document.getElementById("trackerExportChooser"); if (modal) { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); } bzSyncBodyScrollLock(); }

function boot() {
  makeSectionsCollapsible();
  loadWorkerThresholds();
  loadLeagueTrust(true); setInterval(() => loadLeagueTrust(false), 20 * 60000);
  document.querySelectorAll(".section").forEach((s) => { s.classList.add("collapsed"); });
  const ls = document.getElementById("leagueSelect"); ls.value = "";
  ls.addEventListener("change", onLeagueChange);
  document.getElementById("fixtureSection").style.display = "none";
  openSection("leagueSection");
  document.getElementById("fixturesTodayBtn").addEventListener("click", () => loadFixtures(0));
  document.getElementById("fixturesTomorrowBtn").addEventListener("click", () => loadFixtures(1));
  document.getElementById("fixtureSelect").addEventListener("change", onFixtureSelect);
  ["teamAName", "teamBName"].forEach((id) => document.getElementById(id).addEventListener("input", () => {
    const bound = bzBoundNames();
    if (bound && (normName(document.getElementById("teamAName").value) !== bound[0] || normName(document.getElementById("teamBName").value) !== bound[1])) {
      const hadStats = !!(AppState.lastFetch || g_bzFetchBound);
      bzInvalidateMatchup();
      if (hadStats) fetchDone("⚠️ Team name changed after the history fetch: fetched stats, H2H, market lines and model state were cleared. Fetch stats again.", true);
    }
    relabel();
  }));
  document.getElementById("fetchBtn").addEventListener("click", () => fetchStats());
  document.getElementById("runBtn").addEventListener("click", () => { try { bzRunPressed().catch((e) => addIssue("Run failed: " + String(e && e.message || e))); } catch (e) { addIssue("runEngine crashed: " + e.message); engineDebug("runEngine crash", { e: e.stack }); } });
  document.getElementById("clearBtn").addEventListener("click", () => { ls.value = ""; ls.dispatchEvent(new Event("change")); bzFreshRestore(); setEngineAlert(false); g_issues.length = 0; });
  document.getElementById("inputsCopyBtn").addEventListener("click", () => { const o = {}; document.querySelectorAll(".wrapper input").forEach((el) => { if (el.id) o[el.id] = el.type === "checkbox" ? el.checked : el.value; }); o.league = ls.value; const b = document.getElementById("inputsCopyBtn"), said = (ok) => { const old = b.dataset.label || (b.dataset.label = b.textContent); b.textContent = ok ? "✅" : "❌"; setTimeout(() => { b.textContent = old; }, 1800); }; copyText(JSON.stringify(o)).then(() => said(true), () => said(false)); });
  bzFreshCapture();
  trackerLoad();
  setInterval(() => { if (archiveOldTrackedPicks(Date.now())) { trackerSave(); renderTracker(); } }, 60000);
  setTimeout(() => { autoSettle(true).catch((e) => reportSoftFailure("startup-settle", e)); }, 4000);
  const modal = document.getElementById("trackerModal");
  let opener = null;
  const openT = () => { opener = document.activeElement; g_trackerView = "picks"; renderTracker(); modal.classList.add("open"); modal.setAttribute("aria-hidden", "false"); try { document.getElementById("trackerCloseBtn").focus({ preventScroll: true }); } catch (_f) {} bzSyncBodyScrollLock(); pullWorkerPicks().then(() => autoSettle(true)); scheduleLiveClockPoll(0); };
  const closeT = () => { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); bzSyncBodyScrollLock(); const from = opener, goBack = () => { try { if (from && document.contains(from) && (document.activeElement === document.body || modal.contains(document.activeElement)) && !modal.classList.contains("open")) from.focus({ preventScroll: true }); } catch (_f) {} }; opener = null; goBack(); setTimeout(goBack, 200); /* the page behind comes back a moment later */ };
  document.getElementById("trackerToggleBtn").addEventListener("click", openT);
  document.getElementById("trackerCloseBtn").addEventListener("click", closeT);
  window.__bzOpenTracker = openT;
  const _th = document.getElementById("trackerHeadTitle"); if (_th) _th.addEventListener("click", () => { if (!isTrackerPicksView()) setTrackerModalView("picks"); });
  const toggleView = (v) => setTrackerModalView(g_trackerView === v ? "picks" : v);
  document.getElementById("trackerConfigBtn").addEventListener("click", () => toggleView("config"));
  const raidBtn = document.getElementById("trackerMilitaryRaidBtn");
  let raidTap = 0; raidBtn.addEventListener("click", () => { clearTimeout(raidTap); raidTap = setTimeout(() => triggerTrackerMilitaryRaid(), 300); }); /* a double tap is not a raid */
  raidBtn.addEventListener("dblclick", (e) => { e.stopImmediatePropagation(); clearTimeout(raidTap); setTrackerModalView(g_trackerView === "debug" ? "report" : "debug"); });
  window.triggerTrackerMilitaryRaid = triggerTrackerMilitaryRaid;
  document.getElementById("trackerCopyDataBtn").addEventListener("click", () => {
    if (g_trackerView === "config") {
      copyText(configText()).then(() => { const b = document.getElementById("trackerCopyDataBtn"); if (b) { const old = b.dataset.label || (b.dataset.label = b.textContent); b.textContent = "✓"; clearTimeout(b.back); b.back = setTimeout(() => { b.textContent = old; }, 1400); } }).catch(e => alert(e.message || "Copy failed."));
    } else openTrackerExportChooser();
  });
  document.getElementById("trackerExportCloseBtn").addEventListener("click", closeTrackerExportChooser);
  document.getElementById("trackerExportChooser").addEventListener("click", (e) => { if (e.target.id === "trackerExportChooser") closeTrackerExportChooser(); });
  document.getElementById("trackerExportCopyBtn").addEventListener("click", () => {
    const status = document.getElementById("trackerExportStatus"), btn = document.getElementById("trackerExportCopyBtn");
    if (btn) { btn.disabled = true; btn.textContent = "Copying…"; }
    copyText(trackerText()).then(() => { if (status) status.textContent = "Copied the complete export, including every tracked pick."; }).catch(e => { if (status) status.textContent = (e && e.message) || "Copy failed. Use Save as .txt instead."; }).finally(() => { if (btn) { btn.disabled = false; btn.textContent = "Copy all text"; } });
  });
  document.getElementById("trackerExportSaveBtn").addEventListener("click", () => { try { saveTrackerTextFile(); const status = document.getElementById("trackerExportStatus"); if (status) status.textContent = "TXT export requested. On iPhone, check Safari Downloads or choose Save to Files if prompted."; } catch (e) { const status = document.getElementById("trackerExportStatus"); if (status) status.textContent = "Could not create TXT file: " + (e.message || e); } });
  let delIdx = -1; const conf = document.getElementById("trackerDeleteConfirm");
  document.getElementById("trackedPicksBody").addEventListener("click", (e) => {
    const t = e.target.closest("[data-pid],[data-manual-settle],.tracker-custom-settle-btn,.tracker-settled-edit-btn,[data-del]"); if (!t) return;
    if (t.classList.contains("tracker-disp-toggle")) { const act = document.getElementById("act-" + t.dataset.pid); if (act) { act.style.display = "flex"; t.style.display = "none"; } return; }
    const p = bzResolveRenderedPick(t.dataset.idx);
    if (t.dataset.manualSettle && p) { delete p.awaitFinal; delete p.soFar; delete p.settledBy; p.resultStatus = t.dataset.manualSettle; p.settledAt = Date.now(); p.manual = true; p.synced = false; trackerSave(); renderTracker(); syncPicksToWorker(); return; }
    if ((t.classList.contains("tracker-custom-settle-btn") || t.classList.contains("tracker-settled-edit-btn")) && p) { openManualSettle(p); return; }
    if (t.dataset.del != null) { delIdx = Number(t.dataset.del); document.getElementById("trackerDeleteConfirmText").textContent = "Delete this tracked pick?"; conf.classList.add("open"); conf.setAttribute("aria-hidden", "false"); }
  });
  document.getElementById("trackerDeleteCancelBtn").addEventListener("click", () => { conf.classList.remove("open"); conf.setAttribute("aria-hidden", "true"); });
  document.getElementById("trackerDeleteOkBtn").addEventListener("click", () => { if (delIdx >= 0) { const victim = bzResolveRenderedPick(delIdx), j = victim ? g_tracker.picks.indexOf(victim) : -1; if (j >= 0) { g_tracker.picks.splice(j, 1); trackerSave(); bzNoteDeleted(victim); } renderTracker(); } conf.classList.remove("open"); conf.setAttribute("aria-hidden", "true"); });
  renderTracker();
  setInterval(() => { if (document.hidden) return; pullWorkerPicks().then(() => autoSettle()); pullSavedPredictions(false); }, 5 * 60000); TableView.asking(() => { renderTracker(); if (window.__rvRepaint) window.__rvRepaint(); }); pullWorkerPicks().then(() => window.__bzPullFailed ? TableView.answered(false) : TableView.answeredAfter(true, autoSettle())); pullSavedPredictions(true);
  scheduleLiveClockPoll(0);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && g_tracker.picks.some((p) => p.resultStatus === "pending")) scheduleLiveClockPoll(0); });
  window.__BETCEO_ENGINE_BOOT_SEEN = true;
  window.TT = { clearInputs, runEngine, fetchStats, fetchLines, loadFixtures, AppState, BZ_LEAGUES, BZ_CONFIG, computeModel, g_tracker: () => g_tracker, pullWorkerPicks, g_liveGameStatus, pollLiveGameClocks, renderTracker, triggerTrackerMilitaryRaid };
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

