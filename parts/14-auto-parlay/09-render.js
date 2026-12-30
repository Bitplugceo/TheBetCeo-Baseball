/* PART of index.html. Inside , piece 8 of 15. */
async function recheckSaved(dk) {
  var now = Date.now(), todo = [], reBook = 0;
  scopeGames(dk).forEach(function (g) {
    if (!g || (g.status !== "play" && g.status !== "noplay") || hasStarted(g)) return;
    if (g.status === "play" && g.best && !g.best.book && !g.bkTried) { g.status = "pending"; g.bkTried = 1; reBook++; return; }
    if (g.chk > 0 && now - g.chk < AP_RECHECK_MS) return;
    todo.push(g);
  });
  var st = ctx.check = { total: todo.length, done: 0, changed: 0, failed: 0, rebook: reBook };
  if (!todo.length) { ctx.chkDay = dayKeyOf(S.cfg.day); ctx.chkNote = [reBook ? reBook + " older play" + (reBook === 1 ? "" : "s") + " re-run once for booking" : ""].filter(Boolean).join(" · "); return; }
  ctx.checking = true;
  var idx = 0, streak = 0;
  async function lane() {
    while (ctx.want && idx < todo.length && streak < 8) {
      var g = todo[idx++];
      try {
        var id = g.sbId || g.value;
        if (!id) { st.done++; continue; }
        var ln = await withTimeout(getLines({ eventId: id, sportyBetIds: g.sportyBetIds || [id], bookEventId: g.bookEventId || g.sourceEventId || id, home: g.home, away: g.away, start: startMs(g), lk: g.league, espnId: g.espnId || "", homeEspn: g.homeEspn || "", awayEspn: g.awayEspn || "", ns: !!g.ns, fixtureSource: g.fixtureSource }, false, g.verifiedEvent || null), 15000);
        var okLn = ln && ln !== "__timeout__" && !ln.err ? ln : null;
        if (!okLn) { st.failed++; if (g.sbId) streak++; st.done++; continue; }
        var sig = sigOfData(okLn);
        streak = 0;
        g.chk = Date.now();
        if (!sig) {
          if (g.sig) { g.sig = null; g.status = "pending"; g.err = ""; g.prediction = null; st.changed++; }
        } else if (!g.sig) {
          g.sig = sig; if (!g.sbId) g.sbId = String(id);
        } else if (sigChanged(g.sig, sig)) { g.status = "pending"; g.err = ""; g.prediction = null; st.changed++; }
      } catch (e) { st.failed++; if (g.sbId) streak++; }
      st.done++;
      if (st.done % 4 === 0) { try { render(); } catch (e2) {} }
    }
  }
  try { await Promise.all([lane(), lane(), lane(), lane()]); }
  finally { ctx.checking = false; }
  var parts = [];
  if (st.changed) parts.push(st.changed + " re-predicted (line changed)");
  if (reBook) parts.push(reBook + " older play" + (reBook === 1 ? "" : "s") + " re-run once for booking");
  if (st.failed) parts.push(st.failed + " not checked");
  ctx.chkDay = dayKeyOf(S.cfg.day); ctx.chkNote = parts.join(" · ");
}
async function runLoop(fresh) {
  if (ctx.running) return;
  ctx.running = true; ctx.want = true; S.run.forgot = 0; ctx.lastErr = "";
  var dk = dayKeyOf(S.cfg.day), inflight = {};
  scopeGames(dk).forEach(function (g) { if (g && g.status === "projection") { g.status = "pending"; g.prediction = null; delete g.projections; } });
  if (fresh) {
    S.run.discovered = {};
    scopeGames(dk).forEach(function (g) { if (["error", "nodata", "noline", "gone"].indexOf(g.status) >= 0 || (g.status === "noplay" && !(Date.now() - Number(g.at) < BZ_SAVED_MAX_AGE_MS))) { g.status = "pending"; g.err = ""; g.errorDetail = ""; g.diagnostic = null; delete g.prediction; } });
  }
  S.run.active = true; save(); render(); acquireWake(); apIntentSet();
  try {
    for (var i = 0; i < S.cfg.leagues.length && ctx.want; i++) {
      var lg = S.cfg.leagues[i], dkey = lg + "|" + dk;
      if (S.run.discovered[dkey]) continue;
      try { var turn = ctx.clears; await discover(lg, dk); if (turn === ctx.clears) S.run.discovered[dkey] = 1; }
      catch (e) { S.run.info[dkey] = { n: 0, fresh: 0, err: String(e && e.message || e).slice(0, 100), at: Date.now() }; ctx.lastErr = (ctx.lastErr ? ctx.lastErr + "; " : "") + "Games of " + leagueLabel(lg) + " could not be loaded, tap Predict again"; }
      save(); render();
    }
    if (ctx.want) { try { await Promise.race([pullSavedPredictions(false), sleep(2500)]); } catch (_eSv) {} }
    if (ctx.want) { try { await recheckSaved(dk); } catch (eRc) { ctx.checking = false; } save(); render(); }
    var lane = async function () {
      for (;;) {
        if (!ctx.want) break;
        var g = pendingFor(dk).filter(function (x) { return !inflight[x.key]; })[0]; if (!g) break;
        inflight[g.key] = 1;
        var turns = "";
        try {
          turns = await predictOne(g);
          if (ctx.want && g.status === "error" && g.diagnostic && g.diagnostic.retryable === true) {
            g.status = "pending"; g.retryCount = Number(g.retryCount || 0) + 1; g.retryAt = Date.now();
            g.err = "Temporary SportyBet failure; retrying once…"; save(); render();
            if (ctx.want) turns = await predictOne(g);
          }
        } catch (e) { setErr(g, e && e.message || e, bzDiagnostic("autop-predict-exception", String(e && e.message || e), /timeout|network|HTTP (408|429|5\d\d)/i.test(String(e && e.message || e)))); }
        delete inflight[g.key];
        if (g.status === "pending" && ctx.want && turns !== "again") { g.status = "error"; g.err = g.err || "Skipped"; }
        save(); render();
        await tick();
      }
    };
    await Promise.all([lane(), lane(), lane(), lane(), lane(), lane()]);
  } finally {
    var finished = ctx.want;
    ctx.running = false; if (S.run.forgot) S.games = {}; ctx.want = false; S.run.active = false; apIntentClear(); save(); releaseWake(); render();
    if (finished) { try { apNotifyDone(); } catch (eN) {} }
  }
}
function pauseRun() { ctx.want = false; S.run.active = false; apIntentClear(); save(); render(); }
function counts(dk) {
    var c = { total: 0, play: 0, noplay: 0, nodata: 0, noline: 0, error: 0, pending: 0, gone: 0, leans: 0 };
    scopeGames(dk).forEach(function (g) {
      c.total++; if (c[g.status] != null) c[g.status]++;
    });
     
    return c;
  }
function render() {
    if (!$("apModal")) return;
    var dk = dayKeyOf(S.cfg.day), c = counts(dk), running = ctx.running;
    if (document.activeElement !== $("apLegs")) $("apLegs").value = S.cfg.legs;  

     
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
    markSeg("apEvSeg", function (b) { return b.dataset.e === SlipMix.level(S.cfg.ev); });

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
