/* Supply wiring (owner order 31 Dec 2026): live context inputs from free
   sources only, budgeted and cached in the worker so the phone never calls
   them directly. MLB Stats API: free, no key, personal non-commercial
   terms-risk, <=6 cached schedule calls/day, degrade to unknown (wider
   interval, never invented). MET Norway: free CC BY 4.0, identifying
   User-Agent, coordinates <=4 decimals, one cached pull per park >=3h apart.
   No key is invented for any source; a source with no free key stays off.
   Evidence and closing observations persist here: immutable, deduped,
   price value never stored, missed closing slots never backfilled. */
import { getJson, update, hasStore } from "./store.js";

export const SUPPLY_CAPS = { mlbPerDay: 6, metPerDay: 240, mlbCacheMs: 3 * 3600000, metCacheMs: 3 * 3600000 };
const UA = "TheBetCeo-Baseball/1.0 (personal engine; https://bitplugceo.github.io/TheBetCeo-Baseball/)";
const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const num = (v) => v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v);
const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/* ---- parsing: every field optional, absent stays unknown (null) ---- */
export function parseMlbSchedule(json) {
  const games = [];
  for (const d of (json && json.dates) || []) for (const g of d.games || []) {
    const side = (t) => ({ name: t && t.team && t.team.name || null,
      starter: t && t.probablePitcher && t.probablePitcher.fullName || null,
      starterHand: t && t.probablePitcher && t.probablePitcher.pitchHand && t.probablePitcher.pitchHand.code || null });
    const home = side(g.teams && g.teams.home), away = side(g.teams && g.teams.away);
    const coords = g.venue && g.venue.location && g.venue.location.defaultCoordinates;
    const lat = num(coords && coords.latitude), lon = num(coords && coords.longitude);
    const officials = Array.isArray(g.officials) ? g.officials : [];
    const plate = officials.find((o) => /home plate/i.test(String(o && o.officialType || "")));
    const bats = (players) => (Array.isArray(players) ? players : [])
      .map((p) => p && p.batSide && p.batSide.code).filter((c) => c === "L" || c === "R" || c === "S");
    games.push({
      gamePk: g.gamePk || null, start: Date.parse(g.gameDate) || null,
      doubleheader: g.doubleHeader && g.doubleHeader !== "N" ? true : false,
      home, away, venue: g.venue && g.venue.name || null,
      lat: lat === null ? null : Math.round(lat * 10000) / 10000,
      lon: lon === null ? null : Math.round(lon * 10000) / 10000,
      /* MLB weather hydrate is Fahrenheit text; kept only as a fallback label,
         MET is the weather number. Roof state is not in the verified feed. */
      mlbWeather: g.weather && (g.weather.condition || g.weather.temp)
        ? { condition: g.weather.condition || null, tempF: num(g.weather.temp), wind: g.weather.wind || null } : null,
      umpire: plate && plate.official && plate.official.fullName
        ? { name: plate.official.fullName, tendencyRuns: null } : null,
      lineupHome: bats(g.lineups && g.lineups.homePlayers),
      lineupAway: bats(g.lineups && g.lineups.awayPlayers),
    });
  }
  return games;
}
export function parseMet(json, start) {
  const series = json && json.properties && json.properties.timeseries;
  if (!Array.isArray(series) || !series.length) return null;
  let best = null, bestDt = Infinity;
  for (const s of series) {
    const t = Date.parse(s && s.time), d = s && s.data && s.data.instant && s.data.instant.details;
    if (!Number.isFinite(t) || !d) continue;
    const dt = Math.abs(t - Number(start || t));
    if (dt < bestDt) { bestDt = dt; best = { at: t, tempC: num(d.air_temperature), windMs: num(d.wind_speed),
      precipMm: num(s.data.next_1_hours && s.data.next_1_hours.details && s.data.next_1_hours.details.precipitation_amount) }; }
  }
  return best && (best.tempC !== null || best.windMs !== null) ? best : null;
}
/* platoon: share of posted lineup batting opposite the opposing starter's
   hand, centred at 0. Switch hitters count opposite. No lineup/hand = null. */
function platoonOf(game) {
  const share = (bats, hand) => {
    if (!bats.length || (hand !== "L" && hand !== "R")) return null;
    const opp = bats.filter((c) => c === "S" || c !== hand).length;
    return opp / bats.length - 0.5;
  };
  const h = share(game.lineupHome, game.away.starterHand), a = share(game.lineupAway, game.home.starterHand);
  if (h === null && a === null) return null;
  return { advantage: ((h || 0) + (a || 0)) / ((h === null ? 0 : 1) + (a === null ? 0 : 1)),
    homeShare: h, awayShare: a, placeholder: true };
}
export function liveOf(game, met) {
  if (!game) return { weather: null, umpire: null, platoon: null, bullpen: null,
    starterHome: null, starterAway: null, venue: null, doubleheader: false };
  return {
    weather: met ? { tempC: met.tempC, windMs: met.windMs, precipMm: met.precipMm, at: met.at, roof: null } : null,
    umpire: game.umpire, /* name only: tendency unknown, never invented */
    platoon: platoonOf(game),
    bullpen: null, /* no verified free live bullpen-usage feed wired; unknown wider */
    starterHome: game.home.starter, starterAway: game.away.starter,
    venue: game.venue, doubleheader: game.doubleheader,
  };
}

/* ---- persisted budget/backoff: one small doc, etag-updated ---- */
const blankBudget = () => ({ day: "", mlb: { calls: 0, last: 0, refusals: 0, backoffUntil: 0 },
  met: { calls: 0, last: 0, refusals: 0, backoffUntil: 0 } });
async function budgetGate(env, kind, now) {
  const cap = kind === "mlb" ? SUPPLY_CAPS.mlbPerDay : SUPPLY_CAPS.metPerDay;
  let verdict = { call: false, why: "budget" };
  await update(env, "supply/budget.json", blankBudget(), (doc) => {
    const b = Object.assign(blankBudget(), doc);
    if (b.day !== dayOf(now)) { b.day = dayOf(now); b.mlb.calls = 0; b.met.calls = 0; }
    const s = b[kind];
    if (now < s.backoffUntil) verdict = { call: false, why: "backoff", retryAt: s.backoffUntil };
    else if (s.calls >= cap) verdict = { call: false, why: "budget" };
    else { s.calls++; s.last = now; verdict = { call: true }; }
    return b;
  });
  return verdict;
}
async function budgetRefusal(env, kind, now, retryAfterMs) {
  await update(env, "supply/budget.json", blankBudget(), (doc) => {
    const b = Object.assign(blankBudget(), doc), s = b[kind];
    s.refusals++;
    const backoff = Math.min(6 * 3600000, Math.max(Number(retryAfterMs) || 0, 900000 * Math.pow(2, s.refusals - 1)));
    s.backoffUntil = now + backoff;
    return b;
  }).catch(() => {});
}
async function budgetOk(env, kind) {
  await update(env, "supply/budget.json", blankBudget(), (doc) => {
    const b = Object.assign(blankBudget(), doc);
    if (!b[kind].refusals && !b[kind].backoffUntil) return false;
    b[kind].refusals = 0; b[kind].backoffUntil = 0; return b;
  }).catch(() => {});
}
async function fetchJsonBudgeted(env, kind, url, cacheKey, cacheMs, now, fetchFn) {
  const cached = (await getJson(env, cacheKey, null)).value;
  if (cached && now - Number(cached.at) < cacheMs) return { value: cached.value, why: "cache" };
  const gate = await budgetGate(env, kind, now);
  if (!gate.call) return { value: cached ? cached.value : null, why: gate.why, stale: !!cached };
  let res;
  try {
    res = await fetchFn(url, { headers: { "User-Agent": UA, Accept: "application/json" },
      signal: typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(10000) : undefined });
  } catch (_e) {
    await budgetRefusal(env, kind, now, 0);
    return { value: cached ? cached.value : null, why: "refused network, backoff", stale: !!cached };
  }
  if (!res || !res.ok) {
    const ra = res && res.headers && Number(res.headers.get && res.headers.get("Retry-After"));
    await budgetRefusal(env, kind, now, Number.isFinite(ra) && ra > 0 ? ra * 1000 : 0);
    return { value: cached ? cached.value : null, why: "refused HTTP " + (res && res.status) + ", backoff", stale: !!cached };
  }
  let value = null;
  try { value = await res.json(); } catch (_e) { value = null; }
  if (value === null) { await budgetRefusal(env, kind, now, 0); return { value: cached ? cached.value : null, why: "refused unreadable, backoff", stale: !!cached }; }
  await budgetOk(env, kind);
  await update(env, cacheKey, null, () => ({ at: now, value })).catch(() => {});
  return { value, why: "live" };
}

/* ---- evidence / closing persistence ---- */
const MARKETS = ["ft", "h1", "tth", "tta", "hcp", "h1hcp", "ml"];
export function cleanEvidence(r) {
  if (!r || typeof r !== "object") return null;
  const id = String(r.id || ""), market = String(r.market || r.marketKey || ""), line = num(r.line);
  if (!/^bz-[0-9a-f]{8}$/.test(id) || !MARKETS.includes(market) || line === null) return null;
  const p = (v) => { const n = num(v); return n !== null && n > 0 && n < 1 ? n : null; };
  /* allow-list only: price/paid/receipt values can never be stored */
  return { id, market, line, pick: String(r.pick || "").slice(0, 60), q: p(r.q), qLo: p(r.qLo), qHi: p(r.qHi),
    bookable: r.bookable === true, starterHome: r.starterHome ? String(r.starterHome).slice(0, 60) : null,
    starterAway: r.starterAway ? String(r.starterAway).slice(0, 60) : null,
    settlementBasis: String(r.settlementBasis || "listed-pitcher").slice(0, 40),
    receiptHash: /^[0-9a-f]{8}$/.test(String(r.receiptHash || "")) ? String(r.receiptHash) : null,
    eventId: String(r.eventId || "").slice(0, 80), start: num(r.start), home: String(r.home || "").slice(0, 60),
    away: String(r.away || "").slice(0, 60), at: num(r.at) || Date.now() };
}
export function cleanClosing(r) {
  if (!r || typeof r !== "object") return null;
  const market = String(r.market || r.marketKey || ""), line = num(r.line), at = num(r.at), start = num(r.start);
  const eventId = String(r.eventId || "").slice(0, 80);
  if (!eventId || !MARKETS.includes(market) || line === null || !at || !start) return null;
  if (at >= start) return null; /* a look after the start is never a closing line */
  return { eventId, market, line, at, start, key: eventId + "|" + market + "|" + line + "|" + Math.floor(at / 60000) };
}
export function closingSlots(start, seen, now) {
  return [60, 15, 0].map((m) => {
    const target = Number(start) - m * 60000;
    const hit = (seen || []).filter((s) => Math.abs(Number(s.at) - target) <= 10 * 60000)
      .sort((a, b) => Math.abs(a.at - target) - Math.abs(b.at - target))[0];
    return { slot: m === 0 ? "last" : "T-" + m, target,
      status: hit ? "captured" : now > target ? "missed_never_backfilled" : "pending",
      measuredMinutesBefore: hit ? Math.round((Number(start) - hit.at) / 60000) : null, exactT2Claimed: false };
  });
}
async function storeRows(env, kind, rows, keyOf) {
  let added = 0;
  const byDay = new Map();
  for (const r of rows) { const d = dayOf(r.start || r.at); if (!byDay.has(d)) byDay.set(d, []); byDay.get(d).push(r); }
  for (const [d, dayRows] of byDay) {
    const was = added;
    await update(env, kind + "/" + d + ".json", { rows: {} }, (doc) => {
      doc.rows = doc.rows || {}; added = was;
      for (const r of dayRows) { const k = keyOf(r); if (!doc.rows[k]) { doc.rows[k] = r; added++; } }
      return doc;
    });
  }
  return added;
}

/* ---- routes ---- */
const jsonRes = (body, status) => new Response(JSON.stringify(body), { status: status || 200,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-BZ-Key" } });

export async function supplyRoute(request, env, deps) {
  const now = Number(deps && deps.now) || Date.now();
  const fetchFn = (deps && deps.fetchFn) || fetch;
  const url = new URL(request.url), p = url.pathname;
  if (!hasStore(env)) return jsonRes({ ok: false, error: "no_r2_binding" }, 503);

  if (p === "/bz/supply" && request.method === "GET") {
    const home = url.searchParams.get("home") || "", away = url.searchParams.get("away") || "";
    const start = num(url.searchParams.get("start")) || now;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("date") || "") ? url.searchParams.get("date") : dayOf(start);
    const mlbUrl = "https://statsapi.mlb.com/api/v1/schedule?sportId=1&date=" + date
      + "&hydrate=probablePitcher,lineups,venue,weather";
    const mlb = await fetchJsonBudgeted(env, "mlb", mlbUrl, "supply/mlb-" + date + ".json", SUPPLY_CAPS.mlbCacheMs, now, fetchFn);
    const games = parseMlbSchedule(mlb.value);
    const matches = games.filter((g) => norm(g.home.name) === norm(home) && norm(g.away.name) === norm(away));
    const game = matches.length === 1 ? matches[0]
      : matches.sort((a, b) => Math.abs(a.start - start) - Math.abs(b.start - start))[0] || null;
    let met = null, metWhy = "no venue coordinates, weather unknown";
    if (game && game.lat !== null && game.lon !== null) {
      const metUrl = "https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=" + game.lat + "&lon=" + game.lon;
      const got = await fetchJsonBudgeted(env, "met", metUrl,
        "supply/met-" + game.lat + "_" + game.lon + ".json", SUPPLY_CAPS.metCacheMs, now, fetchFn);
      met = parseMet(got.value, game.start || start); metWhy = got.why;
    }
    return jsonRes({ ok: true, live: liveOf(game, met), placeholder: true,
      why: game ? "mlb " + mlb.why + ", met " + metWhy : "no MLB Stats match (" + mlb.why + "); context unknown, wider interval",
      labels: ["MLB Stats API: free no key, personal non-commercial terms-risk, budgeted <=6 cached calls/day",
        "Weather: MET Norway, CC BY 4.0, cached >=3h per park",
        "Umpire tendency, bullpen usage, roof: no verified free live feed wired, unknown wider",
        "Context coefficients: placeholder, capped"] });
  }

  if (p === "/bz/evidence" && request.method === "POST") {
    let body = null; try { body = await request.json(); } catch (_e) {}
    const raw = Array.isArray(body && body.rows) ? body.rows.slice(0, 200) : null;
    if (!raw) return jsonRes({ ok: false, error: "rows_array_required" }, 400);
    const rows = raw.map(cleanEvidence).filter(Boolean);
    const added = await storeRows(env, "evidence", rows, (r) => r.id);
    return jsonRes({ ok: true, added, refused: raw.length - rows.length, kept: rows.length - added });
  }
  if (p === "/bz/evidence" && request.method === "GET") {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("date") || "") ? url.searchParams.get("date") : dayOf(now);
    const doc = (await getJson(env, "evidence/" + date + ".json", { rows: {} })).value || { rows: {} };
    return jsonRes({ ok: true, date, rows: Object.values(doc.rows || {}) });
  }
  if (p === "/bz/closing" && request.method === "POST") {
    let body = null; try { body = await request.json(); } catch (_e) {}
    const raw = Array.isArray(body && body.rows) ? body.rows.slice(0, 200) : null;
    if (!raw) return jsonRes({ ok: false, error: "rows_array_required" }, 400);
    const rows = raw.map(cleanClosing).filter(Boolean);
    const added = await storeRows(env, "closing", rows, (r) => r.key);
    return jsonRes({ ok: true, added, refused: raw.length - rows.length, kept: rows.length - added });
  }
  if (p === "/bz/closing" && request.method === "GET") {
    const eventId = url.searchParams.get("eventId") || "", start = num(url.searchParams.get("start")) || now;
    const at = num(url.searchParams.get("now")) || now;
    const doc = (await getJson(env, "closing/" + dayOf(start) + ".json", { rows: {} })).value || { rows: {} };
    const observations = Object.values(doc.rows || {}).filter((r) => r.eventId === eventId)
      .sort((a, b) => a.at - b.at);
    return jsonRes({ ok: true, eventId, observations, slots: closingSlots(start, observations, at) });
  }
  return jsonRes({ ok: false, error: "not_found" }, 404);
}
