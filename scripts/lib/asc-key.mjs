// The App Store Connect API key that signs and uploads the iPhone builds (lists/84).
//
// It lives in one folder outside the repository: ~/.appstoreconnect/ilov3u, or $ILOV3U_ASC_DIR.
// The folder (700) holds exactly one AuthKey_<key id>.p8 and issuer.txt (one line, the Issuer ID),
// both 600. No other key on the Mac is ever used, even one in ~/.appstoreconnect/private_keys.
//
// Nothing here prints the key, its ID or the issuer. They leave this module only as the
// arguments of xcodebuild and altool, and `redactor` takes both (and any JWT) out of those tools'
// output before it reaches the terminal or a log. Never run these scripts with `set -x`.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const ASC_DIR_ENV = "ILOV3U_ASC_DIR";
export const defaultAscDir = (home = os.homedir()) => path.join(home, ".appstoreconnect", "ilov3u");
/** The key folder: $ILOV3U_ASC_DIR, or ~/.appstoreconnect/ilov3u. */
export const ascDir = (env = process.env, home = os.homedir()) => env[ASC_DIR_ENV] || defaultAscDir(home);

const KEY_FILE = /^AuthKey_([A-Za-z0-9]+)\.p8$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** issuer.txt's one line, with a byte-order mark, carriage returns and outer whitespace removed. */
export const trimIssuer = (raw) => String(raw).replace(/^﻿/, "").replace(/\r/g, "").trim();

const mode = (file) => fs.statSync(file).mode & 0o777;

/**
 * The key in `dir`:
 * - { state: "none" }: no folder, or neither file in it. The scripts then behave as before the
 *   key (Xcode's signed-in account, the fallback).
 * - { state: "ready", dir, keyPath, keyId, issuer }: use it.
 * - { state: "unusable", dir, problems }: the folder is there but wrong. The scripts stop, and
 *   the problems say what to fix without showing any value.
 */
export function findAscKey({ dir = ascDir() } = {}) {
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return { state: "none" };
  const names = fs.readdirSync(dir);
  const p8s = names.filter((name) => name.toLowerCase().endsWith(".p8"));
  const hasIssuer = names.includes("issuer.txt");
  if (!p8s.length && !hasIssuer) return { state: "none" };

  const problems = [];
  if (p8s.length !== 1) problems.push(`the key folder must hold exactly one .p8 (it has ${p8s.length})`);
  else if (!KEY_FILE.test(p8s[0])) problems.push("the .p8 must be named AuthKey_<key id>.p8, as App Store Connect names it");
  let issuer = "";
  if (!hasIssuer) problems.push("the key folder has no issuer.txt");
  else {
    issuer = trimIssuer(fs.readFileSync(path.join(dir, "issuer.txt"), "utf8"));
    if (!issuer) problems.push("issuer.txt is empty");
    else if (!UUID.test(issuer)) problems.push("issuer.txt doesn't hold an Issuer ID (a UUID)");
  }
  if (mode(dir) !== 0o700) problems.push(`the key folder must be 700: chmod 700 '${dir}'`);
  for (const name of [...p8s, ...(hasIssuer ? ["issuer.txt"] : [])]) {
    if (mode(path.join(dir, name)) !== 0o600) problems.push(`${name.endsWith(".p8") ? "the .p8" : name} must be 600: chmod 600 '${dir}'/*`);
  }
  if (problems.length) return { state: "unusable", dir, problems };
  return { state: "ready", dir, keyPath: path.join(dir, p8s[0]), keyId: KEY_FILE.exec(p8s[0])[1], issuer };
}

/** xcodebuild's three flags for a ready key (after -allowProvisioningUpdates). */
export const xcodebuildAuthArgs = (key) => ["-authenticationKeyPath", key.keyPath, "-authenticationKeyID", key.keyId, "-authenticationKeyIssuerID", key.issuer];

/** altool's flags for the same key (it reads the file from the folder, never from private_keys). */
export const altoolAuthArgs = (key) => ["--apiKey", key.keyId, "--apiIssuer", key.issuer, "--p8-file-path", key.keyPath];

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A function that takes the key ID, the issuer and any JWT out of a piece of tool output. */
export function redactor(key) {
  const rules = [];
  if (key?.keyId) rules.push([new RegExp(escape(key.keyId), "g"), "[key-id]"]);
  if (key?.issuer) rules.push([new RegExp(escape(key.issuer), "gi"), "[issuer]"]);
  rules.push([/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, "[jwt]"]);
  return (text) => rules.reduce((out, [rx, to]) => out.replace(rx, to), String(text));
}

/**
 * Runs a tool with its output redacted line by line: shown as it comes (`echo`), and returned
 * redacted for the caller to read (the Delivery UUID, the build status).
 */
export function runRedacted(cmd, args, { cwd, redact = (t) => t, echo = (line) => process.stdout.write(`${line}\n`) } = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd, stdio: ["ignore", "pipe", "pipe"] });
    const lines = [];
    const pump = (stream) => {
      let rest = "";
      stream.setEncoding("utf8");
      stream.on("data", (chunk) => {
        const parts = (rest + chunk).split("\n");
        rest = parts.pop();
        for (const part of parts) {
          const line = redact(part);
          lines.push(line);
          echo(line);
        }
      });
      stream.on("end", () => {
        if (!rest) return;
        const line = redact(rest);
        lines.push(line);
        echo(line);
      });
    };
    pump(child.stdout);
    pump(child.stderr);
    child.on("error", (error) => resolve({ status: 127, output: redact(error.message) }));
    child.on("close", (status) => resolve({ status: status ?? 1, output: lines.join("\n") }));
  });
}

// Apple's tools keep their own records of a run, and they hold the key ID and the issuer (seen
// 12 Dec 2026): xcodebuild's Packaging.log in the export folder, the .xcdistributionlogs bundle it
// makes in the temporary folder (with short-lived JWTs), the archive's Info.plist (Distributions →
// providerId is the issuer), and altool's logs in ~/Library/Logs/ContentDelivery. After every run
// the scripts rewrite those with the key redacted. (xcodebuild's URL cache, an SQLite database
// under ~/Library/Caches/com.apple.dt.xcodebuild, is left alone: it's Apple's, like the key file.)
export const ALTOOL_LOGS = path.join(os.homedir(), "Library/Logs/ContentDelivery/com.apple.itunes.altool");

/** The .xcdistributionlogs bundles xcodebuild names in its output. */
export const distributionLogBundles = (output) => [...String(output).matchAll(/Created bundle at path "([^"]+\.xcdistributionlogs)"/g)].map((m) => m[1]);

/** altool's own logs written since `since` (ms). */
export function altoolLogsSince(since, dir = ALTOOL_LOGS) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".txt"))
    .map((name) => path.join(dir, name))
    .filter((file) => fs.statSync(file).mtimeMs >= since);
}

const isText = (file) => /\.(log|txt)$/.test(file) || (path.basename(file) === "Info.plist" && fs.readFileSync(file).subarray(0, 5).toString() === "<?xml");

/** Rewrites each text log (and an XML Info.plist) under `paths` with the key redacted: { files, changed }. */
export function scrubKeyFiles(paths, redact) {
  let files = 0;
  let changed = 0;
  const visit = (p) => {
    if (!fs.existsSync(p)) return;
    const stat = fs.statSync(p);
    if (stat.isDirectory()) {
      for (const name of fs.readdirSync(p)) visit(path.join(p, name));
      return;
    }
    if (!stat.isFile() || !isText(p)) return;
    files++;
    const text = fs.readFileSync(p, "utf8");
    const clean = redact(text);
    if (clean !== text) {
      fs.writeFileSync(p, clean, { mode: stat.mode & 0o777 });
      changed++;
    }
  };
  for (const p of paths) visit(p);
  return { files, changed };
}
