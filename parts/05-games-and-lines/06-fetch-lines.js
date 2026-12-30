/* PART of index.html. */
/* LOCKED INPUT fetchLines: owner order, do not change. */
async function fetchLines(forceRefresh) {
  const f = AppState.fixture, lg = curLeague();
  if (!lg || !f) { marketStatus("Choose a SportyBet fixture above.", true); return; }
  setTag("mAutoTag", false);
  let result = !forceRefresh && f.verifiedEvent && f.verifiedEvent.ev ? f.verifiedEvent : null;
  if (!result) result = await bzFetchVerifiedPrematchEvent(f, !!forceRefresh);
  if (AppState.fixture !== f) { engineDebug("market lookup discarded (match changed)"); return; }
  if (!result || !result.ev) {
    AppState.odds = null; AppState.marketSnapshot = null; BZ_ALL_LINE_INPUTS.forEach((id) => setVal(id, ""));
    marketStatus(((result && result.err) || "SportyBet event verification failed.") + " No line has been assumed.", true); return;
  }
  const ev = result.ev, bookEventId = result.bookEventId;
  AppState.sportyEvent = ev; AppState.sportyEventLookupId = result.id;
  const lines = bzLinesFromMarkets(Array.isArray(ev.markets) ? ev.markets : [], bookEventId, ev);
  const checkedAt = Date.now();
  AppState.marketSnapshot = { ev, id: result.id, bookEventId, checkedAt, fixtureId: String(f.eventId || "") };
  AppState.odds = Object.assign({ eventId: bookEventId, lookupId: result.id, verified: true, fetchedAt: checkedAt, snapshotAt: Number(result.checkedAt) || 0 }, lines);
  bzFillLineBoxes(lines);
  const have = BZ_ACTIVE_MARKETS.filter((mk) => lines[mk]);
  if (!have.length) { setTag("mAutoTag", false); marketStatus("The match is listed, but none of the five markets is open yet.", true); return; }
  setTag("mAutoTag", true);
  marketStatus("SportyBet lines: " + have.map((mk) => BZ_MARKETS[mk].label + " " + bzLineBoxValue(mk, lines[mk].line)).join("; ") + (have.length < BZ_ACTIVE_MARKETS.length ? ". Not listed: " + BZ_ACTIVE_MARKETS.filter((mk) => !lines[mk]).map((mk) => BZ_MARKETS[mk].label).join(", ") + "." : "."), false);
}
/* END LOCKED INPUT */
