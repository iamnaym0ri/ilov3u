// lists/93 (#281), the fixes before build 3, and #277 (the streak's bubble): the parts with logic or
// rules of their own. The header's markup is in test-chat-header.mjs, the clipping rule in
// test-clipping.mjs, the published pages in test-pages.mjs.
process.env.NODE_ENV = "development";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build } from "vite";
import react from "@vitejs/plugin-react";
import { TIP_MS, TIP_OUT_MS, closesTip, createStreakTip, tipShift } from "../src/world/chat/streakTip.js";
import { tabPadding } from "../src/world/chat/lookTabs.js";
import { openTestChannel, TEST_LIVE } from "../src/lib/testLive.js";
import { DEV_ONLY_MARKERS, devOnlyHits } from "./ios-archive.mjs";

const root = new URL("..", import.meta.url).pathname;
const read = (path) => readFileSync(join(root, path), "utf8");
mkdirSync(join(root, "node_modules/.cache"), { recursive: true });
const scratch = mkdtempSync(join(root, "node_modules/.cache/ilov3u-fixes-281-"));
after(() => rmSync(scratch, { recursive: true, force: true }));

/** A fake clock for the bubble's timers. */
function clock() {
  let now = 0;
  let id = 0;
  const timers = new Map();
  return {
    schedule: (fn, ms) => (timers.set(++id, { at: now + ms, fn }), id),
    cancel: (timer) => void timers.delete(timer),
    advance(ms) {
      now += ms;
      for (const [timer, { at, fn }] of [...timers].sort((a, b) => a[1].at - b[1].at)) {
        if (at <= now && timers.has(timer)) {
          timers.delete(timer);
          fn();
        }
      }
    },
  };
}

test("#277 the bubble's life: a tap opens it; it closes by itself after 2.5 s, with its 140 ms fade", () => {
  assert.equal(TIP_MS, 2500);
  assert.equal(TIP_OUT_MS, 140);
  const time = clock();
  const seen = [];
  const tip = createStreakTip({ onChange: (state) => seen.push(state), schedule: time.schedule, cancel: time.cancel });
  assert.equal(tip.state, "closed");
  assert.equal(tip.tap(), "opened");
  time.advance(2499);
  assert.equal(tip.state, "open");
  time.advance(1);
  assert.equal(tip.state, "leaving");
  assert.equal(tip.reason, "timer");
  time.advance(140);
  assert.equal(tip.state, "closed");
  assert.deepEqual(seen, ["open", "leaving", "closed"]);
});

test("#277 a second tap on the streak closes it; a tap during the fade opens it again", () => {
  const time = clock();
  const tip = createStreakTip({ schedule: time.schedule, cancel: time.cancel });
  tip.tap();
  time.advance(800);
  assert.equal(tip.tap(), "closed");
  assert.equal(tip.reason, "tap");
  assert.equal(tip.state, "leaving");
  time.advance(60);
  assert.equal(tip.tap(), "opened", "tapped again while it fades");
  time.advance(200);
  assert.equal(tip.state, "open", "the old fade's timer doesn't close the new bubble");
  time.advance(2300);
  assert.equal(tip.state, "leaving");
  tip.destroy();
  time.advance(1000);
  assert.equal(tip.state, "leaving", "destroyed: no timer left running");
});

test("#277 it closes on a tap elsewhere, a scroll, or the keyboard; the streak's own taps don't count as elsewhere", () => {
  const streak = { contains: (node) => node === "the flame" };
  assert.equal(closesTip({ type: "pointerdown", target: "a message" }, streak), "outside");
  assert.equal(closesTip({ type: "pointerdown", target: "the flame" }, streak), null);
  assert.equal(closesTip({ type: "scroll", target: "the thread" }, streak), "scroll");
  assert.equal(closesTip({ type: "focusin", target: { tagName: "TEXTAREA" } }, streak), "keyboard");
  assert.equal(closesTip({ type: "focusin", target: { tagName: "DIV", isContentEditable: true } }, streak), "keyboard");
  assert.equal(closesTip({ type: "focusin", target: { tagName: "BUTTON" } }, streak), null);
  assert.equal(closesTip(null, streak), null);
  const time = clock();
  const tip = createStreakTip({ schedule: time.schedule, cancel: time.cancel });
  assert.equal(tip.dismiss("scroll"), false, "nothing to close");
  tip.tap();
  assert.equal(tip.dismiss("keyboard"), true);
  assert.equal(tip.reason, "keyboard");
});

test("#277 the bubble stays 8 pt inside the screen", () => {
  assert.equal(tipShift({ left: 100, right: 220, width: 120 }, 390), 0);
  assert.equal(tipShift({ left: 300, right: 420, width: 120 }, 390), -38);
  assert.equal(tipShift({ left: 2, right: 122, width: 120 }, 390), 6);
  assert.equal(tipShift(null, 390), 0);
});

test("#281 A7 the looks tabs: 14 pt padding when they fit; else the next tab peeks in by 30 to 60%", () => {
  // Five labels that fit a wide sheet.
  assert.equal(tabPadding([40, 70, 60, 50, 55], 600), 14);
  // At 375 pt with large text: the padding that leaves the first hidden tab partly in view.
  const labels = [48, 86, 74, 58, 66];
  const pad = tabPadding(labels, 343);
  assert.ok(pad >= 8 && pad <= 14, `padding ${pad}`);
  let x = 3;
  let peek = null;
  for (const label of labels) {
    const size = label + 2 * pad;
    if (x + size > 343) {
      peek = (343 - x) / size;
      break;
    }
    x += size + 2;
  }
  assert.ok(peek !== null && peek >= 0.3 && peek <= 0.6, `the next tab shows ${Math.round((peek ?? 0) * 100)}%`);
  assert.equal(tabPadding([], 343), 14);
  // The row snaps its first tab to its inner edge, so at rest nothing fades at the start.
  const sheet = read("src/world/chat/theme/sheet.css");
  assert.match(sheet, /scroll-padding-inline: 3px;/);
  assert.match(sheet, /padding: 0 var\(--tab-pad, 14px\);/);
  assert.match(read("src/world/chat/ChatLook.jsx"), /data-fade-start=\{edges\.start \|\| undefined\}/);
});

// The signals, bundled on their own (their pictures are JSX).
const signalsOut = join(scratch, "signals");
await build({
  root,
  configFile: false,
  logLevel: "silent",
  mode: "development",
  plugins: [react()],
  build: { ssr: "src/world/chat/signals.jsx", outDir: signalsOut, emptyOutDir: true, write: true, minify: false },
});
const signals = await import(pathToFileURL(join(signalsOut, readdirSync(signalsOut).find((file) => /\.m?js$/.test(file)))).href);
const { TAPS, namedTap } = await import("../shared/taps.js");
const EMOJI = /\p{Extended_Pictographic}/u;

test("#281 A4 a built-in signal is drawn in the line set, but for a hug, a kiss and miss you, which are their emoji (the owner, 28 Dec); a named one keeps its own", () => {
  for (const tap of TAPS) {
    if (tap.retired) continue;
    assert.ok(signals.isBuiltIn(tap.key), `${tap.key} has a picture`);
    const html = renderToStaticMarkup(createElement(signals.SignalGlyph, { tap, size: 22 }));
    if (["hug", "kiss", "miss"].includes(tap.key)) {
      assert.equal(html.replace(/<[^>]+>/g, ""), tap.emoji, `${tap.key} is the emoji its notification says`);
      continue;
    }
    assert.match(html, /^<svg /, `${tap.key} is drawn`);
    assert.match(html, /aria-hidden="true"/);
    assert.doesNotMatch(html.replace(/<[^>]+>/g, ""), EMOJI, `${tap.key}: no emoji`);
  }
  const own = namedTap("x1", { name: "pancakes", emoji: "🥞" });
  assert.equal(renderToStaticMarkup(createElement(signals.SignalGlyph, { tap: own })), '<span class="signal-glyph__own">🥞</span>');
  // The places that draw a signal use the drawn picture: its card and what flies over it, the memories shelf.
  assert.match(read("src/world/chat/SignalCard.jsx"), /<SignalPicture key=\{arrival\.turn\} \{\.\.\.drawn\}/);
  assert.match(read("src/world/me/us/MemoryGrid.jsx"), /<SignalGlyph /);
  // The picker's "create signal" and looks → privacy's lock are drawn too.
  assert.doesNotMatch(read("src/world/chat/Composer.jsx") + read("src/world/chat/SignalPicker.jsx"), /＋/);
  assert.doesNotMatch(read("src/world/chat/lock/LockSettings.jsx"), /🔒/);
  assert.match(read("src/world/chat/lock/LockSettings.jsx"), /<svg className="lock-settings__lock"/);
});

test("#281 A3 a day with a feeling tints the default look's header, messages and composer together", () => {
  const tint = read("src/world/chat/theme/tint.css");
  // #289 B2: one rule for the chat, the looks preview and the header lab.
  const at = tint.indexOf(':root[data-feeling] :is(.chat, .chat-preview, .chat-themed)[data-theme="lilac"] {');
  assert.ok(at >= 0, "the tint's rule");
  const block = tint.slice(at);
  for (const prop of ["--chat-bg", "--chat-backdrop", "--chat-bar"]) assert.match(block, new RegExp(`${prop}: var\\(--bg\\);`), prop);
  // Loaded after themes.css, so it wins over the default look's flat colours.
  const index = read("src/world/chat/theme/index.js");
  assert.ok(index.indexOf('"./tint.css"') > index.indexOf('"./themes.css"'));
  // The header and the composer paint --chat-bar; the tab bar below follows the same feeling.
  const chat = read("src/world/chat/Chat.css");
  const ruleOf = (selector) => chat.match(new RegExp(`\\n${selector.replace(/[.]/g, "\\.")} \\{\\n([^}]*)\\}`))?.[1] ?? "";
  assert.match(ruleOf(".chat__head"), /background: var\(--chat-bar\);/);
  assert.match(ruleOf(".composer"), /background: var\(--chat-bar\);/);
  assert.match(read("src/styles/palette.css"), /--tab-bar-bg: color-mix\(in oklab, var\(--base-tab-bar-bg\), var\(--feeling, var\(--base-tab-bar-bg\)\) var\(--mood\)\);/);
  // Under the chat, the tab bar takes bg too: its own tab-bar-bg starts from white, not bg's pink.
  assert.match(read("src/shared/AppTabBar.css"), /:root\[data-feeling\]:not\(\[data-chat-tone\]\) \.app-tabs \{\s*--tab-bar-bg: var\(--bg\);/);
  // A2, then #289 B3: the strip behind the clock (the app shell's own; the chat hides it under its
  // header) is clear at a page's top on every tab, so the page itself runs behind the clock
  // (scripts/test-fixes-289.mjs); Us's own layer is fixed behind the whole screen.
  const shell = read("src/styles/app-shell.css");
  assert.match(shell, /\n\.app-topbar-strip \{[^}]*background: transparent;/);
  assert.match(read("src/world/me/us/us.css"), /\.us-home::before \{[^}]*position: fixed;[^}]*background: linear-gradient\(var\(--header-bg\), var\(--bg\) 150px\);/);
  assert.match(chat, /body\[data-page="chat"\] \.app-topbar-strip \{\s*display: none;/);
});

test("#281 A11 and A12: the viewer's ✕ and its words are one cream, level with each other; pink petals stay pink in dark", () => {
  const chat = read("src/world/chat/Chat.css");
  const viewer = read("src/world/chat/viewer.css");
  assert.match(viewer, /\.pswp\.chat-viewer \{[^}]*--pv-cream: #fff8f3;[^}]*color: var\(--pv-cream\);/);
  assert.match(viewer, /\n\.pv-top \{[^}]*display: flex;[^}]*align-items: center;/);
  assert.match(viewer, /\n\.pv-round \{[^}]*width: 44px;[^}]*height: 44px;[^}]*color: inherit;/);
  const backgrounds = read("src/world/chat/theme/backgrounds.css");
  const dark = backgrounds.slice(backgrounds.indexOf(':root[data-scheme="dark"] .chat[data-theme="lilac"]:not([data-custom])[data-background="petals"]'));
  const petals = [...dark.slice(0, dark.indexOf("}")).matchAll(/--petal-\d: (#[0-9a-f]{6});/g)].map((m) => m[1]);
  assert.equal(petals.length, 3);
  // Rose, not grey: red well above green and blue in each.
  for (const hex of petals) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    assert.ok(r > 180 && r - g > 60 && r - b > 20, `${hex} is pink`);
  }
});

test("#281 A8 and A9: their half has the ✕ and the lock in its footer; \"your half\" has the lock and the Us title bar", () => {
  const partner = read("src/world/me/us/PartnerSheet.jsx");
  assert.match(partner, /className="us-psheet__close" aria-label="close" onClick=\{\(\) => onClose\?\.\(\)\}/);
  assert.match(partner, /<p className="us-psheet__foot" data-rise="">\s*<LockIcon \/>/);
  // Both buttons on one row (us.css), the comfort first, the kiss opens the thumb kiss (round 8).
  assert.match(partner, /<div className="us-psheet__buttons" data-rise="">[\s\S]*?onClick=\{send\}[\s\S]*?onClick=\{kiss\}/);
  const half = read("src/world/me/us/HalfSheet.jsx");
  assert.match(half, /variant="us"/);
  assert.match(half, /<p className="us-own__note">\s*<LockIcon \/>/);
  // The new label itself is pinned by the leak check's allowlist (HalfSheet.jsx, count 2), not spelled out here.
  assert.doesNotMatch(half, /forms of address/);
  assert.match(read("src/shared/edit/EditPencil.jsx"), /edit-sheet--\$\{variant\}/);
});

test("#281 A5 the flow server's live stand-in: presence and what the server says, over one stream", async () => {
  const made = [];
  class FakeSource {
    constructor(url) {
      this.url = url;
      this.listeners = {};
      made.push(this);
    }
    addEventListener(name, fn) {
      this.listeners[name] = fn;
    }
    emit(name, data) {
      this.listeners[name]({ data: JSON.stringify(data) });
    }
    close() {
      this.closed = true;
    }
  }
  const first = { tokenRequest: { test: TEST_LIVE, key: "k/1", clientId: "dev-a" }, people: { "dev-a": "user-a", "dev-b": "user-b" } };
  const { client, channel, people } = openTestChannel(first, { EventSourceImpl: FakeSource, origin: "http://127.0.0.1:9/" });
  assert.equal(made[0].url, "http://127.0.0.1:9/__test/live/stream?rewind=1&key=k%2F1");
  assert.deepEqual(people, first.people);
  let up = 0;
  client.connection.on("connected", () => up++);
  made[0].onopen();
  assert.equal(up, 1);
  const heard = [];
  await channel.subscribe((message) => heard.push(message));
  made[0].emit("message", { name: "typing", data: { from: "user-b" }, clientId: null });
  assert.deepEqual(heard, [{ name: "typing", data: { from: "user-b" }, clientId: null }]);
  let changed = 0;
  await channel.presence.subscribe(() => changed++);
  made[0].emit("presence", { members: ["dev-a", "dev-b"] });
  assert.equal(changed, 1);
  assert.deepEqual(await channel.presence.get(), [{ clientId: "dev-a" }, { clientId: "dev-b" }]);
  let down = 0;
  client.connection.on(["disconnected", "closed"], () => down++);
  made[0].onerror();
  assert.equal(down, 1);
  client.close();
  assert.equal(made[0].closed, true);
  // The flow server serves it only with ILOV3U_FAKE_LIVE=stream, outside /api.
  const server = read("scripts/core-test-server.mjs");
  assert.match(server, /const streamLive = process\.env\.ILOV3U_FAKE_LIVE === "stream";/);
  assert.match(server, /if \(streamLive && request\.method === "GET" && pathname === "\/__test\/live\/stream"\)/);
});

test("#285 the live stand-in can't be in a release build: production drops it, and the archive refuses it", async () => {
  const bundle = async (mode) => {
    const out = join(scratch, `realtime-${mode}`);
    // Vite takes NODE_ENV over the mode (this file sets development for React): each build its own.
    const was = process.env.NODE_ENV;
    process.env.NODE_ENV = mode;
    await build({
      root,
      configFile: false,
      logLevel: "silent",
      mode,
      build: {
        outDir: out,
        emptyOutDir: true,
        write: true,
        minify: false,
        copyPublicDir: false,
        lib: { entry: join(root, "src/lib/realtime.js"), formats: ["es"], fileName: "realtime" },
        rollupOptions: { external: (id) => id.startsWith("@ably/") || /[/\\]api\.js$/.test(id) || id === "./api.js" },
      },
    });
    process.env.NODE_ENV = was;
    return readdirSync(out, { recursive: true })
      .filter((file) => /\.m?js$/.test(String(file)))
      .map((file) => readFileSync(join(out, String(file)), "utf8"))
      .join("\n");
  };
  const release = await bundle("production");
  for (const marker of DEV_ONLY_MARKERS) assert.ok(!release.includes(marker), `a release build has no ${marker}`);
  assert.doesNotMatch(release, /openTestChannel|testLive/);
  assert.match(release, /@ably\/pubsub-device/, "the real channel is still there");
  // The same source, built for development, does carry it: the check above can see it.
  const development = await bundle("development");
  assert.ok(DEV_ONLY_MARKERS.every((marker) => development.includes(marker)), "a development build has the stand-in");
  // The archive's own check (scripts/ios-archive.mjs checkArchive) finds it in an app's web bundle.
  const app = join(scratch, "App.app");
  mkdirSync(join(app, "public/assets"), { recursive: true });
  writeFileSync(join(app, "public/assets/index-1.js"), release);
  assert.deepEqual(devOnlyHits(app), []);
  writeFileSync(join(app, "public/assets/index-2.js"), development);
  assert.deepEqual(devOnlyHits(app).map(([file]) => file), DEV_ONLY_MARKERS.map(() => "public/assets/index-2.js"));
  assert.match(read("scripts/ios-archive.mjs"), /for \(const \[file, marker\] of devOnly\) problems\.push/);
});
