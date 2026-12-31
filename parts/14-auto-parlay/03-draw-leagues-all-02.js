/* PART of index.html. Inside , piece 2 of 15. */
function drawLeaguesAll(q) {
    var list = $("apLeagueList"); if (!list) return;
    var countEl = $("apLeagueCount"), az = $("apLeagueAZ");
    q = String(q || "").toLowerCase().trim();
    var msg = function (t, extra) { list.innerHTML = '<div class="apMuted" style="padding:18px 8px">' + t + (extra || "") + "</div>"; };
    if (_allLoading) {
      msg("Loading SportyBet matches…");
      if (countEl) countEl.textContent = "Loading… " + Math.round((Date.now() - _allT0) / 1000) + "s";
      if (az) az.innerHTML = "";
      return;
    }
    if (!spFresh()) {
      if (!_allErr) { allEnsureList(false); return; }
      msg("Could not load SportyBet matches (" + esc(_allErr) + "). ", '<button type="button" class="apLeagueRetry">Retry</button>');
      if (countEl) countEl.textContent = "0 shown · " + S.cfg.leagues.length + " selected";
      if (az) az.innerHTML = "";
      return;
    }
    var dk = dayKeyOf(S.cfg.day), day = bzLeaguesForDay(dk), dayName = S.cfg.day === 1 ? "Tomorrow" : "Today";
    

    var rows = leagueOptions().filter(function (l) {
      return Object.prototype.hasOwnProperty.call(day.leagues, l.v) &&
        (!q || l.t.toLowerCase().indexOf(q) >= 0 || l.v.toLowerCase().indexOf(q) >= 0);
    });
    var collator;
    try { collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" }); } catch (_e) { collator = null; }
    rows.sort(function (a, b) {
      var na = apLetter(a.t) === "#", nb = apLetter(b.t) === "#"; if (na !== nb) return na ? -1 : 1; /* numbers and signs stand together, first */
var byName = collator ? collator.compare(a.t, b.t) : (a.t.toLowerCase() < b.t.toLowerCase() ? -1 : a.t.toLowerCase() > b.t.toLowerCase() ? 1 : 0);
      if (byName) return byName;
      return a.v < b.v ? -1 : a.v > b.v ? 1 : 0;
    });
    list.innerHTML = "";
    list.scrollTop = 0;
    var have = {}, last = null, ready = bzReadyCounts(dk);
    rows.forEach(function (l) {
var letter = apLetter(l.t);
      if (letter !== last) {
        var h = document.createElement("div"); h.className = "aplh"; h.textContent = letter;
        if (!have[letter]) h.id = "apLL_" + letter; list.appendChild(h); have[letter] = 1; last = letter;
      }
      var n = Number(day.leagues[l.v]) || 0;
      var lab = document.createElement("label"), cb = document.createElement("input");
      cb.type = "checkbox"; cb.value = l.v; cb.checked = S.cfg.leagues.indexOf(l.v) >= 0;
      lab.appendChild(cb);
      lab.appendChild(document.createTextNode(l.t + "  ·  " + n + " game" + (n === 1 ? "" : "s") + (ready[l.v] ? "  ·  ⚡ " + ready[l.v] + " ready" : "")));
      list.appendChild(lab);
    });
    var extra = "";
    if (!rows.length) {
      var noMatches = q ? "No leagues match your search for " + dayName + "." :
        (day.total === 0 ? "No Baseball games found for " + dayName + "." :
        "The list has " + day.total + " match" + (day.total === 1 ? "" : "es") + " for " + dayName + ", but none map to a league in your engine (see below).");
      extra += '<div class="apMuted" style="padding:18px 8px">' + esc(noMatches) + "</div>";
    }
    if (day.failedPages.length) extra += '<div class="apMuted" style="padding:10px 8px">Some pages of the list failed to load. List may be incomplete. <button type="button" class="apLeagueRetry">Retry</button></div>';
    if (extra) list.insertAdjacentHTML("beforeend", extra);
    if (az) {
      az.innerHTML = "";
      ((have["#"] ? "#" : "") + "ABCDEFGHIJKLMNOPQRSTUVWXYZ").split("").forEach(function (L) {
        var b = document.createElement("b"); b.textContent = L; b.dataset.l = L;
        if (!have[L]) b.className = "off";
        az.appendChild(b);
      });
    }
    if (countEl) countEl.textContent = rows.length + " shown · " + S.cfg.leagues.length + " selected";
  }
function leagueLabel(v) { var l = leagueOptions().filter(function (x) { return x.v === v; })[0]; return l ? l.t : v; }
function discoveryCoverageWarning(dk) {
  var unverified = (S.cfg.leagues || []).filter(function (league) {
    var info = S.run.info && S.run.info[league + "|" + dk];
    return !!info && info.complete !== true;
  }).length;
  return unverified ? " · ⚠ fixture coverage not certified for " + unverified + " selected league" + (unverified === 1 ? "" : "s") : "";
}
/* a game that was moved to another day goes to the list of that day and is predicted anew */
function apToDay(g, dk) { if (g.dayKey === dk) return false; apWaitAgain(g); g.dayKey = dk; return true; }
