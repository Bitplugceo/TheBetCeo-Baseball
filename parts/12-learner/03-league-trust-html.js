/* PART of index.html. */
function bzFinalOf(p) {
  const n3 = (v) => (isFiniteVal(v) ? Math.round(Number(v) * 1000) / 1000 : null), hh = p.h2hEvidence;
  return { pick: p.pick !== "NO PLAY", grade: p.pick !== "NO PLAY" ? p.grade : "", side: p.side || "", line: Number(p.line), edge: n3(p.edge), p: n3(p.pSide), push: n3(p.pPush), dq: p.dq || null, reach: p.reach || null, why: String(p.reason || "").slice(0, 240),
    h2h: hh ? { status: hh.status, support: hh.support, against: hh.against, n: hh.n == null ? null : hh.n, required: hh.required } : null, form: p.formEvidence ? { status: p.formEvidence.status, text: String(p.formEvidence.text || "").slice(0, 120) } : null };
}
/* Design: A paused league is still predicted and still learnt from, so it can earn its way back. */
const BZ_TRUST_KEY = "BZ_LEAGUE_TRUST_V1";
let g_bzTrust = (() => { try { const v = JSON.parse(localStorage.getItem(BZ_TRUST_KEY) || "null"); return v && v.leagues && typeof v.leagues === "object" && !Array.isArray(v.leagues) && Date.now() - Number(v.fetchedAt || 0) < 6 * 3600000 ? v : null; } catch (_e) { return null; } })();
let g_bzTrustAt = 0, g_bzTrustP = null, g_bzTrustTries = 0, g_bzTrustT = null;
const bzTrustKnown = () => !!(g_bzTrust && g_bzTrust.leagues && typeof g_bzTrust.leagues === "object" && !Array.isArray(g_bzTrust.leagues) && !(Date.now() - Number(g_bzTrust.fetchedAt) > 6 * 3600000)); /* records older than six hours count as not loaded, also in a page that stays open */
/* Design: while the league records are missing every pick is held as NO PLAY, so they are asked for again after half a minute, not after a quarter of an hour, and what was held is predicted again as soon as they are there. */
function loadLeagueTrust(force) {
  if (g_bzTrustP) return g_bzTrustP;
  if (!force && Date.now() - g_bzTrustAt < 15 * 60000) return Promise.resolve(g_bzTrust);
  g_bzTrustAt = Date.now();
  g_bzTrustP = (async () => {
    let came = false;
    try {
      const ask = fetch(BZ_WORKER_URL + "/bz/league-trust", { cache: "no-store" }).then((r) => r.json());
      const j = await (typeof setTimeout === "function" ? Promise.race([ask, new Promise((_r, no) => setTimeout(() => no(new Error("the league records did not answer in time")), 15000))]) : ask);
      if (j && j.ok && j.leagues && typeof j.leagues === "object" && !Array.isArray(j.leagues)) { /* the learnt minimum edges come with the league records: no pick is made on the records without them */ bzTakeThresholds(j.learnt); delete j.learnt; g_bzTrust = Object.assign({}, j, { fetchedAt: Date.now() }); try { localStorage.setItem(BZ_TRUST_KEY, JSON.stringify(g_bzTrust)); } catch (_s) {} came = true; }
    } catch (e) { reportSoftFailure("league-trust", e); }
    g_bzTrustP = null;
    if (g_bzTrustT) { clearTimeout(g_bzTrustT); g_bzTrustT = null; }
    if (!bzTrustKnown()) {
      const wait = Math.min(300000, 30000 * Math.pow(2, Math.min(4, g_bzTrustTries++))); g_bzTrustAt = Date.now() - 15 * 60000 + 30000;
      if (typeof setTimeout === "function") g_bzTrustT = setTimeout(() => { g_bzTrustT = null; loadLeagueTrust(true); }, wait);
    } else { g_bzTrustTries = 0; if (came) bzTrustCame(); }
    return g_bzTrust;
  })();
  return g_bzTrustP;
}
/* a prediction waits a moment for the records instead of being held for want of them */
function bzTrustReady(ms) { return bzTrustKnown() ? Promise.resolve(true) : Promise.race([loadLeagueTrust(false).then(bzTrustKnown), new Promise((res) => setTimeout(() => res(bzTrustKnown()), ms || 8000))]); }
/* held for want of the records, or for a pause that is over: true for the text of a reason that no longer holds */
function bzHoldOver(text, league) { return bzTrustKnown() && (/LEAGUE TRUST NOT LOADED/.test(text) || /LEAGUE PAUSED by the learner/.test(text) && !bzLeaguePausedWhy(league)); }
function bzTrustCame() {
  try { document.dispatchEvent(new CustomEvent("league-trust")); } catch (_e) {}
  try { const h = window.__bzHeld; if (h && h.f && h.f === AppState.fixture && !window.BZ_SHADOW && bzHoldOver(h.why, h.lg)) { window.__bzHeld = null; runEngine(); } } catch (_e) {}
}
/* Owner 2 Jan 2027 (all engines): manual Release for a paused league. The release is
   remembered on this phone with its moment; it frees only the pause that stood then.
   A later new pause (its "since" after the release) holds again, and shadow learning
   never stopped. */
const BZ_RELEASED_KEY = "BZ_LEAGUE_RELEASED_V1";
function bzReleasedMap() { try { const v = JSON.parse(localStorage.getItem(BZ_RELEASED_KEY) || "null"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch (_e) { return {}; } }
function bzLeagueReleased(lg, since) { const at = Number(bzReleasedMap()[lg]) || 0; return at > 0 && at > (Number(since) || 0); }
function bzReleaseLeague(lg) {
  if (!lg) return;
  const m = bzReleasedMap(); m[lg] = Date.now();
  try { localStorage.setItem(BZ_RELEASED_KEY, JSON.stringify(m)); } catch (_e) {}
  try { if (typeof renderTracker === "function") renderTracker(); } catch (_e) {}
  try { bzTrustCame(); } catch (_e) {} /* what was held for the pause is predicted again */
}
if (typeof document !== "undefined" && document.addEventListener && !window.__bzReleaseHeard) {
  window.__bzReleaseHeard = true;
  document.addEventListener("click", function (e) {
    const b = e.target && e.target.closest ? e.target.closest("[data-bz-release]") : null;
    if (b) bzReleaseLeague(b.getAttribute("data-bz-release"));
  });
}
function bzLeaguePausedWhy(lg) {
  /* unknown trust is not "unpaused" (audit issue 293):
     until the learner's records have loaded (no cache, or cache older than 6h), every
     league is held as NO PLAY shadow, so a paused league can never leak a real pick
     in the window before the fetch lands. The held pick still records for the learner,
     so shadow recovery is unchanged. */
  if (!bzTrustKnown()) { loadLeagueTrust(false); return "LEAGUE TRUST NOT LOADED YET: picks are held as NO PLAY (shadow) until the learner's league records arrive, so a paused league cannot give a real pick before they load."; }
  const l = g_bzTrust.leagues[lg];
  if (!l || l.state !== "paused") return "";
  if (bzLeagueReleased(lg, l.since)) return ""; /* released by the owner: picks are back */
  return "LEAGUE PAUSED by the learner: " + l.wins + "/" + l.plays + " (" + Math.round((l.hit || 0) * 100) + "% vs " + Math.round((l.be || 0) * 100) + "% needed), " + l.score + " points. Shadow since pause: " + (l.sincePlays || 0) + " plays, " + (l.sinceScore || 0) + " points.";
}
function bzLeaguePauseGate(L, dec) {
  const why = bzLeaguePausedWhy(L && L.league);
  if (!why || !dec || !dec.p || dec.gated || dec.p.pick === "NO PLAY") return dec;
  return { p: Object.assign({}, dec.p, { pick: "NO PLAY", grade: "NaN", reason: why + (dec.p.reason ? " " + dec.p.reason : ""), blockedPick: dec.p.pick }), hh: dec.hh, gated: true, paused: why };
}
/* Design: the Config lab of basketball and ice hockey; the server counts it with the league records (worker/config-lab.js). It only shows. */
function configLabHtml(list) {
  const E = escapeHtml, pct = (x) => Math.round(Number(x) * 1000) / 10 + "%";
  return (Array.isArray(list) ? list : []).filter((c) => c && typeof c === "object").map((c) => '<div class="row"><span>' + E(String(c.key)) + '<br><span class="muted">best ' + E(String(c.best)) + " " + pct(c.bestRate) + " (n" + Number(c.bestN) + ") vs " + E(String(c.worst)) + " " + pct(c.worstRate) + " (n" + Number(c.worstN) + ')</span></span><span class="tag ' + (c.proven ? "PROVEN" : "GATHERING") + '">' + (c.proven ? "PROPOSE" : "UNPROVEN") + "</span></div>").join("") || '<div class="muted">Needs history recorded under at least two different values of the same setting, 30+ results each.</div>';
}
function leagueTrustHtml() {
  const T = g_bzTrust, E = escapeHtml;
  if (!T || !T.leagues) return '<div class="tracker-empty-note">League trust not loaded yet. The worker checks every league hourly.</div>';
  const R = Object.fromEntries(Object.entries(T.rules || {}).map(([k, v]) => [k, Number(v) || 0])), order = { paused: 0, probation: 1, trusted: 2, ok: 3, new: 4 };
  const lab = { paused: "⛔ PAUSED", probation: "🟡 PROBATION", trusted: "🟢 TRUSTED", ok: "OK", new: "NEW (learning)" };
  const rows = Object.keys(T.leagues).filter((k) => T.leagues[k] && typeof T.leagues[k] === "object" && !Array.isArray(T.leagues[k])).map((k) => Object.assign({ lg: k }, T.leagues[k])).sort((a, b) => ((order[a.state] ?? 9) - (order[b.state] ?? 9)) || ((b.plays || 0) - (a.plays || 0))).map((l) =>
    `<tr><td>${E(l.lg)}</td><td>${l.state === "paused" && bzLeagueReleased(l.lg, l.since) ? "▶️ RELEASED by you" : lab[l.state] || E(l.state)}${l.state === "paused" && !bzLeagueReleased(l.lg, l.since) ? ` <button type="button" data-bz-release="${E(l.lg)}">Release</button>` : ""}</td><td>${E(l.plays)}</td><td>${Math.round((l.hit || 0) * 100)}% vs ${Math.round((l.be || 0) * 100)}%</td><td>${E(l.score)}</td><td>${E(l.consistency || "NaN")}${l.blocks ? " (" + Math.round((l.blockScore || 0) * 100) + "% of " + E(l.blocks) + " blocks)" : ""}</td><td>${l.state === "paused" || l.state === "probation" ? E(l.sincePlays || 0) + " plays · " + E(l.sinceScore || 0) + " pts" : "—"}</td></tr>`).join("");
  const log = (Array.isArray(T.log) ? T.log.filter((e) => e && typeof e === "object") : []).slice(0, 30).map((e) => `<tr><td>${E(fmtDT(e.at))}</td><td>${E(e.lg)}</td><td>${E(e.from)} → ${E(e.to)}</td><td>${E(e.why || "")}</td></tr>`).join("");
  return `<div class="tracker-analytics-heading"><div class="tracker-analytics-title">League trust</div><div class="tracker-analytics-subtitle">Automatic. Every hour each league's last ${R.WINDOW_DAYS || 60} days of settled plays are graded. A league with ${R.MIN_JUDGE || 20}+ plays that wins less than ${Math.round((R.MIN_WIN_RATE || 0.55) * 100)}% and whose 80% confidence hit rate stays below that, or that collapses over its last ${R.RECENT || 20} plays, is PAUSED: its picks show NO PLAY but it keeps predicting in the shadow. After ${R.REGAIN_PLAYS || 15}+ shadow plays at or above that rate it goes on PROBATION (picks back on); ${R.PROBATION_PLAYS || 15} good probation plays return it to OK, losing ${R.PROBATION_LOSS || 4} points pauses it again (a win earns about 0.8 point, a loss costs 1). Consistent = 60%+ of 10-play blocks at or above that rate. You can release a paused league yourself with its Release button; it reopens at once on this phone, shadow learning continues, and a new pause can hold it again.</div></div>
  <div class="tracker-report-table-wrap"><table class="tracker-report-table"><tr><th>League</th><th>State</th><th>Plays</th><th>Hit vs needs</th><th>Score</th><th>Consistency</th><th>Shadow since pause</th></tr>${rows || '<tr><td colspan="7">No settled plays yet.</td></tr>'}</table></div>
  <div class="tracker-report-table-wrap" style="margin-top:8px"><table class="tracker-report-table"><tr><th>When</th><th>League</th><th>Change</th><th>Why</th></tr>${log || '<tr><td colspan="4">No changes yet.</td></tr>'}</table></div>`;
}
let g_bzLearnFlushAt = 0, g_bzLearnBusy = false;
async function bzLearnFlush(force) {
  if (g_bzLearnBusy || (!force && Date.now() - g_bzLearnFlushAt < 120000)) return { skipped: true };
  const q = bzLearnLoad(), rows = Object.values(q).filter((r) => r && Number(r.t) > Date.now() - 864e5);
  if (!rows.length) { if (Object.keys(q).length) localStorage.setItem(BZ_LEARN_Q, "{}"); return { sent: 0 }; }
  g_bzLearnBusy = true; g_bzLearnFlushAt = Date.now();
  try {
    const r = await fetch(BZ_WORKER_URL + "/bz/learn", { signal: AbortSignal.timeout(15000), method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rows: rows.slice(0, 400) }) });
    const j = await r.json().catch(() => null);
    if (r.ok && j && j.ok) { const cur = bzLearnLoad(), later = new Set(Array.isArray(j.later) ? j.later.map(String) : []); /* too early for the server: they are sent again another day */ rows.slice(0, 400).forEach((x) => { const k = x.id + "|" + x.mk; if (cur[k] && cur[k].at === x.at && !later.has(k)) delete cur[k]; }); localStorage.setItem(BZ_LEARN_Q, JSON.stringify(cur)); return { sent: rows.length, added: j.added, updated: j.updated, refused: j.refused }; }
    return { sent: 0, error: (j && j.error) || "HTTP " + r.status };
  } catch (e) { return { sent: 0, error: String(e && e.message || e) }; }
  finally { g_bzLearnBusy = false; }
}
window.bzLearnFlush = bzLearnFlush;
