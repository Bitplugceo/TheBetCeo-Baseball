/* PART of index.html. Inside , piece 14 of 15. */
function apNotifyDone() {
  try {
    if (!root.Notification || Notification.permission !== "granted") return;
    var c = counts(dayKeyOf(S.cfg.day)), body = c.total ? c.play + " play" + (c.play === 1 ? "" : "s") + " found from " + c.total + " fixtures" : "No games found " + (S.cfg.day ? "tomorrow" : "today") + " in the chosen leagues";
    if (typeof window.bzApDone === "function") { window.bzApDone(body); return; }
    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      navigator.serviceWorker.ready.then(function (reg) { return reg.showNotification("Baseball Auto Parlay finished", { body: body, tag: "bz-ap-done" }); })
        .catch(function () { try { new Notification("Baseball Auto Parlay finished", { body: body }); } catch (_e) {} });
    } else new Notification("Baseball Auto Parlay finished", { body: body });
  } catch (_e) {}
}
function openPanel() { var m = $("apModal"); m.classList.add("open"); m.setAttribute("aria-hidden", "false"); render(); try { allEnsureList(true); } catch (e) {} fillSoon(); }
function closePanel() { var m = $("apModal"); m.classList.remove("open"); m.setAttribute("aria-hidden", "true"); render(); try { if (typeof renderTracker === "function") renderTracker(); } catch (e) {} }
function clearAll() {  
    ctx.want = false; apIntentClear(); ctx.clears = (ctx.clears || 0) + 1; S.cfg = freshCfg();
S.games = {}; ctx.tableSel = []; ctx.bookKey = ""; ctx.loadedKey = "";
var bo0 = $("apBookOut"); if (bo0) bo0.innerHTML = "";
S.run.active = false; S.run.discovered = {}; S.run.info = {}; S.run.available = {}; ctx.lastErr = "";
    var so0 = $("apSplitOut"); if (so0) so0.innerHTML = "";
    save(); render();
  }
function forgetAll() {

    if (!root.confirm("Delete ALL saved predictions? The table is empty then, and stays empty until you tap Predict or choose leagues. Your selected leagues and settings stay; booking codes are cleared too. (Your tracker is not touched.)")) return;
    ctx.want = false; apIntentClear();
    var keepCfg = JSON.parse(JSON.stringify(S.cfg));
    S.games = {}; S.run.discovered = {}; S.run.info = {}; S.run.available = {}; S.run.active = false;
    /* Design: The table stays empty until Predict is tapped or leagues are chosen; nothing else fills it. */
    S.run.forgot = 1;
    S.cfg = keepCfg;
    ctx.tableSel = []; ctx.chkNote = ""; ctx.bookKey = ""; ctx.loadedKey = ""; ctx.check = null;
    /* Owner 2 Jan 2027 (all engines): Forget all predictions clears the booking codes too. */
    if (typeof bkReset === "function") bkReset();
    if (typeof rndReset === "function") rndReset();
    var bo = $("apBookOut"); if (bo) bo.innerHTML = "";
    var so1 = $("apSplitOut"); if (so1) so1.innerHTML = "";
    save(); render();
  }
function bind() {
    var hb = $("trackerAutoParlayBtn"); if (hb) hb.addEventListener("click", openPanel);
    $("apClose").addEventListener("click", closePanel);
    $("apPill").addEventListener("click", openPanel);
    $("apPill").addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPanel(); } });
     
    function setLegs(n) { S.cfg.legs = clampInt(n, 1, SlipMix.MAX, S.cfg.legs); S.cfg.noCap = 1; save(); render(); }
    $("apLegsMinus").addEventListener("click", function () { setLegs(SlipMix.step(S.cfg.legs, -1, (ctx.tableSel || []).length)); });
    $("apLegsPlus").addEventListener("click", function () { setLegs(SlipMix.step(S.cfg.legs, 1, (ctx.tableSel || []).length)); });
     
    $("apLegs").addEventListener("input", function () {
      var raw = String($("apLegs").value || "").trim();
      if (!/^\d{1,3}$/.test(raw)) return;
      var n = parseInt(raw, 10);
      if (n >= 1 && n <= SlipMix.MAX && n !== S.cfg.legs) setLegs(n);
    });
    $("apLegs").addEventListener("change", function () { setLegs(SlipMix.typed($("apLegs").value)); $("apLegs").value = SlipMix.box(S.cfg.legs); });
     
    function setDay(d) {
      if (ctx.running) { var st = $("apStatus"); if (st) st.textContent = "Wait until this run is finished, then change the day."; return; }
      S.cfg.day = d; save(); render();
      var modal = $("apLeagueModal");
       
      if (modal && modal.classList.contains("open")) {
        drawLeagues(($("apLeagueSearch") && $("apLeagueSearch").value) || "");
      }
      fillSoon();
    }
     
     
    $("apDayBtn").addEventListener("click", function (e) {
      e.stopPropagation();
      var menu = $("apDayMenu");
      menu.classList.toggle("open"); $("apDayBtn").setAttribute("aria-expanded", menu.classList.contains("open") ? "true" : "false");
    });
     
    $("apDayMenu").addEventListener("click", function (e) {
      var b = e.target && e.target.closest && e.target.closest("button");
      if (!b) return;
      setDay(Number(b.dataset.d) === 1 ? 1 : 0);
      $("apDayMenu").classList.remove("open"); $("apDayBtn").setAttribute("aria-expanded", "false");
    });
     
    document.addEventListener("click", function () {
      var menu = $("apDayMenu"); if (menu) menu.classList.remove("open"); $("apDayBtn").setAttribute("aria-expanded", "false");
    });
     
    $("apSettingsBtn").addEventListener("click", function () {
      var s = $("apSettings"); if (!s) return;
      s.classList.toggle("open");
      $("apSettingsBtn").classList.toggle("on", s.classList.contains("open")); $("apSettingsBtn").setAttribute("aria-expanded", s.classList.contains("open") ? "true" : "false");
    });
    function seg(id, fn) { $(id).addEventListener("click", function (e) { var b = e.target && e.target.closest && e.target.closest("button"); if (!b) return; fn(b); save(); render(); }); }
    seg("apGradeSeg", function (b) { S.cfg.minGrade = b.dataset.g; });
    seg("apRankSeg", function (b) { S.cfg.rankBy = b.dataset.r === "TIME" ? "TIME" : "WIN" ; });
     
