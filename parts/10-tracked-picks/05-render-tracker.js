/* PART of index.html. */
/* Design: the Edge Lab, backup, restore and CSV of basketball, by the owner's order of 24 Dec 2026 (shared/edge-lab.js) */
function bzRestorePicks(list, deleted) {
  const have = new Map(g_tracker.picks.map((p) => [p.signature, p])), done = (p) => /^(win|loss|push|void)$/.test(String(p.resultStatus || "")); let added = 0, replaced = 0;
  list.forEach((p) => { const own = have.get(p.signature); if (BZ_KNOWN_MARKETS.indexOf(p.marketKey) < 0) return; if (!own) { p.back = Date.now(); p.synced = false; g_tracker.picks.push(p); have.set(p.signature, p); added++; } else if (!done(own) && done(p)) { Object.assign(own, p); replaced++; } });
  /* deletions of the backup come over too, except of a pick that is here now (tracked again later) */
  const gone = (Array.isArray(deleted) ? deleted : []).filter((x) => x && typeof x.sig === "string" && !have.has(x.sig));
  const out = bzDelOut().filter((x) => !have.has(x.sig)), known = new Set(out.map((x) => x.sig + "|" + x.at));
  gone.forEach((x) => { if (!known.has(x.sig + "|" + x.at)) out.push({ sig: x.sig, eventDate: Number(x.eventDate), at: Number(x.at) }); });
  if (added || replaced || gone.length) { bzDelOut(out); trackerSave(); renderTracker(); syncPicksToWorker(); }
  return { added, replaced, deleted: gone.length, saved: !(window.__bzSaveFailures > 0) };
}
EdgeLab.start({ engine: "baseball", unit: "runs", picks: () => g_tracker.picks, market: (p) => p.market || (BZ_MARKETS[p.marketKey] || {}).label || String(p.marketKey || ""), dq: bzDqOf, score: (p) => bzScoreOk(p.score) ? TableView.score(p.score) : "", line: (p, v) => (bzIsHcp(p.marketKey) ? bzPickText("hcp", p.side, v) : v),
  trust: () => (g_bzTrust && g_bzTrust.leagues) || {}, release: (lg) => bzReleaseLeague(lg), released: (lg, since) => bzLeagueReleased(lg, since), deleted: () => bzDelOut(), merge: bzRestorePicks, sync: () => pullWorkerPicks(true) });
let g_trackerRendered = [];
function bzResolveRenderedPick(idx) {
  const shown = g_trackerRendered[Number(idx)]; if (!shown) return null;
  if (g_tracker.picks.includes(shown)) return shown;
  const sig = String(shown.signature || "");
  return sig ? (g_tracker.picks.find((x) => x && x.signature === sig) || null) : null;
}
function renderTracker() {
  try { bzOnePick.changed(); bzOnePick.fresh(); } catch (_op) {}
  const body = document.getElementById("trackedPicksBody"), empty = document.getElementById("trackerEmpty"), panel = document.getElementById("trackerAnalyticsPanel"), sumEl = document.getElementById("trackerSummary");
  if (!body) return;
  const kept = document.activeElement && document.activeElement.dataset && document.activeElement.closest("#bzAutoFilterBar") ? document.activeElement.dataset.autoFilter : "";
  const archiveChanged = archiveOldTrackedPicks(Date.now()); if (archiveChanged) trackerSave();
  const all = bzQualified(), activePicks = all.filter((p) => !p.archived), archivedCount = all.length - activePicks.length;
  g_trackerRendered = all.slice();
  const r = _rec(all), pend = activePicks.filter((p) => p.nowOff !== true && String(p.resultStatus || "pending").toLowerCase() === "pending"), live = pend.filter((p) => g_liveGameStatus.has(String(p.eventId))).length;
  const voids = all.filter((p) => TableView.isVoid(p)).length;
  sumEl.innerHTML = `<span id="trackerSummaryCounts">${TableView.counts({ live, waiting: all.filter((p) => p.archived && p.nowOff !== true && String(p.resultStatus || "pending").toLowerCase() === "pending").length, pending: pend.length - live, wins: r.wins, losses: r.losses, pushes: r.pushes, voids })}</span>`;
  const fill = document.getElementById("enginePerfFill"), pctEl = document.getElementById("enginePerfPct"); if (fill) fill.style.width = (isFinite(r.winPct) ? Math.round(r.winPct) : 0) + "%"; if (pctEl) pctEl.textContent = isFinite(r.winPct) ? Math.round(r.winPct) + "%" : "NaN";
  syncTrackerModalView(); updateTrackerInsightsButton();
  if (!isTrackerPicksView()) {
    empty.style.display = "none"; panel.classList.remove("tracker-hidden"); panel.style.display = "block";
    const openSecs = new Set(Array.from(panel.querySelectorAll("details[data-section][open]")).map((d) => d.getAttribute("data-section")));
    panel.innerHTML = isTrackerReportView() ? reportHtml() : isTrackerConfigsView() ? configPageHtml() : isTrackerHealthView() ? healthHtml() : debugHtml();
    panel.querySelectorAll("details[data-section]").forEach((d) => { if (openSecs.has(d.getAttribute("data-section"))) d.open = true; });
    return;
  }
  panel.classList.add("tracker-hidden"); panel.style.display = "none"; panel.innerHTML = "";
  const _af = window.__bzAutoFilter === "mine" || window.__bzAutoFilter === "auto" ? window.__bzAutoFilter : "all";
  const _isAuto = (p) => !!(p && (p.autoPick === true || p.src));
  try {
    const bar = document.createElement("div"); bar.id = "bzAutoFilterBar"; bar.style.cssText = "display:flex;gap:6px;margin:6px 0 2px;flex-wrap:wrap;";
    [["all", "All"], ["mine", "My picks"], ["auto", "Auto"]].forEach(([v, label]) => {
      const btn = document.createElement("button"); btn.type = "button"; btn.textContent = label; btn.dataset.autoFilter = v;
      btn.style.cssText = "font-size:11px;font-weight:800;padding:3px 10px;border-radius:12px;border:1px solid var(--muted);cursor:pointer;" + (v === _af ? "background:var(--tracker-strong, #333);color:var(--panel, #fff);" : "background:transparent;color:inherit;");
      btn.onclick = () => { window.__bzAutoFilter = v; renderTracker(); };
      bar.appendChild(btn);
    });
    sumEl.appendChild(bar); if (kept) bar.querySelector('[data-auto-filter="' + kept + '"]').focus({ preventScroll: true }); /* the keyboard keeps its place */
  } catch (_bzE) {}
  /* Design (owner's order of 23 Dec 2026): a pick that turned to NO PLAY leaves the table at once. It stays saved until its game starts, so it is back when its line is playable again. */
  const shownPicks = activePicks.filter((p) => p.nowOff !== true && (_af === "all" || (_af === "auto") === _isAuto(p)));
  empty.style.display = shownPicks.length ? "none" : "block"; empty.textContent = TableView.empty(all.length, _af);
  /* Design: pending, then live, then settled; newest game first; one game's picks stay together. */
  const _part = (p) => String(p.resultStatus || "pending").toLowerCase() !== "pending" ? 2 : g_liveGameStatus.has(String(p.eventId)) ? 1 : 0;
  shownPicks.sort((a, b) => _part(a) - _part(b) || (Number(b.eventDate) || 0) - (Number(a.eventDate) || 0) || String(a.eventId).localeCompare(String(b.eventId)) || String(a.marketKey).localeCompare(String(b.marketKey)));
  /* Design: 50 picks at a time, but every open pick at once, as in basketball */
  const drawn = Math.max(window.__trackerRenderLimit || (window.__trackerRenderLimit = 50), shownPicks.filter((p) => _part(p) < 2).length + 10);
  body.innerHTML = shownPicks.slice(0, drawn).map((p) => { const i = all.indexOf(p);
    const st = String(p.resultStatus || "pending").toLowerCase(); const isLive = st === "pending" && g_liveGameStatus.has(String(p.eventId));
    const cls = st === "win" ? "track-win" : st === "loss" ? "track-loss" : st === "push" || st === "void" ? "track-push" : isLive ? "pred-noplay" : "track-pending";
    let sh;
    if (st === "pending") {
      const zombie = TableView.stale(p.eventDate), pId = "settle-" + i;
      sh = `<div class="tracker-disp-toggle" role="button" tabindex="0" data-pid="${pId}" style="font-weight:900; font-size:10px; cursor:pointer; text-decoration:underline dotted #ccc; ${zombie ? "color:#ff9800;" : ""}" title="${zombie ? "Match stale - manual check needed" : isLive ? "Live match — click to settle" : "Click to settle"}">${isLive ? bzLiveBlockHtml(p) : zombie ? "STALE" : "PENDING"}</div>
        <div id="act-${pId}" style="display:none; flex-direction:column; align-items:center; gap:2px; margin-top:-2px;"><div style="font-size:8px; font-weight:900; opacity:0.6; margin-bottom:1px; color:var(--text);">SETTLE</div>${["win", "loss", "push"].map((k) => `<button class="tracker-manual-btn tracker-settle-btn" data-manual-settle="${k}" data-idx="${i}" style="padding:0 !important; width:28px !important; min-width:28px !important; height:16px !important; min-height:16px !important; font-size:9px !important; line-height:16px !important;">${k[0].toUpperCase()}</button>`).join("")}<div class="tracker-custom-settle-btn" role="button" tabindex="0" data-idx="${i}" style="font-size:8px; text-decoration:underline; cursor:pointer; margin-top:8px; padding:8px 6px; font-weight:800; opacity:0.7;">CUSTOM</div></div>`;
    } else {
      sh = `<div class="tracker-settled-edit-btn" role="button" tabindex="0" data-idx="${i}" style="cursor:pointer;" title="Click to edit or revert">${TableView.word(p)}</div>` + TableView.scoreHtml(bzResultText(p));
    }
    return `
      <tr>
        <td>${escapeHtml(fmtDT(p.eventDate))}</td>
        <td style="font-weight:800; font-size:10px;">${escapeHtml(TableView.shown(p.league) === "NaN" ? "NaN" : TableView.shown(p.league).toUpperCase())}</td>
        <td style="font-weight:900; text-transform:uppercase;">${MatchOpen.link({ league: p.leagueKey, id: p.eventId, home: p.homeTeam, away: p.awayTeam, start: p.eventDate }, (p.homeTeam || "A") + " vs " + (p.awayTeam || "B"))}</td>
        <td style="font-weight:800;">${escapeHtml(TableView.shown(p.market))}</td>
        <td>${ escapeHtml(isFiniteVal(p.line) ? bzLineText(p.nowOff && isFiniteVal(p.nowLine) ? Object.assign({}, p, { line: p.nowLine }) : p) : p.marketKey === "win" ? (String(p.side || "").toUpperCase() === "HOME" || String(p.side || "").toUpperCase() === "AWAY" ? String(p.side).toUpperCase() : "NaN") : p.marketKey === "oe" ? "ODD/EVEN" : "NaN")}</td>
        <td style="white-space: nowrap; font-size: 11px;"><span class="tracker-delete-pick-btn" role="button" tabindex="0" data-del="${i}" style="cursor:pointer;" title="Click to permanently delete this pick">${p.nowOff ? "NO PLAY" : escapeHtml(TableView.shown(bzTableText(p)))}</span>${bzOnePick.locked(p) ? ' <span class="lock">🔒</span>' : ""}${_isAuto(p) ? ' <span class="bb-auto-badge" title="Predicted automatically by the whole-slate job" style="font-size:9px;font-weight:900;padding:1px 5px;border-radius:8px;border:1px solid currentColor;opacity:0.8;">AUTO</span>' : ""}${bzOnePick.html(p)}</td>
        <td class="conf-none">${escapeHtml(TableView.shown(p.grade) === "NaN" ? "NaN" : TableView.shown(p.grade).toUpperCase())}${DataQuality.html({ dq: bzDqOf(p) })}</td>
        <td class="${cls}"><div class="tracker-status-stack">${sh}</div></td>
      </tr>`;
  }).join("") + (shownPicks.length > drawn ? `<tr><td colspan="8" style="padding:10px; text-align:center;"><button type="button" onclick="window.__trackerRenderLimit += 50; renderTracker();" style="background:#3a404c; color:#fff; border:none; padding:8px 16px; font-weight:bold; cursor:pointer;">Load More</button></td></tr>` : "");
}
