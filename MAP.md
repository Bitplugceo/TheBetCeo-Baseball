# Map of this engine

Written by `node tools/audit.mjs --write`. Do not change it by hand.

The audit goes from number 1 to the last number. A file is finished after two clean audits in a row. When the file is changed, it opens again by itself.

241 files, 0 finished.

- **Works with**: the numbers of the files it shares names with, the closest first. Look at them when a fault leaves the file.
- 🔒: it holds a LOCKED INPUT part, which is changed only when the owner asks for it.

The big files `index.html` are joined from the parts by `node tools/build.mjs`; they are not in this list.

## 01. Start of the page: first safety, addresses, storage, buttons

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1 | `parts/ORDER-index.html` | 339 | #time-limit-v1, #phone-room-v1, #bz-formula-v1, #bz-ratings-v1, #line-watch-v1, #slip-book-v1, #engine-one-rule-v1, #look-css and 28 more | 10, 24, 53, 62, 75, 139, 140, 146, 148, 204 | open |
| 2 | `parts/01-start/01-boot-errors-02.js` | 24 |  | 3, 35 | open |
| 3 | `parts/01-start/01-boot-errors.js` | 95 | spawnFatalTerminal, __betceoWatchdogError, __betceoWatchdogRejection, whenLoaded, __BETCEO_WATCHDOG_LOADED, __BETCEO_ENGINE_BOOT_SEEN, __BETCEO_FATAL_SHOWN, fetch | 2, 92, 149, 159 | open |
| 4 | `parts/01-start/02-boot.js` | 85 | bzSyncBodyScrollLock, closeTrackerExportChooser, boot, __bzOpenTracker, triggerTrackerMilitaryRaid, __BETCEO_ENGINE_BOOT_SEEN, TT | 14, 20, 34, 39, 40, 41, 44, 92, 93, 159 | open |
| 5 | `parts/01-start/03-on-click.js` | 14 |  | 54 | open |
| 6 | `parts/01-start/04-one-rule-last5.js` | 59 | num, need, count, form, agree, reach, hard, paint and 2 more | 85, 144, 152, 157 | open |

## 03. Leagues and teams

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 7 | `parts/03-leagues-and-teams/01-league-picker.js` | 64 | init, opts, letterOf, label, render, measure, jump, open and 4 more | 148, 149 | open |

## 04. Where games, results and statistics come from

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 8 | `parts/04-data-sources/01-fetch-stats.js` 🔒 | 49 | fetchStats | 4, 14, 17, 20, 34, 35, 51, 75, 92, 146 | open |

## 05. Games of the day and betting lines

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 9 | `parts/05-games-and-lines/01-fetch-json-02.js` 🔒 | 30 | bzTimestampMs, bzUpcomingFixture, bzSportyPrematchStatus | 12, 13, 24, 60, 65, 66, 68, 146 | open |
| 10 | `parts/05-games-and-lines/01-fetch-json.js` 🔒 | 81 | fetchJson, bzUsageFmt, bzUsageBadgeHtml, bzUsageRefresh, bzAddSportyId, bzSportyIdCandidates, bzSportyBookEventRef, _cache and 4 more | 1, 12, 13, 14, 17, 19, 40, 48, 92, 93 | open |
| 11 | `parts/05-games-and-lines/02-same-team-names.js` 🔒 | 36 | bzTokenEditDistanceOne, bzVerifiedSamePlayer | 34, 68 | open |
| 12 | `parts/05-games-and-lines/03-fetch-verified-prematch-event-02.js` 🔒 | 80 | bzFixtureFromEvent, bzSportyListRows, bzVerifiedEventFromRawListMarkets, bzVerifiedEventFromFixtureSnapshot, bzLineBookable, bzBucket, BZ_HIST_TTL_MS | 9, 10, 13, 14, 15, 17, 24, 34, 66, 68 | open |
| 13 | `parts/05-games-and-lines/03-fetch-verified-prematch-event.js` 🔒 | 101 | bzSportyParticipants, bzSportyParticipantIds, bzFetchVerifiedPrematchEvent | 9, 10, 12, 16, 24, 66, 68, 70, 74, 81 | open |
| 14 | `parts/05-games-and-lines/04-load-fixtures.js` 🔒 | 93 | bzFreshRestore, clearInputs, onLeagueChange, watDayBounds, loadFixtures, onFixtureSelect, BZ_LINE_IDS, BZ_H2H_IDS and 3 more | 4, 8, 10, 12, 16, 20, 34, 92, 148, 159 | open |
| 15 | `parts/05-games-and-lines/05-pick-main-line.js` 🔒 | 74 | bzOutcomeActive, bzIsQuarterLine, bzOutcomeSide, bzSpecLine, pickMainLine, bzLinesFromMarkets, bzFairSig, bzLineBoxValue and 4 more | 12, 14, 16, 21, 22, 23, 34, 35, 39, 92 | open |
| 16 | `parts/05-games-and-lines/06-fetch-lines.js` 🔒 | 39 | bzListYoung, fetchLines, bzShowLines, BZ_LIST_YOUNG_MS | 4, 13, 14, 15, 22, 24, 34, 66, 92, 146 | open |

## 06. Last matches (form) and head to head

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 17 | `parts/06-form-and-meetings/01-meeting-row.js` 🔒 | 61 | bzFetchHistory, bzTeamGames, bzMeetingRow, bzFetchH2H, bzLoadMatchData | 8, 10, 12, 19, 68, 75, 92, 144, 148 | open |
| 18 | `parts/06-form-and-meetings/02-the-same-reading-as-the-engine.js` | 43 | parseCount, badCount, updateLabels, updateAll, bzUpdateSampleCountLabels | 24, 51, 144, 148, 149 | open |

## 08. The engine: the numbers behind a prediction

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 19 | `parts/08-engine/01-ratings.js` | 63 | bzRatingsInstall, pull, ready, later, take, fresh, row, find and 6 more | 10, 17, 21, 35, 36, 50, 51, 53, 70, 140 | open |
| 20 | `parts/08-engine/02-request-run.js` | 61 | bzHomeEligible, bzOnlyShown, bzShowPredicted, bzRunPressed, bzRequestRun, relabel, bzBoundNames, bzInvalidateMatchup and 6 more | 4, 8, 14, 34, 35, 36, 39, 51, 92, 148 | open |
| 21 | `parts/08-engine/03-predict-legs-02.js` | 48 | bzPredictLegs | 15, 19, 22, 23, 24, 27, 50, 52, 70, 92 | open |
| 22 | `parts/08-engine/03-predict-legs.js` 🔒 | 88 | effectiveEdge, bzEdgeText, bzProjText, bzGradeOf, evaluate, bzExpectedOpenTotalMarketIssues, bzRunBlockReason, bzRefreshLinesBeside and 5 more | 14, 15, 16, 21, 35, 38, 50, 51, 92, 140 | open |
| 23 | `parts/08-engine/04-sportybet-first.js` | 81 | catalogue, catalogueFromOwnIds, filterRows, guard, BZ_SPORTY_FIRST | 15, 21, 24, 35, 68, 70, 75, 92, 143, 146 | open |
| 24 | `parts/08-engine/05-bz-batch1.js` | 68 | catalogueFirst, freshness, verified, pushEv, alternateBest, applyRow, BZBatch1 | 1, 9, 12, 13, 16, 18, 21, 22, 23, 35 | open |
| 25 | `parts/08-engine/06-bz-batch2.js` | 53 | hash, evidenceRow, closingSlots, drift, settle, BZBatch2 | 86, 143, 159 | open |
| 26 | `parts/08-engine/07-bz-batch3.js` | 62 | interval, devig, fitCalibration, calibrate, evMargin, applyRow, BZBatch3 | 21, 27, 28, 29, 143, 159 | open |
| 27 | `parts/08-engine/08-bz-batch4.js` | 53 | context, budgetGuard, applyRow, BZBatch4 | 21, 26, 87, 120 | open |
| 28 | `parts/08-engine/09-bz-batch5.js` | 54 | registry, applyLearner, demoteJudge, brainProof, monitor, parlayJoint, BZBatch5 | 26, 140, 143 | open |
| 29 | `parts/08-engine/10-bz-batch6.js` | 31 | clv, calibrationProducer, supply, BZBatch6 | 26, 86, 143, 159 | open |

## 09. Predict page: from the numbers to the pick

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 30 | `parts/09-predict/01-page-league-section-02.html` | 63 | #marketSection, #mAutoTag, #marketAutoStatus, #marketCoreGrid, #ftMarketCell, #ftMarketLabel, #ftMarket, #h1MarketCell and 37 more | 144, 159 | open |
| 31 | `parts/09-predict/01-page-league-section.html` | 72 | #leagueSection, #leagueSelect, #fixtureSection, #fixtureToolbar, #fixturesTodayBtn, #fixturesTomorrowBtn, #fixtureSelectLabel, #fixtureSelect and 8 more | 159 | open |
| 32 | `parts/09-predict/02-page-h2h-1-h-section-02.html` | 66 | #trackerModal, #trackerHeadTitle, #trackerStatusLabel, #trackerAutoParlayBtn, #trackerMilitaryRaidBtn, #trackerConfigBtn, #trackerCopyDataBtn, #engineHealthBatteryWrap and 4 more |  | open |
| 33 | `parts/09-predict/02-page-h2h-1-h-section.html` | 67 | #useFTH2HLabel, #aFTH2H, #useFTH2HAllowedLabel, #bFTH2H, #h2h1HSection, #use1HH2HLabel, #a1HH2H, #use1HH2HAllowedLabel and 5 more | 148, 152, 159 | open |
| 34 | `parts/09-predict/03-make-sections-collapsible.js` | 57 | normName, bzTok, bzFoldTok, statsSig, wilson, setVal, setTag, fmtDT and 15 more | 4, 8, 14, 15, 16, 20, 35, 39, 40, 92 | open |
| 35 | `parts/09-predict/04-run-engine.js` | 69 | runEngine, bzH2HFromInputs, __bzLastModel, __bzHeld, bzRatingsCame | 2, 4, 8, 15, 20, 22, 23, 34, 50, 92 | open |
| 36 | `parts/09-predict/05-render-rows.js` | 67 | explainDetails, bzLockHistory, bzLockOldChoose, bzLockRankChoose, renderRows, g_tracker | 4, 19, 20, 22, 40, 50, 85, 92, 140, 159 | open |

## 10. Tracked Picks page

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 37 | `parts/10-tracked-picks/01-page-tracker-analytics-panel.html` | 100 | #trackedPicksWrap, #trackerAnalyticsPanel, #trackerEmpty, #trackedPicksTable, #trackedPicksBody, #trackerDeleteConfirm, #trackerDeleteConfirmText, #trackerDeleteCancelBtn and 21 more | 159, 204 | open |
| 38 | `parts/10-tracked-picks/02-one-pick-02.js` | 49 | bzOnePick | 22, 36, 39, 40, 43, 50, 51, 52, 92, 146 | open |
| 39 | `parts/10-tracked-picks/02-one-pick.js` | 59 | bzMainLineOnly, trackerParse, trackerJoinUnread, trackerLoad, bzEventTimeMs, archiveOldTrackedPicks, trackerSave, watDayKey and 4 more | 4, 34, 40, 41, 42, 43, 44, 68, 87, 92 | open |
| 40 | `parts/10-tracked-picks/03-track-picks.js` | 57 | trackPicks, bzPickFingerprint, bzAckSyncedPicks, bzDelOut, bzSendDeleted, bzNoteDeleted, bzScheduleSyncRetry, syncPicksToWorker and 5 more | 4, 10, 34, 36, 38, 39, 41, 42, 43, 92 | open |
| 41 | `parts/10-tracked-picks/04-pull-worker-picks-02.js` | 31 | pullWorkerPicks, __bzPullFailed | 4, 10, 34, 36, 39, 40, 42, 43, 48, 92 | open |
| 42 | `parts/10-tracked-picks/04-pull-worker-picks.js` | 87 | scheduleLiveClockPoll, pollLiveGameClocks, bzLivePull, bzLiveRow, bzLiveBlockHtml, raidLog, bzReconcileBuckets, bzPurgeZombieKeys and 1 more | 4, 10, 36, 39, 40, 41, 43, 47, 48, 92 | open |
| 43 | `parts/10-tracked-picks/05-render-tracker.js` | 86 | bzRestorePicks, bzResolveRenderedPick, renderTracker, g_trackerRendered, __bzAutoFilter, __trackerRenderLimit | 4, 39, 40, 41, 42, 54, 92, 93, 143, 159 | open |
| 44 | `parts/10-tracked-picks/06-tracker-text.js` | 34 | trackerText, copyText, saveTrackerTextFile, openTrackerExportChooser, g_scrollLockY | 4, 36, 39, 49, 82, 92 | open |
| 45 | `parts/10-tracked-picks/07-tracker-fullscreen-02.js` | 48 | check, consider, queue, install, __v4Fullscreen | 46, 148, 149 | open |
| 46 | `parts/10-tracked-picks/07-tracker-fullscreen.js` | 101 | cs, alphaOf, isOpenStyle, stillOpen, sheetOf, opaque, isFullOverlay, lockedY and 11 more | 45, 148, 204 | open |

## 11. Settling picks: win, loss, push

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 47 | `parts/11-settle-picks/01-actual-of.js` | 32 | bzActualOf, bzScoreOf, bzResultText, settlePick, bzScoreOk | 41, 42, 43, 48, 87, 92, 159 | open |
| 48 | `parts/11-settle-picks/02-auto-settle.js` | 91 | bzResultStatusForActual, bzCountNow, bzSettleLive, bzFinalizeEarly, bzVoid, autoSettle, bzOnNow, g_bzSettleConflictSeen and 4 more | 4, 10, 36, 39, 41, 42, 43, 47, 92, 142 | open |
| 49 | `parts/11-settle-picks/03-open-manual-settle.js` | 34 | openManualSettle, reportText | 4, 34, 36, 39, 40, 43, 44, 48, 92, 140 | open |

## 12. Learner

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 50 | `parts/12-learner/01-take-thresholds.js` | 47 | noPlay, readTeam, computeModel, bzShutWhy, bzSoon, bzTakeThresholds, loadWorkerThresholds, BZ_MODEL_VERSION and 6 more | 4, 21, 22, 35, 36, 51, 52, 53, 54, 92 | open |
| 51 | `parts/12-learner/02-saved-rows-for.js` | 90 | bzEdgeBase, bzLearnLoad, bzLearnRecord, bzSavedMap, bzNewestSaved, bzDqOf, bzSavedPut, pullSavedPredictions and 6 more | 4, 20, 22, 38, 50, 52, 61, 92, 140, 144 | open |
| 52 | `parts/12-learner/03-league-trust-html.js` | 89 | bzFinalOf, loadLeagueTrust, bzTrustReady, bzHoldOver, bzTrustCame, bzLeaguePausedWhy, bzLeaguePauseGate, configLabHtml and 8 more | 4, 10, 21, 22, 34, 35, 50, 51, 54, 92 | open |
| 53 | `parts/12-learner/04-config-html.js` | 36 | configText, changeLogHtml, brainHtml, ownGamesHtml, configHtml, BZ_MK_NAME, openEngineErrorDebug | 1, 4, 19, 22, 50, 54, 87, 92, 139, 140 | open |
| 54 | `parts/12-learner/05-config-page-html.js` | 82 | debugHtml, healthHtml, bzLearnRefresh, configPageHtml, g_bzLearn | 5, 10, 43, 50, 52, 53, 92, 93, 140, 143 | open |

## 14. Auto Parlay

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 55 | `parts/14-auto-parlay/01-page-ap-modal-02.html` | 51 | #apMultiPanel, #apMultiTitle, #apMultiX, #apMultiLbl, #apMultiMinus, #apMultiN, #apMultiPlus, #apMultiGo and 23 more | 59 | open |
| 56 | `parts/14-auto-parlay/01-page-ap-modal.html` | 85 | #apModal, #apHead, #apClose, #apToolbar, #apLegsMinus, #apLegs, #apLegsPlus, #apDayWrap and 21 more | 140 | open |
| 57 | `parts/14-auto-parlay/02-load-02.js` | 64 | idbPut, idbGet, idbFlush, save, hydrateFromIdb, gradeRank, abGrade, autoBookOk and 5 more | 58, 60, 61, 62, 63, 66, 69, 70, 83, 92 | open |
| 58 | `parts/14-auto-parlay/02-load.js` | 92 | $, sleep, esc, fin, clampInt, withTimeout, dayKeyOf, keyToOffset and 11 more | 57, 63, 64, 72, 73, 75, 76, 78, 81, 84 | open |
| 59 | `parts/14-auto-parlay/03-draw-leagues-all-02.js` | 79 | drawLeaguesAll, leagueLabel, discoveryCoverageWarning, apToDay, byName, letter | 10, 42, 55, 58, 60, 61, 62, 63, 65, 90 | open |
| 60 | `parts/14-auto-parlay/03-draw-leagues-all.js` | 94 | candFromPick, bestOfGame, dirOfCand, leagueTier, candKey, pickLabel, marketLabel, fmtPct and 10 more | 9, 57, 59, 63, 65, 74, 76, 82, 83, 92 | open |
| 61 | `parts/14-auto-parlay/04-discover-02.js` | 62 | bzSavedAtOf, bzTrackedResult, bzLinesOfState, bzSavedResult, apWaitAgain, predictOne | 36, 51, 57, 58, 59, 60, 62, 63, 64, 92 | open |
| 62 | `parts/14-auto-parlay/04-discover.js` | 80 | discover, bzDiagnostic, setErr, bzPaidAt, bzBookAt, bzPublishLegs | 1, 57, 58, 59, 61, 63, 64, 66, 68, 72 | open |
| 63 | `parts/14-auto-parlay/05-predict-one-now-02.js` 🔒 | 72 | fillReady, fillSoon, normGrade, candidateKey, edgePct, h2hPass, bzSelectLock, pruneAutoMarketCache and 9 more | 57, 58, 60, 61, 64, 65, 66, 70, 83, 92 | open |
| 64 | `parts/14-auto-parlay/05-predict-one-now.js` | 81 | predictOneNow, fillTurn | 24, 58, 60, 61, 62, 63, 66, 69, 70, 90 | open |
| 65 | `parts/14-auto-parlay/06-scan-day-02.js` | 98 | scanDay, lane, marketLane, seedAvailableGames, __bzScanOrder | 9, 24, 58, 59, 60, 63, 66, 68, 70, 92 | open |
| 66 | `parts/14-auto-parlay/06-scan-day.js` | 85 | startAutoMarketPreflight, takeAutoMarketPreflight, prefetchAutoMarketsAhead, autoTotalMarketStatus, filterTotalMarketFixtures, lane, __bzMarketOrder | 9, 12, 13, 15, 16, 57, 63, 64, 70, 92 | open |
| 67 | `parts/14-auto-parlay/07-track-it-02.js` | 26 | bzH2HEvidence, bzH2HGateReason, bzFormEvidence | 68, 70, 85, 92, 159 | open |
| 68 | `parts/14-auto-parlay/07-track-it.js` 🔒 | 96 | bzLeaguesForDay, fetchFixtures, bzSamePlayer, bzMatchIdentity, getLines, histFor, guard, trackIt and 2 more | 9, 10, 11, 12, 13, 14, 39, 67, 70, 92 | open |
| 69 | `parts/14-auto-parlay/08-predict-core-02.js` | 55 | bzFreshBookPick, pendingFor, scopeGames, acquireWake, releaseWake, sigOfData, sigChanged, _wakeTurn and 1 more | 15, 57, 58, 63, 64, 66, 70, 72, 74, 83 | open |
| 70 | `parts/14-auto-parlay/08-predict-core.js` 🔒 | 95 | bzDecideLeg, bzPredictCore, bzAvail, bzMarketLines, autoAvailableMarketLabel, bzSameBookSelection, __bzEngineBridge | 13, 21, 23, 63, 64, 66, 67, 68, 75, 92 | open |
| 71 | `parts/14-auto-parlay/09-render-02.js` | 80 | render, markSeg | 58, 59, 74, 76, 146, 158 | open |
| 72 | `parts/14-auto-parlay/09-render.js` | 99 | recheckSaved, lane, runLoop, pauseRun, counts | 51, 58, 59, 61, 62, 68, 69, 81, 83, 84 | open |
| 73 | `parts/14-auto-parlay/10-render-all-games-02.js` | 83 | availableMarketRows, isLocked, row, makeSlipSnapshot | 15, 58, 59, 60, 70, 74, 76, 78, 92, 148 | open |
| 74 | `parts/14-auto-parlay/10-render-all-games.js` | 81 | lineOf, renderAllGames, _moved, candidates, addCandidate | 12, 13, 24, 58, 60, 63, 69, 71, 73, 92 | open |
| 75 | `parts/14-auto-parlay/11-render-book-02.js` | 61 | preflightLegs, poolMap, worker, bzPriceNow, bzBookRows, bzOwnSide, validateLegs, bookSafe | 1, 8, 58, 70, 76, 78, 79, 82, 83, 157 | open |
| 76 | `parts/14-auto-parlay/11-render-book.js` | 91 | slipSnapshotKey, slipSel, renderBook, bzParlayGroupCounts, slipStats, parlayText, bookBaseUrl, legName and 6 more | 58, 59, 60, 73, 75, 77, 78, 80, 82, 83 | open |
| 77 | `parts/14-auto-parlay/12-book-slip-now-02.js` | 36 | bkAdd, bkReset, openGames, renderBookings, RND | 59, 76, 78, 80, 82, 159 | open |
| 78 | `parts/14-auto-parlay/12-book-slip-now.js` | 101 | postBook, sortByKickoff, splitIsCorrect, legLine, bindCopyBox, bookSlip, bookSlipNow, bkLoad and 6 more | 58, 60, 63, 75, 76, 77, 79, 80, 82, 157 | open |
| 79 | `parts/14-auto-parlay/13-run-split-02.js` | 31 | runSplit | 58, 74, 75, 76, 78, 80, 82, 146, 157 | open |
| 80 | `parts/14-auto-parlay/13-run-split.js` | 84 | rndLoad, rndSave, rndReset, multiKey, multiN, askGone, setMultiN, updateMultiHint and 10 more | 59, 73, 74, 75, 76, 77, 78, 79, 82, 159 | open |
| 81 | `parts/14-auto-parlay/14-run-random-02.js` | 52 | apIntentSet, apIntentClear, apIntentGet, apAutoResume, apAutoResumeSoon, apAskNotifyOnce, BZ_AP_INTENT_MAX_MS, BZ_AP_NOTIFY_ASKED_KEY | 13, 52, 58, 61, 62, 63, 72, 82, 83, 84 | open |
| 82 | `parts/14-auto-parlay/14-run-random.js` | 101 | runRandom, bindMulti, copyText, fallback, availableMap, openLeagues, closeLeagues, drawLeagues and 2 more | 10, 44, 51, 60, 75, 76, 77, 78, 80, 83 | open |
| 83 | `parts/14-auto-parlay/15-bind-02.js` | 88 | bindLeagueAZ, jump, go, init, TTAutoParlay, TTAP | 57, 60, 63, 69, 72, 75, 76, 81, 82, 84 | open |
| 84 | `parts/14-auto-parlay/15-bind.js` | 92 | apNotifyDone, openPanel, closePanel, clearAll, forgetAll, bind, setLegs, setDay and 2 more | 43, 58, 60, 63, 72, 81, 82, 83, 99, 148 | open |
| 85 | `parts/14-auto-parlay/16-lock-rank-02.js` | 46 | decide, choose, describe, LockRankV1 | 6, 36, 51, 67, 70, 86, 148, 151 | open |
| 86 | `parts/14-auto-parlay/16-lock-rank.js` | 101 | gradeRank, outcome, prob, newStats, slot, addRow, buildStats, score and 4 more | 25, 29, 62, 85, 140, 143, 144, 148, 154 | open |

## 15. Results by match and reports

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 87 | `parts/15-results-and-reports/01-report-html.js` | 52 | reportHtml, _sevClass | 27, 34, 39, 43, 47, 50, 53, 92, 93, 159 | open |
| 88 | `parts/15-results-and-reports/02-results-by-match-1-02.js` | 53 | allRows, oneEach, build, put, render | 59, 89, 90, 148, 153, 159 | open |
| 89 | `parts/15-results-and-reports/02-results-by-match-1-03.js` | 53 | save, open, close, addButton, __rvRepaint, ResultsView, installResultsView | 4, 59, 88, 90, 91, 148, 159 | open |
| 90 | `parts/15-results-and-reports/02-results-by-match-1.js` | 56 | gradeScore, winOf, cmpPick, dayKey, dayLabel, badge, install | 58, 59, 62, 64, 65, 69, 88, 89, 140, 148 | open |
| 91 | `parts/15-results-and-reports/03-results-by-match-2.js` | 39 | actualText, winPct, rows | 36, 43, 48, 54, 59, 87, 89, 92, 93, 159 | open |

## 16. Debug

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 92 | `parts/16-debug/01-engine-debug.js` 🔒 | 99 | isFiniteVal, bzIsHcp, bzIsWin, bzSided, bzHcpText, bzLineText, bzTableText, bzPickText and 42 more | 4, 15, 22, 35, 39, 40, 43, 50, 51, 54 | open |
| 93 | `parts/16-debug/02-debug-panel.js` | 71 | log, clear, toggleFilter, copy, _render, open, close, syncTrackerModalView and 19 more | 4, 10, 36, 43, 54, 59, 83, 87, 148, 159 | open |

## 17. Phone app: messages, storage, refresh, cloud copy

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 94 | `parts/17-phone-app/01-refresh-fab.js` | 94 | clamp, vw, vh, place, saved, save, wait, refreshToNewest and 2 more | 149, 152, 159 | open |
| 95 | `parts/17-phone-app/02-app-notify-02.js` | 31 | appNotifyPanel | 93, 96, 143, 148, 159 | open |
| 96 | `parts/17-phone-app/02-app-notify.js` | 101 | cfg, saveCfg, txt, perm, swReg, show, api, keyBytes and 13 more | 36, 60, 75, 95, 146, 155, 157 | open |
| 97 | `parts/17-phone-app/03-app-fullbleed.js` | 32 | solid, bgOf, overlayAt, check, soon, start | 149 | open |
| 98 | `parts/17-phone-app/04-refresh-on-open-02.js` | 15 | __refreshOnOpen | 99 | open |
| 99 | `parts/17-phone-app/04-refresh-on-open.js` | 101 | touched, busy, held, offer, typing, reloadOnce, askWorker, check | 58, 84, 98, 146, 148, 152, 204 | open |

## 18. Look: colours, sizes, places

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 100 | `parts/18-look/01-engine-1-ffffff-dark-mode-02.css` | 86 |  | 159 | open |
| 101 | `parts/18-look/01-engine-1-ffffff-dark-mode-03.css` | 71 |  | 59, 159 | open |
| 102 | `parts/18-look/01-engine-1-ffffff-dark-mode-04.css` | 101 |  | 59, 159 | open |
| 103 | `parts/18-look/01-engine-1-ffffff-dark-mode-05.css` | 6 |  | 159 | open |
| 104 | `parts/18-look/01-engine-1-ffffff-dark-mode.css` | 65 |  | 159 | open |
| 105 | `parts/18-look/02-engine-2-dark-mode-autocomplete-list-02.css` | 88 |  | 159 | open |
| 106 | `parts/18-look/02-engine-2-dark-mode-autocomplete-list-03.css` | 76 |  | 149, 159 | open |
| 107 | `parts/18-look/02-engine-2-dark-mode-autocomplete-list-04.css` | 68 |  | 159 | open |
| 108 | `parts/18-look/02-engine-2-dark-mode-autocomplete-list.css` | 98 |  | 159 | open |
| 109 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table-02.css` | 64 |  | 59, 159 | open |
| 110 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table-03.css` | 95 |  | 157, 159 | open |
| 111 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table-04.css` | 101 |  | 159, 204 | open |
| 112 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table-05.css` | 12 |  |  | open |
| 113 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table.css` | 59 |  |  | open |
| 114 | `parts/18-look/04-engine-4-engine-alert-dark-mode-02.css` | 93 |  | 159 | open |
| 115 | `parts/18-look/04-engine-4-engine-alert-dark-mode-03.css` | 96 |  | 59, 159 | open |
| 116 | `parts/18-look/04-engine-4-engine-alert-dark-mode-04.css` | 46 |  | 157, 159 | open |
| 117 | `parts/18-look/04-engine-4-engine-alert-dark-mode.css` | 101 |  |  | open |
| 118 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-02.css` | 96 |  | 59 | open |
| 119 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-03.css` | 82 |  | 59, 157 | open |
| 120 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-04.css` | 100 |  | 27 | open |
| 121 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye.css` | 53 |  |  | open |
| 122 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-02.css` | 68 |  | 59, 157 | open |
| 123 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-03.css` | 68 |  | 59, 157 | open |
| 124 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-04.css` | 80 |  | 157, 159 | open |
| 125 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel.css` | 100 |  | 59, 159 | open |
| 126 | `parts/18-look/07-theme.js` | 12 |  | 148, 159 | open |
| 127 | `parts/18-look/08-league-picker.css` | 18 |  | 157 | open |
| 128 | `parts/18-look/09-auto-parlay-02.css` | 98 |  | 59, 159 | open |
| 129 | `parts/18-look/09-auto-parlay-03.css` | 100 |  | 159 | open |
| 130 | `parts/18-look/09-auto-parlay-04.css` | 74 |  | 59, 157, 159 | open |
| 131 | `parts/18-look/09-auto-parlay.css` | 88 |  | 59, 159 | open |
| 132 | `parts/18-look/10-learn-style.css` | 70 |  | 59, 157, 159 | open |
| 133 | `parts/18-look/11-settle-style.css` | 86 |  | 157, 159, 204 | open |
| 134 | `parts/18-look/12-phone-chrome-style.css` | 10 |  |  | open |
| 135 | `parts/18-look/13-bottom-gap-of-the-phone.js` | 26 | isStandalone, measureBottomGap, measureTopRed, toggleTop, all, init | 148, 149, 159 | open |
| 136 | `parts/18-look/14-copy-confirm.js` | 12 |  |  | open |
| 137 | `parts/18-look/15-tracker-fullscreen.css` | 30 |  | 159 | open |
| 138 | `parts/18-look/16-touch-area.css` | 27 |  | 148 | open |

## 20. Files that all six engines share

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 139 | `shared/brain-watch.js` | 36 | pull, rows, BRAIN_WATCH_CFG, engineBrain | 1, 53, 54, 140, 145, 146 | open |
| 140 | `shared/bz-formula.js` | 116 | fin, mean, sd, hold, lg, sg, runs, scores and 17 more | 22, 36, 50, 51, 198, 199, 218, 220, 221, 230 | open |
| 141 | `shared/data-quality.js` | 25 | make, count, pack, level, why, html, DataQuality | 21, 43, 60, 73, 92, 143, 144 | open |
| 142 | `shared/decided.js` | 65 | num, grade, sure, forget, again, wait, game, Decided | 42, 48, 140, 143, 157 | open |
| 143 | `shared/edge-lab.js` | 150 | num, miss, pct, sgn, time, played, tally, clv and 30 more | 15, 22, 23, 43, 54, 92, 144, 146, 148, 159 | open |
| 144 | `shared/games-used.js` | 51 | day, last, apart, rest, playedSince, season, recent, label and 7 more | 6, 17, 18, 19, 30, 51, 64, 86, 87, 143 | open |
| 145 | `shared/learner-honest.js` | 22 | last, lines, html, brain, LearnerHonest | 54, 139, 140, 159 | open |
| 146 | `shared/line-watch.js` | 209 | hard, half, noWhole, judge, open, stand, text, firstOf and 31 more | 1, 4, 38, 43, 140, 143, 152, 157, 159, 204 | open |
| 147 | `shared/look.css` | 87 |  | 59, 157, 159 | open |
| 148 | `shared/look.js` | 253 | $, esc, get, put, chosen, phoneDark, isDark, mark and 42 more | 1, 14, 20, 73, 88, 93, 99, 143, 149, 150 | open |
| 149 | `shared/match-list.js` | 60 | games, head, loading, known, row, draw, settle, choose and 4 more | 3, 4, 7, 8, 14, 18, 20, 34, 45, 148 | open |
| 150 | `shared/match-open.js` | 64 | name, link, say, wait, open, choose, dayOf, start and 1 more | 43, 73, 83, 148 | open |
| 151 | `shared/one-rule.js` | 58 | num, need, count, form, agree, reach, hard, paint and 2 more | 85, 144, 152, 157 | open |
| 152 | `shared/phone-room.js` | 169 | open, rows, missing, noted, read, newest, mark, write and 11 more | 6, 19, 20, 33, 38, 39, 41, 42, 43, 146 | open |
| 153 | `shared/price-receipt.js` | 50 | num, price, text, has, book, scope, side, why and 12 more | 1, 22, 40, 41, 43, 65, 68, 88, 146, 185 | open |
| 154 | `shared/price-rule.js` | 30 | price, shut, least, stops, key, list, of, PriceRule | 15, 21, 41, 51, 60, 62, 75, 86, 140 | open |
| 155 | `shared/push-all.js` | 51 | get, put, bytes, pathOf, own, awake, note, ask and 4 more | 75, 96, 148 | open |
| 156 | `shared/raid.js` | 75 | watch, end, say, wait, run, each, fetch, __fetchLimit and 1 more | 42, 159 | open |
| 157 | `shared/slip-book.js` | 159 | refused, no, say, why, noAnswer, keyOf, idOf, lineIn and 13 more | 6, 40, 49, 52, 73, 75, 78, 79, 146, 159 | open |
| 158 | `shared/slip-mix.js` | 54 | num, ev, allows, worth, pick, table, take, said and 5 more | 58, 71, 73, 74, 84, 140, 143, 148 | open |
| 159 | `shared/table-view.js` | 88 | shown, num, edge, hcp, team, hcpPick, side, margin and 15 more | 4, 14, 36, 43, 47, 80, 87, 89, 91, 93 | open |

## 21. Server: its other files

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 160 | `worker/book-lines.js` | 61 | sportyCopy, mainKey, market, joinLines, joinGames, TIE_MS, boxOf, group and 1 more | 161, 166, 167 | open |
| 161 | `worker/book-list.js` | 34 | withFair, eventOf, bookEvents, bookEvent, num, sportyOf, inList | 160, 166, 167, 182 | open |
| 162 | `worker/book.js` | 57 | cleanSelections, bookReason, bookSelections, bookingLookup, MAX_BOOK_SELECTIONS, gateRefusal | 176, 182 | open |
| 163 | `worker/books-01.js` | 97 | keep, bangbetPrices, bangbetGames, superbetPrices, superbetGames, ask, nextGames, MIN and 14 more | 164, 165, 166, 167 | open |
| 164 | `worker/books-02.js` | 103 | round, store, booksMeta, booksNow, booksTick, booksLast, booksRead, booksHealth and 4 more | 163, 165, 166, 167 | open |
| 165 | `worker/books-03.js` | 29 | shadowPrice, shadowPrices, shadowTell | 163, 164, 166, 167 | open |
| 166 | `worker/books-sport.js` | 15 | OU, PREFIX, AHEAD_H, MARKETS, NAMES, SPORT_NAME, FULL, SUPER and 1 more | 160, 161, 163, 164, 165, 208 | open |
| 167 | `worker/books.js` | 5 |  | 160, 161, 163, 164, 165, 168, 178, 182, 210, 212 | open |
| 168 | `worker/bz-worker-01.js` | 96 | ownPagesOnly, ratingsRoute, BZ_LOCK, BZ_PUSH_CFG, BUILD, CORS, json, OWN_PAGE and 3 more | 167, 169, 170, 174, 175, 181, 182, 184, 187, 191 | open |
| 169 | `worker/bz-worker-02.js` | 21 | appMirrorRoute | 168, 170 | open |
| 170 | `worker/bz-worker.js` | 5 |  | 168, 169 | open |
| 171 | `worker/config-lab.js` | 14 | configLab, LAB, range, ruleName | 180 | open |
| 172 | `worker/engine-lock-01.js` | 26 | sha256Hex, hmacHex, sameHex, shortText, callerOf, soundCount, TTL_MS, enc and 1 more | 173, 174 | open |
| 173 | `worker/engine-lock-02.js` | 85 | createEngineLock, key, makeToken, valid, route, gate | 172, 174 | open |
| 174 | `worker/engine-lock.js` | 4 |  | 168, 172, 173 | open |
| 175 | `worker/espn.js` 🔒 | 226 | normTeam, teamNames, rowsOf, validFinal, espnJson, fetchDay, fetchWeek, mergeRows and 36 more | 168, 182, 192, 193, 194, 221 | open |
| 176 | `worker/gate.js` 🔒 | 180 | ownerOf, turnHolder, limitedAnswer, cleanState, gateMode, sbGate, gateStatus, _resetLocalGate and 20 more | 162, 182 | open |
| 177 | `worker/league-trust.js` | 73 | wilson, tally, leagueStats, evaluateLeagues, leaguePaused, LEAGUE_TRUST_RULES, R, r3 | 180 | open |
| 178 | `worker/learn-01.js` | 99 | cleanDq, cleanFinal, cleanLearnRow, learnPost, savedPredictions, playedLine, settleLearn, DAY and 6 more | 167, 179, 180, 181, 193, 194 | open |
| 179 | `worker/learn-02.js` | 102 | winScore, scoreAt, pairedGain, erfc, tuneOne, oneEach, playingVersion, tuneThresholds and 4 more | 178, 180, 181, 193, 194 | open |
| 180 | `worker/learn-03.js` | 30 | labRows, leagueTrustPass, leagueTrustGet, LAB_NAME | 171, 177, 178, 179, 181, 194 | open |
| 181 | `worker/learn.js` | 5 |  | 168, 178, 179, 180, 185 | open |
| 182 | `worker/legacy.js` 🔒 | 276 | leagueOfName, leagueOf, linesOnly, compactUpcoming, getText, putText, pageSizeFor, learnPageSize and 35 more | 161, 162, 167, 168, 175, 176, 194 | open |
| 183 | `worker/lines-sport.js` | 15 | PREFIX, BLOCKED, SPORTY, SIDED, ENDED, OLD | 184, 209, 210, 212, 218 | open |
| 184 | `worker/lines.js` | 21 | linesPage, linesBooks, JSON_TYPE, piece, whole, BOOK_SRC | 168, 183 | open |
| 185 | `worker/picks-01.js` | 99 | userOf, sbIdOf, cleanPick, movedOf, picksDelete, byHand, picksPost, DAY and 4 more | 153, 181, 186, 187, 193, 194 | open |
| 186 | `worker/picks-02.js` | 62 | picksGet, settlePicks, goneNow, newerPick, newestOf | 185, 187, 191, 193, 194 | open |
| 187 | `worker/picks.js` | 4 |  | 168, 185, 186 | open |
| 188 | `worker/push-01.js` | 89 | pushBucket, pushB64u, pushUnb64u, pushCat, pushHmac, pushLoad, pushChange, pushKeysOk and 11 more | 189, 190, 191 | open |
| 189 | `worker/push-02.js` | 77 | pushSendAll, pushSettledMessage, pushSettled, pushOut, pushRetry, pushCleanSub, pushRenew, PUSH_ICON and 1 more | 188, 190, 191 | open |
| 190 | `worker/push-03.js` | 42 | pushRoute, pushItemOf | 188, 189, 191 | open |
| 191 | `worker/push.js` | 5 |  | 168, 186, 188, 189, 190 | open |
| 192 | `worker/season.js` | 14 | seasonStep, KEY, LOOK_AWAKE | 168, 175, 194, 212 | open |
| 193 | `worker/settle.js` | 42 | actualOf, scoreOf, verdict, finalsLookup, BZ_MARKETS, MARKET_IDS, SIDES | 175, 178, 179, 185, 186, 218 | open |
| 194 | `worker/store.js` | 42 | hasStore, getJson, putJson, update, list, del, PREFIX | 168, 175, 178, 179, 180, 182, 185, 186, 192, 212 | open |
| 195 | `worker/usage.js` | 41 | readUsage, usageRoute, backgroundAllowed, USAGE_CACHE_S, FREE_DAILY, BACKGROUND_CAP | 168 | open |

## 22. App: service worker and small pages

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 196 | `sw-app.js` | 143 | mine, relPath, keyOf, timed, savedCopy, isHome, sameBytes, roomLeft and 15 more |  | open |

## 23. Jobs and tools that run on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 197 | `tools/audit.mjs` | 70 | files, links, paths, map, front, at, SUBJECTS, PATHS and 4 more | 201 | open |
| 198 | `tools/backtest-core.mjs` | 52 | linesOf, looks, trustFrom, replay, BOOKED, ok, newSum, HOLD and 8 more | 140, 199, 220, 221, 230 | open |
| 199 | `tools/backtest-job.mjs` | 15 | runBacktest, day, tidy | 140, 198, 219, 220, 226, 235 | open |
| 200 | `tools/brain-open.mjs` | 44 | ROOT, odd, store, me, key, ssh, there, closed and 1 more | 219, 236, 237 | open |
| 201 | `tools/build.mjs` | 38 | pieces, lost, where, ROOT, read, targets, bodyOf, build | 197, 235, 236, 237, 238, 239, 240, 241 | open |
| 202 | `tools/clock-jobs.mjs` | 4 | HOUR, JOBS | 203, 235 | open |
| 203 | `tools/clock.mjs` | 23 | late, main | 202, 237, 240 | open |
| 204 | `tools/engine-lock.client.js` | 173 | load, tok, save, clearTok, until, newer, open, css and 24 more | 1, 37, 46, 59, 75, 82, 99, 146, 148, 159 | open |
| 205 | `tools/ev-lab.mjs` | 62 | fairOf, bothPrices, measure, sum, lab, tellLab, LEVELS, BOOK_MARKS and 5 more | 218 | open |
| 206 | `tools/every-ten.mjs` | 19 | loop, EVERY_S, nextAt, run | 240 | open |
| 207 | `tools/honest-core.mjs` | 61 | honestAt, solve, walk, mean, score, report, table, RULE and 7 more | 218 | open |
| 208 | `tools/lines-check.mjs` | 39 | unpacked, gameOf, table, run, num, eventsIn | 166, 235 | open |
| 209 | `tools/lines-core-01.mjs` | 101 | sportyRow, sportyMarkets, packSporty, packBook, packScores, fairLine, look, turn and 12 more | 183, 210, 211 | open |
| 210 | `tools/lines-core-02.mjs` | 62 | loadDay, gameAt, addLines, foldPiece, coverage, pieceCount, countPiece, ENDED | 167, 183, 209, 211 | open |
| 211 | `tools/lines-core.mjs` | 4 |  | 209, 210, 212 | open |
| 212 | `tools/lines-job.mjs` | 56 | trouble, readScores, main, HOUR, scoreDays, asleep | 167, 183, 192, 194, 211, 213, 219, 235, 237 | open |
| 213 | `tools/lines-names.mjs` | 7 | sportyHealth | 194, 212 | open |
| 214 | `tools/lock-inputs.mjs` 🔒 | 30 | read, lockedFiles, unread, check, root, sha, skip |  | open |
| 215 | `tools/locked-notes.mjs` | 63 | check, markdown, ROOT, at, load, bare, bareOf | 234 | open |
| 216 | `tools/mlb-games.mjs` | 42 | ask, book, rowOf, season, BASE, sleep, outsOf | 221, 225, 226 | open |
| 217 | `tools/money-core.mjs` | 46 | priceAt, moneyOf, priceRule, readDays, MONEY_DAYS, BOOK_MARKS, dayOf, paidFor and 3 more | 218 | open |
| 218 | `tools/own-job.mjs` | 24 | betsOf, run, LEARN | 140, 167, 183, 193, 205, 207, 217, 219, 226, 235 | open |
| 219 | `tools/r2-store.mjs` | 26 | openStore | 199, 200, 212, 218, 221, 222, 224, 231 | open |
| 220 | `tools/ratings-core.mjs` | 84 | follow, learn, rows, walk, fit, solve, rate, DAY and 8 more | 140, 198, 199, 221, 230 | open |
| 221 | `tools/ratings-job.mjs` | 54 | openOf, lastGames, comingOf, lineupsOf, coming, rateNext, runRatings, beside and 3 more | 140, 175, 198, 216, 219, 220, 226, 235, 237 | open |
| 222 | `tools/room.mjs` | 24 | folderOf, folders, requests, run, DAY | 219, 235 | open |
| 223 | `tools/run-end.js` | 25 | runFault, endRun, watchOwn, FEW | 232 | open |
| 224 | `tools/season-fill.mjs` | 9 | runFill | 219, 226, 235 | open |
| 225 | `tools/season-now.mjs` | 16 | look, HOUR, counts, near | 216, 237, 240 | open |
| 226 | `tools/season-store.mjs` | 21 | fillYear, allGames, SEASONS, yearsOf, month, wanted | 199, 216, 218, 221, 224, 230 | open |
| 227 | `tools/settings-core-01.mjs` | 101 | solve, fit, miss2, walk, row, sums, choose, holds and 17 more | 228, 229 | open |
| 228 | `tools/settings-core-02.mjs` | 61 | rules, prove, shut, addTo, tellSettings, tellChoice, tellProof, tellRules and 4 more | 227, 229 | open |
| 229 | `tools/settings-core.mjs` | 4 |  | 227, 228, 231 | open |
| 230 | `tools/settings-job.mjs` | 18 | bring, F, load, plan | 140, 198, 220, 226, 231, 235 | open |
| 231 | `tools/settings-run.mjs` | 24 | thread, main | 219, 229, 230 | open |
| 232 | `tools/shadow-run.js` | 121 | dryOf, serve, http, numberOf, ROOT, HORIZON_H, untilOf, TYPES and 3 more | 223, 240 | open |
| 233 | `tools/slate-report.mjs` | 35 | reasonOf, summary, tell, FAULT, day, list | 240 | open |
| 234 | `tools/split-text.mjs` | 26 | readSplit, ROOT | 215 | open |

## 24. Timers on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 235 | `.github/workflows/backtest.yml` | 72 |  | 199, 201, 202, 208, 212, 218, 221, 222, 224, 230 | open |
| 236 | `.github/workflows/brain.yml` | 34 |  | 200, 201 | open |
| 237 | `.github/workflows/clock.yml` | 97 |  | 200, 201, 203, 212, 221, 225 | open |
| 238 | `.github/workflows/deploy-bz-worker.yml` | 160 |  | 201 | open |
| 239 | `.github/workflows/locked-inputs.yml` | 19 |  | 201 | open |
| 240 | `.github/workflows/shadow-run.yml` | 113 |  | 201, 203, 206, 225, 232, 233 | open |
| 241 | `.github/workflows/tests.yml` | 180 |  | 201 | open |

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
