import "./no-pin-open.mjs";
/* BZ-ENGINE-V1: the Baseball worker core (worker/espn.js + worker/legacy.js) without any network.
   ESPN answers: the real MLB scoreboard of 2 July 2026 (tests/fixtures/espn-mlb-20260702.json) plus rows built from it.
   SportyBet answer: the factsCenter pcUpcomingEvents shape the basketball and baseball workers read every day
   (tournaments -> events -> markets -> outcomes); team names and ids here are made up for the test.
   Run: node tests/bz-worker.test.mjs */
import fs from "fs"; 
const E = await import("../worker/espn.js");
const L = await import("../worker/legacy.js");
const W = (await import("../worker/bz-worker.js")).default;
const { _resetLocalGate } = await import("../worker/gate.js");
const { linesPage } = await import("../worker/lines.js");
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log("FAIL:", msg); } };
function memBucket() {
  const m = new Map(); let n = 0;
  return { m,
    async get(k) { const o = m.get(k); return o ? { etag: o.etag, text: async () => o.body } : null; },
    async put(k, body, opts) { const cur = m.get(k); if (opts && opts.onlyIf && opts.onlyIf.etagDoesNotMatch === "*" && cur) return null; if (opts && opts.onlyIf && opts.onlyIf.etagMatches && (!cur || cur.etag !== opts.onlyIf.etagMatches)) return null; const etag = "e" + (++n); m.set(k, { body: typeof body === "string" ? body : String(body), etag }); return { etag }; },
    async delete(k) { m.delete(k); },
    async list({ prefix }) { return { objects: [...m.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })), truncated: false }; } };
}
const mlb = JSON.parse(fs.readFileSync(new URL("./fixtures/espn-mlb-20260702.json", import.meta.url)));

/* 1. ESPN rows (real answer) */
const rows = E.rowsOf(mlb, "20260702"), g = rows[0];
ok(rows.length === 2 && g.id === "401815999" && g.h.n === "Colorado Rockies" && g.a.n === "Miami Marlins" && g.hs === 14 && g.as === 4 && g.ty === 2, "real MLB final parsed: Marlins 4 at Rockies 14");
ok(E.validFinal(g) && JSON.stringify(E.h1Of(g)) === "[5,4]" && g.ot === 0 && g.q.length === 9 && g.q[8][0] === 0 && g.hb === 8 && E.wholeGame(g), "nine innings add up, the home side did not bat in the ninth; first five innings 5-4");
ok(!E.validFinal(Object.assign({}, g, { done: false })) && !E.validFinal(Object.assign({}, g, { q: g.q.slice(0, 8).concat([null]) })) && !E.validFinal(Object.assign({}, g, { qt: [14, 5] })), "not final / missing inning / periods not adding up: not used");
const otRow = Object.assign({}, g, { id: "x-ot", hs: 5, as: 4, q: g.q.slice(0, 9).map((x, i) => (i < 4 ? [1, 1] : [0, 0])).concat([[1, 0]]), qt: [5, 4], ot: 1 });
ok(E.validFinal(otRow), "a final after extra innings is used and they count");

/* 2. names: SportyBet's team name -> ESPN team, never a guess */
ok(E.sameTeam("Colorado Rockies", g.h) && E.sameTeam("colorado", g.h) && E.sameTeam("COL", g.h) && !E.sameTeam("Miami Marlins", g.h), "any ESPN name of the team matches; the other team does not");
ok(E.normTeam("LA Dodgers") === "los angeles dodgers" && E.normTeam("NY Yankees") === "new york yankees" && E.normTeam("Oakland Athletics") === "athletics" && E.normTeam("St. Louis Cardinals") === "st louis cardinals", "short city names are written out and 'St.' stays Saint: " + E.normTeam("St. Louis Cardinals"));
const t = g.t;
ok(E.matchGame(rows, "Colorado Rockies", "Miami Marlins", t + 3600e3).swapped === false, "same teams within 6 h: matched");
ok(E.matchGame(rows, "Miami Marlins", "Colorado Rockies", t).swapped === true, "listed the other way round: matched, swapped");
ok(E.matchGame(rows, "Colorado Rockies", "Miami Marlins", t + 7 * 3600e3) === null, "more than 6 h apart: no match");
ok(E.matchGame(rows.concat([Object.assign({}, g, { id: "dup" })]), "Colorado Rockies", "Miami Marlins", t) === null, "two ESPN games fit: no match (never a guess)");
{ const two = [g, Object.assign({}, g, { id: "g2", t: t + 3.5 * 3600e3 })]; ok(E.matchGame(two, "Colorado Rockies", "Miami Marlins", t + 3.4 * 3600e3).g.id === "g2" && E.matchGame(two, "Colorado Rockies", "Miami Marlins", t + 60e3).g.id === g.id && E.matchGame(two, "Colorado Rockies", "Miami Marlins", t + 1.75 * 3600e3) === null, "a double-header: the nearer game, and none when it stands between both"); }
const ny = { h: { id: "10", n: "New York Yankees", loc: "New York", nm: "Yankees" }, a: { id: "21", n: "New York Mets", loc: "New York", nm: "Mets" }, t, id: "nyny" };
ok(E.matchGame([ny], "New York", "New York", t) === null && E.matchGame([ny], "New York Yankees", "New York Mets", t).g.id === "nyny", "Yankees v Mets: 'New York' alone is ambiguous, full names match");

/* 3. merge: finals kept 45 days, the schedule keeps unfinished games */
const now = t + 3 * 86400e3;
Date.now = () => now; /* the gate and the routes read the clock: the test runs 3 days after the real final */
const sched = Object.assign({}, g, { id: "401873200", t: now + 86400e3, done: false, st: "pre", hs: 0, as: 0, q: [], qt: null });
const old = Object.assign({}, g, { id: "old", t: now - 130 * 86400e3 });
const m = E.mergeRows([old], [], rows.concat([sched]), now);
ok(m.finals.length === 2 && m.finals.some((x) => x.id === g.id) && m.sched.length === 1 && m.sched[0].id === "401873200", "finals older than 45 days dropped; an unfinished game goes to the schedule");
const m2 = E.mergeRows(m.finals, m.sched, [Object.assign({}, sched, { done: true, hs: 3, as: 1, q: [[1, 0], [0, 1], [2, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], qt: [3, 1], t: now - 3600e3 })], now);
ok(m2.finals.length === 3 && m2.sched.length === 0, "when the game ends it moves from the schedule to the finals");

/* 4. the ESPN cron (no SportyBet): due jobs, fake ESPN */
const env = { BZ_BUCKET: memBucket() };
const jobs = E.espnJobs({ leagues: {} }, now);
ok(jobs.filter((j) => j.kind === "recent").length === 1 && jobs.filter((j) => j.kind === "ahead").length === 1 && jobs.filter((j) => j.kind === "backfill").every((j) => j.days.length === E.BACKFILL_PER_RUN), "first run: recent days, the next day and a backfill batch");
const asked = []; let most = 0;
const fakeEspn = async (u) => { asked.push(String(u)); const body = /mlb\/scoreboard\?dates=20260702$/.test(String(u)) ? mlb : { events: [] }; return new Response(JSON.stringify(body), { status: 200 }); };
let c1; for (let i = 0; i < 40; i++) { const k = asked.length; c1 = await E.espnCron(env, now + i * 60e3, fakeEspn); most = Math.max(most, asked.length - k); }
ok(most <= 2, "no run reads more than two days: " + most);
ok(asked.every((u) => u.startsWith(E.ESPN_BASE)) && !asked.some((u) => /sportybet/.test(u)), "the ESPN cron only calls ESPN");
ok(asked.every((u) => /baseball\/mlb\/scoreboard\?dates=\d{8}$/.test(u)), "every read is one MLB day");
const fin = await E.loadFinals(env, "mlb");
ok(fin.length === 2 && fin.some((x) => x.id === g.id), "the real final was stored: " + JSON.stringify(c1).slice(0, 200));
const st1 = await E.espnState(env);
ok(st1.leagues.mlb.recentAt >= now && E.AHEAD_DAYS >= 3 && Object.keys(st1.leagues.mlb.ahead).length === E.AHEAD_DAYS && st1.leagues.mlb.backTo, "the cron remembers what it read: " + JSON.stringify(st1));
asked.length = 0; await E.espnCron(env, now + 41 * 60e3, fakeEspn);
ok(asked.length <= 2, "later runs stay small: " + asked.length);

/* 5. the SportyBet snapshot: our leagues kept and tagged with the ESPN game, everything else counted */
const outcome = (id, desc, odds) => ({ id, desc, odds: String(odds), isActive: 1 });
const ev = (eventId, home, away, start) => ({ eventId, gameId: "1", estimateStartTime: start, status: 0, matchStatus: "", homeTeamName: home, awayTeamName: away, markets: [
  { id: "258", desc: "Total (incl. extra innings)", specifier: "total=8.5", status: 0, outcomes: [outcome("12", "Over 8.5", 1.87), outcome("13", "Under 8.5", 1.91)] },
  { id: "256", desc: "Handicap (incl. extra innings)", specifier: "hcp=-1.5", status: 0, outcomes: [outcome("1714", home + " (-1.5)", 2.6), outcome("1715", away + " (+1.5)", 1.5)] },
  { id: "251", desc: "Winner (incl. extra innings)", specifier: "", status: 0, outcomes: [outcome("4", "Home", 1.6), outcome("5", "Away", 2.4)] }] });
const upcoming = { bizCode: 10000, data: { totalNum: 3, tournaments: [
  { id: "sr:tournament:31", name: "MLB", categoryName: "USA", events: [ev("sr:match:61301", "Colorado Rockies", "Miami Marlins", now + 86400e3), ev("sr:match:61302", "Unknown Team", "Other Team", now + 86400e3)] },
  { id: "sr:tournament:9", name: "KBO League", categoryName: "Republic of Korea", events: [ev("sr:match:7", "A", "B", now + 86400e3)] },
  { id: "sr:tournament:31a", name: "MLB Spring Training", categoryName: "USA", events: [ev("sr:match:8", "C", "D", now + 86400e3)] }] } };
ok(L.leagueOfName("USA", "MLB").key === "mlb" && L.leagueOfName("USA", "MLB, Playoffs").key === "mlb" && L.leagueOfName("USA", "Major League Baseball").key === "mlb", "MLB tournaments recognised");
ok(L.leagueOfName("Republic of Korea", "KBO League") === null && L.leagueOfName("USA", "MLB Spring Training") === null && L.leagueOfName("USA", "MLB All-Star Game") === null && L.leagueOfName("USA", "NCAA") === null, "KBO, spring games, the all-star game and college are never predicted");
const snap = L.mergeUpcoming(null, upcoming, 1, now, 100);
ok(snap.pages[1].events.length === 2 && snap.other["Republic of Korea - KBO League"] === 1 && snap.other["USA - MLB Spring Training"] === 1 && snap.tids["mlb|USA - MLB"] === "sr:tournament:31", "snapshot keeps our leagues, counts the others, remembers SportyBet's tournament id");
const by = L.snapshotByLeague(snap, now);
const schedRow = Object.assign({}, g, { id: "401873300", t: now + 86400e3, done: false, st: "pre", q: [], qt: null });
const tg = L.tagEspn(by.mlb, [schedRow]);
const t1 = tg.events.find((e) => e.eventId === "sr:match:61301"), t2 = tg.events.find((e) => e.eventId === "sr:match:61302");
ok(t1.espn && t1.espn.id === "401873300" && t1.espn.home === "27" && t1.espn.away === "28" && t2.espn === null && tg.unmatched.length === 1, "SportyBet fixture tagged with its ESPN game and both ESPN team ids; an unknown fixture is left untagged");
const smp = L.sampleOf(upcoming);
ok(smp.mlb && smp.mlb.markets.length === 3 && /1714/.test(smp.mlb.markets[1].outcomes[0]), "health keeps a sample of SportyBet's market ids and outcome ids");

/* 6. legacyCron end to end with a fake SportyBet behind the gate: one request, lists written and tagged */
_resetLocalGate();
globalThis.__TN_GATE_GAP_MS = 0;
{ const ms = snap.pages[1].events[0].markets, ml = ms.find((x) => String(x.id) === "251"), rl = ms.find((x) => String(x.id) === "256"), txt = JSON.stringify(snap.pages); ok(ml.outcomes[0].fair === 0.6 && ml.outcomes[1].fair === 0.4 && Math.abs(rl.outcomes[0].fair - 0.3659) < 1e-4 && !/"odds"|"probability"/.test(txt), "the bookmaker's fair chance is kept, his prices are not: " + JSON.stringify(ml.outcomes)); }
const env2 = { BZ_BUCKET: memBucket(), TEST_LOCAL_GATE: 1 };
env2.BZ_BUCKET.m.set("bz/v1/espn/mlb/sched.json", { body: JSON.stringify([schedRow]), etag: "s" });
const realFetch = globalThis.fetch; let sb = 0;
globalThis.fetch = async (u) => { const s = String(u); if (/sportybet\.com/.test(s)) { sb++; ok(/sportId=sr%3Asport%3A3&marketId=258,276,260,261,256,251&/.test(s), "SportyBet asked for Baseball and exactly the six markets: " + s); return new Response(JSON.stringify(upcoming), { status: 200 }); } return new Response(JSON.stringify({ events: [] }), { status: 200 }); };
const res = await L.legacyCron(env2, now, null, (page) => linesPage(env2.BZ_BUCKET, page));
ok(sb === 1 && res.job === "snapshot" && res.res && res.res.ok, "one SportyBet request per cron run: " + JSON.stringify(res).slice(0, 300));
Date.now = () => now + 60e3;
const res2 = await L.legacyCron(env2, now + 60e3);
Date.now = () => now;
ok(sb === 1 && res2.job === null, "nothing due a minute later: no SportyBet request, lists re-tagged");
{ const raw = [...env2.BZ_BUCKET.m].filter((x) => x[0].startsWith("bz/v1/lines/raw/sb-")); ok(raw.length === 1 && JSON.stringify(JSON.parse(raw[0][1].body).raw) === JSON.stringify(upcoming) && !JSON.stringify(res).includes("bizCode"), "the page SportyBet answered with is put away once for the line history, and stays out of the run's log"); }
globalThis.fetch = realFetch; delete globalThis.__TN_GATE_GAP_MS;
/* the page read next is the one whose last try is the longest ago: a refused page never keeps the others waiting */
{ const st = { snap: { nPages: 3 }, tried: {} }, seq = [], M = 60e3; let tt = now; for (let i = 0; i < 6; i++) { const j = L.nextJob(st, tt, 0); seq.push(j ? j.page : 0); if (j) st.tried[j.page] = tt; tt += 10 * M; }
  ok(seq.join() === "1,2,3,1,2,3", "three pages in turn, whether SportyBet answers or refuses: " + seq.join());
  ok(L.nextJob({ snap: { nPages: 1 }, tried: { 1: now } }, now + 29 * M, 0) === null && L.nextJob({ snap: { nPages: 1 }, tried: { 1: now } }, now + 30 * M, 0).page === 1, "one page: read again after 30 minutes, not before");
  ok(L.nextJob({ v: 2, snap: { cycleAt: now, page: 2 } }, now, 0).page === 1, "a state saved before this rule starts with page 1"); }

/* 7. the page's routes */
const call = async (e, path) => { const r = await W.fetch(new Request("https://bz.local" + path), e, { waitUntil() {} }); return { status: r.status, body: await r.json() }; };
let r = await call(env2, "/sporty/bz/list?league=mlb");
ok(r.status === 200 && r.body.ok && r.body.data.tournaments.length === 1 && r.body.data.tournaments[0].key === "mlb" && r.body.data.tournaments[0].events[0].espn.id === "401873300", "list route: MLB fixtures with their ESPN game");
r = await call(env2, "/sporty/bz/event?id=sr:match:61301");
ok(r.status === 200 && r.body.data.homeTeamName === "Colorado Rockies" && r.body.data.markets.length === 3, "event route: one fixture with its markets");
r = await call(env2, "/sporty/bz/event?id=sr:match:404");
ok(r.status === 404 && r.body.error === "event_not_in_snapshot", "unknown event: 404, nothing made up");
/* history: build a small league of finals */
const fin3 = []; const mk = (id, ht, at, hs, as, day) => ({ id, t: now - day * 86400e3, d: "x", st: "post", done: true, void: false, ty: 2, ns: false, h: { id: ht, n: "T" + ht }, a: { id: at, n: "T" + at }, hs, as, q: [[hs - 2, as], [1, 0], [0, 0], [0, 0], [1, 0], [0, 0], [0, 0], [0, 0], [0, 0]], ot: 0, qt: [hs, as] });
for (let i = 0; i < 12; i++) fin3.push(mk("g" + i, i % 2 ? "27" : "5", i % 2 ? "5" : "27", 4 + i, 3, 3 + i * 3));
fin3.push(mk("x1", "28", "8", 5, 3, 5), mk("x2", "8", "28", 4, 6, 12));
fin3.sort((a, b) => a.t - b.t);
env2.BZ_BUCKET.m.set("bz/v1/espn/mlb/finals.json", { body: JSON.stringify(fin3), etag: "f3" });
r = await call(env2, "/bz/history?league=mlb&home=27&away=28&before=" + now);
ok(r.status === 200 && r.body.home.length === 5 && r.body.away.length === 2 && r.body.home[0].t > r.body.home[1].t, "history: home team's last 5 (newest first), away team's 2 stored finals");
ok(r.body.home.every((x) => x.pf + x.pa > 0 && x.pf1 != null && x.pa1 != null) && r.body.opponents["5"].length === 5 && r.body.numbers.n === fin3.length, "each game has runs for/against (whole game and first five innings); opponents' games and league numbers included");
r = await call(env2, "/bz/history?league=nba&home=1&away=2");
ok(r.status === 400, "unknown league refused");
/* h2h: stored meetings first; older seasons from ESPN (fake) */
const h2hFetch = async (u) => { const s = String(u); if (/teams\/27\/schedule\?season=/.test(s)) return new Response(JSON.stringify({ events: /season=2025/.test(s) ? [{ id: "401700001", date: new Date(now - 400 * 86400e3).toISOString(), competitions: [{ competitors: [{ team: { id: "27" } }, { team: { id: "28" } }] }] }] : [] }), { status: 200 });
  if (/summary\?event=401700001/.test(s)) return new Response(JSON.stringify({ header: { season: { type: 2 }, competitions: [{ date: new Date(now - 400 * 86400e3).toISOString(), status: { type: { name: "STATUS_FINAL", completed: true, state: "post" } }, competitors: [{ homeAway: "home", team: { id: "28", displayName: "Miami Marlins" }, score: "5", linescores: [1, 0, 2, 0, 1, 0, 1, 0].map((value) => ({ value })) }, { homeAway: "away", team: { id: "27", displayName: "Colorado Rockies" }, score: "3", linescores: [0, 2, 0, 0, 1, 0, 0, 0, 0].map((value) => ({ value })) }] }] } }), { status: 200 });
  return new Response("{}", { status: 404 }); };
env2.BZ_BUCKET.m.set("bz/v1/espn/mlb/finals.json", { body: JSON.stringify(fin3.concat([mk("m1", "28", "27", 5, 6, 40)]).sort((a, b) => a.t - b.t)), etag: "f4" });
const h = await E.headToHead(env2, E.LEAGUE_BY_KEY.mlb, "27", "28", now, h2hFetch);

ok(h.meetings.length === 2 && h.meetings[0].id === "m1" && h.meetings[1].id === "401700001" && E.validFinal(h.meetings[1]) && JSON.stringify(E.h1Of(h.meetings[1])) === "[4,3]", "head to head: the stored meeting plus an older season's meeting with its first five innings from the summary");

/* spring (ESPN season type 1) is left out of the league numbers, a team's last 5 and head to head */
{
  const pre = Object.assign(mk("p1", "27", "28", 20, 15, 2), { ty: 1 }), withPre = fin3.concat([pre]).sort((a, b) => a.t - b.t);
  const lgN = E.leagueNumbers(withPre), last = E.lastGames(withPre, "27", now, 10);
  ok(lgN.n === fin3.length && last.every((x) => x.id !== "p1") && last.length === 5, "spring game left out of league numbers and last 5, even when a wider window is asked for");
}

/* asleep without games: one look at ESPN every six hours and nothing else; a season game wakes it, a spring game does not */
{
  const { seasonStep } = await import("../worker/season.js"), keep = globalThis.fetch, H = 36e5, start = Date.UTC(2027, 0, 5, 0, 0); let urls = [], day = { events: [] }, waits = [];
  globalThis.fetch = async (u) => { urls.push(String(u)); return new Response(JSON.stringify(day), { status: 200 }); };
  const e = { BZ_BUCKET: memBucket(), CLOUDBET_API_KEY: "k", TEST_LOCAL_GATE: 1 }, tick = async (at) => { waits = []; Date.now = () => at; await W.scheduled({ scheduledTime: at }, e, { waitUntil: (p) => waits.push(p) }); await Promise.all(waits); return waits.length; };
  let ran = 0; for (let i = 0; i < 288; i++) ran += await tick(start + i * 5 * 60e3);
  ok(ran === 0 && urls.length === 4 && urls.every((u) => /espn\.com/.test(u)), "a whole day without games: four looks at ESPN, no SportyBet, no Cloudbet, no job: " + JSON.stringify([ran, urls.length]));
  const li = await call(e, "/sporty/bz/list?league=mlb"); ok(li.status === 200 && li.body.data.tournaments[0].events.length === 0, "and the app gets an empty list, no error");
  const game = (type) => { const x = JSON.parse(JSON.stringify(mlb.events[0])); x.id = "9" + type; x.season.type = type; x.date = new Date(start + 5 * 864e5).toISOString(); x.competitions[0].date = x.date; x.status.type = { name: "STATUS_SCHEDULED", state: "pre", completed: false }; x.competitions[0].status = x.status; return x; }, on = start + 2 * 864e5;
  day = { events: [game(1)] }; ok(!(await seasonStep(e, on)).awake, "a spring game wakes nothing");
  day = { events: [game(2)] }; ok(!(await seasonStep(e, on + 5 * H)).awake && (await seasonStep(e, on + 6 * H)).awake, "a season game wakes the server at the next look");
  urls = []; ok(await tick(on + 6 * H + 5 * 60e3) > 0 && urls.some((u) => !/espn\.com/.test(u)), "then the jobs and the lines run again");
  day = { events: [] }; ok((await seasonStep(e, start + 6.9 * 864e5)).awake && !(await seasonStep(e, start + 7.1 * 864e5)).awake, "two days after the last game it sleeps again");
  globalThis.fetch = keep;
}

console.log("baseball worker tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
