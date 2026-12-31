/* PART of index.html. */
  setTimeout(function () { whenLoaded(function () {
    if (!window.__BETCEO_ENGINE_BOOT_SEEN) {
      spawnFatalTerminal(
        "Engine boot timeout — main script did not mark BOOT_SEEN within 15s (likely a parse error earlier in the file).",
        "watchdog",
        0,
        0,
        null,
      );
    }
  }); }, 15000);
  setTimeout(function () { whenLoaded(function () {
    if (window.__BETCEO_ENGINE_BOOT_SEEN && typeof window.runEngine !== "function") {
      spawnFatalTerminal(
        "Engine ready timeout — file parsed but runEngine was not defined.",
        "watchdog",
        0,
        0,
        null,
      );
    }
  }); }, 20000);
})();
