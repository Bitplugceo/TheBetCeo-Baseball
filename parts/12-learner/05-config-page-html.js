/* PART of index.html. */
function debugHtml() {
  const engineLines = g_engineDebugLog.slice(0, 150).map((l) => `<li class="${_sevClass(l)}">${escapeHtml(l)}</li>`).join("");
  const netLines = g_trackerLog.concat(g_fetchLog.map((l) => l.replace(/^(\d+):(\S+) /, (_m, h, r) => "[" + (h % 12 || 12) + ":" + r + (h % 24 < 12 ? " AM] " : " PM] ")))).slice(0, 150).map((l) => `<li class="${_sevClass(l)}">${escapeHtml(l)}</li>`).join("");
  return `<div class="tracker-analytics-shell"><div class="tracker-analytics-topbar"><div class="tracker-analytics-heading"><div class="tracker-analytics-kicker">System Logs</div><div class="tracker-analytics-title">Diagnostic Stream</div><div class="tracker-analytics-subtitle">Live engine execution data and network sync events.</div></div></div>
    <div class="tracker-analytics-card"><div class="tracker-analytics-card-head"><div class="tracker-analytics-card-title">⚙️ Engine Activity</div></div><div class="tracker-analytics-card-body"><ul class="tracker-debug-log">${engineLines || '<li class="note">No engine logs currently in memory.</li>'}</ul></div></div>
    <div class="tracker-analytics-card"><div class="tracker-analytics-card-head"><div class="tracker-analytics-card-title">📡 Network & Tracker</div></div><div class="tracker-analytics-card-body"><ul class="tracker-debug-log">${netLines || '<li class="note">No tracker logs currently in memory.</li>'}</ul></div></div></div>`;
}
function healthHtml() {
  const all = bzQualified(), lgName = (curLeague() || {}).name || "", inLg = all.filter((p) => p.league === lgName && ["win", "loss"].includes(p.resultStatus)).sort((a, b) => (Number(a.settledAt) || Number(a.eventDate) || 0) - (Number(b.settledAt) || Number(b.eventDate) || 0));
  const errs = g_issues.length, warns = g_engineDebugLog.slice(0, 100).filter((l) => /soft-failure|warn/i.test(l)).length; let bytes = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); bytes += (k.length + String(localStorage.getItem(k)).length) * 2; } } catch (_e) {}
  let mh = null; if (inLg.length >= 5) { const r = _rec(inLg), r5 = _rec(inLg.slice(-5)); mh = { all: r.winPct / 100, rec: r5.winPct / 100, n: inLg.length, drift: (r5.winPct - r.winPct) / 100 }; mh.status = mh.drift < -0.15 ? "degrading" : "stable"; }
  const probs = all.filter((p) => ["win", "loss"].includes(p.resultStatus) && isFiniteVal(p.prob) && Number(p.eventDate) > 0).sort((a, b) => Number(b.eventDate) - Number(a.eventDate)).slice(0, 200); const brier = probs.length >= 20 ? mean(probs.map((p) => Math.pow(p.prob - (p.resultStatus === "win" ? 1 : 0), 2))) : NaN;
  /* picks that can not be saved or that the server refuses come before every other word */
  const noSync = window.__bzSaveFailures > 0 || window.__bzSyncFailures > 0 || window.__bzPullFailed === true, overall = noSync ? "sync problem" : mh && mh.status === "degrading" ? mh.status : errs ? "errors detected" : mh ? mh.status : "nominal", good = !noSync && !errs && !(mh && mh.status === "degrading"), at = _rec(all);
  const pf = (v) => (isFinite(v) ? (v * 100).toFixed(1) + "%" : "NaN");
  const ms = (n, v, s) => `<div class="tracker-mini-stat"><div class="name">${n}</div><div class="value">${v}</div><div class="sub">${s}</div></div>`;
  const sec = (t, m, b) => `<div class="tracker-analytics-section"><div class="tracker-analytics-section-head"><div class="tracker-analytics-section-title">${t}</div><div class="tracker-analytics-section-meta">${m}</div></div><div class="tracker-analytics-section-body">${b}</div></div>`;
  return `<div class="tracker-analytics-shell"><div class="tracker-analytics-topbar"><div class="tracker-analytics-heading"><div class="tracker-analytics-kicker">Engine Health</div><div class="tracker-analytics-title">Check Engine Light</div><div class="tracker-analytics-subtitle">Live diagnostics for the current league and overall tracker state. This is a system-status view, not a prediction-quality guarantee — pair it with the Engine Report.</div></div></div>
    <div class="tracker-summary-strip"><div class="tracker-summary-cell ${good ? "primary" : ""}"><div class="tracker-summary-label">Overall Status</div><div class="tracker-summary-value">${escapeHtml(String(overall).toUpperCase())}</div><div class="tracker-summary-sub">${lgName ? escapeHtml(lgName.toUpperCase()) : "No league selected"}</div></div><div class="tracker-summary-cell"><div class="tracker-summary-label">Recent Errors</div><div class="tracker-summary-value">${errs}</div><div class="tracker-summary-sub">${warns} warnings (last 100 log lines)</div></div><div class="tracker-summary-cell"><div class="tracker-summary-label">Storage Used</div><div class="tracker-summary-value">${(bytes / 1024).toFixed(1)} KB</div><div class="tracker-summary-sub">localStorage footprint</div></div><div class="tracker-summary-cell"><div class="tracker-summary-label">Save Failures</div><div class="tracker-summary-value">${(window.__bzSaveFailures || 0) + (window.__bzSyncFailures || 0)}</div><div class="tracker-summary-sub">In a row, on the phone or at the server</div></div></div>
    ${sec("Recent Win Rate Drift", lgName ? escapeHtml(lgName.toUpperCase()) : "NaN", mh ? `<div class="tracker-mini-stat-grid">${ms("All-Time Win Rate", pf(mh.all), mh.n + " settled picks")}${ms("Last 5 Win Rate", pf(mh.rec), "Drift: " + (mh.drift >= 0 ? "+" : "") + (mh.drift * 100).toFixed(1) + " pts")}</div>` : '<div class="tracker-empty-note">Select a league with 10+ settled picks to see drift status.</div>')}
    ${sec("Calibration Status", probs.length >= 20 ? "Last " + probs.length + " picks" : "Not yet available", isFinite(brier) ? `<div class="tracker-mini-stat-grid">${ms("Brier Score", brier.toFixed(4), "Lower is better (0 = perfect)")}${ms("Picks", probs.length, "with recorded win probability")}</div>` : '<div class="tracker-empty-note">Needs 20+ settled picks with recorded win probabilities before calibration metrics appear.</div>')}
    ${sec("Tracker Volume", "All leagues combined", `<div class="tracker-mini-stat-grid">${ms("Active Picks", all.filter(bzWaiting).length, all.length + " saved")}${ms("Settled", at.settled, at.wins + "W / " + at.losses + "L")}</div>`)}
    ${sec("Last Threshold Pass", g_bzThresh && g_bzThresh.at ? escapeHtml(fmtDT(g_bzThresh.at)) : "Never synced", `<div class="tracker-empty-note">Thresholds are re-checked every night by the Baseball worker's learner (needs 120+ settled rows with a SportyBet line in a SportyBet-listed market, in each league and market on its own, NO PLAY rows included; every value on a 0.25 grid replayed; a change must beat the current value on the newest 30% by a proven margin; auto-rollback).</div>`)}</div>`;
}
let g_bzLearn = { at: 0, status: null, err: "", busy: false };
function bzLearnRefresh(force) {
  if (g_bzLearn.busy || (!force && Date.now() - g_bzLearn.at < 60000)) return;
  g_bzLearn.busy = true;
  const get = (path) => fetch(BZ_WORKER_URL + path, { signal: AbortSignal.timeout(15000), cache: "no-store" }).then((r) => r.json()).catch(() => null);
  Promise.all([get("/bz/health"), loadWorkerThresholds().catch(() => null), loadLeagueTrust(force).catch(() => null)]).then(([st]) => {
    g_bzLearn = { at: Date.now(), status: st && st.ok ? st : null, err: st && st.ok ? "" : "worker not reachable", busy: false };
    if (isTrackerConfigsView()) renderTracker();
  });
  try { const _ba = window.engineBrain.state.at; window.engineBrain.pull(false).then(() => { if (window.engineBrain.state.at !== _ba && isTrackerConfigsView()) renderTracker(); }); } catch (_e) {}
}
function configPageHtml() {
  bzLearnRefresh(false);
  const E = escapeHtml, all = bzQualified(), at = _rec(all), st = g_bzLearn.status;
  const pend = all.filter(bzWaiting);
  const games = new Set(all.map((p) => String(p.eventId || p.signature))).size;
  const dash = (v) => (v == null || v === "" ? "NaN" : E(String(v)));
  const when = (ms) => (ms ? E(fmtDT(ms)) : "never");
  const worker = st ? "online" : g_bzLearn.at ? "not reachable" : "checking…";
  const espn = st && st.espn || {}, snap = st && st.snapshot || null;
  const finalsN = Object.values(espn).reduce((n, x) => n + (Number(x && x.finals) || 0), 0);
  const tile = (label, value, sub) => `<div class="bbg-t"><span>${label}</span><b>${value}</b>${sub ? `<i>${sub}</i>` : ""}</div>`;
  const row = (a, b) => `<div class="row"><span>${a}</span><span>${b}</span></div>`;
  /* Design: every box is closed until it is tapped, as in basketball; what was opened stays open when the page is drawn again (renderTracker) */
  const sec = (title, body) => `<details class="sec" data-section="${title.replace(/<[^>]*>|&\w+;|\(.*|[^\w ]/g, "").trim().replace(/ +/g, "-").toLowerCase()}"><summary class="sec-summary"><span class="sec-title">${title}</span><span class="sec-chevron">▾</span></summary><div class="sec-body">${body}</div></details>`;
  /* one count and one last change, from the change log below (shared/learner-honest.js) */
  const TH = g_bzThresh || {}, onNow = (TH.thresholds && TH.thresholds.leagues) || {}, honestTop = LearnerHonest.html({ live: !g_bzThresh ? null /* not read: NaN, never a nought */ : Object.keys(onNow).reduce((n, l) => n + Object.keys(onNow[l] || {}).length, 0), changes: (TH.changelog || []).map((e) => ({ what: e.action === "reset" ? "every minimum edge back to its first value (new model version)" : `minimum edge of ${e.league} ${BZ_MK_NAME[String(e.market)] || "NaN"} from ${e.from} to ${e.to}`, at: e.at, n: e.n })), parts: [["Minimum edges", "learned from settled games with a line, each league and market on its own"], LearnerHonest.brain()] });
  const glance = `<div id="bzLearnGlance">${honestTop}<div class="bbg-h">At a glance</div><div class="bbg-g">
    ${tile("Predictions saved", all.length, "qualified picks only")}
    ${tile("Settled", at.settled, "graded against the ESPN final")}
    ${tile("Waiting for results", pend.length + (pend.length === 1 ? " pick" : " picks"), "settled automatically by the worker")}
    ${tile("Distinct games", games, "")}
    ${tile("24/7 worker", E(worker), st ? "ESPN finals every 20 min, lines at the moment a game is opened" : "")}
    ${tile("ESPN finals stored", st ? finalsN : "NaN", "MLB, last 45 days")}
  </div><div class="bbg-n">Everything here runs automatically in the worker: results, settlement, the learner and league trust. Nothing needs your permission. Tap any box below to open it.</div></div>`;
  const hero = `<section class="hero"><div class="eyebrow">Baseball intelligence · team ratings</div><h2>Self-learning team model</h2>
    <p class="muted">Every final ESPN reports goes into the ratings of both teams, made anew every day from all past seasons. A prediction starts from the bookmaker's own line and moves it only as far as past games have shown our ratings to be right; a market whose picks have clearly lost money stops by itself. The learner moves each league and market's minimum edge only when it also wins out of sample.</p>
    <div class="muted"><b>Build</b> — ${st ? E(st.build || "") : "NaN"} · model ${E(BZ_MODEL_VERSION)}</div>
    <button type="button" class="alt" data-bz-learn-refresh>Refresh now</button>
    <button type="button" class="alt" data-bz-learn-copy>Copy entire Learning page</button><button type="button" class="alt" data-el="page">Download entire page (.txt)</button></section>`;
  const espnRows = Object.keys(espn).map((lg) => { const x = espn[lg] || {}; return row(E(lg), dash(x.finals) + " finals · " + dash(x.first) + " → " + dash(x.last) + " · " + dash(x.scheduled) + " scheduled"); }).join("");
  const store = sec("Results store (ESPN) &amp; SportyBet list", (espnRows || row("ESPN", st ? "nothing stored yet" : "NaN")) +
    row("SportyBet list", snap ? when(snap.at) + " · " + Object.entries(snap.upcoming || {}).map(([k, v]) => E(k) + " " + v).join(", ") : st ? "not read yet" : "NaN"));
  const pendRows = pend.slice(0, 40).map((p) => row(E((p.homeTeam || "Home") + " vs " + (p.awayTeam || "Away")), E(fmtDT(p.eventDate)) + " · " + E(p.market || ""))).join("") + (pend.length > 40 ? row("and " + (pend.length - 40) + " more", pend.length + " in all") : "");
  const settle = sec("Settlement coverage (waiting games)", pendRows || `<div class="muted">Nothing is waiting for settlement.</div>`);
  const numbers = sec("League numbers and minimum edges", `<div class="bz-learn-legacy">${configHtml()}</div>`);
  const brainSec = sec("The brain on the server", `<div class="bz-learn-legacy">${brainHtml()}</div>`);
  const learnLog = sec("Learner change log", `<div class="bz-learn-legacy">${changeLogHtml()}</div>`);
  const trustSec = sec("League trust (consistent, inconsistent, paused)", `<div class="bz-learn-legacy">${leagueTrustHtml()}</div>`);
  const cfgLab = sec("Config lab (natural experiments)", configLabHtml(g_bzTrust && g_bzTrust.config));
  const T = g_bzThresh || {}, lv = (T.thresholds && T.thresholds.leagues) || {}, learned = Object.keys(lv).flatMap((l) => Object.keys(lv[l] && typeof lv[l] === "object" ? lv[l] : {}).filter((m) => { const k = Object.keys(BZ_MARKETS).find((x) => String(BZ_MARKETS[x].id) === String(m)); return lv[l][m] && typeof lv[l][m] === "object" && !!k && effectiveEdge({ league: l }, k) === Number(lv[l][m].v); /* only what the engine itself takes */ }).map((m) => row(E(l) + " · " + (Object.prototype.hasOwnProperty.call(BZ_MK_NAME, String(m)) ? BZ_MK_NAME[String(m)] : E(m)), "minimum edge ±" + E(String(lv[l][m].v))))), held = Object.keys((g_bzTrust && g_bzTrust.leagues) || {}).filter((l) => g_bzTrust.leagues[l] && g_bzTrust.leagues[l].state === "paused");
  const live = sec("What is live now", row("Rule of the engine", engineRule.hard() ? "Hard: the meetings and the last five games must back a pick with 60%" : "Normal: both are only shown") + row("Model", E(BZ_MODEL_VERSION)) + (learned.join("") || row("Learned minimum edges", "none yet, the starting values play")) + row("Leagues on hold", held.length ? E(held.join(", ")) : "none") + `<div class="muted">Nothing waits for you. A learned value goes live by itself once it has won on older and on unseen games.</div>`);
  const wins = all.filter((p) => p.resultStatus === "win" || p.resultStatus === "loss"), lab = sec("Edge Lab (line value, records, calibration, data quality)", row("Settled picks", at.settled) + row("With a DQ badge", all.filter((p) => bzDqOf(p)).length) + row("With a win chance", wins.filter((p) => isFiniteVal(p.prob)).length) + `<button type="button" class="alt" data-el="open">Open full Edge Lab</button>`);
  const errs = g_issues.length, health = sec("Engine health (live diagnostics)", row("Status", errs ? errs + " error(s) noted" : "nominal") + row("24/7 worker", E(worker)) + row("Save failures in a row", Number(window.__bzSaveFailures) || 0) + row("Picks open / settled", pend.length + " / " + at.settled) + `<button type="button" class="alt" onclick="setTrackerModalView('health')">Open full Engine Health view</button>`);
  const safe = sec("Data safety (backup &amp; restore)", row("Picks on this device", all.length) + `<div class="muted">The backup file brings your tracked picks back on any phone. Restoring adds to what is there; it erases nothing.</div><button type="button" class="alt" data-el="backup">Back up now</button><button type="button" class="alt" data-el="restore">Restore backup</button><button type="button" class="alt" data-el="csv">Picks (CSV)</button>`);
  return `<div class="tracker-analytics-shell bz-learn">${glance}<div class="bbom">${hero}${brainSec}${live}${safe}${lab}${health}${store}${trustSec}${cfgLab}${learnLog}${numbers}${settle}</div></div>`;
}
