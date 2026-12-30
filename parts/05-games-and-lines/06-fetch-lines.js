/* PART of index.html. */
/* Design (owner's order of 30 December 2026: the latest line counts): the match list carries the lines the server has kept. They stand on the screen at once; when they were read more than ten minutes ago the
   bookmakers are asked for this game at the same moment, and what they say takes their place. */
const BZ_LIST_YOUNG_MS = 10 * 60000;
function bzListYoung(v) { const age = Date.now() - Number(v && v.checkedAt); return !!(v && v.ev) && age >= -60000 && age < BZ_LIST_YOUNG_MS; }
/* LOCKED INPUT fetchLines: owner order, do not change. */
async function fetchLines(forceRefresh) {
  const f = AppState.fixture, lg = curLeague();
  if (!lg || !f) { marketStatus("Choose a SportyBet fixture above.", true); return; }
  setTag("mAutoTag", false);
  const listed = !forceRefresh && f.verifiedEvent && f.verifiedEvent.ev ? f.verifiedEvent : null;
  if (listed) bzShowLines(f, listed);
  if (bzListYoung(listed)) return;
  const result = await bzFetchVerifiedPrematchEvent(f, !!forceRefresh);
  if (AppState.fixture !== f) { engineDebug("market lookup discarded (match changed)"); return; }
  if (listed && !(result && (result.ev || result.rejected))) return; /* nobody answers now: the kept lines count */
  if (listed && result.ev && !(Array.isArray(result.ev.markets) && result.ev.markets.length)) return;
  bzShowLines(f, result);
}
/* END LOCKED INPUT */
/* LOCKED INPUT bzShowLines: owner order, do not change. */
function bzShowLines(f, result) {
  if (!result || !result.ev) {
    AppState.odds = null; AppState.marketSnapshot = null; BZ_ALL_LINE_INPUTS.forEach((id) => setVal(id, ""));
    marketStatus(((result && result.err) || "SportyBet event verification failed.") + " No line has been assumed.", true); return;
  }
  const ev = result.ev, bookEventId = result.bookEventId;
  AppState.sportyEvent = ev; AppState.sportyEventLookupId = result.id;
  const lines = bzLinesFromMarkets(Array.isArray(ev.markets) ? ev.markets : [], bookEventId, ev);
  const checkedAt = Number(result.checkedAt || ev.checkedAt) || Date.now();
  AppState.marketSnapshot = { ev, id: result.id, bookEventId, checkedAt, fixtureId: String(f.eventId || "") };
  AppState.odds = Object.assign({ eventId: bookEventId, lookupId: result.id, verified: true, fetchedAt: checkedAt, snapshotAt: Number(result.checkedAt || ev.checkedAt) || 0 }, lines);
  bzFillLineBoxes(lines);
  const have = BZ_ACTIVE_MARKETS.filter((mk) => lines[mk]);
  if (!have.length) { setTag("mAutoTag", false); marketStatus("The match is listed, but none of the five markets is open yet.", true); return; }
  setTag("mAutoTag", true);
  marketStatus("Lines: " + have.map((mk) => BZ_MARKETS[mk].label + " " + bzLineBoxValue(mk, lines[mk].line)).join("; ") + (have.length < BZ_ACTIVE_MARKETS.length ? ". Not listed: " + BZ_ACTIVE_MARKETS.filter((mk) => !lines[mk]).map((mk) => BZ_MARKETS[mk].label).join(", ") + "." : "."), false);
}
/* END LOCKED INPUT */
