/* The check before a baseball run, played with a made-up server: no key is quiet, a server that does not answer is red. Run: node tests/server-down.test.mjs */
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawnSync } from "node:child_process";
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + " — " + JSON.stringify(x)); } };
const y = fs.readFileSync(new URL("../.github/workflows/shadow-run.yml", import.meta.url), "utf8"), a = y.indexOf("- id: x"), b = y.indexOf("run: |\n", a) + 7, step = y.slice(b, y.indexOf("\n      - ", b)).replace(/^ {10}/gm, "");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bz-down-")), out = path.join(dir, "out"), n = path.join(dir, "n");
fs.writeFileSync(path.join(dir, "curl"), "#!/bin/sh\necho x >> " + n + "\nif [ \"$(wc -l < " + n + ")\" -ge \"$UP_AT\" ]; then printf 200; else printf 503; fi\n", { mode: 0o755 });
const run = (K, UP_AT) => { fs.writeFileSync(out, ""); fs.writeFileSync(n, ""); const r = spawnSync("bash", ["-e", "-c", step], { env: { PATH: dir + ":" + process.env.PATH, K, UP_AT, RETRY_S: "0", GITHUB_OUTPUT: out }, encoding: "utf8" }); return { code: r.status, said: r.stdout, go: fs.readFileSync(out, "utf8").trim(), asked: fs.readFileSync(n, "utf8").length / 2 }; };
let r = run("", "1"); ok("no key: quiet, nothing asked", r.code === 0 && r.go === "" && r.asked === 0, r);
r = run("k", "1"); ok("the server is there: the run goes on", r.code === 0 && r.go === "go=1" && r.asked === 1, r);
r = run("k", "3"); ok("one bad moment does not stop the run", r.code === 0 && r.go === "go=1" && r.asked === 3, r);
r = run("k", "99"); ok("a server that does not answer is red", r.code === 1 && r.go === "" && /::error::the server does not answer \(HTTP 503\)/.test(r.said) && r.asked === 3, r);
fs.rmSync(dir, { recursive: true, force: true }); console.log((fail ? "FAIL" : "PASS") + " server down: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
