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
  assert.match(live, /listener\("sync", \{\}, null\)/, "a (re)connection catches up once");
  const app = await read("src/lib/appLive.js");
  for (const event of ['"sync"', '"space"']) assert(app.includes(event), event);
  assert(!app.includes('"look"'), "no look event: a look is a sealed item since phase 5b, and its change comes by sync");
  assert.match(app, /sync\(\{ fresh: true \}\)/, "a live sync always syncs");
  assert.match(app, /appStateChange", \(\{ isActive \}\) => isActive && soon\(\)/, "coming back to the front syncs too");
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

test("a sync reads everything again but the chat's pages (folded in) and song previews (the music service's)", async () => {
  const app = await read("src/lib/appLive.js");
  assert.match(app, /if \(what === "song"\) return false;/);
  assert.match(app, /return what !== "chat" \|\| which !== "messages";/);
  assert.match(app, /refreshLatest\(queryClient\)/);
});

test("without a live connection the chat's catch-up reads both looks again (the partner's comes by the same sync)", async () => {
  const chat = await read("src/lib/chat.js");
  const catchUp = chat.slice(chat.indexOf("export async function catchUpChat"), chat.indexOf("export function updateMessage"));
  assert.match(catchUp, /\.sync\(\{ fresh \}\)/);
  assert.match(catchUp, /invalidateQueries\(\{ queryKey: lookKey \}\)/);
  assert.match(chat, /import \{ lookKey \} from "\.\/chatLook\.js";/);
});

test("the Me tab updates as the chat does: from the live connection, or a 4 s catch-up without one (phase 5d)", async () => {
  const app = await read("src/lib/appLive.js");
  const chat = await read("src/lib/chat.js");
  assert.match(app, /export const POLL_MS = 4000;/);
  assert.match(chat, /const POLL_MS = 4000;/, "the chat's own poll is the same 4 s");
  const hook = app.slice(app.indexOf("export function useLiveOrPoll"), app.indexOf("/** The one live connection"));
  assert.match(hook, /joinLive\(\{ onStatus: setConnected \}\)/, "it joins the one connection, never a second");
  assert.match(hook, /if \(!enabled \|\| connected \|\| !coreAvailable\(\)\) return undefined;/, "no poll while the connection is up");
  assert.match(hook, /document\.visibilityState !== "visible"/, "nor while the screen is hidden");
  assert.match(hook, /setInterval\(tick, every\)/);
  const catchUp = app.slice(app.indexOf("export async function catchUpCore"), app.indexOf("export function useLiveOrPoll"));
  assert.match(catchUp, /sync\(\{ fresh: true \}\)/);
  assert.match(catchUp, /queryKey: \["core"\], predicate: rereads/, "the check-ins, the meet card, stats and distance read again");
  assert.doesNotMatch(catchUp, /refreshWidgets|updateBadge/, "no widget reload every 4 s");
  for (const screen of ["src/world/me/MeHome.jsx", "src/world/me/StatsScreen.jsx"]) assert.match(await read(screen), /useLiveOrPoll\(\);/, screen);
});
