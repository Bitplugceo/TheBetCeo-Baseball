/* PART of index.html. Inside , piece 12 of 15. */
function rndLoad() {
  try {
    var raw = root.localStorage && root.localStorage.getItem(RND_KEY), o = raw ? JSON.parse(raw) : null;
    if (o && typeof o === "object") {
      RND.used = (o.used && typeof o.used === "object" && !Array.isArray(o.used)) ? o.used : {};
      var nowMs = Date.now(); Object.keys(RND.used).forEach(function (k) { var v = RND.used[k]; if (typeof v !== "number" || !isFinite(v) || v <= 0 || v > nowMs + 36e5 || v > 1e12 && nowMs - v > 4 * 86400000) delete RND.used[k]; });
      RND.codes = Array.isArray(o.codes) ? o.codes.filter(function (c) { return c && typeof c === "object" && typeof c.code === "string" && c.code; }).map(function (c) { var strs = function (a) { return Array.isArray(a) ? a.filter(function (x) { return typeof x === "string"; }).slice(0, 51) : []; }; return { code: c.code, ts: Number(c.ts) || 0, legs: strs(c.legs), out: strs(c.out), moved: strs(c.moved) }; }).slice(-BK_MAX) : [];
      RND.splitN = Math.max(1, Math.min(50, parseInt(o.splitN, 10) || 8));
      RND.randN = Math.max(1, Math.min(50, parseInt(o.randN, 10) || 8));
    }
  } catch (_e) {}
}
function rndSave() { try { if (root.localStorage) root.localStorage.setItem(RND_KEY, JSON.stringify(RND)); codesLost.rnd = false; } catch (_e) { codesLost.rnd = true; } }
function rndReset() { RND.used = {}; RND.codes = []; rndSave(); renderRand(); updateMultiHint(); }
function multiKey() { return multiMode === "rand" ? "randN" : "splitN"; }
function multiN() { var el = $("apMultiN"); if (multiMode && el && !String(el.value).trim()) return RND[multiKey()]; /* an empty box keeps the number it had */ var n = parseInt(el && el.value, 10); if (!isFinite(n) || n < 1) n = 1; if (n > 50) n = 50; return n; }
/* a question of the other mode, or of another number, goes: its button would book something else than it says */
function askGone() { var o = $("apSplitOut"); if (o && !ctx.multiBusy && o.querySelector && o.querySelector('[data-act="rand-partial"]')) o.innerHTML = ""; }
function setMultiN(n) { if (multiMode && Number(n) !== RND[multiKey()]) askGone(); n = Math.max(1, Math.min(50, n | 0)); var el = $("apMultiN"); if (el) el.value = String(n); if (multiMode) { RND[multiKey()] = n; rndSave(); } updateMultiHint(); }
function updateMultiHint() {
  var h = $("apMultiHint"); if (!h) return;
  var sel = Array.isArray(ctx.tableSel) ? ctx.tableSel : [], cnt = sel.length, n = multiN(), ok = cnt, used = 0, free = 0;
  try { var can = preflightLegs(sel).candidates; ok = can.length; free = can.filter(function (v) { return !usedAlready(v); }).length; } catch (_e) { ok = cnt; free = cnt; }
  sel.forEach(function (g) { if (usedAlready(g)) used++; });
  var codesN = Math.ceil(ok / n);
  if (multiMode === "split") h.textContent = cnt + " game" + (cnt === 1 ? "" : "s") + " in the slip" + (ok !== cnt ? " (" + ok + " bookable)" : "") + " → about " + codesN + " code" + (codesN === 1 ? "" : "s") + " of " + n + ". Split by start time. Games SportyBet no longer offers are skipped and the next valid ones fill each code; one that SportyBet refuses at the booking itself is left out, and that code then has fewer games.";
  else if (multiMode === "rand") h.textContent = "Picks " + n + " random games from the slip (" + cnt + (ok !== cnt ? ", " + ok + " bookable" : "") + "). " + used + " game" + (used === 1 ? "" : "s") + " already used in earlier random codes are excluded until you tap Clear random." + (free < n ? " Only " + free + " left to pick from." : "");
  else h.textContent = "";
}
function setMultiMode(m) {
  askGone(); multiMode = (multiMode === m) ? "" : m;
  var panel = $("apMultiPanel"), sp = $("apSplitBtn"), sh = $("apShuffleBtn");
  if (panel) panel.style.display = multiMode ? "block" : "none";
  if (sp) { sp.classList.toggle("on", multiMode === "split"); sp.setAttribute("aria-pressed", multiMode === "split" ? "true" : "false"); }
  if (sh) { sh.classList.toggle("on", multiMode === "rand"); sh.setAttribute("aria-pressed", multiMode === "rand" ? "true" : "false"); }
  if (multiMode) {
    var t = $("apMultiTitle"), l = $("apMultiLbl"), go = $("apMultiGo");
    if (t) t.textContent = multiMode === "rand" ? "🔀 Random picks" : "✂️ Split into codes";
    if (l) l.textContent = multiMode === "rand" ? "Random games" : "Games per code";
    var nEl = $("apMultiN"), what = multiMode === "rand" ? "Random games" : "Games per code"; if (nEl) { nEl.setAttribute("aria-label", what); if (nEl.parentNode && nEl.parentNode.setAttribute) nEl.parentNode.setAttribute("title", what); }
    if (go && !ctx.multiBusy) go.textContent = multiGoText();
    var el = $("apMultiN"); if (el) el.value = String(RND[multiKey()]);
  }
  updateMultiHint();
}
function renderMultiTools(count) {
  var row = $("apToolsRight"); if (!row) return;
  row.style.display = count ? "flex" : "none";
  if (!count && multiMode) setMultiMode(multiMode);
  else updateMultiHint();
}
function randomInt(m) { try { var u = new Uint32Array(1); root.crypto.getRandomValues(u); return u[0] % m; } catch (_e) { return Math.floor(Math.random() * m); } }
function shuffled(a) { var r = a.slice(); for (var i = r.length - 1; i > 0; i--) { var j = randomInt(i + 1), t = r[i]; r[i] = r[j]; r[j] = t; } return r; }
function renderRand() {
  var el = $("apRandWrap"); if (!el) return; var open = openGames(el); bindCopyBox(el);
  if (!RND.codes.length) { el.innerHTML = ""; return; }
  var usedN = Object.keys(RND.used).filter(function(k) { return k.indexOf("|") < 0; }).length;
  var html = '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0 2px"><b style="color:var(--text,#111);font-size:13px">🔀 Random codes</b><span class="apMuted">' + RND.codes.length + " code" + (RND.codes.length === 1 ? "" : "s") + " · " + usedN + ' games used</span><button type="button" class="apTool warn" data-act="rand-clear" style="margin-left:auto;padding:5px 9px;font-size:11px">Clear random</button></div>';
  for (var i = RND.codes.length - 1; i >= 0; i--) {
    var c = RND.codes[i], lines = (c.legs || []).map(function (l, j) { return (j + 1) + ". " + esc(l); }).join("<br>");
    html += '<div class="apNote apCodeCard" style="text-align:center"><div class="apMuted">Random code #' + (i + 1) + " · " + (c.legs || []).length + ' games</div>'
      + '<div style="font-size:28px;font-weight:900;letter-spacing:3px;margin:6px 0">' + esc(c.code) + '</div>'
      + (lines ? '<details data-games="' + esc(c.code) + '"' + (open[c.code] ? " open" : "") + ' style="text-align:left;margin:4px 0"><summary class="apMuted" style="cursor:pointer">Show games</summary><div class="apMuted" style="line-height:1.6;margin:6px 0">' + lines + '</div></details>' : "") + movedHtmlOf(c.moved) + skipHtmlOf(c.out || [])
      + '<button type="button" class="apTool pri" data-copy="' + esc(c.code) + '" style="justify-content:center">📋 Copy code</button></div>';
  }
  el.innerHTML = codesLostHtml() + html;
}
function multiBegin() {
  var out = $("apSplitOut"), btn = $("apMultiGo"); if (!out) return null;
  if (ctx.bookBusy && !ctx.multiBusy) out.innerHTML = '<div class="apNote">A booking is still running. Wait for its code.</div>';
  if (ctx.multiBusy || ctx.bookBusy) return null;
  var sel = Array.isArray(ctx.tableSel) ? ctx.tableSel : [];
  if (!sel.length) { out.innerHTML = '<div class="apNote">No games in the slip yet.</div>'; return null; }
  var snapshot = makeSlipSnapshot(sel), key = slipSnapshotKey(snapshot);
  ctx.multiBusy = true; bindCopyBox(out);
  var old = btn ? btn.textContent : ""; if (btn) { btn.disabled = true; btn.textContent = "Validating live lines…"; }
  return { out: out, btn: btn, old: old, snapshot: snapshot, key: key };
}
function multiGoText() { return multiMode === "rand" ? "🔀 Shuffle & book" : "✂️ Split & book"; }
function multiEnd(m) { ctx.multiBusy = false; if (m.btn) { m.btn.disabled = false; m.btn.textContent = multiMode ? multiGoText() : m.old; } }
/* a slip that is being booked is finished: a half of it with codes and a half without helps nobody. That the page shows another one by now is said */
function goneOn(m) { return slipChanged(m) ? '<div class="apNote">The slip on the page changed while this ran; these codes are for the slip you tapped.</div>' : ""; }
function slipChanged(m) { return slipSnapshotKey(makeSlipSnapshot(ctx.tableSel || [])) !== m.key; }
async function runSplit() {
  var m = multiBegin(); if (!m) return;
  var n = multiN(), skipped = [];
  try {
    var pf = preflightLegs(m.snapshot); skipped = pf.skipped;
    m.out.innerHTML = '<div class="apMuted">Checking ' + pf.candidates.length + ' game' + (pf.candidates.length === 1 ? "" : "s") + ' on SportyBet…</div>';
    var accepted = await validateLegs(pf.candidates, skipped);
    if (slipChanged(m)) { m.out.innerHTML = '<div class="apNote">The displayed slip changed while SportyBet validation was running. Review it and tap again; nothing was submitted.</div>'; return; }
    if (!accepted.length) { m.out.innerHTML = '<div class="apNote">Nothing booked: no displayed game passed the live SportyBet check.</div>' + skipHtmlOf(skipped); return; }
    accepted = sortByKickoff(accepted, function (v) { return v.game; });
    var chunks = []; for (var i = 0; i < accepted.length; i += n) chunks.push(accepted.slice(i, i + n));
    if (!splitIsCorrect(chunks, accepted.length, n)) { m.out.innerHTML = '<div class="apNote" style="color:#d92d2a">Split check failed: the codes were not in exact order of the start times, so nothing was booked.</div>' + skipHtmlOf(skipped); return; }
    var noTime = accepted.filter(function (v) { return !isFinite(startMs(v.game)); }).length;
    var bangs = [], told = 0, cards = [], failed = 0, gone = 0 /* refused while a code was booked */, okCodes = 0, batchId = "s" + Date.now() + "_" + (++bkBatchSeq);
    for (var c = 0; c < chunks.length; c++) {
      if (m.btn) m.btn.textContent = "Booking code " + (c + 1) + "/" + chunks.length + "…";
      var ch = chunks[c], times = function (l) { return l.length ? fmtTime(l[0].game) + (l.length > 1 ? " – " + fmtTime(l[l.length - 1].game) : "") : ""; }, range = times(ch);
      bangs.push(bangCode(ch, "Bangbet code " + (c + 1) + " of " + chunks.length + " (backup) · " + range, batchId));
      try {
        var booked = await bookSafe(ch, skipped, m.out), code = booked.code; gone += ch.length - booked.legs.length; ch = booked.legs; range = times(ch);
        okCodes++;
        bkAdd(code, "Split code " + (c + 1) + " of " + chunks.length + " · " + range, ch.map(function (v) { return legLine(v.game); }), batchId, skipped.slice(told), booked.moved); told = skipped.length;
      } catch (e) {
        failed++; told = skipped.length; /* its games belong to this code, not to the next */ cards.push('<div class="apNote" style="color:#d92d2a">Code ' + (c + 1) + " of " + chunks.length + " (" + ch.length + " games, " + esc(range) + ") could not be booked: " + esc(e && e.message ? e.message : e) + "</div>");
      }
      m.out.innerHTML = '<div class="apMuted" style="padding:4px 0">' + (accepted.length - gone) + " valid game" + (accepted.length - gone === 1 ? "" : "s") + " → " + okCodes + "/" + chunks.length + " code" + (chunks.length === 1 ? "" : "s") + " booked" + (skipped.length ? " · " + skipped.length + " skipped" : "") + (noTime ? " · " + noTime + " without a kickoff time placed last" : "") + (okCodes ? " · codes are in Booked codes below" : "") + "</div>" + goneOn(m) + cards.join("") + skipHtmlOf(skipped);
    }
    m.out.innerHTML += (await Promise.all(bangs)).map(bangHtml).join("");
  } catch (e) {
    m.out.innerHTML = '<div class="apNote" style="color:#d92d2a">Could not split: ' + esc(e && e.message ? e.message : e) + "</div>" + skipHtmlOf(skipped);
  } finally { multiEnd(m); }
}
