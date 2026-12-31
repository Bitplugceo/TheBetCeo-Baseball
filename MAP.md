# Map of this engine

Written by `node tools/audit.mjs --write`. Do not change it by hand.

The audit goes from number 1 to the last number. A file is finished after two clean audits in a row. When the file is changed, it opens again by itself.

164 files, 0 finished.

- **Works with**: the numbers of the files it shares names with, the closest first. Look at them when a fault leaves the file.
- 🔒: it holds a LOCKED INPUT part, which is changed only when the owner asks for it.

The big files `index.html` are joined from the parts by `node tools/build.mjs`; they are not in this list.

## 01. Start of the page: first safety, addresses, storage, buttons

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1 | `parts/ORDER-index.html` | 281 | #time-limit-v1, #phone-room-v1, #bz-formula-v1, #bz-ratings-v1, #line-watch-v1, #slip-book-v1, #engine-one-rule-v1, #look-css and 28 more | 8, 37, 42, 49, 80, 81, 87, 89, 90, 132 | open |
| 2 | `parts/01-start/01-boot-errors.js` | 118 | spawnFatalTerminal, __betceoWatchdogError, __betceoWatchdogRejection, whenLoaded, __BETCEO_WATCHDOG_LOADED, __BETCEO_ENGINE_BOOT_SEEN, __BETCEO_FATAL_SHOWN, fetch | 22, 58, 90, 101 | open |
| 3 | `parts/01-start/02-boot.js` | 85 | bzSyncBodyScrollLock, closeTrackerExportChooser, boot, __bzOpenTracker, triggerTrackerMilitaryRaid, __BETCEO_ENGINE_BOOT_SEEN, TT | 11, 17, 21, 25, 26, 27, 29, 58, 59, 101 | open |
| 4 | `parts/01-start/03-on-click.js` | 14 |  | 38 | open |
| 5 | `parts/01-start/04-one-rule-last5.js` | 59 | num, need, count, form, agree, reach, hard, paint and 2 more | 54, 85, 93, 99 | open |

## 03. Leagues and teams

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 6 | `parts/03-leagues-and-teams/01-league-picker.js` | 64 | init, opts, letterOf, label, render, measure, jump, open and 4 more | 89, 90 | open |

## 04. Where games, results and statistics come from

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 7 | `parts/04-data-sources/01-fetch-stats.js` 🔒 | 49 | fetchStats | 3, 11, 14, 17, 21, 22, 35, 49, 58, 87 | open |

## 05. Games of the day and betting lines

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 8 | `parts/05-games-and-lines/01-fetch-json.js` 🔒 | 110 | fetchJson, bzUsageFmt, bzUsageBadgeHtml, bzUsageRefresh, bzAddSportyId, bzSportyIdCandidates, bzSportyBookEventRef, bzTimestampMs and 7 more | 1, 10, 11, 14, 27, 32, 41, 45, 58, 59 | open |
| 9 | `parts/05-games-and-lines/02-same-team-names.js` 🔒 | 36 | bzTokenEditDistanceOne, bzVerifiedSamePlayer | 21, 45 | open |
| 10 | `parts/05-games-and-lines/03-fetch-verified-prematch-event.js` 🔒 | 180 | bzSportyParticipants, bzSportyParticipantIds, bzFetchVerifiedPrematchEvent, bzFixtureFromEvent, bzSportyListRows, bzVerifiedEventFromRawListMarkets, bzVerifiedEventFromFixtureSnapshot, bzLineBookable and 2 more | 8, 11, 12, 13, 14, 21, 44, 45, 46, 48 | open |
| 11 | `parts/05-games-and-lines/04-load-fixtures.js` 🔒 | 93 | bzFreshRestore, clearInputs, onLeagueChange, watDayBounds, loadFixtures, onFixtureSelect, BZ_LINE_IDS, BZ_H2H_IDS and 3 more | 3, 7, 8, 10, 13, 17, 21, 58, 89, 101 | open |
| 12 | `parts/05-games-and-lines/05-pick-main-line.js` 🔒 | 74 | bzOutcomeActive, bzIsQuarterLine, bzOutcomeSide, bzSpecLine, pickMainLine, bzLinesFromMarkets, bzFairSig, bzLineBoxValue and 4 more | 10, 11, 13, 18, 21, 22, 25, 35, 41, 58 | open |
| 13 | `parts/05-games-and-lines/06-fetch-lines.js` 🔒 | 39 | bzListYoung, fetchLines, bzShowLines, BZ_LIST_YOUNG_MS | 3, 10, 11, 12, 18, 21, 44, 58, 87 | open |

## 06. Last matches (form) and head to head

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 14 | `parts/06-form-and-meetings/01-meeting-row.js` 🔒 | 61 | bzFetchHistory, bzTeamGames, bzMeetingRow, bzFetchH2H, bzLoadMatchData | 7, 8, 10, 16, 45, 49, 58, 85, 89 | open |
| 15 | `parts/06-form-and-meetings/02-the-same-reading-as-the-engine.js` | 43 | parseCount, badCount, updateLabels, updateAll, bzUpdateSampleCountLabels | 35, 85, 89, 90 | open |

## 08. The engine: the numbers behind a prediction

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 16 | `parts/08-engine/01-ratings.js` | 63 | bzRatingsInstall, pull, ready, later, take, fresh, row, find and 6 more | 8, 14, 18, 22, 23, 34, 35, 37, 46, 81 | open |
| 17 | `parts/08-engine/02-request-run.js` | 61 | bzHomeEligible, bzOnlyShown, bzShowPredicted, bzRunPressed, bzRequestRun, relabel, bzBoundNames, bzInvalidateMatchup and 6 more | 3, 7, 11, 21, 22, 23, 25, 35, 58, 89 | open |
| 18 | `parts/08-engine/03-predict-legs.js` 🔒 | 130 | effectiveEdge, bzEdgeText, bzProjText, bzGradeOf, evaluate, bzExpectedOpenTotalMarketIssues, bzRunBlockReason, bzRefreshLinesBeside and 6 more | 11, 12, 22, 25, 34, 35, 36, 46, 58, 81 | open |

## 09. Predict page: from the numbers to the pick

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 19 | `parts/09-predict/01-page-league-section.html` | 134 | #leagueSection, #leagueSelect, #fixtureSection, #fixtureToolbar, #fixturesTodayBtn, #fixturesTomorrowBtn, #fixtureSelectLabel, #fixtureSelect and 53 more | 85, 101 | open |
| 20 | `parts/09-predict/02-page-h2h-1-h-section.html` | 132 | #useFTH2HLabel, #aFTH2H, #useFTH2HAllowedLabel, #bFTH2H, #h2h1HSection, #use1HH2HLabel, #a1HH2H, #use1HH2HAllowedLabel and 17 more | 89, 93, 101 | open |
| 21 | `parts/09-predict/03-make-sections-collapsible.js` | 57 | normName, bzTok, bzFoldTok, statsSig, wilson, setVal, setTag, fmtDT and 15 more | 3, 7, 11, 12, 13, 17, 22, 25, 26, 58 | open |
| 22 | `parts/09-predict/04-run-engine.js` | 67 | runEngine, bzH2HFromInputs, __bzLastModel, __bzHeld, bzRatingsCame | 2, 3, 7, 12, 16, 17, 18, 21, 34, 58 | open |
| 23 | `parts/09-predict/05-render-rows.js` | 67 | explainDetails, bzLockHistory, bzLockOldChoose, bzLockRankChoose, renderRows, g_tracker | 3, 16, 17, 18, 26, 34, 54, 58, 81, 101 | open |

## 10. Tracked Picks page

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 24 | `parts/10-tracked-picks/01-page-tracker-analytics-panel.html` | 100 | #trackedPicksWrap, #trackerAnalyticsPanel, #trackerEmpty, #trackedPicksTable, #trackedPicksBody, #trackerDeleteConfirm, #trackerDeleteConfirmText, #trackerDeleteCancelBtn and 21 more | 90, 101, 132 | open |
| 25 | `parts/10-tracked-picks/02-one-pick.js` | 107 | bzMainLineOnly, trackerParse, trackerJoinUnread, trackerLoad, bzEventTimeMs, archiveOldTrackedPicks, trackerSave, watDayKey and 5 more | 3, 18, 21, 26, 27, 28, 29, 35, 58, 87 | open |
| 26 | `parts/10-tracked-picks/03-track-picks.js` | 57 | trackPicks, bzPickFingerprint, bzAckSyncedPicks, bzDelOut, bzSendDeleted, bzNoteDeleted, bzScheduleSyncRetry, syncPicksToWorker and 5 more | 3, 8, 21, 23, 25, 27, 28, 33, 34, 58 | open |
| 27 | `parts/10-tracked-picks/04-pull-worker-picks.js` | 117 | scheduleLiveClockPoll, pollLiveGameClocks, bzLivePull, bzLiveRow, bzLiveBlockHtml, raidLog, bzReconcileBuckets, bzPurgeZombieKeys and 3 more | 3, 8, 21, 23, 25, 26, 28, 31, 32, 58 | open |
| 28 | `parts/10-tracked-picks/05-render-tracker.js` | 86 | bzRestorePicks, bzResolveRenderedPick, renderTracker, g_trackerRendered, __bzAutoFilter, __trackerRenderLimit | 3, 25, 26, 27, 31, 38, 58, 59, 84, 101 | open |
| 29 | `parts/10-tracked-picks/06-tracker-text.js` | 34 | trackerText, copyText, saveTrackerTextFile, openTrackerExportChooser, g_scrollLockY | 3, 23, 25, 33, 52, 58 | open |
| 30 | `parts/10-tracked-picks/07-tracker-fullscreen.js` | 148 | cs, alphaOf, isOpenStyle, stillOpen, sheetOf, opaque, isFullOverlay, lockedY and 16 more | 89, 90, 132 | open |

## 11. Settling picks: win, loss, push

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 31 | `parts/11-settle-picks/01-actual-of.js` | 32 | bzActualOf, bzScoreOf, bzResultText, settlePick, bzScoreOk | 27, 28, 32, 55, 58, 101 | open |
| 32 | `parts/11-settle-picks/02-auto-settle.js` | 91 | bzResultStatusForActual, bzCountNow, bzSettleLive, bzFinalizeEarly, bzVoid, autoSettle, bzOnNow, g_bzSettleConflictSeen and 4 more | 3, 8, 23, 25, 27, 28, 31, 33, 58, 83 | open |
| 33 | `parts/11-settle-picks/03-open-manual-settle.js` | 34 | openManualSettle, reportText | 3, 21, 23, 25, 26, 28, 29, 32, 58, 81 | open |

## 12. Learner

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 34 | `parts/12-learner/01-take-thresholds.js` | 47 | noPlay, readTeam, computeModel, bzShutWhy, bzSoon, bzTakeThresholds, loadWorkerThresholds, BZ_MODEL_VERSION and 6 more | 3, 18, 22, 23, 35, 36, 37, 38, 58, 81 | open |
| 35 | `parts/12-learner/02-saved-rows-for.js` | 90 | bzEdgeBase, bzLearnLoad, bzLearnRecord, bzSavedMap, bzNewestSaved, bzDqOf, bzSavedPut, pullSavedPredictions and 6 more | 3, 17, 18, 25, 34, 36, 42, 58, 81, 85 | open |
| 36 | `parts/12-learner/03-league-trust-html.js` | 89 | bzFinalOf, loadLeagueTrust, bzTrustReady, bzHoldOver, bzTrustCame, bzLeaguePausedWhy, bzLeaguePauseGate, configLabHtml and 8 more | 3, 8, 18, 21, 22, 25, 34, 35, 38, 58 | open |
| 37 | `parts/12-learner/04-config-html.js` | 36 | configText, changeLogHtml, brainHtml, ownGamesHtml, configHtml, BZ_MK_NAME, openEngineErrorDebug | 1, 3, 16, 18, 34, 38, 55, 58, 80, 81 | open |
| 38 | `parts/12-learner/05-config-page-html.js` | 82 | debugHtml, healthHtml, bzLearnRefresh, configPageHtml, g_bzLearn | 4, 8, 28, 34, 36, 37, 58, 59, 81, 84 | open |

## 14. Auto Parlay

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 39 | `parts/14-auto-parlay/01-page-ap-modal.html` | 135 | #apModal, #apHead, #apClose, #apToolbar, #apLegsMinus, #apLegs, #apLegsPlus, #apDayWrap and 52 more | 41, 81 | open |
| 40 | `parts/14-auto-parlay/02-load.js` | 155 | $, sleep, esc, fin, clampInt, withTimeout, dayKeyOf, keyToOffset and 24 more | 41, 42, 43, 44, 46, 47, 49, 52, 53, 58 | open |
| 41 | `parts/14-auto-parlay/03-draw-leagues-all.js` | 172 | candFromPick, bestOfGame, dirOfCand, leagueTier, candKey, pickLabel, marketLabel, fmtPct and 16 more | 40, 42, 43, 44, 48, 49, 52, 53, 56, 58 | open |
| 42 | `parts/14-auto-parlay/04-discover.js` | 141 | discover, bzDiagnostic, setErr, bzPaidAt, bzBookAt, bzPublishLegs, bzSavedAtOf, bzTrackedResult and 4 more | 35, 40, 41, 43, 45, 47, 52, 53, 58, 87 | open |
| 43 | `parts/14-auto-parlay/05-predict-one-now.js` 🔒 | 152 | predictOneNow, fillReady, fillSoon, normGrade, candidateKey, edgePct, h2hPass, bzSelectLock and 11 more | 22, 23, 25, 40, 41, 42, 44, 46, 53, 58 | open |
| 44 | `parts/14-auto-parlay/06-scan-day.js` | 182 | startAutoMarketPreflight, takeAutoMarketPreflight, prefetchAutoMarketsAhead, autoTotalMarketStatus, filterTotalMarketFixtures, lane, scanDay, marketLane and 3 more | 8, 10, 12, 13, 40, 41, 42, 43, 46, 58 | open |
| 45 | `parts/14-auto-parlay/07-track-it.js` 🔒 | 121 | bzLeaguesForDay, fetchFixtures, bzSamePlayer, bzMatchIdentity, getLines, histFor, guard, trackIt and 5 more | 8, 9, 10, 11, 12, 14, 25, 42, 46, 58 | open |
| 46 | `parts/14-auto-parlay/08-predict-core.js` 🔒 | 147 | bzDecideLeg, bzPredictCore, bzAvail, bzMarketLines, autoAvailableMarketLabel, bzSameBookSelection, bzFreshBookPick, pendingFor and 8 more | 18, 40, 43, 44, 45, 47, 48, 49, 53, 58 | open |
| 47 | `parts/14-auto-parlay/09-render.js` | 178 | recheckSaved, lane, runLoop, pauseRun, counts, render, markSeg | 35, 40, 41, 42, 45, 46, 48, 49, 52, 53 | open |
| 48 | `parts/14-auto-parlay/10-render-all-games.js` | 163 | lineOf, renderAllGames, _moved, candidates, addCandidate, availableMarketRows, isLocked, row and 1 more | 10, 12, 40, 41, 46, 49, 50, 51, 58, 89 | open |
| 49 | `parts/14-auto-parlay/11-render-book.js` | 151 | slipSnapshotKey, slipSel, renderBook, bzParlayGroupCounts, slipStats, parlayText, bookBaseUrl, legName and 14 more | 40, 41, 46, 48, 50, 51, 52, 53, 99, 101 | open |
| 50 | `parts/14-auto-parlay/12-book-slip-now.js` | 149 | bangCode, bangHtml, postBook, sortByKickoff, splitIsCorrect, legLine, bindCopyBox, bookSlip and 13 more | 40, 41, 43, 48, 49, 51, 52, 53, 84, 99 | open |
| 51 | `parts/14-auto-parlay/13-run-split.js` | 116 | rndLoad, rndSave, rndReset, multiKey, multiN, askGone, setMultiN, updateMultiHint and 11 more | 40, 41, 48, 49, 50, 52, 84, 87, 99, 101 | open |
| 52 | `parts/14-auto-parlay/14-run-random.js` | 153 | runRandom, bindMulti, copyText, fallback, availableMap, openLeagues, closeLeagues, drawLeagues and 10 more | 8, 10, 40, 41, 42, 47, 49, 50, 51, 53 | open |
| 53 | `parts/14-auto-parlay/15-bind.js` | 179 | apNotifyDone, openPanel, closePanel, clearAll, forgetAll, bind, setLegs, setDay and 8 more | 11, 21, 40, 41, 42, 43, 46, 47, 49, 52 | open |
| 54 | `parts/14-auto-parlay/16-lock-rank.js` | 146 | gradeRank, outcome, prob, newStats, slot, addRow, buildStats, score and 8 more | 5, 23, 35, 42, 45, 46, 81, 84, 85, 89 | open |

## 15. Results by match and reports

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 55 | `parts/15-results-and-reports/01-report-html.js` | 52 | reportHtml, _sevClass | 21, 25, 28, 31, 34, 37, 38, 58, 59, 101 | open |
| 56 | `parts/15-results-and-reports/02-results-by-match-1.js` | 160 | gradeScore, winOf, cmpPick, dayKey, dayLabel, badge, install, allRows and 11 more | 3, 40, 41, 42, 43, 44, 46, 57, 89, 101 | open |
| 57 | `parts/15-results-and-reports/03-results-by-match-2.js` | 39 | actualText, winPct, rows | 23, 28, 32, 38, 41, 55, 56, 58, 59, 101 | open |

## 16. Debug

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 58 | `parts/16-debug/01-engine-debug.js` 🔒 | 99 | isFiniteVal, bzIsHcp, bzIsWin, bzSided, bzHcpText, bzLineText, bzTableText, bzPickText and 42 more | 12, 18, 22, 25, 27, 28, 34, 35, 38, 45 | open |
| 59 | `parts/16-debug/02-debug-panel.js` | 71 | log, clear, toggleFilter, copy, _render, open, close, syncTrackerModalView and 19 more | 3, 8, 23, 28, 38, 41, 53, 55, 89, 101 | open |

## 17. Phone app: messages, storage, refresh, cloud copy

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 60 | `parts/17-phone-app/01-refresh-fab.js` | 94 | clamp, vw, vh, place, saved, save, wait, refreshToNewest and 2 more | 90, 93, 101 | open |
| 61 | `parts/17-phone-app/02-app-notify.js` | 131 | cfg, saveCfg, txt, perm, swReg, show, api, keyBytes and 14 more | 23, 41, 49, 59, 84, 87, 89, 96, 99, 101 | open |
| 62 | `parts/17-phone-app/03-app-fullbleed.js` | 32 | solid, bgOf, overlayAt, check, soon, start | 90 | open |
| 63 | `parts/17-phone-app/04-refresh-on-open.js` | 115 | touched, busy, held, offer, typing, reloadOnce, askWorker, check and 1 more | 40, 53, 87, 89, 93, 132 | open |

## 18. Look: colours, sizes, places

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 64 | `parts/18-look/01-engine-1-ffffff-dark-mode.css` | 325 |  | 41, 101 | open |
| 65 | `parts/18-look/02-engine-2-dark-mode-autocomplete-list.css` | 327 |  | 90, 101 | open |
| 66 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table.css` | 327 |  | 41, 90, 99, 101, 132 | open |
| 67 | `parts/18-look/04-engine-4-engine-alert-dark-mode.css` | 333 |  | 41, 99, 101 | open |
| 68 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye.css` | 328 |  | 41, 99 | open |
| 69 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel.css` | 313 |  | 41, 99, 101 | open |
| 70 | `parts/18-look/07-theme.js` | 12 |  | 89, 101 | open |
| 71 | `parts/18-look/08-league-picker.css` | 18 |  | 99 | open |
| 72 | `parts/18-look/09-auto-parlay.css` | 357 |  | 41, 99, 101 | open |
| 73 | `parts/18-look/10-learn-style.css` | 70 |  | 41, 99, 101 | open |
| 74 | `parts/18-look/11-settle-style.css` | 86 |  | 90, 99, 101, 132 | open |
| 75 | `parts/18-look/12-phone-chrome-style.css` | 10 |  |  | open |
| 76 | `parts/18-look/13-bottom-gap-of-the-phone.js` | 26 | isStandalone, measureBottomGap, measureTopRed, toggleTop, all, init | 89, 90, 101 | open |
| 77 | `parts/18-look/14-copy-confirm.js` | 12 |  |  | open |
| 78 | `parts/18-look/15-tracker-fullscreen.css` | 30 |  | 101 | open |
| 79 | `parts/18-look/16-touch-area.css` | 27 |  | 89 | open |

## 20. Files that all six engines share

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 80 | `shared/brain-watch.js` | 36 | pull, rows, BRAIN_WATCH_CFG, engineBrain | 1, 37, 38, 81, 86, 87 | open |
| 81 | `shared/bz-formula.js` | 116 | fin, mean, sd, hold, lg, sg, runs, scores and 17 more | 18, 23, 34, 35, 126, 127, 144, 146, 147, 154 | open |
| 82 | `shared/data-quality.js` | 25 | make, count, pack, level, why, html, DataQuality | 18, 28, 41, 48, 58, 84, 85 | open |
| 83 | `shared/decided.js` | 65 | num, grade, sure, forget, again, wait, game, Decided | 27, 32, 81, 84, 99 | open |
| 84 | `shared/edge-lab.js` | 150 | num, miss, pct, sgn, time, played, tally, clv and 30 more | 12, 18, 22, 28, 38, 58, 85, 87, 89, 101 | open |
| 85 | `shared/games-used.js` | 51 | day, last, apart, rest, playedSince, season, recent, label and 7 more | 5, 14, 15, 16, 19, 35, 43, 54, 55, 84 | open |
| 86 | `shared/learner-honest.js` | 22 | last, lines, html, brain, LearnerHonest | 38, 80, 81, 101 | open |
| 87 | `shared/line-watch.js` | 209 | hard, half, noWhole, judge, open, stand, text, firstOf and 31 more | 1, 3, 25, 28, 42, 81, 84, 93, 99, 101 | open |
| 88 | `shared/look.css` | 87 |  | 41, 99, 101 | open |
| 89 | `shared/look.js` | 253 | $, esc, get, put, chosen, phoneDark, isDark, mark and 42 more | 1, 11, 17, 48, 54, 56, 59, 63, 84, 90 | open |
| 90 | `shared/match-list.js` | 60 | games, head, loading, known, row, draw, settle, choose and 4 more | 1, 2, 3, 6, 7, 11, 15, 17, 89, 101 | open |
| 91 | `shared/match-open.js` | 64 | name, link, say, wait, open, choose, dayOf, start and 1 more | 28, 48, 53, 89 | open |
| 92 | `shared/one-rule.js` | 58 | num, need, count, form, agree, reach, hard, paint and 2 more | 54, 85, 93, 99 | open |
| 93 | `shared/phone-room.js` | 169 | open, rows, missing, noted, read, newest, mark, write and 11 more | 5, 16, 17, 20, 25, 27, 28, 35, 37, 87 | open |
| 94 | `shared/price-receipt.js` | 50 | num, price, text, has, book, scope, side, why and 12 more | 1, 18, 26, 27, 28, 44, 45, 56, 87, 118 | open |
| 95 | `shared/price-rule.js` | 30 | price, shut, least, stops, key, list, of, PriceRule | 12, 18, 27, 35, 41, 42, 49, 54, 81 | open |
| 96 | `shared/push-all.js` | 51 | get, put, bytes, pathOf, own, awake, note, ask and 4 more | 49, 61, 89 | open |
| 97 | `shared/raid.js` | 75 | watch, end, say, wait, run, each, fetch, __fetchLimit and 1 more | 27, 101 | open |
| 98 | `shared/slip-bangbet.js` | 76 | id, bare, lines, find, ask, pool, rowsForBook, keyOf and 2 more | 50, 84, 99, 101 | open |
| 99 | `shared/slip-book.js` | 159 | refused, no, say, why, noAnswer, keyOf, idOf, lineIn and 13 more | 5, 26, 33, 36, 48, 49, 50, 51, 87, 101 | open |
| 100 | `shared/slip-mix.js` | 54 | num, ev, allows, worth, pick, table, take, said and 5 more | 40, 47, 48, 53, 81, 84, 89 | open |
| 101 | `shared/table-view.js` | 88 | shown, num, edge, hcp, team, hcpPick, side, margin and 15 more | 3, 11, 23, 28, 31, 49, 51, 55, 56, 59 | open |

## 21. Server: its other files

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 102 | `worker/book-lines.js` | 61 | sportyCopy, mainKey, market, joinLines, joinGames, TIE_MS, boxOf, group and 1 more | 103, 106, 107 | open |
| 103 | `worker/book-list.js` | 34 | withFair, eventOf, bookEvents, bookEvent, num, sportyOf, inList | 102, 106, 107, 115 | open |
| 104 | `worker/book-log.js` | 23 | bookEntry, bookNote, bookTell, KEEP, text | 105, 148 | open |
| 105 | `worker/book.js` | 59 | cleanSelections, bookReason, bookSelections, askSporty, bookingLookup, MAX_BOOK_SELECTIONS, gateRefusal | 104, 112, 115 | open |
| 106 | `worker/books-sport.js` | 15 | OU, PREFIX, AHEAD_H, MARKETS, NAMES, SPORT_NAME, FULL, SUPER and 1 more | 102, 103, 107, 136 | open |
| 107 | `worker/books.js` | 221 | keep, bangbetPrices, bangbetGames, superbetPrices, superbetGames, ask, nextGames, round and 29 more | 102, 103, 106, 108, 114, 115, 137, 138, 144 | open |
| 108 | `worker/bz-worker.js` | 112 | ownPagesOnly, ratingsRoute, appMirrorRoute, BZ_LOCK, BZ_PUSH_CFG, BUILD, CORS, json and 4 more | 107, 110, 111, 114, 115, 117, 118, 119, 120, 122 | open |
| 109 | `worker/config-lab.js` | 14 | configLab, LAB, range, ruleName | 114 | open |
| 110 | `worker/engine-lock.js` | 108 | sha256Hex, hmacHex, sameHex, shortText, callerOf, soundCount, createEngineLock, key and 7 more | 108 | open |
| 111 | `worker/espn.js` 🔒 | 226 | normTeam, teamNames, rowsOf, validFinal, espnJson, fetchDay, fetchWeek, mergeRows and 36 more | 108, 115, 120, 121, 122, 147 | open |
| 112 | `worker/gate.js` 🔒 | 180 | ownerOf, turnHolder, limitedAnswer, cleanState, gateMode, sbGate, gateStatus, _resetLocalGate and 20 more | 105, 115 | open |
| 113 | `worker/league-trust.js` | 73 | wilson, tally, leagueStats, evaluateLeagues, leaguePaused, LEAGUE_TRUST_RULES, R, r3 | 114 | open |
| 114 | `worker/learn.js` | 222 | cleanDq, cleanFinal, cleanLearnRow, learnPost, savedPredictions, playedLine, settleLearn, winScore and 22 more | 107, 108, 109, 113, 118, 121, 122 | open |
| 115 | `worker/legacy.js` 🔒 | 276 | leagueOfName, leagueOf, linesOnly, compactUpcoming, getText, putText, pageSizeFor, learnPageSize and 35 more | 103, 105, 107, 108, 111, 112, 122 | open |
| 116 | `worker/lines-sport.js` | 15 | PREFIX, BLOCKED, SPORTY, SIDED, ENDED, OLD | 117, 137, 138, 144 | open |
| 117 | `worker/lines.js` | 21 | linesPage, linesBooks, JSON_TYPE, piece, whole, BOOK_SRC | 108, 116 | open |
| 118 | `worker/picks.js` | 156 | userOf, sbIdOf, cleanPick, movedOf, picksDelete, byHand, picksPost, picksGet and 9 more | 94, 108, 114, 119, 121, 122 | open |
| 119 | `worker/push.js` | 203 | pushBucket, pushB64u, pushUnb64u, pushCat, pushHmac, pushLoad, pushChange, pushKeysOk and 22 more | 108, 118 | open |
| 120 | `worker/season.js` | 14 | seasonStep, KEY, LOOK_AWAKE | 108, 111, 122, 138 | open |
| 121 | `worker/settle.js` | 42 | actualOf, scoreOf, verdict, finalsLookup, BZ_MARKETS, MARKET_IDS, SIDES | 111, 114, 118, 144 | open |
| 122 | `worker/store.js` | 42 | hasStore, getJson, putJson, update, list, del, PREFIX | 108, 111, 114, 115, 118, 120, 138, 139 | open |
| 123 | `worker/usage.js` | 41 | readUsage, usageRoute, backgroundAllowed, USAGE_CACHE_S, FREE_DAILY, BACKGROUND_CAP | 108 | open |

## 22. App: service worker and small pages

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 124 | `sw-app.js` | 143 | mine, relPath, keyOf, timed, savedCopy, isHome, sameBytes, roomLeft and 15 more |  | open |

## 23. Jobs and tools that run on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 125 | `tools/audit.mjs` | 70 | files, links, paths, map, front, at, SUBJECTS, PATHS and 4 more | 129 | open |
| 126 | `tools/backtest-core.mjs` | 52 | linesOf, looks, trustFrom, replay, BOOKED, ok, newSum, HOLD and 8 more | 81, 127, 146, 147, 154 | open |
| 127 | `tools/backtest-job.mjs` | 15 | runBacktest, day, tidy | 81, 126, 145, 146, 152, 158 | open |
| 128 | `tools/brain-open.mjs` | 44 | ROOT, odd, store, me, key, ssh, there, closed and 1 more | 145, 159, 160 | open |
| 129 | `tools/build.mjs` | 38 | pieces, lost, where, ROOT, read, targets, bodyOf, build | 125, 158, 159, 160, 161, 162, 163, 164 | open |
| 130 | `tools/clock-jobs.mjs` | 4 | HOUR, JOBS | 131, 158 | open |
| 131 | `tools/clock.mjs` | 23 | late, main | 130, 160, 163 | open |
| 132 | `tools/engine-lock.client.js` | 173 | load, tok, save, clearTok, until, newer, open, css and 24 more | 1, 24, 30, 41, 49, 52, 63, 87, 89, 101 | open |
| 133 | `tools/ev-lab.mjs` | 62 | fairOf, bothPrices, measure, sum, lab, tellLab, LEVELS, BOOK_MARKS and 5 more | 144 | open |
| 134 | `tools/every-ten.mjs` | 19 | loop, EVERY_S, nextAt, run | 163 | open |
| 135 | `tools/honest-core.mjs` | 61 | honestAt, solve, walk, mean, score, report, table, RULE and 7 more | 144 | open |
| 136 | `tools/lines-check.mjs` | 39 | unpacked, gameOf, table, run, num, eventsIn | 106, 158 | open |
| 137 | `tools/lines-core.mjs` | 158 | sportyRow, sportyMarkets, packSporty, packBook, packScores, fairLine, look, turn and 20 more | 107, 116, 138 | open |
| 138 | `tools/lines-job.mjs` | 56 | trouble, readScores, main, HOUR, scoreDays, asleep | 107, 116, 120, 122, 137, 139, 145, 158, 160 | open |
| 139 | `tools/lines-names.mjs` | 7 | sportyHealth | 122, 138 | open |
| 140 | `tools/lock-inputs.mjs` 🔒 | 30 | read, lockedFiles, unread, check, root, sha, skip |  | open |
| 141 | `tools/locked-notes.mjs` | 62 | check, markdown, ROOT, at, load, bare, bareOf |  | open |
| 142 | `tools/mlb-games.mjs` | 42 | ask, book, rowOf, season, BASE, sleep, outsOf | 147, 151, 152 | open |
| 143 | `tools/money-core.mjs` | 46 | priceAt, moneyOf, priceRule, readDays, MONEY_DAYS, BOOK_MARKS, dayOf, paidFor and 3 more | 144 | open |
| 144 | `tools/own-job.mjs` | 24 | betsOf, run, LEARN | 81, 107, 116, 121, 133, 135, 143, 145, 152, 158 | open |
| 145 | `tools/r2-store.mjs` | 26 | openStore | 127, 128, 138, 144, 147, 148, 150, 155 | open |
| 146 | `tools/ratings-core.mjs` | 84 | follow, learn, rows, walk, fit, solve, rate, DAY and 8 more | 81, 126, 127, 147, 154 | open |
| 147 | `tools/ratings-job.mjs` | 54 | openOf, lastGames, comingOf, lineupsOf, coming, rateNext, runRatings, beside and 3 more | 81, 111, 126, 142, 145, 146, 152, 158, 160 | open |
| 148 | `tools/room.mjs` | 25 | folderOf, folders, requests, run, DAY | 104, 145, 158 | open |
| 149 | `tools/run-end.js` | 25 | runFault, endRun, watchOwn, FEW | 156 | open |
| 150 | `tools/season-fill.mjs` | 9 | runFill | 145, 152, 158 | open |
| 151 | `tools/season-now.mjs` | 16 | look, HOUR, counts, near | 142, 160, 163 | open |
| 152 | `tools/season-store.mjs` | 21 | fillYear, allGames, SEASONS, yearsOf, month, wanted | 127, 142, 144, 147, 150, 154 | open |
| 153 | `tools/settings-core.mjs` | 160 | solve, fit, miss2, walk, row, sums, choose, holds and 29 more | 155 | open |
| 154 | `tools/settings-job.mjs` | 18 | bring, F, load, plan | 81, 126, 146, 152, 155, 158 | open |
| 155 | `tools/settings-run.mjs` | 24 | thread, main | 145, 153, 154 | open |
| 156 | `tools/shadow-run.js` | 121 | dryOf, serve, http, numberOf, ROOT, HORIZON_H, untilOf, TYPES and 3 more | 149, 163 | open |
| 157 | `tools/slate-report.mjs` | 35 | reasonOf, summary, tell, FAULT, day, list | 163 | open |

## 24. Timers on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 158 | `.github/workflows/backtest.yml` | 72 |  | 127, 129, 130, 136, 138, 144, 147, 148, 150, 154 | open |
| 159 | `.github/workflows/brain.yml` | 34 |  | 128, 129 | open |
| 160 | `.github/workflows/clock.yml` | 97 |  | 128, 129, 131, 138, 147, 151 | open |
| 161 | `.github/workflows/deploy-bz-worker.yml` | 160 |  | 129 | open |
| 162 | `.github/workflows/locked-inputs.yml` | 19 |  | 129 | open |
| 163 | `.github/workflows/shadow-run.yml` | 113 |  | 129, 131, 134, 151, 156, 157 | open |
| 164 | `.github/workflows/tests.yml` | 180 |  | 129 | open |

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
