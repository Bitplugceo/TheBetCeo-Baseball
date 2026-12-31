# Map of this engine

Written by `node tools/audit.mjs --write`. Do not change it by hand.

The audit goes from number 1 to the last number. A file is finished after two clean audits in a row. When the file is changed, it opens again by itself.

161 files, 0 finished.

- **Works with**: the numbers of the files it shares names with, the closest first. Look at them when a fault leaves the file.
- 🔒: it holds a LOCKED INPUT part, which is changed only when the owner asks for it.

The big files `index.html` are joined from the parts by `node tools/build.mjs`; they are not in this list.

## 01. Start of the page: first safety, addresses, storage, buttons

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1 | `parts/ORDER-index.html` | 279 | #time-limit-v1, #phone-room-v1, #bz-formula-v1, #bz-ratings-v1, #line-watch-v1, #slip-book-v1, #engine-one-rule-v1, #look-css and 28 more | 7, 36, 41, 48, 79, 80, 86, 88, 89, 129 | open |
| 2 | `parts/01-start/01-boot-errors.js` | 118 | spawnFatalTerminal, __betceoWatchdogError, __betceoWatchdogRejection, whenLoaded, __BETCEO_WATCHDOG_LOADED, __BETCEO_ENGINE_BOOT_SEEN, __BETCEO_FATAL_SHOWN, fetch | 21, 57, 89, 99 | open |
| 3 | `parts/01-start/02-boot.js` | 85 | bzSyncBodyScrollLock, closeTrackerExportChooser, boot, __bzOpenTracker, triggerTrackerMilitaryRaid, __BETCEO_ENGINE_BOOT_SEEN, TT | 10, 16, 20, 24, 25, 26, 28, 57, 58, 99 | open |
| 4 | `parts/01-start/03-on-click.js` | 14 |  | 37 | open |

## 03. Leagues and teams

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 5 | `parts/03-leagues-and-teams/01-league-picker.js` | 64 | init, opts, letterOf, label, render, measure, jump, open and 4 more | 88, 89 | open |

## 04. Where games, results and statistics come from

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 6 | `parts/04-data-sources/01-fetch-stats.js` 🔒 | 49 | fetchStats | 3, 10, 13, 16, 20, 21, 34, 48, 57, 86 | open |

## 05. Games of the day and betting lines

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 7 | `parts/05-games-and-lines/01-fetch-json.js` 🔒 | 110 | fetchJson, bzUsageFmt, bzUsageBadgeHtml, bzUsageRefresh, bzAddSportyId, bzSportyIdCandidates, bzSportyBookEventRef, bzTimestampMs and 7 more | 1, 9, 10, 13, 26, 31, 40, 44, 57, 58 | open |
| 8 | `parts/05-games-and-lines/02-same-team-names.js` 🔒 | 36 | bzTokenEditDistanceOne, bzVerifiedSamePlayer | 20, 44 | open |
| 9 | `parts/05-games-and-lines/03-fetch-verified-prematch-event.js` 🔒 | 180 | bzSportyParticipants, bzSportyParticipantIds, bzFetchVerifiedPrematchEvent, bzFixtureFromEvent, bzSportyListRows, bzVerifiedEventFromRawListMarkets, bzVerifiedEventFromFixtureSnapshot, bzLineBookable and 2 more | 7, 10, 11, 12, 13, 20, 43, 44, 45, 47 | open |
| 10 | `parts/05-games-and-lines/04-load-fixtures.js` 🔒 | 93 | bzFreshRestore, clearInputs, onLeagueChange, watDayBounds, loadFixtures, onFixtureSelect, BZ_LINE_IDS, BZ_H2H_IDS and 3 more | 3, 6, 7, 9, 12, 16, 20, 57, 88, 99 | open |
| 11 | `parts/05-games-and-lines/05-pick-main-line.js` 🔒 | 74 | bzOutcomeActive, bzIsQuarterLine, bzOutcomeSide, bzSpecLine, pickMainLine, bzLinesFromMarkets, bzFairSig, bzLineBoxValue and 4 more | 9, 10, 12, 17, 20, 21, 24, 34, 40, 57 | open |
| 12 | `parts/05-games-and-lines/06-fetch-lines.js` 🔒 | 39 | bzListYoung, fetchLines, bzShowLines, BZ_LIST_YOUNG_MS | 3, 9, 10, 11, 17, 20, 43, 57, 86 | open |

## 06. Last matches (form) and head to head

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 13 | `parts/06-form-and-meetings/01-meeting-row.js` 🔒 | 61 | bzFetchHistory, bzTeamGames, bzMeetingRow, bzFetchH2H, bzLoadMatchData | 6, 7, 9, 15, 44, 48, 57, 84, 88 | open |
| 14 | `parts/06-form-and-meetings/02-the-same-reading-as-the-engine.js` | 43 | parseCount, badCount, updateLabels, updateAll, bzUpdateSampleCountLabels | 34, 84, 88, 89 | open |

## 08. The engine: the numbers behind a prediction

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 15 | `parts/08-engine/01-ratings.js` | 63 | bzRatingsInstall, pull, ready, later, take, fresh, row, find and 6 more | 7, 13, 17, 21, 22, 33, 34, 36, 45, 80 | open |
| 16 | `parts/08-engine/02-request-run.js` | 61 | bzHomeEligible, bzOnlyShown, bzShowPredicted, bzRunPressed, bzRequestRun, relabel, bzBoundNames, bzInvalidateMatchup and 6 more | 3, 6, 10, 20, 21, 22, 24, 34, 57, 88 | open |
| 17 | `parts/08-engine/03-predict-legs.js` 🔒 | 130 | effectiveEdge, bzEdgeText, bzProjText, bzGradeOf, evaluate, bzExpectedOpenTotalMarketIssues, bzRunBlockReason, bzRefreshLinesBeside and 6 more | 10, 11, 21, 24, 33, 34, 35, 45, 57, 80 | open |

## 09. Predict page: from the numbers to the pick

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 18 | `parts/09-predict/01-page-league-section.html` | 134 | #leagueSection, #leagueSelect, #fixtureSection, #fixtureToolbar, #fixturesTodayBtn, #fixturesTomorrowBtn, #fixtureSelectLabel, #fixtureSelect and 53 more | 84, 99 | open |
| 19 | `parts/09-predict/02-page-h2h-1-h-section.html` | 132 | #useFTH2HLabel, #aFTH2H, #useFTH2HAllowedLabel, #bFTH2H, #h2h1HSection, #use1HH2HLabel, #a1HH2H, #use1HH2HAllowedLabel and 17 more | 88, 92, 99 | open |
| 20 | `parts/09-predict/03-make-sections-collapsible.js` | 57 | normName, bzTok, bzFoldTok, statsSig, wilson, setVal, setTag, fmtDT and 15 more | 3, 6, 10, 11, 12, 16, 21, 24, 25, 57 | open |
| 21 | `parts/09-predict/04-run-engine.js` | 67 | runEngine, bzH2HFromInputs, __bzLastModel, __bzHeld, bzRatingsCame | 2, 3, 6, 11, 15, 16, 17, 20, 33, 57 | open |
| 22 | `parts/09-predict/05-render-rows.js` | 67 | explainDetails, bzLockHistory, bzLockOldChoose, bzLockRankChoose, renderRows, g_tracker | 3, 15, 16, 17, 25, 33, 53, 57, 80, 99 | open |

## 10. Tracked Picks page

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 23 | `parts/10-tracked-picks/01-page-tracker-analytics-panel.html` | 100 | #trackedPicksWrap, #trackerAnalyticsPanel, #trackerEmpty, #trackedPicksTable, #trackedPicksBody, #trackerDeleteConfirm, #trackerDeleteConfirmText, #trackerDeleteCancelBtn and 21 more | 89, 99, 129 | open |
| 24 | `parts/10-tracked-picks/02-one-pick.js` | 107 | bzMainLineOnly, trackerParse, trackerJoinUnread, trackerLoad, bzEventTimeMs, archiveOldTrackedPicks, trackerSave, watDayKey and 5 more | 3, 17, 20, 25, 26, 27, 28, 34, 57, 86 | open |
| 25 | `parts/10-tracked-picks/03-track-picks.js` | 57 | trackPicks, bzPickFingerprint, bzAckSyncedPicks, bzDelOut, bzSendDeleted, bzNoteDeleted, bzScheduleSyncRetry, syncPicksToWorker and 5 more | 3, 7, 20, 22, 24, 26, 27, 32, 33, 57 | open |
| 26 | `parts/10-tracked-picks/04-pull-worker-picks.js` | 117 | scheduleLiveClockPoll, pollLiveGameClocks, bzLivePull, bzLiveRow, bzLiveBlockHtml, raidLog, bzReconcileBuckets, bzPurgeZombieKeys and 3 more | 3, 7, 20, 22, 24, 25, 27, 30, 31, 57 | open |
| 27 | `parts/10-tracked-picks/05-render-tracker.js` | 86 | bzRestorePicks, bzResolveRenderedPick, renderTracker, g_trackerRendered, __bzAutoFilter, __trackerRenderLimit | 3, 24, 25, 26, 30, 37, 57, 58, 83, 99 | open |
| 28 | `parts/10-tracked-picks/06-tracker-text.js` | 34 | trackerText, copyText, saveTrackerTextFile, openTrackerExportChooser, g_scrollLockY | 3, 22, 24, 32, 51, 57 | open |
| 29 | `parts/10-tracked-picks/07-tracker-fullscreen.js` | 148 | cs, alphaOf, isOpenStyle, stillOpen, sheetOf, opaque, isFullOverlay, lockedY and 16 more | 88, 89, 129 | open |

## 11. Settling picks: win, loss, push

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 30 | `parts/11-settle-picks/01-actual-of.js` | 32 | bzActualOf, bzScoreOf, bzResultText, settlePick, bzScoreOk | 26, 27, 31, 54, 57, 99 | open |
| 31 | `parts/11-settle-picks/02-auto-settle.js` | 91 | bzResultStatusForActual, bzCountNow, bzSettleLive, bzFinalizeEarly, bzVoid, autoSettle, bzOnNow, g_bzSettleConflictSeen and 4 more | 3, 7, 22, 24, 26, 27, 30, 32, 57, 82 | open |
| 32 | `parts/11-settle-picks/03-open-manual-settle.js` | 34 | openManualSettle, reportText | 3, 20, 22, 24, 25, 27, 28, 31, 57, 80 | open |

## 12. Learner

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 33 | `parts/12-learner/01-take-thresholds.js` | 47 | noPlay, readTeam, computeModel, bzShutWhy, bzSoon, bzTakeThresholds, loadWorkerThresholds, BZ_MODEL_VERSION and 6 more | 3, 17, 21, 22, 34, 35, 36, 37, 57, 80 | open |
| 34 | `parts/12-learner/02-saved-rows-for.js` | 90 | bzEdgeBase, bzLearnLoad, bzLearnRecord, bzSavedMap, bzNewestSaved, bzDqOf, bzSavedPut, pullSavedPredictions and 6 more | 3, 16, 17, 24, 33, 35, 41, 57, 80, 84 | open |
| 35 | `parts/12-learner/03-league-trust-html.js` | 89 | bzFinalOf, loadLeagueTrust, bzTrustReady, bzHoldOver, bzTrustCame, bzLeaguePausedWhy, bzLeaguePauseGate, configLabHtml and 8 more | 3, 7, 17, 20, 21, 24, 33, 34, 37, 57 | open |
| 36 | `parts/12-learner/04-config-html.js` | 36 | configText, changeLogHtml, brainHtml, ownGamesHtml, configHtml, BZ_MK_NAME, openEngineErrorDebug | 1, 3, 15, 17, 33, 37, 54, 57, 79, 80 | open |
| 37 | `parts/12-learner/05-config-page-html.js` | 82 | debugHtml, healthHtml, bzLearnRefresh, configPageHtml, g_bzLearn | 4, 7, 27, 33, 35, 36, 57, 58, 80, 83 | open |

## 14. Auto Parlay

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 38 | `parts/14-auto-parlay/01-page-ap-modal.html` | 135 | #apModal, #apHead, #apClose, #apToolbar, #apLegsMinus, #apLegs, #apLegsPlus, #apDayWrap and 52 more | 40, 80 | open |
| 39 | `parts/14-auto-parlay/02-load.js` | 155 | $, sleep, esc, fin, clampInt, withTimeout, dayKeyOf, keyToOffset and 24 more | 40, 41, 42, 43, 45, 46, 48, 51, 52, 57 | open |
| 40 | `parts/14-auto-parlay/03-draw-leagues-all.js` | 172 | candFromPick, bestOfGame, dirOfCand, leagueTier, candKey, pickLabel, marketLabel, fmtPct and 16 more | 39, 41, 42, 43, 47, 48, 51, 52, 55, 57 | open |
| 41 | `parts/14-auto-parlay/04-discover.js` | 141 | discover, bzDiagnostic, setErr, bzPaidAt, bzBookAt, bzPublishLegs, bzSavedAtOf, bzTrackedResult and 4 more | 34, 39, 40, 42, 44, 46, 51, 52, 57, 86 | open |
| 42 | `parts/14-auto-parlay/05-predict-one-now.js` 🔒 | 152 | predictOneNow, fillReady, fillSoon, normGrade, candidateKey, edgePct, h2hPass, bzSelectLock and 11 more | 21, 22, 24, 39, 40, 41, 43, 45, 52, 57 | open |
| 43 | `parts/14-auto-parlay/06-scan-day.js` | 182 | startAutoMarketPreflight, takeAutoMarketPreflight, prefetchAutoMarketsAhead, autoTotalMarketStatus, filterTotalMarketFixtures, lane, scanDay, marketLane and 3 more | 7, 9, 11, 12, 39, 40, 41, 42, 45, 57 | open |
| 44 | `parts/14-auto-parlay/07-track-it.js` 🔒 | 121 | bzLeaguesForDay, fetchFixtures, bzSamePlayer, bzMatchIdentity, getLines, histFor, guard, trackIt and 5 more | 7, 8, 9, 10, 11, 13, 24, 41, 45, 57 | open |
| 45 | `parts/14-auto-parlay/08-predict-core.js` 🔒 | 147 | bzDecideLeg, bzPredictCore, bzAvail, bzMarketLines, autoAvailableMarketLabel, bzSameBookSelection, bzFreshBookPick, pendingFor and 8 more | 17, 39, 42, 43, 44, 46, 47, 48, 52, 57 | open |
| 46 | `parts/14-auto-parlay/09-render.js` | 178 | recheckSaved, lane, runLoop, pauseRun, counts, render, markSeg | 34, 39, 40, 41, 44, 45, 47, 48, 51, 52 | open |
| 47 | `parts/14-auto-parlay/10-render-all-games.js` | 163 | lineOf, renderAllGames, _moved, candidates, addCandidate, availableMarketRows, isLocked, row and 1 more | 9, 11, 39, 40, 45, 48, 49, 50, 57, 88 | open |
| 48 | `parts/14-auto-parlay/11-render-book.js` | 146 | slipSnapshotKey, slipSel, renderBook, bzParlayGroupCounts, slipStats, parlayText, bookBaseUrl, legName and 13 more | 1, 39, 40, 45, 47, 49, 50, 51, 52, 99 | open |
| 49 | `parts/14-auto-parlay/12-book-slip-now.js` | 136 | postBook, sortByKickoff, splitIsCorrect, legLine, bindCopyBox, bookSlip, bookSlipNow, bkLoad and 11 more | 39, 40, 42, 47, 48, 50, 51, 52, 86, 97 | open |
| 50 | `parts/14-auto-parlay/13-run-split.js` | 114 | rndLoad, rndSave, rndReset, multiKey, multiN, askGone, setMultiN, updateMultiHint and 11 more | 39, 40, 47, 48, 49, 51, 86, 97, 99 | open |
| 51 | `parts/14-auto-parlay/14-run-random.js` | 152 | runRandom, bindMulti, copyText, fallback, availableMap, openLeagues, closeLeagues, drawLeagues and 10 more | 7, 9, 39, 40, 41, 46, 48, 49, 50, 52 | open |
| 52 | `parts/14-auto-parlay/15-bind.js` | 179 | apNotifyDone, openPanel, closePanel, clearAll, forgetAll, bind, setLegs, setDay and 8 more | 10, 20, 39, 40, 41, 42, 45, 46, 48, 51 | open |
| 53 | `parts/14-auto-parlay/16-lock-rank.js` | 146 | gradeRank, outcome, prob, newStats, slot, addRow, buildStats, score and 8 more | 22, 34, 41, 44, 45, 80, 83, 84, 88, 91 | open |

## 15. Results by match and reports

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 54 | `parts/15-results-and-reports/01-report-html.js` | 52 | reportHtml, _sevClass | 20, 24, 27, 30, 33, 36, 37, 57, 58, 99 | open |
| 55 | `parts/15-results-and-reports/02-results-by-match-1.js` | 160 | gradeScore, winOf, cmpPick, dayKey, dayLabel, badge, install, allRows and 11 more | 3, 39, 40, 41, 42, 43, 45, 56, 88, 99 | open |
| 56 | `parts/15-results-and-reports/03-results-by-match-2.js` | 39 | actualText, winPct, rows | 22, 27, 31, 37, 40, 54, 55, 57, 58, 99 | open |

## 16. Debug

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 57 | `parts/16-debug/01-engine-debug.js` 🔒 | 98 | isFiniteVal, bzIsHcp, bzIsWin, bzSided, bzHcpText, bzLineText, bzTableText, bzPickText and 41 more | 11, 17, 21, 24, 26, 27, 33, 34, 37, 44 | open |
| 58 | `parts/16-debug/02-debug-panel.js` | 71 | log, clear, toggleFilter, copy, _render, open, close, syncTrackerModalView and 19 more | 3, 7, 22, 27, 37, 40, 52, 54, 88, 99 | open |

## 17. Phone app: messages, storage, refresh, cloud copy

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 59 | `parts/17-phone-app/01-refresh-fab.js` | 94 | clamp, vw, vh, place, saved, save, wait, refreshToNewest and 2 more | 89, 92, 99 | open |
| 60 | `parts/17-phone-app/02-app-notify.js` | 131 | cfg, saveCfg, txt, perm, swReg, show, api, keyBytes and 14 more | 22, 40, 48, 58, 83, 86, 88, 95, 97, 99 | open |
| 61 | `parts/17-phone-app/03-app-fullbleed.js` | 32 | solid, bgOf, overlayAt, check, soon, start | 89 | open |
| 62 | `parts/17-phone-app/04-refresh-on-open.js` | 115 | touched, busy, held, offer, typing, reloadOnce, askWorker, check and 1 more | 39, 52, 86, 88, 92, 129 | open |

## 18. Look: colours, sizes, places

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 63 | `parts/18-look/01-engine-1-ffffff-dark-mode.css` | 325 |  | 40, 99 | open |
| 64 | `parts/18-look/02-engine-2-dark-mode-autocomplete-list.css` | 327 |  | 89, 99 | open |
| 65 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table.css` | 327 |  | 40, 89, 99, 129 | open |
| 66 | `parts/18-look/04-engine-4-engine-alert-dark-mode.css` | 333 |  | 40, 99 | open |
| 67 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye.css` | 328 |  | 40 | open |
| 68 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel.css` | 313 |  | 40, 99 | open |
| 69 | `parts/18-look/07-theme.js` | 12 |  | 88, 99 | open |
| 70 | `parts/18-look/08-league-picker.css` | 18 |  |  | open |
| 71 | `parts/18-look/09-auto-parlay.css` | 357 |  | 40, 99 | open |
| 72 | `parts/18-look/10-learn-style.css` | 70 |  | 40, 99 | open |
| 73 | `parts/18-look/11-settle-style.css` | 86 |  | 89, 99, 129 | open |
| 74 | `parts/18-look/12-phone-chrome-style.css` | 10 |  |  | open |
| 75 | `parts/18-look/13-bottom-gap-of-the-phone.js` | 26 | isStandalone, measureBottomGap, measureTopRed, toggleTop, all, init | 88, 89, 99 | open |
| 76 | `parts/18-look/14-copy-confirm.js` | 12 |  |  | open |
| 77 | `parts/18-look/15-tracker-fullscreen.css` | 30 |  | 99 | open |
| 78 | `parts/18-look/16-touch-area.css` | 27 |  | 88 | open |

## 20. Files that all six engines share

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 79 | `shared/brain-watch.js` | 36 | pull, rows, BRAIN_WATCH_CFG, engineBrain | 1, 36, 37, 80, 85, 86 | open |
| 80 | `shared/bz-formula.js` | 116 | fin, mean, sd, hold, lg, sg, runs, scores and 17 more | 17, 22, 33, 34, 123, 124, 141, 143, 144, 151 | open |
| 81 | `shared/data-quality.js` | 25 | make, count, pack, level, why, html, DataQuality | 17, 27, 40, 47, 83, 84 | open |
| 82 | `shared/decided.js` | 65 | num, grade, sure, forget, again, wait, game, Decided | 26, 31, 80, 83, 97 | open |
| 83 | `shared/edge-lab.js` | 150 | num, miss, pct, sgn, time, played, tally, clv and 30 more | 11, 17, 21, 24, 27, 37, 84, 86, 88, 99 | open |
| 84 | `shared/games-used.js` | 51 | day, last, apart, rest, playedSince, season, recent, label and 7 more | 13, 14, 15, 18, 34, 42, 53, 54, 80, 83 | open |
| 85 | `shared/learner-honest.js` | 22 | last, lines, html, brain, LearnerHonest | 37, 79, 80, 99 | open |
| 86 | `shared/line-watch.js` | 209 | hard, half, noWhole, judge, open, stand, text, firstOf and 31 more | 1, 3, 24, 27, 41, 80, 83, 92, 97, 99 | open |
| 87 | `shared/look.css` | 87 |  | 40, 99 | open |
| 88 | `shared/look.js` | 253 | $, esc, get, put, chosen, phoneDark, isDark, mark and 42 more | 1, 10, 16, 47, 53, 55, 58, 62, 83, 89 | open |
| 89 | `shared/match-list.js` | 60 | games, head, loading, known, row, draw, settle, choose and 4 more | 1, 2, 3, 5, 6, 10, 14, 16, 88, 99 | open |
| 90 | `shared/match-open.js` | 64 | name, link, say, wait, open, choose, dayOf, start and 1 more | 27, 47, 52, 88 | open |
| 91 | `shared/one-rule.js` | 56 | num, need, count, form, agree, reach, hard, paint and 2 more | 24, 25, 34, 37, 39, 40, 41, 42, 44, 45 | open |
| 92 | `shared/phone-room.js` | 169 | open, rows, missing, noted, read, newest, mark, write and 11 more | 16, 19, 24, 26, 27, 34, 36, 37, 41, 86 | open |
| 93 | `shared/price-receipt.js` | 50 | num, price, text, has, book, scope, side, why and 12 more | 1, 17, 25, 26, 27, 43, 44, 55, 86, 115 | open |
| 94 | `shared/price-rule.js` | 28 | price, shut, stops, key, list, of, PriceRule | 11, 17, 26, 34, 40, 41, 53, 80 | open |
| 95 | `shared/push-all.js` | 51 | get, put, bytes, pathOf, own, awake, note, ask and 4 more | 48, 60, 88 | open |
| 96 | `shared/raid.js` | 75 | watch, end, say, wait, run, each, fetch, __fetchLimit and 1 more | 26, 99 | open |
| 97 | `shared/slip-book.js` | 140 | refused, no, say, why, noAnswer, keyOf, idOf, lineIn and 9 more | 25, 32, 35, 48, 49, 50, 51, 54, 86, 99 | open |
| 98 | `shared/slip-mix.js` | 47 | num, ev, allows, worth, pick, table, take, said and 1 more | 39, 47, 52, 80, 83, 88 | open |
| 99 | `shared/table-view.js` | 88 | shown, num, edge, hcp, team, hcpPick, side, margin and 15 more | 3, 10, 22, 27, 30, 48, 50, 54, 55, 58 | open |

## 21. Server: its other files

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 100 | `worker/book-lines.js` | 61 | sportyCopy, mainKey, market, joinLines, joinGames, TIE_MS, boxOf, group and 1 more | 101, 103, 104 | open |
| 101 | `worker/book-list.js` | 34 | withFair, eventOf, bookEvents, bookEvent, num, sportyOf, inList | 100, 103, 104, 112 | open |
| 102 | `worker/book.js` | 57 | cleanSelections, bookReason, bookSelections, bookingLookup, MAX_BOOK_SELECTIONS, gateRefusal | 109, 112 | open |
| 103 | `worker/books-sport.js` | 15 | OU, PREFIX, AHEAD_H, MARKETS, NAMES, SPORT_NAME, FULL, SUPER and 1 more | 100, 101, 104, 133 | open |
| 104 | `worker/books.js` | 221 | keep, bangbetPrices, bangbetGames, superbetPrices, superbetGames, ask, nextGames, round and 29 more | 100, 101, 103, 105, 111, 112, 134, 135, 141 | open |
| 105 | `worker/bz-worker.js` | 112 | ownPagesOnly, ratingsRoute, appMirrorRoute, BZ_LOCK, BZ_PUSH_CFG, BUILD, CORS, json and 4 more | 104, 107, 108, 111, 112, 114, 115, 116, 117, 119 | open |
| 106 | `worker/config-lab.js` | 14 | configLab, LAB, range, ruleName | 111 | open |
| 107 | `worker/engine-lock.js` | 108 | sha256Hex, hmacHex, sameHex, shortText, callerOf, soundCount, createEngineLock, key and 7 more | 105 | open |
| 108 | `worker/espn.js` 🔒 | 226 | normTeam, teamNames, rowsOf, validFinal, espnJson, fetchDay, fetchWeek, mergeRows and 36 more | 105, 112, 117, 118, 119, 144 | open |
| 109 | `worker/gate.js` 🔒 | 180 | ownerOf, turnHolder, limitedAnswer, cleanState, gateMode, sbGate, gateStatus, _resetLocalGate and 20 more | 102, 112 | open |
| 110 | `worker/league-trust.js` | 73 | wilson, tally, leagueStats, evaluateLeagues, leaguePaused, LEAGUE_TRUST_RULES, R, r3 | 111 | open |
| 111 | `worker/learn.js` | 222 | cleanDq, cleanFinal, cleanLearnRow, learnPost, savedPredictions, playedLine, settleLearn, winScore and 22 more | 104, 105, 106, 110, 115, 118, 119 | open |
| 112 | `worker/legacy.js` 🔒 | 276 | leagueOfName, leagueOf, linesOnly, compactUpcoming, getText, putText, pageSizeFor, learnPageSize and 35 more | 101, 102, 104, 105, 108, 109, 119 | open |
| 113 | `worker/lines-sport.js` | 15 | PREFIX, BLOCKED, SPORTY, SIDED, ENDED, OLD | 114, 134, 135, 141 | open |
| 114 | `worker/lines.js` | 21 | linesPage, linesBooks, JSON_TYPE, piece, whole, BOOK_SRC | 105, 113 | open |
| 115 | `worker/picks.js` | 156 | userOf, sbIdOf, cleanPick, movedOf, picksDelete, byHand, picksPost, picksGet and 9 more | 93, 105, 111, 116, 118, 119 | open |
| 116 | `worker/push.js` | 203 | pushBucket, pushB64u, pushUnb64u, pushCat, pushHmac, pushLoad, pushChange, pushKeysOk and 22 more | 105, 115 | open |
| 117 | `worker/season.js` | 14 | seasonStep, KEY, LOOK_AWAKE | 105, 108, 119, 135 | open |
| 118 | `worker/settle.js` | 42 | actualOf, scoreOf, verdict, finalsLookup, BZ_MARKETS, MARKET_IDS, SIDES | 108, 111, 115, 141 | open |
| 119 | `worker/store.js` | 42 | hasStore, getJson, putJson, update, list, del, PREFIX | 105, 108, 111, 112, 115, 117, 135, 136 | open |
| 120 | `worker/usage.js` | 41 | readUsage, usageRoute, backgroundAllowed, USAGE_CACHE_S, FREE_DAILY, BACKGROUND_CAP | 105 | open |

## 22. App: service worker and small pages

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 121 | `sw-app.js` | 143 | mine, relPath, keyOf, timed, savedCopy, isHome, sameBytes, roomLeft and 15 more |  | open |

## 23. Jobs and tools that run on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 122 | `tools/audit.mjs` | 70 | files, links, paths, map, front, at, SUBJECTS, PATHS and 4 more | 126 | open |
| 123 | `tools/backtest-core.mjs` | 52 | linesOf, looks, trustFrom, replay, BOOKED, ok, newSum, HOLD and 8 more | 80, 124, 143, 144, 151 | open |
| 124 | `tools/backtest-job.mjs` | 15 | runBacktest, day, tidy | 80, 123, 142, 143, 149, 155 | open |
| 125 | `tools/brain-open.mjs` | 44 | ROOT, odd, store, me, key, ssh, there, closed and 1 more | 142, 156, 157 | open |
| 126 | `tools/build.mjs` | 38 | pieces, lost, where, ROOT, read, targets, bodyOf, build | 122, 155, 156, 157, 158, 159, 160, 161 | open |
| 127 | `tools/clock-jobs.mjs` | 4 | HOUR, JOBS | 128, 155 | open |
| 128 | `tools/clock.mjs` | 23 | late, main | 127, 157, 160 | open |
| 129 | `tools/engine-lock.client.js` | 173 | load, tok, save, clearTok, until, newer, open, css and 24 more | 1, 23, 29, 40, 48, 51, 62, 86, 88, 99 | open |
| 130 | `tools/ev-lab.mjs` | 68 | fairOf, bothPrices, measure, sum, lab, tellLab, LEVELS, BOOK_MARKS and 8 more | 141 | open |
| 131 | `tools/every-ten.mjs` | 19 | loop, EVERY_S, nextAt, run | 160 | open |
| 132 | `tools/honest-core.mjs` | 61 | honestAt, solve, walk, mean, score, report, table, RULE and 7 more | 141 | open |
| 133 | `tools/lines-check.mjs` | 39 | unpacked, gameOf, table, run, num, eventsIn | 103, 155 | open |
| 134 | `tools/lines-core.mjs` | 158 | sportyRow, sportyMarkets, packSporty, packBook, packScores, fairLine, look, turn and 20 more | 104, 113, 135 | open |
| 135 | `tools/lines-job.mjs` | 56 | trouble, readScores, main, HOUR, scoreDays, asleep | 104, 113, 117, 119, 134, 136, 142, 155, 157 | open |
| 136 | `tools/lines-names.mjs` | 7 | sportyHealth | 119, 135 | open |
| 137 | `tools/lock-inputs.mjs` 🔒 | 30 | read, lockedFiles, unread, check, root, sha, skip |  | open |
| 138 | `tools/locked-notes.mjs` | 62 | check, markdown, ROOT, at, load, bare, bareOf |  | open |
| 139 | `tools/mlb-games.mjs` | 42 | ask, book, rowOf, season, BASE, sleep, outsOf | 144, 148, 149 | open |
| 140 | `tools/money-core.mjs` | 46 | priceAt, moneyOf, priceRule, readDays, MONEY_DAYS, BOOK_MARKS, dayOf, paidFor and 3 more | 141 | open |
| 141 | `tools/own-job.mjs` | 24 | betsOf, run, LEARN | 80, 104, 113, 118, 130, 132, 140, 142, 149, 155 | open |
| 142 | `tools/r2-store.mjs` | 26 | openStore | 124, 125, 135, 141, 144, 145, 147, 152 | open |
| 143 | `tools/ratings-core.mjs` | 84 | follow, learn, rows, walk, fit, solve, rate, DAY and 8 more | 80, 123, 124, 144, 151 | open |
| 144 | `tools/ratings-job.mjs` | 54 | openOf, lastGames, comingOf, lineupsOf, coming, rateNext, runRatings, beside and 3 more | 80, 108, 123, 139, 142, 143, 149, 155, 157 | open |
| 145 | `tools/room.mjs` | 24 | folderOf, folders, requests, run, DAY | 142, 155 | open |
| 146 | `tools/run-end.js` | 25 | runFault, endRun, watchOwn, FEW | 153 | open |
| 147 | `tools/season-fill.mjs` | 9 | runFill | 142, 149, 155 | open |
| 148 | `tools/season-now.mjs` | 16 | look, HOUR, counts, near | 139, 157, 160 | open |
| 149 | `tools/season-store.mjs` | 21 | fillYear, allGames, SEASONS, yearsOf, month, wanted | 124, 139, 141, 144, 147, 151 | open |
| 150 | `tools/settings-core.mjs` | 160 | solve, fit, miss2, walk, row, sums, choose, holds and 29 more | 152 | open |
| 151 | `tools/settings-job.mjs` | 18 | bring, F, load, plan | 80, 123, 143, 149, 152, 155 | open |
| 152 | `tools/settings-run.mjs` | 24 | thread, main | 142, 150, 151 | open |
| 153 | `tools/shadow-run.js` | 121 | dryOf, serve, http, numberOf, ROOT, HORIZON_H, untilOf, TYPES and 3 more | 146, 160 | open |
| 154 | `tools/slate-report.mjs` | 35 | reasonOf, summary, tell, FAULT, day, list | 160 | open |

## 24. Timers on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 155 | `.github/workflows/backtest.yml` | 72 |  | 124, 126, 127, 133, 135, 141, 144, 145, 147, 151 | open |
| 156 | `.github/workflows/brain.yml` | 34 |  | 125, 126 | open |
| 157 | `.github/workflows/clock.yml` | 97 |  | 125, 126, 128, 135, 144, 148 | open |
| 158 | `.github/workflows/deploy-bz-worker.yml` | 160 |  | 126 | open |
| 159 | `.github/workflows/locked-inputs.yml` | 19 |  | 126 | open |
| 160 | `.github/workflows/shadow-run.yml` | 113 |  | 126, 128, 131, 148, 153, 154 | open |
| 161 | `.github/workflows/tests.yml` | 178 |  | 126 | open |

## The paths between the files

Checked after all files are finished: follow one real game through every step.

| Path | From where to where | Subjects | Audit |
|---|---|---|---|
| path-1 | Open the page, unlock, change the sport | 01, 17, 20 | open |
| path-2 | League to the games of the day | 03, 04, 05 | open |
| path-3 | Chosen game to form, meetings, injuries and lines | 04, 05, 06, 08 | open |
| path-4 | Numbers to prediction and its reason | 06, 08, 09 | open |
| path-5 | Prediction to tracked pick, to the server and back | 09, 10, 21 | open |
| path-6 | Finished game to settled pick and Results | 04, 10, 11, 15 | open |
| path-7 | Settled picks to the learner to the next prediction | 08, 11, 12 | open |
| path-8 | Background brain to picks and messages | 08, 17, 21 | open |
| path-9 | Auto Parlay to slip to booking | 05, 09, 14, 20 | open |
| path-10 | Phone storage, cloud copy and bringing it back | 01, 10, 17, 21 | open |
| path-11 | Debug says the truth about every step | 04, 08, 11, 16 | open |
| path-12 | Timers, jobs and what they save on the server | 21, 23, 24 | open |
