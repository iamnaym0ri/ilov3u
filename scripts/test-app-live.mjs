// Phase 5a: the app keeps ONE live connection (2d Unresolved 3), a single "space:<id>" subscription
// (src/lib/live.js) that wakes the chat, the cards, the widgets and the shrine (src/lib/appLive.js);
// the chat and play together listen through it; the badge is counted on the phone; the old plain
// chat's routes and modules are gone from the page.
import assert from "node:assert/strict";
import test from "node:test";
import { readFile, readdir } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");
async function sources(dir) {
  const out = [];
  for (const entry of await readdir(new URL(dir, root), { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) out.push(...(await sources(path)));
    else if (/\.(js|jsx)$/.test(entry.name)) out.push(path);
  }
  return out;
}

test("one connection: only lib/live.js opens the space's channel; the chat, play and the app join it", async () => {
  const files = await sources("src");
  const openers = [];
  for (const file of files) if (/openSpaceChannel\(/.test(await read(file))) openers.push(file);
  assert.deepEqual(openers.sort(), ["src/lib/live.js", "src/lib/realtime.js"].sort(), "opened in one place (realtime.js defines it)");
  for (const file of ["src/lib/chat.js", "src/lib/appLive.js", "src/world/play/together/live.js"]) assert.match(await read(file), /joinLive\(/, `${file} joins the shared connection`);
  const live = await read("src/lib/live.js");
  assert.match(live, /users \+= 1/, "counted, so the first opens it and the last closes it");
  assert.match(live, /tell\("back", \{ resumed \}\)/, "(re)joining the channel says so, and whether anything was missed");
  const app = await read("src/lib/appLive.js");
  for (const event of ['"sync"', '"back"', '"space"']) assert(app.includes(event), event);
  assert(!app.includes('"look"'), "no look event: a look is a sealed item since phase 5b, and its change comes by sync");
  assert.match(app, /\.live\(data\)/, "the event goes to the core as it was heard (request 470)");
  assert.match(app, /!data\?\.resumed && !caughtUpWithin\(REWIND_COVERS_MS\)/, "a channel joined again asks only if its 2 minutes don't cover what was missed");
  assert.match(app, /away < AWAY_MS && liveConnected\(\)\) return;\s*comeBack\(queryClient\);/, "coming back to the front catches up once");
  assert.match(await read("src/shared/NativeApp.jsx"), /useAppLive\(\{ enabled: paired \}\)/, "mounted once for the whole app");
});

test("phones only listen: typing goes through the server, and the chat shows presence from Ably", async () => {
  const chat = await read("src/lib/chat.js");
  assert.match(chat, /api\("\/space\/typing"/);
  assert.match(chat, /onPresence: setHere/);
  assert.doesNotMatch(chat, /\.publish\(/, "no publishing from the page");
  for (const file of await sources("src")) assert.doesNotMatch(await read(file), /channel\.publish\(|\.channels\.get\([^)]*\)\.publish/, file);
});

test("the badge is counted on the phone; nothing reads the old chat routes or its modules", async () => {
  const app = await read("src/lib/appLive.js");
  assert.match(app, /\.badge\(today\(\)\)/);
  const native = await read("src/shared/NativeApp.jsx");
  assert.doesNotMatch(native, /\/app\/unread/);
  for (const file of await sources("src")) {
    const text = await read(file);
    assert.doesNotMatch(text, /["'`]\/me\/chat\b|["'`]\/me\/memories\b|\/app\/unread|chatCrypto|chatCache|mediaCache/, file);
  }
});

test("without a live connection every screen of the two asks for news each 4 s, by one hook; with one, none do (phase 5d, request 470)", async () => {
  const app = await read("src/lib/appLive.js");
  assert.match(app, /export const POLL_MS = 4000;/);
  const hook = app.slice(app.indexOf("export function useLiveOrPoll"), app.indexOf("/** Away this long"));
  assert.match(hook, /joinLive\(\{ onStatus: setConnected \}\)/, "it joins the one connection, never a second");
  assert.match(hook, /if \(!enabled \|\| connected \|\| !coreAvailable\(\)\) return undefined;/, "no poll while the connection is up");
  assert.match(hook, /document\.visibilityState !== "visible"/, "nor while the screen is hidden");
  assert.match(hook, /setInterval\(tick, every\)/);
  assert.match(hook, /\.sync\(\{ fresh: true \}\)/);
  assert.doesNotMatch(hook, /refreshWidgets|updateBadge|invalidateQueries/, "what it brings goes the same way as any news");
  for (const screen of ["src/world/me/MeHome.jsx", "src/world/me/StatsScreen.jsx"]) assert.match(await read(screen), /useLiveOrPoll\(\);/, screen);
  // What a screen shows is read from this phone's store, never behind a sync of its own.
  for (const file of ["coreItems", "shrine", "days", "chatLook", "emoji", "birthday", "songCard", "media"].map((name) => `src/lib/${name}.js`)) assert.doesNotMatch(await read(file), /\.sync\(/, file);
});
