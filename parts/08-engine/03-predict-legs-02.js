/* PART of index.html. */
function bzPredictLegs(o) {
  const bridge = window.__bzEngineBridge, rows = [];
  const N = leagueStats(o.lg), L = N ? Object.assign({}, N, { league: o.lg.name, key: o.lg.key }) : { league: o.lg.name, key: o.lg.key, n: 0 };
  const gH = (Array.isArray(o.gH) ? o.gH : []).slice(0, BZ_CONFIG.lastN), gA = (Array.isArray(o.gA) ? o.gA : []).slice(0, BZ_CONFIG.lastN), R = o.rating || (o.fixture ? bzRatings.find(o.fixture) : null);
  let why = "";
  if (!bridge) why = "the shared market validator did not initialise; reload the engine";
  else if (!o.rating && !o.fixture) why = "choose a match from the list first: a game typed in by hand has no team ratings";
  else if (!R) why = !bzRatings.fresh() ? "the team ratings of today have not been loaded yet; they are asked for again every minute" : bzRatings.waits(o.fixture) ? "a starting pitcher is not named yet; the numbers come by themselves within the hour after he is" : "there are no numbers for this game: a starting pitcher is not named yet, a team has fewer than five earlier games, or the game is new in ESPN's list";
  else if (gH.length < BZ_CONFIG.minGames || gA.length < BZ_CONFIG.minGames) why = "last 5 incomplete: home " + gH.length + "/" + BZ_CONFIG.minGames + ", away " + gA.length + "/" + BZ_CONFIG.minGames;
  const model = why ? null : computeModel(o.lg.key, R, o.odds, o.fixture && o.fixture.start);
  let vol = "";
  if (!why) {
    const vH = sd(gH.map((g) => g.pf + g.pa)), vA = sd(gA.map((g) => g.pf + g.pa)), volCap = BZ_CONFIG.volatilityMult * Number(L.sdTotal);
    if (volCap > 0 && (vH > volCap || vA > volCap)) vol = "Volatility guard: last-5 total SD " + fmt1(vH) + " / " + fmt1(vA) + " > " + fmt1(volCap) + ".";
  }
  BZ_ACTIVE_MARKETS.forEach((mk) => {
    const q = o.odds && o.odds[mk]; if (!q || !isFiniteVal(q.line)) return;
    if (why) { rows.push(noPlay(mk, Number(q.line), NaNv, why.charAt(0).toUpperCase() + why.slice(1) + "; NO PLAY.")); return; }
    const block = o.blockReason || vol || null;
    const decAt = (x) => bridge.decideLeg(mk, L, model, Number(x.line), { odds: x, blockReason: block }, o.h2h, { A: gH, B: gA });
    let dec = decAt(q), oo = q;
    const main = dec;
    dec = bzLeaguePauseGate(L, dec);
    let mid = null;
    if (!dec.gated && dec.p.pick !== "NO PLAY") {
      let buf = null; try { buf = bzMainLeg(q, dec.p.side, decAt); } catch (_halfE) { buf = null; }
      if (buf) { mid = { midLine: Number(q.line), midPick: dec.p.pick, midEdge: dec.p.edge, bufferSteps: buf.steps, bufferVersion: "BZ-BUFFER-LINE-V1" }; dec = buf.dec; oo = buf.o; }
    }
    const p = Object.assign({}, dec.p, { model, marketKey: mk, mk, dq: DataQuality.count(Math.min(gH.length, gA.length), !!dec.p.h2hEvidence && !/^(UNAVAILABLE|GAP)$/.test(dec.p.h2hEvidence.status), BZ_CONFIG.lastN) }, mid || {});
    if (dec.gated) { p.pick = "NO PLAY"; p.grade = "NaN"; p.reason = dec.paused || dec.why; }
    if (p.pick !== "NO PLAY") {
      p.book = (p.side === "OVER" ? oo.overBook : oo.underBook) || null;
      p.pAdj = Number(p.pSide);
      p.paid = PriceRule.price(p.side === "OVER" ? oo.overPaid : oo.underPaid);
      p.priceReceipt = bzReceipt(mk, p.side, oo, p.paid, oo === q);
      const stop = PriceRule.stops(p.pAdj, p.paid); if (stop) { p.pick = "NO PLAY"; p.grade = "NaN"; p.reason = stop; p.book = null; }
    }
    BZBatch1.applyRow(p, { league: o.lg, quoteAt: oo && oo.quoteAt, now: o.now });
    BZBatch3.applyRow(p); BZBatch4.applyRow(p, o.context);
    p.settlementBasis = p.settlementBasis || "listed-pitcher";
    p.starterHome = (o.fixture && o.fixture.starterHome) || null; p.starterAway = (o.fixture && o.fixture.starterAway) || null;
    if (o.sportyCat !== undefined) BZ_SPORTY_FIRST.filterRows([p], o.sportyCat);
    if (o.learn && !o.manual && !q.manual) bzLearnRecord(o.fixture, L, null, mk, main.gated ? Object.assign({}, main.p, { pick: "NO PLAY" }) : main.p, { play: !main.gated && main.p.pick !== "NO PLAY", blocked: !!block, src: o.src || "app", fin: Object.assign(bzFinalOf(p), { w: o.odds && o.odds.ml && isFiniteVal(o.odds.ml.fair) ? Math.round(Number(o.odds.ml.fair) * 1000) / 1000 : null }) });
    rows.push(p);
  });
  return { rows, model, L, why: why || vol };
}
