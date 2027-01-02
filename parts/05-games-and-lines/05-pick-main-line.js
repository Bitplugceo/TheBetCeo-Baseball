/* PART of index.html. */
function bzOutcomeActive(o) { return !(o && (o.isActive === false || String(o.isActive) === "0")); }
function bzIsQuarterLine(x) { const v = Number(x) * 4, q = Math.round(v); return Number.isFinite(v) && Math.abs(v - q) < 1e-9 && q % 2 !== 0; }
function bzOutcomeSide(mk, o, ev) {
  const id = String(o && (o.id != null ? o.id : o.outcomeId != null ? o.outcomeId : "") || "").trim();
  const d = String(o && (o.desc || o.name || o.label) || "").trim().toLowerCase();
  if (bzSided(mk)) {
    if (bzIsWin(mk) && (id === "4" || id === "5")) return id === "4" ? "OVER" : "UNDER";
    if (id === "1714" || /^(home|1)\b/.test(d)) return "OVER";
    if (id === "1715" || /^(away|2)\b/.test(d)) return "UNDER";
    const dn = normName(d.replace(/\([^)]*\)/g, " ")), hn = normName(ev && ev.homeTeamName), an = normName(ev && ev.awayTeamName);
    if (dn && hn && dn === hn) return "OVER"; if (dn && an && dn === an) return "UNDER";
    return "";
  }
  if (id === "12" || /^(over|more|above)\b/.test(d)) return "OVER";
  if (id === "13" || /^(under|less|below)\b/.test(d)) return "UNDER";
  return "";
}
function bzSpecLine(mk, spec) {
  const sp = String(spec == null ? "" : spec).toLowerCase();
  if (bzIsWin(mk)) return 0.5;
  if (bzIsHcp(mk)) { const m = sp.match(/(?:^|[|;,&])hcp\s*=\s*([+-]?\d+(?:\.\d+)?)(?:[|;,&]|$)/); return m ? -Number(m[1]) + 0 : NaNv; }
  const m = sp.match(/(?:^|[|;,&])total\s*=\s*(\d+(?:\.\d+)?)(?:[|;,&]|$)/); return m ? Number(m[1]) : NaNv;
}
/* Design (owner, 2 Jan 2027): SportyBet catalogue lines only. The main line is the one the catalogue
   marks favourite (the line whose two sides stand closest to even), else the middle line. The
   catalogue IDs are the booking selection; odds are carried for display only and decide nothing.
   Open lines first; when a market has none open, its listed lines still count. Every usable line is the ladder. */
function pickMainLine(markets, mk, eventId, ev) {
  const id = BZ_MARKETS[mk] && BZ_MARKETS[mk].id; if (!id || !eventId) return null;
  const all = (Array.isArray(markets) ? markets : []).filter((m) => m && Number(m.id) === Number(id)).map((m) => {
    const line = bzSpecLine(mk, m.specifier), spec = m.specifier == null ? "" : String(m.specifier);
    if (!spec.trim() && !bzIsWin(mk) || !Number.isFinite(line) || bzIsQuarterLine(line) || (!bzIsHcp(mk) && !(line > 0))) return null;
    const outs = Array.isArray(m.outcomes) ? m.outcomes : [];
    const os = outs.filter((x) => bzOutcomeSide(mk, x, ev) === "OVER"), us = outs.filter((x) => bzOutcomeSide(mk, x, ev) === "UNDER");
    if (os.length !== 1 || us.length !== 1 || os[0].id == null || us[0].id == null) return null;
    const bk = (o) => ({ eventId: String(eventId), marketId: String(m.id), specifier: spec, outcomeId: String(o.id) });
    return { line, fav: Number(m.favourite) === 1, overOdds: Number(os[0].odds) > 1 ? Number(os[0].odds) : null, underOdds: Number(us[0].odds) > 1 ? Number(us[0].odds) : null, open: String(m.status == null ? 0 : m.status) === "0" && bzOutcomeActive(os[0]) && bzOutcomeActive(us[0]), overBook: bk(os[0]), underBook: bk(us[0]), from: m.book ? { book: String(m.book), at: Number(m.at) || null } : undefined };
  }).filter(Boolean);
  const open = all.filter((x) => x.open), rows = (open.length ? open : all).sort((a, b) => a.line - b.line);
  if (!rows.length) return null;
  const main = rows.find((x) => x.fav) || rows[Math.floor((rows.length - 1) / 2)];
  const leg = (x) => ({ line: x.line, overBook: x.overBook, underBook: x.underBook, overOdds: x.overOdds, underOdds: x.underOdds, from: x.from });
  return Object.assign(leg(main), { ladder: rows.map(leg) });
}
/* LOCKED INPUT bzLinesFromMarkets: owner order, do not change. */
function bzLinesFromMarkets(markets, eventId, ev) {
  const out = {};
  BZ_ACTIVE_MARKETS.forEach((mk) => { const x = pickMainLine(markets, mk, eventId, ev); out[mk] = bzLineBookable(x) ? x : null; }); /* winner never read */
  return out;
}
/* END LOCKED INPUT */
function bzLineBoxValue(mk, line) { return bzIsWin(mk) ? "listed" : bzIsHcp(mk) ? bzHcpText(line) : String(line); }
function bzFillLineBoxes(odds) {
  BZ_ACTIVE_MARKETS.forEach((mk) => {
    const x = odds && odds[mk]; setVal(BZ_LINE_IDS[mk][0], x ? bzLineBoxValue(mk, x.line) : "");
  });
}
/* Design: The engine never plays a whole-number line. The side is decided on the bookmaker's line, then the pick gets the half point in its own favour:
   UNDER 9 -> UNDER 9.5, OVER 9 -> OVER 8.5, a home side at -2 -> -1.5. A typed line follows the same rule. */
function bzHalfLine(line, side) { var n = Number(line); return Number.isInteger(n) ? n + (side === "OVER" ? -0.5 : 0.5) : n; }
function bzHalfLeg(x, line, rows) {
  var same = (rows || []).find(function (r) { return Math.abs(Number(r.line) - line) < 1e-6; });
  /* catalogue IDs only (owner, 2 Jan 2027): a half line SportyBet does not list has no selection, so it is no pick */
  if (!same) return { line: line, overBook: null, underBook: null, overOdds: null, underOdds: null };
  return { line: line, overBook: same.overBook, underBook: same.underBook, overOdds: same.overOdds, underOdds: same.underOdds, from: same.from };
}
/* Design: every pick stands on the bookmaker's main line (the owner's order of 22 Dec 2026: no buffer, no forced picks). Only a main line that is a whole number becomes the .5 line in
   the pick's favour, judged again by the model there; when nothing plays at the .5 line nothing is played, never the whole number. */
function bzMainLeg(o, side, decAt) {
  if (!o || typeof decAt !== "function" || (side !== "OVER" && side !== "UNDER") || !Number.isInteger(Number(o.line))) return null;
  var h = Object.assign({ ladder: o.ladder }, bzHalfLeg(o, bzHalfLine(o.line, side), o.ladder)), d = decAt(h);
  return d && d.p ? { dec: d, o: h, steps: 0 } : null;
}
