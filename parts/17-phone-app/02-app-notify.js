/* PART of index.html. */
/* Design: Notifications also arrive with the app closed; the bell sits before the gold title of the debug page. */
(function () {
  "use strict";
  var P = "bz", NAME = "⚾ Baseball", W = "https://thebetceo-baseball.dianatiaseca6.workers.dev";
  var KEY = P.toUpperCase() + "_NOTIFY_V1", SUBKEY = P.toUpperCase() + "_PUSH_SUB_V2";
  function cfg() { var o = null; try { o = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (_e) {} return Object.assign({ settled: true, ap: true }, o && typeof o === "object" && !Array.isArray(o) ? o : {}); }
  function saveCfg(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (_e) {} }
  function txt(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function perm() { return typeof Notification === "undefined" ? "unsupported" : Notification.permission; }
  function swReg() { try { return window.PushAll ? window.PushAll.own() : Promise.resolve(null); } catch (_e) { return Promise.resolve(null); } } /* this sport's own worker, awake */
  async function show(kind, title, body, tag) {
    try {
      if (kind !== "test" && !cfg()[kind]) return false;
      if (perm() !== "granted") return false;
      var reg = await swReg();
      if (reg && reg.showNotification) { try { await reg.showNotification(title, { body: body, tag: tag || kind, icon: "icons/app-192.png" }); return true; } catch (_e) { /* no active worker yet: the page notification below still shows it */ } }
      new Notification(title, { body: body, tag: tag || kind }); return true;
    } catch (_e) { return false; }
  }
  window[P + "Notify"] = show;
  async function api(path, body) {
    var ctl = new AbortController(), stop = setTimeout(function () { ctl.abort(); }, 15000);
    try {
      var r = await fetch(W + "/push-v1/" + path, Object.assign({ cache: "no-store", signal: ctl.signal }, body ? { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(body) } : {}));
      var j = null; try { j = await r.json(); } catch (_e) {} return j || { ok: false, error: "http_" + r.status };
    } catch (e) { return { ok: false, error: "network" }; } finally { clearTimeout(stop); }
  }
  function keyBytes(s) { s = String(s).replace(/-/g, "+").replace(/_/g, "/"); var b = atob(s + "===".slice((s.length + 3) % 4)), out = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) out[i] = b.charCodeAt(i); return out; }
  var push = { on: false, err: "", checked: false }, redraw = null; /* redraw: brings the open panel up to date */
  function saved() { try { return JSON.parse(localStorage.getItem(SUBKEY) || "null"); } catch (_e) { return null; } }
  /* one at a time: a second tap while the first is at work joins it, and one with a new choice comes after it */
  var atWork = null;
  function ensurePush(force) { if (atWork && !force) return atWork; var job = (atWork || Promise.resolve()).then(function () { return signUp(force); }); atWork = job; var free = function () { if (atWork === job) atWork = null; }; job.then(free, free); return job; }
  async function signUp(force) {
    try {
      var reg = await swReg();
      if (!reg && "PushManager" in window) { push.on = false; push.err = "The app is still getting ready. Try again in a minute."; return false; }
      if (!reg || !reg.pushManager) { push.on = false; push.err = "Background notifications need the Home Screen app (iPhone iOS 16.4 or newer)."; return false; }
      var s0 = saved(), sub = await reg.pushManager.getSubscription();
      if (!force && sub && s0 && s0.ep === sub.endpoint && Date.now() - s0.at < 10 * 6e4 && Date.now() >= s0.at /* a clock that was ahead */) { push.on = true; push.err = ""; return true; }
      var k = await api("key"); if (!k || !k.key) { push.err = "The worker did not answer (" + (k && k.error || "network") + ")."; return false; }
      /* the key the phone was signed up with: the browser knows it, else our own note; when neither does, it signs up anew */
      var want = keyBytes(k.key), had = sub && sub.options && sub.options.applicationServerKey, other = had ? String(new Uint8Array(had)) !== String(want) : !(s0 && s0.key === k.key);
      if (sub && other) { try { await sub.unsubscribe(); } catch (_e) {} sub = null; }
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(k.key) });
      var r = await api("subscribe", { sub: sub.toJSON(), settled: !!cfg().settled });
      push.on = !!(r && r.ok); push.err = push.on ? "" : r && r.error === "subscriptions_full" ? "Notifications are already on for " + (r.max || 6) + " phones. Switch them off on one of them first." : "The worker refused the phone (" + (r && r.error || "?") + ").";
      if (push.on) { try { localStorage.setItem(SUBKEY, JSON.stringify({ ep: sub.endpoint, key: k.key, at: Date.now() })); } catch (_e) {} if (window.PushAll) window.PushAll.note(P, sub, k.key); }
      return push.on;
    } catch (e) { push.on = false; push.err = "Could not turn on background notifications: " + String(e && e.message || e).slice(0, 120); return false; }
    finally { push.checked = true; window.__appPushOn = push.on; if (redraw) redraw(); }
  }
  function picks() {
    try { if (typeof g_tracker !== "undefined" && g_tracker && Array.isArray(g_tracker.picks)) return g_tracker.picks.filter(Boolean); } catch (_e) {}
    return [];
  }
  function matchLabel(p) {
    var a = p.homeTeam || p.home || p.teamA || p.playerA || p.p1 || "", b = p.awayTeam || p.away || p.teamB || p.playerB || p.p2 || "";
    return a && b && a !== "—" && a !== "–" && a !== "NaN" && b !== "—" && b !== "–" && b !== "NaN" ? a + " vs " + b : String(p.fixtureLabel || p.match || p.matchLabel || p.fixture || "");
  }
  function pickLabel(p) {
    var t = String(p.predictionText || p.displayPick || p.pick || p.side || "").trim();
    var ln = Number(p.line); if (p.line != null && p.line !== "" && isFinite(ln) && t.indexOf(String(Math.abs(ln))) < 0) t += " " + ln;
    var m = String(p.marketName || p.marketLabel || p.market || p.marketKey || "").split("<")[0].trim();
    return (m ? m + " · " : "") + t;
  }
  function keyOf(p) { return String(p.signature || p.id || p.pickId || (p.eventId + "|" + p.marketKey + "|" + p.line + "|" + p.side)); }
  function statusOf(p) { return String(p.resultStatus || p.status || "pending").toLowerCase(); }
  var seen = null, owed = {};
  /* a message that could not be shown (not allowed yet) is tried again for an hour */
  function tell(k, title, body) { owed[k] = { at: Date.now(), title: title, body: body }; pay(k); }
  function pay(k) { var o = owed[k]; if (!o || o.busy) return; if (Date.now() - o.at > 36e5 || !cfg().settled) { delete owed[k]; return; } o.busy = true; show("settled", o.title, o.body, P + "-settled-" + k).then(function (ok) { o.busy = false; if (ok && owed[k] === o) delete owed[k]; }); }
  function settledWatch() {
    try {
      if (push.on) { seen = null; owed = {}; return; }
      Object.keys(owed).forEach(pay);
      var cur = {}, first = seen === null, news = [];
      picks().forEach(function (p) {
        if (!p || p.lean) return;
        var k = keyOf(p), st = statusOf(p); cur[k] = st;
        if (!first && seen[k] === "pending" && /^(win|loss|push)$/.test(st)) news.push({ k: k, title: NAME + " · " + (st === "win" ? "✅ WIN" : st === "loss" ? "❌ LOSS" : "➖ PUSH") + " · " + pickLabel(p), body: matchLabel(p) });
        else if (!first && /^(win|loss|push)$/.test(String(seen[k])) && /^(win|loss|push)$/.test(st) && seen[k] !== st && !/manual|^$/i.test(String(p.settledBy || p.settlementSource || ""))) news.push({ k: k, title: "Corrected: " + NAME + " · " + (st === "win" ? "✅ WIN" : st === "loss" ? "❌ LOSS" : "➖ PUSH") + " · " + pickLabel(p), body: matchLabel(p) + " · the final score changed an early result" });
      });
      seen = cur;
      /* no flood in the app either: everything that settled since the last look is ONE message */
      if (news.length === 1) tell(news[0].k, news[0].title, news[0].body);
      else if (news.length > 1) tell("batch-" + news.map(function (n) { return n.k; }).join(","), NAME + " · " + news.length + " settled", news.slice(0, 5).map(function (n) { return n.title.replace(NAME + " · ", "") + (n.body ? " · " + n.body : ""); }).join("\n") + (news.length > 5 ? "\n… and " + (news.length - 5) + " more in Tracked Picks" : ""));
    } catch (_e) {}
  }
  setInterval(settledWatch, 30000); setTimeout(function () { settledWatch(); }, 4000);
  window[P + "ApDone"] = function (body) { show("ap", NAME + " Auto Parlay finished", String(body || "Run finished"), P + "-ap-done"); };
  setTimeout(function () { if (perm() === "granted") ensurePush(false); }, 6000);
  /* a sign-up that did not work is tried again each minute, and one that did is told to the server again twice a day */
  if (window.PushAll) window.PushAll.each(function () { var s0 = saved(); if (perm() === "granted" && push.checked && !atWork && (!push.on || !s0 || Date.now() - s0.at > 12 * 36e5)) ensurePush(false); });
  function panel() {
    var old = document.getElementById("appNotifyPanel"); if (old) { if (old._shut) old._shut(); else old.remove(); redraw = null; return; }
    var c = cfg(), d = document.createElement("div");
    d.id = "appNotifyPanel";
    d.setAttribute("style", "position:fixed;left:10px;right:10px;top:calc(env(safe-area-inset-top,0px) + 64px);z-index:2147483001;background:#111827;color:#fff;border:1px solid #374151;border-radius:12px;padding:14px;font:14px/1.4 -apple-system,system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.5)");
    var stateHtml = function () {
      var p = perm(), bg = p !== "granted" ? "off (allow notifications first)" : push.on ? "<b style=\"color:#4ade80\">on</b> — arrives with the app closed" : (push.checked ? "<b style=\"color:#f87171\">off</b>" + (push.err ? " — " + txt(push.err) : "") : "checking…");
      return "Permission: <b>" + (p === "granted" ? "allowed" : p === "denied" ? "blocked in phone settings" : p === "unsupported" ? "not available here (open the Home Screen app)" : "not asked yet") + "</b><br>Background: " + bg;
    };
