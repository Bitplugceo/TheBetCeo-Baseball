/* PART of index.html. */

function openManualSettle(p) {
  const o = document.getElementById("manualSettleOverlay"); if (!o) return;
  document.getElementById("manualSettleTitle").textContent = "Settle pick"; document.getElementById("manualSettleMatch").textContent = p.homeTeam + " v " + p.awayTeam;
  document.getElementById("manualSettleMarket").textContent = p.market + " · " + p.pick + " — " + (p.marketKey === "h1" ? "enter both teams' runs after five innings (or their total)" : bzSided(p.marketKey) ? "enter both teams' final scores (extra innings included)" : p.marketKey === "tth" ? "enter both final scores, or the home team's runs" : p.marketKey === "tta" ? "enter both final scores, or the away team's runs" : "enter both teams' final scores (or the game total), extra innings included");
  document.getElementById("manualSettleLabelA").textContent = p.homeTeam || "Home team"; document.getElementById("manualSettleLabelB").textContent = p.awayTeam || "Away team";
  ["manualSettleInputA", "manualSettleInputB", "manualSettleInput"].forEach((id) => setVal(id, "")); document.getElementById("manualSettleMarket").style.color = "";
  o.classList.add("open"); o.setAttribute("aria-hidden", "false"); o.style.display = "flex";
  const close = () => { o.classList.remove("open"); o.setAttribute("aria-hidden", "true"); o.style.display = ""; };
  document.getElementById("manualSettleCancelBtn").onclick = close;
  document.getElementById("manualSettleOkBtn").onclick = () => {
    /* the list may have changed while this window stood open: the result goes to the pick as it is now, never to an old copy */
    { const now = g_tracker.picks.find((x) => x.signature === p.signature); if (!now) { addIssue("Manual settle: this pick is no longer in your list. Nothing was saved."); alert("This pick is no longer in your list (deleted, perhaps on another phone). Nothing was saved."); close(); return; } p = now; }
    const aRaw = String(document.getElementById("manualSettleInputA").value).trim(), bRaw = String(document.getElementById("manualSettleInputB").value).trim(), single = String(document.getElementById("manualSettleInput").value).trim().toUpperCase();
    let actual = NaNv; const both = /^\d+$/.test(aRaw) && /^\d+$/.test(bRaw), mkS = p.marketKey;
    if (both) actual = mkS === "tth" ? Number(aRaw) : mkS === "tta" ? Number(bRaw) : bzSided(mkS) ? Number(aRaw) - Number(bRaw) : Number(aRaw) + Number(bRaw); else if (aRaw === "" && bRaw === "" && /^\d+$/.test(single) && !bzSided(mkS)) actual = Number(single);
    const early = [p.awaitFinal, p.soFar, p.score], was = p.actual;
    const refuse = (msg) => { ["awaitFinal", "soFar", "score"].forEach((k, i) => { if (early[i] !== undefined) p[k] = early[i]; }); if (by !== undefined) p.settledBy = by; addIssue(msg); const m = document.getElementById("manualSettleMarket"); if (m) { m.textContent = "⚠ " + msg; m.style.color = "#d92d2a"; } };
    delete p.awaitFinal; delete p.soFar; delete p.score;
    const by = p.settledBy; delete p.settledBy; /* the result is yours now */
    if (single === "PENDING") { p.resultStatus = "pending"; p.actual = NaNv; delete p.settledAt; delete p.manual; p.handBackAt = Date.now(); }
    else if (["WIN", "LOSS", "VOID"].includes(single) || single === "PUSH") { p.resultStatus = single.toLowerCase(); p.settledAt = Date.now(); p.manual = true; if (single === "VOID" || bzResultStatusForActual(p, was) !== p.resultStatus) p.actual = NaNv; }
    else if (Number.isSafeInteger(actual)) {
      const st = bzResultStatusForActual(p, actual); if (!st) return refuse("Manual settle refused: this pick has no usable line or side. Pick left unchanged.");
      p.actual = actual; p.resultStatus = st; if (both) p.score = Number(aRaw) + " - " + Number(bRaw);
      p.settledAt = Date.now(); p.manual = true;
    }
    else return refuse("Manual settle refused: enter both teams' whole-number scores (or one whole-number total; the handicap needs both). Pick left unchanged.");
    p.synced = false; trackerSave(); renderTracker(); close(); syncPicksToWorker();
  };
}
/* the report page as it stands on the screen, for the copy; nothing on another page */
function reportText() { const el = isTrackerReportView() ? document.getElementById("trackerAnalyticsPanel") : null, said = el ? String(el.innerText || el.textContent || "").trim() : ""; return said ? "REPORT, " + new Date().toLocaleString() + "\n\n" + said + "\n\nPICKS\n" : ""; }
