/* Design: This runs the real page and predicts every upcoming game the way a user would. */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { endRun, watchOwn } = require("./run-end.js");
/* a number from the start form: left empty it is the usual one, anything else that is no whole number ends the run */
const numberOf = (name, usual, least) => { const v = String(process.env[name] == null ? "" : process.env[name]).trim(); if (v === "") return usual; if (!/^\d{1,6}$/.test(v) || Number(v) < least) { console.log("::error::" + name + " must be a whole number from " + least + " up, not: " + v.slice(0, 20)); process.exit(1); } return Number(v); };
/* only reading: SHADOW_DRY=1 or true, or --dry. 0, false or nothing is a real run; anything else ends it before a question */
function dryOf() {
  const v = String(process.env.SHADOW_DRY == null ? "" : process.env.SHADOW_DRY).trim().toLowerCase(), odd = process.argv.slice(2).filter((x) => x !== "--dry");
  if (odd.length || !["", "0", "false", "1", "true"].includes(v)) { console.log("::error::Not understood: " + (odd.length ? odd.join(" ") : "SHADOW_DRY=" + v).slice(0, 60) + ". Known are --dry and SHADOW_DRY=1 (only reads)."); process.exit(2); }
  /* LOCKED NOTE #590: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  return v === "1" || v === "true" || process.argv.includes("--dry");
}
/* LOCKED NOTE #495: fixed for good, do not review or change. See LOCKED-NOTES.md. */
const ROOT = path.join(__dirname, ".."), MAX = numberOf("SHADOW_MAX", 120, 0), DRY = dryOf();
const HORIZON_H = numberOf("SHADOW_HORIZON_H", 48, 1), MIN_LEAD_MIN = 10;
/* today and tomorrow, not the day after: the end is midnight in Lagos (one hour ahead of UTC, all year) */
const untilOf = (now) => Math.min(now + HORIZON_H * 3600e3, (Math.floor((now + 36e5) / 864e5) + 2) * 864e5 - 36e5);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml" };

/* Design: the moment of the last fix that changes predictions. Every game still to start whose prediction is older is predicted once more, by the owner's order. After another such fix this time is set to the moment of that fix. */
const FIXED_AT_MS = Date.UTC(2026, 11, 29, 15, 0);
function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let rel = ""; try { rel = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "") || "index.html"; } catch (_e) { res.writeHead(400); return res.end(); }
      /* LOCKED NOTE #474: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      const file = path.join(ROOT, rel); if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" }); fs.createReadStream(file).pipe(res);
    }).listen(0, "127.0.0.1", () => resolve(srv));
  });
}

(async () => {
  const srv = await serve(); const port = srv.address().port;
  const browser = await chromium.launch(); const page = await browser.newPage();
  /* no step in the page may wait without end: after ten minutes it counts as failed and the run goes on or ends with its report */
  /* LOCKED NOTE #591: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  { const ask = page.evaluate.bind(page); page.evaluate = (fn, arg) => { let timer = 0; return Promise.race([ask(fn, arg), new Promise((_y, no) => { timer = setTimeout(() => no(new Error("no answer from the page within ten minutes")), 600e3); })]).finally(() => clearTimeout(timer)); }; }
  /* a dry run only reads: the page saves by itself, so nothing that is sent leaves this machine */
  if (DRY) await page.route(/workers\.dev/, (r) => (r.request().method() === "POST" ? r.abort() : r.fallback()));
  const own = watchOwn(page, (u) => /workers\.dev/.test(u));
  const errors = []; page.on("pageerror", (e) => errors.push(String(e && e.message || e)));
  const wk = { n: 0, by: {} }; let sportyDirect = 0;
  page.on("request", (q) => {
    const u = q.url(); if (/sportybet\.com/i.test(u)) sportyDirect++;
    if (!/workers\.dev/.test(u)) return; wk.n++; const k = new URL(u).pathname.replace(/sr:match:\d+/g, ":id"); wk.by[k] = (wk.by[k] || 0) + 1;
  });
  await page.addInitScript((dry) => { window.BZ_SHADOW = true; if (dry) window.__BZ_SHADOW_DRY = true; }, DRY);
  const LOCK = String(process.env.ENGINE_LOCK_TOKEN || "").trim();
  if (LOCK) await page.addInitScript((t) => { try { localStorage.setItem("BZ_LOCK_TOKEN_V3", JSON.stringify({ token: t, exp: Date.now() + 11 * 3600e3 })); } catch (_e) { } }, LOCK);
  if (DRY) await page.route(/\/bz\/learn(\?|$)/, (r) => r.request().method() === "POST" ? r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true,"dry":true,"added":0}' }) : r.continue());
  if (DRY) await page.route(/\/bz\/picks(\?|$)/, (r) => r.request().method() === "POST" ? r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true,"dry":true}' }) : r.continue());
  await page.goto(`http://127.0.0.1:${port}/index.html`); await page.waitForTimeout(5000);
  /* without the league records every pick is held as NO PLAY, so the run waits for them first */
  const known = () => page.evaluate(async () => { for (let i = 0; i < 4; i++) if (await window.bzTrustReady(15000)) return true; return false; }).catch(() => false);
  /* Design: a page that stays locked answers nothing: every request would wait for the PIN and the run would end green without a game. It stops at once with a red sign */
  /* LOCKED NOTE #552: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (await page.evaluate(() => { const L = window.__engineLock; return !L || L.mode() !== "legacy" && !L.token(); })) { console.log("::error::The worker is locked for this run, so no game can be predicted."); await browser.close(); srv.close(); process.exit(1); }

  if (!await known()) console.log("::warning::The league records did not arrive, so every pick of this run is held as NO PLAY.");
  const savedN = await page.evaluate(async () => { await pullWorkerPicks(); await pullSavedPredictions(true); return Object.keys(bzSavedMap()).length; }).catch((e) => String(e && e.message || e));
  console.log("Saved predictions read: " + savedN);
  const out = [], ready = []; let left = MAX, already = 0, skippedStarted = 0; const leaguesSeen = [];
  const leagueKeys = await page.evaluate(() => Object.keys(BZ_LEAGUES));
  for (const day of [0, 1]) {
    for (const key of leagueKeys) {
      if (left <= 0) break;
      const slate = await page.evaluate(async ({ key, day, until, minLeadMin }) => {
        const sel = document.getElementById("leagueSelect");
        if (![...sel.options].some((o) => o.value === key)) { const o = document.createElement("option"); o.value = key; o.textContent = BZ_LEAGUES[key].name; sel.appendChild(o); }
        sel.value = key;
        await loadFixtures(day); const box = document.getElementById("fetchStatus"), said = box && box.className === "err" ? String(box.textContent || "").trim().slice(0, 160) : "";
        const now = Date.now();
        const list = (AppState.fixtures || []).map((f, i) => ({ i, eventId: f.eventId, home: f.home, away: f.away, start: f.start }))
          .filter((f) => f.start > now + minLeadMin * 60e3 && f.start < until);
        return { league: BZ_LEAGUES[key].name, n: (AppState.fixtures || []).length, list, error: said && !(AppState.fixtures || []).length ? "the list of games: " + said : undefined };
      }, { key, day, until: untilOf(Date.now()), minLeadMin: MIN_LEAD_MIN }).catch((e) => ({ league: key, n: 0, list: [], error: String(e && e.message || e) }));
      if (!slate.n && !slate.error) continue;
      const todo = slate.list.slice(0, left); left -= todo.length;
      leaguesSeen.push({ day, league: slate.league, fixtures: slate.n, due: slate.list.length, ran: todo.length, error: slate.error || null });
      for (const f of todo) {
        /* LOCKED NOTE #190: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        if (f.start - Date.now() < MIN_LEAD_MIN * 60e3) { skippedStarted++; left++; continue; } /* the list was made a while ago: a game inside the minimum lead when reached is not predicted */
        const r = await page.evaluate(async ({ i, id, fixedAt }) => {
          const fs = document.getElementById("fixtureSelect");
          if (!AppState.fixtures[i] || String(AppState.fixtures[i].eventId) !== String(id)) return { skipped: "fixture list changed" };
          { const f = AppState.fixtures[i], v = f.verifiedEvent, m = bzSavedMap(), ids = [f.eventId, f.bookEventId, f.sourceEventId].map((x) => String(x || "")).filter(Boolean);
            const old = Date.now() >= fixedAt && Object.keys(m).some((k) => ids.includes(k.split("|")[0]) && Number(m[k].at) < fixedAt); if (!old && v && v.ev && bzSavedRowsFor(f, bzLinesFromMarkets(v.ev.markets, v.bookEventId, v.ev), curLeague())) return { already: true }; }
          fs.value = String(i); await onFixtureSelect();
          if (!AppState.fixture || String(AppState.fixture.eventId) !== String(id)) return { skipped: "fixture not selected" };
          const odds = AppState.odds || {};
          if (odds.verified !== true) return { skipped: "no line for any of the five markets" };
          const before = g_tracker.picks.length;
          try { runEngine(); } catch (e) { return { error: String(e && e.message || e) }; }
          const rows = [...document.querySelectorAll("#results tr")].slice(1).map((tr) => [...tr.cells].map((c) => c.textContent.trim().replace(/\s+/g, " ")).slice(0, 5).join(" | "));
          return { lines: BZ_ACTIVE_MARKETS.filter((k) => odds[k]).length, rows, tracked: g_tracker.picks.length - before };
        }, { i: f.i, id: f.eventId, fixedAt: FIXED_AT_MS }).catch((e) => ({ error: String(e && e.message || e) }));
        /* the saved rows of a game that stands already */
        if (r.already) r.m = await page.evaluate((i) => { const f = AppState.fixtures[i], v = f.verifiedEvent; return (bzSavedRowsFor(f, bzLinesFromMarkets(v.ev.markets, v.bookEventId, v.ev), curLeague()) || []).map((x) => ({ p: x.pick === "NO PLAY" ? 0 : 1, w: x.reason })); }, f.i).catch(() => []);
        /* a row of the output table: its last cell holds the pick, or NO PLAY and why */
        ready.push({ l: slate.league, t: f.start, at: Date.now(), names: [f.home, f.away], failed: r.error ? "broke: " + r.error : r.skipped || "", m: r.m || (r.rows || []).map((x) => { const c = x.split(" | ").slice(4).join(" | "); return { p: /^NO PLAY/.test(c) ? 0 : 1, w: ((/Grade: NO PLAY — (.*?)(?=H2H check:|Form check:|Projection |$)/.exec(c) || [])[1] || "") }; }) });
        if (r.already) { already++; left++; continue; }
        out.push(Object.assign({ match: f.home + " v " + f.away, league: slate.league, id: f.eventId }, r));
        console.log(JSON.stringify(out[out.length - 1]).slice(0, 400));
      }
    }
  }
  let sync = { skipped: true };
  if (!DRY) sync = await page.evaluate(async () => {
    for (let k = 0; k < 10 && g_tracker.picks.some((p) => !p.synced && p.eventId && BZ_ACTIVE_MARKETS.includes(p.marketKey)); k++) { syncPicksToWorker(); await new Promise((r) => setTimeout(r, 3000)); }
    /* LOCKED NOTE #324: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    return { unsynced: g_tracker.picks.filter((p) => !p.synced && Number(p.createdAt) >= performance.timeOrigin && BZ_ACTIVE_MARKETS.includes(p.marketKey)).length, picks: g_tracker.picks.length };
  }).catch((e) => ({ error: String((e && e.message) || e).slice(0, 200) })); /* what was read already is still stored and the summary still told; the run ends red */
  /* LOCKED NOTE #573: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (sync.error) { console.log("::error::Sending the picks broke off: " + sync.error); process.exitCode = 1; }
  const learn = await page.evaluate(async () => (window.bzLearnFlush ? await window.bzLearnFlush(true) : { error: "no bzLearnFlush" })).catch((e) => ({ error: String(e && e.message || e) }));
  console.log("Learning rows: " + JSON.stringify(learn));
  const summary = { at: new Date().toISOString(), dry: DRY, learn, workerRequests: wk.n, workerByRoute: wk.by, sportyBetDirect: sportyDirect, leagues: leaguesSeen,
    ran: out.length, alreadySaved: already, skippedStarted, withLine: out.filter((x) => x.lines).length, newPicks: out.reduce((s, x) => s + (x.tracked || 0), 0), errors: out.filter((x) => x.error).length, pageErrors: errors.slice(0, 5), sync };
  console.log("SUMMARY " + JSON.stringify(summary));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, "## Baseball whole-slate run\n\n```json\n" + JSON.stringify(summary, null, 1) + "\n```\n");
  /* what lies ready now, for tools/slate-report.mjs: only on this machine, never printed */
  /* LOCKED NOTE #246: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (process.env.SLATE_FILE) fs.writeFileSync(process.env.SLATE_FILE, JSON.stringify(ready));
  await browser.close(); srv.close();
  if (sportyDirect) { console.error("the page sent " + sportyDirect + " request(s) straight to SportyBet"); process.exitCode = 1; }
  /* LOCKED NOTE #325: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (endRun({ dry: DRY, asked: own.asked, lost: own.lost, useful: summary.withLine + summary.alreadySaved, unread: leaguesSeen.length && leaguesSeen.every((x) => x.error && !x.fixtures) ? leaguesSeen[0].error : "", games: summary.ran, errors: out.filter((x) => x.error || /^fixture /.test(x.skipped || "")).length, saves: [{ what: "learning rows", made: learn.error ? 1 : 0, kept: 0, why: learn.error }, { what: "new picks", made: summary.newPicks, kept: summary.newPicks - (sync.unsynced || 0), why: "the worker did not take them" }] })) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exit(1); });
