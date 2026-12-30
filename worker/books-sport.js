/* Design: what books.js has to know about baseball. The numbers are SportyBet's own (Sportradar's), extra innings counted unless it says otherwise:
     251 winner    256 run line    258 total    260, 261 runs of the home and away team    276 total, 275 run line of the first five innings */
const OU = ["12", "13"], HA = ["1714", "1715"], WIN = ["4", "5"];
export const PREFIX = "bz/v1/books/", SPORT = 3, PER_RUN = 4, BLOCKED = /simulated|\bsrl\b|virtual|esport|cyber/i;
/* how many hours ahead the timer reads, and after how many minutes a game that starts later than in 6 hours is read again. The page's list carries the lines, and the games are few: each is read often enough to count (90 minutes) */
export const AHEAD_H = 48, FAR_MIN = 65;
export const MARKETS = { 258: [OU, "total"], 276: [OU, "total"], 260: [OU, "total"], 261: [OU, "total"], 256: [HA, "hcp"], 275: [HA, "hcp"], 251: [WIN, null] };
/* what the page is given, with the name of each market. H and A stand for the two teams. The other markets are read but not given: the page has no box for them */
export const NAMES = { 258: "Total (incl. extra innings)", 276: "Innings 1 to 5 - total", 260: "H total (incl. extra innings)", 261: "A total (incl. extra innings)", 256: "Handicap (incl. extra innings)", 251: "Winner (incl. extra innings)" };
export const SPORT_NAME = "Baseball", PART_WORD = "inning";
/* a game with this many of the usual markets needs no second bookmaker; the first five innings are shown by few */
export const FULL = 5, FEW = ["276", "275"];
export const SUPER = { sport: 20, markets: { 1145: ["258", ""], 1138: ["260", ""], 1142: ["261", ""], 1143: ["256", ""], 1157: ["251", ""] } };
/* where the app asks its server for games and lines, read by tools/lines-check.mjs; fair: the page also gets the bookmaker's own chance of each side */
export const APP = { list: "/sporty/bz/list", one: "/sporty/bz/event?id=", fair: true };
