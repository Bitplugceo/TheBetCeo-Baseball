/* Design (owner, 2 Jan 2027, baseball only): Diana books SportyBet directly. The booking code is made
   from the SportyBet catalogue IDs of the pick (event, market, specifier, outcome), main line/market
   only, at most 50 legs. Odds are display only: they are never sent here, never decide a pick and
   are never stored. The winner market is never booked. */
import { sbGate } from "./gate.js"; import { bookNote } from "./book-log.js";

export const MAX_BOOK_SELECTIONS = 50;
export const BOOK_MARKETS = new Set(["258", "276", "260", "261", "256"]); /* played markets only; winner never */
export function cleanSelections(sels) {
  if (!Array.isArray(sels) || sels.length < 1 || sels.length > MAX_BOOK_SELECTIONS) return { error: "selections_must_be_1_to_" + MAX_BOOK_SELECTIONS };
  const out = [], seen = new Set();
  for (let i = 0; i < sels.length; i++) {
    const s = sels[i]; if (!s || typeof s !== "object" || Array.isArray(s)) return { error: "invalid_selection_at_index_" + i };
    const field = (v) => typeof v === "string" ? v.trim() : typeof v === "number" && Number.isFinite(v) ? String(v) : null;
    let eventId = field(s.eventId); const marketId = field(s.marketId), outcomeId = field(s.outcomeId), specifier = s.specifier == null ? "" : field(s.specifier);
    if (eventId === null || marketId === null || outcomeId === null || specifier === null) return { error: "selection_" + i + "_malformed" };
    if (!eventId || !marketId || !outcomeId) return { error: "selection_" + i + "_missing_required_field" };
    if (/^\d+$/.test(eventId)) eventId = "sr:match:" + eventId;
    if (!BOOK_MARKETS.has(String(Number(marketId)))) return { error: "selection_" + i + "_market_not_played" };
    if (!/^sr:match:\d{1,20}$/.test(eventId) || !/^\d{1,6}$/.test(marketId) || !/^\d{1,8}$/.test(outcomeId) || specifier.length > 80 || /[^\w=|.+\-:]/.test(specifier)) return { error: "selection_" + i + "_malformed" };
    const plain = (v) => (/^[+-]?\d+(\.\d+)?$/.test(v) ? String(Number(v)) : v), k = eventId.replace(/:0+(?=\d)/, ":") + "|" + plain(marketId); if (seen.has(k)) return { error: "selection_" + i + "_duplicate_market" }; seen.add(k);
    const sel = { eventId, marketId, outcomeId, specifier }; if (s.productId != null && String(s.productId) !== "") { if ((typeof s.productId !== "string" && typeof s.productId !== "number") || !/^[\w.\-]{1,40}$/.test(String(s.productId).trim())) return { error: "selection_" + i + "_malformed" }; sel.productId = String(s.productId).trim(); }
    out.push(sel);
  }
  return { selections: out };
}
export function bookReason(bizCode, message) {
  const m = String(message || "").toLowerCase();
  if (bizCode === 10000) return "ok"; if (bizCode === 19411 || /too many (requests|attempts)|rate.?limit|too frequent|slow down/.test(m)) return "rate_limited"; /* before the word "limit" of a stake */
  if (/login|auth|token|session/.test(m)) return "auth_required"; /* first: "invalid token" is no wrong selection */
  if (/\bevent\b.*\bend(s|ed)?\b|finished|result/.test(m))
    return "event_finished";
  if (/odds|price|change/.test(m))
    return "odds_changed";
  if (/suspend|closed|not open|inactive/.test(m))
    return "market_suspended";
  if (/stake|amount|limit|maximum|minimum/.test(m)) return "stake_limit"; if (/not exist|invalid|not found|unknown/.test(m)) return "selection_not_found";
  return "upstream_rejected";
}
const gateRefusal = (r) => ({ ok: false, status: 429, error: "rate_limited", reason: "gate_" + r.gate, message: r.reason || null, retryAt: r.retryAt || null });
/* what SportyBet said is kept, so a refusal can be explained; our own queue's no is not SportyBet's */
export async function bookSelections(env, selections) { const r = await askSporty(env, selections); if (r.bizCode != null) await bookNote(env.BZ_BUCKET, "bz/v1/book-log.json", selections, r); return r; }
async function askSporty(env, selections) {
  const r = await sbGate(env, { path: "orders/share", method: "POST", body: JSON.stringify({ selections }), kind: "book", owner: "bz", reuseMs: 0, maxWaitMs: 25e3 });
  if (r.gate === "paused" || r.gate === "limited" || r.gate === "busy" || r.gate === "cap") return gateRefusal(r);
  if (r.gate !== "ok") return { ok: false, status: 502, error: "upstream_fetch_failed", message: r.error || null };
  let data = null; try { data = JSON.parse(r.text); } catch (_e) {}
  if (!data) return { ok: false, status: 502, error: "upstream_not_json", upstreamStatus: r.status };
  const bizCode = data.bizCode != null ? Number(data.bizCode) : null, message = data.message != null ? String(data.message) : "";
  if (bizCode === 10000 && data.data && typeof data.data.shareCode === "string" && data.data.shareCode.trim()) return { ok: true, status: 200, bizCode, data: { shareCode: data.data.shareCode.trim(), shareURL: [data.data.shareURL, data.data.shareUrl].find((x) => typeof x === "string" && x) || "" } };
  if (bizCode === 10000) return { ok: false, status: 502, error: message || "missing_share_code", reason: "missing_share_code", bizCode, upstreamStatus: r.status };
  const why = bizCode === 10000 ? "missing_share_code" : bookReason(bizCode, message); if (why === "rate_limited") return { ok: false, status: 429, error: "rate_limited", reason: why, message, bizCode, upstreamStatus: r.status }; /* too many at once: the page waits, it is no refused game */
  return { ok: false, status: bizCode === 10000 ? 502 : r.status >= 200 && r.status < 300 ? 422 : 502, error: message || "upstream_error", reason: why, bizCode, upstreamStatus: r.status };
}
export async function bookingLookup(env, code) {
  const c = String(code || "").toUpperCase();
  if (!/^[A-Z0-9]{4,12}$/.test(c)) return { ok: false, status: 400, error: "bad_code", message: "code must be 4-12 letters or digits" };
  const r = await sbGate(env, { path: "orders/share/" + encodeURIComponent(c), method: "GET", kind: "book", owner: "bz", reuseMs: 0 /* a booking answer is never reused: stale odds and a stored error envelope must not be served again */, maxWaitMs: 25e3 });
  if (r.gate === "paused" || r.gate === "limited" || r.gate === "busy" || r.gate === "cap") return gateRefusal(r);
  if (r.gate !== "ok") return { ok: false, status: 502, error: "upstream_fetch_failed", message: r.error || null };
  let data = null; try { data = JSON.parse(r.text); } catch (_e) {}
  if (!data) return { ok: false, status: 502, error: "upstream_not_json", upstreamStatus: r.status };
  if (Number(data.bizCode) !== 10000) return { ok: false, status: 422, error: data.message || "upstream_error", bizCode: data.bizCode != null ? Number(data.bizCode) : null };
  return Object.assign({ ok: true, status: 200 }, data);
}
