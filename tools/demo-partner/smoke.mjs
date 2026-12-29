#!/usr/bin/env node
// mochi against a throwaway local server, headless (development only; README.md "Checking it"):
// the review link, a scripted reviewer on its own core who pairs and does a few things, mochi's
// answers and the tour; mochi killed and started again with a message waiting; a second reviewer at the
// same time; the first one leaving; its own check of itself. About three minutes (some answers come ten
// seconds later on purpose). Prints one line per check and exits non-zero on a failure. What needs no
// real core or server is in scripts/test-mochi.mjs.
//   node tools/demo-partner/smoke.mjs
import { spawn } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { apiFor, pump, startCore } from "./core.mjs";
import { DRAWINGS } from "./doings.mjs";
import { bookOf, keyFor } from "../../src/lib/question.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, "../..");
const CORE = process.env.DEMO_PARTNER_CORE || [path.join(HERE, "core-rpc/target/release/mochi-core"), path.join(HERE, "core-rpc/target/debug/mochi-core"), path.join(ROOT, "core/target/debug/mochi-core")].find(existsSync);
const KEY = randomBytes(32).toString("base64url");
const LINK = randomBytes(18).toString("base64url");
const tmp = mkdtempSync(path.join(os.tmpdir(), "mochi-smoke-"));
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (ok, what) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  if (!ok) failed++;
};

const server = spawn(process.execPath, ["scripts/core-test-server.mjs"], { cwd: ROOT, env: { ...process.env, DATABASE_URL: "", ILOV3U_FAKE_LIVE: "stream", DEMO_PARTNER_KEY_SHA256: createHash("sha256").update(KEY).digest("hex") }, stdio: ["pipe", "pipe", "inherit"] });
const port = await new Promise((resolve) => createInterface({ input: server.stdout }).once("line", (l) => resolve(JSON.parse(l).port)));
const API = `http://127.0.0.1:${port}/api`;
const MOCHI_PORT = 18790 + Math.floor(Math.random() * 1000);
let mochi = null;
const startMochi = () => {
  mochi = spawn(process.execPath, [path.join(HERE, "mochi.mjs")], { env: { ...process.env, ILOV3U_API: API, DEMO_PARTNER_KEY: KEY, DEMO_PARTNER_LINK: LINK, DEMO_PARTNER_PORT: String(MOCHI_PORT), DEMO_PARTNER_DIR: path.join(tmp, "mochi"), DEMO_PARTNER_CORE: CORE }, stdio: ["ignore", "inherit", "inherit"] });
};
startMochi();
await pause(1500);

const core = startCore(CORE);
async function reviewer(name) {
  const res = await fetch(`${API}/auth/dev/sign-in`, { method: "POST", headers: { "x-ilov3u": "1", "content-type": "application/json" }, body: JSON.stringify({ device: { platform: "ios", label: name } }) });
  const s = await res.json();
  const r = { acct: name, session: { access: s.accessToken, refresh: s.refreshToken, deviceId: s.deviceId }, userId: s.userId };
  r.api = apiFor(API, r.session);
  r.store = { acct: name, dir: path.join(tmp, name), storeKey: randomBytes(32).toString("base64") };
  await core.call("open", r.store);
  await core.call("signup", { acct: name, account: s.userId, device: s.deviceId });
  await pump(core, name, r.api);
  return r;
}
const sync = async (r) => {
  await core.call("sync", { acct: r.acct });
  await pump(core, r.acct, r.api);
  return core.call("items", { acct: r.acct });
};
const send = async (r, kind, body, extra = {}) => {
  const id = await core.call("send", { acct: r.acct, kind, body, ...extra });
  await pump(core, r.acct, r.api);
  return id;
};
/** Waits (up to `ms`) until mochi's items satisfy `test`. */
async function waitFor(r, test, ms = 20000) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    const items = await sync(r);
    const found = items.filter((i) => !i.mine).find(test);
    if (found) return found;
    await pause(1000);
  }
  return null;
}
const mochiSays = (r, re, after = 0) => waitFor(r, (i) => i.kind === "chat" && re.test(i.body?.text ?? "") && i.createdAt >= after);

async function pairWithMochi(r) {
  const page = await (await fetch(`http://127.0.0.1:${MOCHI_PORT}/r/${LINK}`)).text();
  const link = page.match(/https:\/\/ilov3u\.love\/pair#[A-Za-z0-9_-]+/)?.[0];
  check(Boolean(link), `${r.acct}: the review link hands out an invite`);
  const id = await core.call("inviteIdOf", { link });
  const found = await r.api.json("GET", `/invites/${id}`);
  const reply = await core.call("acceptInvite", { acct: r.acct, link, offer: found.data.offer });
  const accepted = await r.api.json("POST", `/invites/${id}/accept`, { reply });
  check(accepted.status === 200, `${r.acct}: the invite accepted`);
  return link;
}

try {
  check((await fetch(`http://127.0.0.1:${MOCHI_PORT}/r/not-the-link`)).status === 404, "a wrong link finds nothing");
  const a = await reviewer("rev-a");
  await pairWithMochi(a);
  const first = await mochiSays(a, /^hi, i'm mochi, a little script made for app review\. i answer by myself with ready-made lines\./, 0);
  check(Boolean(first) && /1\. .+2\. .+3\. .+4\. .+5\. /s.test(first.body.text), "mochi says what it is first, and gives five things to try");
  check(Boolean(await waitFor(a, (i) => i.kind === "shrine_notice", 40000)), "the welcome ends with one notice for the shrine");
  const items = await sync(a);
  const kinds = (k) => items.filter((i) => !i.mine && i.kind === k).length;
  check(kinds("profile") === 1 && kinds("mood") === 1 && kinds("jar") === 3, "its picture, a feeling and battery, 3 jar notes");
  const card = items.find((i) => !i.mine && i.kind === "profile");
  check(card?.state === "open" && /^data:image\/(jpeg|png);base64,/.test(card?.body?.picture ?? ""), `its card carries its drawing (${card?.state}, ${String(card?.body?.picture).slice(0, 22)}, ${String(card?.body?.picture ?? "").length})`);
  check(items.filter((i) => !i.mine && (i.kind === "letter" || i.teaser?.kind === "letter")).length === 2, "a letter now and one for tomorrow");
  check(kinds("signal_kind") === 2, "two signals of its own");
  check(kinds("shrine_hero") === 1 && kinds("pin") === 4, "a shrine: framed picture, three pins, a lit candle");
  check(items.some((i) => !i.mine && i.kind === "shrine_bio" && i.body?.lines?.[0] === "for you, from mochi"), "the shrine's caption: for you, from mochi");
  // Here, like a partner with the app open: mochi's device is present on the space's live channel.
  const live = await (await fetch(`http://127.0.0.1:${port}/__test/live`)).json();
  check(Object.values(live.here ?? {}).some((ids) => ids.length > 0), `mochi is here on the live channel (${JSON.stringify(live.here)})`);
  // The tour: each of the first ones gets "that worked" and the next; what wants a locked phone comes ten seconds later.
  let t = Math.floor(Date.now() / 1000);
  await send(a, "chat", { type: "text", text: "hi mochi", clientId: randomUUID() });
  check(Boolean(await mochiSays(a, /^that worked ♡ next you could send me a signal/, t)), "the tour: hi, and what's next");
  await pause(4000);
  t = Math.floor(Date.now() / 1000);
  const sig = await send(a, "signal", { signal: "hug", clientId: randomUUID() });
  const word = await mochiSays(a, /lock your phone now/, t);
  const back = await waitFor(a, (i) => i.kind === "signal" && i.createdAt >= t, 25000);
  check(Boolean(word && back) && back.createdAt - word.createdAt >= 9, `the tour: a signal, one back ${word && back ? back.createdAt - word.createdAt : "?"} s after it was announced`);
  await pause(4000);
  t = Math.floor(Date.now() / 1000);
  await send(a, "chat", { type: "image", album: [], drawing: DRAWINGS.cards.cat, clientId: randomUUID() });
  const said1 = await mochiSays(a, /lock your phone now/, t);
  const card1 = await waitFor(a, (i) => i.kind === "chat" && i.body?.drawing?.on === "lock" && i.createdAt >= t, 30000);
  check(Boolean(said1 && card1) && card1.createdAt - said1.createdAt >= 9 && Boolean(card1.media), `the tour: a card for the lock screen, one back ${said1 && card1 ? card1.createdAt - said1.createdAt : "?"} s later, with its picture`);
  await pause(4000);
  t = Math.floor(Date.now() / 1000);
  await send(a, "chat", { type: "text", text: "are you a real person?", clientId: randomUUID() });
  check(Boolean(await mochiSays(a, /script|automated/, t)), "“are you a real person?”: a script, it says");
  await pause(4000);
  t = Math.floor(Date.now() / 1000);
  await send(a, "chat", { type: "text", text: "i love you mochi", clientId: randomUUID() });
  check(Boolean(await mochiSays(a, /♡/, t)), "a message: an answer");
  await pause(4000);
  t = Math.floor(Date.now() / 1000);
  const kiss = await send(a, "signal", { signal: "kiss", clientId: randomUUID() });
  check(Boolean(await waitFor(a, (i) => i.kind === "signal" && i.body?.answers === "kiss" && i.body?.answering === kiss)), "a signal: the same one back, as an answer");
  await pause(4000); // (within three seconds of the last answer it would only get a heart)
  t = Math.floor(Date.now() / 1000);
  await send(a, "mood", { day: new Date().toISOString().slice(0, 10), zone: "UTC", mood: "lilac", energy: 1, feeling: "sad", battery: 2, setAt: t });
  check(Boolean(await waitFor(a, (i) => i.kind === "signal" && i.body?.comfort)), "a low feeling: a comfort");

  // A flood: three messages at once get one written answer, then hearts, and no queue after.
  await pause(4000);
  t = Math.floor(Date.now() / 1000);
  for (const text of ["one", "two", "three"]) await send(a, "chat", { type: "text", text, clientId: randomUUID() });
  await pause(9000);
  const flood = (await sync(a)).filter((i) => !i.mine && i.createdAt >= t);
  const words = flood.filter((i) => i.kind === "chat").length;
  const hearts = flood.filter((i) => i.kind === "reaction").length;
  check(words === 1 && hearts === 2, `a flood of 3: ${words} written answer, ${hearts} hearts`);

  // A voice note: a hum back, its bars as the app draws them (shares of the loudest, 0 to 1).
  await pause(7000);
  t = Math.floor(Date.now() / 1000);
  await send(a, "chat", { type: "voice", voice: { part: 0, duration: 2, peaks: [0.5, 1], mime: "audio/mp4" }, clientId: randomUUID() });
  const hum = await waitFor(a, (i) => !i.mine && i.kind === "chat" && i.body?.type === "voice" && i.createdAt >= t);
  const bars = hum?.body?.voice?.peaks ?? [];
  check(bars.length === 32 && bars.every((b) => b >= 0 && b <= 1) && Boolean(hum.media), "a voice note: a hum back, its bars 0 to 1");

  // An edit and an unsend each get their own answer.
  t = Math.floor(Date.now() / 1000);
  const said = await send(a, "chat", { type: "text", text: "see you at 7", clientId: randomUUID() });
  await mochiSays(a, /./, t + 1);
  await pause(7000);
  t = Math.floor(Date.now() / 1000);
  await core.call("edit", { acct: "rev-a", item: said, body: { type: "text", text: "see you at 8", clientId: randomUUID() } });
  await pump(core, "rev-a", a.api);
  check(Boolean(await mochiSays(a, /edit|changed|version/, t)), "an edit: a line about it");
  await pause(7000);
  t = Math.floor(Date.now() / 1000);
  await core.call("delete", { acct: "rev-a", item: said });
  await pump(core, "rev-a", a.api);
  check(Boolean(await mochiSays(a, /unsent|gone/, t)), "an unsend: a line about it");

  // mochi stops; a message waits; mochi starts again and answers it, late rather than never.
  mochi.kill("SIGKILL");
  await pause(500);
  t = Math.floor(Date.now() / 1000);
  await send(a, "chat", { type: "text", text: "goodnight mochi", clientId: randomUUID() });
  await pause(3000);
  startMochi();
  check(Boolean(await mochiSays(a, /night|dream|sleep|rest/, t)), "after a restart, the message sent while it was down gets its answer");
  // Killed with a request under way: opened again, the core gives it out again at once, not when its minute is over.
  const catchUp = async () => (await core.call("sync", { acct: "rev-a" }), (await core.call("requests", { acct: "rev-a" })).some((q) => q.path === "/mls/sync"));
  const underWay = await catchUp();
  await core.call("drop", { acct: "rev-a" });
  await core.call("open", a.store);
  check(underWay && (await catchUp()), "a store opened again after a kill catches up at once");
  await core.call("drop", { acct: "rev-a" });
  await core.call("open", a.store);

  // Its own check: a message of its own to itself, all the way (its first one comes within two minutes of a start).
  let health = null;
  for (let i = 0; i < 60 && !health?.lastEndToEndAt; i += 1) {
    await pause(3000);
    health = await (await fetch(`http://127.0.0.1:${MOCHI_PORT}/health`)).json();
  }
  check(health.ok && health.lastEndToEndAt && health.lastAnsweredAt && health.spaces === 1, `health: ${JSON.stringify(health)}`);

  // A second reviewer at the same time: their own mochi, never the first one's.
  const b = await reviewer("rev-b");
  await pairWithMochi(b);
  check(Boolean(await mochiSays(b, /i'm mochi/, 0)), "the second reviewer has their own mochi");
  const bSpace = (await b.api.json("GET", "/space")).data?.space?.id;
  const aSpace = (await a.api.json("GET", "/space")).data?.space?.id;
  check(aSpace && bSpace && aSpace !== bSpace, "two spaces, apart");

  // Round 7: they adopt a pet, and mochi strokes it; they answer the question of the day, and mochi's answer opens both.
  t = Math.floor(Date.now() / 1000);
  const pet = await send(b, "pet", { species: "cat", breed: "calico", name: "miso", collar: "blue", setAt: t });
  const care = await waitFor(b, (i) => i.kind === "pet_care" && i.state === "open" && i.body?.pet === pet, 40000);
  check(care?.body?.stroked >= t, `a pet: mochi strokes it (${JSON.stringify(care?.body ?? null)})`);
  const day = new Date().toISOString().slice(0, 10);
  const question = keyFor(day, bookOf(await sync(b)).began) ?? "q-001";
  await send(b, "day_answer", { day, question, text: "the sea", setAt: Math.floor(Date.now() / 1000) });
  const covered = bookOf(await core.call("items", { acct: "rev-b" })).days[day];
  await waitFor(b, (i) => i.kind === "day_answer" && i.body?.day === day, 40000);
  const both = bookOf(await core.call("items", { acct: "rev-b" })).days[day];
  check(covered?.open === false && both?.open === true && both.question === question && Boolean(both.theirs?.text) && !both.theirs.asked, `the question of the day (${question}): both answers open (${JSON.stringify(both?.theirs ?? null)})`);

  // The first one leaves: mochi lets that space go; the link works again.
  await core.call("close", { acct: "rev-a", block: false });
  await pump(core, "rev-a", a.api);
  await pause(14000);
  const after = await (await fetch(`http://127.0.0.1:${MOCHI_PORT}/health`)).json();
  check(after.spaces === 1, `after leaving, mochi keeps only the other space (${after.spaces})`);
  const again = await fetch(`http://127.0.0.1:${MOCHI_PORT}/r/${LINK}`);
  check(again.status === 200, "the link works again");
} catch (error) {
  check(false, `stopped: ${error.stack}`);
} finally {
  const gone = mochi && mochi.exitCode === null ? new Promise((r) => mochi.once("exit", r)) : null;
  mochi?.kill();
  await Promise.race([gone, pause(5000)]);
  core.stop();
  server.kill();
  rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); // (the bridges close their stores a moment later)
}
console.log(failed ? `${failed} failed` : "all good");
process.exit(failed ? 1 : 0);
