// npm's `prepare` (setup 2e, scripts/git-hooks.mjs): Railway's builder runs `npm install` in a copy
// with no `.git`, where the old `git config core.hooksPath .githooks` stopped the build (exit 128).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync, execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const prepare = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).scripts.prepare;

// A temporary folder outside any repository, with the package's script copied in as `<dir>/scripts`
// (`script: false`: none, like Railpack's install step; a string: that text instead).
function folder(t, { repo = false, nested = false, script = true } = {}) {
  const top = fs.mkdtempSync(path.join(os.tmpdir(), "ilov3u-hooks-"));
  t.after(() => fs.rmSync(top, { recursive: true, force: true }));
  const env = { ...process.env, GIT_CEILING_DIRECTORIES: path.dirname(fs.realpathSync(top)), GIT_CONFIG_NOSYSTEM: "1" };
  const git = (cwd, ...args) => execFileSync("git", args, { cwd, env, encoding: "utf8" });
  if (repo) git(top, "init", "-q");
  const pkg = nested ? path.join(top, "copy") : top;
  fs.mkdirSync(pkg, { recursive: true });
  if (script) {
    fs.mkdirSync(path.join(pkg, "scripts"), { recursive: true });
    const file = path.join(pkg, "scripts", "git-hooks.mjs");
    if (typeof script === "string") fs.writeFileSync(file, script);
    else fs.copyFileSync(path.join(ROOT, "scripts", "git-hooks.mjs"), file);
  }
  const hooksPath = () => spawnSync("git", ["config", "--local", "--get", "core.hooksPath"], { cwd: top, env, encoding: "utf8" }).stdout.trim();
  // npm runs `prepare` through a shell in the package's folder.
  const run = (extraEnv = {}) => spawnSync(prepare, { cwd: pkg, env: { ...env, ...extraEnv }, shell: true, encoding: "utf8" });
  return { top, pkg, run, hooksPath };
}

test("prepare runs the node script, not a bare git command", () => {
  assert.match(prepare, /^node -e "import\('\.\/scripts\/git-hooks\.mjs'\)/);
  assert.doesNotMatch(prepare, /^git /);
});

test("Railpack's install step (only package.json and the lock file): prepare exits 0", (t) => {
  const f = folder(t, { script: false });
  const run = f.run();
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /no scripts\/ here/);
});

test("a broken script still fails prepare: only a missing file is let through", (t) => {
  const f = folder(t, { repo: true, script: "export function main() { throw new Error('broken'); }\n" });
  const run = f.run();
  assert.notEqual(run.status, 0);
  assert.match(run.stderr, /broken/);
});

test("no repository (Railway's /app): prepare exits 0 and says why", (t) => {
  const f = folder(t);
  const run = f.run();
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /not a git work tree/);
});

test("no git at all: prepare exits 0", (t) => {
  const f = folder(t);
  // PATH holds only node's own folder, so `git` can't be found.
  const run = f.run({ PATH: path.dirname(process.execPath) });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /no git here/);
});

test("the package's own work tree: the hooks path is set", (t) => {
  const f = folder(t, { repo: true });
  const run = f.run();
  assert.equal(run.status, 0, run.stderr);
  assert.equal(f.hooksPath(), ".githooks");
});

test("a copy unpacked inside another repository: that repository's settings are left alone", (t) => {
  const f = folder(t, { repo: true, nested: true });
  const run = f.run();
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /another repository/);
  assert.equal(f.hooksPath(), "");
});
