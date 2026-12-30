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
//
// Credentials (lists/84), built in and never from the words file: an App Store Connect key file
// (AuthKey_*, or any .p8: a PKCS#8 private key), an issuer.txt, or the bytes of a PEM private key
// (its BEGIN line followed by key text, so code that only names the line passes) fail wherever the
// check looks: tracked files, history, staged files, the build output, --path (an archive, an
// .ipa's App.app). They are labelled secret-*, and no allowlist entry can let one through.

import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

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

/** The credential rules: file names, and a PEM private key's bytes. */
export const SECRET_NAMES = [
  ["secret-key-file", /(?:^|\/)(?:AuthKey_[^/]*|[^/]*\.p8)$/i],
  ["secret-issuer-file", /(?:^|\/)issuer\.txt$/i],
];
const PEM_PRIVATE_KEY = /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----(?:\r?\n|(?:\\r)?\\n)[A-Za-z0-9+/=]{16}/g;
const isSecret = (label) => label.startsWith("secret-");

/** A file name's credential hits (line 1, like a name's word hits). */
export const secretNameHits = (name) => SECRET_NAMES.filter(([, rx]) => rx.test(name)).map(([label]) => ({ line: 1, label }));

/** A PEM private key in a file's bytes (or a commit message), by line. */
export function secretHits(buf) {
  const text = typeof buf === "string" ? buf : buf.toString("latin1");
  const hits = new Map();
  PEM_PRIVATE_KEY.lastIndex = 0;
  for (let m; (m = PEM_PRIVATE_KEY.exec(text)); ) {
    let line = 1;
    for (let i = text.indexOf("\n"); i !== -1 && i < m.index; i = text.indexOf("\n", i + 1)) line++;
    hits.set(line, { line, label: "secret-private-key" });
  }
  return [...hits.values()];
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
    if (isSecret(entry.label)) throw new Error(`${ALLOWLIST}[${i}]: a credential (${entry.label}) can't be allowlisted: remove it from the repository and its history`);
    let names = null;
    if (entry.names !== undefined) {
      if (typeof entry.names !== "string" || !entry.names.startsWith("^") || !entry.names.endsWith("$")) throw new Error(`${ALLOWLIST}[${i}] "names" must be a whole-name pattern (^…$)`);
      names = new RegExp(entry.names);
    }
    if (entry.split !== undefined && typeof entry.split !== "boolean") throw new Error(`${ALLOWLIST}[${i}] "split" must be true or false`);
    if (entry.section !== undefined) {
      // lists/100: one section's name, or a list of them (the count covers them all). lists/148: or each
      // section with its own hard count ({ "__DWARF,__apple_names": 2, … }), and `count` is their sum.
      const each = entry.section && typeof entry.section === "object" && !Array.isArray(entry.section) ? entry.section : null;
      const names = each ? Object.keys(each) : [].concat(entry.section);
      if (!names.length || names.some((name) => typeof name !== "string" || !/^(__[A-Za-z0-9_]+,)?__[A-Za-z0-9_]+$/.test(name))) throw new Error(`${ALLOWLIST}[${i}] "section" must be a Mach-O section's name (__debug_info, or __DWARF,__debug_info), or a list of them`);
      if (!Number.isInteger(entry.count)) throw new Error(`${ALLOWLIST}[${i}] a "section" entry needs a whole-number "count"`);
      if (each && (Object.values(each).some((n) => !Number.isInteger(n) || n < 1) || Object.values(each).reduce((a, b) => a + b, 0) !== entry.count)) throw new Error(`${ALLOWLIST}[${i}] each "section" needs its own whole-number count, and "count" is their sum`);
    }
    return { ...entry, match: globToRegex(entry.file), names, split: entry.split === true, section: entry.section ?? null, dsym: /\.dSYM\//.test(entry.file), used: 0 };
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
 * #299 B2: the sections of a Mach-O file (thin, or each slice of a fat one), where their bytes are in
 * the file: [{ name: "__SEG,__sect", section: "__sect", from, to }], or [] when it isn't one. A
 * "section" allowlist entry lets a hit through only inside the section it names.
 */
export function machoSections(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 32) return [];
  const out = [];
  const thin = (base, end) => {
    if (base + 28 > end) return false;
    const magic = buf.readUInt32LE(base);
    const wide = magic === 0xfeedfacf;
    if (!wide && magic !== 0xfeedface) return false;
    const ncmds = buf.readUInt32LE(base + 16);
    let at = base + (wide ? 32 : 28);
    for (let i = 0; i < ncmds; i++) {
      if (at + 8 > end) return false;
      const cmd = buf.readUInt32LE(at);
      const size = buf.readUInt32LE(at + 4);
      if (size < 8 || at + size > end) return false;
      if (cmd === (wide ? 0x19 : 0x1)) {
        const head = wide ? 72 : 56;
        const each = wide ? 80 : 68;
        const count = buf.readUInt32LE(at + (wide ? 64 : 48));
        if (head + count * each > size) return false;
        for (let k = 0; k < count; k++) {
          const o = at + head + k * each;
          const section = buf.toString("latin1", o, o + 16).replace(/\0[\s\S]*$/, "");
          const segment = buf.toString("latin1", o + 16, o + 32).replace(/\0[\s\S]*$/, "");
          const length = wide ? Number(buf.readBigUInt64LE(o + 40)) : buf.readUInt32LE(o + 36);
          const offset = buf.readUInt32LE(o + (wide ? 48 : 40));
          // Zero-fill sections (no bytes in the file) have no offset.
          if (offset && base + offset + length <= end) out.push({ name: `${segment},${section}`, section, from: base + offset, to: base + offset + length });
        }
      }
      // LC_SYMTAB: the symbol table's records alone (numbers: an offset into the string table, a type, an
      // address). The string table beside it holds the names: it's no section here, so never allowed.
      if (cmd === 0x2 && size >= 24) {
        const from = base + buf.readUInt32LE(at + 8);
        const to = from + buf.readUInt32LE(at + 12) * (wide ? 16 : 12);
        if (to > from && to <= end) out.push({ name: "__LINKEDIT,__symtab", section: "__symtab", from, to });
      }
      at += size;
    }
    return true;
  };
  if (thin(0, buf.length)) return out;
  const fat = buf.readUInt32BE(0);
  if (fat !== 0xcafebabe && fat !== 0xcafebabf) return [];
  const count = buf.readUInt32BE(4);
  const entry = fat === 0xcafebabf ? 32 : 20;
  if (count < 1 || count > 32 || 8 + count * entry > buf.length) return [];
  for (let i = 0; i < count; i++) {
    const at = 8 + i * entry;
    const offset = fat === 0xcafebabf ? Number(buf.readBigUInt64BE(at + 8)) : buf.readUInt32BE(at + 8);
    const size = fat === 0xcafebabf ? Number(buf.readBigUInt64BE(at + 16)) : buf.readUInt32BE(at + 12);
    if (offset + size <= buf.length) thin(offset, offset + size);
  }
  return out;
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
  return { body, signatures: ranges.map(([start, end]) => withoutDigests(buf.subarray(start, end))) };
}

const CSMAGIC_EMBEDDED_SIGNATURE = 0xfade0cc0;
const CSMAGIC_CODEDIRECTORY = 0xfade0c02;

/**
 * lists/66 U6: a code signature with its CodeDirectories' hash slots zeroed (a copy; newlines kept).
 * Those slots are SHA digests of the file's pages and its special parts: no text can be in them,
 * and three of their random bytes matching a short pattern moved with every build (the core's
 * simulator slice after a rebuild). Everything else stays scanned: the identifier, the team id, the
 * entitlements, the requirements and the certificates.
 */
export function withoutDigests(sig) {
  if (!Buffer.isBuffer(sig) || sig.length < 12 || sig.readUInt32BE(0) !== CSMAGIC_EMBEDDED_SIGNATURE) return sig;
  const out = Buffer.from(sig);
  const count = sig.readUInt32BE(8);
  if (count > 64 || 12 + count * 8 > sig.length) return sig;
  for (let i = 0; i < count; i++) {
    const at = sig.readUInt32BE(16 + i * 8);
    if (at + 40 > sig.length || sig.readUInt32BE(at) !== CSMAGIC_CODEDIRECTORY) continue;
    const length = sig.readUInt32BE(at + 4);
    const hashOffset = sig.readUInt32BE(at + 16);
    const special = sig.readUInt32BE(at + 24);
    const slots = sig.readUInt32BE(at + 28);
    const hashSize = sig.readUInt8(at + 36);
    const from = at + hashOffset - special * hashSize;
    const to = at + hashOffset + slots * hashSize;
    if (hashSize < 16 || hashSize > 64 || from < at + 40 || to > at + length || to > sig.length) continue;
    for (let j = from; j < to; j++) if (out[j] !== 0x0a) out[j] = 0;
  }
  return out;
}

/** Every hit in one buffer or string: [{ line, label }]. Binary files are also read without NULs (UTF-16). */
export function scanBuffer(buf, words) {
  return scanWords(buf, words).map(({ line, label }) => ({ line, label }));
}

const isSymbolChar = (c) => (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95 || c === 36 || c === 46;
const NAMES_KEPT = 50;

/**
 * scanBuffer with what lists/66 U6's name patterns need, per hit: `names`, the runs of symbol
 * characters ([A-Za-z0-9_$.]) each match sits in, in the text as it is (a mangled symbol, say;
 * at most NAMES_KEPT), and `split`, whether some match appears only once the zero bytes are taken
 * out (it spans separate C strings, or it's UTF-16 text), and `offsets`, where each match starts in
 * the bytes as they are (#299 B2, for "section" entries). Never printed: they hold the matched text.
 */
export function scanWords(buf, words) {
  const plain = typeof buf === "string" ? buf : buf.toString("latin1");
  const variants = [plain];
  // Where the zero bytes are in the plain text, to tell a match of the joined text that's only
  // there because zero bytes were taken out from one the plain text has too.
  let zeros = null;
  if (plain.includes("\u0000")) {
    variants.push(plain.replace(/\u0000/g, ""));
    zeros = [];
    for (let i = plain.indexOf("\u0000"); i !== -1; i = plain.indexOf("\u0000", i + 1)) zeros.push(i);
  }
  const hits = new Map();
  variants.forEach((text, variant) => {
    for (const { label, regex } of words) {
      regex.lastIndex = 0;
      let k = 0; // zero bytes before the current joined position (matches come left to right)
      const toPlain = (i) => {
        while (k < zeros.length && zeros[k] <= i + k) k++;
        return i + k;
      };
      let m;
      while ((m = regex.exec(text))) {
        let line = 1;
        for (let i = text.indexOf("\n"); i !== -1 && i < m.index; i = text.indexOf("\n", i + 1)) line++;
        const key = `${line}\u0000${label}`;
        const hit = hits.get(key) ?? { line, label, names: [], split: false, offsets: [] };
        hits.set(key, hit);
        const end = m.index + Math.max(1, m[0].length);
        if (variant === 0) {
          let from = m.index;
          let to = end;
          while (from > 0 && isSymbolChar(text.charCodeAt(from - 1))) from--;
          while (to < text.length && isSymbolChar(text.charCodeAt(to))) to++;
          const name = text.slice(from, to);
          if (hit.names.length < NAMES_KEPT && !hit.names.includes(name)) hit.names.push(name);
          if (!hit.offsets.includes(m.index)) hit.offsets.push(m.index);
        } else {
          const start = toPlain(m.index);
          const last = toPlain(end - 1);
          if (last - start !== end - 1 - m.index) {
            hit.split = true;
            if (!hit.offsets.includes(start)) hit.offsets.push(start);
          }
        }
        if (m[0].length === 0) regex.lastIndex++;
      }
    }
  });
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
  const scan = (buf) => [...scanWords(buf, words), ...scanHashes(buf, hashes), ...secretHits(buf)];
  const leaks = [];
  const warnings = [];
  const counts = { files: 0, names: 0, commits: 0, blobs: 0, dist: 0 };

  const report = (where, file, hits, buf = null) => {
    const perLabel = new Map();
    // (request 646) A file may have two entries for one label, one plain and one `split`: each holds only hits of its own shape.
    const entriesOf = (label) => (file != null && !isSecret(label) ? allow.filter((a) => a.label === label && a.match.test(file)) : []);
    const twoShapes = (label) => new Set(entriesOf(label).filter((a) => a.section).map((a) => a.split)).size === 2;
    for (const hit of hits) {
      const key = twoShapes(hit.label) ? `${hit.label}\0${Boolean(hit.split)}` : hit.label;
      perLabel.set(key, [...(perLabel.get(key) ?? []), hit]);
    }
    let sections = null;
    for (const labelHits of perLabel.values()) {
      const { label } = labelHits[0];
      const entries = entriesOf(label);
      const allowed = twoShapes(label) ? entries.find((a) => a.section && a.split === Boolean(labelHits[0].split)) : entries[0];
      if (allowed && allowed.section) {
        // #299 B2: a "section" entry lets a match through only inside the Mach-O section it names
        // (the bytes as they are), in the entry's shape (plain unless `split`), and its count is a
        // hard limit on the matches, a dSYM's too: one more, or one anywhere else, is a leak.
        sections ??= buf ? machoSections(buf) : [];
        const each = typeof allowed.section === "object" && !Array.isArray(allowed.section) ? allowed.section : null;
        const named = each ? Object.keys(each) : [].concat(allowed.section);
        const rangesOf = (names) => sections.filter((s) => names.includes(s.name) || names.includes(s.section));
        const within = (ranges) => (offset) => ranges.some((r) => offset >= r.from && offset < r.to);
        const inside = within(rangesOf(named));
        // A hit of the hashed phrases has no offsets: never fits.
        const fits = (hit) =>
          Boolean(hit.split) === allowed.split &&
          (hit.offsets?.length ?? 0) > 0 &&
          hit.offsets.every(inside) &&
          (!allowed.names || (hit.names?.length > 0 && hit.names.every((name) => allowed.names.test(name))));
        const misfits = labelHits.filter((hit) => !fits(hit));
        for (const { line } of misfits) leaks.push(`${where}:${line} ${label} (not where the allowlist's shape allows it)`);
        const fitting = labelHits.filter(fits);
        const matches = fitting.reduce((n, hit) => n + hit.offsets.length, 0);
        // lists/148: a section with its own count holds to it, whatever the others have left over.
        const over = each && named.map((name) => [name, fitting.flatMap((hit) => hit.offsets).filter(within(rangesOf([name]))).length]).find(([name, n]) => n > each[name]);
        if (over) for (const { line } of fitting) leaks.push(`${where}:${line} ${label} (over the allowlisted count: ${over[1]} in ${over[0]}, the allowlist says ${each[over[0]]})`);
        else if (matches > allowed.count) for (const { line } of fitting) leaks.push(`${where}:${line} ${label} (over the allowlisted count: ${matches} in the section, the allowlist says ${allowed.count})`);
        else allowed.used += fitting.length;
      } else if (allowed && (allowed.names || allowed.split)) {
        // lists/66 U6: a shape entry lets a hit through only where it sits in names of that shape
        // (`names`, every one of them), or where it's only there once the zero bytes are out
        // (`split`: across separate C strings); anything else in the file is a leak. The count is
        // then a warning (a dSYM's names come and go with each build of the code).
        const fits = (hit) => {
          if (hit.split && !allowed.split) return false;
          if (hit.names?.length) return Boolean(allowed.names) && hit.names.every((name) => allowed.names.test(name));
          return Boolean(hit.split);
        };
        const misfits = labelHits.filter((hit) => !fits(hit));
        for (const { line } of misfits) leaks.push(`${where}:${line} ${label} (not where the allowlist's shape allows it)`);
        const fitting = labelHits.length - misfits.length;
        allowed.used += fitting;
        if (allowed.count !== "any" && fitting > allowed.count) warnings.push(`${where} ${label}: ${fitting} lines in allowlisted shapes, the allowlist says ${allowed.count} (update its count)`);
      } else if (allowed && (allowed.count === "any" || labelHits.length <= allowed.count)) allowed.used += labelHits.length;
      else if (allowed?.dsym) {
        // lists/66 U6: in a dSYM the count is a warning, not a failure.
        allowed.used += labelHits.length;
        warnings.push(`${where} ${label}: ${labelHits.length} lines, the allowlist says ${allowed.count} (update its count)`);
      } else for (const { line } of labelHits) leaks.push(`${where}:${line} ${label}${allowed ? " (over the allowlisted count)" : ""}`);
    }
  };
  const scanName = (where, file) => {
    counts.names++;
    report(`${where} (file name)`, file, [...scan(file), ...secretNameHits(file)]);
  };
  // A built file: its own bytes, and a Mach-O's code signature as `<file>#code-signature`.
  const scanBuilt = (rel, buf) => {
    const { body, signatures } = splitCodeSignature(buf);
    report(rel, rel, scan(body), body);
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
  for (const line of warnings) log(`WARNING ${line}`);
  const allowed = allow.reduce((n, a) => n + a.used, 0);
  log(
    `check-leaks: ${words.length} patterns, ${hashes?.table.size ?? 0} hashed runs; ${counts.files} files, ${counts.names} names, ${counts.commits} commits, ` +
      `${counts.blobs} history blobs, ${counts.dist} build files; ${leaks.length} leak(s), ${allowed} allowlisted hit(s)${warnings.length ? `, ${warnings.length} count warning(s)` : ""}`,
  );
  return { leaks, allowed, counts, warnings };
}

/** Run as a command (not imported)? Both sides as real paths, so a symlinked path (macOS's /tmp)
 * still runs it: comparing URLs skipped the command there and exited 0 without checking anything. */
function isMain() {
  try {
    return Boolean(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) {
  let result;
  try {
    result = run({ argv: process.argv.slice(2) });
  } catch (error) {
    fail(error.message);
  }
  if (result.leaks.length) process.exit(1);
}
