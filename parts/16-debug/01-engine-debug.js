/* PART of index.html. */
/* Design: League: MLB. Markets: total runs, first five innings, each team's runs and the run line. */
"use strict";
function isFiniteVal(v) { if (typeof v === "number") return Number.isFinite(v); if (typeof v === "string") return v.trim() !== "" && Number.isFinite(Number(v)); return false; }
const BZ_BUILD = "bz-engine-v1.0-20261221";
const WORKER_URL = "https://thebetceo-baseball.dianatiaseca6.workers.dev/";
const WORKER_BASE_URL = WORKER_URL.replace(/\/+$/, "");
const BZ_CONFIG = Object.freeze({
  lastN: 5, minGames: 5, h2hMax: 5,
  minOppGames: 3, minLeagueGames: 60,
  lineRange: { ft: [4, 20], h1: [1.5, 12], tth: [0.5, 12], tta: [0.5, 12], hcp: [-6, 6], ml: [0.5, 0.5] },
  maxProbSide: 0.85,
  volatilityMult: 1.6, maxPairPicksPerDay: 5, maxPlayerPicksPerDay: 5
});
window.DATA_QUALITY_CFG = { full: "5 for each", thin: "4 (few)" };
const BZ_MARKETS = {
  ft: { id: 258, label: "Total Runs" },
  h1: { id: 276, label: "First 5 Innings" },
  tth: { id: 260, label: "Home Team Runs" },
  tta: { id: 261, label: "Away Team Runs" },
  hcp: { id: 256, label: "Run Line" },
  ml: { id: 251, label: "Winner" }
};
/* Design (owner's order of 25 December 2026): no winner market. It is never predicted, played, booked or learnt. The bookmaker's chance on the winner is still read (BZ_KNOWN_MARKETS), because the
   formula takes his expected margin from it, and a winner pick made before that day keeps its name and its result. */
/* LOCKED NOTE #3: chosen by the owner, see LOCKED-NOTES.md. */
const BZ_ACTIVE_MARKETS = Object.freeze(["ft", "h1", "tth", "tta", "hcp"]);
const BZ_KNOWN_MARKETS = Object.freeze(BZ_ACTIVE_MARKETS.concat("ml"));
const BZ_MARKET_OF_ID = Object.freeze({ 258: "ft", 276: "h1", 260: "tth", 261: "tta", 256: "hcp", 275: "h1hcp", 251: "ml" });
/* Design: the edge is how many points of win chance we see above the bookmaker's own fair chance. For an even bet 2.5 are needed; the formula asks for fewer on an underdog and for more on a
   favourite. The learner makes it larger or smaller in proportion to these. */
const BZ_BASE_EDGE = Object.freeze({ mlb: { ft: 2.5, h1: 2.5, tth: 2.5, tta: 2.5, hcp: 2.5, ml: 2.5 } });
/* how far the runs of a market swing around what is expected: says how far a line may still move under a pick */
const BZ_SWING = Object.freeze({ ft: 4.4, h1: 3.3, tth: 3.2, tta: 3.2, hcp: 4.4, ml: 4.4 });
const TRACKER_KEY = "BZ_TRACKER_V1";
const BZ_IMPORT_WORKER_PICKS = false;

const BZ_TEST_MODE = /[?&]bzTest=1\b/.test(location.search) || !!window.__BZ_NO_TRACKER;
function bzIsHcp(mk) { return String(mk || "") === "hcp"; }
/* the winner has no line; inside the engine it is the home side's margin with the line 0.5 */
function bzIsWin(mk) { return String(mk || "") === "ml"; }
function bzSided(mk) { return bzIsHcp(mk) || bzIsWin(mk); }
function bzHcpText(m) { const v = -Number(m); return (v > 0 ? "+" : "") + (Math.round(v * 100) / 100); }
/* Design: a handicap's saved line is the margin the home side has to beat; the tables show it from the home side, "-3.5" or "3.5", and the picked team's own line stands in the pick. */
function bzLineText(p) { return !p || !isFiniteVal(p.line) ? "" : bzIsWin(p.marketKey) ? "NaN" : bzIsHcp(p.marketKey) ? String(Math.round((0 - Number(p.line)) * 100) / 100 || 0) : String(p.line); }
function bzTableText(p) { const t = String(p && p.pick || ""); return p && bzSided(p.marketKey) ? t.replace(/^HOME(?=\s)/, String(p.homeTeam || "HOME").replace(/\$/g, "")).replace(/^AWAY(?=\s)/, String(p.awayTeam || "AWAY").replace(/\$/g, "")) : t; }
function bzPickText(mk, side, line) {
  if (bzIsWin(mk)) return side === "OVER" ? "HOME WIN" : "AWAY WIN";
  if (!bzIsHcp(mk)) return side + " " + line;
  return side === "OVER" ? "HOME " + bzHcpText(line) : "AWAY " + bzHcpText(-Number(line));
}
function bzSideOfPick(pick) { const m = /^(OVER|UNDER|HOME|AWAY)\b/i.exec(String(pick || "").trim()); if (!m) return ""; const s = m[1].toUpperCase(); return s === "HOME" ? "OVER" : s === "AWAY" ? "UNDER" : s; }
window.bzSideOfPick = bzSideOfPick; window.bzPickText = bzPickText;

let g_engineDebugLog = [];
const g_fetchLog = [];
const g_trackerLog = [];
function trackerDebug(msg, data) { try { g_trackerLog.unshift("[" + new Date().toLocaleTimeString("en-US") + "] " + msg + (data ? " | " + (() => { try { return String(JSON.stringify(data)); } catch (_j) { return String(data); } })().slice(0, 600) : "")); if (g_trackerLog.length > 40) g_trackerLog.length = 40; } catch (_e) {} }
function engineDebug(msg, data) { try { if (typeof BZDB !== "undefined") BZDB.log(/soft-failure/i.test(msg) ? "WARN" : /fail|crash|error|breakdown|unhandled/i.test(msg) ? "ERROR" : /miss/i.test(msg) ? "WARN" : /^Fixture|fetch/i.test(msg) ? "FETCH" : "ENGINE", "ENGINE", msg, data); } catch (_e) {} try { g_engineDebugLog.unshift("[" + new Date().toLocaleTimeString("en-US") + "] " + msg + (data ? " | " + (() => { try { return String(JSON.stringify(data)); } catch (_j) { return String(data); } })().slice(0, 600) : "")); if (g_engineDebugLog.length > 400) g_engineDebugLog.length = 400; } catch (_e) {} }
function withErrorBoundary(fn, tag) { return async function () { try { return await fn.apply(this, arguments); } catch (e) { engineDebug(tag + " crashed", { error: String(e && e.message || e) }); addIssue(tag + " failed: " + (e && e.message || e)); return undefined; } }; }
function reportSoftFailure(tag, err) { engineDebug("soft-failure " + tag, { error: String(err && err.message || err) }); }
const g_issues = [];
function addIssue(s) { try { if (typeof BZDB !== "undefined") BZDB.log("ERROR", "ISSUE", String(s).replace(/<[^>]*>/g, "").slice(0, 300)); } catch (_e) {} s = String(s).replace(/<[^>]*>/g, "").replace(/\s+/g, " ").slice(0, 300); setEngineAlert(true); if (g_issues[0] && g_issues[0].endsWith("] " + s)) return; g_issues.unshift("[" + new Date().toLocaleTimeString("en-US") + "] " + s); if (g_issues.length > 60) g_issues.length = 60; }
function setEngineAlert(on) { on = !!on || window.__bzSaveFailures > 0; /* picks that can not be saved keep the alarm on, also at a new match */ try { document.body.classList.toggle("engine-alert", !!on); const b = document.getElementById("headerErrorBtn"); if (b) { b.classList.toggle("active", !!on); b.style.display = ""; b.style.opacity = on ? "1" : ""; b.style.pointerEvents = on ? "auto" : ""; b.style.visibility = on ? "visible" : "hidden"; } } catch (_e) {} }
function escapeHtml(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

const NaNv = Number.NaN;
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaNv);
const sd = (a) => { if (a.length < 2) return NaNv; const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) * (x - m), 0) / (a.length - 1)); };
const fmt1 = (v) => (isFiniteVal(v) ? Number(v).toFixed(1) : "NaN");
const fmtPct = (v) => (isFiniteVal(v) ? (v * 100).toFixed(1) + "%" : "NaN");
function erf(x) { const s = x < 0 ? -1 : 1; x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return s * y; }
const normCdf = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
function parseSeries(id) {
  const el = document.getElementById(id); if (!el) return [];
  const raw = String(el.value || "").trim(); if (!raw) return [];
  /* an empty place between commas is a missing game: it keeps its place, so the two sides of a meeting stay paired by position */
  const parts = raw.split(/[,;]/);
  while (parts.length && parts[parts.length - 1].trim() === "") parts.pop();
  return parts.flatMap((part) => { const toks = part.trim().split(/\s+/).filter((x) => x !== ""); return toks.length ? toks.map((x) => (/^\d+$/.test(x) ? Number(x) : NaNv)) : [NaNv]; });
}
function seriesValid(arr) { return arr.every((x) => Number.isSafeInteger(x) && x >= 0); }
const BZ_LEAGUE_LIST = Object.freeze([{ key: "mlb", name: "USA - MLB" }]);
const BZ_LEAGUES = {};
BZ_LEAGUE_LIST.forEach((l) => { BZ_LEAGUES[l.key] = { key: l.key, name: l.name, tids: [] }; });
function normLeagueName(n) { return String(n == null ? "" : n).normalize("NFKC").replace(/\s+/g, " ").trim(); }
function leagueKeyOf(name) {
  const s = normLeagueName(name), low = s.toLowerCase();
  const hit = BZ_LEAGUE_LIST.find((l) => l.key === low || l.name.toLowerCase() === low);
  return hit ? hit.key : low.replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}
function curLeague() { const v = (document.getElementById("leagueSelect") || {}).value || ""; return BZ_LEAGUES[v] || null; }
const g_bzNumbers = {};
/* LOCKED INPUT leagueStats: owner order, do not change. */
function leagueStats(lg) {
  const k = lg && (lg.key || leagueKeyOf(lg.name || lg)), N = k && g_bzNumbers[k];
  return N && Number(N.n) > 0 ? N : null;
}
/* END LOCKED INPUT */
