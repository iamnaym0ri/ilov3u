#!/usr/bin/env node
// mochi, ilov3u's demo partner for App Review (README.md beside this file). A separate program, not in the app: an ordinary
// account with its own keys, on ilov3u's own core (core-rpc), that pairs with the reviewer through an ordinary invite and
// answers what they do with fixed lines (lines.mjs) and real moves (games.mjs). It's openly a script and says so. It can
// open only its own spaces.
//
//   GET /r/<DEMO_PARTNER_LINK>   the review notes' link: a fresh single-use invite (page.mjs)
//   GET /health                  200 while it's looking after its spaces and a message of its own got an answer all the way
//                                in the last half hour, else 503; what it says holds nothing private (house.mjs health)
import http from "node:http";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { apiFor, startCore, upload } from "./core.mjs";
import { assetPath } from "./doings.mjs";
import { openHouse } from "./house.mjs";
import { busyPage, closedPage, invitePage, sorryPage } from "./page.mjs";
import { presenceFor } from "./presence.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const env = process.env;
const API = (env.ILOV3U_API || "http://127.0.0.1:8787/api").replace(/\/$/, "");
const KEY = env.DEMO_PARTNER_KEY || "";
const LINK = env.DEMO_PARTNER_LINK || "";
const PORT = Number(env.PORT || env.DEMO_PARTNER_PORT || 8790);
const DIR = env.DEMO_PARTNER_DIR || path.join(os.homedir(), ".ilov3u-mochi");
const CORE = env.DEMO_PARTNER_CORE || [path.join(HERE, "core-rpc/target/release/mochi-core"), path.join(HERE, "core-rpc/target/debug/mochi-core")].find(existsSync);
const log = (...words) => console.log(new Date().toISOString(), ...words);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

if (KEY.length < 32 || !/^[A-Za-z0-9_-]{24,100}$/.test(LINK) || !CORE || !existsSync(CORE)) {
  console.error("mochi needs DEMO_PARTNER_KEY (32+ characters), DEMO_PARTNER_LINK (24 to 100 letters, digits, - or _) and its core (cargo build in core-rpc, or DEMO_PARTNER_CORE). See README.md.");
  process.exit(2);
}

// ---------- what mochi keeps (its own folder; the stores inside are sealed by the core) ----------

mkdirSync(DIR, { recursive: true, mode: 0o700 });
const STATE = path.join(DIR, "state.json");
const state = existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : { accounts: {}, invites: {}, lastAnsweredAt: null };
let saveTimer = null;
function write() {
  clearTimeout(saveTimer);
  saveTimer = null;
  writeFileSync(`${STATE}.tmp`, JSON.stringify(state), { mode: 0o600 });
  renameSync(`${STATE}.tmp`, STATE);
}
/** Written a moment later, several changes at once; `at once` for what mustn't be lost. */
const save = (atOnce = false) => (atOnce ? write() : (saveTimer ??= setTimeout(write, 100)));

const PICTURE = `data:image/png;base64,${readFileSync(assetPath("mochi.png")).toString("base64")}`;
const core = startCore(CORE, { log });
// One of each per account: two that renew the same session at once would lose it.
const apis = new Map();
const apiOf = (a) => {
  if (!apis.has(a.acct)) apis.set(a.acct, apiFor(API, a.session, { save: () => save(true) }));
  return apis.get(a.acct);
};
const presences = new Map();
const presenceOf = (a) => {
  if (!presences.has(a.acct)) presences.set(a.acct, presenceFor({ api: apiOf(a), origin: new URL(API).origin, log: (what) => log(what, a.acct) }));
  return presences.get(a.acct);
};
async function demo(route, body) {
  const res = await fetch(`${API}/demo/${route}`, { method: "POST", signal: AbortSignal.timeout(20_000), headers: { "x-ilov3u": "1", "content-type": "application/json", authorization: `Bearer ${KEY}` }, body: JSON.stringify(body) });
  return { status: res.status, data: await res.json().catch(() => null) };
}
const dirOf = (acct) => path.join(DIR, "spaces", acct);
const house = openHouse({
  core,
  apiOf,
  demo,
  upload: (api, file, extras) => upload(core, api, file, extras),
  presenceOf,
  dirOf,
  wipe(acct) {
    apis.delete(acct);
    presences.delete(acct);
    rmSync(dirOf(acct), { recursive: true, force: true });
  },
  state,
  save,
  picture: PICTURE,
  closing: env.DEMO_PARTNER_CLOSE === "1",
  pause,
  log,
});

// ---------- the review link and the health address ----------

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://mochi");
  const reply = (status, type, text) => {
    res.writeHead(status, { "content-type": type, "cache-control": "no-store", "x-robots-tag": "noindex", "referrer-policy": "no-referrer" });
    res.end(text);
  };
  const html = (status, text) => reply(status, "text/html; charset=utf-8", text);
  if (url.pathname === "/health") {
    const health = house.health();
    return reply(health.ok ? 200 : 503, "application/json", JSON.stringify(health));
  }
  if (req.method !== "GET" || url.pathname !== `/r/${LINK}`) return reply(404, "text/plain", "nothing here");
  try {
    const made = await house.newInvite();
    if (made.closed) return html(410, closedPage(PICTURE));
    if (!made.busy) return html(200, invitePage(PICTURE, made.link));
    log("no invite:", made.why);
    return html(503, busyPage(PICTURE));
  } catch (error) {
    log("invite failed", error.message);
    return html(503, sorryPage(PICTURE));
  }
});

server.listen(PORT, () => log(`mochi is up on port ${PORT}, answering for ${Object.keys(state.accounts).length} accounts`));
house.run().catch((error) => {
  log("mochi's loop broke", error.stack);
  process.exit(1);
});
// Should the loop ever stand still, a fresh start is the cure: whoever runs it (Railway, keep-alive.mjs) starts it again.
setInterval(() => {
  const { lastTickAt } = house.health();
  if (lastTickAt && Date.now() - Date.parse(lastTickAt) > 5 * 60_000) {
    log("nothing moved for five minutes: starting afresh");
    write();
    process.exit(1);
  }
}, 60_000).unref();
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    log("mochi stops");
    write();
    core.stop();
    process.exit(0);
  });
