/* Design (owner, 1 Jan 2027): the line recorder is deleted. Only the historical bucket
   prefix remains, so old pieces stay addressable; no market list is kept here and the
   winner is never read. Played markets live in worker/books-sport.js. */
export const PREFIX = "bz/v1/lines/";
