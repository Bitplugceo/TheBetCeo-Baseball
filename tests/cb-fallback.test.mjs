/* BZ-CB-FALLBACK-V1: Cloudbet Baseball lines written as SportyBet events at all times, SportyBet never waited for
   (worker/cb-fallback.js + worker/legacy.js), without any network.
   Cloudbet answers: test-made in the shape Cloudbet answers with (tests/fixtures/cloudbet-mlb.json; no baseball was on sale when this
   was written). Every line in it is unopened; the opened cases below copy it and open lines.
   Sportradar day list: the sport_matches shape the tennis worker reads every day; the Baseball games in it are
   test-made.
   Run: node tests/cb-fallback.test.mjs */
import fs from "fs";
const C = await import("../worker/cb-fallback.js");
const L = await import("../worker/legacy.js");
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log("FAIL:", msg); } };
const fx = JSON.parse(fs.readFileSync(new URL("./fixtures/cloudbet-mlb.json", import.meta.url)));
const ev = fx.event, KICK = Date.parse("2026-07-04T01:10:00Z");
const clone = (x) => JSON.parse(JSON.stringify(x));
const byId = (ms, id) => ms.filter((m) => m.id === id);

/* 1. Cloudbet -> SportyBet markets, lines not opened */
let ms = C.sbMarketsFromCloudbet(ev, false, { home: "Los Angeles Dodgers", away: "San Diego Padres" });
ok(byId(ms, "258").length > 0 && byId(ms, "276").length > 0 && byId(ms, "260").length === 1 && byId(ms, "261").length === 1 && byId(ms, "256").length > 0 && byId(ms, "251").length === 1, "all six SportyBet markets come out: 258, 276, 260, 261, 256, 251");
ok(ms.every((m) => ["258", "276", "260", "261", "256", "251"].includes(m.id)), "single innings and the handicap of the first five are never taken");
const t0 = byId(ms, "258")[0];
ok(t0.specifier === "total=9" && t0.favourite === 1 && byId(ms, "258").slice(1).every((m) => m.favourite === 0), "Cloudbet's first-listed (main) total 9 is marked favourite");
ok(t0.outcomes[0].id === "12" && t0.outcomes[1].id === "13" && t0.outcomes.every((o) => o.isActive === 0) && t0.status === 2, "a line Cloudbet has not opened keeps its line and outcome ids");
ok(byId(ms, "260")[0].specifier === "total=4.5" && byId(ms, "261")[0].specifier === "total=3.5" && /^Los Angeles Dodgers/.test(byId(ms, "260")[0].desc), "team totals: home 4.5 -> 260, away 3.5 -> 261");
const h0 = byId(ms, "256")[0];
ok(h0.specifier === "hcp=-1.5" && h0.outcomes[0].id === "1714" && h0.outcomes[1].id === "1715" && h0.outcomes[0].desc === "Home (-1.5)" && h0.outcomes[1].desc === "Away (+1.5)", "handicap: Cloudbet home -1.5 -> SportyBet hcp=-1.5, 1714 / 1715");
{ const w = byId(ms, "251")[0]; ok(w.specifier === "" && w.outcomes[0].id === "4" && w.outcomes[1].id === "5", "winner: outcomes 4 / 5 and no line: " + JSON.stringify(w)); }
ok(byId(ms, "276")[0].specifier === "total=4.5", "first five innings 4.5 -> 276");

/* 2. teams listed the other way round by Sportradar */
const sw = C.sbMarketsFromCloudbet(ev, true, { home: "San Diego Padres", away: "Los Angeles Dodgers" });
ok(byId(sw, "260")[0].specifier === "total=3.5" && byId(sw, "261")[0].specifier === "total=4.5", "swapped: Cloudbet's home team total goes to SportyBet's away market");
ok(byId(sw, "256")[0].specifier === "hcp=1.5" && byId(sw, "256")[0].outcomes[0].desc === "Home (+1.5)", "swapped: the handicap changes sign (SportyBet's home is Cloudbet's away)");

/* 3. opened lines (test-made on the real ladder): prices only pick the main line and are never written */
const priced = clone(ev);
const sub = priced.markets["baseball.run_line"].submarkets["period=ot&period=ft"].selections;
sub[0].status = sub[1].status = "SELECTION_ENABLED"; sub[0].price = 2.6; sub[1].price = 1.5;
const tt = priced.markets["baseball.totals"].submarkets["period=ot&period=ft"].selections; tt[0].status = "SELECTION_ENABLED"; tt[0].price = 1.9;
const wl = priced.markets["baseball.moneyline"].submarkets["period=ot&period=ft"].selections; wl.forEach((x, i) => { x.status = "SELECTION_ENABLED"; x.price = i ? 2.4 : 1.6; });
const pm = C.sbMarketsFromCloudbet(priced, false, { home: "Los Angeles Dodgers", away: "San Diego Padres" });
const ph = byId(pm, "256")[0];
ok(ph.status === 0 && ph.outcomes[0].isActive === 1 && ph.outcomes[1].isActive === 1, "both sides open: status 0");
ok(Math.abs(ph.outcomes[0].fair - 1.5 / 4.1) < 1e-4 && byId(pm, "251")[0].outcomes[0].fair === 0.6 && byId(pm, "251")[0].outcomes[1].fair === 0.4, "his fair chance of both sides, his margin taken out: " + JSON.stringify([ph.outcomes, byId(pm, "251")[0].outcomes]));
const pswap = byId(C.sbMarketsFromCloudbet(priced, true, { home: "NE", away: "KC" }), "256")[0];
ok(pswap.status === 0 && pswap.specifier === "hcp=1.5", "swapped: the open handicap changes sign");
{ const w = C.sbMarketsFromCloudbet(priced, true, { home: "SD", away: "LAD" }), x = byId(w, "251")[0]; ok(x.outcomes[0].id === "4" && x.outcomes[0].fair === 0.4 && Math.abs(pswap.outcomes[0].fair - 2.6 / 4.1) < 1e-4, "swapped: the chances change sides too: " + JSON.stringify([x.outcomes, pswap.outcomes])); }
ok(!/odds|price|probability/i.test(JSON.stringify([pm, ms, sw])), "no price is written anywhere");
ok(byId(pm, "258")[0].status === 2 && byId(pm, "258")[0].outcomes[0].isActive === 1 && byId(pm, "258")[0].outcomes[1].isActive === 0, "one side open: the line stays listed");
{ const b = clone(ev), s = b.markets["baseball.totals"].submarkets["period=ot&period=ft"].selections, at = {};
  s.forEach((x) => { const k = /total=([\d.]+)/.exec(x.params)[1]; (at[k] = at[k] || []).push(x); });
  const ks = Object.keys(at).filter((k) => at[k].length === 2); at[ks[0]].forEach((x, i) => { x.status = "SELECTION_ENABLED"; x.price = i ? 2.4 : 1.5; }); at[ks[1]].forEach((x) => { x.status = "SELECTION_ENABLED"; x.price = 1.91; });
  const m = byId(C.sbMarketsFromCloudbet(b, false, { home: "KC", away: "NE" }), "258").filter((x) => x.favourite === 1);
  ok(m.length === 1 && m[0].specifier === "total=" + ks[1], "the most balanced line is the main one (" + JSON.stringify(ks.slice(0, 2)) + ")"); }

/* 4. names and pairing */
ok(C.cbNames(ev.home).has("los angeles dodgers") && C.cbNames(ev.home).size > 0 && C.cbNames({ name: "SD Padres", key: "cd8f-san-diego-padres" }).has("san diego padres"), "Cloudbet team: short name and the full name in its key");
ok(C.cbNames({ name: "Arizona Diamondbacks", key: "cd6c-arizona-diamondbacksacks" }).has("arizona diamondbacks"), "a damaged key still leaves the short name");
const LAD = { n: "Los Angeles Dodgers", m: "Dodgers", id: "sr:competitor:4422" }, SDP = { n: "San Diego Padres", m: "Padres", id: "sr:competitor:4424" };
const NYY = { n: "New York Yankees", m: "Yankees", id: "g" }, NYM = { n: "New York Mets", m: "Mets", id: "j" };
const srGames = [{ id: 71516172, uts: KICK / 1000, cat: "USA", tn: "MLB", tid: "sr:tournament:109", h: LAD, a: SDP }, { id: 1, uts: KICK / 1000, cat: "USA", tn: "MLB", tid: "sr:tournament:109", h: NYY, a: NYM }];
const p1 = C.srPair(srGames, ev, KICK);
ok(p1 && p1.g.id === 71516172 && p1.swapped === false, "LA Dodgers v SD Padres -> sr:match:71516172 (SportyBet's id)");
const p2 = C.srPair(srGames, { home: ev.away, away: ev.home }, KICK);
ok(p2 && p2.g.id === 71516172 && p2.swapped === true, "listed the other way round: paired, swapped");
ok(C.srPair(srGames, ev, KICK + 4 * 3600e3) === null, "more than 3 h apart: no pair");
ok(C.srPair(srGames.concat([Object.assign({}, srGames[0], { id: 9 })]), ev, KICK) === null, "two equal candidates: no pair (never a guess)");
const jets = { home: { name: "NY Mets", key: "cd8e-new-york-mets" }, away: { name: "NY Yankees", key: "cd8d-new-york-yankees" } };
const pj = C.srPair(srGames, jets, KICK);
ok(pj && pj.g.id === 1 && pj.swapped === true, "NY Mets v NY Yankees: Mets are Sportradar's away team -> swapped, not straight");
ok(C.nameSim("new york mets", "new york yankees") < 0.75 && C.nameSim("st louis", "st louis cardinals") >= 0.75, "name similarity: city alone is weak, full short name is strong");

/* 5. the supplement */
const comp = fx.competition;
const evFor = (id) => (String(id) === "37629614" ? priced : null);
let calls = [];
const deps = (over) => Object.assign({
  cbGet: async (p) => { calls.push(p); if (p === "/competitions/" + C.CB_COMPS.mlb) return { body: comp }; const m = /^\/events\/(\d+)$/.exec(p); const b = m && evFor(m[1]); return b ? { body: b } : { error: "cloudbet_http_404" }; },
  srDay: async () => srGames, leagueOf: L.leagueOfName,
}, over || {});
const NOW = Date.parse("2026-07-03T08:30:00Z");
let sup = await C.buildSupplement(null, deps(), NOW);
const g1 = sup.events.find((e) => e.cbId === "37629614");
ok(g1 && g1.eventId === "sr:match:71516172" && g1.homeTeamName === "Los Angeles Dodgers" && g1.homeTeamId === "sr:competitor:4422" && g1.lk === "mlb" && g1.src === "cloudbet", "LAD v SD comes out as SportyBet's sr:match:71516172 with Sportradar's team ids");
ok(g1.estimateStartTime === KICK && g1.markets.some((m) => m.id === "256" && m.status === 0), "start time and the open handicap are carried");
ok(sup.skipped.outright === 1 && sup.skipped.noSportradar === 1, "the outright is left out; PHI v NYM has no Sportradar game here -> left out (could not be booked)");
ok(calls.filter((p) => p.startsWith("/events/")).length === 1, "only paired games are read for markets");
calls = [];
const sup2 = await C.buildSupplement(sup, deps(), NOW + 5 * 60e3);
ok(calls.filter((p) => p.startsWith("/events/")).length === 0 && sup2.events.length === 1, "re-read only after 20 minutes; the pair is remembered");
calls = [];
const sup3 = await C.buildSupplement(sup, deps(), NOW + 25 * 60e3);
ok(sup3.events.length === 1 && calls.filter((p) => p.startsWith("/events/")).length === 1, "after 20 minutes the game's lines are read again");
const sup4 = await C.buildSupplement(null, deps(), KICK + 60e3);
ok(sup4.events.length === 0 && sup4.skipped.started >= 1, "started games are left out");
const spring = await C.buildSupplement(null, deps({ srDay: async () => [Object.assign({}, srGames[0], { tn: "MLB Spring Training" })] }), NOW);
ok(spring.events.length === 0 && spring.skipped.league === 1, "a game Sportradar files under another competition (spring) is left out");
const down = await C.buildSupplement(sup, deps({ cbGet: async () => ({ error: "cloudbet_http_503" }) }), NOW + 30 * 60e3);
ok(down.events.length === 1 && down.errors.length >= 1, "Cloudbet down: the last supplement's games are kept, the error is reported");

/* 6. lists: Cloudbet's games always; SportyBet's copy only for what Cloudbet does not list */
const mk = [{ id: "258", specifier: "total=9.5", status: 0, favourite: 1, outcomes: [{ id: "12" }, { id: "13" }] }];
const snapEv = { eventId: "sr:match:1", estimateStartTime: KICK + 3600e3, homeTeamName: "A", awayTeamName: "B", lk: "mlb", markets: mk, checkedAt: NOW };
const merged = C.withSupplement([snapEv], sup, "mlb", NOW);
ok(merged.length === 2 && merged[0].eventId === "sr:match:71516172" && merged[0].srPair === undefined && merged[0].readAt === undefined, "list = snapshot games + Cloudbet games, by start time, internal fields dropped");
const same = (o) => C.withSupplement([Object.assign({}, snapEv, { eventId: "sr:match:71516172" }, o)], sup, "mlb", NOW);
ok(same({}).length === 1 && same({})[0].src === "cloudbet", "a game both list: Cloudbet's lines, also beside a SportyBet copy of just now");
{ const own = sup.events[0].markets.map((m) => m.id), odd = { id: "999", specifier: "total=1", status: 0, outcomes: [{ id: "12" }, { id: "13" }] }, two = [Object.assign({}, sup.events[0].markets[0], { specifier: "total=1" }), odd];
  const a = same({ markets: two })[0].markets, b = same({ markets: two, checkedAt: NOW - C.SB_FRESH_MS - 1 })[0].markets;
  ok(a.length === own.length + 1 && a[a.length - 1].id === "999" && !a.slice(0, -1).some((m) => m.specifier === "total=1"), "a market only SportyBet lists is added while its copy is fresh; Cloudbet's own markets stay as they are");
  ok(b.length === own.length && sup.events[0].markets.length === own.length, "an old copy adds nothing, and the stored list is not changed"); }
ok(same({ checkedAt: NOW - C.SB_FRESH_MS - 1 }).length === 1 && same({ checkedAt: NOW - C.SB_FRESH_MS - 1 })[0].src === "cloudbet", "an old SportyBet copy: Cloudbet's lines at once");
ok(same({ markets: [] })[0].src === "cloudbet" && same({ checkedAt: undefined })[0].src === "cloudbet", "a SportyBet copy without markets or read time: Cloudbet's lines");
ok(C.withSupplement([], sup, "mlb", NOW).length === 1, "no SportyBet list at all: Cloudbet's games are still there");
ok(C.withSupplement([], sup, "kbo", NOW).length === 0 && C.withSupplement([], sup, "mlb", KICK + 1).length === 0, "other league / started: not added");
{ const raw = [["8.5", 1.5, 2.5], ["9.5", 1.9, 1.92]].map(([l, a, b]) => ({ id: "258", specifier: "total=" + l, outcomes: [{ id: "12", odds: String(a), probability: "0.5" }, { id: "13", odds: String(b) }] }));
  const x = L.linesOnly(raw);
  ok(x[1].favourite === 1 && x[0].favourite === 0 && !/odds|probability/.test(JSON.stringify(x)) && L.linesOnly(x)[1].favourite === 1, "SportyBet's prices only mark the main line and are dropped");
  const by = L.snapshotByLeague({ v: 2, pages: { 1: { at: NOW, events: [Object.assign({}, snapEv, { markets: raw })] } } }, NOW).mlb[0];
  ok(by.markets[1].favourite === 1 && !/odds/.test(JSON.stringify(by)), "an older stored snapshot loses its prices when it is read"); }

/* 7. snapshot age and the cron step */
ok(C.snapshotAgeMs(null, NOW) === Infinity && C.snapshotAgeMs({ at: NOW - 60e3, pages: { 1: { at: NOW - 120e3 } } }, NOW) === 120e3, "snapshot age = its oldest page");
function memBucket() { const m = new Map(); return { m, async get(k) { const o = m.get(k); return o ? { text: async () => o } : null; }, async put(k, b) { m.set(k, b); return {}; }, async delete(k) { m.delete(k); }, async list() { return { objects: [] }; } }; }
const env = { BZ_BUCKET: memBucket() };
const nokey = await C.cbStep(env, NOW, null, L.leagueOfName);
ok(nokey.keyed === false && !nokey.changed && !("stale" in nokey), "no CLOUDBET_API_KEY: nothing is built (and /bz/health says keyed:false)");
{ const keyed = { BZ_BUCKET: memBucket(), CLOUDBET_API_KEY: "test" }, real = globalThis.fetch; let n = 0;
  globalThis.fetch = async (u) => { n++; const p = new URL(String(u)); const b = p.pathname.endsWith(C.CB_COMPS.mlb) ? comp : /\/events\//.test(p.pathname) ? evFor(p.pathname.split("/").pop()) : p.hostname.includes("sportradar") ? { doc: [{ data: { sport: { realcategories: [] } } }] } : { events: [] }; return new Response(JSON.stringify(b || {}), { status: b ? 200 : 404 }); };
  try {
    const fresh = await C.cbStep(keyed, NOW, { at: NOW - 60e3, pages: { 1: { at: NOW - 60e3, events: [] } } }, L.leagueOfName);
    ok(fresh.changed === true && n > 0, "a fresh SportyBet list does not hold Cloudbet back: it is read at once");
    const before = n, again = await C.cbStep(keyed, NOW + 60e3, null, L.leagueOfName);
    ok(!again.changed && n === before, "not read again within 10 minutes");
  } finally { globalThis.fetch = real; }
  { const seen = [], box = { TT_BUCKET: memBucket(), BZ_BUCKET: memBucket(), CLOUDBET_API_KEY: "made-up-key" }, day = (t) => new Date(t).toISOString().slice(0, 10), T = (t) => ({ name: t.n, mediumname: t.m, uid: String(t.id).split(":").pop() }), match = (g) => ({ _id: g.id, _dt: { uts: g.uts }, teams: { home: T(g.h), away: T(g.a) } });
    globalThis.fetch = async (u, o) => { const p = new URL(String(u)); seen.push([p.host, p.pathname, (o && o.headers && o.headers["X-API-Key"]) || ""]); let b = { events: [] };
      if (p.host === "stats.fn.sportradar.com") b = { doc: [{ data: { sport: { realcategories: [{ name: "USA", tournaments: p.pathname.includes("/sport_matches/3/" + day(KICK) + "/") ? [{ name: "MLB", _utid: 31, _tid: 31, matches: srGames.map(match) }] : [] }] } } }] }; else if (/\/competitions\/baseball-usa-mlb$/.test(p.pathname)) b = comp; else if (/\/events\//.test(p.pathname)) b = evFor(p.pathname.split("/").pop());
      return new Response(JSON.stringify(b || {}), { status: b ? 200 : 404 }); };
    try { const r = await C.cbStep(box, NOW, null, L.leagueOfName), kept = JSON.parse([...box.BZ_BUCKET.m].find(([k]) => k.endsWith(C.SUP_KEY))[1]), cb = seen.filter((x) => x[0] !== "stats.fn.sportradar.com"), sr = seen.filter((x) => x[0] === "stats.fn.sportradar.com");
      ok(r.changed === true && r.supplement.n === 1 && kept.events.length === 1 && kept.events[0].eventId === "sr:match:71516172" && kept.events[0].markets.length > 0, "#318 the step finds the game, joins it to Sportradar's number and stores it with its lines: " + JSON.stringify([r.supplement, kept.events.map((e) => [e.eventId, e.markets.length])]));
      ok(cb.length > 0 && cb.every((x) => x[0] === "sports-api.cloudbet.com" && x[2] === "made-up-key") && sr.length > 0 && sr.every((x) => x[1].includes("/gismo/sport_matches/3/") && x[2] === ""), "#318 Cloudbet gets the key, Sportradar never, and each is asked at its own address: " + JSON.stringify(seen)); } finally { globalThis.fetch = real; } } }
{ const G = await import("../worker/gate.js"); ok(G.GAP_MS === 10 * 60e3 && G.BOOK_GAP_MS === 10e3, "SportyBet is asked for one line page every 10 minutes, a booking waits 10 seconds at most"); }
{ /* owner's order of 30 December 2026: a game that starts within three hours is read again after ten minutes, not twenty; at most eight of a pass go to those extra reads */
  const near = KICK - 2 * 3600e3, a = await C.buildSupplement(null, deps(), near), b = await C.buildSupplement(a, deps(), near + 5 * 60e3), c = await C.buildSupplement(a, deps(), near + 10 * 60e3), far = KICK - 8 * 3600e3, d = await C.buildSupplement(await C.buildSupplement(null, deps(), far), deps(), far + 10 * 60e3);
  ok(a.reads > 0 && b.reads === 0 && c.reads > 0 && c.reads <= C.MAX_SOON_READS && d.reads === 0, "a game that starts soon is read every ten minutes: " + [a.reads, b.reads, c.reads, d.reads]); }
ok(C.SB_FRESH_MS === 90 * 60e3 && C.REBUILD_MS === 10 * 60e3 && C.MAX_EVENT_READS <= 16, "SportyBet's copy counts for 90 min, Cloudbet rebuilt every 10 min, at most 16 Cloudbet game reads a pass");

/* 8. no SportyBet request anywhere in the module */
const src = fs.readFileSync(new URL("../worker/cb-fallback.js", import.meta.url), "utf8");
ok(!/sportybet\.com/i.test(src) && !/sbJson|sbGate/.test(src), "the backup never sends a request to SportyBet");

/* weak tests of the list, part 10 */
{ const j = JSON.stringify, H = 3600e3, one = Object.assign({}, comp, { events: comp.events.filter((e) => String(e.id) === g1.cbId) }), days = [], reads = async (p) => (/^\/competitions\//.test(p) ? { body: p.endsWith(comp.key || "\u0000") || true ? one : null } : { body: evFor(g1.cbId) }), P = (dt) => { const r = C.srPair(srGames, ev, KICK + dt); return r && r.g.id; };
  ok(P(-3 * H) === 71516172 && P(3 * H) === 71516172 && P(-3 * H - 1) === null && P(3 * H + 1) === null, "#1130 three hours either way is the same game, more is none: " + j([-3, 3].map((h) => P(h * H))));
  await C.buildSupplement(null, deps({ cbGet: reads, srDay: async (d) => { days.push(d); return srGames; } }), NOW); ok(j([...new Set(days)].sort()) === j([...new Set([-3, 0, 3].map((h) => new Date(KICK + h * H).toISOString().slice(0, 10)))].sort()) && days.length === new Set(days).size, "#1336 Sportradar is asked for the days the game can stand under, each once: " + days);
  ok([sup, sup2, sup3, sup4, down].every((s) => s.n === s.events.length && new Set(s.events.map((e) => e.eventId)).size === s.n), "#898 #1722 the number is that of the list, and no game stands in it twice");
  const odd = { id: "999", specifier: "total=1", status: 0, outcomes: [{ id: "12" }, { id: "13" }] }, at = (ms) => C.withSupplement([Object.assign({}, snapEv, { eventId: "sr:match:71516172", checkedAt: NOW - ms, markets: [odd] })], sup, snapEv.lk, NOW)[0].markets.some((m) => m.id === "999"); ok(at(C.SB_FRESH_MS) && !at(C.SB_FRESH_MS + 1), "#1274 ninety minutes old is fresh, one moment more is not");
  const alone = C.withSupplement([snapEv], Object.assign({}, sup, { events: [], n: 0 }), snapEv.lk, NOW); ok(alone.length === 1 && alone[0].eventId === "sr:match:1" && alone[0].estimateStartTime === snapEv.estimateStartTime, "#2391 #2303 a game only SportyBet has stays, with its own start: " + j(alone.map((e) => [e.eventId, e.estimateStartTime])));
  const now0 = await C.buildSupplement(null, deps(), KICK); ok(!now0.events.some((e) => e.cbId === g1.cbId) && now0.skipped.started >= 1, "#1413 a game that starts now is left out"); }
console.log("baseball cloudbet backup tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
