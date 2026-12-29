/* The page is built on the sister engines. No other sport may be named on it, and no name of another engine may be left in
   its code or in what it saves on the phone. Nothing leaves the page. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const OLD = ["T", "T_"].join(""), old = ["t", "t"].join("");
const browser = await chromium.launch(); const ctx = await browser.newContext(); const page = await ctx.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort());
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForTimeout(2500);
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8"), sw = fs.readFileSync(path.join(__dirname, "..", "sw-app.js"), "utf8");
const visible = await page.evaluate(() => document.body.innerText);
ok("no visible text names another sport", !/table\s*tennis|ping\s*pong|foot\s*ball|\bNFL\b|\bNCAA|touchdown|quarterback|1st half|quarter|hockey|puck/i.test(visible));
ok("no old names left in the page code", !new RegExp("\\b" + OLD + "|\\b" + old + "[A-Z]|\\bg_" + old).test(html));
ok("notifications say Baseball", /"Baseball"/.test(sw) && !/football|tennis|hockey|basketball/i.test(sw.split("\n").filter((l) => !/const SIDES|under basketball's address|=> sorry\(/.test(l)).join("\n")));
const keys = await page.evaluate(() => Object.keys(localStorage)); ok("what it saves carries its own name", keys.every((k) => /^(BZ_|bz|brain|engine|OTHER_)/i.test(k)), keys.join());
ok("no page errors", errors.length === 0, errors.join(" | "));
await browser.close();
console.log("baseball names page tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
