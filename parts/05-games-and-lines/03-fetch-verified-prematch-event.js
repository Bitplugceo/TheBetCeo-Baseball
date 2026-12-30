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
      if (isNet(e)) sawTransient = true;
    }
  }

  if (verifiedWithoutMarkets) return verifiedWithoutMarkets;
  if (!candidates.length && !legacyRefs.length)
    return { err: "No usable SportyBet event reference was attached to this fixture. Refresh the fixture list; no event ID will be guessed.", transient: false };
  const blocked = errs.some((x) => /HTTP 403/.test(String(x)));
  return {
    err: (blocked
      ? "SportyBet is blocking the Worker's event requests (HTTP 403 anti-bot). Update the Worker's SportyBet fetch to send a browser User-Agent. Fixtures and history still load; fixtures whose prices are already in the SportyBet list feed still auto-fill."
      : sawTransient
      ? "SportyBet worker/network request failed for the available event references; retry."
      : "SportyBet could not return a verified event for this fixture. Refresh fixtures and retry.")
      + (errs.length ? " Details: " + errs.slice(0, 4).join("; ") : ""),
    transient: sawTransient
  };
}
/* END LOCKED INPUT */

/* LOCKED INPUT bzFixtureFromEvent: owner order, do not change. */
function bzFixtureFromEvent(ev, lg) {
  if (!ev || typeof ev !== "object") return null;
  const p = bzSportyParticipants(ev), ids = bzSportyParticipantIds(ev);
  const start = bzTimestampMs(ev.estimateStartTime != null ? ev.estimateStartTime : ev.startTime);
  const eventId = String(ev.eventId || "").trim();
  if (!eventId || !p.home || !p.away || !Number.isFinite(start) || normName(p.home) === normName(p.away)) return null;
  const st = Number(ev.status); if (Number.isFinite(st) && st !== 0) return null;
  if (/live|in[ _-]?play|ended|finished|closed|cancel|abandon|postpon|suspend|interrupt/i.test(String(ev.matchStatus || ""))) return null;
  const e = ev.espn && typeof ev.espn === "object" ? ev.espn : null;
  const f = { eventId, bookEventId: bzSportyBookEventRef(ev, eventId), sourceEventId: eventId, sportyBetIds: bzSportyIdCandidates(ev),
    home: p.home, away: p.away, homeId: ids.home, awayId: ids.away, start, lk: lg.key, league: lg.name, leagueName: lg.name,
    espnId: e && /^\d+$/.test(String(e.id)) ? String(e.id) : "", homeEspn: e && /^\d+$/.test(String(e.home)) ? String(e.home) : "", awayEspn: e && /^\d+$/.test(String(e.away)) ? String(e.away) : "",
    ns: !!(e && e.ns), src: "SportyBet", eligible: true, markets: Array.isArray(ev.markets) ? ev.markets : [], marketCheckedAt: Number(ev.checkedAt || 0) };
  f.verifiedEvent = bzVerifiedEventFromRawListMarkets(f);
  return f;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bzSportyListRows: owner order, do not change. */
function bzSportyListRows(data, lg) {
  const out = [], seen = new Map();
  (Array.isArray(data) ? data : data && Array.isArray(data.tournaments) ? data.tournaments : []).forEach((t) => (Array.isArray(t && t.events) ? t.events : []).forEach((ev) => {
    const k = String(ev && ev.lk || t.key || "");
    if (k && k !== lg.key) return;
    const f = bzFixtureFromEvent(ev, lg); if (!f) return;
    const key = f.eventId + "|" + f.start, was = seen.get(key);
    if (was === undefined) { seen.set(key, out.length); out.push(f); return; }
    /* the same game twice: the copy with lines, or the one checked later, counts — never the stale first copy alone */
    const old = out[was];
    if ((!old.verifiedEvent && f.verifiedEvent) || Number(f.marketCheckedAt || 0) > Number(old.marketCheckedAt || 0)) out[was] = f;
  }));
  return out;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bzVerifiedEventFromRawListMarkets: owner order, do not change. */
function bzVerifiedEventFromRawListMarkets(f) {
  const raw = Array.isArray(f && f.markets) ? f.markets : null;
  if (!raw || !raw.length) return null;
  const eventId = String(f.bookEventId || f.eventId || "").trim(); if (!eventId) return null;
  if (!(Number(f.start) > Date.now())) return null;
  const ev = { eventId, homeTeamName: String(f.home || ""), awayTeamName: String(f.away || ""), homeTeamId: String(f.homeId || ""), awayTeamId: String(f.awayId || ""), markets: raw };
  const any = BZ_ACTIVE_MARKETS.some((mk) => bzLineBookable(pickMainLine(raw, mk, eventId, ev)));
  if (!any) return null;
  return { ev, id: String(f.eventId || eventId), bookEventId: eventId, checkedAt: Number(f.marketCheckedAt) || Date.now(), started: false, verifiedFromListSnapshot: true };
}
/* END LOCKED INPUT */
/* LOCKED INPUT bzVerifiedEventFromFixtureSnapshot: owner order, do not change. */
function bzVerifiedEventFromFixtureSnapshot(f) { return bzVerifiedEventFromRawListMarkets(f); }
/* END LOCKED INPUT */
function bzLineBookable(x) {
  const validBook = (b) => !!(b && b.eventId && b.marketId && b.outcomeId && (String(b.marketId) === "251" || String(b.specifier == null ? "" : b.specifier).trim()));
  const ob = x && x.overBook, ub = x && x.underBook;
  return !!(x && Number.isFinite(Number(x.line)) && !bzIsQuarterLine(Number(x.line)) &&
    validBook(ob) && validBook(ub) && String(ob.eventId) === String(ub.eventId) && String(ob.marketId) === String(ub.marketId) &&
    String(ob.specifier) === String(ub.specifier) && String(ob.outcomeId) !== String(ub.outcomeId));
}

const BZ_HIST_TTL_MS = 10 * 60000, BZ_H2H_TTL_MS = 6 * 3600000;
function bzBucket(ms, size) { return Math.floor(Number(ms || Date.now()) / size) * size; }
