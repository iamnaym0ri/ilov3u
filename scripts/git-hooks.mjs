#!/usr/bin/env node
// npm's `prepare` (setup 2e): point git at the repository's hooks (.githooks: the leak check
// before each commit), but only where this package is a git work tree of its own.
//
// Railway's builder (Railpack) runs `npm install` in a plain copy of the repository with no `.git`,
// and the image may have no git at all; a hosted build must never fail here. Railpack's install
// step may even hold only package.json and the lock file (its Node docs: no preinstall or
// postinstall script, so it copies just those), so package.json's `prepare` imports this file and
// lets only a missing file pass ("no scripts/ here"); any other error still fails. Here:
//   - no git on PATH, or not inside a work tree: say so and exit 0;
//   - inside a work tree whose top is NOT this package (a copy unpacked inside another repository):
//     leave that repository's settings alone, exit 0;
//   - this package's own work tree: `git config core.hooksPath .githooks`; a failure there is real
//     (a developer's commits would skip the leak check), so it exits non-zero.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const real = (p) => {
  try {
    return fs.realpathSync.native(p);
  } catch {
    return path.resolve(p);
  }
};

/** What to do in `root`: { set: boolean, reason: string }. */
export function hooksDecision(root = ROOT, { git = "git", env = process.env } = {}) {
  const top = spawnSync(git, ["rev-parse", "--show-toplevel"], { cwd: root, encoding: "utf8", env });
  if (top.error) return { set: false, reason: `no git here (${top.error.code ?? top.error.message}): hooks not set` };
  if (top.status !== 0) return { set: false, reason: "not a git work tree: hooks not set" };
  const topDir = top.stdout.trim();
  if (!topDir || real(topDir) !== real(root)) return { set: false, reason: "inside another repository's work tree: its settings are left alone" };
  return { set: true, reason: "this package's own work tree" };
}

export function main({ root = ROOT, git = "git", env = process.env, log = console.log } = {}) {
  const decision = hooksDecision(root, { git, env });
  if (!decision.set) {
    log(`git-hooks: ${decision.reason}`);
    return 0;
  }
  const run = spawnSync(git, ["config", "core.hooksPath", ".githooks"], { cwd: root, encoding: "utf8", env });
  if (run.status !== 0) {
    console.error(`git-hooks: git config core.hooksPath .githooks failed: ${(run.stderr || run.error?.message || "").trim()}`);
    return 1;
  }
  return 0;
}

// Run as the script node started (real paths on both sides: Windows, spaces, symlinks).
if (process.argv[1] && real(process.argv[1]) === real(fileURLToPath(import.meta.url))) process.exit(main());
