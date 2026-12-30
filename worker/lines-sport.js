/* Design: What the line recorder has to know about Baseball. The market numbers are SportyBet's own (Sportradar's), so a line of every bookmaker
   stands under the same number, extra innings counted unless it says otherwise:
     251 winner    256 run line    258 total    260, 261 runs of the home and away team    264 odd or even
     276 total, 275 run line of the first five innings */
export const PREFIX = "bz/v1/lines/", SPORTRADAR = 3;
export const BLOCKED = /simulated|\bsrl\b|virtual|esport|cyber/i;
/* the markets that are kept */
export const SPORTY = ["258", "276", "260", "261", "256", "251", "275"];
/* markets seen from the home side, the pairs that change places when a bookmaker lists the teams the other way round, and the markets that say how early a game was seen.
   MOVE: a line that shifts less than this is no move */
export const SIDED = /^(251|256|275)$/, SWAP = { 260: "261", 261: "260" }, FULL = ["251", "256", "258"], TOTAL = "258", MOVE = 0.25;
/* how a game can end (status in Sportradar's list): after nine innings, after extra innings */
export const ENDED = [100, 110], VOID = [70, 80, 90, 91, 92, 93];
/* saved answers of the bookmaker that was read until 30 December 2026, which nothing uses any more */
export const OLD = [PREFIX + "raw/cb-", "bz/v1/sb/cb-supplement.json", "bz/v1/sr/day-"];
