#!/usr/bin/env node
// The leak check: fails when an identity word reaches the repository, its history or a build.
//
// The words are not in this repository. They come from a tab-separated file outside it:
//   $ILOV3U_LEAK_WORDS, or ~/ilov3u-agent/identity-words.txt by default.
// Each line is `<label>\t<kind>\t<pattern>`: a literal (case-insensitive) or `re:<regex>`
// (case-insensitive). `#` starts a comment. Kind `ip` marks third-party names (labelled ip-N).
// No file, an unreadable file or a file with no patterns fails closed.
//
// What is scanned (every file as bytes, binaries included, and every file name):
//   default        tracked files in the working tree, every commit reachable from any ref or
//                  reflog (each version of each file, each path, author, committer, message),
//                  and the build output when it exists: dist/, dist-app/ and the Rust core's
//                  ios/Core/Ilov3uCore.xcframework (git-ignored, shipped in the app)
//   --staged       the staged files and the pending author and committer (pre-commit hook)
//   --msg-file F   a commit message (commit-msg hook)
//   --dist-only    only the build output (after a build)
//   --path DIR     only DIR (names + bytes), reported as <DIR's name>/<path>: a built .app, say
//
// The Rust core (core/) is tracked, so the default scan covers it. Walking a directory (--path, the
// build output) skips a cargo `target/` or `build/` folder beside a Cargo.toml: compiler output,
// not ours to ship, and full of this Mac's paths.
//
// Output names the place (file:line) and the label only, never the matched text.
// Copy that was removed from the repository and its history is caught by hash, never by its words:
// scripts/leak-hashes.json holds the salted SHA-256 of every run of `window` words of it (words are
// lower-case letters and digits; anything else, markup tags included, separates them), so a copy of
// any such run, in any case, layout or markup, fails as its label. `--hash-phrase FILE` prints those hashes for a phrase
// kept outside the repository, to add an entry without the words ever entering it.
//
// Real false positives go in scripts/leak-allowlist.json: [{ "file", "label", "count", "reason" }],
// where `file` is a path or a glob (`*` within a segment, `**` across segments) and `count` pins
// how many lines with that label one matching file may have. A file with more (a new hit beside
// the known one) fails with every hit of that label in it. `"count": "any"` is only for what Apple
// writes, not us: the signing parts below.
//
// Apple's signing parts (setup 2a, U2). In the build output and under --path, a Mach-O file's code
// signature (the LC_CODE_SIGNATURE blob codesign embeds: the entitlements, the code directory's team
// id, the certificate chain) is scanned as its own place, `<file>#code-signature`, and the rest of
// the file without it. So the allowlist can let the Apple Developer team id, and the account
// holder's name on the signing certificate (setup 2b, U1), through in the signature and in each
// embedded.mobileprovision, and nowhere else in the same binary.

import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const DEFAULT_WORDS = "~/ilov3u-agent/identity-words.txt";
const ALLOWLIST = "scripts/leak-allowlist.json";
const HASHES = "scripts/leak-hashes.json";
const DIST_DIRS = ["dist", "dist-app", "ios/Core/Ilov3uCore.xcframework"];
const CARGO_OUTPUT = new Set(["target", "build"]);

function fail(message, code = 2) {
  console.error(`check-leaks: ${message}`);
  process.exit(code);
}

function expandHome(p) {
  return p.startsWith("~/") ? path.join(os.homedir(), p.slice(2)) : p;
}

export function parseWords(text) {
  const entries = [];
  let ip = 0;
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim() || raw.startsWith("#")) continue;
    const parts = raw.split("\t");
    if (parts.length < 3) throw new Error("a words line does not have three tab-separated fields");
    const [label, kind] = parts;
    const pattern = parts.slice(2).join("\t");
    if (!pattern) throw new Error("a words line has an empty pattern");
    const source = pattern.startsWith("re:") ? pattern.slice(3) : pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    let regex;
    try {
      regex = new RegExp(source, "gi");
    } catch {
      throw new Error("a words line has an invalid regular expression");
    }
    entries.push({ label: kind === "ip" ? `ip-${++ip}` : label, kind, regex });
  }
  if (!entries.length) throw new Error("the words file has no patterns");
  return entries;
}

export function loadWords(env = process.env) {
  const display = env.ILOV3U_LEAK_WORDS || DEFAULT_WORDS;
  const file = expandHome(display);
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch {
    // Never echo an absolute path: it can contain the account name.
    throw new Error(`words file not readable (${env.ILOV3U_LEAK_WORDS ? "$ILOV3U_LEAK_WORDS" : DEFAULT_WORDS}); failing closed`);
  }
  return parseWords(text);
}

function globToRegex(glob) {
  let out = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*" && glob[i + 1] === "*") {
      out += ".*";
      i++;
      if (glob[i + 1] === "/") i++;
    } else if (c === "*") out += "[^/]*";
    else if (c === "?") out += "[^/]";
    else out += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${out}$`);
}

export function loadAllowlist(root) {
  const file = path.join(root, ALLOWLIST);
  if (!fs.existsSync(file)) return [];
  let list;
  try {
    list = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    throw new Error(`${ALLOWLIST} is not valid JSON`);
  }
  if (!Array.isArray(list)) throw new Error(`${ALLOWLIST} must be an array`);
  return list.map((entry, i) => {
    for (const key of ["file", "label", "reason"]) {
      if (typeof entry?.[key] !== "string" || !entry[key].trim()) throw new Error(`${ALLOWLIST}[${i}] needs a non-empty "${key}"`);
    }
    if (entry.count !== "any" && (!Number.isInteger(entry.count) || entry.count < 1)) throw new Error(`${ALLOWLIST}[${i}] needs a "count" (a whole number, 1 or more, or "any")`);
    return { ...entry, match: globToRegex(entry.file), used: 0 };
  });
}

const LC_CODE_SIGNATURE = 0x1d;

/** The code signature blobs of a Mach-O file (thin, or each slice of a fat one): [[start, end]], or []. */
export function codeSignatureRanges(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 32) return [];
  const thin = (base, end) => {
    if (base + 28 > end) return null;
    const magic = buf.readUInt32LE(base);
    const header = magic === 0xfeedfacf ? 32 : magic === 0xfeedface ? 28 : 0;
    if (!header) return null;
    const ncmds = buf.readUInt32LE(base + 16);
    let at = base + header;
    for (let i = 0; i < ncmds; i++) {
      if (at + 8 > end) return null;
      const cmd = buf.readUInt32LE(at);
      const size = buf.readUInt32LE(at + 4);
      if (size < 8) return null;
      if (cmd === LC_CODE_SIGNATURE) {
        if (at + 16 > end) return null;
        const start = base + buf.readUInt32LE(at + 8);
        const stop = start + buf.readUInt32LE(at + 12);
        return start < stop && stop <= end ? [start, stop] : null;
      }
      at += size;
    }
    return null;
  };
  const one = thin(0, buf.length);
  if (one) return [one];
  const fat = buf.readUInt32BE(0);
  if (fat !== 0xcafebabe && fat !== 0xcafebabf) return [];
  const count = buf.readUInt32BE(4);
  const entry = fat === 0xcafebabf ? 32 : 20;
  // A Java class file starts with the same bytes; its "count" is a version far above any fat file's.
  if (count < 1 || count > 32 || 8 + count * entry > buf.length) return [];
  const ranges = [];
  for (let i = 0; i < count; i++) {
    const at = 8 + i * entry;
    const offset = fat === 0xcafebabf ? Number(buf.readBigUInt64BE(at + 8)) : buf.readUInt32BE(at + 8);
    const size = fat === 0xcafebabf ? Number(buf.readBigUInt64BE(at + 16)) : buf.readUInt32BE(at + 12);
    const range = offset + size <= buf.length ? thin(offset, offset + size) : null;
    if (range) ranges.push(range);
  }
  return ranges;
}

/**
 * A file split into its own bytes and Apple's code signature: { body, signatures }. The body keeps
 * its length and its newlines (line numbers stay right) with the signature's other bytes zeroed.
 */
export function splitCodeSignature(buf) {
  const ranges = codeSignatureRanges(buf);
  if (!ranges.length) return { body: buf, signatures: [] };
  const body = Buffer.from(buf);
  for (const [start, end] of ranges) for (let i = start; i < end; i++) if (body[i] !== 0x0a) body[i] = 0;
  return { body, signatures: ranges.map(([start, end]) => buf.subarray(start, end)) };
}

/** Every hit in one buffer or string: [{ line, label }]. Binary files are also read without NULs (UTF-16). */
export function scanBuffer(buf, words) {
  const variants = [typeof buf === "string" ? buf : buf.toString("latin1")];
  if (variants[0].includes("\u0000")) variants.push(variants[0].replace(/\u0000/g, ""));
  const hits = new Map();
  for (const text of variants) {
    for (const { label, regex } of words) {
      regex.lastIndex = 0;
      let m;
      while ((m = regex.exec(text))) {
        let line = 1;
        for (let i = text.indexOf("\n"); i !== -1 && i < m.index; i = text.indexOf("\n", i + 1)) line++;
        hits.set(`${line}\u0000${label}`, { line, label });
        if (m[0].length === 0) regex.lastIndex++;
      }
    }
  }
  return [...hits.values()];
}

const isWordChar = (c) => (c >= 97 && c <= 122) || (c >= 48 && c <= 57);
const ROLL = 0x01000193;

/**
 * Every run of `window` words in a text, with a 32-bit rolling checksum of the run's words:
 * [{ quick, from, to }] (from/to index the lower-cased NFKD text, `key` of a run = its words
 * joined by single spaces). The checksum only lets the scan skip runs that can't match; the
 * SHA-256 decides.
 */
export function wordRuns(text, window) {
  const lower = text.normalize("NFKD").toLowerCase();
  const words = []; // [hash, from, to]
  let h = 0x811c9dc5;
  let from = -1;
  for (let i = 0; i <= lower.length; i++) {
    const c = i < lower.length ? lower.charCodeAt(i) : 32;
    // Markup between words (<em>, </span>, <br/>) separates them like a space.
    let skipTo = -1;
    if (c === 60) {
      const next = lower.charCodeAt(i + 1);
      const close = lower.indexOf(">", i);
      if ((next === 47 || (next >= 97 && next <= 122)) && close !== -1 && close - i <= 200 && !lower.slice(i, close).includes("<", 1)) skipTo = close;
    }
    if (isWordChar(c)) {
      if (from === -1) (from = i), (h = 0x811c9dc5);
      h = Math.imul(h ^ c, 0x01000193) >>> 0;
    } else if (from !== -1) {
      words.push([h, from, i]);
      from = -1;
    }
    if (skipTo !== -1) i = skipTo;
  }
  let top = 1;
  for (let j = 1; j < window; j++) top = Math.imul(top, ROLL) >>> 0;
  const runs = [];
  let quick = 0;
  for (let i = 0; i < words.length; i++) {
    if (i >= window) quick = (quick - Math.imul(words[i - window][0], top)) >>> 0;
    quick = (Math.imul(quick, ROLL) + words[i][0]) >>> 0;
    if (i + 1 >= window) runs.push({ quick, from: words[i + 1 - window][1], to: words[i][2], lower, words, last: i });
  }
  return runs;
}

/** A run's words joined by single spaces (what is hashed). */
function runKey({ lower, words, last }, window) {
  let key = "";
  for (let j = last + 1 - window; j <= last; j++) key += (key ? " " : "") + lower.slice(words[j][1], words[j][2]);
  return key;
}

const runHash = (salt, key) => crypto.createHash("sha256").update(salt).update(key).digest("hex");

/** One phrase's runs, for scripts/leak-hashes.json: { hashes: [hex], quick: [8-hex] }. */
export function hashPhrase(text, { salt, window }) {
  const runs = wordRuns(text, window);
  return {
    hashes: [...new Set(runs.map((r) => runHash(salt, runKey(r, window))))],
    quick: [...new Set(runs.map((r) => r.quick.toString(16).padStart(8, "0")))],
  };
}

/** scripts/leak-hashes.json: { salt, window, entries: [{ label, reason, hashes: [hex], quick: [8-hex] }] }, or null. */
export function loadHashes(root) {
  const file = path.join(root, HASHES);
  if (!fs.existsSync(file)) return null;
  let doc;
  try {
    doc = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    throw new Error(`${HASHES} is not valid JSON`);
  }
  if (typeof doc?.salt !== "string" || !doc.salt) throw new Error(`${HASHES} needs a "salt"`);
  if (!Number.isInteger(doc.window) || doc.window < 4) throw new Error(`${HASHES} needs a "window" of 4 words or more`);
  if (!Array.isArray(doc.entries) || !doc.entries.length) throw new Error(`${HASHES} needs "entries"`);
  const table = new Map();
  const quick = new Set();
  doc.entries.forEach((entry, i) => {
    for (const key of ["label", "reason"]) {
      if (typeof entry?.[key] !== "string" || !entry[key].trim()) throw new Error(`${HASHES} entries[${i}] needs a non-empty "${key}"`);
    }
    if (!Array.isArray(entry.hashes) || !entry.hashes.length || entry.hashes.some((h) => !/^[0-9a-f]{64}$/.test(h))) {
      throw new Error(`${HASHES} entries[${i}] needs "hashes" (64 hex characters each)`);
    }
    if (!Array.isArray(entry.quick) || !entry.quick.length || entry.quick.some((q) => !/^[0-9a-f]{8}$/.test(q))) {
      throw new Error(`${HASHES} entries[${i}] needs "quick" (8 hex characters each)`);
    }
    for (const h of entry.hashes) table.set(h, entry.label);
    for (const q of entry.quick) quick.add(parseInt(q, 16));
  });
  return { salt: doc.salt, window: doc.window, table, quick };
}

/** Every line of a buffer or string where a hashed run of words appears: [{ line, label }]. */
export function scanHashes(buf, hashes) {
  if (!hashes) return [];
  const variants = [typeof buf === "string" ? buf : buf.toString("utf8")];
  if (variants[0].includes("\u0000")) variants.push(variants[0].replace(/\u0000/g, ""));
  const hits = new Map();
  for (const text of variants) {
    for (const run of wordRuns(text, hashes.window)) {
      if (!hashes.quick.has(run.quick)) continue;
      const label = hashes.table.get(runHash(hashes.salt, runKey(run, hashes.window)));
      if (!label) continue;
      // Lines are counted in the lower-cased text, which keeps every line break.
      let line = 1;
      for (let i = run.lower.indexOf("\n"); i !== -1 && i < run.from; i = run.lower.indexOf("\n", i + 1)) line++;
      hits.set(`${line}\u0000${label}`, { line, label });
    }
  }
  return [...hits.values()];
}

function git(root, args, input) {
  const r = spawnSync("git", args, { cwd: root, input, maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error(`git ${args[0]} failed: ${r.stderr.toString().trim().split("\n")[0]}`);
  return r.stdout;
}

/** `git cat-file --batch` for many objects at once: Map(sha -> Buffer). */
function readObjects(root, shas) {
  const out = new Map();
  if (!shas.length) return out;
  const buf = git(root, ["cat-file", "--batch"], shas.join("\n") + "\n");
  let at = 0;
  while (at < buf.length) {
    const nl = buf.indexOf(10, at);
    const [sha, type, size] = buf.subarray(at, nl).toString().split(" ");
    if (type === "missing") {
      at = nl + 1;
      continue;
    }
    const n = Number(size);
    out.set(sha, buf.subarray(nl + 1, nl + 1 + n));
    at = nl + 1 + n + 1;
  }
  return out;
}

function walk(dir, base, files = []) {
  const cargo = fs.existsSync(path.join(dir, "Cargo.toml"));
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.join(base, entry.name);
    if (entry.isDirectory() && cargo && CARGO_OUTPUT.has(entry.name)) continue;
    if (entry.isDirectory()) walk(full, rel, files);
    else if (entry.isFile()) files.push(rel);
  }
  return files;
}

export function run({ root = process.cwd(), argv = [], env = process.env, log = console.log } = {}) {
  const hashIndex = argv.indexOf("--hash-phrase");
  if (hashIndex !== -1) {
    // Prints hashes only: the phrase file stays outside the repository and is never echoed.
    const doc = JSON.parse(fs.readFileSync(path.join(root, HASHES), "utf8"));
    const phrase = fs.readFileSync(argv[hashIndex + 1], "utf8");
    log(JSON.stringify(hashPhrase(phrase, doc)));
    return { leaks: [], allowed: 0, counts: {} };
  }
  const words = loadWords(env);
  const hashes = loadHashes(root);
  const allow = loadAllowlist(root);
  const scan = (buf) => [...scanBuffer(buf, words), ...scanHashes(buf, hashes)];
  const leaks = [];
  const counts = { files: 0, names: 0, commits: 0, blobs: 0, dist: 0 };

  const report = (where, file, hits) => {
    const perLabel = new Map();
    for (const hit of hits) perLabel.set(hit.label, [...(perLabel.get(hit.label) ?? []), hit]);
    for (const [label, labelHits] of perLabel) {
      const allowed = file != null && allow.find((a) => a.label === label && a.match.test(file));
      if (allowed && (allowed.count === "any" || labelHits.length <= allowed.count)) allowed.used += labelHits.length;
      else for (const { line } of labelHits) leaks.push(`${where}:${line} ${label}${allowed ? " (over the allowlisted count)" : ""}`);
    }
  };
  const scanName = (where, file) => {
    counts.names++;
    report(`${where} (file name)`, file, scan(file));
  };
  // A built file: its own bytes, and a Mach-O's code signature as `<file>#code-signature`.
  const scanBuilt = (rel, buf) => {
    const { body, signatures } = splitCodeSignature(buf);
    report(rel, rel, scan(body));
    for (const signature of signatures) report(`${rel}#code-signature`, `${rel}#code-signature`, scan(signature));
  };

  const msgIndex = argv.indexOf("--msg-file");
  if (msgIndex !== -1) {
    const msgFile = argv[msgIndex + 1];
    // Comment lines are stripped by git before the commit is made.
    const msg = fs.readFileSync(msgFile, "utf8").split("\n").filter((l) => !l.startsWith("#")).join("\n");
    report("commit message", null, scan(msg));
  } else if (argv.includes("--staged")) {
    const names = git(root, ["diff", "--cached", "--name-only", "-z", "--diff-filter=ACMRT"]).toString().split("\0").filter(Boolean);
    const shas = names.map((n) => git(root, ["rev-parse", `:${n}`]).toString().trim());
    const objects = readObjects(root, shas);
    names.forEach((name, i) => {
      counts.files++;
      scanName(name, name);
      report(name, name, scan(objects.get(shas[i]) ?? Buffer.alloc(0)));
    });
    for (const v of ["GIT_AUTHOR_IDENT", "GIT_COMMITTER_IDENT"]) {
      report(`pending ${v === "GIT_AUTHOR_IDENT" ? "author" : "committer"}`, null, scan(git(root, ["var", v]).toString()));
    }
  } else if (argv.includes("--path")) {
    // 4. Any directory, e.g. the built App.app: every file name and every file's bytes.
    const arg = argv[argv.indexOf("--path") + 1];
    const dir = arg && path.resolve(root, arg);
    if (!dir || !fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) throw new Error("--path needs a directory");
    for (const rel of walk(dir, path.basename(dir))) {
      counts.dist++;
      scanName(rel, rel);
      scanBuilt(rel, fs.readFileSync(path.join(path.dirname(dir), rel)));
    }
  } else {
    const distOnly = argv.includes("--dist-only");
    if (!distOnly) {
      // 1. Tracked files in the working tree.
      for (const name of git(root, ["ls-files", "-z"]).toString().split("\0").filter(Boolean)) {
        scanName(name, name);
        const full = path.join(root, name);
        if (!fs.existsSync(full) || !fs.statSync(full).isFile()) continue;
        counts.files++;
        report(name, name, scan(fs.readFileSync(full)));
      }
      // 2. History: every commit reachable from a ref or a reflog.
      const commits = git(root, ["rev-list", "--all", "--reflog"]).toString().split("\n").filter(Boolean);
      counts.commits = commits.length;
      const commitObjects = readObjects(root, commits);
      const blobPlaces = new Map(); // blob sha -> [commit, path] where it was first seen
      for (const c of commits) {
        const short = c.slice(0, 12);
        const raw = commitObjects.get(c)?.toString("latin1") ?? "";
        const split = raw.indexOf("\n\n");
        const headers = split === -1 ? raw : raw.slice(0, split);
        for (const h of headers.split("\n")) {
          const field = h.split(" ")[0];
          if (field === "author" || field === "committer") report(`commit ${short} ${field}`, null, scan(h));
        }
        report(`commit ${short} message`, null, scan(split === -1 ? "" : raw.slice(split + 2)));
        for (const entry of git(root, ["ls-tree", "-r", "-z", c]).toString().split("\0").filter(Boolean)) {
          const tab = entry.indexOf("\t");
          const [, type, sha] = entry.slice(0, tab).split(" ");
          const file = entry.slice(tab + 1);
          scanName(`commit ${short} ${file}`, file);
          if (type === "blob" && !blobPlaces.has(sha)) blobPlaces.set(sha, [short, file]);
        }
      }
      const blobs = readObjects(root, [...blobPlaces.keys()]);
      for (const [sha, [short, file]] of blobPlaces) {
        counts.blobs++;
        report(`commit ${short} ${file}`, file, scan(blobs.get(sha) ?? Buffer.alloc(0)));
      }
    }
    // 3. Build output.
    for (const dir of DIST_DIRS) {
      const full = path.join(root, dir);
      if (!fs.existsSync(full)) continue;
      for (const rel of walk(full, dir)) {
        counts.dist++;
        scanName(rel, rel);
        scanBuilt(rel, fs.readFileSync(path.join(root, rel)));
      }
    }
  }

  for (const line of leaks) log(`LEAK ${line}`);
  const allowed = allow.reduce((n, a) => n + a.used, 0);
  log(
    `check-leaks: ${words.length} patterns, ${hashes?.table.size ?? 0} hashed runs; ${counts.files} files, ${counts.names} names, ${counts.commits} commits, ` +
      `${counts.blobs} history blobs, ${counts.dist} build files; ${leaks.length} leak(s), ${allowed} allowlisted hit(s)`,
  );
  return { leaks, allowed, counts };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let result;
  try {
    result = run({ argv: process.argv.slice(2) });
  } catch (error) {
    fail(error.message);
  }
  if (result.leaks.length) process.exit(1);
}
