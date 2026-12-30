/* PART of index.html. */
function normName(n) { const t = String(n == null ? "" : n).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(); return t ? t.split(" ").filter(Boolean).sort().join(" ") : ""; }
function bzTok(n) { const t = String(n == null ? "" : n).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(); return t ? t.split(" ").filter(Boolean) : []; }
function bzFoldTok(t) { return t.replace(/kh/g, "h").replace(/ph/g, "f").replace(/ck/g, "k").replace(/[yj]/g, "i").replace(/w/g, "v").replace(/x/g, "ks").replace(/(.)\1+/g, "$1"); }
function statsSig() { return ["a", "b"].map((s) => PLAYER_FIELDS.map((f) => String((document.getElementById(s + f) || {}).value || "")).join("|")).join("#") + "#" + BZ_H2H_IDS.map((id) => String((document.getElementById(id) || {}).value || "")).join("|"); }
function wilson(w, n) { if (!(n > 0)) return { lo: NaNv, hi: NaNv }; const z = 1.96, p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), r = z * Math.sqrt((p * (1 - p) + z * z / (4 * n)) / n); return { lo: (c - r) / d, hi: (c + r) / d }; }

const AppState = { fixtures: [], fixture: null, h2hSets: null, lastFetch: null, sportyEvent: null, sportyEventLookupId: null, marketSnapshot: null, odds: null, hist: null };
const PLAYER_FIELDS = ["FTScored", "FTAllowed", "1HScored", "1HAllowed"];
function setVal(id, v) { const el = document.getElementById(id); if (el) el.value = v; }
function setTag(id, on) { const el = document.getElementById(id); if (el) el.style.display = on ? "inline-block" : "none"; }
function fmtDT(ms) { const d = new Date(ms == null || ms === "" ? NaN : Number(ms)); if (!isFinite(d.getTime())) return "time not known"; return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) + " at " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true }); }
function fmtT(ms) { const d = new Date(ms == null || ms === "" ? NaN : Number(ms)); return isFinite(d.getTime()) ? d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true }) : "time not known"; }
function setStatusHTML(html, type) { const el = document.getElementById("fetchStatus"); if (!el) return; el.className = type || ""; el.style.color = ""; el.innerHTML = html || ""; }
function fetchSpin(msg) { try { BZDB.log("FETCH", "FETCH", msg); } catch (_e) {} setStatusHTML('<span class="spinner"></span>' + escapeHtml(msg), "loading"); }
function fetchDone(msg, bad) { try { BZDB.log(bad ? "WARN" : "SUCCESS", "FETCH", msg); } catch (_e) {} setStatusHTML('<div style="font-weight:bold;">' + escapeHtml(msg) + "</div>", bad ? "err" : "ok"); if (bad) addIssue(msg); }
function marketStatus(msg, bad) {
  try { BZDB.log(bad ? "WARN" : "FILL", "MARKET", msg); } catch (_e) {}
  const el = document.getElementById("marketAutoStatus"); if (!el) return;
  const show = bad === true && msg;
  el.textContent = show ? (/Choose a SportyBet fixture/.test(msg) ? "Select a match above." : "Market lines unavailable — enter them manually.") : "";
  el.style.color = show ? "#8a5a00" : ""; el.style.display = show ? "block" : "none";
}
function setStatus(id, msg, bad) { const el = document.getElementById(id); if (!el) return; el.textContent = msg; el.style.color = bad ? "#ff5c61" : ""; if (bad) addIssue(msg); }

function makeSectionsCollapsible() {
  document.querySelectorAll(".section").forEach((section) => {
    if (section.dataset.collapsibleReady === "1") return;
    const heading = section.querySelector("h3"); if (!heading) return;
    section.dataset.collapsibleReady = "1";
    const titleHTML = heading.innerHTML; const body = document.createElement("div"); body.className = "section-body";
    [...section.childNodes].forEach((node) => { if (node !== heading) body.appendChild(node); });
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "section-toggle"; btn.setAttribute("aria-expanded", "false");
    const ts = document.createElement("span"); ts.className = "toggle-title"; ts.innerHTML = titleHTML;
    const ic = document.createElement("span"); ic.className = "toggle-icon"; ic.innerHTML = "&#9662;";
    btn.appendChild(ts); btn.appendChild(ic);
    btn.addEventListener("click", (ev) => { const ae = document.activeElement; if (ae && section.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) { ev.preventDefault(); ev.stopPropagation(); return; } section.classList.toggle("collapsed"); btn.setAttribute("aria-expanded", section.classList.contains("collapsed") ? "false" : "true"); });
    section.innerHTML = ""; section.appendChild(btn); section.appendChild(body); section.classList.add("collapsed");
  });
}
function openSection(id) { const el = document.getElementById(id); if (el) el.classList.remove("collapsed"); }
function closeSection(id) { const el = document.getElementById(id); if (el) el.classList.add("collapsed"); }
function accordionOpen(id, keepMarketOpen) { ["leagueSection", "fixtureSection", "marketSection", "teamASection", "teamBSection", "h2hSection"].forEach((s) => { if (s !== id && !(keepMarketOpen && s === "marketSection")) closeSection(s); }); openSection(id); }

let g_bzFresh = null;
const BZ_WIPE_KEEP = new Set(["leagueSelect", "fixtureSelect"]);
function bzFreshCapture() {
  const root = document.querySelector(".wrapper"); if (!root) return;
  const els = []; const known = new WeakSet();
  root.querySelectorAll("*").forEach((el) => known.add(el));
  root.querySelectorAll("[id]").forEach((el) => {
    if (BZ_WIPE_KEEP.has(el.id) || el.closest("#leagueSelect,#fixtureSelect") || el.classList.contains("section")) return;
    const leaf = !el.querySelector("[id]") && !/^(SELECT)$/.test(el.tagName);
    els.push({ el, v: "value" in el && !/^(BUTTON)$/.test(el.tagName) ? el.value : undefined, c: el.type === "checkbox" || el.type === "radio" ? el.checked : undefined, cls: el.className, st: el.getAttribute("style"), dis: el.disabled, h: leaf ? el.innerHTML : null, hid: el.hidden });
  });
  g_bzFresh = { root, els, known };
}
