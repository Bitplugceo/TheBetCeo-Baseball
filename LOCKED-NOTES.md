# The owner's choices

This engine starts as new: everything in it may be checked, and a fault may be reported at every place.

**Only the points below are no faults. The owner chose or decided each of them, and only the owner can change one.** Do not report them and do not change them. The code round them is no exception: it may hold faults like any other. A test holds each of them (tests/locked-notes.test.mjs).

**#1 SportyBet catalogue lines only (owner, 2 Jan 2027; supersedes Bangbet lines)**  
Before: Bangbet lines only; SportyBet was a cached market-level catalogue check and Diana converted a Bangbet code to SportyBet herself.  
Now: Owner, 2 Jan 2027, baseball only: Diana books SportyBet directly. Lines and booking selections are SportyBet catalogue IDs, main line/market only; Bangbet and Superbet are deleted. A market SportyBet does not list, or a stale/absent catalogue, is NO PLAY for that market only. Odds are display only.  
Where: `worker/legacy.js`  
Behaviour test: `tests/sportybet-first.test.mjs`

**#2 Two quick taps on the refresh button lock the app**  
Before: The word PREDICTIONS in the header was the lock button.  
Now: Owner's order of 30 December 2026: the refresh button stays at its place in the header of every page. One tap refreshes, two quick taps lock the app at once. So a refresh waits a third of a second for the second tap. The word PREDICTIONS is not shown any more; its button still stands in the page and does the locking. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#3 No winner market**  
Before: The owner said on 25 December 2026: no winner market in any of the five engines. Baseball still predicted the winner of the game; ice hockey only named it in its list of allowed markets; the other three had none.  
Now: Winner never played and never read; active markets are ft, h1, tth, tta, hcp (owner, 1 Jan 2027).  
Where: `index.html`  
Behaviour test: `tests/verified-fixes.test.mjs`

**#4 The PIN has six digits, the sixth opens by itself**  
Before: Four dots stood on the PIN screen, and after four digits and a short pause the page sent four of the six: "Wrong PIN", and the owner was locked out.  
Now: Owner's order of 30 December 2026: six dots, and the sixth digit sends the PIN by itself, every time and on every phone. Fewer digits are never sent by themselves, however slowly somebody types. After two wrong ones in a row six to eight digits are sent when typing pauses, so that a longer PIN opens too. The button and Enter still work. The phone keeps nothing about the PIN, not its length either.  
Where: `tools/engine-lock.client.js`  
Behaviour test: `tests/pin-own-page.test.mjs`

**#5 Home-screen name is TheBetCeo ⚾**  
Before: Add to Home Screen showed a different name (engine title/short name), so the owner had to rename it by hand on her phone.  
Now: Owner order 26 Dec 2026: manifest name and short_name, apple-mobile-web-app-title and page title are all exactly "TheBetCeo ⚾", with the shared TheBetCeo engine icon, so Add to Home Screen shows that name and icon by itself. Existing home-screen icons keep their old name until removed and re-added.  
Where: `index.html`

**#6 The app refreshes itself on open**  
Before: Opening the home-screen app could show the saved old copy until the owner refreshed by hand.  
Now: On open, and on coming back after a minute away, the app asks for the newest copy and reloads once only if a new version arrived, never while typing. The unlock and settings stay. Changed in all six engines and the VCF page.  
Where: `index.html`  
Behaviour test: `tests/refresh-on-open.test.mjs`

**#7 The PIN screen fills the whole phone and never zooms**  
Before: A small card, later a page with a white strip under it on an iPhone.  
Now: Owner's order of 30 December 2026: the PIN screen reaches from the top of the glass to its bottom edge, also when an iPhone gives the app a page that is a status bar too short. A tap never zooms. The page of the app is always a little longer than the glass, because an iPhone cuts only a shorter one: so the tabs stand on the bottom edge too.  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#8 A match in Auto Parlay whose line moved since**  
Before: A match that Auto Parlay predicted itself is not refreshed when the line moves, until you tap Predict.  
Now: It says "The line moved, tap Predict". Nothing is predicted again by itself: that is the owner's rule. Basketball looks at the lines when it books. Football has no Auto Parlay run.  
Where: `index.html`  
Behaviour test: `tests/list-fixes.test.mjs`

**#9 The PIN is taken on the Cloudflare address of the engine**  
Before: The check of note 564 knew only the GitHub address and the Worker's own copy. The owner opens the engines from their Cloudflare Pages address, so the right PIN was refused on the owner's own phone as soon as the last 12-hour unlock ended, in all six engines.  
Now: The Cloudflare Pages address of each engine (and its previews) and the GitHub address are the engine's own page. Another website is still refused, also one whose name only looks like ours. The message names the address of the page, so a screenshot tells what is wrong.  
Where: `worker/engine-lock.js`  
Behaviour test: `tests/list-fixes.test.mjs`

**#10 Small buttons, a bigger area for the finger**  
Before: Some buttons in Auto Parlay were small for a finger.  
Now: The look is the same. A bigger area around each button reacts, as far as the next button allows. The lock icon stays as ordered. The owner's choice of 27 December 2026, the same in all six engines.  
Where: `index.html`  
Behaviour test: `tests/touch-area-page.test.mjs`

**#11 A tap on the league that is already chosen loads its games once more**  
Before: A tap on the chosen league did nothing, so a list that had not loaded could not be asked for again. In basketball a load could also be dropped without a word when the page was wiped right after the tap.  
Now: Owner's order of 27 December 2026: "Yes, fix them all, then relock and push to main". Every tap on a league loads its games. In basketball the load is kept as long as that league is still chosen.  
Where: `index.html`  
Behaviour test: `tests/games-used-page.test.mjs`

**#12 Saved numbers are not used once one of the teams has played since**  
Before: Numbers that were saved by the automatic run were used for hours, also when one of the teams had played a game in the meantime.  
Now: Owner's order of 27 December 2026: "Yes, fix them all, then relock and push to main". The coming games of both teams are kept with the numbers. Once such a game is over, everything is fetched again, on the phone and in the background run. Football has no saved numbers: all of its predictions are made anew every hour.  
Where: `index.html`  
Behaviour test: `tests/games-used-page.test.mjs`

**#13 A box never calls the games of an earlier season verified**  
Before: The box said 5/5 VERIFIED while some of the five games were from an earlier season.  
Now: Owner's order of 27 December 2026: "Yes, fix them all, then relock and push to main", on the last-5 window of 31 December 2026 (note #46). The box says "3/5 THIS SEASON + 2 OLDER", and the list of used games marks the older ones. In basketball the home and away boxes hold games of this season only. Baseball uses the last five over the end of a season on purpose. Tennis has no seasons, and football's winter breaks are too long to tell a season by them.  
Where: `index.html`  
Behaviour test: `tests/games-used-page.test.mjs`

**#14 A cell without a value shows the word "NaN"**  
Before: Beside NO PLAY stood the word "NaN", so a cell without a value was made to show a dash.  
Now: Owner's order of 28 December 2026: NaN wherever a value is missing. A cell without a value shows NaN. Older records that hold a dash, or the word in any case, are shown as NaN too.  
Where: `shared/table-view.js`  
Behaviour test: `tests/table-view.test.mjs`

**#15 NaN wherever a value is missing**  
Before: Missing values stood as a dash in the table, the Edge Lab, the report, Auto Parlay and the copied slip.  
Now: Owner's order of 28 December 2026: every missing value is shown as NaN, in shared/table-view.js, shared/edge-lab.js and the page itself. An older dash and the word NaN are both read as missing, so neither stands as a name, a grade or a value. Numbers, picks and calculations did not change.  
Where: `index.html`  
Behaviour test: `tests/table-view.test.mjs`

**#16 Design choice of the owner: no list "Games used" on the page**  
Before: The list of the games behind the numbers stood under the boxes.  
Now: It is not shown in any engine. The engine still knows the games: the rest days, the count beside a box and the test "has a team played since" work as before.  
Where: `shared/games-used.js`  
Behaviour test: `tests/order2.test.mjs`

**#17 Design choice of the owner: no line about the siren under "Tracked Picks"**  
Before: A small line said what one, two and three taps on the siren do.  
Now: The line is gone. The siren works as before: one tap the raid, two taps the logs, three taps the report.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#18 The recent form counts games of this season and the last one, nothing older**  
Before: The last five games were filled up from any older season.  
Now: Owner's order of 29 December 2026: "Anything older than last season should be counted out but if it's still within the range of this current season and last then it's acceptable". One shared rule in all engines: a game of the last twelve months always counts, one older than two years never, and between them the breaks between seasons are counted (tennis: calendar years). The meetings of the two teams have their own rule, and the team ratings weigh old games down by themselves.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#19 No price kept (owner, 1 Jan 2027; supersedes price recorder)**  
Before: The recorder kept a price with every line.  
Now: Line recorder, CLV/closing and money tools deleted; odds transient only for main-line identification and the Bangbet booking payload.  
Where: `worker/lines.js`  
Behaviour test: `tests/sportybet-first.test.mjs`

**#20 No odds/price in decisions (owner, 1 Jan 2027; supersedes price rule)**  
Before: A pick without a price was NO PLAY.  
Now: Value door deleted: no odds/price in decisions, display or settings; projection is ratings alone, edge is fair line less Bangbet line in runs.  
Where: `shared/bz-formula.js`  
Behaviour test: `tests/sportybet-first.test.mjs`

**#21 No price-pay gate (owner, 1 Jan 2027; supersedes)**  
Before: A pick its price could not pay was no pick.  
Now: No EV/price gate anywhere; percentage edge thresholds decide: total 3.3% of line, first-five/team 4.7% of line, run line 3.4% of expected-total base, shown in runs.  
Where: `shared/bz-formula.js`  
Behaviour test: `tests/sportybet-first.test.mjs`

**#22 Wide line ranges: no block any more**  
Before: A line typed as a range, such as 5.5-11.5, was thrown away without a word. There was never a wide-range block here.  
Now: Owner's order of 29 December 2026: a range, however wide, is no reason for NO PLAY. The middle of it is the line, and the projection and the needed edge decide. The bookmakers' own lines come in as one number, so this is about typed lines only.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#23 Decided by the owner: a slip starts with eight legs and shows no price**  
Before: Reviews wanted fewer legs at the start, and the joint chance, price and return on the slip.  
Now: The owner decided it on 29 December 2026: eight legs stay the start (yes to keep eight), and no joint chance, price or return is shown (no). The owner can still choose any number of legs.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#24 Owner's order of 29 December 2026: a server without a PIN locks itself**  
Before: When the PIN was taken off the server, every question about data was answered to anybody.  
Now: Without a PIN nothing is answered but the lock's own two questions and the sign of life. No PIN and no made-up unlock opens it. All six engines the same. The tests of other parts run a server without a PIN; they set a mark inside their own process, which no setting, address or request can do, and which never opens a server that has a PIN.  
Where: `worker/engine-lock.js`  
Behaviour test: `tests/no-pin-shut.test.mjs`

**#25 One unlock counts for its 12 hours and the lock is never seen meanwhile**  
Before: Since 29 December 2026 the app was covered at each start until the server had confirmed the unlock. The PIN screen or its cover flashed each time the sport was changed or the app was opened again.  
Now: Owner's order of 30 December 2026: while this phone holds an unlock that has not ended, the app opens at once and no lock and no cover is seen, at a new start and when the sport is changed. The server is asked meanwhile: when it says that the unlock does not count, the PIN screen comes. A server that can not be reached closes nothing and is asked again by itself. An unlock from another tab opens a standing PIN screen only after the server has said yes. A server without a PIN opens nothing. This replaces the owner's order of 29 December 2026. All six engines the same.  
Where: `tools/engine-lock.client.js`  
Behaviour test: `tests/lock-check-page.test.mjs`

**#26 Design 1: five tabs at the bottom of Home, a slide goes back**  
Before: The tabs stood on every page and jumped or were cut on the phone. Their order was Home, Parlay, Picks, Results, More.  
Now: Owner's order of 30 December 2026: Home, Picks, Results, Parlay and More, in this order, stand at the bottom of Home and of no other page. On every other page a slide goes one step back, to the right as well as to the left (owner's order of 30 December 2026: both sides), also from a page opened inside another. The refresh button stands in the header, nothing floats over the page. The cross of a page is not seen, a keyboard and a screen reader still find it. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#27 Home is the engine's own first page**  
Before: The first page showed the games of the day as cards.  
Now: Owner's order of 30 December 2026: the old Home is back: League Tier, the lines, both teams, H2H, and the buttons under them. The tabs at the bottom stay. The header, as on all pages, is a straight red band without round corners, up to the top of the glass (owner's words of 30 December 2026: "Header still round"), with the warning sign exactly in the middle, then the ball of the sport with its arrow immediately before the debug button, and the refresh button last. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#28 Tracked Picks is the engine's own table**  
Before: Each match was a card.  
Now: Owner's order of 30 December 2026: the old table is back. The header is the new one, with the round Military Raid button beside the refresh button. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#29 Design 4: Results as cards**  
Before: A table with the number of the row before each match.  
Now: The same rows as cards, with the league's flag and how much was won today. The counting is the engine's own, nothing was changed in it. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#30 Auto Parlay is the engine's own page**  
Before: Its buttons stood in another order and the picks were cards.  
Now: Owner's order of 30 December 2026: the old Auto Parlay is back, with all its buttons at their old places, under the new header. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#31 The debug button and Military Raid stand in the headers, More holds the rest**  
Before: More held Military Raid, the debug page and copy too.  
Now: Owner's order of 30 December 2026: the debug page opens with its microscope in the header of Home, right after the ball of the sport, Military Raid with its light in the header of Tracked Picks; the message of Military Raid stands exactly in the middle of the page. More holds the engine report, the learning page, backup, the notifications and the dark look. It has no Lock now and no list of the engines: two quick taps on the refresh button lock, and the ball changes the sport. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#32 Design 7: the dark look has a switch**  
Before: Only the phone decided whether the page was dark.  
Now: A switch under More. Without a choice the phone decides, as before. The choice is kept on the phone. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#33 Design 8: the keys of the PIN are as big as those of the phone**  
Before: A small box and the keyboard of the phone, later keys that were too small.  
Now: Owner's order of 30 December 2026: nine round keys as big as on the iPhone's own screen, a dot for each of the six digits, and the words of the lock above them. The key with the tick is the Unlock button, and the PIN is written nowhere. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#34 Design 9: the ball in the header leads to all six sports**  
Before: Each engine had only its own address.  
Now: A tap on the ball shows the six balls, a tap on one changes the whole page to that sport. On basketball's address the five others stand in folders of it, so the app stays open; the app starts with basketball. Opened at its own address, an engine leads to the others at theirs. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#35 One PIN opens all six on the shared address**  
Before: Each sport would have asked for the PIN again.  
Now: After an unlock on basketball's address the five others are unlocked too, each by its own server. A server that says no is asked once, and that sport asks for its PIN itself. Two quick taps on the refresh button lock all six. The PIN is not kept, only the unlock that each server gave. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#36 The button of Auto Parlay is called Predict**  
Before: For one day it was called Build my slip.  
Now: Owner's order of 30 December 2026: with the old page its old name is back, on the button and in every message that names it. Football has no such button.  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#37 A tap on a league shows its matches at once**  
Before: The matches often stood there only after a second or third tap. The league of the last visit came back after a reload.  
Now: Owner's order of 30 December 2026: a tap on a league opens the list of its matches by itself, and the list fills by itself while the matches are still being read. After a reload or a refresh no league is chosen and the day is Today. The same text in all six engines (shared/match-list.js).  
Where: `index.html`  
Behaviour test: `tests/first-tap-page.test.mjs`

**#38 A chosen match that is predicted already shows its table at once**  
Before: The table came only after Run. A box told that saved stats were used and offered to read them again.  
Now: Owner's order of 30 December 2026: choosing a match that is predicted already fills its boxes and shows its output table by itself, as if Run was pressed. It is only shown: no pick is saved and the learner sees nothing before Run. Run reads only the lines of now, at most once a minute, and predicts again. There is no card of the ready prediction, no text about saved stats and no button Refresh stats. All six engines the same.  
Where: `index.html`  
Behaviour test: `tests/instant-page.test.mjs`

**#39 A count is shown only when it is right**  
Before: The numbers of the picks showed what the phone remembered and changed a moment later.  
Now: Owner's order of 30 December 2026: the counts on Tracked Picks and Results wait until they are certain; a number that will change is never shown first. The same text in all six engines (shared/table-view.js).  
Where: `index.html`  
Behaviour test: `tests/first-count-page.test.mjs`

**#40 A new line replaces the pick: one row for a game and market**  
Before: The same game and market could stand in Tracked Picks two, three and four times, each with another opening line: a phone that had not read the saved picks yet took the newest prediction in as a second pick.  
Now: Owner's order of 30 December 2026: the same market of the same game is one pick. A new line takes the place of the old one in the same row, and "Opening line" stays beside it. Two open picks of one game and market become one again on every phone: the one made first stays. When the new line gives NO PLAY the pick leaves the table at once, and it comes back when it plays again before the game starts.  
Where: `shared/line-watch.js`  
Behaviour test: `tests/one-row.test.mjs`

**#41 Every predicted game is looked at again every ten minutes**  
Before: Lines of games that were predicted already were looked at once an hour.  
Now: Owner's order of 30 December 2026: "Every already predicted games should fetch new lines for all the matches already predicted every 30mins. Or even 5 or 10mins". The background job looks every ten minutes and predicts the games whose line moved. The phone takes the new pick over by itself.  
Where: `.github/workflows/shadow-run.yml`  
Behaviour test: `tests/every-ten.test.mjs`

**#42 SportyBet read alone (owner, 2 Jan 2027; supersedes Bangbet read alone)**  
Before: Only Bangbet was read for lines.  
Now: Only the SportyBet catalogue is read for lines and booking IDs; no other bookmaker is read. Odds ride along for display only and never decide a pick or get stored with one.  
Where: `worker/bz-worker-01.js`  
Behaviour test: `tests/sportybet-first.test.mjs`

**#43 Auto Parlay slip mixed over leagues and markets, odds display only (owner, 2 Jan 2027; supersedes no-price slip)**  
Before: The slip held only picks that passed an EV/value check at a known price.  
Now: Owner, 2 Jan 2027: odds are display only, never a decision. The slip takes the strongest picks of all chosen leagues together, ranked by win chance; each time a league or a market stands on it already, another pick of it counts one point of chance less, and of one game the market that fits the others is taken. Never filled up; the owner can set the number of legs. Booking is a SportyBet code of at most 50 games made from catalogue IDs, which Diana books on SportyBet directly.  
Where: `index.html`  
Behaviour test: `tests/sportybet-first.test.mjs`

**#44 No price receipt (owner, 1 Jan 2027; supersedes)**  
Before: Every pick kept a price receipt.  
Now: Price receipt deleted from page, worker and storage; evidence rows carry market, line, pick, edge runs and percentages only.  
Where: `parts/08-engine/06-bz-batch2.js`  
Behaviour test: `tests/sportybet-first.test.mjs`

**#45 What the learners really did stands on top of the Learning page (owner, 31 Dec 2026)**  
Before: The page counted the live changes in one of its boxes; what the last change was had to be looked up in the logs further down.  
Now: Owner's order of 31 December 2026 ("fix / implement everything 100%", Part 13 of the owner's document): the first lines of the Learning page say whether anything learned plays now (TESTING, LIVE or OFF), how many learned changes are applied, and the last one with its day and its number of games. The count is the same as in the box below. Nothing is rounded up: 0 stays 0, a day or a number that was not recorded is said to be so, a count that could not be read is NaN. It shows only; no learner changes anything it did not change before. The same text in all six engines (shared/learner-honest.js).  
Where: `index.html`  
Behaviour test: `tests/learner-honest.test.mjs`

**#46 All six engines stripped to last 5 only (owner, 31 Dec 2026)**  
Before: Form, meetings and inputs used a wider window in places.  
Now: Every engine uses last 5 only: form, meetings, inputs, gates and presentation. Zero trace of the old window anywhere. Locked rules stay.  
Where: `shared/one-rule.js`  
Behaviour test: `tests/shared-same.test.mjs`

**#47 Staking is deleted for good (owner, 31 Dec 2026)**  
Before: The measuring tool of the value levels held empty places for a bankroll, a unit and loss limits, and a few texts spoke of staking.  
Now: Owner's ruling of 31 December 2026: "Staking: delete it permanently. I will not give staking amounts. Remove it entirely, not just switched off." No engine has a place for an amount, works one out or advises one. Owner, 1 Jan 2027: no least-price rule either; no odds or price decides, is shown, or is kept. The word "stake limit" stays only where a bookmaker itself refuses a slip for that reason.  
Where: `tests/no-staking.test.mjs`  
Behaviour test: `tests/no-staking.test.mjs`

**#48 SportyBet catalogue market check (owner, 2 Jan 2027; supersedes market-level check)**  
Before: Only exact SportyBet-listed lines were predicted.  
Now: Cached SportyBet catalogue checked at market level before predicting; unlisted market is NO PLAY for that market only, exact SportyBet line never required, minimal SportyBet calls.  
Where: `parts/08-engine/04-sportybet-first.js`  
Behaviour test: `tests/sportybet-first.test.mjs`

**#49 MLB only, ratings prior labelled (owner, 31 Dec 2026)**  
Before: Approved full-close decision.  
Now: Owner approved 31 Dec 2026: MLB only until sealed; ratings/GLM labelled history priors exempt, last-5 gate/display unchanged.  
Where: `parts/08-engine/05-bz-batch1.js`  
Behaviour test: `tests/batch1-correctness.test.mjs`

**#50 Stale/absent SportyBet catalogue NO PLAY that market (owner, 1 Jan 2027; supersedes)**  
Before: Unknown or non-exact catalogue blocked everything.  
Now: Stale or absent catalogue is NO PLAY for each affected market only, manual lines included; other listed markets still play.  
Where: `parts/08-engine/04-sportybet-first.js`  
Behaviour test: `tests/sportybet-first.test.mjs`

**#51 Intervals calibration, no EV margin (owner, 1 Jan 2027; supersedes EV part)**  
Before: EV-margin gate beside calibration.  
Now: Calibration of our own chance and intervals stay; EV margin, de-vig and market prior deleted.  
Where: `parts/08-engine/07-bz-batch3.js`  
Behaviour test: `tests/sportybet-first.test.mjs`

**#52 Context adapters free (owner, 31 Dec 2026)**  
Before: Approved full-close decision.  
Now: Weather/umpire/platoon/bullpen/rest/doubleheader/opener capped live unknown wider; MLB Stats personal-use labelled budgeted, MET free. Owner, 1 Jan 2027: the odds adapter is deleted; no odds source is read.  
Where: `parts/08-engine/08-bz-batch4.js`  
Behaviour test: `tests/batch4-context.test.mjs`

**#53 Learner honesty monitor parlay, no price (owner, 1 Jan 2027; supersedes price part)**  
Before: Parlay joint EV used price.  
Now: Joint chance stays internal; no price/EV in slip ranking or text; slip ranked by win chance.  
Where: `parts/08-engine/09-bz-batch5.js`  
Behaviour test: `tests/sportybet-first.test.mjs`

**#54 Evidence settlement, no closing (owner, 1 Jan 2027; supersedes closing part)**  
Before: Closing slots T-60/15/last with receipt.  
Now: Immutable evidence without receipt/q/closing; settlement listed-pitcher void not push.  
Where: `parts/08-engine/06-bz-batch2.js`  
Behaviour test: `tests/sportybet-first.test.mjs`

**#55 Diana 1 Jan 2027 decisions, baseball only**  
Before: Odds/price decided picks (value door, EV, receipt, CLV/closing), three bookmakers, SportyBet booking, exact-line SportyBet-first, 2.5 win-chance-point edge.  
Now: Superseded in part by #57 (2 Jan 2027): no odds/price in decisions stands, with odds display only; Superbet and Bangbet deleted; SportyBet catalogue lines and SportyBet booking code max 50 from catalogue IDs, Diana books directly; cached SportyBet catalogue, unlisted/stale/absent = NO PLAY that market only; winner never; last-5; percentage edge thresholds (total 3.3% of line, first-five/team 4.7% of line, run line 3.4% of expected-total base), edge and need shown in runs.  
Where: `parts/08-engine/04-sportybet-first.js`  
Behaviour test: `tests/sportybet-first.test.mjs`

**#56 Main line only, SportyBet market only (owner, 1 Jan 2027)**  
Before: Every Bangbet ladder line of a SportyBet-listed market was judged and the best percentage edge could replace the main line; a refused booking leg could move to alternate lines, and predict could skip the SportyBet check when no catalogue was passed.  
Now: Owner order 1 Jan 2027, baseball only, as superseded by #57: main line only, no alternate low lines. The pick is judged on the SportyBet catalogue main line (an integer main line keeps the locked half point in the pick's favour only when SportyBet lists that half line, never a whole number and never a made-up selection); if the main line is NO PLAY it stays NO PLAY and no alternate ladder line is judged to rescue it. SportyBet market only: a market SportyBet does not list, or a stale/absent catalogue, is NO PLAY for that market only, checked on every prediction. A refused/moved booking leg may go only to the exact pick line or the main line of now. Saved alternate-line picks are corrected back to the main line. Odds display only, Bangbet/Superbet deleted, SportyBet code max 50, percentage edges, winner never and last-5 stand.  
Where: `parts/08-engine/04-sportybet-first.js`  
Behaviour test: `tests/sportybet-first.test.mjs`

**#57 SportyBet booking direct, catalogue IDs, odds display only (owner, 2 Jan 2027)**  
Before: Bangbet lines and a Bangbet booking code of at most 50 games, which Diana converted to SportyBet herself; no odds shown.  
Now: Owner, 2 Jan 2027, baseball only: Diana books SportyBet directly. The booking code is made from the SportyBet catalogue IDs of the pick (event, market, specifier, outcome), main line/market only, at most 50 legs; a refused leg may move only to the exact pick line or the main line of now. Odds are shown beside the pick for display only: they never decide a pick, are never stored with a pick and are never sent in the booking payload. Bangbet is deleted; winner never, last-5 and percentage edge thresholds stand.  
Where: `worker/book.js`  
Behaviour test: `tests/sportybet-first.test.mjs`

**#58 Single tap SportyBet only, double tap Bangbet (owner, 2 Jan 2027)**  
Before: One tap on Book on SportyBet made the SportyBet code only and Bangbet was deleted (#1/#57), so there was no Bangbet code at all.  
Now: Owner 2 Jan 2027 supersedes the Bangbet-deleted part of #1/#57, baseball only: a single tap on Book on SportyBet books SportyBet only and shows only SportyBet's own code; double-tapping the same button within 350ms books Bangbet only instead (baseball sr:sport:3, shared/slip-bangbet.js joined again). No Bangbet backup is made automatically, including Split and Random, which stay SportyBet only. Lines still come from the SportyBet catalogue, main line/market only, odds display only and never deciding a pick. A booking code shows once, never duplicated.  
Where: `parts/14-auto-parlay/12-book-slip-now.js`  
Behaviour test: `tests/slip-bangbet.test.mjs`

**#59 Slip odds header, Forget clears codes, manual Release (owner, 2 Jan 2027, all engines)**  
Before: Slip header showed only the leg count with no total odds; Forget all predictions kept booking codes; a paused league could only come back by itself.  
Now: Owner, 2 Jan 2027, all engines, baseball copy: slip header reads exactly Slip · 3 Legs · Odds 5.29, total odds (product of the legs' display odds, display only, never a decision, never invented when a leg has none) shown before booking and in the copied slip. Forget all predictions clears booked and random/split codes too. A paused league has a manual Release button (League trust table and Edge Lab Auto-Pause); it reopens at once on this phone, shadow learning continues, and a later new pause holds it again.  
Where: `parts/14-auto-parlay/11-render-book.js`  
Behaviour test: `tests/owner-jan2-slip-release.test.mjs`
