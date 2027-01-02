/* Design (owner, 1 Jan 2027): the line recorder is deleted with CLV/closing. Raw bookmaker pages and
   answers (which carry odds) are no longer stored. These exports stay as no-ops so callers do not break;
   historical pieces already in the bucket are left untouched. */
import { PREFIX } from "./lines-sport.js";
const JSON_TYPE = { httpMetadata: { contentType: "application/json" } };

/* SportyBet's page that the timer has just read, as { text, page, at } */
/* the moment stays the last thing in the name; a later page has its number in front of it, so two pages of one moment do not write over each other */
const piece = (bucket, src, at, head, text, page = 1) => bucket.put(PREFIX + "raw/" + src + (page > 1 ? "-p" + page : "") + "-" + at + ".json", '{"v":1,"src":"' + src + '","at":' + at + "," + head + ',"raw":' + text + "}", JSON_TYPE);
/* cut off or no list at all: such a text would make a piece that nobody can read */
const whole = (t) => t[0] === "{" && t.trimEnd().endsWith("}");
export async function linesPage(bucket, page) { return false; }

export const BOOK_SRC = { sportybet: "sb" };
export async function linesBooks(bucket, got, now = Date.now()) { return {}; }
