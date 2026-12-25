/* Phase 5 cross-engine fixes, baseball issues 75-111: regression tests for the fixes applied (78,100,103,105,106,107,108,110). Made-up data only. */
import fs from "node:fs";
import assert from "node:assert";
import { rowsOf, validFinal } from "../worker/espn.js";
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const grab = (name) => { const i = html.indexOf("function " + name + "("); assert(i >= 0, name); let d = 0; const j = html.indexOf("{", i); for (let k = j; k < html.length; k++) { if (html[k] === "{") d++; if (html[k] === "}" && --d === 0) return html.slice(i, k + 1); } throw new Error(name); };
const fn = (name, extra = "") => eval(extra + "(" + grab(name).replace("function " + name, "function") + ")");
const isFiniteVal = (v) => typeof v === "number" ? Number.isFinite(v) : typeof v === "string" ? v.trim() !== "" && Number.isFinite(Number(v)) : false;
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

/* 78: blank score is not zero, in the worker rows and the live row */
const body = (hs) => ({ events: [{ id: "9", date: new Date().toISOString(), season: { type: 2 }, competitions: [{ status: { type: { name: "STATUS_FINAL", state: "post", completed: true } }, competitors: [
  { homeAway: "home", team: { id: "1", displayName: "H" }, score: hs, linescores: [0,0,0,0,0,0,0,0,0].map((value) => ({ value })) },
  { homeAway: "away", team: { id: "2", displayName: "A" }, score: "5", linescores: [1,1,1,1,1,0,0,0,0].map((value) => ({ value })) }] }] }] });
ok(rowsOf(body(""))[0].hs === null && !validFinal(rowsOf(body(""))[0]), "78 blank worker score");
ok(rowsOf(body("0"))[0].hs === 0 && validFinal(rowsOf(body("0"))[0]), "78 real shutout still final");
const bzLiveRow = fn("bzLiveRow");
const liveEv = (hs) => ({ id: "1", competitions: [{ status: { type: { name: "STATUS_FINAL", state: "post", completed: true } }, competitors: [
  { homeAway: "home", team: { id: 1 }, score: hs, linescores: [0,0,0,0,0,0,0,0,0].map((value) => ({ value })) },
  { homeAway: "away", team: { id: 2 }, score: "5", linescores: [1,1,1,1,1,0,0,0,0].map((value) => ({ value })) }] }] });
ok(bzLiveRow(liveEv(" ")).hs === null && bzLiveRow(liveEv(" ")).done === false, "78 blank live score");
ok(bzLiveRow(liveEv("0")).done === true, "78 live shutout final");

/* 100: fractional / impossible H2H scores rejected or first-five dropped */
const bzMeetingRow = fn("bzMeetingRow", "const isFiniteVal=" + isFiniteVal + ";const NaNv=NaN;");
const meet = (hs, as, q) => ({ id: 1, t: 1, h: { id: "1" }, a: { id: "2" }, hs, as, q });
ok(bzMeetingRow(meet(5.5, 3, [[1,0],[0,0],[0,0],[0,0],[0,0]]), "1") === null, "100 fractional final");
ok(bzMeetingRow(meet(-1, 3, [[0,0],[0,0],[0,0],[0,0],[0,0]]), "1") === null, "100 negative final");
const impossible = bzMeetingRow(meet(5, 3, [[9,0],[0,0],[0,0],[0,0],[0,0]]), "1");
ok(impossible && Number.isNaN(impossible.h1Home) && impossible.ft === 8, "100 first-five above final dropped");
const good = bzMeetingRow(meet(5, 3, [[2,1],[0,0],[0,0],[0,0],[0,0]]), "1");
ok(good.h1Home === 2 && good.h1 === 3, "100 valid meeting kept");
ok(/Number\.isSafeInteger\(v\)/.test(html.slice(html.indexOf("function bzH2HEvidence"), html.indexOf("function bzH2HEvidence") + 700)), "100 evidence integer values");

/* 103: display line resolver does not coerce */
const lineOf = fn("lineOf", "const isFiniteVal=" + isFiniteVal + ";");
ok(lineOf({ marketKey: "ft", line: [220], pick: "OVER 8.5" }) === "8.5", "103 array line");
ok(lineOf({ marketKey: "ft", line: " ", pick: "OVER 8.5" }) === "8.5", "103 blank line");
ok(lineOf({ marketKey: "ft", line: true, pick: "OVER 8.5" }) === "8.5", "103 boolean line");
ok(lineOf({ marketKey: "ft", line: "8.5", pick: "OVER 9.5" }) === "8.5", "103 real line kept");

/* 105: editing H2H history changes the stats signature */
const vals = { aFTScored:"1",aFTAllowed:"2",a1HScored:"1",a1HAllowed:"1",bFTScored:"1",bFTAllowed:"2",b1HScored:"1",b1HAllowed:"1",aFTH2H:"5",bFTH2H:"3",a1HH2H:"2",b1HH2H:"1" };
const statsSig = fn("statsSig", "const document={getElementById:(id)=>({value:vals[id]||''})};const PLAYER_FIELDS=['FTScored','FTAllowed','1HScored','1HAllowed'];const BZ_H2H_IDS=['aFTH2H','bFTH2H','a1HH2H','b1HH2H'];");
const s1 = statsSig(); vals.a1HH2H = "4"; ok(statsSig() !== s1, "105 H2H edit in sig");

/* 106: exit flush sends pending tracker deletions even when the tracker is empty */
ok(/addEventListener\("pagehide", \(\) => \{ bzSendDeleted\(\)/.test(html), "106 pagehide flush");
ok(/visibilityState === "hidden"\) bzSendDeleted\(\)/.test(html), "106 hidden flush");
ok(/keepalive: true/.test(html.slice(html.indexOf("async function bzSendDeleted"), html.indexOf("async function bzSendDeleted") + 900)), "106 keepalive");

/* 107: abandoned ratings run does not run on the new game */
ok(/bzRatingsCame = \(\) => \{ const m = window\.__bzLastModel, f = AppState\.fixture, gen = window\.__bzMatchGen/.test(html) && /AppState\.fixture === f && \(window\.__bzMatchGen \|\| 0\) === gen\) runEngine\(\)/.test(html), "107 guard");

/* 108: auto-lines verify needs the event's own start, near the fixture */
const bzSportyPrematchStatus = fn("bzSportyPrematchStatus", "const NaNv=NaN;const bzTimestampMs=" + fn("bzTimestampMs", "const NaNv=NaN;").toString() + ";");
const soon = Date.now() + 36e5;
ok(bzSportyPrematchStatus({ status: 0, matchStatus: "Not start" }, soon).ok === false, "108 missing start");
ok(bzSportyPrematchStatus({ status: 0, estimateStartTime: "bad" }, soon).ok === false, "108 invalid start");
ok(bzSportyPrematchStatus({ status: 0, estimateStartTime: Date.now() + 30 * 864e5 }, soon).ok === false, "108 far start");
ok(bzSportyPrematchStatus({ status: 0, estimateStartTime: soon }, soon).ok === true, "108 matching start kept");
ok(bzSportyPrematchStatus({ status: 0, estimateStartTime: Date.now() - 36e5 }, soon).started === true, "108 started event");

/* 110: wipe relabels H2H placeholders/aria-labels */
const clear = html.slice(html.indexOf("function clearInputs()"), html.indexOf("function clearInputs()") + 1600);
ok(/setVal\(id, ""\)\); relabel\(\);/.test(clear), "110 relabel on wipe");

console.log("PASS phase5-bz-r3: " + n + " checks");
