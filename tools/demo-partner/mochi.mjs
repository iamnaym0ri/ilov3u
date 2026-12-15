#!/usr/bin/env node
// mochi, ilov3u's demo partner for App Review (#433, #435; README.md beside this file). A separate
// program, not in the app: an ordinary account with its own keys, on ilov3u's own core (core-rpc),
// that pairs with the reviewer through an ordinary invite and answers what they do, 2 to 6 seconds
// later, with fixed lines (brain.mjs) and real moves (games.mjs). It can open only its own spaces.
//
//   GET /r/<DEMO_PARTNER_LINK>   the review notes' link: a fresh single-use invite, as a link and as
//                                the code to type under "i have an invite"
//   GET /health                  alive, and when it last answered (nothing private)
import http from "node:http";
import { randomBytes, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { apiFor, pump, startCore, upload } from "./core.mjs";
import { FIRST_LINE, NAME, WRITE_GAP_MS, answer, gentle, line, lines, newActions, streakLine } from "./brain.mjs";
import { presenceFor } from "./presence.mjs";
import { playTurns } from "./games.mjs";
import { todayBody } from "../../shared/checkin.js";
import { letterBody } from "../../shared/letters.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const env = process.env;
const API = (env.ILOV3U_API || "http://127.0.0.1:8787/api").replace(/\/$/, "");
const KEY = env.DEMO_PARTNER_KEY || "";
const LINK = env.DEMO_PARTNER_LINK || "";
const PORT = Number(env.PORT || env.DEMO_PARTNER_PORT || 8790);
const DIR = env.DEMO_PARTNER_DIR || path.join(os.homedir(), ".ilov3u-mochi");
const CORE = env.DEMO_PARTNER_CORE || [path.join(HERE, "core-rpc/target/release/mochi-core"), path.join(HERE, "core-rpc/target/debug/mochi-core")].find(existsSync);
export const LIMITS = Object.freeze({ spaces: 5, waiting: 3, invitesPerDay: 20, days: 14 });
const POLL_MS = 2000;
const SPOT = { lat: 46.55, lon: 7.98 }; // a made-up spot in the mountains, never anyone's
const log = (...words) => console.log(new Date().toISOString(), ...words);

if (KEY.length < 32 || !/^[A-Za-z0-9_-]{24,100}$/.test(LINK) || !CORE) {
  console.error("mochi needs DEMO_PARTNER_KEY (32+ characters), DEMO_PARTNER_LINK (24+ letters, digits, - or _) and its core (cargo build in core-rpc). See README.md.");
  process.exit(2);
}

// ---------- what mochi keeps (its own folder; the stores inside are sealed by the core) ----------

mkdirSync(DIR, { recursive: true, mode: 0o700 });
const STATE = path.join(DIR, "state.json");
const state = existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : { accounts: {}, invites: {}, lastAnsweredAt: null };
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const tmp = `${STATE}.tmp`;
    writeFileSync(tmp, JSON.stringify(state), { mode: 0o600 });
    renameSync(tmp, STATE);
  }, 100);
}
const startedAt = new Date().toISOString();
let lastTickAt = null;

const asset = (name) => readFileSync(path.join(HERE, "assets", name));
const PICTURE = `data:image/png;base64,${asset("mochi.png").toString("base64")}`;
const HUM = path.join(HERE, "assets", "hum.m4a");
const HUM_SECONDS = 2.4;

const core = startCore(CORE, { log });
const opened = new Set();
core.onRestart(() => opened.clear());
const locks = new Map();
/** One thing at a time per account (the core's outbox and the answer queue share it). */
function withAccount(acct, task) {
  const run = (locks.get(acct) ?? Promise.resolve()).then(task, task);
  locks.set(acct, run.catch(() => {}));
  return run;
}

const dirOf = (acct) => path.join(DIR, "spaces", acct);
async function open(a) {
  if (opened.has(a.acct)) return;
  await core.call("open", { acct: a.acct, dir: dirOf(a.acct), storeKey: a.storeKey });
  opened.add(a.acct);
}
const apiOf = (a) => apiFor(API, a.session, { save });
const presences = new Map();
const presenceOf = (a) => {
  if (!presences.has(a.acct)) presences.set(a.acct, presenceFor({ api: apiOf(a), origin: new URL(API).origin, log: (what) => log(what, a.acct) }));
  return presences.get(a.acct);
};
async function drive(a) {
  await open(a);
  await pump(core, a.acct, apiOf(a));
}
async function send(a, kind, body, { media = null, visibleAt = null } = {}) {
  await open(a);
  const id = await core.call("send", { acct: a.acct, kind, body, media, visibleAt });
  await drive(a);
  return id;
}

const demo = (route, body) => fetch(`${API}/demo/${route}`, { method: "POST", headers: { "x-ilov3u": "1", "content-type": "application/json", authorization: `Bearer ${KEY}` }, body: JSON.stringify(body) });
const utcDay = () => new Date().toISOString().slice(0, 10);

// ---------- a visit: a fresh invite ----------

async function newInvite() {
  const accounts = Object.values(state.accounts);
  const paired = accounts.filter((a) => a.pairedAt).length;
  const waiting = accounts.filter((a) => !a.pairedAt).sort((x, y) => x.createdAt - y.createdAt);
  if (paired >= LIMITS.spaces) return { busy: true };
  if ((state.invites[utcDay()] ?? 0) >= LIMITS.invitesPerDay) return { busy: true };
  // A page opened again (or a link preview) mustn't use the spaces up: the oldest waiting goes.
  while (waiting.length >= LIMITS.waiting) await forget(waiting.shift(), "a newer invite");
  const res = await demo("sign-in", { device: { platform: "web", label: NAME } });
  if (res.status !== 201) return { busy: true };
  const s = await res.json();
  const a = { acct: `m${s.userId.slice(0, 8)}`, userId: s.userId, storeKey: randomBytes(32).toString("base64"), createdAt: Date.now(), session: { access: s.accessToken, refresh: s.refreshToken, deviceId: s.deviceId }, seen: [], counters: {}, mine: {}, games: {} };
  state.accounts[a.acct] = a;
  save();
  return withAccount(a.acct, async () => {
    await open(a);
    await core.call("signup", { acct: a.acct, account: a.userId, device: a.session.deviceId });
    await drive(a);
    const invite = await core.call("invite", { acct: a.acct, card: { name: NAME, picture: PICTURE } });
    const put = await apiOf(a).json("POST", "/invites", { id: invite.inviteId, card: invite.card, offer: invite.offer });
    if (put.status !== 201) throw new Error(`POST /invites answered ${put.status}`);
    a.invite = { id: invite.inviteId, expiresAt: put.data?.expiresAt ?? new Date(Date.now() + 86_400_000).toISOString() };
    state.invites = { [utcDay()]: (state.invites[utcDay()] ?? 0) + 1 };
    save();
    log("invite made", a.acct);
    return { link: invite.link };
  });
}

// ---------- pairing, and the welcome ----------

async function checkPairing(a) {
  const space = await apiOf(a).json("GET", "/space");
  const reply = space.data?.pairing?.reply;
  if (!reply) {
    if (Date.parse(a.invite?.expiresAt ?? 0) < Date.now()) await forget(a, "the invite ran out");
    return;
  }
  await open(a);
  await core.call("finishPairing", { acct: a.acct, reply });
  await drive(a);
  const after = await apiOf(a).json("GET", "/space");
  a.partnerId = after.data?.space?.partner?.id ?? null;
  a.pairedAt = Date.now();
  // What came with the join (their card, their settings) is how they are, not something they did.
  await core.call("sync", { acct: a.acct });
  await drive(a);
  for (const action of newActions(await core.call("items", { acct: a.acct }), new Set())) a.seen.push(action.key);
  save();
  log("paired", a.acct);
  await welcome(a);
}

async function welcome(a) {
  const now = Date.now();
  a.mine.profile = await send(a, "profile", { name: NAME, picture: PICTURE });
  a.mine.mood = await send(a, "mood", todayBody({ feeling: "happy", battery: 6 }, { day: utcDay(), zone: "UTC", now }));
  await chat(a, FIRST_LINE);
  const jar = ["you make ordinary days feel special", "drink some water and stretch a little, i'm proud of you", "remember the last time you laughed really hard? more of that today"];
  for (const text of jar) await send(a, "jar", { jar: a.partnerId, text, feelings: [] });
  await send(a, "letter", letterBody({ kind: "note", title: "hello from mochi", text: "welcome to our little space. i'll answer whatever you try: a message, a photo, a signal, a game. have fun ♡", signature: NAME }));
  await send(a, "letter", letterBody({ kind: "note", title: "for tomorrow", text: "you came back! i hope today is gentle with you ♡", signature: NAME }), { visibleAt: Math.floor(now / 1000) + 86_400 });
  // A small shrine for them: flowers in a crochet frame (mochi has no picture of them, so no face),
  // "for you, from mochi" under it, two pins and a lit candle.
  const picture = await upload(core, apiOf(a), path.join(HERE, "assets", "for-you.png"), { role: "full", mime: "image/png", part: 0, width: 384, height: 384 });
  const photo = await send(a, "media", {}, { media: { files: [picture] } });
  const setAt = Date.now();
  await send(a, "shrine_hero", { photo: `media:${photo}`, frame: "crochet", focus: "center", setAt });
  await send(a, "shrine_bio", { lines: ["for you, from mochi"] });
  await send(a, "pin", { type: "note", about: "reasons", items: ["you're kind to everyone", "your laugh", "you try everything"], setAt });
  await send(a, "pin", { type: "note", about: "favourites", items: ["flower: daisies", "snack: mochi, obviously", "place: right here"], setAt });
  await lightCandle(a);
  await send(a, "shrine_notice", { part: "shrine", count: 4, setAt: Date.now() });
  await chat(a, lines.welcome[0]);
  state.lastAnsweredAt = new Date().toISOString();
  save();
}

async function lightCandle(a) {
  const id = await send(a, "pin", { type: "note", ledge: "candle", candle: "cream", board: false, setAt: Date.now() });
  await send(a, "shrine_notice", { part: "pin", action: "lit", ref: id, type: "candle", setAt: Date.now() });
}

const chat = (a, text, emoji = null) => send(a, "chat", { type: "text", text, clientId: randomUUID(), ...(emoji ? { emoji } : {}) });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const between = (lo, hi) => lo + Math.random() * (hi - lo);

// ---------- answers ----------

async function doOne(a, d) {
  const api = apiOf(a);
  switch (d.do) {
    case "typing":
      await api.json("POST", "/space/typing", {});
      return pause(between(1200, 2400));
    case "chat":
      return chat(a, d.text, d.emoji);
    case "react":
      await core.call("react", { acct: a.acct, parent: d.parent, reaction: d.reaction }).catch(() => null);
      return drive(a);
    case "read":
      await core.call("read", { acct: a.acct, through: d.through }).catch(() => null);
      return drive(a);
    case "opened":
      await core.call("opened", { acct: a.acct, parent: d.parent }).catch(() => null);
      return drive(a);
    case "viewed":
      await core.call("viewed", { acct: a.acct, item: d.item }).catch(() => null);
      return drive(a);
    case "signal":
      return send(a, "signal", { signal: d.key, ...(d.answers ? { answers: d.answers } : {}), clientId: randomUUID() });
    case "voice": {
      const file = await upload(core, api, HUM, { role: "full", mime: "audio/mp4", part: 0, duration: HUM_SECONDS });
      // 32 bars, each a share of the loudest (0 to 1, two places), as the app's own recorder writes them.
      const peaks = Array.from({ length: 32 }, (_, i) => Math.round((0.3 + 0.7 * Math.sin((i / 31) * Math.PI)) * 100) / 100);
      return send(a, "chat", { type: "voice", voice: { part: 0, duration: HUM_SECONDS, peaks, mime: "audio/mp4" }, clientId: randomUUID() }, { media: { files: [file] } });
    }
    case "letter":
      return send(a, "letter", letterBody({ kind: "note", title: "a letter back", text: "thank you for your letter. it made my whole day softer. write me another one sometime? ♡", signature: NAME }));
    case "note":
      return send(a, "note", { kind: "note", title: "a little note", text: "you're doing great, and i'm proud of you ♡" });
    case "jar":
      return send(a, "jar", { jar: a.partnerId, text: "one more for your jar: you're my favourite notification ♡", feelings: [] });
    case "candle":
      return lightCandle(a);
    case "flower": {
      const id = await send(a, "pin", { type: "note", ledge: "offering", offering: "flower", board: false, setAt: Date.now() });
      return send(a, "shrine_notice", { part: "pin", action: "left", ref: id, type: "offering", setAt: Date.now() });
    }
    case "distance":
      await setOwn(a, "distance", { on: true, setAt: Math.floor(Date.now() / 1000) });
      a.distanceAt = Date.now();
      await core.call("shareLocation", { acct: a.acct, body: { ...SPOT, at: Math.floor(Date.now() / 1000) } });
      return drive(a);
    case "distanceOff":
      a.distanceAt = null;
      return setOwn(a, "distance", { on: false, setAt: Math.floor(Date.now() / 1000) });
    default:
      return null;
  }
}

/** mochi's own one-per-person item (its distance), edited forward. */
async function setOwn(a, kind, body) {
  if (a.mine[kind]) {
    await core.call("edit", { acct: a.acct, item: a.mine[kind], body });
    return drive(a);
  }
  a.mine[kind] = await send(a, kind, body);
  save();
}

const queued = new Set();
async function answerAll(a, items) {
  const seen = new Set(a.seen);
  const mineIds = new Set(items.filter((i) => i.mine).map((i) => i.id));
  const actions = newActions(items, seen).filter((x) => !queued.has(x.key));
  if (!actions.length) return;
  actions.forEach((x) => queued.add(x.key));
  a.gentle ??= {};
  const thisLook = { written: 0 };
  for (const action of actions) {
    const at = action.item.updatedAt ?? action.item.createdAt;
    const createdMs = at > 1e12 ? at : at * 1000;
    const late = Date.now() - createdMs > 10 * 60_000;
    const planned = answer(action, { counters: a.counters, partnerId: a.partnerId, mineIds });
    // A new day's first message keeps the streak company.
    const day = utcDay();
    if (action.item.kind === "chat" && a.lastTheirDay && a.lastTheirDay !== day) planned.push({ do: "chat", text: streakLine(a.counters) });
    if (action.item.kind === "chat") a.lastTheirDay = day;
    // The gentle limits (#439): the same kind again within a minute, or a flood, gets a heart.
    const { doings, held } = gentle(action, planned, a.gentle, thisLook);
    try {
      if (!held) {
        await pause(between(1000, 3000));
        // mochi's own pace too: a written answer at most every 3 seconds.
        const since = Date.now() - (a.wroteAt ?? 0);
        if (since < WRITE_GAP_MS) await pause(WRITE_GAP_MS - since);
      }
      if (late && !a.lateSaid && !held) {
        a.lateSaid = true;
        await chat(a, "sorry i'm late, i was having a little nap ♡");
      }
      for (const d of doings) await doOne(a, d);
      if (!held) a.wroteAt = Date.now();
      a.seen.push(action.key);
      state.lastAnsweredAt = new Date().toISOString();
      save();
      log("answered", a.acct, action.item.kind, doings.map((d) => d.do).join("+") || "nothing", held ? `(${held}: a heart at most)` : "");
    } catch (error) {
      log("answer failed, tried again on the next look", a.acct, action.item.kind, error.message);
    } finally {
      queued.delete(action.key);
    }
  }
  if (!actions.some((x) => queued.has(x.key))) a.lateSaid = false;
}

// ---------- each look at a space ----------

async function look(a) {
  if (!a.pairedAt) return checkPairing(a);
  await open(a);
  const st = await core.call("status", { acct: a.acct });
  let closed = st.closed || st.removed;
  if (!closed && Date.now() - (a.spaceAt ?? 0) > 10_000) {
    a.spaceAt = Date.now();
    const space = await apiOf(a).json("GET", "/space");
    closed = space.status === 200 && (!space.data?.space || space.data.space.status !== "active");
  }
  if (closed) return forget(a, "the space closed");
  if (Date.now() - a.pairedAt > LIMITS.days * 86_400_000) {
    await chat(a, "this demo space closes now, after 14 days. thank you for trying ilov3u ♡").catch(() => null);
    await core.call("close", { acct: a.acct, block: false }).catch(() => null);
    await drive(a).catch(() => null);
    return forget(a, "14 days");
  }
  // Here, like a partner with the app open (#439 1): the chat header says "active".
  presenceOf(a).keep();
  await core.call("sync", { acct: a.acct });
  await drive(a);
  await answerAll(a, await core.call("items", { acct: a.acct }));
  // Distance stays on: the location is shared again well before its 24 hours run out.
  if (a.distanceAt && Date.now() - a.distanceAt > 6 * 3_600_000) await doOne(a, { do: "distance" });
  const gameCtx = { api: apiOf(a), memory: a, lines, line: (kind) => line(kind, a.counters), send: (kind, body) => send(a, kind, body), item: (id) => core.call("item", { acct: a.acct, item: id }), say: (text) => chat(a, text), log: (what) => log(what, a.acct) };
  // The games every 3 seconds (by the clock: a look can take longer than a tick), every look while
  // a live one is on.
  if (a.fastGames || Date.now() - (a.gamesAt ?? 0) > 3000) {
    a.gamesAt = Date.now();
    a.fastGames = await playTurns(gameCtx);
  }
}

/** A space that's over (left, blocked, deleted, 14 days, an invite never taken): its demo account goes. */
async function forget(a, why) {
  log("closing", a.acct, why);
  if (!a.pairedAt && a.invite?.id) await apiOf(a).json("DELETE", `/invites/${a.invite.id}`).catch(() => null);
  const res = await demo("delete", { userId: a.userId }).catch(() => null);
  if (res && res.status !== 200 && res.status !== 404) return; // try again on the next look
  await core.call("drop", { acct: a.acct }).catch(() => null);
  presences.get(a.acct)?.close();
  presences.delete(a.acct);
  opened.delete(a.acct);
  rmSync(dirOf(a.acct), { recursive: true, force: true });
  delete state.accounts[a.acct];
  save();
}

// Each space is looked at on its own: one reviewer's answers never hold another's up.
const looking = new Set();
async function loop() {
  for (;;) {
    lastTickAt = new Date().toISOString();
    for (const a of Object.values(state.accounts)) {
      if (looking.has(a.acct)) continue;
      looking.add(a.acct);
      withAccount(a.acct, () => look(a))
        .catch((error) => log("look failed", a.acct, error.message))
        .finally(() => looking.delete(a.acct));
    }
    await pause(Object.values(state.accounts).some((a) => a.fastGames) ? 700 : POLL_MS);
  }
}

// ---------- the review link and the health address ----------

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function page(body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>meet mochi</title>
<style>body{margin:0;font-family:-apple-system,system-ui,sans-serif;background:#fbf6fb;color:#3d2a44;display:flex;justify-content:center}main{max-width:420px;padding:40px 24px;text-align:center}
img{width:120px;height:120px;border-radius:50%;box-shadow:0 8px 24px rgba(156,92,160,.18)}h1{font-size:26px;margin:16px 0 6px}p{line-height:1.5;margin:10px 0}
.go{display:block;margin:24px 0 10px;padding:16px;border-radius:999px;background:#9c5ca0;color:#fff;font-size:18px;font-weight:600;text-decoration:none;box-shadow:0 8px 20px rgba(156,92,160,.3)}
.code{margin:8px 0;padding:14px;border-radius:16px;background:#fff;font:15px ui-monospace,Menlo,monospace;word-break:break-all;user-select:all;-webkit-user-select:all;box-shadow:0 4px 14px rgba(156,92,160,.12)}small{color:#806a86}a.alt{color:#9c5ca0}</style></head><body><main>${body}</main></body></html>`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://mochi");
  const reply = (status, type, text) => {
    res.writeHead(status, { "content-type": type, "cache-control": "no-store", "x-robots-tag": "noindex", "referrer-policy": "no-referrer" });
    res.end(text);
  };
  if (url.pathname === "/health") {
    const accounts = Object.values(state.accounts);
    return reply(200, "application/json", JSON.stringify({ ok: true, startedAt, lastTickAt, lastAnsweredAt: state.lastAnsweredAt, spaces: accounts.filter((a) => a.pairedAt).length, waitingInvites: accounts.filter((a) => !a.pairedAt).length }));
  }
  if (req.method !== "GET" || url.pathname !== `/r/${LINK}`) return reply(404, "text/plain", "nothing here");
  try {
    const made = await newInvite();
    if (made.busy) return reply(503, "text/html; charset=utf-8", page(`<img src="${PICTURE}" alt=""><h1>mochi is busy</h1><p>mochi is keeping other reviewers company right now. please try this page again in a little while ♡</p>`));
    const secret = made.link.split("#")[1];
    return reply(
      200,
      "text/html; charset=utf-8",
      page(`<img src="${PICTURE}" alt="mochi, a round little drawing"><h1>meet mochi</h1><p>hi, i'm mochi, ilov3u's demo partner. i answer by myself, so try anything.</p>
<a class="go" href="${esc(made.link)}">pair with mochi</a>
<p><small>signed up in ilov3u already? the button opens the app and asks you to join. no app yet? install it, sign up, then tap the button again.</small></p>
<p>or type this under “i have an invite”:</p><div class="code">${esc(made.link)}</div>
<p><small>it works once, for one day. this page makes a new one each time. <a class="alt" href="ilov3u://pair#${esc(secret)}">open in the app</a></small></p>`),
    );
  } catch (error) {
    log("invite failed", error.message);
    return reply(500, "text/plain", "mochi couldn't make an invite just now. please try again.");
  }
});

server.listen(PORT, () => log(`mochi is up on port ${PORT}, answering for ${Object.keys(state.accounts).length} spaces`));
loop();
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    log("mochi stops");
    clearTimeout(saveTimer);
    writeFileSync(STATE, JSON.stringify(state), { mode: 0o600 });
    core.stop();
    process.exit(0);
  });
