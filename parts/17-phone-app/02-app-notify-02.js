/* PART of index.html. */
    var goText = function () { var p = perm(); return p === "granted" ? (push.on ? "Send test from the server" : "Turn on background notifications") : p === "denied" ? "Blocked in phone settings" : "Enable notifications"; };
    d.innerHTML = "<div style=\"display:flex;justify-content:space-between;align-items:center;margin-bottom:8px\"><b>🔔 Notifications · " + NAME + "</b><button type=\"button\" data-x aria-label=\"Close notifications\" style=\"background:none;border:0;color:#fff;font-size:20px\">×</button></div>" +
      "<div data-st style=\"font-size:12px;color:#cbd5e1;margin-bottom:6px\">" + stateHtml() + "</div>" +
      "<label style=\"display:flex;gap:8px;align-items:center;margin:6px 0;color:#fff!important\"><input type=\"checkbox\" data-k=\"settled\"" + (c.settled ? " checked" : "") + "> Pick settled (win / loss / push) + league paused / reopened</label>" +
      "<label style=\"display:flex;gap:8px;align-items:center;margin:6px 0;color:#fff!important\"><input type=\"checkbox\" data-k=\"ap\"" + (c.ap ? " checked" : "") + "> Auto Parlay finished</label>" +
      "<button type=\"button\" data-go style=\"margin-top:8px;padding:8px 14px;border-radius:8px;border:0;background:#16a34a;color:#fff;font-weight:700\">" + goText() + "</button>" +
      "<div data-msg style=\"font-size:12px;color:#cbd5e1;margin-top:8px\"></div>";
    document.body.appendChild(d);
    var msg = d.querySelector("[data-msg]");
    redraw = function () { d.querySelector("[data-st]").innerHTML = stateHtml(); d.querySelector("[data-go]").textContent = goText(); };
    var from = document.activeElement, x = d.querySelector("[data-x]"), key = function (e) { if (e.key === "Escape") { e.stopPropagation(); shut(); } }, shut = d._shut = function () { if (document.removeEventListener) document.removeEventListener("keydown", key, true); d.remove(); redraw = null; try { if (from && from.isConnected && from.focus) from.focus({ preventScroll: true }); } catch (_f) {} };
    d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Notifications"); if (document.addEventListener) document.addEventListener("keydown", key, true); x.onclick = shut; try { x.focus({ preventScroll: true }); } catch (_f) {}
    Array.prototype.forEach.call(d.querySelectorAll("[data-k]"), function (el) { el.onchange = function () { var o = cfg(); o[el.getAttribute("data-k")] = el.checked; saveCfg(o); if (el.getAttribute("data-k") === "settled" && push.on) ensurePush(true); }; });
    d.querySelector("[data-go]").onclick = async function () {
      if (push.testing) { msg.textContent = "The last test is still running."; return; } push.testing = true;
      var b = this; b.disabled = true;
      try {
        if (perm() === "default") { try { await Notification.requestPermission(); } catch (_e) {} }
        if (perm() !== "granted") { msg.textContent = perm() === "denied" ? "Notifications are blocked: Settings → Notifications → " + NAME + "." : "Notifications are not available here."; return; }
        if (!push.on) { msg.textContent = "Turning on…"; await ensurePush(true); }
        if (push.on) {
          msg.textContent = "Asking the server to send a test…";
          var r = await api("test", {}); if (!(r && r.ok) && await ensurePush(true)) r = await api("test", {}); /* the server had lost this phone: it is signed up again */
          msg.textContent = r && r.ok ? "Sent from the server ✓ — it also arrives with the app closed." : "The server could not deliver it (" + (r && (r.error || (r.codes || []).join(",")) || "?") + ").";
        } else { var ok = await show("test", NAME, "Notifications are working (in the app only).", "test"); msg.textContent = (ok ? "Shown in the app. " : "") + (push.err || "Background notifications are off."); }
      } finally { push.testing = false; b.disabled = false; if (redraw) redraw(); }
    };
  }
  window.appNotifyPanel = panel;
})();
