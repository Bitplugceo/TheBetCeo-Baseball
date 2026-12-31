# Map of this engine

Written by `node tools/audit.mjs --write`. Do not change it by hand.

The audit goes from number 1 to the last number. A file is finished after two clean audits in a row. When the file is changed, it opens again by itself.

245 files, 0 finished.

- **Works with**: the numbers of the files it shares names with, the closest first. Look at them when a fault leaves the file.
- 🔒: it holds a LOCKED INPUT part, which is changed only when the owner asks for it.

The big files `index.html` are joined from the parts by `node tools/build.mjs`; they are not in this list.

## 01. Start of the page: first safety, addresses, storage, buttons

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1 | `parts/ORDER-index.html` | 341 | #time-limit-v1, #phone-room-v1, #bz-formula-v1, #bz-ratings-v1, #line-watch-v1, #slip-book-v1, #engine-one-rule-v1, #look-css and 28 more | 10, 24, 29, 54, 63, 76, 140, 147, 149, 208 | open |
| 2 | `parts/01-start/01-boot-errors-02.js` | 24 |  | 3, 36 | open |
| 3 | `parts/01-start/01-boot-errors.js` | 95 | spawnFatalTerminal, __betceoWatchdogError, __betceoWatchdogRejection, whenLoaded, __BETCEO_WATCHDOG_LOADED, __BETCEO_ENGINE_BOOT_SEEN, __BETCEO_FATAL_SHOWN, fetch | 2, 93, 150, 161 | open |
| 4 | `parts/01-start/02-boot.js` | 85 | bzSyncBodyScrollLock, closeTrackerExportChooser, boot, __bzOpenTracker, triggerTrackerMilitaryRaid, __BETCEO_ENGINE_BOOT_SEEN, TT | 14, 20, 35, 40, 41, 42, 45, 93, 94, 161 | open |
| 5 | `parts/01-start/03-on-click.js` | 14 |  | 55 | open |
| 6 | `parts/01-start/04-one-rule-last5.js` | 59 | num, need, count, form, agree, reach, hard, paint and 2 more | 86, 145, 153, 159 | open |

## 03. Leagues and teams

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 7 | `parts/03-leagues-and-teams/01-league-picker.js` | 64 | init, opts, letterOf, label, render, measure, jump, open and 4 more | 149, 150 | open |

## 04. Where games, results and statistics come from

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 8 | `parts/04-data-sources/01-fetch-stats.js` 🔒 | 49 | fetchStats | 4, 14, 17, 20, 35, 36, 52, 76, 93, 147 | open |

## 05. Games of the day and betting lines

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 9 | `parts/05-games-and-lines/01-fetch-json-02.js` 🔒 | 30 | bzTimestampMs, bzUpcomingFixture, bzSportyPrematchStatus | 12, 13, 24, 61, 66, 67, 69, 147 | open |
| 10 | `parts/05-games-and-lines/01-fetch-json.js` 🔒 | 81 | fetchJson, bzUsageFmt, bzUsageBadgeHtml, bzUsageRefresh, bzAddSportyId, bzSportyIdCandidates, bzSportyBookEventRef, _cache and 4 more | 1, 12, 13, 14, 17, 19, 30, 49, 93, 94 | open |
| 11 | `parts/05-games-and-lines/02-same-team-names.js` 🔒 | 36 | bzTokenEditDistanceOne, bzVerifiedSamePlayer | 35, 69 | open |
| 12 | `parts/05-games-and-lines/03-fetch-verified-prematch-event-02.js` 🔒 | 80 | bzFixtureFromEvent, bzSportyListRows, bzVerifiedEventFromRawListMarkets, bzVerifiedEventFromFixtureSnapshot, bzLineBookable, bzBucket, BZ_HIST_TTL_MS | 9, 10, 13, 14, 15, 17, 24, 35, 67, 69 | open |
| 13 | `parts/05-games-and-lines/03-fetch-verified-prematch-event.js` 🔒 | 101 | bzSportyParticipants, bzSportyParticipantIds, bzFetchVerifiedPrematchEvent | 9, 10, 12, 16, 24, 67, 69, 71, 75, 82 | open |
| 14 | `parts/05-games-and-lines/04-load-fixtures.js` 🔒 | 93 | bzFreshRestore, clearInputs, onLeagueChange, watDayBounds, loadFixtures, onFixtureSelect, BZ_LINE_IDS, BZ_H2H_IDS and 3 more | 4, 8, 10, 12, 16, 20, 35, 93, 149, 161 | open |
| 15 | `parts/05-games-and-lines/05-pick-main-line.js` 🔒 | 74 | bzOutcomeActive, bzIsQuarterLine, bzOutcomeSide, bzSpecLine, pickMainLine, bzLinesFromMarkets, bzFairSig, bzLineBoxValue and 4 more | 12, 14, 16, 21, 22, 23, 35, 36, 40, 93 | open |
| 16 | `parts/05-games-and-lines/06-fetch-lines.js` 🔒 | 39 | bzListYoung, fetchLines, bzShowLines, BZ_LIST_YOUNG_MS | 4, 13, 14, 15, 22, 24, 35, 67, 93, 147 | open |

## 06. Last matches (form) and head to head

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 17 | `parts/06-form-and-meetings/01-meeting-row.js` 🔒 | 61 | bzFetchHistory, bzTeamGames, bzMeetingRow, bzFetchH2H, bzLoadMatchData | 8, 10, 12, 19, 69, 76, 93, 145, 149 | open |
| 18 | `parts/06-form-and-meetings/02-the-same-reading-as-the-engine.js` | 43 | parseCount, badCount, updateLabels, updateAll, bzUpdateSampleCountLabels | 24, 52, 145, 149, 150 | open |

## 08. The engine: the numbers behind a prediction

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 19 | `parts/08-engine/01-ratings.js` | 63 | bzRatingsInstall, pull, ready, later, take, fresh, row, find and 6 more | 10, 17, 21, 36, 37, 51, 52, 54, 71, 141 | open |
| 20 | `parts/08-engine/02-request-run.js` | 61 | bzHomeEligible, bzOnlyShown, bzShowPredicted, bzRunPressed, bzRequestRun, relabel, bzBoundNames, bzInvalidateMatchup and 6 more | 4, 8, 14, 35, 36, 37, 40, 52, 93, 149 | open |
| 21 | `parts/08-engine/03-predict-legs-02.js` | 72 | bzPredictLegs | 15, 19, 22, 23, 27, 30, 51, 53, 71, 93 | open |
| 22 | `parts/08-engine/03-predict-legs.js` 🔒 | 88 | effectiveEdge, bzEdgeText, bzProjText, bzGradeOf, evaluate, bzExpectedOpenTotalMarketIssues, bzRunBlockReason, bzRefreshLinesBeside and 5 more | 14, 15, 16, 21, 36, 39, 51, 52, 93, 141 | open |
| 23 | `parts/08-engine/04-sportybet-first.js` | 81 | catalogue, catalogueFromOwnIds, filterRows, guard, BZ_SPORTY_FIRST | 15, 21, 24, 30, 36, 69, 71, 76, 93, 144 | open |
| 24 | `parts/08-engine/05-bz-batch1.js` | 68 | catalogueFirst, freshness, verified, pushEv, alternateBest, applyRow, BZBatch1 | 1, 9, 12, 13, 16, 18, 21, 22, 23, 36 | open |
| 25 | `parts/08-engine/06-bz-batch2.js` | 53 | hash, evidenceRow, closingSlots, drift, settle, BZBatch2 | 30, 87, 144, 161 | open |
| 26 | `parts/08-engine/07-bz-batch3.js` | 62 | interval, devig, fitCalibration, calibrate, evMargin, applyRow, BZBatch3 | 21, 27, 28, 29, 30, 144, 161 | open |
| 27 | `parts/08-engine/08-bz-batch4.js` | 53 | context, budgetGuard, applyRow, BZBatch4 | 21, 26, 30, 36, 71, 88, 121 | open |
| 28 | `parts/08-engine/09-bz-batch5.js` | 54 | registry, applyLearner, demoteJudge, brainProof, monitor, parlayJoint, BZBatch5 | 26, 141, 144 | open |
| 29 | `parts/08-engine/10-bz-batch6.js` | 31 | clv, calibrationProducer, supply, BZBatch6 | 1, 26, 30, 87, 144, 161 | open |
| 30 | `parts/08-engine/11-bz-supply.js` | 115 | deriveContext, alternateLadder, refreshCalibration, evidenceRows, post, postEvidence, postClosing, cachedContext and 2 more | 10, 21, 23, 25, 26, 27, 29, 36, 71, 144 | open |

## 09. Predict page: from the numbers to the pick

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 31 | `parts/09-predict/01-page-league-section-02.html` | 63 | #marketSection, #mAutoTag, #marketAutoStatus, #marketCoreGrid, #ftMarketCell, #ftMarketLabel, #ftMarket, #h1MarketCell and 37 more | 145, 161 | open |
| 32 | `parts/09-predict/01-page-league-section.html` | 72 | #leagueSection, #leagueSelect, #fixtureSection, #fixtureToolbar, #fixturesTodayBtn, #fixturesTomorrowBtn, #fixtureSelectLabel, #fixtureSelect and 8 more | 161 | open |
| 33 | `parts/09-predict/02-page-h2h-1-h-section-02.html` | 66 | #trackerModal, #trackerHeadTitle, #trackerStatusLabel, #trackerAutoParlayBtn, #trackerMilitaryRaidBtn, #trackerConfigBtn, #trackerCopyDataBtn, #engineHealthBatteryWrap and 4 more |  | open |
| 34 | `parts/09-predict/02-page-h2h-1-h-section.html` | 67 | #useFTH2HLabel, #aFTH2H, #useFTH2HAllowedLabel, #bFTH2H, #h2h1HSection, #use1HH2HLabel, #a1HH2H, #use1HH2HAllowedLabel and 5 more | 149, 153, 161 | open |
| 35 | `parts/09-predict/03-make-sections-collapsible.js` | 57 | normName, bzTok, bzFoldTok, statsSig, wilson, setVal, setTag, fmtDT and 15 more | 4, 8, 14, 15, 16, 20, 36, 40, 41, 93 | open |
| 36 | `parts/09-predict/04-run-engine.js` | 74 | runEngine, bzH2HFromInputs, __bzSupplyRerun, __bzLastModel, __bzHeld, bzRatingsCame | 2, 4, 8, 20, 22, 23, 30, 35, 51, 93 | open |
| 37 | `parts/09-predict/05-render-rows.js` | 67 | explainDetails, bzLockHistory, bzLockOldChoose, bzLockRankChoose, renderRows, g_tracker | 4, 19, 20, 21, 41, 51, 86, 93, 141, 161 | open |

## 10. Tracked Picks page

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 38 | `parts/10-tracked-picks/01-page-tracker-analytics-panel.html` | 100 | #trackedPicksWrap, #trackerAnalyticsPanel, #trackerEmpty, #trackedPicksTable, #trackedPicksBody, #trackerDeleteConfirm, #trackerDeleteConfirmText, #trackerDeleteCancelBtn and 21 more | 161, 208 | open |
| 39 | `parts/10-tracked-picks/02-one-pick-02.js` | 49 | bzOnePick | 22, 37, 40, 41, 44, 51, 52, 53, 93, 147 | open |
| 40 | `parts/10-tracked-picks/02-one-pick.js` | 59 | bzMainLineOnly, trackerParse, trackerJoinUnread, trackerLoad, bzEventTimeMs, archiveOldTrackedPicks, trackerSave, watDayKey and 4 more | 4, 35, 41, 42, 43, 44, 45, 69, 88, 93 | open |
| 41 | `parts/10-tracked-picks/03-track-picks.js` | 57 | trackPicks, bzPickFingerprint, bzAckSyncedPicks, bzDelOut, bzSendDeleted, bzNoteDeleted, bzScheduleSyncRetry, syncPicksToWorker and 5 more | 4, 10, 35, 37, 39, 40, 42, 43, 44, 93 | open |
| 42 | `parts/10-tracked-picks/04-pull-worker-picks-02.js` | 31 | pullWorkerPicks, __bzPullFailed | 4, 10, 35, 37, 40, 41, 43, 44, 49, 93 | open |
| 43 | `parts/10-tracked-picks/04-pull-worker-picks.js` | 87 | scheduleLiveClockPoll, pollLiveGameClocks, bzLivePull, bzLiveRow, bzLiveBlockHtml, raidLog, bzReconcileBuckets, bzPurgeZombieKeys and 1 more | 4, 10, 37, 40, 41, 42, 44, 48, 49, 93 | open |
| 44 | `parts/10-tracked-picks/05-render-tracker.js` | 86 | bzRestorePicks, bzResolveRenderedPick, renderTracker, g_trackerRendered, __bzAutoFilter, __trackerRenderLimit | 4, 40, 41, 42, 43, 55, 93, 94, 144, 161 | open |
| 45 | `parts/10-tracked-picks/06-tracker-text.js` | 34 | trackerText, copyText, saveTrackerTextFile, openTrackerExportChooser, g_scrollLockY | 4, 37, 40, 50, 83, 93 | open |
| 46 | `parts/10-tracked-picks/07-tracker-fullscreen-02.js` | 48 | check, consider, queue, install, __v4Fullscreen | 47, 149, 150 | open |
| 47 | `parts/10-tracked-picks/07-tracker-fullscreen.js` | 101 | cs, alphaOf, isOpenStyle, stillOpen, sheetOf, opaque, isFullOverlay, lockedY and 11 more | 46, 149, 208 | open |

## 11. Settling picks: win, loss, push

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 48 | `parts/11-settle-picks/01-actual-of.js` | 32 | bzActualOf, bzScoreOf, bzResultText, settlePick, bzScoreOk | 42, 43, 44, 49, 88, 93, 161 | open |
| 49 | `parts/11-settle-picks/02-auto-settle.js` | 91 | bzResultStatusForActual, bzCountNow, bzSettleLive, bzFinalizeEarly, bzVoid, autoSettle, bzOnNow, g_bzSettleConflictSeen and 4 more | 4, 10, 37, 40, 42, 43, 44, 48, 93, 143 | open |
| 50 | `parts/11-settle-picks/03-open-manual-settle.js` | 34 | openManualSettle, reportText | 4, 35, 37, 40, 41, 44, 45, 49, 93, 141 | open |

## 12. Learner

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 51 | `parts/12-learner/01-take-thresholds.js` | 47 | noPlay, readTeam, computeModel, bzShutWhy, bzSoon, bzTakeThresholds, loadWorkerThresholds, BZ_MODEL_VERSION and 6 more | 4, 21, 22, 36, 37, 52, 53, 54, 55, 93 | open |
| 52 | `parts/12-learner/02-saved-rows-for.js` | 90 | bzEdgeBase, bzLearnLoad, bzLearnRecord, bzSavedMap, bzNewestSaved, bzDqOf, bzSavedPut, pullSavedPredictions and 6 more | 4, 20, 22, 39, 51, 53, 62, 93, 141, 145 | open |
| 53 | `parts/12-learner/03-league-trust-html.js` | 89 | bzFinalOf, loadLeagueTrust, bzTrustReady, bzHoldOver, bzTrustCame, bzLeaguePausedWhy, bzLeaguePauseGate, configLabHtml and 8 more | 4, 10, 21, 22, 35, 36, 51, 52, 55, 93 | open |
| 54 | `parts/12-learner/04-config-html.js` | 36 | configText, changeLogHtml, brainHtml, ownGamesHtml, configHtml, BZ_MK_NAME, openEngineErrorDebug | 1, 4, 19, 22, 51, 55, 88, 93, 140, 141 | open |
| 55 | `parts/12-learner/05-config-page-html.js` | 82 | debugHtml, healthHtml, bzLearnRefresh, configPageHtml, g_bzLearn | 5, 10, 44, 51, 53, 54, 93, 94, 141, 144 | open |

## 14. Auto Parlay

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 56 | `parts/14-auto-parlay/01-page-ap-modal-02.html` | 51 | #apMultiPanel, #apMultiTitle, #apMultiX, #apMultiLbl, #apMultiMinus, #apMultiN, #apMultiPlus, #apMultiGo and 23 more | 60 | open |
| 57 | `parts/14-auto-parlay/01-page-ap-modal.html` | 85 | #apModal, #apHead, #apClose, #apToolbar, #apLegsMinus, #apLegs, #apLegsPlus, #apDayWrap and 21 more | 141 | open |
| 58 | `parts/14-auto-parlay/02-load-02.js` | 64 | idbPut, idbGet, idbFlush, save, hydrateFromIdb, gradeRank, abGrade, autoBookOk and 5 more | 59, 61, 62, 63, 64, 67, 70, 71, 84, 93 | open |
| 59 | `parts/14-auto-parlay/02-load.js` | 92 | $, sleep, esc, fin, clampInt, withTimeout, dayKeyOf, keyToOffset and 11 more | 58, 64, 65, 73, 74, 76, 77, 79, 82, 85 | open |
| 60 | `parts/14-auto-parlay/03-draw-leagues-all-02.js` | 79 | drawLeaguesAll, leagueLabel, discoveryCoverageWarning, apToDay, byName, letter | 10, 43, 56, 59, 61, 62, 63, 64, 66, 91 | open |
| 61 | `parts/14-auto-parlay/03-draw-leagues-all.js` | 94 | candFromPick, bestOfGame, dirOfCand, leagueTier, candKey, pickLabel, marketLabel, fmtPct and 10 more | 9, 58, 60, 64, 66, 75, 77, 83, 84, 93 | open |
| 62 | `parts/14-auto-parlay/04-discover-02.js` | 62 | bzSavedAtOf, bzTrackedResult, bzLinesOfState, bzSavedResult, apWaitAgain, predictOne | 37, 52, 58, 59, 60, 61, 63, 64, 65, 93 | open |
| 63 | `parts/14-auto-parlay/04-discover.js` | 80 | discover, bzDiagnostic, setErr, bzPaidAt, bzBookAt, bzPublishLegs | 1, 58, 59, 60, 62, 64, 65, 67, 69, 73 | open |
| 64 | `parts/14-auto-parlay/05-predict-one-now-02.js` 🔒 | 72 | fillReady, fillSoon, normGrade, candidateKey, edgePct, h2hPass, bzSelectLock, pruneAutoMarketCache and 9 more | 58, 59, 61, 62, 65, 66, 67, 71, 84, 93 | open |
| 65 | `parts/14-auto-parlay/05-predict-one-now.js` | 81 | predictOneNow, fillTurn | 24, 59, 61, 62, 63, 64, 67, 70, 71, 91 | open |
| 66 | `parts/14-auto-parlay/06-scan-day-02.js` | 98 | scanDay, lane, marketLane, seedAvailableGames, __bzScanOrder | 9, 24, 59, 60, 61, 64, 67, 69, 71, 93 | open |
| 67 | `parts/14-auto-parlay/06-scan-day.js` | 85 | startAutoMarketPreflight, takeAutoMarketPreflight, prefetchAutoMarketsAhead, autoTotalMarketStatus, filterTotalMarketFixtures, lane, __bzMarketOrder | 9, 12, 13, 15, 16, 58, 64, 65, 71, 93 | open |
| 68 | `parts/14-auto-parlay/07-track-it-02.js` | 26 | bzH2HEvidence, bzH2HGateReason, bzFormEvidence | 69, 71, 86, 93, 161 | open |
| 69 | `parts/14-auto-parlay/07-track-it.js` 🔒 | 96 | bzLeaguesForDay, fetchFixtures, bzSamePlayer, bzMatchIdentity, getLines, histFor, guard, trackIt and 2 more | 9, 10, 11, 12, 13, 14, 40, 68, 71, 93 | open |
| 70 | `parts/14-auto-parlay/08-predict-core-02.js` | 55 | bzFreshBookPick, pendingFor, scopeGames, acquireWake, releaseWake, sigOfData, sigChanged, _wakeTurn and 1 more | 15, 58, 59, 64, 65, 67, 71, 73, 75, 84 | open |
| 71 | `parts/14-auto-parlay/08-predict-core.js` 🔒 | 96 | bzDecideLeg, bzPredictCore, bzAvail, bzMarketLines, autoAvailableMarketLabel, bzSameBookSelection, __bzEngineBridge | 21, 23, 30, 64, 65, 67, 68, 69, 76, 93 | open |
| 72 | `parts/14-auto-parlay/09-render-02.js` | 80 | render, markSeg | 59, 60, 75, 77, 147, 160 | open |
| 73 | `parts/14-auto-parlay/09-render.js` | 99 | recheckSaved, lane, runLoop, pauseRun, counts | 52, 59, 60, 62, 63, 69, 70, 82, 84, 85 | open |
| 74 | `parts/14-auto-parlay/10-render-all-games-02.js` | 83 | availableMarketRows, isLocked, row, makeSlipSnapshot | 15, 59, 60, 61, 71, 75, 77, 79, 93, 149 | open |
| 75 | `parts/14-auto-parlay/10-render-all-games.js` | 81 | lineOf, renderAllGames, _moved, candidates, addCandidate | 12, 13, 24, 30, 59, 61, 64, 70, 74, 93 | open |
| 76 | `parts/14-auto-parlay/11-render-book-02.js` | 61 | preflightLegs, poolMap, worker, bzPriceNow, bzBookRows, bzOwnSide, validateLegs, bookSafe | 1, 8, 59, 71, 77, 79, 80, 83, 84, 159 | open |
| 77 | `parts/14-auto-parlay/11-render-book.js` | 91 | slipSnapshotKey, slipSel, renderBook, bzParlayGroupCounts, slipStats, parlayText, bookBaseUrl, legName and 6 more | 59, 60, 61, 74, 76, 78, 79, 81, 83, 84 | open |
| 78 | `parts/14-auto-parlay/12-book-slip-now-02.js` | 36 | bkAdd, bkReset, openGames, renderBookings, RND | 60, 77, 79, 81, 83, 161 | open |
| 79 | `parts/14-auto-parlay/12-book-slip-now.js` | 114 | bangCode, bangHtml, postBook, sortByKickoff, splitIsCorrect, legLine, bindCopyBox, bookSlip and 8 more | 59, 61, 64, 76, 77, 78, 80, 81, 83, 159 | open |
| 80 | `parts/14-auto-parlay/13-run-split-02.js` | 33 | runSplit | 59, 75, 76, 77, 79, 81, 83, 144, 147, 159 | open |
| 81 | `parts/14-auto-parlay/13-run-split.js` | 84 | rndLoad, rndSave, rndReset, multiKey, multiN, askGone, setMultiN, updateMultiHint and 10 more | 60, 74, 75, 76, 77, 78, 79, 80, 83, 161 | open |
| 82 | `parts/14-auto-parlay/14-run-random-02.js` | 52 | apIntentSet, apIntentClear, apIntentGet, apAutoResume, apAutoResumeSoon, apAskNotifyOnce, BZ_AP_INTENT_MAX_MS, BZ_AP_NOTIFY_ASKED_KEY | 13, 53, 59, 62, 63, 64, 73, 83, 84, 85 | open |
| 83 | `parts/14-auto-parlay/14-run-random.js` | 102 | runRandom, bindMulti, copyText, fallback, availableMap, openLeagues, closeLeagues, drawLeagues and 2 more | 10, 45, 52, 61, 76, 77, 78, 79, 81, 84 | open |
| 84 | `parts/14-auto-parlay/15-bind-02.js` | 88 | bindLeagueAZ, jump, go, init, TTAutoParlay, TTAP | 58, 61, 64, 70, 73, 76, 77, 82, 83, 85 | open |
| 85 | `parts/14-auto-parlay/15-bind.js` | 92 | apNotifyDone, openPanel, closePanel, clearAll, forgetAll, bind, setLegs, setDay and 2 more | 44, 59, 61, 64, 73, 82, 83, 84, 100, 149 | open |
| 86 | `parts/14-auto-parlay/16-lock-rank-02.js` | 46 | decide, choose, describe, LockRankV1 | 6, 37, 52, 68, 71, 87, 149, 152 | open |
| 87 | `parts/14-auto-parlay/16-lock-rank.js` | 101 | gradeRank, outcome, prob, newStats, slot, addRow, buildStats, score and 4 more | 25, 29, 30, 63, 86, 141, 144, 145, 149, 155 | open |

## 15. Results by match and reports

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 88 | `parts/15-results-and-reports/01-report-html.js` | 52 | reportHtml, _sevClass | 27, 35, 40, 44, 48, 51, 54, 93, 94, 161 | open |
| 89 | `parts/15-results-and-reports/02-results-by-match-1-02.js` | 53 | allRows, oneEach, build, put, render | 60, 90, 91, 149, 154, 161 | open |
| 90 | `parts/15-results-and-reports/02-results-by-match-1-03.js` | 53 | save, open, close, addButton, __rvRepaint, ResultsView, installResultsView | 4, 60, 89, 91, 92, 149, 161 | open |
| 91 | `parts/15-results-and-reports/02-results-by-match-1.js` | 56 | gradeScore, winOf, cmpPick, dayKey, dayLabel, badge, install | 59, 60, 63, 65, 66, 70, 89, 90, 141, 149 | open |
| 92 | `parts/15-results-and-reports/03-results-by-match-2.js` | 39 | actualText, winPct, rows | 37, 44, 49, 55, 60, 88, 90, 93, 94, 161 | open |

## 16. Debug

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 93 | `parts/16-debug/01-engine-debug.js` 🔒 | 99 | isFiniteVal, bzIsHcp, bzIsWin, bzSided, bzHcpText, bzLineText, bzTableText, bzPickText and 42 more | 4, 15, 22, 36, 40, 41, 44, 51, 52, 55 | open |
| 94 | `parts/16-debug/02-debug-panel.js` | 71 | log, clear, toggleFilter, copy, _render, open, close, syncTrackerModalView and 19 more | 4, 10, 37, 44, 55, 60, 84, 88, 149, 161 | open |

## 17. Phone app: messages, storage, refresh, cloud copy

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 95 | `parts/17-phone-app/01-refresh-fab.js` | 94 | clamp, vw, vh, place, saved, save, wait, refreshToNewest and 2 more | 150, 153, 161 | open |
| 96 | `parts/17-phone-app/02-app-notify-02.js` | 31 | appNotifyPanel | 94, 97, 144, 149, 161 | open |
| 97 | `parts/17-phone-app/02-app-notify.js` | 101 | cfg, saveCfg, txt, perm, swReg, show, api, keyBytes and 13 more | 37, 61, 76, 96, 147, 156, 159 | open |
| 98 | `parts/17-phone-app/03-app-fullbleed.js` | 32 | solid, bgOf, overlayAt, check, soon, start | 150 | open |
| 99 | `parts/17-phone-app/04-refresh-on-open-02.js` | 15 | __refreshOnOpen | 100 | open |
| 100 | `parts/17-phone-app/04-refresh-on-open.js` | 101 | touched, busy, held, offer, typing, reloadOnce, askWorker, check | 59, 85, 99, 147, 149, 153, 208 | open |

## 18. Look: colours, sizes, places

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 101 | `parts/18-look/01-engine-1-ffffff-dark-mode-02.css` | 86 |  | 161 | open |
| 102 | `parts/18-look/01-engine-1-ffffff-dark-mode-03.css` | 71 |  | 60, 161 | open |
| 103 | `parts/18-look/01-engine-1-ffffff-dark-mode-04.css` | 101 |  | 60, 161 | open |
| 104 | `parts/18-look/01-engine-1-ffffff-dark-mode-05.css` | 6 |  | 161 | open |
| 105 | `parts/18-look/01-engine-1-ffffff-dark-mode.css` | 65 |  | 161 | open |
| 106 | `parts/18-look/02-engine-2-dark-mode-autocomplete-list-02.css` | 88 |  | 161 | open |
| 107 | `parts/18-look/02-engine-2-dark-mode-autocomplete-list-03.css` | 76 |  | 150, 161 | open |
| 108 | `parts/18-look/02-engine-2-dark-mode-autocomplete-list-04.css` | 68 |  | 161 | open |
| 109 | `parts/18-look/02-engine-2-dark-mode-autocomplete-list.css` | 98 |  | 161 | open |
| 110 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table-02.css` | 64 |  | 60, 161 | open |
| 111 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table-03.css` | 95 |  | 159, 161 | open |
| 112 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table-04.css` | 101 |  | 161, 208 | open |
| 113 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table-05.css` | 12 |  |  | open |
| 114 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table.css` | 59 |  |  | open |
| 115 | `parts/18-look/04-engine-4-engine-alert-dark-mode-02.css` | 93 |  | 161 | open |
| 116 | `parts/18-look/04-engine-4-engine-alert-dark-mode-03.css` | 96 |  | 60, 161 | open |
| 117 | `parts/18-look/04-engine-4-engine-alert-dark-mode-04.css` | 46 |  | 159, 161 | open |
| 118 | `parts/18-look/04-engine-4-engine-alert-dark-mode.css` | 101 |  |  | open |
| 119 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-02.css` | 96 |  | 60 | open |
| 120 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-03.css` | 82 |  | 60, 159 | open |
| 121 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-04.css` | 100 |  | 27 | open |
| 122 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye.css` | 53 |  |  | open |
| 123 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-02.css` | 68 |  | 60, 159 | open |
| 124 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-03.css` | 68 |  | 60, 159 | open |
| 125 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-04.css` | 80 |  | 159, 161 | open |
| 126 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel.css` | 100 |  | 60, 161 | open |
| 127 | `parts/18-look/07-theme.js` | 12 |  | 149, 161 | open |
| 128 | `parts/18-look/08-league-picker.css` | 18 |  | 159 | open |
| 129 | `parts/18-look/09-auto-parlay-02.css` | 98 |  | 60, 161 | open |
| 130 | `parts/18-look/09-auto-parlay-03.css` | 100 |  | 161 | open |
| 131 | `parts/18-look/09-auto-parlay-04.css` | 74 |  | 60, 159, 161 | open |
| 132 | `parts/18-look/09-auto-parlay.css` | 88 |  | 60, 161 | open |
| 133 | `parts/18-look/10-learn-style.css` | 70 |  | 60, 159, 161 | open |
| 134 | `parts/18-look/11-settle-style.css` | 86 |  | 159, 161, 208 | open |
| 135 | `parts/18-look/12-phone-chrome-style.css` | 10 |  |  | open |
| 136 | `parts/18-look/13-bottom-gap-of-the-phone.js` | 26 | isStandalone, measureBottomGap, measureTopRed, toggleTop, all, init | 149, 150, 161 | open |
| 137 | `parts/18-look/14-copy-confirm.js` | 12 |  |  | open |
| 138 | `parts/18-look/15-tracker-fullscreen.css` | 30 |  | 161 | open |
| 139 | `parts/18-look/16-touch-area.css` | 27 |  | 149 | open |

## 20. Files that all six engines share

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 140 | `shared/brain-watch.js` | 36 | pull, rows, BRAIN_WATCH_CFG, engineBrain | 1, 54, 55, 141, 146, 147 | open |
| 141 | `shared/bz-formula.js` | 116 | fin, mean, sd, hold, lg, sg, runs, scores and 17 more | 22, 37, 51, 52, 202, 203, 222, 224, 225, 234 | open |
| 142 | `shared/data-quality.js` | 25 | make, count, pack, level, why, html, DataQuality | 21, 44, 61, 74, 93, 144, 145 | open |
| 143 | `shared/decided.js` | 65 | num, grade, sure, forget, again, wait, game, Decided | 21, 43, 49, 141, 144, 159 | open |
| 144 | `shared/edge-lab.js` | 150 | num, miss, pct, sgn, time, played, tally, clv and 30 more | 15, 23, 30, 44, 55, 93, 145, 147, 149, 161 | open |
| 145 | `shared/games-used.js` | 51 | day, last, apart, rest, playedSince, season, recent, label and 7 more | 6, 17, 18, 19, 31, 52, 65, 87, 88, 144 | open |
| 146 | `shared/learner-honest.js` | 22 | last, lines, html, brain, LearnerHonest | 55, 140, 141, 161 | open |
| 147 | `shared/line-watch.js` | 209 | hard, half, noWhole, judge, open, stand, text, firstOf and 31 more | 1, 4, 39, 44, 141, 144, 153, 159, 161, 208 | open |
| 148 | `shared/look.css` | 87 |  | 60, 159, 161 | open |
| 149 | `shared/look.js` | 253 | $, esc, get, put, chosen, phoneDark, isDark, mark and 42 more | 1, 14, 20, 74, 89, 94, 100, 144, 150, 151 | open |
| 150 | `shared/match-list.js` | 60 | games, head, loading, known, row, draw, settle, choose and 4 more | 3, 4, 7, 8, 14, 18, 20, 35, 46, 149 | open |
| 151 | `shared/match-open.js` | 64 | name, link, say, wait, open, choose, dayOf, start and 1 more | 44, 74, 84, 149 | open |
| 152 | `shared/one-rule.js` | 58 | num, need, count, form, agree, reach, hard, paint and 2 more | 86, 145, 153, 159 | open |
| 153 | `shared/phone-room.js` | 169 | open, rows, missing, noted, read, newest, mark, write and 11 more | 6, 19, 20, 34, 39, 40, 42, 43, 44, 147 | open |
| 154 | `shared/price-receipt.js` | 50 | num, price, text, has, book, scope, side, why and 12 more | 1, 22, 41, 42, 44, 66, 69, 89, 147, 188 | open |
| 155 | `shared/price-rule.js` | 30 | price, shut, least, stops, key, list, of, PriceRule | 15, 21, 42, 52, 61, 63, 76, 87, 141 | open |
| 156 | `shared/push-all.js` | 51 | get, put, bytes, pathOf, own, awake, note, ask and 4 more | 76, 97, 149 | open |
| 157 | `shared/raid.js` | 75 | watch, end, say, wait, run, each, fetch, __fetchLimit and 1 more | 43, 161 | open |
| 158 | `shared/slip-bangbet.js` | 76 | id, bare, lines, find, ask, pool, rowsForBook, keyOf and 2 more | 79, 144, 159, 161 | open |
| 159 | `shared/slip-book.js` | 159 | refused, no, say, why, noAnswer, keyOf, idOf, lineIn and 13 more | 6, 41, 50, 53, 74, 76, 79, 80, 147, 161 | open |
| 160 | `shared/slip-mix.js` | 54 | num, ev, allows, worth, pick, table, take, said and 5 more | 59, 72, 74, 75, 85, 141, 144, 149 | open |
| 161 | `shared/table-view.js` | 88 | shown, num, edge, hcp, team, hcpPick, side, margin and 15 more | 4, 14, 37, 44, 48, 81, 88, 90, 92, 94 | open |

## 21. Server: its other files

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 162 | `worker/book-lines.js` | 61 | sportyCopy, mainKey, market, joinLines, joinGames, TIE_MS, boxOf, group and 1 more | 163, 169, 170 | open |
| 163 | `worker/book-list.js` | 34 | withFair, eventOf, bookEvents, bookEvent, num, sportyOf, inList | 162, 169, 170, 185 | open |
| 164 | `worker/book-log.js` | 23 | bookEntry, bookNote, bookTell, KEEP, text | 165, 226 | open |
| 165 | `worker/book.js` | 59 | cleanSelections, bookReason, bookSelections, askSporty, bookingLookup, MAX_BOOK_SELECTIONS, gateRefusal | 164, 179, 185 | open |
| 166 | `worker/books-01.js` | 97 | keep, bangbetPrices, bangbetGames, superbetPrices, superbetGames, ask, nextGames, MIN and 14 more | 167, 168, 169, 170 | open |
| 167 | `worker/books-02.js` | 103 | round, store, booksMeta, booksNow, booksTick, booksLast, booksRead, booksHealth and 4 more | 166, 168, 169, 170 | open |
| 168 | `worker/books-03.js` | 29 | shadowPrice, shadowPrices, shadowTell | 166, 167, 169, 170 | open |
| 169 | `worker/books-sport.js` | 15 | OU, PREFIX, AHEAD_H, MARKETS, NAMES, SPORT_NAME, FULL, SUPER and 1 more | 162, 163, 166, 167, 168, 212 | open |
| 170 | `worker/books.js` | 5 |  | 162, 163, 166, 167, 168, 171, 181, 185, 214, 216 | open |
| 171 | `worker/bz-worker-01.js` | 101 | ownPagesOnly, ratingsRoute, BZ_LOCK, BZ_PUSH_CFG, BUILD, CORS, json, OWN_PAGE and 3 more | 170, 172, 173, 177, 178, 184, 185, 187, 190, 194 | open |
| 172 | `worker/bz-worker-02.js` | 21 | appMirrorRoute | 171, 173 | open |
| 173 | `worker/bz-worker.js` | 5 |  | 171, 172 | open |
| 174 | `worker/config-lab.js` | 14 | configLab, LAB, range, ruleName | 183 | open |
| 175 | `worker/engine-lock-01.js` | 26 | sha256Hex, hmacHex, sameHex, shortText, callerOf, soundCount, TTL_MS, enc and 1 more | 176, 177 | open |
| 176 | `worker/engine-lock-02.js` | 85 | createEngineLock, key, makeToken, valid, route, gate | 175, 177 | open |
| 177 | `worker/engine-lock.js` | 4 |  | 171, 175, 176 | open |
| 178 | `worker/espn.js` 🔒 | 226 | normTeam, teamNames, rowsOf, validFinal, espnJson, fetchDay, fetchWeek, mergeRows and 36 more | 171, 185, 195, 196, 197, 225 | open |
| 179 | `worker/gate.js` 🔒 | 180 | ownerOf, turnHolder, limitedAnswer, cleanState, gateMode, sbGate, gateStatus, _resetLocalGate and 20 more | 165, 185 | open |
| 180 | `worker/league-trust.js` | 73 | wilson, tally, leagueStats, evaluateLeagues, leaguePaused, LEAGUE_TRUST_RULES, R, r3 | 183 | open |
| 181 | `worker/learn-01.js` | 99 | cleanDq, cleanFinal, cleanLearnRow, learnPost, savedPredictions, playedLine, settleLearn, DAY and 6 more | 170, 182, 183, 184, 196, 197 | open |
| 182 | `worker/learn-02.js` | 102 | winScore, scoreAt, pairedGain, erfc, tuneOne, oneEach, playingVersion, tuneThresholds and 4 more | 181, 183, 184, 196, 197 | open |
| 183 | `worker/learn-03.js` | 30 | labRows, leagueTrustPass, leagueTrustGet, LAB_NAME | 174, 180, 181, 182, 184, 197 | open |
| 184 | `worker/learn.js` | 5 |  | 171, 181, 182, 183, 188 | open |
| 185 | `worker/legacy.js` 🔒 | 276 | leagueOfName, leagueOf, linesOnly, compactUpcoming, getText, putText, pageSizeFor, learnPageSize and 35 more | 163, 165, 170, 171, 178, 179, 197 | open |
| 186 | `worker/lines-sport.js` | 15 | PREFIX, BLOCKED, SPORTY, SIDED, ENDED, OLD | 187, 213, 214, 216, 222 | open |
| 187 | `worker/lines.js` | 21 | linesPage, linesBooks, JSON_TYPE, piece, whole, BOOK_SRC | 171, 186 | open |
| 188 | `worker/picks-01.js` | 99 | userOf, sbIdOf, cleanPick, movedOf, picksDelete, byHand, picksPost, DAY and 4 more | 154, 184, 189, 190, 196, 197 | open |
| 189 | `worker/picks-02.js` | 62 | picksGet, settlePicks, goneNow, newerPick, newestOf | 188, 190, 194, 196, 197 | open |
| 190 | `worker/picks.js` | 4 |  | 171, 188, 189 | open |
| 191 | `worker/push-01.js` | 89 | pushBucket, pushB64u, pushUnb64u, pushCat, pushHmac, pushLoad, pushChange, pushKeysOk and 11 more | 192, 193, 194 | open |
| 192 | `worker/push-02.js` | 77 | pushSendAll, pushSettledMessage, pushSettled, pushOut, pushRetry, pushCleanSub, pushRenew, PUSH_ICON and 1 more | 191, 193, 194 | open |
| 193 | `worker/push-03.js` | 42 | pushRoute, pushItemOf | 191, 192, 194 | open |
| 194 | `worker/push.js` | 5 |  | 171, 189, 191, 192, 193 | open |
| 195 | `worker/season.js` | 14 | seasonStep, KEY, LOOK_AWAKE | 171, 178, 197, 216 | open |
| 196 | `worker/settle.js` | 42 | actualOf, scoreOf, verdict, finalsLookup, BZ_MARKETS, MARKET_IDS, SIDES | 178, 181, 182, 188, 189, 222 | open |
| 197 | `worker/store.js` | 42 | hasStore, getJson, putJson, update, list, del, PREFIX | 171, 178, 181, 182, 183, 185, 188, 189, 195, 198 | open |
| 198 | `worker/supply.js` | 265 | parseMlbSchedule, parseMet, platoonOf, liveOf, budgetGate, budgetRefusal, budgetOk, fetchJsonBudgeted and 13 more | 171, 197 | open |
| 199 | `worker/usage.js` | 41 | readUsage, usageRoute, backgroundAllowed, USAGE_CACHE_S, FREE_DAILY, BACKGROUND_CAP | 171 | open |

## 22. App: service worker and small pages

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 200 | `sw-app.js` | 143 | mine, relPath, keyOf, timed, savedCopy, isHome, sameBytes, roomLeft and 15 more |  | open |

## 23. Jobs and tools that run on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 201 | `tools/audit.mjs` | 70 | files, links, paths, map, front, at, SUBJECTS, PATHS and 4 more | 205 | open |
| 202 | `tools/backtest-core.mjs` | 52 | linesOf, looks, trustFrom, replay, BOOKED, ok, newSum, HOLD and 8 more | 141, 203, 224, 225, 234 | open |
| 203 | `tools/backtest-job.mjs` | 15 | runBacktest, day, tidy | 141, 202, 223, 224, 230, 239 | open |
| 204 | `tools/brain-open.mjs` | 44 | ROOT, odd, store, me, key, ssh, there, closed and 1 more | 223, 240, 241 | open |
| 205 | `tools/build.mjs` | 38 | pieces, lost, where, ROOT, read, targets, bodyOf, build | 201, 239, 240, 241, 242, 243, 244, 245 | open |
| 206 | `tools/clock-jobs.mjs` | 4 | HOUR, JOBS | 207, 239 | open |
| 207 | `tools/clock.mjs` | 23 | late, main | 206, 241, 244 | open |
| 208 | `tools/engine-lock.client.js` | 173 | load, tok, save, clearTok, until, newer, open, css and 24 more | 1, 38, 47, 60, 76, 83, 100, 147, 149, 161 | open |
| 209 | `tools/ev-lab.mjs` | 62 | fairOf, bothPrices, measure, sum, lab, tellLab, LEVELS, BOOK_MARKS and 5 more | 222 | open |
| 210 | `tools/every-ten.mjs` | 19 | loop, EVERY_S, nextAt, run | 244 | open |
| 211 | `tools/honest-core.mjs` | 61 | honestAt, solve, walk, mean, score, report, table, RULE and 7 more | 222 | open |
| 212 | `tools/lines-check.mjs` | 39 | unpacked, gameOf, table, run, num, eventsIn | 169, 239 | open |
| 213 | `tools/lines-core-01.mjs` | 101 | sportyRow, sportyMarkets, packSporty, packBook, packScores, fairLine, look, turn and 12 more | 186, 214, 215 | open |
| 214 | `tools/lines-core-02.mjs` | 62 | loadDay, gameAt, addLines, foldPiece, coverage, pieceCount, countPiece, ENDED | 170, 186, 213, 215 | open |
| 215 | `tools/lines-core.mjs` | 4 |  | 213, 214, 216 | open |
| 216 | `tools/lines-job.mjs` | 56 | trouble, readScores, main, HOUR, scoreDays, asleep | 170, 186, 195, 197, 215, 217, 223, 239, 241 | open |
| 217 | `tools/lines-names.mjs` | 7 | sportyHealth | 197, 216 | open |
| 218 | `tools/lock-inputs.mjs` 🔒 | 30 | read, lockedFiles, unread, check, root, sha, skip |  | open |
| 219 | `tools/locked-notes.mjs` | 63 | check, markdown, ROOT, at, load, bare, bareOf | 238 | open |
| 220 | `tools/mlb-games.mjs` | 42 | ask, book, rowOf, season, BASE, sleep, outsOf | 225, 229, 230 | open |
| 221 | `tools/money-core.mjs` | 46 | priceAt, moneyOf, priceRule, readDays, MONEY_DAYS, BOOK_MARKS, dayOf, paidFor and 3 more | 222 | open |
| 222 | `tools/own-job.mjs` | 24 | betsOf, run, LEARN | 141, 170, 186, 196, 209, 211, 221, 223, 230, 239 | open |
| 223 | `tools/r2-store.mjs` | 26 | openStore | 203, 204, 216, 222, 225, 226, 228, 235 | open |
| 224 | `tools/ratings-core.mjs` | 84 | follow, learn, rows, walk, fit, solve, rate, DAY and 8 more | 141, 202, 203, 225, 234 | open |
| 225 | `tools/ratings-job.mjs` | 54 | openOf, lastGames, comingOf, lineupsOf, coming, rateNext, runRatings, beside and 3 more | 141, 178, 202, 220, 223, 224, 230, 239, 241 | open |
| 226 | `tools/room.mjs` | 25 | folderOf, folders, requests, run, DAY | 164, 223, 239 | open |
| 227 | `tools/run-end.js` | 25 | runFault, endRun, watchOwn, FEW | 236 | open |
| 228 | `tools/season-fill.mjs` | 9 | runFill | 223, 230, 239 | open |
| 229 | `tools/season-now.mjs` | 16 | look, HOUR, counts, near | 220, 241, 244 | open |
| 230 | `tools/season-store.mjs` | 21 | fillYear, allGames, SEASONS, yearsOf, month, wanted | 203, 220, 222, 225, 228, 234 | open |
| 231 | `tools/settings-core-01.mjs` | 101 | solve, fit, miss2, walk, row, sums, choose, holds and 17 more | 232, 233 | open |
| 232 | `tools/settings-core-02.mjs` | 61 | rules, prove, shut, addTo, tellSettings, tellChoice, tellProof, tellRules and 4 more | 231, 233 | open |
| 233 | `tools/settings-core.mjs` | 4 |  | 231, 232, 235 | open |
| 234 | `tools/settings-job.mjs` | 18 | bring, F, load, plan | 141, 202, 224, 230, 235, 239 | open |
| 235 | `tools/settings-run.mjs` | 24 | thread, main | 223, 233, 234 | open |
| 236 | `tools/shadow-run.js` | 121 | dryOf, serve, http, numberOf, ROOT, HORIZON_H, untilOf, TYPES and 3 more | 227, 244 | open |
| 237 | `tools/slate-report.mjs` | 35 | reasonOf, summary, tell, FAULT, day, list | 244 | open |
| 238 | `tools/split-text.mjs` | 26 | readSplit, ROOT | 219 | open |

## 24. Timers on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 239 | `.github/workflows/backtest.yml` | 72 |  | 203, 205, 206, 212, 216, 222, 225, 226, 228, 234 | open |
| 240 | `.github/workflows/brain.yml` | 34 |  | 204, 205 | open |
| 241 | `.github/workflows/clock.yml` | 97 |  | 204, 205, 207, 216, 225, 229 | open |
| 242 | `.github/workflows/deploy-bz-worker.yml` | 160 |  | 205 | open |
| 243 | `.github/workflows/locked-inputs.yml` | 19 |  | 205 | open |
| 244 | `.github/workflows/shadow-run.yml` | 113 |  | 205, 207, 210, 229, 236, 237 | open |
| 245 | `.github/workflows/tests.yml` | 203 |  | 205 | open |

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
