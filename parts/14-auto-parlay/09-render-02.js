/* PART of index.html. Inside , piece 8 of 15. */
function render() {
    if (!$("apModal")) return;
    var dk = dayKeyOf(S.cfg.day), c = counts(dk), running = ctx.running;
    if (document.activeElement !== $("apLegs")) $("apLegs").value = SlipMix.box(S.cfg.legs);  

     
    var dayBtn = $("apDayBtn");
    if (dayBtn) dayBtn.textContent = (S.cfg.day === 0 ? "Today" : "Tomorrow") + " ▾";
    var dayMenu = $("apDayMenu");
     
    if (dayMenu) {
       
      Array.prototype.forEach.call(dayMenu.querySelectorAll("button"), function (b) {
        b.className = Number(b.dataset.d) === S.cfg.day ? "on" : ""; b.setAttribute("aria-pressed", b.className === "on" ? "true" : "false");
      });
    }

     
     
    function markSeg(id, pred) {
      var el = $(id); if (!el) return;
      Array.prototype.forEach.call(el.children, function (b) { b.className = pred(b) ? "on" : ""; b.setAttribute("aria-pressed", b.className === "on" ? "true" : "false"); });
    }
    markSeg("apGradeSeg", function (b) { return b.dataset.g === S.cfg.minGrade; });
    markSeg("apRankSeg", function (b) { return b.dataset.r === (S.cfg.rankBy || "WIN"); });

    $("apLeaguesBtn").textContent = S.cfg.leagues.length ? "Leagues (" + S.cfg.leagues.length + ")" : "Leagues";
    $("apStart").disabled = running || !S.cfg.leagues.length;
    $("apPause").disabled = !running || !ctx.want;
    $("apStart").textContent = running ? ctx.want ? "Running…" : "Pausing…" : (c.pending ? "▶ Resume" : "▶ Predict");

    var done = c.total - c.pending, pct = c.total ? Math.round(done / c.total * 100) : (running ? 2 : 0);
    var status = $("apStatus");
     
    if (status) {
      if (ctx.checking && ctx.check) {
        status.innerHTML = "<b>Checking saved predictions</b> · " + ctx.check.done + "/" + ctx.check.total + " · 🔄 " + ctx.check.changed + " changed";
      } else
       
      if (running && c.total) {
         
        status.innerHTML = "<b>" + pct + "%</b> · " + done + "/" + c.total + " processed · ✅ " + c.play + " play · ⛔ " + c.noplay + " no bet"
          + (c.pending ? " · ⏳ " + c.pending + " left" : "")
          + (c.nodata ? " · ⚠ " + c.nodata + " no data" : "")
          + (c.noline ? " · ⏭ " + c.noline + " no open markets" : "") + (c.gone ? " · " + c.gone + " dropped" : "")
          + (c.error ? " · ❌ " + c.error + " failed" : "") + (ctx.lastErr ? " · ⚠ " + esc(ctx.lastErr) : "") + discoveryCoverageWarning(dk);
      }   else if (running && !c.total) {
        status.innerHTML = "<b>…</b> Discovering games in selected leagues…";
      }   else if (c.total) {
         
        status.innerHTML = "<b>" + pct + "%</b> · " + done + "/" + c.total + " processed · ✅ " + c.play + " play · ⛔ " + c.noplay + " no bet"
          + (c.nodata ? " · ⚠ " + c.nodata + " no data" : "")
          + (c.noline ? " · ⏭ " + c.noline + " no open markets" : "") + (c.gone ? " · " + c.gone + " dropped" : "")
          + (c.error ? " · ❌ " + c.error + " failed" : "") + (ctx.lastErr ? " · ⚠ " + esc(ctx.lastErr) : "")
          + (ctx.chkNote && ctx.chkDay === dayKeyOf(S.cfg.day) ? " · 🔄 " + ctx.chkNote : "") + discoveryCoverageWarning(dk);
      }   else if (ctx.lastErr) {
        status.textContent = "Error: " + ctx.lastErr;
      }   else {
        status.textContent = S.cfg.leagues.length ? "Ready — tap Predict to scan selected leagues." : "Choose leagues and tap Predict.";
      }
    }
    var bar = $("apBar") && $("apBar").querySelector("i");
     
    if (bar) {
      bar.style.width = Math.max(running && !c.total ? 4 : 0, pct) + "%";
      bar.style.opacity = running || c.total ? "1" : "0.35";
    }

    var pill = $("apPill");
     
    if (pill) {
      var open = $("apModal").classList.contains("open");
      pill.className = running && !open ? "show" : "";
      pill.textContent = "🎯 Auto Parlay · " + done + "/" + c.total;
    }

    renderAllGames(dk, c);
    try { renderBook(); } catch (eBk) {}
  }
