/* PART of index.html. */
/* LOCKED INPUT bzSportyParticipants: owner order, do not change. */
function bzSportyParticipants(ev) {
  const home = String(ev && (ev.homeTeamName || ev.home && ev.home.name || ev.homeTeam && ev.homeTeam.name || ev.competitor1 && ev.competitor1.name) || "").trim();
  const away = String(ev && (ev.awayTeamName || ev.away && ev.away.name || ev.awayTeam && ev.awayTeam.name || ev.competitor2 && ev.competitor2.name) || "").trim();
  return { home, away };
}
/* END LOCKED INPUT */
/* LOCKED INPUT bzSportyParticipantIds: owner order, do not change. */
function bzSportyParticipantIds(ev) {
  const home = String(ev && (ev.homeTeamId || ev.homeId || ev.home && (ev.home.id || ev.home.teamId) || ev.homeTeam && (ev.homeTeam.id || ev.homeTeam.teamId) || ev.competitor1 && ev.competitor1.id) || "");
  const away = String(ev && (ev.awayTeamId || ev.awayId || ev.away && (ev.away.id || ev.away.teamId) || ev.awayTeam && (ev.awayTeam.id || ev.awayTeam.teamId) || ev.competitor2 && ev.competitor2.id) || "");
  return { home, away };
}
/* END LOCKED INPUT */
/* LOCKED INPUT bzFetchVerifiedPrematchEvent: owner order, do not change. */
async function bzFetchVerifiedPrematchEvent(f, fresh) {
  const ids = [];
  if (Array.isArray(f && f.sportyBetIds)) f.sportyBetIds.forEach((v) => bzAddSportyId(ids, v, true));
  bzSportyIdCandidates(f || {}).forEach((v) => bzAddSportyId(ids, v, true));
  [f && f.sourceEventId, f && f.bookEventId].forEach((v) => bzAddSportyId(ids, v, true));
  if (f && /^\d{2,}$/.test(String(f.eventId || "")) && !ids.includes(String(f.eventId))) ids.unshift(String(f.eventId));
  const candidates = [...new Set(ids)].filter((x) => /^\d{2,}$/.test(x) || /^[A-Za-z0-9][A-Za-z0-9:._/-]{1,127}$/.test(x));
  const legacyRefs = [...new Set([
    f && f.sourceEventId, f && f.eventId, f && f.bookEventId,
    ...(Array.isArray(f && f.sportyBetIds) ? f.sportyBetIds : [])
  ].map((v) => String(v == null ? "" : v).trim()).filter((v) => /^sr:match:\d+$/i.test(v)))];

  const errs = []; let sawTransient = false, verifiedWithoutMarkets = null;
  const isNet = (e) => /HTTP (408|429|5\d\d)|abort|failed to fetch|networkerror|network request|timed? ?out|load failed/i.test(String(e && e.message || e));
  const verify = (ev, id, legacyRef) => {
    if (!ev || typeof ev !== "object") return null;
    const bridge = window.__bzEngineBridge;
    if (!bridge || typeof bridge.matchIdentity !== "function") return { fatal: "The shared SportyBet market validator did not initialise. Reload the engine before fetching markets." };
    const participants = bzSportyParticipants(ev), providerIds = bzSportyParticipantIds(ev);
    if (!participants.home || !participants.away) {
      errs.push(id + ": event response did not include both participant names; exact fixture identity cannot be verified");
      return null;
    }
    const fixtureHomeId = String(f.homeId || f.homeTeamId || ""), fixtureAwayId = String(f.awayId || f.awayTeamId || "");
    let identity;
    if (fixtureHomeId && fixtureAwayId && providerIds.home && providerIds.away) {
      const direct = providerIds.home === fixtureHomeId && providerIds.away === fixtureAwayId;
      const reverse = providerIds.home === fixtureAwayId && providerIds.away === fixtureHomeId;
      if (!direct && !reverse) {
        errs.push(id + ": returned participant IDs do not match the selected SportyBet fixture");
        return null;
      }
      identity = { ok: true, orientationVerified: direct, mode: "id", reversed: reverse };
    } else {
      identity = bridge.matchIdentity(participants.home, participants.away, f.home, f.away);
      if (!identity.ok) {
        errs.push(id + ": returned event participants do not match " + f.home + " v " + f.away);
        return null;
      }
      identity.mode = "name";
    }
    const prematch = bzSportyPrematchStatus(ev, f.start);
    if (!prematch.ok) return { rejected: true, err: prematch.reason, started: !!prematch.started, id };
    const fallbackRef = legacyRef || f.bookEventId || f.sourceEventId || id;
    const bookEventId = bzSportyBookEventRef(ev, fallbackRef);
    const result = { ev, id, bookEventId, identity, err: "" };
    if (!Array.isArray(ev.markets) || !ev.markets.length) {
      errs.push(id + ": event identity verified, but the response contained no markets");
      return Object.assign(result, { noMarkets: true });
    }
    return result;
  };

  for (const id of candidates) {
    let ev = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        ev = await sportyTT("event?id=" + encodeURIComponent(id) + "&live=0", fresh ? 1 : 12000, 15000);
        break;
      } catch (e) {
        errs.push(id + ": " + String(e && e.message || e));
        if (isNet(e)) {
          sawTransient = true;
          if (attempt === 0 && !/HTTP 429\b/.test(String(e && e.message || e))) continue; /* a rate limit is never retried at once */
        }
        break;
      }
    }
    const checked = verify(ev, id, "");
    if (checked && checked.fatal) return { err: checked.fatal, transient: false };
    if (checked && checked.rejected) return checked;
    if (checked && checked.noMarkets) { if (!verifiedWithoutMarkets) verifiedWithoutMarkets = checked; continue; }
    if (checked) return checked;
  }

  for (const ref of legacyRefs) {
    try {
      const ev = await sportyTT("event?id=" + encodeURIComponent(ref) + "&live=0", fresh ? 1 : 12000, 15000);
      const checked = verify(ev, ref, ref);
      if (checked && checked.fatal) return { err: checked.fatal, transient: false };
      if (checked && checked.rejected) return checked;
      if (checked && checked.noMarkets) { if (!verifiedWithoutMarkets) verifiedWithoutMarkets = checked; continue; }
      if (checked) return checked;
    } catch (e) {
      errs.push(ref + " legacy: " + String(e && e.message || e));
