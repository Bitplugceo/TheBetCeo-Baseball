/* PART of index.html. */
function trackerText() {
  if (archiveOldTrackedPicks(Date.now())) trackerSave();
  const picks = g_tracker && Array.isArray(g_tracker.picks) ? g_tracker.picks : [];
  const sorted = picks.slice().sort((a, b) => (Number(a.eventDate) || 0) - (Number(b.eventDate) || 0));
  const counts = sorted.reduce((o, p) => { const k = String(p.resultStatus || "pending").toLowerCase(); o[k] = (o[k] || 0) + 1; return o; }, {});
  const archived = sorted.filter((p) => !!p.archived || (isFiniteVal(bzEventTimeMs(p.eventDate)) && Date.now() - bzEventTimeMs(p.eventDate) >= BZ_TRACKER_ARCHIVE_AGE_MS)).length;
  const lines = ["BASEBALL ENGINE — COMPLETE TRACKED PICKS EXPORT", "Exported at: " + new Date().toISOString(), "Engine build: " + BZ_BUILD, "Total picks: " + sorted.length, "Active (<10 hours after start): " + (sorted.length - archived), "Archived (>=10 hours after start): " + archived, "Status counts: " + Object.keys(counts).sort().map(k => k + "=" + counts[k]).join(", "), "", "Each pick is a JSON object so no fields are lost during export. Archived records are retained in this full export.", ""];
  sorted.forEach((p, i) => { lines.push("===== PICK " + (i + 1) + " / " + sorted.length + " ====="); try { lines.push(JSON.stringify(p, (k, v) => typeof v === "number" && !Number.isFinite(v) ? String(v) : v, 2)); } catch (_e) { lines.push(String(p)); } lines.push(""); });
  return reportText() + lines.join("\n");
}
function copyText(t) {
  const fallback = () => { const ta = document.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; ta.style.left = "-9999px"; document.body.appendChild(ta); let ok = false; try { ta.select(); ta.setSelectionRange(0, ta.value.length); ok = document.execCommand("copy"); } catch (_e) {} finally { ta.remove(); } return ok; };
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).catch(() => { if (!fallback()) throw new Error("Clipboard unavailable; use Save as .txt."); });
  if (!fallback()) return Promise.reject(new Error("Clipboard unavailable; use Save as .txt."));
  return Promise.resolve();
}
function saveTrackerTextFile() {
  const text = trackerText();
  const blob = new Blob(["\uFEFF", text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob); const a = document.createElement("a");
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  a.href = url; a.download = "baseball-tracked-picks-" + stamp + ".txt"; a.style.display = "none";
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function openTrackerExportChooser() {
  const modal = document.getElementById("trackerExportChooser"); if (!modal) return;
  const picks = g_tracker && Array.isArray(g_tracker.picks) ? g_tracker.picks : [];
  const summary = document.getElementById("trackerExportSummary"), status = document.getElementById("trackerExportStatus");
  if (summary) summary.textContent = picks.length + " tracked picks ready to export.";
  if (status) status.textContent = "Choose Copy all text or Save as .txt.";
  modal.classList.add("open"); modal.setAttribute("aria-hidden", "false"); bzSyncBodyScrollLock();
}
let g_scrollLockY = 0;
