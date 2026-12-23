/* Design: Past MLB games from ESPN's free feed, one small row for each: score by inning, every pitcher's line, the line-up, the ground, the umpire and the
   bookmakers' first and last lines. node tools/mlb-games.mjs <folder> <season> [season ...] ; a game that is already in the file is not asked again. */
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const BASE = "https://site.api.espn.com/apis/site/v2/sports/baseball/mlb/", num = (v) => { const n = Number(String(v ?? "").replace(/^[ou+]/i, "")); return v === null || v === undefined || v === "" || !Number.isFinite(n) ? null : n; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function ask(url, tries = 5) {
  for (let i = 0; ; i++) {
    try { const r = await fetch(BASE + url, { signal: AbortSignal.timeout(30000) }); if (r.ok) return await r.json(); if (r.status === 404 || r.status === 400) return null; throw new Error("http " + r.status); }
    catch (e) { if (i >= tries - 1) throw e; await sleep(700 * 2 ** i); }
  }
}
/* "5.2" innings are 17 outs */
export const outsOf = (ip) => { const m = /^(\d+)(?:\.([012]))?$/.exec(String(ip ?? "").trim()); return m ? 3 * Number(m[1]) + Number(m[2] || 0) : null; };
/* one bookmaker's lines as [home price, away price, total, over, under, home run line, its price, away's price], American prices */
function book(p) {
  const H = p.homeTeamOdds || {}, A = p.awayTeamOdds || {}, side = (k, w, at, what) => num(p[k] && p[k][w] && p[k][w][at] && p[k][w][at][what]);
  const set = (at) => [side("moneyline", "home", at, "odds"), side("moneyline", "away", at, "odds"), side("total", "over", at, "line"), side("total", "over", at, "odds"), side("total", "under", at, "odds"), side("pointSpread", "home", at, "line"), side("pointSpread", "home", at, "odds"), side("pointSpread", "away", at, "odds")];
  const close = set("close"), open = set("open"), spread = num(p.spread), fav = H.favorite === true ? -1 : A.favorite === true ? 1 : 0;
  const rest = [num(H.moneyLine), num(A.moneyLine), num(p.overUnder), num(p.overOdds), num(p.underOdds), spread === null ? null : fav ? fav * Math.abs(spread) : spread, num(H.spreadOdds), num(A.spreadOdds)];
  return { b: (p.provider && p.provider.name) || "", c: close.map((v, i) => (v === null ? rest[i] : v)), o: open.some((v) => v !== null) ? open : null };
}
export function rowOf(id, d) {
  const h = d && d.header, c = h && h.competitions && h.competitions[0]; if (!c) return null;
  const st = (c.status && c.status.type) || {}, H = c.competitors.find((x) => x.homeAway === "home"), A = c.competitors.find((x) => x.homeAway === "away"); if (!H || !A) return null;
  const inn = (x) => (x.linescores || []).map((l) => num(l.displayValue ?? l.value)), side = (x) => ((d.boxscore && d.boxscore.players) || []).find((t) => String(t.team.id) === String(x.team.id));
  const part = (x, type) => { const t = side(x), s = t && (t.statistics || []).find((q) => q.type === type); return s ? { n: s.names, a: s.athletes || [] } : { n: [], a: [] }; };
  const pit = (x) => { const s = part(x, "pitching"), at = (a, k) => a.stats[s.n.indexOf(k)]; return s.a.filter((a) => a.stats && a.stats.length).map((a) => [Number(a.athlete.id), a.starter ? 1 : 0, outsOf(at(a, "IP")), num(at(a, "H")), num(at(a, "R")), num(at(a, "ER")), num(at(a, "BB")), num(at(a, "K")), num(at(a, "HR")), num(at(a, "PC")), a.athlete.displayName]); };
  const bat = (x) => { const s = part(x, "batting"), at = (a, k) => num(a.stats[s.n.indexOf(k)]); return s.a.filter((a) => a.stats && a.stats.length).map((a) => [Number(a.athlete.id), a.starter ? 1 : 0, num(a.batOrder) || 0, at(a, "AB"), at(a, "H"), at(a, "HR"), at(a, "BB"), at(a, "K")]); };
  const team = (x) => { const t = ((d.boxscore && d.boxscore.teams) || []).find((q) => String(q.team.id) === String(x.team.id)), g = (n) => ((((t && t.statistics) || []).find((q) => q.name === n) || {}).stats || []), v = (n, k) => { const z = g(n).find((q) => q.name === k); return z ? num(z.displayValue) : null; };
    return ["plateAppearances", "atBats", "hits", "doubles", "triples", "homeRuns", "walks", "strikeouts", "hitByPitch", "stolenBases"].map((k) => v("batting", k)); };
  const G = d.gameInfo || {}, ump = (G.officials || []).find((o) => /home/i.test((o.position && o.position.name) || ""));
  return { id: String(id), t: Date.parse(c.date), y: h.season && h.season.year, ty: h.season && h.season.type, ns: c.neutralSite ? 1 : 0, done: st.name === "STATUS_FINAL" ? 1 : 0, st: st.name, v: G.venue ? String(G.venue.id) : null, u: ump ? ump.displayName : null,
    h: String(H.team.id), a: String(A.team.id), hn: H.team.displayName, an: A.team.displayName, hs: num(H.score), as: num(A.score), ih: inn(H), ia: inn(A), ph: pit(H), pa: pit(A), bh: bat(H), ba: bat(A), th: team(H), ta: team(A), o: (d.pickcenter || []).map(book) };
}
export async function season(folder, year, log = console.log, wide = 8) {
  const file = path.join(folder, year + ".jsonl"), have = new Set(fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l).id) : []), ids = [];
  for (let m = 3; m <= 11; m++) { const d = await ask(`scoreboard?dates=${year}${String(m).padStart(2, "0")}&limit=1000`); for (const e of (d && d.events) || []) if (e.season && (e.season.type === 2 || e.season.type === 3) && e.status && e.status.type && e.status.type.completed && !have.has(String(e.id))) ids.push(String(e.id)); }
  const todo = [...new Set(ids)]; let at = 0, bad = 0; const out = fs.openSync(file, "a");
  await Promise.all(Array.from({ length: wide }, async () => { while (at < todo.length) { const id = todo[at++]; try { const r = rowOf(id, await ask("summary?event=" + id)); if (r) fs.writeSync(out, JSON.stringify(r) + "\n"); else bad++; } catch (_e) { bad++; } if (at % 500 === 0) log(year, at, "of", todo.length, "failed", bad); } }));
  fs.closeSync(out); log(year, "done:", todo.length, "asked,", bad, "failed,", have.size, "already there"); return bad;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const [folder, ...years] = process.argv.slice(2); fs.mkdirSync(folder, { recursive: true }); for (const y of years) await season(folder, y); }
