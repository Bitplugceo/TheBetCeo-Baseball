/* PART of index.html. */
function bzTimestampMs(v) {
  if (v == null || v === "") return NaNv;
  const n = Number(v);
  if (Number.isFinite(n) && n > 0) return n < 1e12 ? n * 1000 : n;
  const d = Date.parse(String(v)); return Number.isFinite(d) ? d : NaNv;
}
/* LOCKED INPUT bzUpcomingFixture: owner order, do not change. */
function bzUpcomingFixture(f, now) {
  const start = bzTimestampMs(f && (f.start != null ? f.start : f.eventDate));
  const cutoff = Number.isFinite(Number(now)) ? Number(now) : Date.now();
  return Number.isFinite(start) && start > cutoff;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bzSportyPrematchStatus: owner order, do not change. */
function bzSportyPrematchStatus(ev, fixtureStart) {
  const status = ev && ev.status;
  if (status != null && String(status).trim() !== "" && Number.isFinite(Number(status)) && Number(status) !== 0)
    return { ok: false, started: Number(status) === 1, reason: Number(status) === 1 ? "SportyBet confirms this match is live/in-play; prematch prices are locked." : "SportyBet event status is " + String(status) + "; only prematch status 0 is accepted." };
  const statusText = String(ev && (ev.matchStatus || ev.statusName || ev.statusText) || "").trim();
  if (statusText && !/not[ _-]?started|scheduled|upcoming|prematch/i.test(statusText) && /live|in[ _-]?play|break|set\s*\d|ended|finished|closed|cancel|abandon|walkover|retired|suspend/i.test(statusText))
    return { ok: false, started: /live|in[ _-]?play|break|set\s*\d|ended|finished/i.test(statusText), reason: "SportyBet event status is " + statusText + "; prematch prices are not accepted." };
  const evStart = bzTimestampMs(ev && (ev.estimateStartTime != null ? ev.estimateStartTime : ev.startTime != null ? ev.startTime : ev.scheduledStartTime));
  if (!Number.isFinite(evStart)) return { ok: false, started: false, reason: "SportyBet event has no readable start time; its identity cannot be verified from the team names alone." };
  if (evStart <= Date.now()) return { ok: false, started: true, reason: "SportyBet event has reached its scheduled start; prematch prices are locked." };
  const fixtureMs = bzTimestampMs(fixtureStart);
  if (Number.isFinite(fixtureMs) && Math.abs(evStart - fixtureMs) > 2 * 36e5) return { ok: false, started: false, reason: "SportyBet event start time does not match the selected fixture; it may be another game of the same teams." };
  return { ok: true, started: false, reason: "" };
}
/* END LOCKED INPUT */
