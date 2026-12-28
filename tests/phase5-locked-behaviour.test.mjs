/* LOCKED NOTE #206: fixed for good, do not review or change. See LOCKED-NOTES.md. */
/* LOCKED NOTE #1117 (LOCKED #1117): issue 2135. Fixed for good, see LOCKED-NOTES.md. */
/* Phase 5 / audit Issue 193: behaviour tests for locked notes, run on the real
   baseball code with made-up data only, no live services. A locked note that names
   this file in its "test" field is guarded by the behaviour below, not only by a
   text snippet. Markers: LOCKED #146, LOCKED #147, LOCKED #148, LOCKED #164,
   LOCKED #166, LOCKED #205, LOCKED #206, LOCKED #221, LOCKED #225, LOCKED #226.
   Run: node tests/phase5-locked-behaviour.test.mjs */
import fs from "fs";
import vm from "vm";
import { createRequire } from "module";
import { check } from "../tools/locked-notes.mjs";
import * as E from "../worker/espn.js";
import * as L from "../worker/legacy.js";
const req = createRequire(import.meta.url), root = new URL("../", import.meta.url);
const html = fs.readFileSync(new URL("index.html", root), "utf8");
let pass = 0, fail = 0;
const ok = (name, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 400))); } };

/* LOCKED #146 (issue 2): an unavailable form is "not enough games", never "failed". */
{
  const why = req(new URL("shared/table-view.js", root).pathname).why({ grade: "A", chance: .7, h2h: "NONE", form: { status: "UNAVAILABLE", text: "Team A 3/3 (5 games needed)" }, projection: "9", line: "8.5", edge: "+.5", unit: " runs", required: "edge" }).join(" | ");
  ok("LOCKED #146 why UNAVAILABLE says not enough games", why.includes("not enough games") && !why.includes("— failed"), why);
}
/* LOCKED #147 (issue 3): a missing match is plain text, not a throw. */
ok("LOCKED #147 MatchOpen.link(null) is plain text", req(new URL("shared/match-open.js", root).pathname).link(null) === "NaN vs NaN");
/* LOCKED #148 (issue 4): inherited names are not tiers. */
{
  const dq = req(new URL("shared/data-quality.js", root).pathname);
  ok("LOCKED #148 tier constructor rejected, full kept", dq.make("constructor", 1) === null && JSON.stringify(dq.make("full", 1)) === '["full",1]');
}
/* LOCKED #166 (issue 74): fractional/boolean innings are not a final. */
{
  const comp = (id, homeAway, score, ls) => ({ homeAway, team: { id, displayName: "T" + id }, score, linescores: ls.map((value) => ({ value })) });
  const mk = (hls, als) => ({ events: [{ id: "e1", date: "2026-07-01T00:00:00Z", season: { type: 2 },
    status: { type: { name: "STATUS_FINAL", completed: true, state: "post" } },
    competitions: [{ status: { type: { name: "STATUS_FINAL", completed: true, state: "post" } },
      competitors: [comp("1", "home", "5", hls), comp("2", "away", "3", als)] }] }] });
  ok("LOCKED #166 a real final still counts", E.validFinal(E.rowsOf(mk([2, 0, 0, 0, 0, 3, 0, 0, 0], [1, 0, 0, 0, 0, 2, 0, 0, 0]), "20260701")[0]) === true);
  const frac = E.rowsOf(mk([1.5, 0, 0, 0, 0, 3.5, 0, 0, 0], [true, 0, 0, 0, 0, 2, 0, 0, 0]), "20260701")[0];
  ok("LOCKED #166 fractional/boolean innings are not a final", !frac || E.validFinal(frac) === false, frac && frac.q);
}
/* LOCKED #205 (issue 192): malformed SportyBet lists are skipped, good games kept,
   in the worker flattener and the page flattener alike. */
{
  const good = { categoryName: "USA", name: "MLB", id: "t1", events: [{ eventId: "e1", homeTeamName: "A", awayTeamName: "B", estimateStartTime: Date.now() + 864e5, markets: [null, { id: 258, outcomes: [null, { id: "o1", desc: "Over" }] }] }] };
  for (const bad of [null, { ...good, events: {} }, { ...good, events: "x" }]) {
    const body = { data: { tournaments: [bad, good], totalNum: 1 } };
    ok("LOCKED #205 mergeUpcoming keeps the good game", L.mergeUpcoming(null, body, 1, Date.now(), 100).pages[1].events.length === 1);
    ok("LOCKED #205 sampleOf keeps the good game", !!L.sampleOf(body).mlb);
  }
  ok("LOCKED #205 sampleOf null event is skipped", Object.keys(L.sampleOf({ data: { tournaments: [{ ...good, events: [null] }] } })).length === 0);
  const seg = html.slice(html.indexOf("function bzSportyListRows"), html.indexOf("/* END LOCKED INPUT */", html.indexOf("function bzSportyListRows")));
  const rows = new Function("bzFixtureFromEvent", seg + ";return bzSportyListRows;")((ev) => ev && ev.eventId ? { eventId: ev.eventId, start: 1 } : null);
  ok("LOCKED #205 bzSportyListRows non-array events skipped", rows([{ key: "mlb", events: {} }, { key: "mlb", events: "ab" }, null, { key: "mlb", events: [{ eventId: "e1" }] }], { key: "mlb" }).length === 1);
}
/* LOCKED #164 (issue 66): an unusable summary counts as a missing meeting three
   times (at least ten minutes apart), then it is passed over for good. */
{
  const store = new Map();
  const env = { BZ_BUCKET: { async get(k) { const v = store.get(k); return v ? { text: async () => v, etag: "e" + v.length } : null; }, async put(k, v) { store.set(k, v); return {}; } } };
  const now = Date.UTC(2026, 6, 2);
  const fetch66 = async (u) => { u = String(u);
    if (u.includes("/schedule")) return new Response(JSON.stringify({ events: /season=2026/.test(u) && /seasontype=2/.test(u)
      ? [{ id: "bad1", date: new Date(now - 864e5).toISOString(), competitions: [{ competitors: [{ team: { id: "27" } }, { team: { id: "28" } }] }] }] : [] }), { status: 200 });
    if (u.includes("summary")) return new Response(JSON.stringify({ header: { season: { type: 2 }, competitions: [{ date: new Date(now - 864e5).toISOString(),
      status: { type: { name: "STATUS_FINAL", completed: true, state: "post" } },
      competitors: [{ homeAway: "home", team: { id: "27" }, score: "5", linescores: [1, 0, 0, 0, 0, 4, 0, 0, 0].map((value) => ({ value })) }] }] } }), { status: 200 });
    return new Response("{}", { status: 404 }); };
  const age = () => { for (const k of store.keys()) if (k.includes("h2h-missing")) { const o = JSON.parse(store.get(k)); for (const id in o) o[id][1] -= 11 * 60e3; store.set(k, JSON.stringify(o)); } };
  let h = await E.headToHead(env, E.LEAGUE_BY_KEY.mlb, "27", "28", now, fetch66);
  ok("LOCKED #164 unusable summary is a missing meeting (try 1)", h.errors.some((x) => /espn_summary_unusable/.test(x)), h.errors);
  h = await E.headToHead(env, E.LEAGUE_BY_KEY.mlb, "27", "28", now, fetch66);
  ok("LOCKED #164 asked again within ten minutes is the same try", h.errors.some((x) => /espn_summary_unusable/.test(x)), h.errors);
  age(); h = await E.headToHead(env, E.LEAGUE_BY_KEY.mlb, "27", "28", now, fetch66);
  ok("LOCKED #164 still missing on try 2", h.errors.some((x) => /espn_summary_unusable/.test(x)), h.errors);
  age(); h = await E.headToHead(env, E.LEAGUE_BY_KEY.mlb, "27", "28", now, fetch66);
  ok("LOCKED #164 still missing on try 3", h.errors.some((x) => /espn_summary_unusable/.test(x)), h.errors);
  age(); h = await E.headToHead(env, E.LEAGUE_BY_KEY.mlb, "27", "28", now, fetch66);
  ok("LOCKED #164 passed over after three tries", h.errors.length === 0, h.errors);
}
/* LOCKED #206 (issue 193) + LOCKED #221 (issue 243): the guard itself fails on a
   weak/shared guard text, a missing behaviour test or marker, and malformed notes,
   instead of passing or throwing. */
{
  const base = { n: 1, title: "t", was: "w", now: "n", file: "index.html", has: ["engineRelockBtn"] };
  ok("LOCKED #221 malformed notes are reported, not thrown", check([null, { n: 2 }, { ...base, n: 3, has: "x" }, { ...base, n: 4, file: "nope.js" }]).length >= 4);
  ok("LOCKED #206 too-short guard text fails", check([{ ...base, has: ["short"] }]).some((b) => /too short/.test(b)));
  ok("LOCKED #206 shared guard text fails", check([base, { ...base, n: 2 }]).some((b) => /same guard text/.test(b)));
  ok("LOCKED #206 missing behaviour test fails", check([{ ...base, test: "tests/nope.test.mjs" }]).some((b) => /behaviour test .* is missing/.test(b)));
  ok("LOCKED #206 missing behaviour marker fails", check([{ ...base, n: 900 + 99, test: "tests/phase5-locked-behaviour.test.mjs" }]).some((b) => /no longer names LOCKED/.test(b)));
  ok("LOCKED #206 present behaviour marker passes", !check([{ ...base, n: 206, test: "tests/phase5-locked-behaviour.test.mjs" }]).some((b) => /behaviour test/.test(b)));
}
/* LOCKED #225: the PREDICTIONS button is the lock button (owner design choice). */
ok("LOCKED #225 PREDICTIONS button locks the engine",
  /id="engineRelockBtn"[\s\S]{0,200}title="Lock the engine now/.test(html) && /id="engineRelockBtn"[\s\S]{0,300}PREDICTIONS/.test(html));

/* LOCKED #226 (issue 293): unknown league trust is not "unpaused" — picks are
   held as NO PLAY shadow (held pick kept for shadow recovery) and the trust
   load is kicked, until the learner's records actually arrive. */
{
  const seg = html.slice(html.indexOf("const BZ_TRUST_KEY"), html.indexOf("function leagueTrustHtml"));
  let fetches = 0;
  const cx = vm.createContext({ console, localStorage: { getItem: () => null, setItem: () => {} },
    BZ_WORKER_URL: "x", reportSoftFailure: () => {}, fetch: async () => { fetches++; throw new Error("offline"); } });
  vm.runInContext(seg + ";globalThis.__={set trust(v){g_bzTrust=v},why:bzLeaguePausedWhy,gate:bzLeaguePauseGate};", cx);
  const dec = () => ({ p: { pick: "Over 8.5", grade: "A", reason: "" }, hh: null });
  let d = cx.__.gate({ league: "MLB" }, dec());
  ok("LOCKED #226 trust not loaded: pick held NO PLAY shadow, held pick kept, load kicked",
    d.p.pick === "NO PLAY" && d.gated === true && d.p.blockedPick === "Over 8.5" && /NOT LOADED/.test(d.p.reason) && fetches >= 1, d);
  for (const bad of [{ leagues: "x" }, { leagues: [] }, {}]) {
    cx.__.trust = bad; d = cx.__.gate({ league: "MLB" }, dec());
    ok("LOCKED #226 malformed trust " + JSON.stringify(bad) + " still holds", d.p.pick === "NO PLAY" && /NOT LOADED/.test(d.p.reason), d);
  }
  cx.__.trust = { leagues: { MLB: { state: "paused", wins: 2, plays: 20, hit: .1, be: .55, score: -9, sincePlays: 0, sinceScore: 0 } } };
  d = cx.__.gate({ league: "MLB" }, dec());
  { const x = dec(); x.p.reason = "71% to win."; const y = cx.__.gate({ league: "MLB" }, x).p.reason; ok("#2135 a paused league says so first, and the chance of the held pick stays behind it", /^LEAGUE PAUSED/.test(y) && y.endsWith(" 71% to win.") && !/undefined| $/.test(d.p.reason), [y, d.p.reason]); }
  ok("LOCKED #226 trust loaded, league paused: NO PLAY", d.p.pick === "NO PLAY" && /LEAGUE PAUSED/.test(d.p.reason), d);
  cx.__.trust = { leagues: {} };
  d = cx.__.gate({ league: "MLB" }, dec());
  ok("LOCKED #226 trust loaded, league not paused: pick stands", d.p.pick === "Over 8.5" && !d.gated, d);
  ok("LOCKED #226 a saved trust-not-loaded hold is re-predicted once trust is known",
    html.includes("/^LEAGUE (PAUSED|TRUST NOT LOADED)/"));
}

console.log(`phase5 locked behaviour: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
