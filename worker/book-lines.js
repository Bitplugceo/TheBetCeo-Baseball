/* Design (owner, 1 Jan 2027): Bangbet lines only. SportyBet is a cached, market-level catalogue check:
   a market SportyBet lists for the game may be predicted on Bangbet's line; a market it does not list,
   or a stale/absent catalogue, is NO PLAY for that market only. No odds, price or fair chance is sent
   to the page or stored; Bangbet odds were read transiently in books.js to mark the main line.
   Nothing older than 90 minutes counts, and a box that only stands closed keeps its line. */
import { MARKETS, NAMES, PART_WORD } from "./books-sport.js"; import { MAX_AGE_MS, crossed } from "./books.js";
const NTH = { 1: "1st", 2: "2nd", 3: "3rd", 4: "4th", 5: "5th" };
const boxOf = (key) => key.split("|")[0], lineOf = (key) => { const s = key.split("|")[1]; return s === "" ? null : s.includes(",") ? s : Number(s); };

/* SportyBet's cached catalogue for one game: which market numbers it lists, and when that list was read.
   Market-level only: no SportyBet line, specifier price or outcome price is kept or used. */
export function catalogueOf(ev, at) {
  const markets = [...new Set((Array.isArray(ev && ev.markets) ? ev.markets : []).map((m) => String(m && m.id)).filter((id) => MARKETS[id]))];
  return { markets, at: Number(at) > 0 ? Number(at) : null, known: !!ev };
}
const group = (keys, ok = () => true) => { const out = {}; for (const k of keys || []) if (ok(k)) (out[boxOf(k)] = out[boxOf(k)] || []).push(k); return out; };
function market(copy, key, open, main, names, sporty, table) {
  const [id, part] = boxOf(key).split(":"), [ids, ln, pn, set, words] = MARKETS[id], l = lineOf(key), two = ids[0] === "12" ? ["Over", "Under"] : [names.home, names.away];
  const text = String(table[id]).replace(/\bQ\b/, part ? (NTH[part] || part + "th") + " " + PART_WORD : "").replace(/\bH\b/, names.home).replace(/\bA\b/, names.away);
  return { id, name: text, desc: text, specifier: [...Object.keys(set || {}).map((k) => k + "=" + set[k]), ...(ln ? [].concat(ln).map((k, i) => k + "=" + String(l).split(",")[i]) : []), part ? pn + "=" + part : ""].filter(Boolean).join("|"),
    status: open ? 0 : 2, favourite: main ? 1 : 0, cbMain: main, suspended: !open, book: "bangbet", at: copy.at, sporty: sporty === true,
    outcomes: ids.map((o, i) => ({ id: o, desc: words ? words[i] : two[i] || "", isActive: open ? 1 : 0 })) };
}
/* copies: the kept Bangbet copy of one game [{ book, at, lines, main, shut }]. catalogue: catalogueOf() or
   null when SportyBet's list is absent. Returns { markets, lead, at, books, sportyMarkets, sportyAt,
   sportyKnown } or null when Bangbet has no line of the last 90 minutes. */
export function joinLines(copies, names, now, catalogue = null, table = NAMES) {
  const copy = (copies || []).find((c) => c && c.book === "bangbet" && Array.isArray(c.lines) && now - c.at >= -60e3 && now - c.at <= MAX_AGE_MS);
  const sportyMarkets = catalogue && catalogue.known ? catalogue.markets : [], sportyAt = catalogue ? catalogue.at : null, sportyKnown = !!(catalogue && catalogue.known);
  if (!copy) return null;
  const first = names && names.home && names.away ? names : copy.home ? copy : {};
  if (copy.home && copy.away && crossed(copy, first)) return null; /* teams the other way round: a handicap would land on the wrong team */
  const served = (k) => Object.prototype.hasOwnProperty.call(table, boxOf(k).split(":")[0]);
  const open = group(copy.lines, served), shut = group(Object.keys(copy.shut || {}), (k) => served(k) && now - copy.shut[k] <= MAX_AGE_MS);
  const markets = [];
  for (const box of [...new Set([...Object.keys(open), ...Object.keys(shut)])].sort((a, b) => a.localeCompare(b, "en", { numeric: true }))) {
    const id = box.split(":")[0], sporty = sportyKnown && sportyMarkets.includes(id);
    if (!open[box]) { const keys = shut[box], main = keys[Math.floor((keys.length - 1) / 2)];
      for (const k of keys) markets.push(market(copy, k, false, k === main, names, sporty, table)); continue; }
    const main = copy.main && open[box].includes(copy.main[box]) ? copy.main[box] : open[box][Math.floor((open[box].length - 1) / 2)];
    for (const k of open[box]) markets.push(market(copy, k, true, k === main, names, sporty, table));
  }
  if (!markets.length) return null;
  return { markets, lead: "Bangbet", at: copy.at, sportyMarkets, sportyAt, sportyKnown,
    books: { bangbet: { at: copy.at, ageMs: Math.max(0, now - copy.at), boxes: Object.keys(open).length, leads: Object.keys(open).length } } };
}
/* the games as one list, each game once: Bangbet's list plus SportyBet's stored catalogue games (identity only). sporty: SportyBet's stored games */
export function joinGames(all, sporty, now) {
  const out = new Map(), num = (v) => (/(\d+)$/.exec(String(v == null ? "" : v)) || [])[1] || "";
  for (const e of sporty || []) { const id = num(e && e.eventId); if (!id || !(e.estimateStartTime > now)) continue; const cat = e.sport && e.sport.category || {}; out.set(id, { id, at: Number(e.estimateStartTime), home: e.homeTeamName, away: e.awayTeamName, hi: num(e.homeTeamId), ai: num(e.awayTeamId), t: num(e.__tid), tn: String(e.__tn || ""), c: num(cat.id), cn: String(e.__tcat || cat.name || ""), from: "sportybet" }); }
  const G = all && all.bangbet && all.bangbet.games || {};
  for (const id of Object.keys(G)) { const g = G[id]; if (!(g.at > now) || !g.h || !g.a) continue; const had = out.get(id), i = g.l.indexOf(" - ");
    /* the newer list knows the start; SportyBet's own words for country and league stay */
    if (had) { if (Number(g.s) > 0) had.at = g.at; had.hi = had.hi || g.hi || ""; had.ai = had.ai || g.ai || ""; had.from = "both"; continue; }
    out.set(id, { id, at: g.at, home: g.h, away: g.a, hi: g.hi || "", ai: g.ai || "", t: g.t || "", tn: i > 0 ? g.l.slice(i + 3) : g.l, c: g.c || "", cn: i > 0 ? g.l.slice(0, i) : "", from: "bangbet" }); }
  return [...out.values()].sort((a, b) => a.at - b.at || Number(a.id) - Number(b.id));
}
