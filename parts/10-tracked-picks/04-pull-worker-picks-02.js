/* PART of index.html. */
async function pullWorkerPicks(must) {
  try {
    const key = (() => { try { return localStorage.getItem("BZ_SYNC_KEY") || ""; } catch (_e) { return ""; } })();
    /* Design: the first read on a device takes the whole month, later ones only the days a game can still settle in. */
    const known = g_tracker.picks.some((p) => p.src === "shadow") && Date.now() - Number(localStorage.getItem("BZ_PICKS_FULL_AT") || 0) < 7 * 86400000;
    const r = await fetch(BZ_WORKER_URL + "/bz/picks?since=" + (Date.now() - (known ? 9 : 30) * 86400000) + "&_=" + Date.now(), { signal: AbortSignal.timeout(15000), cache: "no-store", headers: key ? { "X-BZ-Key": key } : {} }); const j = await r.json(); if (!j || !j.ok) throw new Error("the server did not hand out the picks"); window.__bzPullFailed = false;
    let added = 0, upd = 0; const gone = new Map(); (j.deleted || []).concat(bzDelOut()).forEach((x) => { if (x && typeof x.sig === "string" && Number(x.at) > (gone.get(x.sig) || 0)) gone.set(x.sig, Number(x.at)); }); /* the newest deletion counts */
    if (gone.size) { const n = g_tracker.picks.length; g_tracker.picks = g_tracker.picks.filter((p) => !(gone.has(p.signature) && !(Math.max(Number(p.createdAt) || 0, Number(p.back) || 0) > gone.get(p.signature)))); if (g_tracker.picks.length !== n) upd++; }
    const have = new Map(g_tracker.picks.map((p) => [p.signature, p]));
    (j.rows || []).forEach((x) => {
      if (gone.has(x.sig) && !(Math.max(Number(x.created) || 0, Number(x.back) || 0) > gone.get(x.sig))) return;
      if (!x.src) return; const mk = String(x.mk || ""); if (BZ_KNOWN_MARKETS.indexOf(mk) < 0) return; const ex = have.get(x.sig);
      /* Design: Your pick and the auto run's same bet stay one row, shown as Auto. */
      if (ex && !ex.src && x.src === "shadow" && ex.side === x.side && Number(ex.line) === Number(x.line)) { ex.src = "shadow"; ex.autoPick = true; upd++; }
      if (ex && bzOnePick.take(ex, { side: x.side, dq: x.dq || undefined, movedAt: x.moved, openLine: x.open, nowOff: x.off === true ? true : undefined, nowLine: x.offLine, line: x.line, pick: x.pick, proj: x.proj, edge: x.edge, prob: x.prob, grade: x.grade })) upd++;
      if (ex && ex.manual !== true && ex.settledBy === "server" && String(x.status) !== ex.resultStatus && x.status) { const open = x.status === "pending"; ex.resultStatus = x.status; ex.actual = !open && isFiniteVal(x.actual) ? Number(x.actual) : NaNv; ["score", "settledAt", "settledBy"].forEach((k) => { delete ex[k]; }); if (!open) { ex.settledAt = Number(x.settled) || Date.now(); ex.settledBy = "server"; if (bzScoreOk(x.score)) ex.score = x.score; } upd++; }
      if (ex) { if (ex.src === x.src && ex.awaitFinal === true && x.status === "void") { bzVoid(ex); upd++; } if (ex.src === x.src && ex.awaitFinal === true && isFiniteVal(x.actual) && /^(win|loss|push)$/.test(String(x.status)) && bzFinalizeEarly(ex, x.actual, "worker-validated", x.score)) upd++; if (ex.src === x.src && ex.nowOff !== true && ex.resultStatus === "pending" && x.status && x.status !== "pending") { ex.resultStatus = x.status; ex.actual = isFiniteVal(x.actual) ? x.actual : NaNv; if (bzScoreOk(x.score)) ex.score = x.score; ex.settledAt = x.settled || Date.now(); ex.settledBy = "server"; upd++; } if (!isFiniteVal(ex.prob) && isFiniteVal(x.prob)) { ex.prob = Number(x.prob); if (isFiniteVal(x.midLine)) ex.midLine = Number(x.midLine); upd++; } return; }
      if (!BZ_IMPORT_WORKER_PICKS && x.src !== "shadow") return;
      if (x.play === false) return;
      const lean = false;
      g_tracker.picks.push({ signature: x.sig, eventId: x.id, leagueKey: leagueKeyOf(x.lg || ""), league: x.lg, lk: x.lk || leagueKeyOf(x.lg || ""), espnId: String(x.espnId || ""), hid: String(x.hid || ""), homeTeam: x.h || "Home", awayTeam: x.a || "Away", pairKey: [normName(x.h || ""), normName(x.a || "")].sort().join("|"), eventDate: x.start, createdAt: x.created, marketKey: mk, market: BZ_MARKETS[mk].label, line: x.line, paid: PriceRule.price(x.paid) || undefined, priceReceipt: PriceReceipt.clean(x.receipt) || undefined, dq: x.dq || undefined, side: x.side, pick: x.pick || bzPickText(mk, x.side, x.line), grade: x.grade || (lean ? "LEAN" : "PLAY"), proj: isFiniteVal(x.proj) ? x.proj : NaNv, edge: isFiniteVal(x.edge) ? x.edge : NaNv, autoPick: x.src === "shadow", lean, src: x.src, mv: x.mv, resultStatus: x.status || "pending", actual: isFiniteVal(x.actual) ? x.actual : NaNv, synced: true, prob: isFiniteVal(x.prob) ? Number(x.prob) : NaNv, midLine: isFiniteVal(x.midLine) ? Number(x.midLine) : undefined, score: bzScoreOk(x.score) ? x.score : undefined }); if (x.status && x.status !== "pending") Object.assign(g_tracker.picks[g_tracker.picks.length - 1], { settledAt: Number(x.settled) || Date.now(), settledBy: "server" }); if (Number(x.moved) > 0) Object.assign(g_tracker.picks[g_tracker.picks.length - 1], { movedAt: x.moved, openLine: x.open }, x.off === true ? { nowOff: true, nowLine: x.offLine } : {});
      added++;
    });
    if (bzMainLineOnly()) { upd++; syncPicksToWorker(); }
    if (added || upd) { g_tracker.picks.sort((a, b) => b.eventDate - a.eventDate); trackerSave(); renderTracker(); }
    /* only when they are really saved: the whole month is read again otherwise */
    if (!known && !(window.__bzSaveFailures > 0)) { try { localStorage.setItem("BZ_PICKS_FULL_AT", String(Date.now())); } catch (_e) {} }
    return added;
  } catch (e) { window.__bzPullFailed = true; reportSoftFailure("worker-picks-pull", e); if (must) throw e; return 0; }
}
