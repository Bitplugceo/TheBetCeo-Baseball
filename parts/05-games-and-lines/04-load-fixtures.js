/* PART of index.html. */
function bzFreshRestore() {
  if (!g_bzFresh) return;
  g_bzFresh.root.querySelectorAll("[data-bz-dyn]").forEach((el) => el.remove());
  g_bzFresh.els.forEach((x) => {
    const el = x.el;
    if (x.h != null && el.innerHTML !== x.h) el.innerHTML = x.h;
    if (x.v !== undefined && el.value !== x.v) el.value = x.v;
    if (x.c !== undefined) el.checked = x.c;
    if (el.className !== x.cls) el.className = x.cls;
    if (x.st == null) el.removeAttribute("style"); else if (el.getAttribute("style") !== x.st) el.setAttribute("style", x.st);
    el.disabled = x.dis; el.hidden = x.hid;
  });
  const fs = document.getElementById("fixtureSection"); if (fs) { if (curLeague()) fs.style.display = ""; else fs.setAttribute("style", "display: none"); }
}
const BZ_LINE_IDS = Object.freeze({ ft: ["ftMarket"], h1: ["h1Market"], tth: ["tthMarket"], tta: ["ttaMarket"], hcp: ["hcpMarket"] });
const BZ_H2H_IDS = Object.freeze(["aFTH2H", "bFTH2H", "a1HH2H", "b1HH2H"]);
const BZ_ALL_LINE_INPUTS = Object.values(BZ_LINE_IDS).flat();
function clearInputs() {
  window.__bzMatchGen = (window.__bzMatchGen || 0) + 1;
  bzFreshRestore();
  ["teamAName", "teamBName"].concat(BZ_ALL_LINE_INPUTS, BZ_H2H_IDS).forEach((id) => setVal(id, "")); relabel();
  ["a", "b"].forEach((s) => PLAYER_FIELDS.forEach((f) => setVal(s + f, "")));
  ["aIntegrityTag", "bIntegrityTag"].forEach((id) => { const el = document.getElementById(id); if (el) el.textContent = ""; });
  ["aAutoTag", "bAutoTag", "h2hAutoTag", "mAutoTag"].forEach((id) => { const el = document.getElementById(id); if (el) el.removeAttribute("style"); });
  ["aIntegrityTag", "bIntegrityTag"].forEach((id) => { const el = document.getElementById(id); if (el) el.setAttribute("style", "margin-left:4px"); });
  document.querySelectorAll(".section").forEach((sec) => { if (sec.id !== "leagueSection" && sec.id !== "fixtureSection") sec.classList.add("collapsed"); });
  ["fetchStatus", "marketAutoStatus"].forEach((id) => setStatus(id, ""));
  const t = document.getElementById("results"); if (t) { t.style.display = "none"; t.innerHTML = "<tr><th>Pick</th><th>Projection</th><th>Edge</th><th>Model Grade</th><th>Prediction</th></tr>"; }
  AppState.fixture = null; AppState.h2hSets = null; AppState.lastFetch = null; AppState.sportyEvent = null; AppState.sportyEventLookupId = null; AppState.marketSnapshot = null; AppState.odds = null; AppState.hist = null; bzShowGames();
}
async function onLeagueChange() {
  setEngineAlert(false);
  clearInputs();
  AppState.fixtures = [];
  const fs = document.getElementById("fixtureSelect"); if (fs) fs.innerHTML = '<option value="">- Select match -</option>';
  document.querySelectorAll(".section").forEach((s) => { s.classList.add("collapsed"); });
  const lg = curLeague();
  const fixSec = document.getElementById("fixtureSection"); if (fixSec) fixSec.style.display = lg ? "" : "none";
  if (lg) { accordionOpen("fixtureSection"); loadFixtures(0); }
}

let g_fixtureDay = 0; let g_fixtureReq = 0;
function watDayBounds(dayOffset) { const nowW = Date.now() + 3600000; const s = Math.floor(nowW / 86400000) * 86400000 - 3600000 + dayOffset * 86400000; return [s, s + 86400000]; }
/* LOCKED INPUT loadFixtures: owner order, do not change. */
async function loadFixtures(dayOffset) {
  if (g_fixtureDay !== dayOffset && AppState.fixture) clearInputs(); /* another day: the match of the first day is not chosen any more */
  g_fixtureDay = dayOffset;
  const tb = document.getElementById("fixturesTodayBtn"), mb = document.getElementById("fixturesTomorrowBtn");
  if (tb) tb.classList.toggle("active", dayOffset === 0); if (mb) mb.classList.toggle("active", dayOffset === 1);
  const lg = curLeague(), sel = document.getElementById("fixtureSelect");
  if (!lg || !sel) return;
  const reqId = ++g_fixtureReq;
  sel.innerHTML = '<option value="">Loading fixtures…</option>';
  const [s, e] = watDayBounds(dayOffset), errs = [];
  let fixtures = [];
  try {
    const d = await sportyTT("list?league=" + encodeURIComponent(lg.key), 30000, 20000);
    fixtures = bzSportyListRows(d, lg).filter((f) => f.start >= s && f.start < e && f.start > Date.now());
  } catch (er) { errs.push("SportyBet list: " + String(er && er.message || er)); }
  if (reqId !== g_fixtureReq || curLeague() !== lg || g_fixtureDay !== dayOffset) { engineDebug("fixture list discarded (league/day changed while loading)"); return; }
  AppState.fixtures = fixtures.sort((a, b) => a.start - b.start);
  const n = AppState.fixtures.length;
  sel.innerHTML = (n ? '<option value="">- Select match -</option>' : '<option value="">No upcoming matches</option>') +
    AppState.fixtures.map((f, i) => `<option value="${i}">${fmtT(f.start)} ${escapeHtml(f.home)} vs ${escapeHtml(f.away)}${f.espnId ? "" : " (no ESPN match yet)"}</option>`).join("");
  errs.splice(0, errs.length, ...errs.map((x) => String(x).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160)));
  const msg = n ? n + " fixture(s) for " + (dayOffset ? "tomorrow" : "today") + " (WAT)." : "No upcoming fixtures for this league and day. " + errs.join("; ");
  try { BZDB.log(n ? "SUCCESS" : "WARN", "FIXTURES", msg); } catch (_e) {}
  if (!n && errs.length) { setStatusHTML('<div style="font-weight:bold;">' + escapeHtml(/snapshot_not_built|503/.test(errs.join(" ")) ? "❌ The worker has not built its Baseball list yet (it refreshes every few minutes). Try again shortly." : "❌ Match list failed to load — tap Today again.") + "</div>", "err"); addIssue(msg); }
  else setStatusHTML("", "");
}
/* END LOCKED INPUT */
/* LOCKED INPUT onFixtureSelect: owner order, do not change. */
async function onFixtureSelect() {
  const sel = document.getElementById("fixtureSelect");
  const value = String(sel && sel.value || "").trim();
  const f = value === "" ? null : AppState.fixtures[Number(value)];
  clearInputs();
  if (!f) return;
  AppState.fixture = f;
  if (f.verifiedEvent && f.verifiedEvent.ev) AppState.marketSnapshot = { ev: f.verifiedEvent.ev, id: f.verifiedEvent.id, bookEventId: f.verifiedEvent.bookEventId, checkedAt: Number(f.verifiedEvent.checkedAt || Date.now()), fixtureId: String(f.eventId || "") };
  setVal("teamAName", f.home); setVal("teamBName", f.away); relabel();
  accordionOpen("fixtureSection");
  engineDebug("Fixture selected: " + f.home + " v " + f.away + " (" + f.eventId + (f.espnId ? ", ESPN " + f.espnId : ", no ESPN match") + ")");
  fetchSpin("Match selected. Reading both teams' last 10 and H2H…");
  /* Design: lines and stats load side by side; the line of the match list is on screen at once */
  const lines = withErrorBoundary(fetchLines, "fetchLines_pickFixture")(false), load = Promise.all([lines, withErrorBoundary(fetchStats, "fetchStats_pickFixture")()])
    .catch((e) => { if (AppState.fixture === f) fetchDone("❌ Match fetch failed: " + String(e && e.message || e), true); });
  lines.then(() => bzShowPredicted(f));
  g_bzLoad = { f, load }; load.then(() => { if (g_bzLoad && g_bzLoad.load === load) g_bzLoad = null; });
  return load;
}
/* END LOCKED INPUT */
