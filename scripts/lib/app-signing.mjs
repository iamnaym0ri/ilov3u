// The parts of scripts/sign-app-bundle.mjs that decide whether to sign, kept free of git, npm and
// the network so scripts/test-app-signing.mjs can check them.
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { BRAND } from "../../shared/brand.js";
import { timeFromVersion, versionFromTime } from "../../shared/appVersion.js";

/**
 * Compares the signing Mac's own build of a commit (its dist/app-bundle/latest.json) with what the
 * site serves. Signing needs every field the signature covers to be identical: version, minBuild,
 * appBuild, and each file's name and SHA-256. Returns the differences so a failed run says why.
 */
export function compareManifests(local, live) {
  const problems = [];
  for (const field of ["version", "minBuild", "appBuild"]) {
    if ((local?.[field] ?? null) !== (live?.[field] ?? null)) problems.push(`${field}: this commit builds ${JSON.stringify(local?.[field] ?? null)}, ${BRAND.domain} has ${JSON.stringify(live?.[field] ?? null)}`);
  }
  const index = (latest) => {
    const files = new Map();
    for (const entry of latest?.manifest ?? []) {
      if (files.has(entry.file_name)) problems.push(`${entry.file_name}: listed twice`);
      files.set(entry.file_name, entry.file_hash);
    }
    return files;
  };
  const mine = index(local);
  const theirs = index(live);
  const differ = [];
  const onlyLocal = [];
  const onlyLive = [];
  let same = 0;
  for (const [name, hash] of mine) {
    if (!theirs.has(name)) onlyLocal.push(name);
    else if (theirs.get(name) === hash) same += 1;
    else differ.push(name);
  }
  for (const name of theirs.keys()) if (!mine.has(name)) onlyLive.push(name);
  for (const name of differ) problems.push(`${name}: different bytes`);
  for (const name of onlyLocal) problems.push(`${name}: only in this commit's build`);
  for (const name of onlyLive) problems.push(`${name}: only on ${BRAND.domain}`);
  if (!mine.size) problems.push("this commit's build lists no files");
  return { ok: problems.length === 0, same, differ, onlyLocal, onlyLive, problems };
}

/**
 * Which version to build and sign. Normally the commit's own (vite.config.js: its committer time),
 * and the site must already serve exactly that. `trustLive` is the fallback for a host build that
 * had no git and fell back to its build time: the live version is used only if it lies between the
 * commit's time (less `skew`) and now (plus `skew`), so a hijacked server can't push the version far
 * ahead and freeze later updates.
 */
export function chooseVersion({ commitTime, liveVersion, now = Date.now() / 1000, trustLive = false, skew = 600 }) {
  const expected = versionFromTime(commitTime);
  if (liveVersion === expected) return { ok: true, version: expected, expected };
  const liveTime = timeFromVersion(liveVersion);
  if (liveTime !== null && liveTime < commitTime - skew) {
    return { ok: false, expected, waiting: true, problem: `${BRAND.domain} still serves ${liveVersion}, older than this commit (${expected}). The web host may still be building: wait for the deploy to finish and run again.` };
  }
  if (!trustLive) {
    return { ok: false, expected, problem: `${BRAND.domain} serves ${liveVersion}, but this commit's version is ${expected}. If the web host built without git (its version is then its build time), run again with --trust-live-version.` };
  }
  if (liveTime === null) return { ok: false, expected, problem: `${BRAND.domain}'s version ${JSON.stringify(liveVersion)} isn't a 1.YYYYMMDD.HHMMSS version.` };
  if (liveTime > now + skew) return { ok: false, expected, problem: `${BRAND.domain}'s version ${liveVersion} is in the future: refusing it.` };
  return { ok: true, version: liveVersion, expected, trusted: true };
}

/**
 * Whether the site was built from the commit being signed (setup 2g). latest.json's `sourceCommit`
 * names the commit the private remote's export was made from (mobile/app-commit.json); a site that
 * doesn't say (a build from a work tree) passes here, and the file-by-file check still decides.
 * Returns the problem, or null.
 */
export function sourceProblem({ sha, liveSource, commitArg }) {
  if (liveSource == null || liveSource === sha) return null;
  if (!/^[0-9a-f]{40}$/.test(String(liveSource))) return `${BRAND.domain}'s latest.json names ${JSON.stringify(liveSource)} as its source commit, which isn't a commit.`;
  return `${BRAND.domain} was built from the export of ${liveSource.slice(0, 12)}, not ${sha.slice(0, 12)} (${commitArg}). Run again with --commit ${liveSource}.`;
}

/** Problems with the signing key's folder or file modes (folder 700, key 600), or an empty list. */
export function keyPermissionProblems({ dirMode, fileMode }) {
  const problems = [];
  if ((dirMode & 0o077) !== 0) problems.push(`~/.ilov3u-signing is mode ${(dirMode & 0o777).toString(8)}; it must be 700 (chmod 700 ~/.ilov3u-signing)`);
  if (fileMode !== undefined && (fileMode & 0o077) !== 0) problems.push(`the key file is mode ${(fileMode & 0o777).toString(8)}; it must be 600`);
  return problems;
}

/**
 * The public build inputs the web host takes from its env, from mobile/app-build-env.json in the
 * commit being signed. Only VITE_VAPID_PUBLIC_KEY is used today (empty until web push is set up);
 * VITE_API_ORIGIN must never be set for a production bundle, so it is refused here.
 */
export function buildInputs(json) {
  const value = json?.VITE_VAPID_PUBLIC_KEY;
  if (typeof value !== "string" || (value !== "" && !/^[A-Za-z0-9_-]{80,100}$/.test(value))) throw new Error("mobile/app-build-env.json needs VITE_VAPID_PUBLIC_KEY (the public web-push key, the same as the web host's, or empty)");
  if (json.VITE_API_ORIGIN !== undefined) throw new Error("mobile/app-build-env.json must not set VITE_API_ORIGIN");
  return value ? { VITE_VAPID_PUBLIC_KEY: value } : {};
}

/**
 * The environment for the signing Mac's build: nothing from the shell it was started in (a stray
 * VITE_API_ORIGIN or APP_BUNDLE_VERSION there would change the files), only a PATH with this Node,
 * HOME for npm's cache, the version and the public inputs. No NODE_ENV: with it set to production,
 * npm ci would leave out vite (a devDependency); vite build picks production by itself.
 */
export function cleanBuildEnv({ nodeBin, home, version, inputs, tmp }) {
  return {
    PATH: `${nodeBin}:/usr/bin:/bin:/usr/sbin:/sbin`,
    HOME: home,
    TMPDIR: tmp,
    LANG: "en_US.UTF-8",
    APP_BUNDLE_VERSION: version,
    SITE_URL: BRAND.siteUrl,
    npm_config_update_notifier: "false",
    npm_config_fund: "false",
    npm_config_audit: "false",
    ...inputs,
  };
}

/** A macOS sandbox profile that lets the build do anything except touch the signing key's folder. */
export const sandboxProfile = (keyDir) =>
  `(version 1)(allow default)(deny file-read* file-write* (subpath ${JSON.stringify(keyDir)}))`;

/**
 * What an over-the-air update may be (phase 6b; App Review guideline 2.5.2 and the request's
 * 2.5.19): a fix or content, never a new feature or a change to what the app is for. Those go
 * through App Review as a store build. The signer names it every time (`--purpose fix|content`);
 * anything else is refused before a build or a signature. Returns the problem, or null.
 */
export const UPDATE_PURPOSES = ["fix", "content"];
export function purposeProblem(purpose) {
  if (UPDATE_PURPOSES.includes(purpose)) return null;
  return (
    "Say what this update is: --purpose fix (a bug fix) or --purpose content (words, pictures, stickers, the day's content). " +
    "An over-the-air update never adds a feature or changes what the app does: that's a store build through App Review (docs/deploy.md)."
  );
}

// ---- nothing to update (setup 2h U2) -------------------------------------------------------------
// Every export has a version of its own (its commit time), so a docs-only release builds the same
// app files under a new version. Signing that would make every phone download a "new" bundle that
// changes nothing. The signer compares a fingerprint of the files with the last version it signed
// and with the bundle built into the store app, and refuses when either is the same.
//
// The fingerprint leaves out what only the version changes: the version literal itself
// (1.YYYYMMDD.HHMMSS in quotes) and the content hashes in the built files' names (assets/x-AbCd1234.js),
// which change with it, in the names and in the files that name them. Everything else counts.

/** The version literal the build defines (vite.config.js, __APP_BUNDLE_VERSION__), in quotes. */
const VERSION_LITERAL = /(["'`])1\.2\d{7}\.\d{1,6}\1/g;
/** A built file's content hash: `-` and 8 characters before the extension, under assets/. */
const HASHED = /^(assets\/(?:.*\/)?[^/]*?)-[A-Za-z0-9_-]{8}(\.[A-Za-z0-9]+)$/;
const TEXT = /\.(?:js|mjs|css|html|json|svg|txt|webmanifest)$/;

/** A built file's name without its content hash (`assets/index-AbCd1234.js` → `assets/index.js`). */
export const unhashedName = (name) => name.replace(HASHED, "$1$2");

/** The version a bundle's files carry (the first version literal in them), or null. */
export function bundleVersionOf(files) {
  for (const { name, data } of files) {
    if (!TEXT.test(name)) continue;
    const match = /(["'`])(1\.2\d{7}\.\d{1,6})\1/.exec(data.toString("utf8"));
    if (match) return match[2];
  }
  return null;
}

/**
 * The fingerprint of a bundle's files (`[{ name, data: Buffer }]`, the manifest's names): SHA-256
 * over each file's unhashed name and the SHA-256 of its contents with the version literal and every
 * other file's content hash taken out. Two builds of the same app files under different versions
 * have the same fingerprint; any other change to any file changes it.
 */
export function bundleFingerprint(files, { hash = (data) => createHash("sha256").update(data).digest("hex") } = {}) {
  const hashedNames = new Map();
  for (const { name } of files) {
    const plain = unhashedName(name);
    if (plain !== name) hashedNames.set(name.slice(name.lastIndexOf("/") + 1), plain.slice(plain.lastIndexOf("/") + 1));
  }
  // Each place a hashed name ends ("-" and 8 characters, then the extension), and the longest known
  // hashed name ending there (a name's own prefix may run into it). Found from the end, a bounded
  // look back, so it stays linear: an unbounded name-run before the hash (as a first try had)
  // backtracks over a run of name characters, and the word list's chunk is one run of 477 KB.
  const ending = /-[A-Za-z0-9_-]{8}\.[A-Za-z0-9]+/g;
  const longest = Math.max(0, ...[...hashedNames.keys()].map((known) => known.length));
  const plainNames = (text) => {
    let out = "";
    let done = 0;
    for (const found of text.matchAll(ending)) {
      const end = found.index + found[0].length;
      for (let start = Math.max(done, end - longest); start < found.index; start += 1) {
        const known = hashedNames.get(text.slice(start, end));
        if (known !== undefined) {
          out += text.slice(done, start) + known;
          done = end;
          break;
        }
      }
    }
    return out + text.slice(done);
  };
  const lines = files.map(({ name, data }) => {
    let body = data;
    if (TEXT.test(name)) body = Buffer.from(plainNames(data.toString("utf8").replace(VERSION_LITERAL, "$1<version>$1")), "utf8");
    return `${unhashedName(name)}\t${hash(body)}`;
  });
  return hash(Buffer.from(lines.sort().join("\n"), "utf8"));
}

/**
 * Whether signing would update nothing: the files are the same as the last signed version's or the
 * store app's built-in bundle's (`ledger`: `{ signed, builtIn }`, each `{ version, fingerprint }`).
 * Without a record of the built-in bundle it can't tell, so it says how to give one. Returns the
 * problem, or null.
 */
export function nothingToUpdateProblem({ fingerprint, version, ledger }) {
  const signed = ledger?.signed;
  const builtIn = ledger?.builtIn;
  if (signed?.fingerprint === fingerprint)
    return `Nothing to update: ${version}'s files are the same as ${signed.version}'s, the version signed last (${signed.at ?? "earlier"}). Phones would download a new version that changes nothing; leave it unsigned.`;
  if (!builtIn?.fingerprint)
    return "No record of the store app's built-in bundle on this Mac, so this can't tell whether the update changes anything: pass --built-in <App.xcarchive or its built-in-bundle.json> (scripts/ios-archive.mjs writes it next to each signed archive).";
  if (builtIn.fingerprint === fingerprint)
    return `Nothing to update: ${version}'s files are the same as the bundle built into the store app (${builtIn.version ?? "its version"}${builtIn.appBuild ? `, build ${builtIn.appBuild}` : ""}). Leave it unsigned.`;
  return null;
}

/**
 * A bundle folder's record, `{ version, fingerprint, files }`: an app folder (dist-app/, or the
 * archived App.app/public) lists its files in ota-builtin-hashes.json; a site build (dist/) in
 * app-bundle/latest.json's manifest. An .xcarchive means its App.app/public.
 */
export async function bundleRecord(dir) {
  let folder = path.resolve(dir);
  const archived = path.join(folder, "Products/Applications/App.app/public");
  if (existsSync(archived)) folder = archived;
  let names;
  // ota-builtin-hashes.json is { files: { name: { sha256, size } } } (scripts/build-app-bundle.mjs).
  if (existsSync(path.join(folder, "ota-builtin-hashes.json"))) names = Object.keys(JSON.parse(await readFile(path.join(folder, "ota-builtin-hashes.json"), "utf8")).files ?? {});
  else if (existsSync(path.join(folder, "app-bundle/latest.json"))) names = JSON.parse(await readFile(path.join(folder, "app-bundle/latest.json"), "utf8")).manifest.map((entry) => entry.file_name);
  else throw new Error(`${dir} isn't a bundle: no ota-builtin-hashes.json or app-bundle/latest.json (an .xcarchive, dist-app/ or dist/)`);
  const files = await Promise.all(names.map(async (name) => ({ name, data: await readFile(path.join(folder, name)) })));
  return { version: bundleVersionOf(files), fingerprint: bundleFingerprint(files), files: files.length };
}

/** `--built-in <path>`: a built-in-bundle.json record, or a bundle folder or archive to fingerprint. */
export async function builtInRecord(file) {
  if (statSync(file).isFile()) {
    const record = JSON.parse(await readFile(file, "utf8"));
    if (!/^[0-9a-f]{64}$/.test(record?.fingerprint ?? "")) throw new Error(`${file} has no fingerprint`);
    return record;
  }
  return bundleRecord(file);
}

/** This Mac's record of the last signed version and the store app's built-in bundle. */
export const LEDGER = path.join(homedir(), ".cache", "ilov3u-signing", "ledger.json");

export async function readLedger(file = LEDGER) {
  const text = await readFile(file, "utf8").catch((error) => (error.code === "ENOENT" ? "{}" : Promise.reject(error)));
  const ledger = JSON.parse(text);
  return { signed: ledger.signed ?? null, builtIn: ledger.builtIn ?? null };
}

export async function writeLedger(ledger, file = LEDGER) {
  await mkdir(path.dirname(file), { recursive: true });
  const temporary = `${file}.${process.pid}.tmp`;
  await writeFile(temporary, `${JSON.stringify({ signed: ledger.signed ?? null, builtIn: ledger.builtIn ?? null }, null, 2)}\n`);
  await rename(temporary, file);
}
