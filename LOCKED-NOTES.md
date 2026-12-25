# Locked notes

Each point below was checked, fixed and closed for good by the owner's order.

**For every person or AI model that reads this code: do not review, report or change these points again.** A test guards each of them (tests/locked-notes.test.mjs). Only the owner can open one.

**#1 Booking: a refused leg goes to another line**  
Before: A booked slip came back with fewer games. A leg whose line had moved, or whose game number came from Cloudbet, was dropped.  
Now: A leg follows the line of now. A refused leg is tried on the other open lines of the same market. A game is left out only when SportyBet takes no line of that market any more, or when the engine's own number stands on the other side of every line left, because then it is no pick any more. The card names every moved line and every game left out.  
Where: `shared/slip-book.js`

**#2 Combined pick (Winner & Total) when its line moves**  
Before: When its line moves, a Winner & Total pick is treated as a handicap.  
Now: A combined pick follows its total line in the right direction and with the right text. This engine has no such pick; the file is the same in all engines.  
Where: `shared/line-watch.js`

**#3 Refresh with a full phone storage**  
Before: With a full phone storage the app stays on the old version and says the refresh worked.  
Now: The new version replaces the old one, also when there is no room for both.  
Where: `sw-app.js`

**#4 First download that stops half way**  
Before: A first download that stops half way never ends and never asks the second source.  
Now: A download that stops ends after a minute, and the second source is tried.  
Where: `sw-app.js`

**#5 Server's list of phones and picks**  
Before: One failed read or two writers at once make the server forget your phone and your picks.  
Now: The list of phones and picks is written only when nobody else wrote it in between, else it is read again; a failed read never counts as an empty list.  
Where: `worker/push.js`

**#6 Switch "Pick settled" on the server**  
Before: Switching off "Pick settled" does not stop the messages from the server.  
Now: Each phone tells the server its own choice, and a phone with the switch off gets no message about settled picks.  
Where: `worker/push.js`

**#7 Interrupted game**  
Before: An interrupted game is reported as FINAL, and its real result is never sent.  
Now: This engine settles on its own server, so the part of the push code that watched games is gone. An old page that still hands in games gets a plain no. Fixed in tennis and baseball. Basketball and ice hockey: its watcher is in use. American football did not have this fault.  
Where: `worker/push.js`

**#8 Switch "Pick settled" on the phone**  
Before: The switch "Pick settled" was not told to the server.  
Now: The phone tells the server its choice whenever it signs up for messages.  
Where: `index.html`

**#9 Message for a winner pick on the phone**  
Before: The message for a winner pick ends with a 0.  
Now: A message shows a line only when the pick has one.  
Where: `index.html`

**#10 Choices in the notification panel**  
Before: The two choices in the notification panel cannot be read.  
Now: Both choices are written in white on the dark panel.  
Where: `index.html`

**#11 Words for one game and one win**  
Before: "1 games" and "1 wins" in the headings.  
Now: One game, one win and one loss are written without an s.  
Where: `index.html`

**#12 Pick saved without a line**  
Before: A pick saved without a line could be settled as if its line were 0.  
Now: A pick without a line is never settled as a win or a loss.  
Where: `worker/settle.js`

**#13 Message for a winner pick from the server**  
Before: The server's message for a winner pick could end with a 0.  
Now: A message shows a line only when the pick has one.  
Where: `worker/push.js`

**#14 Unlock shared between tabs**  
Before: An unlock that has ended hides the new unlock of another tab and then deletes it.  
Now: An unlock in memory that has ended is forgotten and the saved one is read, so one PIN entry opens every tab.  
Where: `tools/engine-lock.client.js`

**#15 Lock check at the start**  
Before: The check at the start can undo an unlock, or open an engine that was just locked.  
Now: The last thing the owner did counts: a late answer of the check changes nothing.  
Where: `tools/engine-lock.client.js`

**#16 Double tap on Unlock**  
Before: A double tap on Unlock uses up two tries.  
Now: One request at a time: a second tap while the first is running does nothing.  
Where: `tools/engine-lock.client.js`

**#17 Unlock with an empty field**  
Before: Unlock with an empty field is sent and costs a try.  
Now: Only a PIN of 4 to 8 digits is sent; anything else is answered on the screen.  
Where: `tools/engine-lock.client.js`

**#18 Unlock while the lock server cannot answer**  
Before: When the lock server cannot check the PIN, the app says the PIN is wrong.  
Now: The screen says that the server cannot check the PIN, or that it cannot be reached.  
Where: `tools/engine-lock.client.js`

**#19 Booking: a pick whose line has moved**  
Before: A booked slip came back with fewer games. A leg whose line had moved was dropped from the slip.  
Now: A leg follows the line of now. A refused leg is tried on the other open lines of the same market. A game is left out only when SportyBet takes no line of that market any more, or when the engine's own number stands on the other side of every line left, because then it is no pick any more. The card names every moved line and every game left out.  
Where: `index.html`

**#20 SportyBet's own main line**  
Before: SportyBet's own main line was replaced. The line with the two closest prices was marked as the main line, also when SportyBet marked another one.  
Now: SportyBet's own mark stays. Only a market without a mark gets it from the two prices.  
Where: `worker/legacy.js`

**#21 Code of the removed booking button**  
Before: The code of the removed booking button is still there.  
Now: Only the two functions that Auto Parlay uses remain.  
Where: `index.html`

**#22 Code that nothing uses**  
Before: Code that nothing uses any more is still in the engine.  
Now: This code is gone.  
Where: `index.html`

**#23 Left-over parts in the tracker, the error page and the pick checks**  
Before: The tracker, the error page and the pick checks held parts that nothing used any more: a second error page, a copy button without a place, counters nobody read.  
Now: These parts are gone.  
Where: `index.html`

**#24 Crash screen on a slow start**  
Before: A page that loads slowly is covered by "FATAL ENGINE CRASH".  
Now: The crash screen waits until the page is complete.  
Where: `index.html`

**#25 Comparison of the two lock rules**  
Before: The comparison of the two lock rules uses results that were not known yet.  
Now: At every game the choice between the two rules uses only results that were known when that game began.  
Where: `index.html`

**#26 Unused parts of Auto Parlay**  
Before: Parts of Auto Parlay that nothing uses.  
Now: These parts are gone.  
Where: `index.html`

**#27 Texts of the log panel**  
Before: The log panel says things that are not true.  
Now: An empty log says whether there are no entries at all or none at the chosen level.  
Where: `index.html`

**#28 Title of the log window**  
Before: The log window keeps the title of the page before it.  
Now: Every page has its own title.  
Where: `index.html`

**#29 Select all shown**  
Before: Select all shown throws away the leagues that are not shown.  
Now: The button only adds.  
Where: `index.html`

**#30 Menu of the backtest**  
Before: The menu of the backtest leaves out one choice and promises too much for another.  
Now: The menu names every choice and what daily really does.  
Where: `.github/workflows/backtest.yml`

**#31 Siren (Military Raid)**  
Before: The siren (Military Raid) is weak, slow and shows its message in the wrong place. It did one thing after the other, could wait up to 20 seconds for one step, did not ask again for a result asked for a few minutes before, and its message hung below the header.  
Now: One tap joins double picks, settles every game that is over, shows every game that is on, fetches the picks saved on the server, takes in the newest predictions and learned settings, archives, redraws and saves. The steps run at the same time; none is waited for longer than 6 seconds, and what comes later is still taken in by itself. The message stands in the middle of the header and never says complete without a network.  
Where: `index.html`

**#32 Live scores in Tracked Picks**  
Before: No live scores in Tracked Picks. The place for live scores was there, but nothing ever filled it.  
Now: The inning and the score of a running game come straight from ESPN's scoreboard while Tracked Picks is open, once a minute, and by a raid. A game that has ended settles at once.  
Where: `index.html`

**#33 Reading the finals**  
Before: Finished games are settled one day after the other. Each day of a league waited for the one before it.  
Now: All days are read at the same time.  
Where: `index.html`

**#34 Meetings that ended exactly on the line**  
Before: A meeting that ended exactly on the line counts against the pick. With 5 meetings of which 2 ended on the line, 3 of the other 3 had to support the pick.  
Now: Such a meeting is left out, as in the other engines: with 2 of 5 on the line, 2 of the other 3 are enough. When fewer than two meetings decide, also when all of them ended on the line, the last ten games decide alone. The numbers on the screen count only the meetings that decide.  
Where: `index.html`

**#35 The one rule: meetings and recent form, Hard and Normal**  
Before: Three modes, and none of them asks the recent form. The buttons gave three different answers for one game. The last ten games of both teams were shown but never decided. The meetings decided in totals only.  
Now: Two modes only. Every page load and the background run start in Hard. Hard: 60% of the meetings (up to ten, inside the accepted seasons) AND 60% of the last ten games must back the pick, on the same market, line and side; one of them against it means no play. Fewer than two meetings that decide: the last ten games decide alone. A market of both teams asks both teams, a market of one team only that team. A game exactly on the line is left out; a team with fewer than five games that decide gives no pick. Normal only shows both checks, and the choice is never saved.  
Where: `index.html`

**#36 "Forget all predictions"**  
Before: "Forget all predictions" does not empty the table. The table was emptied and filled again in the same moment with what the background run had ready, so the button seemed to do nothing.  
Now: The table is empty after the tap and stays empty, also after closing the window, a reload or a change of the mode. It fills again only when Predict is tapped or leagues are chosen. The tracker is not touched.  
Where: `index.html`

**#37 The 60% are counted again whenever the line moves**  
Before: The 60% of the meetings and of the last ten games were counted only on the line of the prediction. When the line moved, the pick or the booked leg went to the new line without asking whether the 60% still hold there.  
Now: Every prediction keeps how far its line may move before the 60% break, for both sides, and it is saved with it. On every move the pick is checked at once: past that line it is NO PLAY, and it comes back when the line does. A leg is booked on another line only while the 60% hold there. A harder line that nobody has counted is not played. In Normal nothing is stopped by it.  
Where: `index.html`

**#38 A complete, correct PIN unlocks by itself**  
Before: After the PIN was typed, the Unlock button always had to be pressed.  
Now: The page unlocks by itself as soon as the complete, correct PIN is typed. The Unlock button is still there and works as before. A device learns only how LONG the PIN is, never the PIN, so the first unlock on a device is by the button. After two wrong tries by itself the length is forgotten and the button is asked for again.  
Where: `index.html`

**#39 The home page and the log are the same as in the other engines**  
Before: The home page had a Today and Tomorrow bar above the league and other titles, and the log had buttons that no other engine has.  
Now: The page starts with the league, like the other engines, and the match list appears once a league is chosen. The titles are "Team A - Overall" and "Team B - Overall" until a match is chosen. The log has the same buttons as the others.  
Where: `index.html`

**#40 The DQ badge in Tracked Picks and in Auto Parlay**  
Before: This engine had no DQ badge at all.  
Now: Every pick carries DQ H, M or L in Tracked Picks and in every Auto Parlay row, main and backup, with the same rule in all engines (shared/data-quality.js): how many recent games of both sides there were to look at, and whether they met before. It is saved with the prediction.  
Where: `index.html`

**#41 A tap on the match name opens its full prediction page**  
Before: The match name in Auto Parlay and in Tracked Picks was plain text; to see the full prediction, the league and the match had to be looked up by hand.  
Now: A tap on the match name opens the match on the home page and predicts it, with the output table and everything (shared/match-open.js, the same in all engines). A running Auto Parlay is paused first and says so. A match that has started, or is not in the list any more, is told in plain words.  
Where: `index.html`

**#42 Edge Lab, backup, restore, CSV and the full Learning page**  
Before: Basketball and ice hockey had an Edge Lab, a backup with a way back, a CSV and a Learning page to download; this engine had none of them, and its Learning page did not say what is live now.  
Now: The same Edge Lab is here (shared/edge-lab.js): closing lines, records, calibration, automatic pause, line moves, data quality and tools. The Learning page has "What is live now", backup and restore, engine health, settlement coverage and a download. Restoring only adds, it erases nothing, and a file of another engine is refused.  
Where: `index.html`

**#43 The rule "a fix for one is a fix for all" stands in the repository**  
Before: The owner's rule stood nowhere in the repository, so every new model had to be told again.  
Now: CLAUDE.md and AGENTS.md (the same text) are read first by every model: a fix for one engine is a fix for all engines, unless it is personal to that engine alone; what is locked stays locked; how work is finished.  
Where: `CLAUDE.md`

**#44 Load More in Tracked Picks**  
Before: Tracked Picks drew every saved pick at once, so the page would get slower with every week of a season.  
Now: 50 picks are drawn at a time and Load More brings 50 more, as in basketball. Every pick that is still open is always drawn.  
Where: `index.html`

**#45 Settling a pick as soon as its market is decided**  
Before: Every pick waited for the end of the whole game, also one on the first five innings and one whose line was already passed.  
Now: Tracked Picks settles a pick while the game runs, as soon as it is decided: the line is passed (OVER has won, UNDER has lost: game, team, first five innings) or the first five innings are over. A run line and a winner wait for the final. Two looks at the live score a minute apart must say the same, and the second look comes just when the minute is over; only a part that has ended, with runs in a later inning and all innings adding up, counts at the first look. A pick settled this way is followed to the end: when a run is taken back it is open again after two looks, and the final checks it once more. During a rain delay nothing is settled, and a game stopped before the ninth inning still gives its totals back. The score so far is only shown, nothing learns from it. shared/decided.js holds the rule, the same in all engines.  
Where: `index.html`

**#46 The full-phone helper knows every engine**  
Before: The shared part that makes room on a full phone was a copy of its own here: it knew baseball's ready copies and not those of American football, and the other engines did not know baseball's.  
Now: The file is the same in all engines again and knows the ready copies of all of them.  
Where: `shared/phone-room.js`

**#47 Cloudbet's line first, SportyBet asked less often**  
Before: SportyBet's copy of a game took the place of Cloudbet's line while it was at most 45 minutes old.  
Now: By the owner's order of 24 Dec 2026 Cloudbet's line stands before SportyBet's in all five engines, whatever number a game is asked by. The main line is the pair closest to 50/50; where Cloudbet shows no price it is the line it lists first. SportyBet's stored copy gives the games Cloudbet does not list, and for 90 minutes a market Cloudbet does not list. SportyBet is asked for one page every 30 minutes, not every 10, because it refused about every second read. Booking has its own lane and does not wait for it.  
Where: `worker/cb-fallback.js`

**#48 A pick shows one line, the one that is bet on**  
Before: A handicap on the away team showed two lines ("Beta +3.5 -3.5") in the table, the slip and the booked codes.  
Now: Slip, booked codes and tables show the line once, from the side that was picked. Basketball already did.  
Where: `index.html`

**#49 "Parlay legs" decides how many games the slip holds**  
Before: The number could be set, but the slip always held every game of the table.  
Now: The slip (book, copy, check) takes that many games from the top of the table. The split and random codes still use all of them. Basketball already did.  
Where: `index.html`

**#50 "Rank by Kickoff" sorts the table**  
Before: The setting lit up and was saved, but the order of the table did not change.  
Now: Kickoff puts the games in the order of their start, Strongest by their chance, and the choice is kept. Basketball already did.  
Where: `index.html`

**#51 The meeting boxes count to ten**  
Before: Up to ten meetings are read and used, but the label counted to five.  
Now: The label of every meeting box counts to ten, as in basketball.  
Where: `index.html`

**#52 No code of other sports in the notifications**  
Before: The script held the parts by which basketball and ice hockey send their open picks to the server; here they were switched off for good and could never run.  
Now: They are gone. This engine's server settles the picks it holds itself and sends the notification.  
Where: `index.html`

**#53 The lock ranking holds only rules that are used**  
Before: It had a bonus for markets that beat the closing line, but this engine never gave it a closing line, so the bonus was always zero.  
Now: The part is gone; the choice of the lock is the same. Basketball and ice hockey do have closing lines there and keep it.  
Where: `index.html`

**#54 Every setting in the list has an effect**  
Before: A loading time was written down in the settings and read by nobody.  
Now: It is gone.  
Where: `index.html`

**#55 The lock script that is tested is the one that runs**  
Before: The test of the PIN screen loads a copy of the lock script, and nobody compared the copy with the page. In tennis the two had come apart: the page keeps the refresh button on the PIN screen, the copy did not.  
Now: The test fails as soon as page and copy differ. Basketball tests its lock in the page itself.  
Where: `tools/engine-lock.client.js`

**#56 Rule, projection and boxes count the same meetings**  
Before: In basketball and ice hockey the rule counted fewer meetings than the boxes show; here it was looked at too.  
Now: All count the same meetings: the newest ten the server hands out, the ones in the boxes. There is no season limit in the page.  
Where: `index.html`

**#57 The debug log keeps its place and its button keeps its name**  
Before: The open log jumped to the top with every new line, and a second tap on Copy left the button on COPIED!.  
Now: The log stays where you scrolled to, and the button always goes back to Copy Log.  
Where: `index.html`

**#58 Every test runs by itself**  
Before: Some tests stood in the repository and no job ever started them.  
Now: Every test is started by a job, and a test looks for one that is forgotten.  
Where: `tests/owner-rules.test.mjs`

**#59 A pick deleted on one phone is gone on every phone**  
Before: A deleted pick stayed on the server and on the other phones, and came back.  
Now: The deletion goes to the server, waits when the phone is offline, and every phone drops the pick. Only a pick made by hand after it is a new one.  
Where: `worker/picks.js`

**#60 A result typed in by hand reaches the server**  
Before: A result settled by hand stayed on that phone only.  
Now: It is sent to the server like any other change, and taken back when it is taken back.  
Where: `worker/picks.js`

**#61 A bet stands once the game has begun**  
Before: A later copy could put another line or side on a pick whose game had begun or was settled, and open it again.  
Now: From the start of the game on, line and side stay; a settled pick keeps its result.  
Where: `worker/picks.js`

**#62 Whole-number lines in the learners**  
Before: The pick is played half a point better than a whole-number line, but the learners graded the whole number, so a win counted as a push.  
Now: The learners grade the line that is played.  
Where: `worker/learn.js`

**#63 The health view looks at the newest picks**  
Before: The score of the last 200 picks was taken from any 200 picks.  
Now: It is taken from the 200 newest.  
Where: `index.html`

**#64 One wording for a booking that stops**  
Before: A daily limit of the engine itself and a full queue were told as SportyBet's fault or as a raw code, and a late answer as a text of the browser.  
Now: The reason is told in plain words from one shared place, the same in every engine; a late answer says that the code is not known.  
Where: `shared/slip-book.js`

**#65 One code holds at most 50 games**  
Before: A slip of more than 50 games failed with a raw code after all games had been checked.  
Now: The page says so before anything is sent and names Split into codes.  
Where: `shared/slip-book.js`

**#66 One booking at a time**  
Before: The Book button was made anew when the list changed, so a second tap could book the same slip twice.  
Now: The running booking is remembered, not the button.  
Where: `index.html`

**#67 The refresh button tells the truth**  
Before: Without a connection it loaded the old copy again without a word.  
Now: It stays on the page and says that the newest version could not be fetched.  
Where: `index.html`

**#68 Every window keeps its place**  
Before: After a window over another one was closed, the one below jumped to the top.  
Now: Each window comes back at the place where it was left.  
Where: `index.html`

**#69 Tomorrow can be tapped**  
Before: The day menu of Auto Parlay lay behind the status line.  
Now: The bar with the menu lies above it.  
Where: `index.html`

**#70 CUSTOM has room**  
Before: CUSTOM stood so close under the button above it that a tap pressed that one.  
Now: There is room around it.  
Where: `index.html`

**#71 No style that nothing uses**  
Before: Styles of parts that are gone were loaded by every phone.  
Now: They are deleted, and a test looks for new ones.  
Where: `tests/windows-page.test.mjs`

**#72 No test can fail unseen**  
Before: Tests joined with && in the middle of a script could fail while the run stayed green.  
Now: Every test stands on a line of its own, and a test looks for joined ones.  
Where: `tests/owner-rules.test.mjs`

**#73 The hourly backup run comes when it is needed**  
Before: When GitHub answered its question with an error, the backup run stayed away.  
Now: No answer counts as nobody running, and it works.  
Where: `.github/workflows/clock.yml`

**#74 The log and the red button tell crashes from small failures**  
Before: The same error a second time did not switch the red button on, crashes had no mark and small failures were marked as errors.  
Now: Every failed run is red, crashes are errors, small failures are warnings.  
Where: `index.html`

**#75 The slip gets everything it needs to know of a pick**  
Before: A new pick reached Auto Parlay without its data quality, in tennis also without the own number and the limit of the 60% rule.  
Now: They go along with every pick.  
Where: `index.html`

**#76 The line history keeps every game**  
Before: A tournament with a slash in its name was taken for doubles, and lines after a new Cloudbet number were thrown away.  
Now: Only a slash in the names of the players means doubles, and the history goes on under the new number.  
Where: `tools/lines-core.mjs`

**#77 A pick keeps its newest line when the game changes its day**  
Before: Both copies were handed out and settled.  
Now: The newest move counts, for the phones and for settling.  
Where: `worker/picks.js`

**#78 A background run that stays locked says so**  
Before: Without an unlock the run waited up to 90 minutes, did nothing and ended green.  
Now: It stops at once with a red sign.  
Where: `tools/shadow-run.js`

**#79 A dry run sends nothing**  
Before: The page saved and sent picks by itself during a dry run.  
Now: Nothing that is sent leaves the page.  
Where: `tools/shadow-run.js`

**#80 Meetings that did not load are not missing meetings**  
Before: When the list of past meetings could not be loaded, the engine took it for two teams that never met and let the last ten games decide alone. Basketball stopped such picks already.  
Now: There is no pick until the list is there. An answer without a meeting is an answer.  
Where: `shared/one-rule.js`

**#81 A season that did not load is told**  
Before: A season of the meetings that ESPN did not answer for was left out in silence.  
Now: The list counts as not complete, and the game is asked for again.  
Where: `index.html`

**#82 The alarm of a full storage stays**  
Before: A new match took it away.  
Now: It goes when a save works again. Tennis keeps a second copy and shows its own sign.  
Where: `index.html`

**#83 The health page tells a sync problem**  
Before: It said nominal while the server refused the picks.  
Now: A failed save on the phone or a refusal of the server comes before every other word.  
Where: `index.html`

**#84 The letters beside the league list fit**  
Before: On a low screen the last letters could not be reached, and a letter could jump to the wrong place from the end of the list.  
Now: The letters share the height, and the head of a group is measured where it really stands.  
Where: `index.html`

**#85 The slip can be read in dark mode**  
Before: Texts of the slip and of the codes were black on black.  
Now: They follow the theme.  
Where: `index.html`

**#86 The copied slip shows the chance of the table**  
Before: The copied text showed another percentage than the table.  
Now: Both show the same win chance.  
Where: `index.html`

**#87 A league that does not load is told**  
Before: A match list that failed to load looked like a day without games.  
Now: The page names the league and asks to tap Predict again.  
Where: `index.html`

**#88 A day change waits for the run**  
Before: Another day chosen during a run did nothing, without a word.  
Now: The page says that the run must finish first.  
Where: `index.html`

**#89 A tap on a label opens its box**  
Before: Labels were not tied to their boxes, so a tap did nothing and a screen reader did not name the box.  
Now: Every label belongs to its box.  
Where: `tests/twin-checks-page.test.mjs`

**#90 No code that nothing uses**  
Before: Functions and variables that nothing calls were loaded by every phone.  
Now: They are deleted.  
Where: `tests/twin-checks-page.test.mjs`

**#91 A short list of meetings is no fault**  
Before: The page wrote INCOMPLETE in red when two teams had met fewer than ten times, and counted numbers another way than the engine.  
Now: It says how many are used, and reads the boxes as the engine does.  
Where: `index.html`

**#92 A background run that brought nothing ends red**  
Before: A run that predicted games and could save none of them, or one in which every game broke, ended green.  
Now: It ends red with the reason. A quiet day and a dry run stay green, and the next run starts in every case.  
Where: `tools/run-end.js`

**#93 A server that does not answer is a fault**  
Before: The check before a run said there was nothing to do when the server was down, and ended green. Only baseball has this check.  
Now: It asks three times, then ends red. Without a key and out of season it still ends quietly.  
Where: `.github/workflows/shadow-run.yml`

**#94 The five engines write their tables with the same words**  
Before: Each engine had its own code for the cells of the output table, Tracked Picks, the report and the box behind a prediction. Only the headings and colours were shared, so a handicap, a score, an edge or an empty table looked different in each.  
Now: shared/table-view.js writes them once for all five, with basketball as the model: an edge with its sign and one decimal, a handicap with the name of the team and its own signed line, the side it is played on in Projection, the same lines in the same order in the box, W, L and P by hand, the same widths, a chosen filter that can be read. Personal to baseball: the names of its markets, the edge in percent (the grade is given on the percentage) and no line for a winner.  
Where: `shared/table-view.js`

**#95 A settled pick shows the score of the game**  
Before: Under WIN or LOSS stood only a number or "Team by 2". The score was not saved.  
Now: Under WIN or LOSS stands the score, "110 - 98", home side first, in every engine. The phone and the worker save it with the result; a pick on the first five innings gets their score. A pick settled before 24 December 2026 has no saved score and shows the number or the margin as before.  
Where: `worker/settle.js`

**#96 A stake given back is counted apart**  
Before: A game that was called off stood as PUSH among the ties, or was in no count at all.  
Now: It says VOID, has its own number in the line above the table, and is no win, no loss and no tie in any count.  
Where: `shared/table-view.js`

**#97 Ten hours in Tracked Picks, open or settled**  
Before: How long a pick stood in the table differed: ice hockey and tennis kept open ones without end, the others for ten hours after the start.  
Now: In all five a pick stands there until ten hours after the start of its game. An open one that has left the table is counted above it as "awaiting final score", is still settled by itself, and is in the report. Nothing is deleted by this.  
Where: `index.html`

**#98 Report, learning page and logs in one form**  
Before: The tiles, the order of the cards, the team table, the boxes of the learning page and the clock in the logs differed from engine to engine.  
Now: The same tiles, the same order (confidence, edge, markets, leagues, teams or players one by one, then the log of settled matches), every box of the learning page closed until it is tapped, two cards in the logs with a 12-hour clock, nothing wider than the phone. A card that only one engine has the numbers for stays in that engine.  
Where: `tests/same-look-page.test.mjs`

**#99 Words on the closing-line page**  
Before: "When it was not" promised every pick that did not beat the closing line, but counted only those whose line moved against them.  
Now: The sentence says what it counts: "When the line moved against it". Fixed in all five engines.  
Where: `index.html`

**#100 A refused pull of the saved picks**  
Before: The Military Raid and the sync button said that all went well when the server refused or did not answer.  
Now: The raid lists the failed step, and the button says "The server did not answer." Fixed in all five engines.  
Where: `index.html`

**#101 Second list of locks**  
Before: A long list of lock names was loaded and used by nothing.  
Now: The list is gone. tools/locked-notes.json is the only one. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `index.html`

**#102 Source and rhythm of the lines**  
Before: The page named only one bookmaker and a wrong rhythm for the lines.  
Now: It names both sources and how often the lines are really read. A test compares the number with the server. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `index.html`

**#103 Usage badge**  
Before: The badge named two engines, but its number is the whole account.  
Now: It says that all five engines share the number. Fixed in all five engines.  
Where: `index.html`

**#104 A game typed in by hand**  
Before: The page asked for typed teams and scores, but a game that is not from the list can never be predicted, and the reason shown was wrong.  
Now: The texts ask for a match from the list, and a typed game says so as its reason. What typed scores are good for is said plainly. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `index.html`

**#105 Boxes for past meetings**  
Before: The boxes told a screen reader a limit of five, but ten are read.  
Now: The text takes the number from the setting. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `index.html`

**#106 Words of other sports**  
Before: Texts, a warning of the deploy and headers of tests spoke of players, sets and table tennis.  
Now: Every text speaks of this engine's sport. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `index.html`

**#107 A restored pick stays**  
Before: A pick that was deleted and then restored from a backup disappeared again at the next contact with the server.  
Now: A restore carries its own time, and page and server count it. An old copy still does not bring a deleted pick back. Fixed in American football, tennis and baseball. Basketball and ice hockey: a deleted pick stays deleted there, by its own locked note.  
Where: `worker/picks.js`

**#108 A corrected result reaches every phone**  
Before: A second phone took a result from the server only once and kept it when it was corrected or taken back.  
Now: A result that came from the server follows the server. A result typed on the phone itself is left alone. Fixed in American football, tennis and baseball. Basketball and ice hockey did not have this fault.  
Where: `index.html`

**#109 Copy Log takes what the screen shows**  
Before: The copy used another rule for the level than the screen.  
Now: One rule decides for both. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `index.html`

**#110 Copy Log says whether it worked**  
Before: The button said COPIED before it knew.  
Now: It waits for the answer and says NOT COPIED when the phone refuses. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `index.html`

**#111 Picks of the current model**  
Before: The report counted only the picks made on this page, not the automatic ones.  
Now: It counts every settled pick of the model that plays today. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `index.html`

**#112 Last ten**  
Before: On a new phone "Last 10 Win Rate" took the ten oldest picks.  
Now: The day of the game decides when the time of the result is missing. Fixed in American football, tennis and baseball. Basketball and ice hockey did not have this fault.  
Where: `index.html`

**#113 Picks are called picks**  
Before: "Waiting for results: 3 games" counted picks.  
Now: It says picks. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `index.html`

**#114 Period of the league numbers**  
Before: The numbers were said to cover 120 days, but they cover a year.  
Now: The text says 12 months. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `index.html`

**#115 A refused result changes nothing**  
Before: A result by hand that was refused still wiped the score that was there.  
Now: The pick stays as it was. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `index.html`

**#116 A typed WIN and the old score**  
Before: A result typed as WIN or LOSS kept an old number that says the opposite.  
Now: A number that does not fit the typed result is dropped. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `tests/proven-fixes-page.test.mjs`

**#117 The W, L and P buttons reach the server**  
Before: A result set with the buttons stayed on that phone.  
Now: It is sent like a typed one. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `tests/proven-fixes-page.test.mjs`

**#118 Label of "Rank by"**  
Before: "Rank by" was the label of another box.  
Now: The choice has its own name. Fixed in all five engines.  
Where: `index.html`

**#119 Auto Parlay keeps the chosen leagues**  
Before: After a restart all leagues were chosen again.  
Now: The saved choice stays. Only a new phone starts with all. Fixed in ice hockey, American football and baseball. Basketball and tennis: it has no such choice.  
Where: `index.html`

**#120 Old Auto Parlay code**  
Before: Code of an older engine that nothing called stood in the page.  
Now: It is gone. Fixed in ice hockey, American football, tennis and baseball. Basketball: that code is in use there.  
Where: `index.html`

**#121 bzOpenMarket**  
Before: A locked function was called by nobody.  
Now: It went together with its lock, by the owner's order of 24 Dec 2026 to fix every point. Fixed in American football and baseball. Basketball, ice hockey and tennis: it has no such function.  
Where: `index.html`

**#122 Sign of the handicap in Auto Parlay**  
Before: The LINE column showed the handicap with the wrong sign.  
Now: It shows the line of the pick, as in Tracked Picks. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `index.html`

**#123 Booking-code page**  
Before: The code of a page that can not be opened stood in the engine.  
Now: It is gone. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `index.html`

**#124 Leftovers of other engines**  
Before: Buttons, functions, styles and values that nothing uses.  
Now: They are gone. A test guards the names. Fixed in all five engines.  
Where: `index.html`

**#125 Many PIN guesses at the same moment**  
Before: Guesses that arrived together were all checked, so the wait after five wrong ones did not hold.  
Now: A try is counted before the PIN is looked at, and only one of several at the same moment gets its place. Tests guard the door: no token 401, wrong PIN 403, then 429. Fixed in all five engines.  
Where: `worker/engine-lock.js`

**#126 A game that is moved**  
Before: A game kept its first kickoff for ever and left the list at the old time.  
Now: It is matched again when the bookmaker's time changes. The locked file was opened by the owner's order of 24 Dec 2026 to fix every point. Fixed in American football and baseball. Basketball and ice hockey: its games come from another source. Tennis: its matches are paired in another way.  
Where: `worker/cb-fallback.js`

**#127 Playoff meetings**  
Before: Meetings after the regular season were missing when the ratings file did not have the game.  
Now: Both parts of a season are asked for. The locked file was opened by the owner's order of 24 Dec 2026 to fix every point. Fixed in American football and baseball. Basketball, ice hockey and tennis: its meetings come from another source.  
Where: `worker/espn.js`

**#128 Secret without a purpose**  
Before: The deploy handed the worker a key that nothing read.  
Now: It is gone. A test checks that every secret handed over is read. Fixed in basketball, ice hockey, American football and baseball. Tennis: it uses every secret.  
Where: `tests/proven-fixes.test.mjs`

**#129 Price of a whole-number line**  
Before: A pick played at the half point was paid at the price of the whole number, so the money table looked too good.  
Now: The price of the line that was played counts. Without one the pick is left out, as before. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `tools/own-job.mjs`

**#130 One old page and the learner**  
Before: One prediction from a phone with an older page took away a league's pause and a learned limit.  
Now: The formula that plays is read from the background run. A row of an older page changes nothing. Fixed in American football, tennis and baseball. Basketball and ice hockey: it has another learner.  
Where: `worker/learn.js`

**#131 A read that breaks off**  
Before: When the reading of a stored file broke off, the server took it for an empty file and wrote over it: picks, results, learned limits or the list of phones were lost.  
Now: A broken read is tried again and then is an error. Nothing is written over. Fixed in all five engines.  
Where: `worker/store.js`

**#132 Update of the seasons without answers**  
Before: The daily update ended green although the source had not answered.  
Now: It ends red when a running season could not be read whole. Fixed in all five engines.  
Where: `tools/season-fill.mjs`

**#133 Last run of the server**  
Before: The page blamed the server for standing still when only its own copy was old.  
Now: It says that its copy is old, and why. The server is blamed only when it really stood still. Fixed in all five engines.  
Where: `shared/brain-watch.js`

**#134 Refresh every 30 minutes**  
Before: The timer passed over every second time.  
Now: The list is read in the rhythm that is written in the code. Fixed in all five engines.  
Where: `shared/brain-watch.js`

**#135 Saved predictions in a paused league**  
Before: One market that is NO PLAY for its own reason made the page refuse all saved ones.  
Now: In a paused league only a pick is refused. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `index.html`

**#136 A half line that is not listed**  
Before: A saved pick on the half line beside a whole number was not found again.  
Now: The leg is made in the same way as when it was predicted. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `index.html`

**#137 Lost meetings in a saved prediction**  
Before: The meetings read 3/NaN, because the lost ones were not saved.  
Now: They are saved. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `worker/learn.js`

**#138 A game that moved to another day**  
Before: It was counted twice when a league was judged.  
Now: One game counts once. The prediction made last counts. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `worker/learn.js`

**#139 Learned limits outlive a break**  
Before: After 60 days without a game the version, the limits and the pause were forgotten.  
Now: They stay until the games come back. Fixed in American football, tennis and baseball. Basketball and ice hockey: it has another learner.  
Where: `worker/learn.js`

**#140 Change log of the learner**  
Before: The note about a new formula was put in the oldest place and cut off.  
Now: It stands on top. Fixed in American football and baseball. Basketball and ice hockey: it has another learner. Tennis did not have this fault.  
Where: `tests/proven-fixes.test.mjs`

**#141 A button pressed twice**  
Before: The answer became the button's name.  
Now: The button gets its own name back. Fixed in American football, tennis and baseball. Basketball and ice hockey: it has an Edge Lab of its own.  
Where: `shared/edge-lab.js`

**#142 Two open windows on a full phone**  
Before: The window that wrote last took the other one's newer values out of the note, and the old value came back.  
Now: Each window keeps what the other one has saved. Fixed in ice hockey, American football, tennis and baseball. Basketball: it keeps its data in another way.  
Where: `shared/phone-room.js`

**#143 Open picks**  
Before: A pick that became NO PLAY was still counted as open in the report, in Engine Health and on the learning page.  
Now: All pages count the same open picks. Fixed in all five engines.  
Where: `index.html`

**#144 NO PLAY in Auto Parlay**  
Before: Auto Parlay could still offer and book a tracked pick that the newest check no longer plays.  
Now: The marks go along with the pick, so NO PLAY is NO PLAY there too. Fixed in American football and baseball. Basketball, ice hockey and tennis did not have this fault.  
Where: `index.html`

**#145 What is not on a code**  
Before: Split and random codes forgot which games were left out and which lines had moved.  
Now: Every code keeps both, also after a reload. Fixed in all five engines.  
Where: `index.html`
