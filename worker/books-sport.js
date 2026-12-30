/* Design: what books.js has to know about baseball. The numbers are SportyBet's own (Sportradar's), extra innings counted unless it says otherwise:
     251 winner    256 run line    258 total    260, 261 runs of the home and away team    276 total, 275 run line of the first five innings */
const OU = ["12", "13"], HA = ["1714", "1715"], WIN = ["4", "5"];
export const PREFIX = "bz/v1/books/", SPORT = 3, PER_RUN = 4, BLOCKED = /simulated|\bsrl\b|virtual|esport|cyber/i;
export const MARKETS = { 258: [OU, "total"], 276: [OU, "total"], 260: [OU, "total"], 261: [OU, "total"], 256: [HA, "hcp"], 275: [HA, "hcp"], 251: [WIN, null] };
/* a game with this many of the usual markets needs no second bookmaker; the first five innings are shown by few */
export const FULL = 5, FEW = ["276", "275"];
export const SUPER = { sport: 20, markets: { 1145: ["258", ""], 1138: ["260", ""], 1142: ["261", ""], 1143: ["256", ""], 1157: ["251", ""] } };
