/* PART of index.html. Inside , piece 5 of 15. */
async function scanDay(dk, force, onProgress) {
  if (!force && leagueCacheFresh(dk)) return LCACHE[dk];
  var _order = (window.__bzScanOrder = (Number(window.__bzScanOrder) || 0) + 1);
  var off = keyToOffset(dk); if (!isFinite(off) || off < 0) throw new Error("That day has already passed");
  var lgs = Object.values(BZ_LEAGUES), lists = {}, errs = {}, done = 0, i = 0;
  async function lane() {
    while (i < lgs.length) {
      var lg = lgs[i++];
      try { var z = await fetchFixtures(lg, off); lists[lg.key] = z.list; if (z.errs && z.errs.length) errs[lg.key] = String(z.errs.join("; ")).slice(0, 100); }
      catch (e) { lists[lg.key] = []; errs[lg.key] = String(e && e.message || e).slice(0, 100); }
      done++; if (onProgress) { try { onProgress(done, lgs.length); } catch (_e) {} }
    }
  }
  await Promise.all([lane(), lane(), lane(), lane(), lane(), lane()]);
  var bad = Object.keys(errs).length;
  if (lgs.length && bad >= lgs.length) throw new Error(errs[Object.keys(errs)[0]] || "fixture sources unreachable");

  var marketJobs = [];
  Object.keys(lists).forEach(function (lk) {
    (lists[lk] || []).forEach(function (f) { marketJobs.push({ league: lk, fixture: f }); });
  });
  var marketDone = 0, marketIndex = 0, filtered = {};
  async function marketLane() {
    while (marketIndex < marketJobs.length) {
      var job = marketJobs[marketIndex++];
      try {
        var state = await autoTotalMarketStatus(job.fixture, !!force);
        if (state.eligible) {
          (filtered[job.league] || (filtered[job.league] = [])).push(Object.assign({}, job.fixture, { availableMarkets: state.availableMarkets, marketLines: state.marketLines,
            marketCheckedAt: state.checkedAt || Date.now(), verifiedEvent: state.verifiedEvent || null, marketSnapshot: state.marketSnapshot || job.fixture.marketSnapshot || null, eligible: true }));
        } else if (state.error) {
          errs[job.league] = (errs[job.league] ? errs[job.league] + "; " : "") + "some market checks unavailable";
        }
      } catch (_e) {
        errs[job.league] = (errs[job.league] ? errs[job.league] + "; " : "") + "some market checks unavailable";
      }
      marketDone++;
      if (onProgress && marketJobs.length) { try { onProgress(lgs.length + marketDone, lgs.length + marketJobs.length); } catch (_e) {} }
    }
  }
  await Promise.all([marketLane(), marketLane(), marketLane(), marketLane(), marketLane(), marketLane()]);
  Object.keys(lists).forEach(function (lk) { lists[lk] = (filtered[lk] || []).sort(function (a, b) { return Number(a.start) - Number(b.start); }); });
  if (LCACHE[dk] && Number(LCACHE[dk].order) > _order) return LCACHE[dk]; /* a slower older scan never overwrites the fresh one */
  LCACHE[dk] = { at: Date.now(), order: _order, lists: lists, errs: errs, checkedFixtures: marketJobs.length, complete: false, coverageVerified: false, completenessReason: "Provider pagination and full-league fixture coverage are not independently verified." };
  try {
    var available = {};
    Object.keys(lists).forEach(function (lk) { if (lists[lk].length) available[lk] = lists[lk].length; });
    if (S && S.run) S.run.available[dk] = available;
  } catch (_e) {}
  return LCACHE[dk];
}
function seedAvailableGames(dk) {
  var cache = LCACHE[dk];
  if (!cache || !S || !S.games || S.run.forgot) return 0;
  var keep = Object.create(null), seeded = 0;
  Object.keys(cache.lists || {}).forEach(function (lk) {
    if (!BZ_LEAGUES[lk]) return;
    (cache.lists[lk] || []).forEach(function (f) {
      if (!f || !bzUpcomingFixture(f)) return;
      var key = lk + "|" + String(f.eventId || "");
      if (!f.eventId) return;
      keep[key] = 1;
      var g = S.games[key] || (S.games[key] = {
        key: key, league: lk, leagueLabel: leagueLabel(lk), value: String(f.eventId),
        home: f.home, away: f.away, eventDate: f.start, dayKey: dk,
        status: "pending", at: 0, bo: null, best: null, alts: []
      });
      Object.assign(g, {
        key: key, league: lk, leagueLabel: leagueLabel(lk), value: String(f.eventId),
        sportyBetIds: f.sportyBetIds || [f.eventId],
        bookEventId: f.bookEventId || f.sourceEventId || f.eventId,
        sourceEventId: f.sourceEventId || "", fixtureSource: f.src || "SportyBet",
       
        home: f.home, away: f.away, homeId: f.homeId || "", awayId: f.awayId || "", eventDate: f.start, dayKey: dk,
        espnId: f.espnId || "", homeEspn: f.homeEspn || "", awayEspn: f.awayEspn || "", ns: !!f.ns,
        availableMarkets: f.availableMarkets || bzAvail(null),
        marketLines: f.marketLines || null, marketSnapshot: f.marketSnapshot || null, verifiedEvent: f.verifiedEvent || null,
        eligible: f.eligible === true, marketCheckedAt: f.marketCheckedAt || Date.now()
      });
      if (g.best && BZ_ACTIVE_MARKETS.indexOf(String(g.best.marketKey || g.best.mk || "").toLowerCase()) < 0) {
        g.best = null; g.alts = []; g.status = "pending"; g.at = 0;
      }
      if (Array.isArray(g.alts)) g.alts = g.alts.filter(function (x) { return x && BZ_ACTIVE_MARKETS.indexOf(String(x.marketKey || x.mk || "").toLowerCase()) >= 0; });
      if (["gone", "noline", "error", "nodata"].indexOf(g.status) >= 0) { g.status = "pending"; g.err = ""; g.at = 0; }
      if (g.status === "play" && !g.best) g.status = "pending";
      delete g.prediction;
      seeded++;
    });
  });
  Object.keys(S.games).forEach(function (key) {
    var g = S.games[key];
    if (!g || g.dayKey !== dk || keep[key]) return;
    if (cache.errs && cache.errs[g.league]) return;
    delete S.games[key];
  });
  return seeded;
}
