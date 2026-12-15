#!/usr/bin/env node
// Keeps mochi running (#435): starts mochi.mjs and starts it again whenever it stops, after a
// short wait that grows if it keeps stopping (up to a minute). Its state is on disk, so a restart
// picks up where it was and answers what it missed. On Railway the service's own restart policy
// does the same; this is for a Mac or any plain machine.
//   node tools/demo-partner/keep-alive.mjs
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), "mochi.mjs");
let wait = 1000;
let child = null;
let stopping = false;
function start() {
  const began = Date.now();
  child = spawn(process.execPath, [script], { stdio: "inherit" });
  child.on("exit", (code, signal) => {
    if (stopping) return process.exit(0);
    // A config error (exit 2) won't fix itself.
    if (code === 2) return process.exit(2);
    wait = Date.now() - began > 60_000 ? 1000 : Math.min(wait * 2, 60_000);
    console.log(new Date().toISOString(), `mochi stopped (${signal ?? code}); starting it again in ${wait / 1000} s`);
    setTimeout(start, wait);
  });
}
for (const sig of ["SIGINT", "SIGTERM"])
  process.on(sig, () => {
    stopping = true;
    child?.kill(sig);
  });
start();
