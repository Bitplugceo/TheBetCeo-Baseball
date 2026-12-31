# Map of this engine

Written by `node tools/audit.mjs --write`. Do not change it by hand.

The audit goes from number 1 to the last number. A file is finished after two clean audits in a row. When the file is changed, it opens again by itself.

235 files, 0 finished.

- **Works with**: the numbers of the files it shares names with, the closest first. Look at them when a fault leaves the file.
- 🔒: it holds a LOCKED INPUT part, which is changed only when the owner asks for it.

The big files `index.html` are joined from the parts by `node tools/build.mjs`; they are not in this list.

## 01. Start of the page: first safety, addresses, storage, buttons

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1 | `parts/ORDER-index.html` | 333 | #time-limit-v1, #phone-room-v1, #bz-formula-v1, #bz-ratings-v1, #line-watch-v1, #slip-book-v1, #engine-one-rule-v1, #look-css and 28 more | 10, 47, 56, 69, 133, 134, 140, 142, 143, 198 | open |
| 2 | `parts/01-start/01-boot-errors-02.js` | 24 |  | 3, 29 | open |
| 3 | `parts/01-start/01-boot-errors.js` | 95 | spawnFatalTerminal, __betceoWatchdogError, __betceoWatchdogRejection, whenLoaded, __BETCEO_WATCHDOG_LOADED, __BETCEO_ENGINE_BOOT_SEEN, __BETCEO_FATAL_SHOWN, fetch | 2, 86, 143, 153 | open |
| 4 | `parts/01-start/02-boot.js` | 85 | bzSyncBodyScrollLock, closeTrackerExportChooser, boot, __bzOpenTracker, triggerTrackerMilitaryRaid, __BETCEO_ENGINE_BOOT_SEEN, TT | 14, 20, 28, 33, 34, 35, 38, 86, 87, 153 | open |
| 5 | `parts/01-start/03-on-click.js` | 14 |  | 48 | open |
| 6 | `parts/01-start/04-one-rule-last5.js` | 59 | num, need, count, form, agree, reach, hard, paint and 2 more | 79, 138, 146, 151 | open |

## 03. Leagues and teams

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 7 | `parts/03-leagues-and-teams/01-league-picker.js` | 64 | init, opts, letterOf, label, render, measure, jump, open and 4 more | 142, 143 | open |

## 04. Where games, results and statistics come from

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 8 | `parts/04-data-sources/01-fetch-stats.js` 🔒 | 49 | fetchStats | 4, 14, 17, 20, 28, 29, 45, 69, 86, 140 | open |

## 05. Games of the day and betting lines

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 9 | `parts/05-games-and-lines/01-fetch-json-02.js` 🔒 | 30 | bzTimestampMs, bzUpcomingFixture, bzSportyPrematchStatus | 12, 13, 54, 59, 60, 62, 140 | open |
| 10 | `parts/05-games-and-lines/01-fetch-json.js` 🔒 | 81 | fetchJson, bzUsageFmt, bzUsageBadgeHtml, bzUsageRefresh, bzAddSportyId, bzSportyIdCandidates, bzSportyBookEventRef, _cache and 4 more | 1, 12, 13, 14, 17, 19, 34, 42, 86, 87 | open |
| 11 | `parts/05-games-and-lines/02-same-team-names.js` 🔒 | 36 | bzTokenEditDistanceOne, bzVerifiedSamePlayer | 28, 62 | open |
| 12 | `parts/05-games-and-lines/03-fetch-verified-prematch-event-02.js` 🔒 | 80 | bzFixtureFromEvent, bzSportyListRows, bzVerifiedEventFromRawListMarkets, bzVerifiedEventFromFixtureSnapshot, bzLineBookable, bzBucket, BZ_HIST_TTL_MS | 9, 10, 13, 14, 15, 17, 28, 60, 62, 68 | open |
| 13 | `parts/05-games-and-lines/03-fetch-verified-prematch-event.js` 🔒 | 101 | bzSportyParticipants, bzSportyParticipantIds, bzFetchVerifiedPrematchEvent | 9, 10, 12, 16, 60, 62, 64, 68, 75 | open |
| 14 | `parts/05-games-and-lines/04-load-fixtures.js` 🔒 | 93 | bzFreshRestore, clearInputs, onLeagueChange, watDayBounds, loadFixtures, onFixtureSelect, BZ_LINE_IDS, BZ_H2H_IDS and 3 more | 4, 8, 10, 12, 16, 20, 28, 86, 142, 153 | open |
| 15 | `parts/05-games-and-lines/05-pick-main-line.js` 🔒 | 74 | bzOutcomeActive, bzIsQuarterLine, bzOutcomeSide, bzSpecLine, pickMainLine, bzLinesFromMarkets, bzFairSig, bzLineBoxValue and 4 more | 12, 14, 16, 21, 22, 23, 28, 29, 33, 86 | open |
| 16 | `parts/05-games-and-lines/06-fetch-lines.js` 🔒 | 39 | bzListYoung, fetchLines, bzShowLines, BZ_LIST_YOUNG_MS | 4, 13, 14, 15, 22, 28, 60, 86, 140 | open |

## 06. Last matches (form) and head to head

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 17 | `parts/06-form-and-meetings/01-meeting-row.js` 🔒 | 61 | bzFetchHistory, bzTeamGames, bzMeetingRow, bzFetchH2H, bzLoadMatchData | 8, 10, 12, 19, 62, 69, 86, 138, 142 | open |
| 18 | `parts/06-form-and-meetings/02-the-same-reading-as-the-engine.js` | 43 | parseCount, badCount, updateLabels, updateAll, bzUpdateSampleCountLabels | 45, 138, 142, 143 | open |

## 08. The engine: the numbers behind a prediction

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 19 | `parts/08-engine/01-ratings.js` | 63 | bzRatingsInstall, pull, ready, later, take, fresh, row, find and 6 more | 10, 17, 21, 29, 30, 44, 45, 47, 64, 134 | open |
| 20 | `parts/08-engine/02-request-run.js` | 61 | bzHomeEligible, bzOnlyShown, bzShowPredicted, bzRunPressed, bzRequestRun, relabel, bzBoundNames, bzInvalidateMatchup and 6 more | 4, 8, 14, 28, 29, 30, 33, 45, 86, 142 | open |
| 21 | `parts/08-engine/03-predict-legs-02.js` | 44 | bzPredictLegs | 15, 19, 22, 23, 29, 44, 45, 46, 64, 86 | open |
| 22 | `parts/08-engine/03-predict-legs.js` 🔒 | 88 | effectiveEdge, bzEdgeText, bzProjText, bzGradeOf, evaluate, bzExpectedOpenTotalMarketIssues, bzRunBlockReason, bzRefreshLinesBeside and 5 more | 14, 15, 16, 21, 29, 32, 44, 45, 86, 134 | open |
| 23 | `parts/08-engine/04-sportybet-first.js` | 81 | catalogue, catalogueFromOwnIds, filterRows, guard, BZ_SPORTY_FIRST | 15, 21, 29, 62, 64, 69, 86, 137, 140 | open |

## 09. Predict page: from the numbers to the pick

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 24 | `parts/09-predict/01-page-league-section-02.html` | 63 | #marketSection, #mAutoTag, #marketAutoStatus, #marketCoreGrid, #ftMarketCell, #ftMarketLabel, #ftMarket, #h1MarketCell and 37 more | 138, 153 | open |
| 25 | `parts/09-predict/01-page-league-section.html` | 72 | #leagueSection, #leagueSelect, #fixtureSection, #fixtureToolbar, #fixturesTodayBtn, #fixturesTomorrowBtn, #fixtureSelectLabel, #fixtureSelect and 8 more | 153 | open |
| 26 | `parts/09-predict/02-page-h2h-1-h-section-02.html` | 66 | #trackerModal, #trackerHeadTitle, #trackerStatusLabel, #trackerAutoParlayBtn, #trackerMilitaryRaidBtn, #trackerConfigBtn, #trackerCopyDataBtn, #engineHealthBatteryWrap and 4 more |  | open |
| 27 | `parts/09-predict/02-page-h2h-1-h-section.html` | 67 | #useFTH2HLabel, #aFTH2H, #useFTH2HAllowedLabel, #bFTH2H, #h2h1HSection, #use1HH2HLabel, #a1HH2H, #use1HH2HAllowedLabel and 5 more | 142, 146, 153 | open |
| 28 | `parts/09-predict/03-make-sections-collapsible.js` | 57 | normName, bzTok, bzFoldTok, statsSig, wilson, setVal, setTag, fmtDT and 15 more | 4, 8, 14, 15, 16, 20, 29, 33, 34, 86 | open |
| 29 | `parts/09-predict/04-run-engine.js` | 69 | runEngine, bzH2HFromInputs, __bzLastModel, __bzHeld, bzRatingsCame | 2, 4, 8, 15, 20, 22, 23, 28, 44, 86 | open |
| 30 | `parts/09-predict/05-render-rows.js` | 67 | explainDetails, bzLockHistory, bzLockOldChoose, bzLockRankChoose, renderRows, g_tracker | 4, 19, 20, 22, 34, 44, 79, 86, 134, 153 | open |

## 10. Tracked Picks page

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 31 | `parts/10-tracked-picks/01-page-tracker-analytics-panel.html` | 100 | #trackedPicksWrap, #trackerAnalyticsPanel, #trackerEmpty, #trackedPicksTable, #trackedPicksBody, #trackerDeleteConfirm, #trackerDeleteConfirmText, #trackerDeleteCancelBtn and 21 more | 143, 153, 198 | open |
| 32 | `parts/10-tracked-picks/02-one-pick-02.js` | 49 | bzOnePick | 22, 30, 33, 34, 37, 44, 45, 46, 86, 140 | open |
| 33 | `parts/10-tracked-picks/02-one-pick.js` | 59 | bzMainLineOnly, trackerParse, trackerJoinUnread, trackerLoad, bzEventTimeMs, archiveOldTrackedPicks, trackerSave, watDayKey and 4 more | 4, 28, 34, 35, 36, 37, 38, 62, 81, 86 | open |
| 34 | `parts/10-tracked-picks/03-track-picks.js` | 57 | trackPicks, bzPickFingerprint, bzAckSyncedPicks, bzDelOut, bzSendDeleted, bzNoteDeleted, bzScheduleSyncRetry, syncPicksToWorker and 5 more | 4, 10, 28, 30, 32, 33, 35, 36, 37, 86 | open |
| 35 | `parts/10-tracked-picks/04-pull-worker-picks-02.js` | 31 | pullWorkerPicks, __bzPullFailed | 4, 10, 28, 30, 33, 34, 36, 37, 42, 86 | open |
| 36 | `parts/10-tracked-picks/04-pull-worker-picks.js` | 87 | scheduleLiveClockPoll, pollLiveGameClocks, bzLivePull, bzLiveRow, bzLiveBlockHtml, raidLog, bzReconcileBuckets, bzPurgeZombieKeys and 1 more | 4, 10, 30, 33, 34, 35, 37, 41, 42, 86 | open |
| 37 | `parts/10-tracked-picks/05-render-tracker.js` | 86 | bzRestorePicks, bzResolveRenderedPick, renderTracker, g_trackerRendered, __bzAutoFilter, __trackerRenderLimit | 4, 33, 34, 35, 36, 48, 86, 87, 137, 153 | open |
| 38 | `parts/10-tracked-picks/06-tracker-text.js` | 34 | trackerText, copyText, saveTrackerTextFile, openTrackerExportChooser, g_scrollLockY | 4, 30, 33, 43, 76, 86 | open |
| 39 | `parts/10-tracked-picks/07-tracker-fullscreen-02.js` | 48 | check, consider, queue, install, __v4Fullscreen | 40, 142, 143 | open |
| 40 | `parts/10-tracked-picks/07-tracker-fullscreen.js` | 101 | cs, alphaOf, isOpenStyle, stillOpen, sheetOf, opaque, isFullOverlay, lockedY and 11 more | 39, 142, 198 | open |

## 11. Settling picks: win, loss, push

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 41 | `parts/11-settle-picks/01-actual-of.js` | 32 | bzActualOf, bzScoreOf, bzResultText, settlePick, bzScoreOk | 35, 36, 37, 42, 81, 86, 153 | open |
| 42 | `parts/11-settle-picks/02-auto-settle.js` | 91 | bzResultStatusForActual, bzCountNow, bzSettleLive, bzFinalizeEarly, bzVoid, autoSettle, bzOnNow, g_bzSettleConflictSeen and 4 more | 4, 10, 30, 33, 35, 36, 37, 41, 86, 136 | open |
| 43 | `parts/11-settle-picks/03-open-manual-settle.js` | 34 | openManualSettle, reportText | 4, 28, 30, 33, 34, 37, 38, 42, 86, 134 | open |

## 12. Learner

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 44 | `parts/12-learner/01-take-thresholds.js` | 47 | noPlay, readTeam, computeModel, bzShutWhy, bzSoon, bzTakeThresholds, loadWorkerThresholds, BZ_MODEL_VERSION and 6 more | 4, 21, 22, 29, 30, 45, 46, 47, 48, 86 | open |
| 45 | `parts/12-learner/02-saved-rows-for.js` | 90 | bzEdgeBase, bzLearnLoad, bzLearnRecord, bzSavedMap, bzNewestSaved, bzDqOf, bzSavedPut, pullSavedPredictions and 6 more | 4, 20, 22, 32, 44, 46, 55, 86, 134, 138 | open |
| 46 | `parts/12-learner/03-league-trust-html.js` | 89 | bzFinalOf, loadLeagueTrust, bzTrustReady, bzHoldOver, bzTrustCame, bzLeaguePausedWhy, bzLeaguePauseGate, configLabHtml and 8 more | 4, 10, 21, 22, 28, 29, 44, 45, 48, 86 | open |
| 47 | `parts/12-learner/04-config-html.js` | 36 | configText, changeLogHtml, brainHtml, ownGamesHtml, configHtml, BZ_MK_NAME, openEngineErrorDebug | 1, 4, 19, 22, 44, 48, 81, 86, 133, 134 | open |
| 48 | `parts/12-learner/05-config-page-html.js` | 82 | debugHtml, healthHtml, bzLearnRefresh, configPageHtml, g_bzLearn | 5, 10, 37, 44, 46, 47, 86, 87, 134, 137 | open |

## 14. Auto Parlay

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 49 | `parts/14-auto-parlay/01-page-ap-modal-02.html` | 51 | #apMultiPanel, #apMultiTitle, #apMultiX, #apMultiLbl, #apMultiMinus, #apMultiN, #apMultiPlus, #apMultiGo and 23 more | 53 | open |
| 50 | `parts/14-auto-parlay/01-page-ap-modal.html` | 85 | #apModal, #apHead, #apClose, #apToolbar, #apLegsMinus, #apLegs, #apLegsPlus, #apDayWrap and 21 more | 134 | open |
| 51 | `parts/14-auto-parlay/02-load-02.js` | 64 | idbPut, idbGet, idbFlush, save, hydrateFromIdb, gradeRank, abGrade, autoBookOk and 5 more | 52, 54, 55, 56, 57, 60, 63, 64, 77, 86 | open |
| 52 | `parts/14-auto-parlay/02-load.js` | 92 | $, sleep, esc, fin, clampInt, withTimeout, dayKeyOf, keyToOffset and 11 more | 51, 57, 58, 66, 67, 69, 70, 72, 75, 78 | open |
| 53 | `parts/14-auto-parlay/03-draw-leagues-all-02.js` | 79 | drawLeaguesAll, leagueLabel, discoveryCoverageWarning, apToDay, byName, letter | 10, 36, 49, 52, 54, 55, 56, 57, 59, 84 | open |
| 54 | `parts/14-auto-parlay/03-draw-leagues-all.js` | 94 | candFromPick, bestOfGame, dirOfCand, leagueTier, candKey, pickLabel, marketLabel, fmtPct and 10 more | 9, 51, 53, 57, 59, 68, 70, 76, 77, 86 | open |
| 55 | `parts/14-auto-parlay/04-discover-02.js` | 62 | bzSavedAtOf, bzTrackedResult, bzLinesOfState, bzSavedResult, apWaitAgain, predictOne | 30, 45, 51, 52, 53, 54, 56, 57, 58, 86 | open |
| 56 | `parts/14-auto-parlay/04-discover.js` | 80 | discover, bzDiagnostic, setErr, bzPaidAt, bzBookAt, bzPublishLegs | 1, 51, 52, 53, 55, 57, 58, 60, 62, 66 | open |
| 57 | `parts/14-auto-parlay/05-predict-one-now-02.js` 🔒 | 72 | fillReady, fillSoon, normGrade, candidateKey, edgePct, h2hPass, bzSelectLock, pruneAutoMarketCache and 9 more | 51, 52, 54, 55, 58, 59, 60, 64, 77, 86 | open |
| 58 | `parts/14-auto-parlay/05-predict-one-now.js` | 81 | predictOneNow, fillTurn | 52, 54, 55, 56, 57, 60, 63, 64, 84, 86 | open |
| 59 | `parts/14-auto-parlay/06-scan-day-02.js` | 98 | scanDay, lane, marketLane, seedAvailableGames, __bzScanOrder | 9, 52, 53, 54, 57, 60, 62, 64, 77, 86 | open |
| 60 | `parts/14-auto-parlay/06-scan-day.js` | 85 | startAutoMarketPreflight, takeAutoMarketPreflight, prefetchAutoMarketsAhead, autoTotalMarketStatus, filterTotalMarketFixtures, lane, __bzMarketOrder | 9, 12, 13, 15, 16, 51, 57, 58, 64, 86 | open |
| 61 | `parts/14-auto-parlay/07-track-it-02.js` | 26 | bzH2HEvidence, bzH2HGateReason, bzFormEvidence | 62, 64, 79, 86, 153 | open |
| 62 | `parts/14-auto-parlay/07-track-it.js` 🔒 | 96 | bzLeaguesForDay, fetchFixtures, bzSamePlayer, bzMatchIdentity, getLines, histFor, guard, trackIt and 2 more | 9, 10, 11, 12, 13, 14, 33, 61, 64, 86 | open |
| 63 | `parts/14-auto-parlay/08-predict-core-02.js` | 55 | bzFreshBookPick, pendingFor, scopeGames, acquireWake, releaseWake, sigOfData, sigChanged, _wakeTurn and 1 more | 15, 51, 52, 57, 58, 60, 64, 66, 68, 77 | open |
| 64 | `parts/14-auto-parlay/08-predict-core.js` 🔒 | 95 | bzDecideLeg, bzPredictCore, bzAvail, bzMarketLines, autoAvailableMarketLabel, bzSameBookSelection, __bzEngineBridge | 13, 21, 23, 57, 58, 60, 61, 62, 69, 86 | open |
| 65 | `parts/14-auto-parlay/09-render-02.js` | 80 | render, markSeg | 52, 53, 68, 70, 140, 152 | open |
| 66 | `parts/14-auto-parlay/09-render.js` | 99 | recheckSaved, lane, runLoop, pauseRun, counts | 45, 52, 53, 55, 56, 62, 63, 75, 77, 78 | open |
| 67 | `parts/14-auto-parlay/10-render-all-games-02.js` | 83 | availableMarketRows, isLocked, row, makeSlipSnapshot | 15, 52, 53, 54, 64, 68, 70, 72, 86, 142 | open |
| 68 | `parts/14-auto-parlay/10-render-all-games.js` | 81 | lineOf, renderAllGames, _moved, candidates, addCandidate | 12, 13, 52, 54, 57, 63, 65, 67, 69, 86 | open |
| 69 | `parts/14-auto-parlay/11-render-book-02.js` | 61 | preflightLegs, poolMap, worker, bzPriceNow, bzBookRows, bzOwnSide, validateLegs, bookSafe | 1, 8, 52, 64, 70, 72, 73, 76, 77, 151 | open |
| 70 | `parts/14-auto-parlay/11-render-book.js` | 91 | slipSnapshotKey, slipSel, renderBook, bzParlayGroupCounts, slipStats, parlayText, bookBaseUrl, legName and 6 more | 52, 53, 54, 67, 69, 71, 72, 74, 76, 77 | open |
| 71 | `parts/14-auto-parlay/12-book-slip-now-02.js` | 36 | bkAdd, bkReset, openGames, renderBookings, RND | 53, 70, 72, 74, 76, 153 | open |
| 72 | `parts/14-auto-parlay/12-book-slip-now.js` | 101 | postBook, sortByKickoff, splitIsCorrect, legLine, bindCopyBox, bookSlip, bookSlipNow, bkLoad and 6 more | 52, 54, 57, 69, 70, 71, 73, 74, 76, 151 | open |
| 73 | `parts/14-auto-parlay/13-run-split-02.js` | 31 | runSplit | 52, 68, 69, 70, 72, 74, 76, 140, 151 | open |
| 74 | `parts/14-auto-parlay/13-run-split.js` | 84 | rndLoad, rndSave, rndReset, multiKey, multiN, askGone, setMultiN, updateMultiHint and 10 more | 53, 67, 68, 69, 70, 71, 72, 73, 76, 153 | open |
| 75 | `parts/14-auto-parlay/14-run-random-02.js` | 52 | apIntentSet, apIntentClear, apIntentGet, apAutoResume, apAutoResumeSoon, apAskNotifyOnce, BZ_AP_INTENT_MAX_MS, BZ_AP_NOTIFY_ASKED_KEY | 13, 46, 52, 55, 56, 57, 66, 76, 77, 78 | open |
| 76 | `parts/14-auto-parlay/14-run-random.js` | 101 | runRandom, bindMulti, copyText, fallback, availableMap, openLeagues, closeLeagues, drawLeagues and 2 more | 10, 38, 45, 54, 69, 70, 71, 72, 74, 77 | open |
| 77 | `parts/14-auto-parlay/15-bind-02.js` | 88 | bindLeagueAZ, jump, go, init, TTAutoParlay, TTAP | 51, 54, 57, 63, 66, 69, 70, 75, 76, 78 | open |
| 78 | `parts/14-auto-parlay/15-bind.js` | 92 | apNotifyDone, openPanel, closePanel, clearAll, forgetAll, bind, setLegs, setDay and 2 more | 37, 52, 54, 57, 66, 75, 76, 77, 93, 142 | open |
| 79 | `parts/14-auto-parlay/16-lock-rank-02.js` | 46 | decide, choose, describe, LockRankV1 | 6, 30, 45, 61, 64, 80, 142, 145 | open |
| 80 | `parts/14-auto-parlay/16-lock-rank.js` | 101 | gradeRank, outcome, prob, newStats, slot, addRow, buildStats, score and 4 more | 56, 79, 134, 137, 138, 142, 148 | open |

## 15. Results by match and reports

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 81 | `parts/15-results-and-reports/01-report-html.js` | 52 | reportHtml, _sevClass | 28, 33, 37, 41, 44, 47, 48, 86, 87, 153 | open |
| 82 | `parts/15-results-and-reports/02-results-by-match-1-02.js` | 53 | allRows, oneEach, build, put, render | 53, 83, 84, 142, 147, 153 | open |
| 83 | `parts/15-results-and-reports/02-results-by-match-1-03.js` | 53 | save, open, close, addButton, __rvRepaint, ResultsView, installResultsView | 4, 53, 82, 84, 85, 142, 153 | open |
| 84 | `parts/15-results-and-reports/02-results-by-match-1.js` | 56 | gradeScore, winOf, cmpPick, dayKey, dayLabel, badge, install | 52, 53, 56, 58, 59, 63, 82, 83, 134, 142 | open |
| 85 | `parts/15-results-and-reports/03-results-by-match-2.js` | 39 | actualText, winPct, rows | 30, 37, 42, 48, 53, 81, 83, 86, 87, 153 | open |

## 16. Debug

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 86 | `parts/16-debug/01-engine-debug.js` 🔒 | 99 | isFiniteVal, bzIsHcp, bzIsWin, bzSided, bzHcpText, bzLineText, bzTableText, bzPickText and 42 more | 4, 15, 22, 29, 33, 34, 37, 44, 45, 48 | open |
| 87 | `parts/16-debug/02-debug-panel.js` | 71 | log, clear, toggleFilter, copy, _render, open, close, syncTrackerModalView and 19 more | 4, 10, 30, 37, 48, 53, 77, 81, 142, 153 | open |

## 17. Phone app: messages, storage, refresh, cloud copy

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 88 | `parts/17-phone-app/01-refresh-fab.js` | 94 | clamp, vw, vh, place, saved, save, wait, refreshToNewest and 2 more | 143, 146, 153 | open |
| 89 | `parts/17-phone-app/02-app-notify-02.js` | 31 | appNotifyPanel | 87, 90, 137, 142, 153 | open |
| 90 | `parts/17-phone-app/02-app-notify.js` | 101 | cfg, saveCfg, txt, perm, swReg, show, api, keyBytes and 13 more | 30, 54, 69, 89, 140, 149, 151 | open |
| 91 | `parts/17-phone-app/03-app-fullbleed.js` | 32 | solid, bgOf, overlayAt, check, soon, start | 143 | open |
| 92 | `parts/17-phone-app/04-refresh-on-open-02.js` | 15 | __refreshOnOpen | 93 | open |
| 93 | `parts/17-phone-app/04-refresh-on-open.js` | 101 | touched, busy, held, offer, typing, reloadOnce, askWorker, check | 52, 78, 92, 140, 142, 146, 198 | open |

## 18. Look: colours, sizes, places

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 94 | `parts/18-look/01-engine-1-ffffff-dark-mode-02.css` | 86 |  | 153 | open |
| 95 | `parts/18-look/01-engine-1-ffffff-dark-mode-03.css` | 71 |  | 53, 153 | open |
| 96 | `parts/18-look/01-engine-1-ffffff-dark-mode-04.css` | 101 |  | 53, 153 | open |
| 97 | `parts/18-look/01-engine-1-ffffff-dark-mode-05.css` | 6 |  | 153 | open |
| 98 | `parts/18-look/01-engine-1-ffffff-dark-mode.css` | 65 |  | 153 | open |
| 99 | `parts/18-look/02-engine-2-dark-mode-autocomplete-list-02.css` | 88 |  | 153 | open |
| 100 | `parts/18-look/02-engine-2-dark-mode-autocomplete-list-03.css` | 76 |  | 143, 153 | open |
| 101 | `parts/18-look/02-engine-2-dark-mode-autocomplete-list-04.css` | 68 |  | 153 | open |
| 102 | `parts/18-look/02-engine-2-dark-mode-autocomplete-list.css` | 98 |  | 153 | open |
| 103 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table-02.css` | 64 |  | 53, 153 | open |
| 104 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table-03.css` | 95 |  | 151, 153 | open |
| 105 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table-04.css` | 101 |  | 143, 153, 198 | open |
| 106 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table-05.css` | 12 |  |  | open |
| 107 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table.css` | 59 |  |  | open |
| 108 | `parts/18-look/04-engine-4-engine-alert-dark-mode-02.css` | 93 |  | 153 | open |
| 109 | `parts/18-look/04-engine-4-engine-alert-dark-mode-03.css` | 96 |  | 53, 153 | open |
| 110 | `parts/18-look/04-engine-4-engine-alert-dark-mode-04.css` | 46 |  | 151, 153 | open |
| 111 | `parts/18-look/04-engine-4-engine-alert-dark-mode.css` | 101 |  |  | open |
| 112 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-02.css` | 96 |  | 53 | open |
| 113 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-03.css` | 82 |  | 53, 151 | open |
| 114 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-04.css` | 100 |  |  | open |
| 115 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye.css` | 53 |  |  | open |
| 116 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-02.css` | 68 |  | 53, 151 | open |
| 117 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-03.css` | 68 |  | 53, 151 | open |
| 118 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-04.css` | 80 |  | 151, 153 | open |
| 119 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel.css` | 100 |  | 53, 153 | open |
| 120 | `parts/18-look/07-theme.js` | 12 |  | 142, 153 | open |
| 121 | `parts/18-look/08-league-picker.css` | 18 |  | 151 | open |
| 122 | `parts/18-look/09-auto-parlay-02.css` | 98 |  | 53, 153 | open |
| 123 | `parts/18-look/09-auto-parlay-03.css` | 100 |  | 153 | open |
| 124 | `parts/18-look/09-auto-parlay-04.css` | 74 |  | 53, 151, 153 | open |
| 125 | `parts/18-look/09-auto-parlay.css` | 88 |  | 53, 153 | open |
| 126 | `parts/18-look/10-learn-style.css` | 70 |  | 53, 151, 153 | open |
| 127 | `parts/18-look/11-settle-style.css` | 86 |  | 143, 151, 153, 198 | open |
| 128 | `parts/18-look/12-phone-chrome-style.css` | 10 |  |  | open |
| 129 | `parts/18-look/13-bottom-gap-of-the-phone.js` | 26 | isStandalone, measureBottomGap, measureTopRed, toggleTop, all, init | 142, 143, 153 | open |
| 130 | `parts/18-look/14-copy-confirm.js` | 12 |  |  | open |
| 131 | `parts/18-look/15-tracker-fullscreen.css` | 30 |  | 153 | open |
| 132 | `parts/18-look/16-touch-area.css` | 27 |  | 142 | open |

## 20. Files that all six engines share

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 133 | `shared/brain-watch.js` | 36 | pull, rows, BRAIN_WATCH_CFG, engineBrain | 1, 47, 48, 134, 139, 140 | open |
| 134 | `shared/bz-formula.js` | 116 | fin, mean, sd, hold, lg, sg, runs, scores and 17 more | 22, 30, 44, 45, 192, 193, 212, 214, 215, 224 | open |
| 135 | `shared/data-quality.js` | 25 | make, count, pack, level, why, html, DataQuality | 21, 37, 54, 67, 86, 137, 138 | open |
| 136 | `shared/decided.js` | 65 | num, grade, sure, forget, again, wait, game, Decided | 36, 42, 134, 137, 151 | open |
| 137 | `shared/edge-lab.js` | 150 | num, miss, pct, sgn, time, played, tally, clv and 30 more | 15, 22, 23, 37, 48, 86, 138, 140, 142, 153 | open |
| 138 | `shared/games-used.js` | 51 | day, last, apart, rest, playedSince, season, recent, label and 7 more | 6, 17, 18, 19, 24, 45, 58, 80, 81, 137 | open |
| 139 | `shared/learner-honest.js` | 22 | last, lines, html, brain, LearnerHonest | 48, 133, 134, 153 | open |
| 140 | `shared/line-watch.js` | 209 | hard, half, noWhole, judge, open, stand, text, firstOf and 31 more | 1, 4, 32, 37, 134, 137, 146, 151, 153, 198 | open |
| 141 | `shared/look.css` | 87 |  | 53, 151, 153 | open |
| 142 | `shared/look.js` | 253 | $, esc, get, put, chosen, phoneDark, isDark, mark and 42 more | 1, 14, 20, 67, 82, 87, 93, 137, 143, 144 | open |
| 143 | `shared/match-list.js` | 60 | games, head, loading, known, row, draw, settle, choose and 4 more | 1, 3, 4, 7, 8, 14, 18, 20, 142, 153 | open |
| 144 | `shared/match-open.js` | 64 | name, link, say, wait, open, choose, dayOf, start and 1 more | 37, 67, 77, 142 | open |
| 145 | `shared/one-rule.js` | 58 | num, need, count, form, agree, reach, hard, paint and 2 more | 79, 138, 146, 151 | open |
| 146 | `shared/phone-room.js` | 169 | open, rows, missing, noted, read, newest, mark, write and 11 more | 6, 19, 20, 27, 32, 33, 35, 36, 37, 140 | open |
| 147 | `shared/price-receipt.js` | 50 | num, price, text, has, book, scope, side, why and 12 more | 1, 22, 34, 35, 37, 59, 62, 82, 140, 179 | open |
| 148 | `shared/price-rule.js` | 30 | price, shut, least, stops, key, list, of, PriceRule | 15, 21, 35, 45, 54, 56, 69, 80, 134 | open |
| 149 | `shared/push-all.js` | 51 | get, put, bytes, pathOf, own, awake, note, ask and 4 more | 69, 90, 142 | open |
| 150 | `shared/raid.js` | 75 | watch, end, say, wait, run, each, fetch, __fetchLimit and 1 more | 36, 153 | open |
| 151 | `shared/slip-book.js` | 159 | refused, no, say, why, noAnswer, keyOf, idOf, lineIn and 13 more | 6, 34, 43, 46, 67, 69, 72, 73, 140, 153 | open |
| 152 | `shared/slip-mix.js` | 54 | num, ev, allows, worth, pick, table, take, said and 5 more | 52, 65, 67, 68, 78, 134, 137, 142 | open |
| 153 | `shared/table-view.js` | 88 | shown, num, edge, hcp, team, hcpPick, side, margin and 15 more | 4, 14, 30, 37, 41, 74, 81, 83, 85, 87 | open |

## 21. Server: its other files

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 154 | `worker/book-lines.js` | 61 | sportyCopy, mainKey, market, joinLines, joinGames, TIE_MS, boxOf, group and 1 more | 155, 160, 161 | open |
| 155 | `worker/book-list.js` | 34 | withFair, eventOf, bookEvents, bookEvent, num, sportyOf, inList | 154, 160, 161, 176 | open |
| 156 | `worker/book.js` | 57 | cleanSelections, bookReason, bookSelections, bookingLookup, MAX_BOOK_SELECTIONS, gateRefusal | 170, 176 | open |
| 157 | `worker/books-01.js` | 97 | keep, bangbetPrices, bangbetGames, superbetPrices, superbetGames, ask, nextGames, MIN and 14 more | 158, 159, 160, 161 | open |
| 158 | `worker/books-02.js` | 103 | round, store, booksMeta, booksNow, booksTick, booksLast, booksRead, booksHealth and 4 more | 157, 159, 160, 161 | open |
| 159 | `worker/books-03.js` | 29 | shadowPrice, shadowPrices, shadowTell | 157, 158, 160, 161 | open |
| 160 | `worker/books-sport.js` | 15 | OU, PREFIX, AHEAD_H, MARKETS, NAMES, SPORT_NAME, FULL, SUPER and 1 more | 154, 155, 157, 158, 159, 202 | open |
| 161 | `worker/books.js` | 5 |  | 154, 155, 157, 158, 159, 162, 172, 176, 204, 206 | open |
| 162 | `worker/bz-worker-01.js` | 96 | ownPagesOnly, ratingsRoute, BZ_LOCK, BZ_PUSH_CFG, BUILD, CORS, json, OWN_PAGE and 3 more | 161, 163, 164, 168, 169, 175, 176, 178, 181, 185 | open |
| 163 | `worker/bz-worker-02.js` | 21 | appMirrorRoute | 162, 164 | open |
| 164 | `worker/bz-worker.js` | 5 |  | 162, 163 | open |
| 165 | `worker/config-lab.js` | 14 | configLab, LAB, range, ruleName | 174 | open |
| 166 | `worker/engine-lock-01.js` | 26 | sha256Hex, hmacHex, sameHex, shortText, callerOf, soundCount, TTL_MS, enc and 1 more | 167, 168 | open |
| 167 | `worker/engine-lock-02.js` | 85 | createEngineLock, key, makeToken, valid, route, gate | 166, 168 | open |
| 168 | `worker/engine-lock.js` | 4 |  | 162, 166, 167 | open |
| 169 | `worker/espn.js` 🔒 | 226 | normTeam, teamNames, rowsOf, validFinal, espnJson, fetchDay, fetchWeek, mergeRows and 36 more | 162, 176, 186, 187, 188, 215 | open |
| 170 | `worker/gate.js` 🔒 | 180 | ownerOf, turnHolder, limitedAnswer, cleanState, gateMode, sbGate, gateStatus, _resetLocalGate and 20 more | 156, 176 | open |
| 171 | `worker/league-trust.js` | 73 | wilson, tally, leagueStats, evaluateLeagues, leaguePaused, LEAGUE_TRUST_RULES, R, r3 | 174 | open |
| 172 | `worker/learn-01.js` | 99 | cleanDq, cleanFinal, cleanLearnRow, learnPost, savedPredictions, playedLine, settleLearn, DAY and 6 more | 161, 173, 174, 175, 187, 188 | open |
| 173 | `worker/learn-02.js` | 102 | winScore, scoreAt, pairedGain, erfc, tuneOne, oneEach, playingVersion, tuneThresholds and 4 more | 172, 174, 175, 187, 188 | open |
| 174 | `worker/learn-03.js` | 30 | labRows, leagueTrustPass, leagueTrustGet, LAB_NAME | 165, 171, 172, 173, 175, 188 | open |
| 175 | `worker/learn.js` | 5 |  | 162, 172, 173, 174, 179 | open |
| 176 | `worker/legacy.js` 🔒 | 276 | leagueOfName, leagueOf, linesOnly, compactUpcoming, getText, putText, pageSizeFor, learnPageSize and 35 more | 155, 156, 161, 162, 169, 170, 188 | open |
| 177 | `worker/lines-sport.js` | 15 | PREFIX, BLOCKED, SPORTY, SIDED, ENDED, OLD | 178, 203, 204, 206, 212 | open |
| 178 | `worker/lines.js` | 21 | linesPage, linesBooks, JSON_TYPE, piece, whole, BOOK_SRC | 162, 177 | open |
| 179 | `worker/picks-01.js` | 99 | userOf, sbIdOf, cleanPick, movedOf, picksDelete, byHand, picksPost, DAY and 4 more | 147, 175, 180, 181, 187, 188 | open |
| 180 | `worker/picks-02.js` | 62 | picksGet, settlePicks, goneNow, newerPick, newestOf | 179, 181, 185, 187, 188 | open |
| 181 | `worker/picks.js` | 4 |  | 162, 179, 180 | open |
| 182 | `worker/push-01.js` | 89 | pushBucket, pushB64u, pushUnb64u, pushCat, pushHmac, pushLoad, pushChange, pushKeysOk and 11 more | 183, 184, 185 | open |
| 183 | `worker/push-02.js` | 77 | pushSendAll, pushSettledMessage, pushSettled, pushOut, pushRetry, pushCleanSub, pushRenew, PUSH_ICON and 1 more | 182, 184, 185 | open |
| 184 | `worker/push-03.js` | 42 | pushRoute, pushItemOf | 182, 183, 185 | open |
| 185 | `worker/push.js` | 5 |  | 162, 180, 182, 183, 184 | open |
| 186 | `worker/season.js` | 14 | seasonStep, KEY, LOOK_AWAKE | 162, 169, 188, 206 | open |
| 187 | `worker/settle.js` | 42 | actualOf, scoreOf, verdict, finalsLookup, BZ_MARKETS, MARKET_IDS, SIDES | 169, 172, 173, 179, 180, 212 | open |
| 188 | `worker/store.js` | 42 | hasStore, getJson, putJson, update, list, del, PREFIX | 162, 169, 172, 173, 174, 176, 179, 180, 186, 206 | open |
| 189 | `worker/usage.js` | 41 | readUsage, usageRoute, backgroundAllowed, USAGE_CACHE_S, FREE_DAILY, BACKGROUND_CAP | 162 | open |

## 22. App: service worker and small pages

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 190 | `sw-app.js` | 143 | mine, relPath, keyOf, timed, savedCopy, isHome, sameBytes, roomLeft and 15 more |  | open |

## 23. Jobs and tools that run on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 191 | `tools/audit.mjs` | 70 | files, links, paths, map, front, at, SUBJECTS, PATHS and 4 more | 195 | open |
| 192 | `tools/backtest-core.mjs` | 52 | linesOf, looks, trustFrom, replay, BOOKED, ok, newSum, HOLD and 8 more | 134, 193, 214, 215, 224 | open |
| 193 | `tools/backtest-job.mjs` | 15 | runBacktest, day, tidy | 134, 192, 213, 214, 220, 229 | open |
| 194 | `tools/brain-open.mjs` | 44 | ROOT, odd, store, me, key, ssh, there, closed and 1 more | 213, 230, 231 | open |
| 195 | `tools/build.mjs` | 38 | pieces, lost, where, ROOT, read, targets, bodyOf, build | 191, 229, 230, 231, 232, 233, 234, 235 | open |
| 196 | `tools/clock-jobs.mjs` | 4 | HOUR, JOBS | 197, 229 | open |
| 197 | `tools/clock.mjs` | 23 | late, main | 196, 231, 234 | open |
| 198 | `tools/engine-lock.client.js` | 173 | load, tok, save, clearTok, until, newer, open, css and 24 more | 1, 31, 40, 53, 69, 76, 93, 140, 142, 153 | open |
| 199 | `tools/ev-lab.mjs` | 62 | fairOf, bothPrices, measure, sum, lab, tellLab, LEVELS, BOOK_MARKS and 5 more | 212 | open |
| 200 | `tools/every-ten.mjs` | 19 | loop, EVERY_S, nextAt, run | 234 | open |
| 201 | `tools/honest-core.mjs` | 61 | honestAt, solve, walk, mean, score, report, table, RULE and 7 more | 212 | open |
| 202 | `tools/lines-check.mjs` | 39 | unpacked, gameOf, table, run, num, eventsIn | 160, 229 | open |
| 203 | `tools/lines-core-01.mjs` | 101 | sportyRow, sportyMarkets, packSporty, packBook, packScores, fairLine, look, turn and 12 more | 177, 204, 205 | open |
| 204 | `tools/lines-core-02.mjs` | 62 | loadDay, gameAt, addLines, foldPiece, coverage, pieceCount, countPiece, ENDED | 161, 177, 203, 205 | open |
| 205 | `tools/lines-core.mjs` | 4 |  | 203, 204, 206 | open |
| 206 | `tools/lines-job.mjs` | 56 | trouble, readScores, main, HOUR, scoreDays, asleep | 161, 177, 186, 188, 205, 207, 213, 229, 231 | open |
| 207 | `tools/lines-names.mjs` | 7 | sportyHealth | 188, 206 | open |
| 208 | `tools/lock-inputs.mjs` 🔒 | 30 | read, lockedFiles, unread, check, root, sha, skip |  | open |
| 209 | `tools/locked-notes.mjs` | 63 | check, markdown, ROOT, at, load, bare, bareOf | 228 | open |
| 210 | `tools/mlb-games.mjs` | 42 | ask, book, rowOf, season, BASE, sleep, outsOf | 215, 219, 220 | open |
| 211 | `tools/money-core.mjs` | 46 | priceAt, moneyOf, priceRule, readDays, MONEY_DAYS, BOOK_MARKS, dayOf, paidFor and 3 more | 212 | open |
| 212 | `tools/own-job.mjs` | 24 | betsOf, run, LEARN | 134, 161, 177, 187, 199, 201, 211, 213, 220, 229 | open |
| 213 | `tools/r2-store.mjs` | 26 | openStore | 193, 194, 206, 212, 215, 216, 218, 225 | open |
| 214 | `tools/ratings-core.mjs` | 84 | follow, learn, rows, walk, fit, solve, rate, DAY and 8 more | 134, 192, 193, 215, 224 | open |
| 215 | `tools/ratings-job.mjs` | 54 | openOf, lastGames, comingOf, lineupsOf, coming, rateNext, runRatings, beside and 3 more | 134, 169, 192, 210, 213, 214, 220, 229, 231 | open |
| 216 | `tools/room.mjs` | 24 | folderOf, folders, requests, run, DAY | 213, 229 | open |
| 217 | `tools/run-end.js` | 25 | runFault, endRun, watchOwn, FEW | 226 | open |
| 218 | `tools/season-fill.mjs` | 9 | runFill | 213, 220, 229 | open |
| 219 | `tools/season-now.mjs` | 16 | look, HOUR, counts, near | 210, 231, 234 | open |
| 220 | `tools/season-store.mjs` | 21 | fillYear, allGames, SEASONS, yearsOf, month, wanted | 193, 210, 212, 215, 218, 224 | open |
| 221 | `tools/settings-core-01.mjs` | 101 | solve, fit, miss2, walk, row, sums, choose, holds and 17 more | 222, 223 | open |
| 222 | `tools/settings-core-02.mjs` | 61 | rules, prove, shut, addTo, tellSettings, tellChoice, tellProof, tellRules and 4 more | 221, 223 | open |
| 223 | `tools/settings-core.mjs` | 4 |  | 221, 222, 225 | open |
| 224 | `tools/settings-job.mjs` | 18 | bring, F, load, plan | 134, 192, 214, 220, 225, 229 | open |
| 225 | `tools/settings-run.mjs` | 24 | thread, main | 213, 223, 224 | open |
| 226 | `tools/shadow-run.js` | 121 | dryOf, serve, http, numberOf, ROOT, HORIZON_H, untilOf, TYPES and 3 more | 217, 234 | open |
| 227 | `tools/slate-report.mjs` | 35 | reasonOf, summary, tell, FAULT, day, list | 234 | open |
| 228 | `tools/split-text.mjs` | 26 | readSplit, ROOT | 209 | open |

## 24. Timers on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 229 | `.github/workflows/backtest.yml` | 72 |  | 193, 195, 196, 202, 206, 212, 215, 216, 218, 224 | open |
| 230 | `.github/workflows/brain.yml` | 34 |  | 194, 195 | open |
| 231 | `.github/workflows/clock.yml` | 97 |  | 194, 195, 197, 206, 215, 219 | open |
| 232 | `.github/workflows/deploy-bz-worker.yml` | 160 |  | 195 | open |
| 233 | `.github/workflows/locked-inputs.yml` | 19 |  | 195 | open |
| 234 | `.github/workflows/shadow-run.yml` | 113 |  | 195, 197, 200, 219, 226, 227 | open |
| 235 | `.github/workflows/tests.yml` | 180 |  | 195 | open |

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
