/* PART of index.html. */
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
  const validBook = (b) => !!(b && b.eventId && ["258","276","260","261","256"].includes(String(b.marketId)) && b.outcomeId && String(b.specifier == null ? "" : b.specifier).trim()); /* winner never */
  const ob = x && x.overBook, ub = x && x.underBook;
  return !!(x && Number.isFinite(Number(x.line)) && !bzIsQuarterLine(Number(x.line)) &&
    validBook(ob) && validBook(ub) && String(ob.eventId) === String(ub.eventId) && String(ob.marketId) === String(ub.marketId) &&
    String(ob.specifier) === String(ub.specifier) && String(ob.outcomeId) !== String(ub.outcomeId));
}

const BZ_HIST_TTL_MS = 10 * 60000, BZ_H2H_TTL_MS = 6 * 3600000;
function bzBucket(ms, size) { return Math.floor(Number(ms || Date.now()) / size) * size; }
