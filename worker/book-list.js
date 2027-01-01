/* Design (owner, 1 Jan 2027): the app's list of games and the lines of one game. Lines are Bangbet's
   alone; SportyBet's stored list is a cached market-level catalogue only (which markets it lists for
   the game, and when that was read) so the page can NO PLAY a market SportyBet does not list.
   No odds, price or fair chance is sent. The list carries the Bangbet lines the timer has kept of the
   last 90 minutes; a game that is opened is asked for at that moment. */
import { booksMeta, booksNow, booksRead } from "./books.js"; import { joinGames, joinLines, catalogueOf } from "./book-lines.js"; import { BLOCKED, SPORT, SPORT_NAME } from "./books-sport.js";
const num = (v) => (/(\\d{1,12})$/.exec(String(v == null ? "" : v)) || [])[1] || "", MANY = 8;
/* one game as the page knows it. ev: SportyBet's catalogue copy when it lists the game, else null */
export function eventOf(g, lk, ev, copies, now) {
  const cat = ev ? catalogueOf(ev, Number(ev.checkedAt)) : null;
  const J = joinLines(copies, { home: g.home, away: g.away }, now, cat), id = "sr:match:" + g.id, own = ev || {};
  return Object.assign({ eventId: id }, own, { estimateStartTime: g.at, status: own.status == null ? 0 : own.status, homeTeamId: own.homeTeamId || (g.hi ? "sr:competitor:" + g.hi : ""), homeTeamName: g.home, awayTeamId: own.awayTeamId || (g.ai ? "sr:competitor:" + g.ai : ""), awayTeamName: g.away,
    sport: own.sport || { id: "sr:sport:" + SPORT, name: SPORT_NAME, category: { name: g.cn, tournament: { id: g.t ? "sr:tournament:" + g.t : "", name: g.tn } } }, lk, src: "bangbet-lines",
    markets: J ? J.markets : [], checkedAt: J ? J.at : null,
    sportyMarkets: J ? J.sportyMarkets : cat ? cat.markets : [], sportyAt: cat ? cat.at : null, sportyKnown: !!cat },
    J ? { lead: J.lead, books: J.books } : {});
}
const sportyOf = (sporty) => new Map((sporty || []).map((e) => [num(e.eventId), e]));
const inList = (e) => { const c = e.sport && e.sport.category || {}, t = c.tournament || {}; return Object.assign({}, e, { __tid: t.id, __tn: t.name, __tcat: c.name }); };
/* sporty: SportyBet's stored catalogue games, each with lk (the league) and checkedAt. leagueOfName: (country, name) => the league the engine plays, or null. Returns { league key: [events] } */
export async function bookEvents(bucket, sporty, leagueOfName, now) {
  const env = { BRAIN_BUCKET: bucket }, all = await booksMeta(env, now), had = sportyOf(sporty), out = {}, games = [];
  for (const g of joinGames(all, (sporty || []).map(inList), now)) { const ev = had.get(g.id), L = ev ? { key: ev.lk } : leagueOfName(g.cn, g.tn); if (L && !BLOCKED.test(g.cn + " " + g.tn)) games.push([g, L.key, ev]); }
  /* only what the timer has kept lately is read */
  const kept = new Map(), left = games.filter(([g]) => { const m = all.bangbet && all.bangbet.games && all.bangbet.games[g.id]; return m && now - Number(m.k) <= 90 * 6e4; });
  await Promise.all(Array.from({ length: MANY }, async () => { while (left.length) { const id = left.shift()[0].id; kept.set(id, await booksRead(env, id, now)); } }));
  for (const [g, lk, ev] of games) (out[lk] = out[lk] || []).push(eventOf(g, lk, ev || null, kept.get(g.id) || [], now));
  return out;
}
/* a game that is opened: Bangbet is asked now, a copy younger than a minute is good enough. ev: the game as the stored list has it; own: SportyBet's catalogue copy or null */
export async function bookEvent(bucket, ev, own, now, fresh, ask = (u, o) => fetch(u, Object.assign({ signal: AbortSignal.timeout(7000) }, o))) {
  const id = num(ev.eventId), copies = await booksNow({ BRAIN_BUCKET: bucket }, { fetch: ask }, id, now, fresh ? 15e3 : 6e4);
  const g = { id, at: Number(ev.estimateStartTime), home: ev.homeTeamName, away: ev.awayTeamName }, base = Object.assign({}, ev);
  for (const k of ["markets", "checkedAt", "lead", "books", "confirm", "sportyMarkets", "sportyAt", "sportyKnown"]) delete base[k];
  /* the catalogue markets ride in own.markets (ids only are read); the stored list's own copy is the fallback */
  const catEv = own || (Array.isArray(ev.sportyMarkets) ? { markets: ev.sportyMarkets.map((m) => ({ id: m })), checkedAt: ev.sportyAt } : null);
  return eventOf(g, ev.lk, catEv ? Object.assign({}, base, catEv, { markets: catEv.markets }) : null, copies, Date.now() - now < 6e4 ? Math.max(now, Date.now()) : now);
}
