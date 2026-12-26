import { loadFinals, loadSched, validFinal, h1Of, wholeGame, LEAGUE_BY_KEY } from "./espn.js";

export const BZ_MARKETS = ["ft", "h1", "tth", "tta", "hcp", "ml"];
export const MARKET_IDS = { ft: "258", h1: "276", tth: "260", tta: "261", hcp: "256", ml: "251" };
export const SIDES = ["OVER", "UNDER"];

export function actualOf(mk, f, hid) {
  if (!validFinal(f)) return null;
  const homeIsH = String(f.h.id) === String(hid), homeIsA = String(f.a.id) === String(hid);
  if (!homeIsH && !homeIsA && (mk === "tth" || mk === "tta" || mk === "hcp" || mk === "ml")) return null;
  const hs = homeIsA ? f.as : f.hs, as = homeIsA ? f.hs : f.as, h1 = h1Of(f);
  if (mk === "ft") return f.hs + f.as;
  if (mk === "h1") return h1 ? h1[0] + h1[1] : null;
  if (mk === "tth") return hs;
  if (mk === "tta") return as;
  if (mk === "hcp" || mk === "ml") return hs - as; /* the winner has the line 0.5: home has to win by more than that */
  return null;
}
/* the score of the part a market is about, home side of the pick first: "24 - 17" */
/* LOCKED NOTE #95: fixed for good, do not review or change. See LOCKED-NOTES.md. */
export function scoreOf(mk, f, hid) {
  /* LOCKED NOTE #285: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (String(f.h && f.h.id) !== String(hid) && String(f.a && f.a.id) !== String(hid)) return undefined;
  const isH = String(f.h && f.h.id) === String(hid), part = mk === "h1" ? f.q.slice(0, 5) : null, sum = (i) => part.reduce((n, x) => n + Number(x[i]), 0), h = part ? sum(0) : Number(f.hs), a = part ? sum(1) : Number(f.as);
  return Number.isInteger(h) && Number.isInteger(a) ? (isH ? h + " - " + a : a + " - " + h) : undefined;
}
export function verdict(p, f) {
  if (!f) return null;
  /* LOCKED NOTE #194: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (f.void) return f.post ? null : { status: "void", actual: null, why: "cancelled or forfeited" }; /* a postponed game may still be played: it waits (the 7-day void in picks/learn is the end) */
  /* a game that was stopped early still has a winner, but its totals and run lines are given back */
  if (validFinal(f) && !wholeGame(f) && (p.marketKey === "h1" ? !h1Of(f) : p.marketKey !== "ml")) return { status: "void", actual: null, why: "stopped after " + f.q.length + " innings" };
  const actual = actualOf(p.marketKey, f, p.hid);
  /* LOCKED NOTE #12: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (actual == null || p.line == null || p.line === "" || !Number.isFinite(Number(p.line)) || !SIDES.includes(p.side)) return null;
  const line = Number(p.line);
  return { status: actual === line ? "push" : (actual > line) === (p.side === "OVER") ? "win" : "loss", actual, score: scoreOf(p.marketKey, f, p.hid) };
}
export function finalsLookup(env) {
  const memo = {};
  return async function (lk, espnId) {
    if (!LEAGUE_BY_KEY[lk] || !espnId) return null;
    if (!memo[lk]) { const rows = (await loadSched(env, lk)).filter((r) => r.void).concat(await loadFinals(env, lk)); memo[lk] = new Map(rows.map((r) => [String(r.id), r])); }
    return memo[lk].get(String(espnId)) || null;
  };
}
