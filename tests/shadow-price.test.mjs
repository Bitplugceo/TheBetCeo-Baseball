import "./no-pin-open.mjs";
/* LOCKED #42: a prediction that is saved without a price of its own gets the price of another bookmaker at exactly the same market, line and side, with that bookmaker's name and the age of the price.
   It is for the shadow measurement only: no bookmaker is asked for it, no line and no pick changes, no phone gets it. Made-up games and prices.
   Run: node tests/shadow-price.test.mjs */
import W from "../worker/bz-worker.js"; import { BOOKS_PREFIX } from "../worker/books.js"; import { learnPost, savedPredictions } from "../worker/learn.js";
const now = Date.now(), H = 36e5, M = 6e4, kept = (id, p, o) => JSON.stringify(Object.assign({ v: 1, book: "bangbet", id: String(id), at: now - 12 * M, start: now + 2 * H, home: "Red Lions", away: "Blue Tigers", p }, o));
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) pass++; else { fail++; console.log("FAIL " + n + (d !== undefined ? " | " + JSON.stringify(d).slice(0, 500) : "")); } };
let asked = 0; globalThis.fetch = async () => { asked++; throw new Error("nobody is asked"); };
const mem = () => { const m = new Map(); let n = 0; return { m, get: async (k) => { const o = m.get(k); return o ? { etag: o.etag, uploaded: new Date(), text: async () => o.body } : null; }, put: async (k, b, o) => { const c = m.get(k), i = o && o.onlyIf; if (i && (i.etagDoesNotMatch === "*" && c || i.etagMatches && (!c || c.etag !== i.etagMatches))) return null; m.set(k, { body: String(b), etag: "e" + ++n }); return { etag: "e" + n }; }, delete: async (k) => { for (const x of [].concat(k)) m.delete(x); }, list: async ({ prefix }) => ({ objects: [...m.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key, uploaded: new Date() })), truncated: false }) }; };
const store = mem(), env = { BZ_BUCKET: store }, post = async (rows) => (await learnPost(new Request("https://x/", { method: "POST", body: JSON.stringify({ rows }) }), env)).body;
store.m.set(BOOKS_PREFIX + "bangbet/1001.json", { body: kept(1001, { "258|8.5": [1.85, 2.02], "256|-3.5": [1.95, 1.9], "260|4.5": [1.7, 2.2] }) }); store.m.set(BOOKS_PREFIX + "superbet/1001.json", { body: kept(1001, { "258|9.5": [2.3, 1.61] }, { book: "superbet", at: now - 40 * M }) });
const row = (mk, line, side, o = {}, fin = {}) => Object.assign({ id: "sr:match:1001", mk, t: now + 2 * H, line, edge: side === "OVER" ? 3 : -3, need: 2, thr: 2, base: 2, proj: 9, lg: "x", lk: "mlb", espnId: "401", hid: "30", mode: "x", mv: "v", play: true, at: now, fin: Object.assign({ pick: true, side, line, p: 0.56, push: 0, edge: 3 }, fin) }, o);
const rows = () => Object.assign({}, ...[...store.m].filter(([k]) => /learn\/\d/.test(k)).map(([, v]) => JSON.parse(v.body).rows)), of = (k) => rows()["sr:match:1001|" + k].fin;
const a = await post([row("ft", 8.5, "UNDER"), row("hcp", 3.5, "OVER"), row("tth", 4.5, "OVER", {}, { paid: 1.75 }), row("tta", 2.5, "OVER")]); ok("all four are saved", a.ok && a.added === 4, a);
ok("the total: the under side at the same line, with name and age", of("ft").shadowPrice.price === 2.02 && of("ft").shadowPrice.book === "bangbet" && of("ft").shadowPrice.ageMs >= 12 * M, of("ft"));
ok("the handicap: a home lead of 3.5 is the bookmaker's -3.5", of("hcp").shadowPrice.price === 1.95 && of("hcp").shadowPrice.market === "256|-3.5", of("hcp"));
ok("a prediction with its own price is left alone", of("tth").paid === 1.75 && !("shadowPrice" in of("tth")), of("tth")); ok("a market nobody shows has no price, and says why", of("tta").shadowPrice.status === "PRICE_MISSING" && !("price" in of("tta").shadowPrice), of("tta"));
ok("the prediction itself is what it was", of("ft").pick === true && of("ft").side === "UNDER" && of("ft").line === 8.5 && !("paid" in of("ft")), of("ft"));
store.m.set(BOOKS_PREFIX + "bangbet/1001.json", { body: kept(1001, { "258|8.5": [1.5, 2.6] }) }); await post([row("ft", 8.5, "UNDER")]); ok("the same prediction sent twice keeps its first look", of("ft").shadowPrice.price === 2.02, of("ft"));
await post([row("ft", 9.5, "UNDER", { at: now + 1 })]); ok("a newer prediction gets a new look, here at the second bookmaker", of("ft").shadowPrice.book === "superbet" && of("ft").shadowPrice.price === 1.61, of("ft"));
const s = await savedPredictions(env); ok("no phone gets it", s.rows.length === 4 && !JSON.stringify(s).includes("shadowPrice") && !JSON.stringify(s).includes("1.61"), s.rows[0]);
void W;
ok("no bookmaker was asked", asked === 0, asked);
console.log(`shadow price tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
