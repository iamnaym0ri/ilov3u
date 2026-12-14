#!/usr/bin/env node
// The App Store page of version 1.0 (en-US), through the App Store Connect API with the key the
// uploads use (scripts/lib/asc-key.mjs, ~/.appstoreconnect/ilov3u). #425.
//
//   node scripts/asc-store.mjs                        a read-only look (the default; changes nothing):
//                                                    the version, its state, which text fields are
//                                                    filled and the screenshot sets it has
//   node scripts/asc-store.mjs screenshots <display type> <folder>
//                                                    that display size's screenshots replaced by the
//                                                    folder's PNGs, in file name order
//                                                    (e.g. APP_IPHONE_67: the 6.9" iPhone, 1320 x 2868)
//   node scripts/asc-store.mjs text <file.json>       the text fields set from a JSON file: name,
//                                                    subtitle, promotionalText, description, keywords,
//                                                    supportUrl, privacyPolicyUrl (marketingUrl too),
//                                                    primaryCategory, secondaryCategory (an App Store
//                                                    category id, e.g. LIFESTYLE), and "locale" (en-US)
//   node scripts/asc-store.mjs check <display type> <folder> <file.json>
//                                                    read-only: the pictures there, processed and in
//                                                    the folder's order, and every field equal to the file
//
// Either change makes version 1.0 first if it isn't there, with a manual release.
//
// What it never does: submit for review, release, or touch prices, availability, agreements or
// countries. It has no call for any of them, and `guard` refuses every write outside the few
// resources the page needs. The key ID, the issuer and the token never reach the output.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BRAND } from "../shared/brand.js";
import { findAscKey, redactor } from "./lib/asc-key.mjs";

export const API = "https://api.appstoreconnect.apple.com";
export const VERSION = "1.0";
export const LOCALE = "en-US";

/** Where the text fields live: the app's info (name, subtitle, privacy) or the version (the rest). */
export const INFO_FIELDS = ["name", "subtitle", "privacyPolicyUrl"];
export const VERSION_FIELDS = ["description", "keywords", "promotionalText", "supportUrl", "marketingUrl"];
export const CATEGORY_FIELDS = ["primaryCategory", "secondaryCategory"];

/** The only writes this script makes (method and path). Anything else is refused before it's sent. */
const WRITES = [
  ["POST", /^\/v1\/appStoreVersions$/],
  ["PATCH", /^\/v1\/appStoreVersions\/[\w-]+$/],
  ["POST", /^\/v1\/appStoreVersionLocalizations$/],
  ["PATCH", /^\/v1\/appStoreVersionLocalizations\/[\w-]+$/],
  ["PATCH", /^\/v1\/appInfoLocalizations\/[\w-]+$/],
  ["PATCH", /^\/v1\/appInfos\/[\w-]+$/],
  ["POST", /^\/v1\/appScreenshotSets$/],
  ["PATCH", /^\/v1\/appScreenshotSets\/[\w-]+\/relationships\/appScreenshots$/],
  ["POST", /^\/v1\/appScreenshots$/],
  ["PATCH", /^\/v1\/appScreenshots\/[\w-]+$/],
  ["DELETE", /^\/v1\/appScreenshots\/[\w-]+$/],
];

/** Throws unless a request is a read, or one of the page's own writes. */
export function guard(method, pathname) {
  const verb = method.toUpperCase();
  if (verb === "GET") return;
  if (!WRITES.some(([m, rx]) => m === verb && rx.test(pathname))) throw new Error(`refused: ${verb} ${pathname} isn't one of the store page's writes`);
}

/** A 15-minute token for the key (ES256, as App Store Connect asks). */
export function token(key, now = Math.floor(Date.now() / 1000)) {
  const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const head = part({ alg: "ES256", kid: key.keyId, typ: "JWT" });
  const body = part({ iss: key.issuer, iat: now, exp: now + 15 * 60, aud: "appstoreconnect-v1" });
  const pem = key.pem ?? fs.readFileSync(key.keyPath, "utf8");
  const signature = crypto.sign("sha256", Buffer.from(`${head}.${body}`), { key: pem, dsaEncoding: "ieee-p1363" });
  return `${head}.${body}.${signature.toString("base64url")}`;
}

/** The folder's PNGs in file name order. */
export function pngsIn(folder) {
  return fs
    .readdirSync(folder)
    .filter((name) => /\.png$/i.test(name) && !name.startsWith("."))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .map((name) => path.join(folder, name));
}

/** The JSON file's fields split into the app info's, the version's and the categories; an unknown one is an error. */
export function splitText({ locale = LOCALE, ...fields }) {
  if (locale !== LOCALE) throw new Error(`the file is for ${locale}; this script sets ${LOCALE}`);
  const known = new Set([...INFO_FIELDS, ...VERSION_FIELDS, ...CATEGORY_FIELDS]);
  const unknown = Object.keys(fields).filter((k) => !known.has(k));
  if (unknown.length) throw new Error(`unknown fields: ${unknown.join(", ")} (known: ${[...known].join(", ")})`);
  for (const [k, v] of Object.entries(fields)) if (typeof v !== "string") throw new Error(`${k} must be text`);
  const pick = (names) => Object.fromEntries(names.filter((k) => k in fields).map((k) => [k, fields[k]]));
  return { info: pick(INFO_FIELDS), version: pick(VERSION_FIELDS), categories: pick(CATEGORY_FIELDS) };
}

/** A small client: JSON in and out, every request through `guard`, errors redacted. */
export function client({ key, fetchImpl = fetch, redact = redactor(key), say = (line) => console.log(line) }) {
  let jwt = null;
  let made = 0;
  const auth = () => {
    const now = Math.floor(Date.now() / 1000);
    if (!jwt || now - made > 10 * 60) [jwt, made] = [token(key, now), now];
    return jwt;
  };
  const call = async (method, url, body) => {
    const target = new URL(url, API);
    guard(method, target.pathname);
    const res = await fetchImpl(target, {
      method,
      headers: { Authorization: `Bearer ${auth()}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    if (!res.ok) {
      let detail = text.slice(0, 600);
      try {
        detail = JSON.parse(text).errors.map((e) => `${e.code}: ${e.detail ?? e.title}`).join("; ");
      } catch {
        // Not JSON: the start of the text.
      }
      throw new Error(redact(`${method} ${target.pathname} → ${res.status} ${detail}`));
    }
    return text ? JSON.parse(text) : null;
  };
  const all = async (url) => {
    const out = [];
    for (let next = url; next; ) {
      const page = await call("GET", next);
      out.push(...(page.data ?? []));
      next = page.links?.next ?? null;
    }
    return out;
  };
  return { call, all, get: (url) => call("GET", url), say };
}

export async function findApp(api) {
  const apps = await api.all(`/v1/apps?filter[bundleId]=${encodeURIComponent(BRAND.bundleId)}&fields[apps]=bundleId,name`);
  const app = apps.find((a) => a.attributes?.bundleId === BRAND.bundleId);
  if (!app) throw new Error(`App Store Connect has no app with the bundle id ${BRAND.bundleId} for this key`);
  return app;
}

export async function findVersion(api, app) {
  const list = await api.all(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&filter[versionString]=${VERSION}`);
  return list.find((v) => v.attributes?.versionString === VERSION) ?? null;
}

/** Version 1.0, made with a manual release if it isn't there; a manual release if it is. */
export async function ensureVersion(api, app) {
  const found = await findVersion(api, app);
  if (!found) {
    const made = await api.call("POST", "/v1/appStoreVersions", {
      data: { type: "appStoreVersions", attributes: { platform: "IOS", versionString: VERSION, releaseType: "MANUAL" }, relationships: { app: { data: { type: "apps", id: app.id } } } },
    });
    api.say(`version ${VERSION}: made, with a manual release`);
    return made.data;
  }
  if (found.attributes.releaseType !== "MANUAL") {
    await api.call("PATCH", `/v1/appStoreVersions/${found.id}`, { data: { type: "appStoreVersions", id: found.id, attributes: { releaseType: "MANUAL" } } });
    api.say(`version ${VERSION}: release type set to manual (was ${found.attributes.releaseType})`);
  }
  return found;
}

async function versionLocalization(api, version, { make = false } = {}) {
  const list = await api.all(`/v1/appStoreVersions/${version.id}/appStoreVersionLocalizations`);
  const found = list.find((l) => l.attributes?.locale === LOCALE);
  if (found || !make) return found ?? null;
  const made = await api.call("POST", "/v1/appStoreVersionLocalizations", {
    data: { type: "appStoreVersionLocalizations", attributes: { locale: LOCALE }, relationships: { appStoreVersion: { data: { type: "appStoreVersions", id: version.id } } } },
  });
  return made.data;
}

/** The app info that's still editable (the one not yet live), and its en-US localization. */
async function infoLocalization(api, app) {
  const infos = await api.all(`/v1/apps/${app.id}/appInfos`);
  const live = new Set(["READY_FOR_DISTRIBUTION", "READY_FOR_SALE"]);
  const info = infos.find((i) => !live.has(i.attributes?.appStoreState ?? i.attributes?.state)) ?? infos[0];
  if (!info) return { info: null, loc: null };
  const locs = await api.all(`/v1/appInfos/${info.id}/appInfoLocalizations`);
  return { info, loc: locs.find((l) => l.attributes?.locale === LOCALE) ?? null };
}

const filled = (attrs, names) => names.map((k) => `${k} ${attrs?.[k] ? `filled (${String(attrs[k]).length} chars)` : "empty"}`);

/** The read-only look. */
export async function dryRun(api) {
  const app = await findApp(api);
  api.say(`app: "${app.attributes.name}" (${BRAND.bundleId})`);
  const version = await findVersion(api, app);
  if (!version) api.say(`version ${VERSION}: not there yet (the first change makes it, with a manual release)`);
  else {
    const a = version.attributes;
    api.say(`version ${VERSION}: state ${a.appVersionState ?? a.appStoreState}, release type ${a.releaseType ?? "not set"}`);
  }
  const { info, loc } = await infoLocalization(api, app);
  api.say(`app info (${info ? info.attributes?.appStoreState ?? info.attributes?.state : "none"}), ${LOCALE}: ${loc ? filled(loc.attributes, INFO_FIELDS).join(", ") : "no localization"}`);
  const vloc = version ? await versionLocalization(api, version) : null;
  api.say(`version ${LOCALE}: ${vloc ? filled(vloc.attributes, VERSION_FIELDS).join(", ") : "no localization yet"}`);
  const sets = vloc ? await api.all(`/v1/appStoreVersionLocalizations/${vloc.id}/appScreenshotSets?include=appScreenshots`) : [];
  if (!sets.length) api.say("screenshots: none yet");
  for (const set of sets) api.say(`screenshots ${set.attributes.screenshotDisplayType}: ${set.relationships?.appScreenshots?.data?.length ?? 0}`);
  return { app, version, info, loc, vloc, sets };
}

const md5 = (buf) => crypto.createHash("md5").update(buf).digest("hex");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** A display size's screenshots replaced by the folder's PNGs, in file name order. */
export async function replaceScreenshots(api, displayType, folder, { fetchImpl = fetch, pause = wait } = {}) {
  if (!/^APP_(IPHONE|IPAD|DESKTOP|APPLE_TV|APPLE_VISION|WATCH)_[A-Z0-9_]+$/.test(displayType)) throw new Error(`not a screenshot display type: ${displayType}`);
  const files = pngsIn(folder);
  if (!files.length) throw new Error(`no PNGs in ${folder}`);
  if (files.length > 10) throw new Error(`${files.length} PNGs: a display size takes at most 10`);
  const app = await findApp(api);
  const version = await ensureVersion(api, app);
  const loc = await versionLocalization(api, version, { make: true });
  const sets = await api.all(`/v1/appStoreVersionLocalizations/${loc.id}/appScreenshotSets`);
  let set = sets.find((s) => s.attributes.screenshotDisplayType === displayType);
  if (!set) {
    set = (
      await api.call("POST", "/v1/appScreenshotSets", {
        data: { type: "appScreenshotSets", attributes: { screenshotDisplayType: displayType }, relationships: { appStoreVersionLocalization: { data: { type: "appStoreVersionLocalizations", id: loc.id } } } },
      })
    ).data;
  }
  const old = await api.all(`/v1/appScreenshotSets/${set.id}/appScreenshots`);
  for (const shot of old) await api.call("DELETE", `/v1/appScreenshots/${shot.id}`);
  api.say(`${displayType}: ${old.length} old screenshot(s) taken away`);
  const ids = [];
  for (const file of files) {
    const buf = fs.readFileSync(file);
    const name = path.basename(file);
    const made = (
      await api.call("POST", "/v1/appScreenshots", {
        data: { type: "appScreenshots", attributes: { fileName: name, fileSize: buf.length }, relationships: { appScreenshotSet: { data: { type: "appScreenshotSets", id: set.id } } } },
      })
    ).data;
    // The parts go straight to Apple's upload addresses (no token: each address carries its own).
    for (const op of made.attributes.uploadOperations ?? []) {
      const headers = Object.fromEntries((op.requestHeaders ?? []).map((h) => [h.name, h.value]));
      const res = await fetchImpl(op.url, { method: op.method, headers, body: buf.subarray(op.offset, op.offset + op.length) });
      if (!res.ok) throw new Error(`${name}: a part's upload answered ${res.status}`);
    }
    await api.call("PATCH", `/v1/appScreenshots/${made.id}`, { data: { type: "appScreenshots", id: made.id, attributes: { uploaded: true, sourceFileChecksum: md5(buf) } } });
    ids.push(made.id);
    api.say(`${displayType}: ${name} sent (${buf.length} bytes)`);
  }
  // Apple checks each picture; wait for every one (or say which failed and why).
  for (let tries = 0; ; tries += 1) {
    const states = await Promise.all(ids.map((id) => api.get(`/v1/appScreenshots/${id}`).then((r) => r.data.attributes.assetDeliveryState)));
    const failed = states.map((s, i) => [s, files[i]]).filter(([s]) => s?.state === "FAILED");
    if (failed.length) throw new Error(failed.map(([s, f]) => `${path.basename(f)}: ${(s.errors ?? []).map((e) => e.description ?? e.code).join("; ") || "failed"}`).join(" / "));
    if (states.every((s) => s?.state === "COMPLETE")) break;
    if (tries >= 60) throw new Error("Apple hasn't finished checking the pictures after 5 minutes; run the read-only look later");
    await pause(5000);
  }
  await api.call("PATCH", `/v1/appScreenshotSets/${set.id}/relationships/appScreenshots`, { data: ids.map((id) => ({ type: "appScreenshots", id })) });
  api.say(`${displayType}: ${ids.length} screenshot(s) in place, in file name order`);
  return ids;
}

/** The text fields from a JSON file. */
export async function setText(api, fields) {
  const { info, version: vfields, categories } = splitText(fields);
  const app = await findApp(api);
  const version = await ensureVersion(api, app);
  if (Object.keys(vfields).length) {
    const loc = await versionLocalization(api, version, { make: true });
    await api.call("PATCH", `/v1/appStoreVersionLocalizations/${loc.id}`, { data: { type: "appStoreVersionLocalizations", id: loc.id, attributes: vfields } });
    api.say(`version ${LOCALE}: ${Object.keys(vfields).join(", ")} set`);
  }
  if (Object.keys(info).length) {
    const { loc } = await infoLocalization(api, app);
    if (!loc) throw new Error(`the app info has no ${LOCALE} localization to set ${Object.keys(info).join(", ")} on`);
    await api.call("PATCH", `/v1/appInfoLocalizations/${loc.id}`, { data: { type: "appInfoLocalizations", id: loc.id, attributes: info } });
    api.say(`app info ${LOCALE}: ${Object.keys(info).join(", ")} set`);
  }
  if (Object.keys(categories).length) {
    const { info: appInfo } = await infoLocalization(api, app);
    const relationships = Object.fromEntries(Object.entries(categories).map(([k, id]) => [k, { data: { type: "appCategories", id } }]));
    await api.call("PATCH", `/v1/appInfos/${appInfo.id}`, { data: { type: "appInfos", id: appInfo.id, relationships } });
    api.say(`app info: ${Object.entries(categories).map(([k, v]) => `${k} ${v}`).join(", ")} set`);
  }
}

/** Read-only: the display size's pictures (processed, in the folder's order) and every field equal to the file. */
export async function check(api, displayType, folder, fields) {
  const { info, version: vfields, categories } = splitText(fields);
  const problems = [];
  const app = await findApp(api);
  const version = await findVersion(api, app);
  if (!version) return [`no version ${VERSION}`];
  const a = version.attributes;
  api.say(`version ${VERSION}: state ${a.appVersionState ?? a.appStoreState}, release type ${a.releaseType}`);
  if (a.releaseType !== "MANUAL") problems.push(`release type ${a.releaseType}, not MANUAL`);
  const vloc = await versionLocalization(api, version);
  const sets = vloc ? await api.all(`/v1/appStoreVersionLocalizations/${vloc.id}/appScreenshotSets`) : [];
  const set = sets.find((x) => x.attributes.screenshotDisplayType === displayType);
  const shots = set ? await api.all(`/v1/appScreenshotSets/${set.id}/appScreenshots`) : [];
  const want = pngsIn(folder).map((f) => path.basename(f));
  const got = shots.map((x) => x.attributes.fileName);
  const states = shots.map((x) => x.attributes.assetDeliveryState?.state ?? "?");
  api.say(`${displayType}: ${got.length} picture(s): ${got.map((n, i) => `${n} ${states[i]}`).join(", ")}`);
  if (JSON.stringify(got) !== JSON.stringify(want)) problems.push(`pictures ${got.join(",")} != folder ${want.join(",")}`);
  if (states.some((x) => x !== "COMPLETE")) problems.push("not every picture is COMPLETE");
  const same = (where, attrs, wanted) => {
    for (const [k, v] of Object.entries(wanted)) if ((attrs?.[k] ?? "") !== v) problems.push(`${where} ${k} differs (${String(attrs?.[k] ?? "").length} chars there, ${v.length} in the file)`);
  };
  same("version", vloc?.attributes, vfields);
  const { info: appInfo, loc } = await infoLocalization(api, app);
  same("app info", loc?.attributes, info);
  for (const k of Object.keys(categories)) {
    const rel = await api.get(`/v1/appInfos/${appInfo.id}/relationships/${k}`);
    if (rel?.data?.id !== categories[k]) problems.push(`${k} ${rel?.data?.id ?? "none"}, not ${categories[k]}`);
  }
  api.say(problems.length ? `differences: ${problems.join("; ")}` : `every field equals the file (${Object.keys({ ...info, ...vfields, ...categories }).length} fields)`);
  return problems;
}

async function main(argv) {
  const key = findAscKey();
  if (key.state !== "ready") {
    console.error(key.state === "none" ? "asc-store: no App Store Connect API key folder (~/.appstoreconnect/ilov3u)" : `asc-store: ${key.problems.join("; ")}`);
    return 1;
  }
  const api = client({ key, say: (line) => console.log(`asc-store: ${line}`) });
  const [what, ...rest] = argv;
  if (!what || what === "--dry-run") await dryRun(api);
  else if (what === "screenshots" && rest.length === 2) await replaceScreenshots(api, rest[0], path.resolve(rest[1]));
  else if (what === "text" && rest.length === 1) await setText(api, JSON.parse(fs.readFileSync(rest[0], "utf8")));
  else if (what === "check" && rest.length === 3) return (await check(api, rest[0], path.resolve(rest[1]), JSON.parse(fs.readFileSync(rest[2], "utf8")))).length ? 1 : 0;
  else {
    console.error("usage: node scripts/asc-store.mjs [--dry-run] | screenshots <display type> <folder> | text <file.json> | check <display type> <folder> <file.json>");
    return 2;
  }
  return 0;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (error) => {
      console.error(`asc-store: ${redactor(findAscKey())(error?.message ?? error)}`);
      process.exit(1);
    },
  );
}
