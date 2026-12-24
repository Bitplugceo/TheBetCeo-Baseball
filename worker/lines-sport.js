/* Design: What the line recorder has to know about Baseball. The market numbers are SportyBet's own (Sportradar's), so a line of either bookmaker
   stands under the same number, extra innings counted unless it says otherwise:
     251 winner    256 run line    258 total    260, 261 runs of the home and away team    264 odd or even
     276 total, 275 run line of the first five innings */
export const PREFIX = "bz/v1/lines/", CLOUDBET = "baseball", SPORTRADAR = 3;
const MAIN = ["moneyline", "run_line", "totals", "team_totals", "totals_innings_1_to_5"], MORE = ["handicap_innings_1_to_5"];
export const READS = {
  next: [0, 3, 15, 5, MAIN], "next more": [0, 3, 30, 10, MORE], later: [3, 10, 45, 0, MAIN], night: [10, 30, 120, 0, MAIN], days: [30, 102, 180, 0, MAIN], "days more": [3, 102, 240, 0, MORE],
};
export const BLOCKED = /simulated|\bsrl\b|virtual|esport|cyber/i;
/* SportyBet's markets that are kept, and Cloudbet's names for them. line: the name of the line in its answer; part: the name of the inning number */
export const SPORTY = ["258", "276", "260", "261", "256", "251", "275"];
export const CLOUD = {
  moneyline: { to: "251" }, run_line: { to: "256", line: "handicap" }, totals: { to: "258", line: "total" }, team_totals: { to: ["260", "261"], line: "total" },
  totals_innings_1_to_5: { to: "276", line: "total" }, handicap_innings_1_to_5: { to: "275", line: "handicap" },
};
/* markets seen from the home side, the pairs that change places when a bookmaker lists the teams the other way round, and the markets that say how early a game was seen.
   MOVE: a line that shifts less than this is no move */
export const SIDED = /^(251|256|275)$/, SWAP = { 260: "261", 261: "260" }, FULL = ["251", "256", "258"], TOTAL = "258", MOVE = 0.25;
/* how a game can end (status in Sportradar's list): after nine innings, after extra innings */
export const ENDED = [100, 110], VOID = [70, 80, 90, 91, 92, 93];
