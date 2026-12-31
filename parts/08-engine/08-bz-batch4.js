/* PART of index.html. */
/* Batch 4 context/adapters: weather/umpire/platoon/bullpen/rest/doubleheader/
   opener small capped live, unknown wider. MLB Stats/Savant personal-use
   labelled budgeted cached degrade; MET Norway free; Odds API no key. */
const BZBatch4 = (() => {
  const CAPS = { weather: 0.18, umpire: 0.08, platoon: 0.14, bullpen: 0.16, rest: 0.10, doubleheader: 0.10, opener: 0.12, total: 0.40 };
  const clamp = (x, c) => Math.max(-c, Math.min(c, Number(x) || 0));
  function context(input) {
    const i = input || {}, terms = {}, why = [];
    let unknown = 0;
    const add = (k, v, label) => { if (v === null || v === undefined || !Number.isFinite(Number(v))) { terms[k] = 0; unknown++; }
      else { terms[k] = clamp(v, CAPS[k]); if (terms[k]) why.push(label); } };
    add("weather", i.weatherRuns, "weather"); add("umpire", i.umpireRuns, "umpire");
    add("platoon", i.platoonRuns, "platoon"); add("bullpen", i.bullpenRuns, "bullpen/rest");
    add("rest", i.restRuns, "rest/travel"); add("doubleheader", i.doubleheader ? -0.05 : 0, "doubleheader");
    add("opener", i.opener ? 0.05 : 0, "opener/bulk");
    const dt = clamp(Object.values(terms).reduce((a, b) => a + b, 0), CAPS.total);
    return { dt, terms, unknown, sigmaWiden: unknown * 0.01, why: why.join(", ") || "context unknown, wider interval", placeholder: true };
  }
  function budgetGuard(capPerDay, spacingMs) {
    let calls = [], last = -Infinity, backoffUntil = 0, refusals = 0;
    return { shouldCall(now, cacheAt, ttlMs) {
        if (cacheAt && now - cacheAt < (ttlMs || 3600000)) return { call: false, why: "cache" };
        if (now < backoffUntil) return { call: false, why: "backoff" };
        if (calls.filter((t) => new Date(t).toISOString().slice(0, 10) === new Date(now).toISOString().slice(0, 10)).length >= capPerDay) return { call: false, why: "budget" };
        if (now - last < spacingMs) return { call: false, why: "spacing" };
        return { call: true }; },
      record(now) { calls.push(now); last = now; },
      refusal(now) { refusals++; backoffUntil = now + Math.min(6 * 3600000, 900000 * Math.pow(2, refusals - 1)); },
      ok() { refusals = 0; backoffUntil = 0; } };
  }
  const adapters = {
    mlbStats: { label: "MLB Stats API/Savant: free no key, personal non-commercial terms-risk, budgeted <=6 cached calls/day, degrade unknown wider/NO PLAY", guard: budgetGuard(6, 3600000),
      parseProbables(json) { try { const g = json.dates[0].games[0];
        return { starterHome: g.teams.home.probablePitcher && g.teams.home.probablePitcher.fullName || null,
          starterAway: g.teams.away.probablePitcher && g.teams.away.probablePitcher.fullName || null, venue: g.venue && g.venue.name || null };
      } catch (_e) { return { starterHome: null, starterAway: null, venue: null }; } } },
    metNorway: { label: "MET Norway free CC BY, identifying UA, cache >=3h", guard: budgetGuard(240, 60000),
      parse(json) { try { const d = json.properties.timeseries[0].data.instant.details;
        return { tempC: d.air_temperature, windMs: d.wind_speed }; } catch (_e) { return { tempC: null, windMs: null }; } } },
    oddsApi: { label: "Odds API free 500 credits/month, sparse closing only", enabled: false, why: "no_key",
      parse() { return { enabled: false, why: "no_key" }; } }
  };
  function applyRow(row, input) {
    if (!row) return row;
    const c = context(input || row.context);
    row.contextDt = c.dt; row.contextWhy = c.why; row.sigmaWiden = c.sigmaWiden;
    if (Number.isFinite(row.qLo)) row.qLo = Math.max(0.001, row.qLo - c.sigmaWiden);
    return row;
  }
  return { CAPS, context, budgetGuard, adapters, applyRow };
})();
if (typeof window !== "undefined") window.BZBatch4 = BZBatch4;
