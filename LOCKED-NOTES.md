# The owner's choices

This engine starts as new: everything in it may be checked, and a fault may be reported at every place.

**Only the points below are no faults. The owner chose or decided each of them, and only the owner can change one.** Do not report them and do not change them. The code round them is no exception: it may hold faults like any other. A test holds each of them (tests/locked-notes.test.mjs).

**#1 Cloudbet's line first, SportyBet asked less often**  
Before: SportyBet's copy of a game took the place of Cloudbet's line while it was at most 45 minutes old.  
Now: By the owner's order of 24 Dec 2026 Cloudbet's line stands before SportyBet's in all five engines, whatever number a game is asked by. The main line is the pair closest to 50/50; where Cloudbet shows no price it is the line it lists first. SportyBet's stored copy gives the games Cloudbet does not list, and for 90 minutes a market Cloudbet does not list. SportyBet is asked for one page every 30 minutes, not every 10, because it refused about every second read. Booking has its own lane and does not wait for it. Since 29 December 2026, by the owner's order, every page is read again after 30 minutes, one page every ten minutes.  
Where: `worker/cb-fallback.js`

**#2 PREDICTIONS button locks the engine (design choice)**  
Before: The header button labelled PREDICTIONS (engineRelockBtn, title 'Lock the engine now') locks the engine when clicked instead of opening predictions, which audits keep flagging as a mislabelled button.  
Now: Design choice confirmed by the owner 2026-12-25: the PREDICTIONS button is the lock button on purpose. Do not flag, rename or rewire it.  
Where: `index.html`  
Behaviour test: `tests/phase5-locked-behaviour.test.mjs`

**#3 No winner market**  
Before: The owner said on 25 December 2026: no winner market in any of the five engines. Baseball still predicted the winner of the game; ice hockey only named it in its list of allowed markets; the other three had none.  
Now: No engine predicts, plays or books a market that is only on the winner. The handicap and Winner & Total stay. Winner picks of before that day keep their name and their result. Baseball still reads the bookmaker's chance on the winner, because its formula takes the expected margin from it.  
Where: `index.html`  
Behaviour test: `tests/verified-fixes.test.mjs`

**#4 Instant unlock every time, even first time on an address**  
Before: Auto-unlock only fired when the typed length matched a PIN length saved on that device/address, so on a new address (the pages.dev mirrors) or after the length was forgotten, the Unlock button had to be pressed.  
Now: Owner order 26 Dec 2026: a complete PIN unlocks by itself every time. Known length sends the moment it is complete; unknown length sends once typing pauses (or at once at 8 digits), one send per entry, wrong PIN clears for retype, button and Enter still work. TheBetCeo-Football is only a price recorder with no PIN, so it gets nothing.  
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

**#7 PIN lock is small, numeric, no zoom, instant**  
Before: The PIN page could zoom on tap and a first-time PIN waited before sending itself.  
Now: Owner order 26 Dec 2026: the lock card stays small (300px, like the engine screenshot), the PIN box always opens the numeric keyboard (inputmode numeric), the page never zooms on tap (maximum-scale=1, user-scalable=no from the first paint), and a complete PIN opens the engine by itself at once — known length on the last digit, first time after a short 400ms typing pause. Changed in all five engines and the VCF admin lock (which also has a visible close ✕).  
Where: `index.html`  
Behaviour test: `tests/pin-own-page.test.mjs`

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
Before: The box said 10/10 VERIFIED while some of the ten games were from an earlier season.  
Now: Owner's order of 27 December 2026: "Yes, fix them all, then relock and push to main". The box says "6/10 THIS SEASON + 4 OLDER", and the list of used games marks the older ones. In basketball the home and away boxes hold games of this season only. Which games count did not change: ice hockey, American football and baseball use the last ten over the end of a season on purpose. Tennis has no seasons, and football's winter breaks are too long to tell a season by them.  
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
Before: The last ten games were filled up from any older season.  
Now: Owner's order of 29 December 2026: "Anything older than last season should be counted out but if it's still within the range of this current season and last then it's acceptable". One shared rule in all engines: a game of the last twelve months always counts, one older than two years never, and between them the breaks between seasons are counted (tennis: calendar years). The meetings of the two teams have their own rule, and the team ratings weigh old games down by themselves.  
Where: `index.html`  
Behaviour test: `tests/order2.test.mjs`

**#19 The price is kept with every line the recorder sees**  
Before: The recorder kept prices only for the first and the last look at a game. A pick made in between had no price: 189 of 1,841 played picks in basketball had one.  
Now: Owner's order of 29 December 2026: "if price is available then record it". Every move of the main line keeps both prices, and a price that changes by 0.05 or more is written down too. The price of a pick is the one that stood at its line when it was made, SportyBet's first, else Cloudbet's; else the first or last look as before. Without any price the pick stays as it is.  
Where: `tools/money-core.mjs`  
Behaviour test: `tests/order2.test.mjs`

**#20 Design choice: the price is known to the engine only and is never shown, and no price stops no pick**  
Before: Not a fault. Audits asked for the price, the breakeven or the expected return beside a pick, and for no pick without a price.  
Now: Owner's order of 29 December 2026: "let it be known to the engine alone it should never show"; "if the engine has tried all it's possible best and still can't find prices then let it predict like that". The price is recorded with the lines, no page shows it beside a pick, and a pick without one is made as always, also on a line Cloudbet has suspended. Do not report this again.  
Where: `shared/price-rule.js`  
Behaviour test: `tests/order2.test.mjs`

**#21 A pick that its own price can not pay is no pick**  
Before: Nothing asked whether the price pays for the win chance: a pick of 62% was played at 1.45 too, where it loses money by its own number.  
Now: Owner's order of 29 December 2026: "if price is available use it, if not then let it work like that". After all other rules, a pick with a known price stays only when the win chance it is played on, times that price, is at least 1; else it is NO PLAY with the reason in words, without the number. No price, a suspended line or a line typed by hand: made as always. The stricter form, with the learned honest chance or a margin on top, is NOT used: it is measured every day by the money job (chance times price, kept against dropped, 300 games needed) and tells when it is proven. The learner goes on judging the line alone.  
Where: `shared/price-rule.js`  
Behaviour test: `tests/order2.test.mjs`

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

**#25 Owner's order of 29 December 2026: the app opens only when the server has said that the unlock counts**  
Before: A phone that held any saved unlock, also a made-up one, opened the app at once, also without the server. Somebody with the open phone in the hand could see what is saved on it. On a server without a PIN the page opened by itself.  
Now: At each start the PIN screen stands over the app with "Checking your unlock…" until the server has said yes, usually well under a second. While the server can not be reached the app stays shut, the unlock is kept, and it is asked again by itself (after 3, 6, 12, 24, then every 30 seconds, and as soon as the phone is online). An unlock from another tab is asked for too. A server without a PIN opens nothing. The owner knows and accepts that the app does not open while the server is down. All six engines the same.  
Where: `tools/engine-lock.client.js`  
Behaviour test: `tests/lock-check-page.test.mjs`

**#26 Design 1: five tabs at the bottom**  
Before: The pages were reached with small buttons in the header, one inside the other.  
Now: Home, Parlay, Picks, Results and More stand at the bottom of every page. The refresh button stands in the header, nothing floats over the page. The cross of a page is not seen any more, a keyboard and a screen reader still find it. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#27 Design 2: today's games on the first page**  
Before: The first page showed empty boxes, the games stood two taps away.  
Now: The games of today, tomorrow or all days as cards, with the league, the start, both teams, the best pick and its grade. What starts first stands first, what runs stands last, what is over is gone. A league or a team can be searched. The boxes of the engine stand under "Predict by hand". The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#28 Design 3: Tracked Picks as cards**  
Before: A table of eight small columns.  
Now: Each match is a card with its picks. The first tap opens a pick, only the second reaches Won, Lost or Delete, so nothing is deleted by accident. The open pick stays open when the list is drawn again. The four numbers stand on top. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#29 Design 4: Results as cards**  
Before: A table with the number of the row before each match.  
Now: The same rows as cards, with the league's flag and how much was won today. The counting is the engine's own, nothing was changed in it. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#30 Design 5: Auto Parlay with one tap for the day**  
Before: Eleven small buttons above the table.  
Now: Today and Tomorrow are two buttons, the number of picks has a box of its own, what is seldom used stands under Settings, the picks are cards. The buttons are the engine's own, only their place is new. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#31 Design 6: a page for one match, and the page More**  
Before: A tap on a match filled the boxes and led to a long table.  
Now: The match page shows the best pick with its win chance and then every market, each with a bar. A match that does not load says so and offers to try again. More holds Military Raid, the debug page, copy, backup, the reports, the notifications, the dark look and Lock now. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#32 Design 7: the dark look has a switch**  
Before: Only the phone decided whether the page was dark.  
Now: A switch under More. Without a choice the phone decides, as before. The choice is kept on the phone. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#33 Design 8: big keys for the PIN**  
Before: A small box and the keyboard of the phone.  
Now: Nine big keys, a dot for each digit, and the words of the lock above them. The engine's own lock does the work as before: a right PIN opens by itself, the key with the tick is the Unlock button, and the PIN is written nowhere. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#34 Design 9: the ball in the header leads to all six sports**  
Before: Each engine had only its own address.  
Now: A tap on the ball shows the six balls, a tap on one changes the whole page to that sport. On basketball's address the five others stand in folders of it, so the app stays open; the app starts with basketball. Opened at its own address, an engine leads to the others at theirs. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#35 One PIN opens all six on the shared address**  
Before: Each sport would have asked for the PIN again.  
Now: After an unlock on basketball's address the five others are unlocked too, each by its own server. A server that says no is asked once, and that sport asks for its PIN itself. Lock now locks all six. The PIN is not kept, only the unlock that each server gave. The same text in all six engines (shared/look.js and shared/look.css).  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`

**#36 The button of Auto Parlay is called Build my slip**  
Before: It was called Predict, on a page where everything is predicted.  
Now: The button and the messages that name it say Build my slip. What it does is the same. Football has no such button.  
Where: `index.html`  
Behaviour test: `tests/look-page.test.mjs`
