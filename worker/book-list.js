/* Design (owner's orders of 30 Dec 2026: "Let's use those 3 alone", "We should confirm all the lines together"): the app's list of games and the lines of one game, put together from Bangbet, SportyBet and
   Superbet (book-lines.js says which line counts). The list is Bangbet's list and SportyBet's stored one, each game once: both use the same number for a game. The list carries the lines the timer has kept of
   the last 90 minutes; a game that is opened is asked for at that moment.
   The same file stands in American football and baseball. */
import { booksMeta, booksNow, booksRead } from "./books.js"; import { joinGames, joinLines, sportyCopy } from "./book-lines.js"; import { APP, BLOCKED, SPORT, SPORT_NAME } from "./books-sport.js";
const num = (v) => (/(\d{1,12})$/.exec(String(v == null ? "" : v)) || [])[1] || "", MANY = 8, price = (o) => (Number(o && o.paid) > 1 ? Number(o.paid) : null);
/* baseball needs the bookmaker's own chance of each side: both prices of a line, without his margin */
export function withFair(markets) {
  return markets.map((m) => { const [a, b] = m.outcomes || [], x = price(a), y = price(b); if (!APP.fair || !x || !y || m.outcomes.length !== 2) return m; const sum = 1 / x + 1 / y; return Object.assign({}, m, { outcomes: m.outcomes.map((o) => Object.assign({}, o, { fair: Math.round(1e4 / o.paid / sum) / 1e4 })) }); });
}
/* one game as the page knows it. ev: SportyBet's own copy when it lists the game */
export function eventOf(g, lk, ev, copies, now) {
  const J = joinLines(copies, { home: g.home, away: g.away }, now, true), id = "sr:match:" + g.id, own = ev || {};
  return Object.assign({ eventId: id }, own, { estimateStartTime: g.at, status: own.status == null ? 0 : own.status, homeTeamId: own.homeTeamId || (g.hi ? "sr:competitor:" + g.hi : ""), homeTeamName: g.home, awayTeamId: own.awayTeamId || (g.ai ? "sr:competitor:" + g.ai : ""), awayTeamName: g.away,
    sport: own.sport || { id: "sr:sport:" + SPORT, name: SPORT_NAME, category: { name: g.cn, tournament: { id: g.t ? "sr:tournament:" + g.t : "", name: g.tn } } }, lk, src: "three-books", markets: J ? withFair(J.markets) : [], checkedAt: J ? J.at : null }, J ? { lead: J.leadName, books: J.books, confirm: J.confirm } : {});
}
const sportyOf = (sporty) => new Map((sporty || []).map((e) => [num(e.eventId), e]));
const inList = (e) => { const c = e.sport && e.sport.category || {}, t = c.tournament || {}; return Object.assign({}, e, { __tid: t.id, __tn: t.name, __tcat: c.name }); };
/* sporty: SportyBet's stored games, each with lk (the league) and checkedAt. leagueOfName: (country, name) => the league the engine plays, or null. Returns { league key: [events] } */
export async function bookEvents(bucket, sporty, leagueOfName, now) {
  const env = { BRAIN_BUCKET: bucket }, all = await booksMeta(env, now), had = sportyOf(sporty), out = {}, games = [];
  for (const g of joinGames(all, (sporty || []).map(inList), now)) { const ev = had.get(g.id), L = ev ? { key: ev.lk } : leagueOfName(g.cn, g.tn); if (L && !BLOCKED.test(g.cn + " " + g.tn)) games.push([g, L.key, ev]); }
  /* only what the timer has kept lately is read */
  const kept = new Map(), left = games.filter(([g]) => ["bangbet", "superbet"].some((n) => { const m = all[n] && all[n].games && all[n].games[g.id]; return m && now - Number(m.k) <= 90 * 6e4; }));
  await Promise.all(Array.from({ length: MANY }, async () => { while (left.length) { const id = left.shift()[0].id; kept.set(id, await booksRead(env, id, now)); } }));
  for (const [g, lk, ev] of games) (out[lk] = out[lk] || []).push(eventOf(g, lk, ev, [...(kept.get(g.id) || []), ...(ev ? [sportyCopy(ev, Number(ev.checkedAt))] : [])], now));
  return out;
}
/* a game that is opened: the bookmakers are asked now, a copy younger than a minute is good enough. ev: the game as the stored list has it; own: SportyBet's stored copy or null */
export async function bookEvent(bucket, ev, own, now, fresh, ask = (u, o) => fetch(u, Object.assign({ signal: AbortSignal.timeout(7000) }, o))) {
  const id = num(ev.eventId), copies = await booksNow({ BRAIN_BUCKET: bucket }, { fetch: ask }, id, now, fresh ? 15e3 : 6e4); if (own) copies.push(sportyCopy(own, Number(own.checkedAt)));
  const g = { id, at: Number(ev.estimateStartTime), home: ev.homeTeamName, away: ev.awayTeamName }, base = Object.assign({}, ev); for (const k of ["markets", "checkedAt", "lead", "books", "confirm"]) delete base[k];
  return eventOf(g, ev.lk, base, copies, Date.now() - now < 6e4 ? Math.max(now, Date.now()) : now);
}
