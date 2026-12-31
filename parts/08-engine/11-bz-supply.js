/* PART of index.html. */
/* Supply wiring (owner order 31 Dec 2026): live context inputs arrive from
   the worker (MLB Stats + MET Norway, budgeted/cached there; free only, no
   invented key or endpoint). Unknown input stays unknown and widens the
   interval through BZBatch4; coefficients are placeholders, capped there.
   Alternate ladder: exact SportyBet-listed lines only, own price, price
   never shown. Calibration producer runs live-immediately from settled
   tracked picks. Evidence/closing rows post to the worker, price-free. */
const BZSupply = (() => {
  const num = (v) => v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v);
  function deriveContext(live) {
    const l = live || {}, w = l.weather || null;
    let weatherRuns = null;
    if (w && (w.roof === "closed" || w.roof === "dome")) weatherRuns = 0;
    else if (w && num(w.tempC) !== null && num(w.windMs) !== null) {
      weatherRuns = (num(w.tempC) - 21) * 0.008 + Math.max(0, num(w.windMs) - 3) * 0.01
        - (num(w.precipMm) > 0 ? Math.min(0.05, num(w.precipMm) * 0.01) : 0);
    }
    const umpireRuns = l.umpire ? num(l.umpire.tendencyRuns) : null; /* name alone = unknown */
    const platoonRuns = l.platoon && num(l.platoon.advantage) !== null ? num(l.platoon.advantage) * 0.2 : null;
    let bullpenRuns = null;
    if (l.bullpen && num(l.bullpen.tirednessDiff) !== null) bullpenRuns = num(l.bullpen.tirednessDiff) * 0.1;
    else if (l.bullpen && num(l.bullpen.homeReliefInnings3d) !== null && num(l.bullpen.awayReliefInnings3d) !== null)
      bullpenRuns = (num(l.bullpen.homeReliefInnings3d) - num(l.bullpen.awayReliefInnings3d)) * 0.01;
    return { weatherRuns, umpireRuns, platoonRuns, bullpenRuns,
      restRuns: num(l.restRuns), doubleheader: !!l.doubleheader, opener: !!l.opener,
      starterHome: l.starterHome || null, starterAway: l.starterAway || null,
      placeholder: true,
      labels: ["weather/umpire/platoon/bullpen coefficients: placeholder, capped",
        "unknown context widens the interval, never invented"] };
  }
  /* one row, exact listed line, own price; quarter and whole lines never
     played; winner never played; unknown catalogue = no alternate */
  function alternateLadder(candidates, cat) {
    if (!cat || !cat.known || cat.exact === false) return null;
    const rows = (candidates || []).filter((c) => c && c.market !== "ml" && c.pick && c.pick !== "NO PLAY"
      && Number(c.price) > 1 && Number.isFinite(Number(c.pSide))
      && !(Math.abs(Math.abs(Number(c.line) % 1) - 0.25) < 1e-9 || Math.abs(Math.abs(Number(c.line) % 1) - 0.75) < 1e-9) && !Number.isInteger(Number(c.line))
      && cat.offered(c.market, c.line))
      .map((c) => Object.assign({}, c, { ev: Number(c.pSide) * Number(c.price) + (Number(c.pPush) || 0) - 1 }))
      .filter((c) => c.ev !== null).sort((a, b) => b.ev - a.ev);
    return rows[0] || null;
  }
  /* settled tracked picks -> calibration + EV-margin rows, applied at once;
     thin evidence stays identity (BZBatch3), never a shadow wait */
  function refreshCalibration(tracked, win) {
    const settled = (tracked || []).filter((p) => p && (p.resultStatus === "win" || p.resultStatus === "loss"
      || p.outcome === "win" || p.outcome === "loss"))
      .map((p) => ({ outcome: p.outcome || p.resultStatus, q: num(p.q) ?? num(p.prob) ?? num(p.pSide),
        marketKey: p.marketKey, price: num(p.paid) ?? num(p.price),
        ev: num(p.ev) ?? (num(p.prob) !== null && num(p.paid) > 1 ? num(p.prob) * num(p.paid) - 1 : null) }));
    const out = BZBatch6.calibrationProducer(settled);
    const w = win || (typeof window !== "undefined" ? window : null);
    if (w) { w.__bzCalibration = out.coeff; w.__bzEvMarginRows = out.evRows; }
    return out;
  }
  function evidenceRows(rows, fixture, at) {
    const f = fixture || {};
    return (rows || []).filter((r) => r && r.marketKey).map((r) => Object.assign(
      {}, BZBatch2.evidenceRow(r, at), /* receipt hash only, no price value */
      { eventId: String(f.eventId || ""), start: num(f.start), home: f.home || "", away: f.away || "" }));
  }
  const sent = new Set();
  function post(path, rows) {
    const fresh = rows.filter((r) => { const k = path + "|" + (r.id || r.key || JSON.stringify(r));
      if (sent.has(k)) return false; sent.add(k); return true; });
    if (!fresh.length || typeof fetch !== "function" || typeof BZ_WORKER_URL === "undefined") return Promise.resolve(null);
    return fetch(BZ_WORKER_URL + path, { method: "POST", keepalive: true,
      headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rows: fresh }),
      signal: typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined })
      .catch(() => null); /* persistence never blocks a prediction */
  }
  function postEvidence(rows, fixture, now) {
    const bucket = Math.floor((Number(now) || Date.now()) / 600000) * 600000;
    return post("/bz/evidence", evidenceRows(rows, fixture, bucket));
  }
  function postClosing(rows, fixture, at) {
    const f = fixture || {}, when = Number(at) || Date.now();
    if (!f.eventId || !(Number(f.start) > when)) return Promise.resolve(null);
    return post("/bz/closing", (rows || []).filter((r) => r && r.marketKey && Number.isFinite(Number(r.line)))
      .map((r) => ({ eventId: String(f.eventId), market: r.marketKey, line: Number(r.line), at: when, start: Number(f.start) })));
  }
  /* client guard mirrors the worker budget: cache 3h per fixture, spacing,
     refusal backoff; a race timeout means supply never blocks prediction */
  const cache = new Map();
  const guard = typeof BZBatch4 !== "undefined" ? BZBatch4.budgetGuard(120, 1000) : null;
  const keyOf = (f) => [f && f.home, f && f.away, f && f.start].join("|");
  function cachedContext(fixture) {
    const hit = cache.get(keyOf(fixture));
    return hit && Date.now() - hit.at < 3 * 3600000 ? hit.context : null;
  }
  async function contextFor(fixture, opts) {
    const hit = cachedContext(fixture);
    if (hit) return hit;
    if (!fixture || typeof fetch !== "function" || typeof BZ_WORKER_URL === "undefined") return null;
    const now = Date.now();
    if (guard && !guard.shouldCall(now, 0, 1).call) return null;
    if (guard) guard.record(now);
    const url = BZ_WORKER_URL + "/bz/supply?home=" + encodeURIComponent(fixture.home || "")
      + "&away=" + encodeURIComponent(fixture.away || "") + "&start=" + Number(fixture.start || now);
    const race = Promise.race([
      fetch(url, { signal: typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined })
        .then((r) => r && r.ok ? r.json() : null).catch(() => null),
      new Promise((res) => setTimeout(() => res(null), (opts && opts.timeoutMs) || 2500))]);
    const j = await race;
    if (!j || !j.ok || !j.live) { if (guard) guard.refusal(Date.now()); return null; }
    if (guard) guard.ok();
    const context = deriveContext(j.live);
    cache.set(keyOf(fixture), { at: Date.now(), context });
    return context;
  }
  return { deriveContext, alternateLadder, refreshCalibration, evidenceRows,
    postEvidence, postClosing, cachedContext, contextFor };
})();
if (typeof window !== "undefined") window.BZSupply = BZSupply;
