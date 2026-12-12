#!/usr/bin/env node
// The scripted two-phone run on the Simulator (phase 2d): two Simulators, each with the app signed
// to run locally, against the real API on a throwaway in-memory database
// (scripts/core-test-server.mjs). ios/FlowTests (ios/scripts/flow-tests.rb) drives each step:
//   1 both sign up (the development sign-in, the age question, the recovery code, a name);
//   2 one makes an invite, the other opens it (the app's own pair link) and joins;
//   3 both safety codes are read and must match;
//   4 each phone shows the other's card, sent sealed through the space (a message each way);
//   5 one leaves (no block; confirmed with Face ID, a matching face), the other sees the space closed;
//   6 the leaver asks to reopen, the other accepts, and the leaver's phone is back in the new group
//     (its Space screen open again; its welcome taken and its card sent, from the server's log);
//   7 one deletes the account, and the other sees the space closed.
// A screenshot after every step goes to ILOV3U_FLOW_SHOTS (default ~/ilov3u-agent/reports/p2d-shots).
//
// ILOV3U_FLOW_PUSH=1 (phase 3d) runs steps 1–4, then a widget's signal from one phone to the other:
//   8 the other phone's "Thinking of you" widget goes in its Today View; on this phone the same widget's
//     kiss is tapped, and the widget extension seals and sends it through the core in its own process;
//   9 the content push the server made for the other phone (ids only; to a stand-in for Apple's
//     gateway in the throwaway server) is handed to that Simulator as Apple would (simctl push); its
//     notification extension opens it through the core, and its record (time, rounds, peak memory)
//     is read from the App Group; then its widget shows "😘 from <name>".
// Steps 5–7 are left out. Screenshots default to ~/ilov3u-agent/reports/p3d-shots.
//
// ILOV3U_FLOW_MAIL=1 (phase 4a) runs steps 1–4, then notes and letters through the core:
//  10 one phone writes a letter sealed until tomorrow (the date from iOS's date picker); the server
//     holds it (no push), and the other phone's section shows nothing of it;
//  11 its day comes (the throwaway server's POST /__test/due moves that one item's visible_at to now:
//     the date arriving, without waiting a day); the sweep sends its content push at that time, which
//     is handed to the other Simulator (simctl push); the letter opens there from its link (where the
//     notification goes) and is hearted; the opened mark and the heart reach the server as items with
//     no push of their own; the writer's phone shows the heart;
//  12 a note goes in the other's jar and is sent on at once ("skip the wait"); its push is handed over
//     and the jar's owner opens its link (where the notification goes) and draws it from the jar
//     (the draw recorded on the server);
//  13 the same the other way.
// Every content push made in the run is checked for words: none (the fallback line and ids only).
// Screenshots default to ~/ilov3u-agent/reports/p4a-shots.
//
// ILOV3U_FLOW_MEDIA=1 (phase 4b) runs steps 1–4, then:
//  15 a photo (the script adds one to the first phone's library) is picked in the chat, sealed on
//     the phone, uploaded to the server's storage (the local-disk adapter behind the same storage
//     interface as Supabase) and sent; the other phone downloads it with a short members-only link
//     and opens it in its chat (the server's log shows each request; the stored object is no JPEG);
//  16 the Thinking of you widget both ways: one phone's widget kiss sealed in the widget extension,
//     its push handed to the other Simulator, and the other's widget shows it; then back;
//  17 the Next meeting widget goes in the second phone's Today View, the first phone sets the next
//     meeting (a sealed item) on its widgets screen, the second phone's core syncs it, and its
//     widget shows the meeting's ticket.
// Every content push is checked for words. Screenshots default to ~/ilov3u-agent/reports/p4b-shots.
//
// ILOV3U_FLOW_PRIVACY=1 (phase 4c) runs steps 1–4, then:
//  19 the second phone's person moves to another time zone (the throwaway server's POST /__test/tz,
//     with the app closed: both Simulators share the Mac's zone); the first phone, started again so
//     its session has the new zone, writes a letter sealed until tomorrow, and the server's
//     visible_at is 00:00 of that day where the reader is (not the writer's midnight, not UTC); it's
//     held on the second phone, its day comes (POST /__test/due), its push is handed over, and it
//     opens and is hearted there;
//  20 the app switcher's picture (iOS keeps it in the app's Library/SplashBoard; sips reads it): with
//     nothing on, the first phone's picture shows the app (the check's control); with the app lock on
//     it's the native cover; Face ID opens the app again; on the second phone, with locked
//     notifications on, the cover too.
// Every content push is checked for words. Screenshots default to ~/ilov3u-agent/reports/p4c-shots.
//
// ILOV3U_FLOW_CHAT=1 (phase 5a) runs steps 1–4, then the chat on the core:
//  21 a message each way, each typed for a few seconds first: "typing…" is said by the server, on
//     the space's channel only (the throwaway server keeps what's said there instead of sending it
//     to Ably, GET /__test/live; the phones have no live token and check every few seconds), with
//     the speaker's id and no words;
//  22 a photo to see once: picked and sent from the first phone; the second opens it once (the
//     viewer, closed), the server is told, and both chats say "opened";
//  23 a signal of their own: named and sent on the first phone, seen on the second, which sends it
//     back from its own picker (the space's catalogue);
//  24 the icon's badge, counted on the phone: the second phone away on another screen, a message
//     comes, the phone comes back to the front (it syncs) and goes away again: 1 on its icon; read
//     in the chat: none.
// Every content push is checked for words. Screenshots default to ~/ilov3u-agent/reports/p5a-shots.
//
// ILOV3U_FLOW_SHRINE=1 (phase 5b) runs steps 1–4, then the shrine (the app's home) and the looks:
//  26 the first phone decorates: a hero photo (one of the app's own pictures) in a frame, the
//     background, the bio and a note on the board; each a sealed item, and each with a notice that
//     is the only thing that pushes (no words in it);
//  27 the second phone gets a notice's push and sees the shrine as set (the photo opened on the
//     phone), and reacts to the bio's notice; 28 the first phone sees the reaction;
//  29 each picks their own chat look (a different theme and bubbles each) after a message, and
//     each phone keeps its own;
//  30 with ILOV3U_FLOW_SONG (an Apple Music song link; none is kept in this repo), the first phone
//     adds it as the shrine's song (looked up on the phone: Apple's public lookup, so this step
//     needs the network) and the second plays its 30-second preview. Skipped without it.
// Every content push is checked for words; the server's log, the live channel and every table
// (GET /__test/dump) for the shrine's words, the looks' choices and the song's link. Screenshots
// default to ~/ilov3u-agent/reports/p5b-shots.
//
// ILOV3U_FLOW_DAYS=1 (phase 5c) runs steps 1–4, then each person's day, distance and the drawer, with
// the first Simulator in London and the second in Paris (xcrun simctl location):
//  32 the first phone turns distance on: iOS asks once, for "while using the app" only (its words
//     are the app's own), and the card waits for the partner;
//  33 the second phone turns it on (and shares where it is); 34 each phone opened again (sent Home,
//     then its link: the app syncs as it comes back, and the first shares now both are on): both show
//     "about 350 km" (or "about 200 mi" where miles are used), approximate, never a map. The server
//     holds one location row per device, sealed, and no key to it;
//  35 a check-in each way (a colour and a mood, a sealed `mood` item in the person's own day), each
//     seen on the other phone's Me tab once it's opened again;
//  36 the little drawer opens once a day for each: opened on the first phone, already opened on a
//     second visit (no second request), then opened on the second phone; one row per person;
//  37 nothing plain on the server: no mood, feeling, energy or coordinates in any push, the live
//     channel, its log or any table.
// Screenshots default to ~/ilov3u-agent/reports/p5c-shots.
//
// ILOV3U_FLOW_FIXES=1 (phase 5d, the phase 5 QC fixes) runs steps 1–4, then, with the two phones in
// London and Paris and no live connection (so the Me tab's 4 s catch-up is what updates it):
//  38 a GIF each way: picked on one phone (the development fixture), fetched and sealed there as the
//     message's own file, and shown on the other from that file; the other phone never asks for
//     GIFs, and the server holds a claimed object and no GIF address;
//  39 the little drawer on both phones: one row each, the day only, and the sticker in the book;
//  40 distance on for both, shown on each Me tab without reopening it; then off on the first phone:
//     its rows go, and the second phone's card says so without reopening;
//  41 two check-ins from the "Check in" Shortcut (the Shortcuts app, its defaults): two new `mood`
//     items; the app opened on the Me tab shows the one check-in and deletes the older item, and
//     the partner's Me tab shows it;
//  42 nothing plain on the server: no GIF address or picture, mood, location or birthday field in
//     any push, the live channel, its log or any table.
// Screenshots default to ~/ilov3u-agent/reports/p5d-shots.
//
// ILOV3U_FLOW_PROD=1 (phase 6a, ready for production) runs steps 1–4, then, with no live connection:
//  43 self-heal: the second phone is closed; the first commits a fresh leaf (the development keys lab,
//     /world/me?lab=keys); the throwaway server drops that commit from the second phone's inbox
//     (POST /__test/drop-inbox); the first sends a chat message. The second phone, opened, finds a
//     message from an epoch it never reached, rejoins as the same device (an external commit), gets
//     the message's key again and shows it. The space's epoch went up by two, the second phone kept
//     its device row, and no device was added;
//  44 a report with a photo: the second phone sends a photo; the first sees it and reports it
//     (Harassment, the photo). Its phone seals the photo's two files again for the report and uploads
//     them; the owner's tool (scripts/moderation: fetch, then read.mjs with the throwaway moderation
//     key) opens the report, verifies the item and opens both files, each matching the sender's.
// Screenshots default to ~/ilov3u-agent/reports/p6a-shots.
//
// ILOV3U_FLOW_STORE=1 (phase 6b, App Store compliance) runs steps 1–4 with the first phone's invite
// made an App Review invite before the second phone (a fresh account) takes it, then:
//  45 the review invite: the owner's tool (scripts/moderation/review-invite.mjs, with the throwaway
//     server's ops key) gave it 14 days, and the fresh account paired through it;
//  46 a report with a photo (as 44), then a legal hold on it (hold.mjs --report … --reason ncmec):
//     the photo's sealed item and both its files copied aside;
//  47 the first phone leaves; the daily job runs as if 8 days had passed (POST /__test/daily): the
//     held space is still there, closed, and so are its items; the second phone shows it closed;
//  48 the hold is released and the job runs as if 9 days had passed: the space goes, the hold's
//     copy stays, and the owner's tool verifies the item from it and matches both files.
// Screenshots default to ~/ilov3u-agent/reports/p6b-shots.
//
// ILOV3U_FLOW_FINAL=1 (phase 6c, the last code before deploy) runs, before step 1, the sign-in
// screen's Privacy Policy link (Safari opens the website's /privacy), then steps 1–4, then:
//  49 a GIF each way in KLIPY's direct mode, from the development fixture (the throwaway server has
//     no KLIPY key): the picker shows KLIPY's attribution ("Search KLIPY", the network-address
//     line, "Powered by KLIPY"); the sender's phone asks GET /api/me/klipy and the fixture, uploads
//     nothing (no sealed copy: private mode is off), and the GIF shows on the other phone, which asks
//     our server nothing for it;
//  50 nothing of either GIF reached the server: no title, slug, picture or address in any table or
//     log line;
//  51 Me → account → Help & contact opens the website's /support in Safari.
// Screenshots default to ~/ilov3u-agent/reports/p6c-shots.
//
// ILOV3U_FLOW_6D=1 (phase 6d, the phase 6 QC fixes) runs steps 1–4, then:
//  52 a hostile sticker: the first phone sends, through its core and past the app's own check (the
//     development sticker lab, /world/me?lab=sticker), a sticker whose `builtin` is an address on the
//     throwaway server; the second phone shows the empty box, and nobody asks that address for it;
//  53 a report through the signed-link route: a reported photo (as 44); the owner's tool gets its
//     files through POST /api/admin/reports/<id>/files (the ops key) and the 5-minute links it
//     answers, read.mjs verifies the item and matches both files, and close.mjs closes the report;
//  54 a push line on a fake clock: the daily planning runs, the clock moves to the first planned
//     push (POST /__test/planned-push), the push timer's send goes to Apple (the fake) with one of
//     server/content/pushLines.js's lines, and that phone shows it as a notification.
// Screenshots default to ~/ilov3u-agent/reports/p6d-shots.
//
// ILOV3U_FLOW_LOOK=1 (setup 2j, the colours of the v5 logo) runs steps 1–4, then:
//  65 a message each way in the chat and a note in the second phone's jar, so the screens have
//     something on them;
//  66 each screen opened by its link and photographed: home (the shrine) on both phones, the chat,
//     the jar, play, a game, Me, and a settings screen (notifications; the app's settings live in
//     Me). No words are read: the pictures are what's checked.
// Screenshots default to ~/ilov3u-agent/reports/p2j-shots.
//
// It builds a development web bundle pointed at the throwaway server into the iOS project's
// public/ folder, and puts the release bundle back afterwards (npx cap copy ios). Development only.
//
//   npm run ios:flow
//   ILOV3U_FLOW_MAIL=1 npm run ios:flow
//   ILOV3U_FLOW_MEDIA=1 npm run ios:flow
//   ILOV3U_FLOW_PRIVACY=1 npm run ios:flow
//   ILOV3U_FLOW_CHAT=1 npm run ios:flow
//   ILOV3U_FLOW_SHRINE=1 [ILOV3U_FLOW_SONG=<an Apple Music song link>] npm run ios:flow
//   ILOV3U_FLOW_DAYS=1 npm run ios:flow
//   ILOV3U_FLOW_FIXES=1 npm run ios:flow
//   ILOV3U_FLOW_PROD=1 npm run ios:flow
//   ILOV3U_FLOW_STORE=1 npm run ios:flow
//   ILOV3U_FLOW_FINAL=1 npm run ios:flow
//   ILOV3U_FLOW_6D=1 npm run ios:flow
//   ILOV3U_FLOW_LOOK=1 npm run ios:flow
//   ILOV3U_FLOW_SIMS=<udid-a>,<udid-b> npm run ios:flow
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { localDay, zonedParts } from "../shared/time.js";
import { opensAtMidnight } from "../shared/surprise.js";
import { roundDistance } from "../shared/distance.js";
import { PUSH_LINES } from "../server/content/pushLines.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUSH = process.env.ILOV3U_FLOW_PUSH === "1";
const MAIL = process.env.ILOV3U_FLOW_MAIL === "1";
const MEDIA = process.env.ILOV3U_FLOW_MEDIA === "1";
const PRIVACY = process.env.ILOV3U_FLOW_PRIVACY === "1";
const CHAT = process.env.ILOV3U_FLOW_CHAT === "1";
const SHRINE = process.env.ILOV3U_FLOW_SHRINE === "1";
const DAYS = process.env.ILOV3U_FLOW_DAYS === "1";
const FIXES = process.env.ILOV3U_FLOW_FIXES === "1";
const PROD = process.env.ILOV3U_FLOW_PROD === "1";
const STORE = process.env.ILOV3U_FLOW_STORE === "1";
const FINAL = process.env.ILOV3U_FLOW_FINAL === "1";
const QC6D = process.env.ILOV3U_FLOW_6D === "1";
const LOOK = process.env.ILOV3U_FLOW_LOOK === "1";
const SHOTS =
  process.env.ILOV3U_FLOW_SHOTS ||
  path.join(os.homedir(), "ilov3u-agent", "reports", LOOK ? "p2j-shots" : QC6D ? "p6d-shots" : FINAL ? "p6c-shots" : STORE ? "p6b-shots" : PROD ? "p6a-shots" : FIXES ? "p5d-shots" : DAYS ? "p5c-shots" : SHRINE ? "p5b-shots" : CHAT ? "p5a-shots" : PRIVACY ? "p4c-shots" : MEDIA ? "p4b-shots" : MAIL ? "p4a-shots" : PUSH ? "p3d-shots" : "p2d-shots");
const WORK = process.env.ILOV3U_FLOW_WORK || path.join(os.homedir(), "ilov3u-agent", "build", "flow");
const [A, B] = (process.env.ILOV3U_FLOW_SIMS || "C9144E09-A43A-4544-AA1C-BA92D68EBB59,8E34D87E-E994-4EFB-8BEF-D2279431F7CE").split(",");
const BUNDLE = "love.ilov3u.app";
const PUBLIC = path.join(ROOT, "ios", "App", "App", "public");

const run = (cmd, args, options = {}) => execFileSync(cmd, args, { cwd: ROOT, stdio: "inherit", ...options });
const quiet = (cmd, args) => execFileSync(cmd, args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const log = (line) => console.log(`[flow] ${line}`);

fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(WORK, { recursive: true });

// 1. The throwaway server.
const serverLog = path.join(WORK, "server.log");
fs.rmSync(serverLog, { force: true });
// A free port (ILOV3U_FLOW_PORT to choose one); the web bundle is built against it.
const server = spawn(process.execPath, [path.join(ROOT, "scripts", "core-test-server.mjs")], {
  cwd: ROOT,
  // Its requests go to server.log in the work folder (no tokens), for reading a failed step.
  env: { ...process.env, ILOV3U_TEST_PORT: process.env.ILOV3U_FLOW_PORT || "0", ILOV3U_TEST_LOG: serverLog, ...(PUSH || MAIL || MEDIA || PRIVACY || CHAT || SHRINE || DAYS || FIXES || PROD || QC6D || LOOK ? { ILOV3U_FAKE_APNS: "1" } : {}), ...(CHAT || SHRINE || DAYS || FIXES || PROD || LOOK ? { ILOV3U_FAKE_LIVE: "1" } : {}) },
  stdio: ["pipe", "pipe", "inherit"],
});
const { port: PORT } = JSON.parse(
  await new Promise((resolve, reject) => {
    readline.createInterface({ input: server.stdout }).once("line", resolve);
    server.once("exit", (code) => reject(new Error(`core-test-server exited (${code})`)));
  }),
);
log(`server on 127.0.0.1:${PORT}`);

let failed = null;
const results = [];
try {
  // 2. A development web bundle (the development sign-in shows) pointed at it, in the app's public/.
  const web = path.join(WORK, "web");
  run("npx", ["vite", "build", "--mode", "development", "--outDir", web, "--emptyOutDir", "--logLevel", "warn"], {
    env: { ...process.env, NODE_ENV: "development", VITE_API_ORIGIN: `http://127.0.0.1:${PORT}` },
  });
  fs.rmSync(PUBLIC, { recursive: true, force: true });
  fs.cpSync(web, PUBLIC, { recursive: true });

  // 3. The app, signed to run locally (its Keychain groups and App Group are honoured), and the UI tests.
  const appData = path.join(WORK, "dd-app");
  run("xcodebuild", ["-project", "ios/App/App.xcodeproj", "-scheme", "App", "-configuration", "Debug", "-sdk", "iphonesimulator", "-arch", "x86_64", "-derivedDataPath", appData,
    "CODE_SIGN_STYLE=Manual", "CODE_SIGN_IDENTITY=-", "DEVELOPMENT_TEAM=", "PROVISIONING_PROFILE_SPECIFIER=", "-quiet", "build"]);
  const appPath = path.join(appData, "Build", "Products", "Debug-iphonesimulator", "App.app");
  run("ruby", ["ios/scripts/flow-tests.rb"]);
  const testData = path.join(WORK, "dd-tests");
  run("xcodebuild", ["-project", "ios/FlowTests/FlowTests.xcodeproj", "-scheme", "FlowUITests", "-destination", `platform=iOS Simulator,id=${A},arch=x86_64`, "-derivedDataPath", testData, "-quiet", "build-for-testing"]);
  const products = path.join(testData, "Build", "Products");
  const xctestrun = path.join(products, fs.readdirSync(products).find((f) => f.endsWith(".xctestrun")));

  // 4. Both Simulators fresh: booted, Keychain emptied, the app installed.
  for (const sim of [A, B]) {
    try {
      quiet("xcrun", ["simctl", "boot", sim]);
    } catch {
      // Already booted.
    }
    quiet("xcrun", ["simctl", "bootstatus", sim, "-b"]);
    try {
      quiet("xcrun", ["simctl", "uninstall", sim, BUNDLE]);
    } catch {
      // Not installed.
    }
    quiet("xcrun", ["simctl", "keychain", sim, "reset"]);
    quiet("xcrun", ["simctl", "install", sim, appPath]);
    // Face ID enrolled (Features → Face ID → Enrolled in Simulator's menu): leaving asks for it
    // (AuthPlugin.confirmItsYou), and the step answers with a matching face (`faceId` below).
    quiet("xcrun", ["simctl", "spawn", sim, "notifyutil", "-s", "com.apple.BiometricKit.enrollmentChanged", "1"]);
    quiet("xcrun", ["simctl", "spawn", sim, "notifyutil", "-p", "com.apple.BiometricKit.enrollmentChanged"]);
  }
  // Phase 5c: the two phones in different cities (approximate location is what the app asks for).
  const PLACES = { a: [51.5072, -0.1276], b: [48.8566, 2.3522] };
  if (DAYS || FIXES) {
    quiet("xcrun", ["simctl", "location", A, "set", PLACES.a.join(",")]);
    quiet("xcrun", ["simctl", "location", B, "set", PLACES.b.join(",")]);
  }
  log(`phones: A ${A}, B ${B}`);
  // Each app started with its console (Capacitor's bridge log and the web view's console) in a file.
  for (const [name, sim] of [["a", A], ["b", B]])
    execFileSync("xcrun", ["simctl", "launch", "--terminate-running-process", `--stdout=${path.join(WORK, `app-${name}.log`)}`, `--stderr=${path.join(WORK, `app-${name}.log`)}`, sim, BUNDLE], {
      env: { ...process.env, SIMCTL_CHILD_NSUnbufferedIO: "YES" },
      stdio: "ignore",
    });

  const shot = (name, sim) => {
    const file = path.join(SHOTS, `${name}.png`);
    quiet("xcrun", ["simctl", "io", sim, "screenshot", file]);
    return file;
  };
  const out = path.join(WORK, "flow-out.txt");
  fs.rmSync(out, { force: true });
  const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  // A deep link is opened the way iOS opens one (XCUIApplication.open waits on the app's
  // accessibility afterwards and times out with a web view in front), then the test reads the screen.
  // The steps run one at a time, one phone after the other: each waits for the app to be in front
  // and showing what it expects (FlowUITests ready()). A step that never started because the app
  // wasn't in front or its web view wasn't there ("ready:", or XCTest's "has not loaded
  // accessibility") is tried once more after the app is brought forward again; every retry is
  // listed in results.json. Words missing from the screen fail the step at once.
  const NOT_STARTED = /ready: |has not loaded accessibility|Failed to activate/;
  // A matching face, offered every 1.5 s while a step runs (Features → Face ID → Matching Face):
  // harmless while nothing is asking.
  const matchingFace = (sim) =>
    spawn("sh", ["-c", `while :; do xcrun simctl spawn ${sim} notifyutil -p com.apple.BiometricKit_Sim.pearl.match; sleep 1.5; done`], { stdio: "ignore" });
  const step = (name, sim, test, extra = {}, { open, faceId = false } = {}) => {
    const settings = { ...extra, FLOW_OUT: out };
    const before = fs.existsSync(out) ? fs.readFileSync(out, "utf8").length : 0;
    let output = "";
    let ok = true;
    let retried = null;
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      log(`${name}: ${test}${open ? ` (opening ${open.replace(/#.*/, "#…")})` : ""}${attempt > 1 ? " (again)" : ""}`);
      if (attempt > 1) {
        // The app brought forward again (no restart), then the step's link opened again.
        quiet("xcrun", ["simctl", "launch", sim, BUNDLE]);
        pause(5000);
      }
      if (open) {
        quiet("xcrun", ["simctl", "openurl", sim, open]);
        pause(4000);
      }
      ok = true;
      const face = faceId ? matchingFace(sim) : null;
      try {
        output = execFileSync(
          "xcodebuild",
          // Its logs in the work folder, not a new folder in Xcode's DerivedData for every step.
          ["test-without-building", "-xctestrun", xctestrun, "-destination", `platform=iOS Simulator,id=${sim},arch=x86_64`, "-derivedDataPath", testData, `-only-testing:FlowUITests/FlowUITests/${test}`],
          { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, env: { ...process.env, ...Object.fromEntries(Object.entries(settings).map(([k, v]) => [`TEST_RUNNER_${k}`, v])) } },
        );
      } catch (error) {
        ok = false;
        output = `${error.stdout ?? ""}${error.stderr ?? ""}`;
      } finally {
        face?.kill("SIGTERM");
      }
      if (ok || attempt > 1 || !NOT_STARTED.test(output)) break;
      retried = output.split("\n").find((l) => NOT_STARTED.test(l))?.trim().slice(0, 300) ?? "not ready";
      fs.writeFileSync(path.join(WORK, `${name}-attempt-1.log`), output);
      log(`${name}: not ready (${retried}); trying once more`);
    }
    const file = shot(name, sim);
    results.push({ name, test, ok, file, ...(retried ? { retried } : {}) });
    // A moment for both phones to settle before the next step.
    pause(3000);
    if (!ok) {
      fs.writeFileSync(path.join(WORK, `${name}.log`), output);
      const why = output.split("\n").filter((l) => /error:|failed|XCTAssert/.test(l)).slice(0, 6).join("\n");
      throw new Error(`${name} failed:\n${why}`);
    }
    // What the test reported, printed or written to FLOW_OUT.
    return `${output}\n${fs.existsSync(out) ? fs.readFileSync(out, "utf8").slice(before) : ""}`;
  };
  const found = (output, tag) => output.match(new RegExp(`${tag} (\\S+)`))?.[1] ?? null;

  // Phase 6c: the sign-in screen's Privacy Policy link, before anyone signs up (checked in 49–51's block).
  const privacyAt = Date.now();
  const privacyOut = FINAL ? step("00-privacy-link-a", A, "testSignUpPrivacyLink") : "";
  step("01-sign-up-a", A, "testSignUp", { FLOW_NAME: "Robin" });
  step("01-sign-up-b", B, "testSignUp", { FLOW_NAME: "Sam" });
  const link = found(step("02-invite-a", A, "testInvite"), "FLOW-INVITE");
  if (!link?.startsWith("https://ilov3u.love/pair#")) throw new Error("no invite link");
  // Phase 6b: the owner makes it an App Review invite, with the tool and the ops key, before it's taken.
  const opsEnv = STORE || QC6D ? { ...process.env, ILOV3U_OPS_KEY: (await (await fetch(`http://127.0.0.1:${PORT}/__test/ops-key`)).json()).opsKey, ILOV3U_API: `http://127.0.0.1:${PORT}/api` } : null;
  const moderationTool = (file, args) => {
    try {
      return { ok: true, out: execFileSync(process.execPath, [path.join(ROOT, "scripts", "moderation", file), ...args], { encoding: "utf8", env: opsEnv }) };
    } catch (error) {
      return { ok: false, out: `${error.stdout ?? ""}${error.stderr ?? error.message}` };
    }
  };
  const reviewInvite = STORE ? moderationTool("review-invite.mjs", [link]) : null;
  if (STORE && !reviewInvite.ok) throw new Error(`review-invite.mjs: ${reviewInvite.out.trim()}`);
  step("02-join-b", B, "testJoin", { FLOW_PARTNER: "Robin" }, { open: `ilov3u://pair#${link.split("#")[1]}` });
  const codeA = found(step("03-safety-code-a", A, "testSafetyCode"), "FLOW-SAFETY");
  const codeB = found(step("03-safety-code-b", B, "testSafetyCode"), "FLOW-SAFETY");
  if (!codeA || codeA.length !== 60 || codeA !== codeB) throw new Error(`the safety codes differ: ${codeA} / ${codeB}`);
  results.push({ name: "03-safety-codes-match", ok: true, note: "60 digits, equal on both phones" });
  step("03-continue-a", A, "testCompareLater");
  step("03-continue-b", B, "testCompareLater");
  step("04-card-on-a", A, "testPartnerCard", { FLOW_PARTNER: "Sam" }, { open: "ilov3u://open/world/me/space" });
  step("04-card-on-b", B, "testPartnerCard", { FLOW_PARTNER: "Robin" }, { open: "ilov3u://open/world/me/space" });
  // The script's own view of the run: the throwaway server's pushes and request log.
  const api = `http://127.0.0.1:${PORT}`;
  // The script's own calls to the test routes, tried up to three times: a keep-alive socket the
  // server has just closed fails one fetch ("fetch failed", other side closed).
  const call = async (route, init = {}) => {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await (await fetch(`${api}${route}`, { ...init, headers: { connection: "close", ...init.headers } })).json();
      } catch (error) {
        if (attempt >= 3) throw new Error(`${route}: ${error.message} (${error.cause?.code ?? error.cause?.message ?? "no cause"})`);
        pause(500);
      }
    }
  };
  const allPushes = async () => (await call("/__test/pushes")).pushes;
  const pushesFor = async (id) => (await allPushes()).filter((p) => p.payload?.ilov3u?.item === id);
  const waitPush = async (id, ms = 30_000) => {
    for (const deadline = Date.now() + ms; Date.now() < deadline; pause(1000)) {
      const [push] = await pushesFor(id);
      if (push) return push;
    }
    return null;
  };
  const logSince = (t) => (fs.existsSync(serverLog) ? fs.readFileSync(serverLog, "utf8").trim().split("\n") : []).filter((l) => Date.parse(l.split(" ")[0]) >= t - 500);
  const ID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;
  const idIn = (lines, pattern) => lines.find((l) => pattern.test(l))?.match(ID)?.[0] ?? null;
  // A content push handed to a Simulator as Apple would. No service extension runs for simctl push
  // on the Intel iMac (phase 3d), so the alert is the fallback line and the step opens the link the
  // notification carries; the app catches up through the core.
  const handOver = (sim, push, name) => {
    const file = path.join(WORK, `${name}.json`);
    fs.writeFileSync(file, JSON.stringify(push.payload));
    quiet("xcrun", ["simctl", "push", sim, BUNDLE, file]);
    pause(2500);
    return shot(name, sim);
  };
  const pushNote = (push) => `${Buffer.byteLength(JSON.stringify(push.payload))} bytes; alert ${JSON.stringify(push.payload.aps?.alert)}; ilov3u {${Object.keys(push.payload.ilov3u).join(", ")}}`;
  if (PUSH) {
    // 8. B's widget in its Today View, then A's widget kiss.
    step("08-widget-on-b", B, "testAddWidget");
    const tapped = Date.now();
    const sent = found(step("08-widget-kiss-a", A, "testWidgetSignal"), "FLOW-WIDGET-SENT");
    results.push({ name: "08-sent-from-the-widget", ok: Boolean(sent), note: sent?.replaceAll("_", " ") ?? "no confirmation" });
    const sends = fs.readFileSync(serverLog, "utf8").trim().split("\n").filter((l) => Date.parse(l.split(" ")[0]) >= tapped - 1000 && / (PUT \/api\/items\/\S+|POST \/api\/mls\/messages) /.test(l));
    results.push({ name: "08-through-the-core", ok: sends.length >= 2, note: sends.map((l) => l.split(" ").slice(1, 4).join(" ").replace(/[0-9a-f-]{36}/, ":id")).join(", ") || "nothing sent" });
    const keyMessageAt = Date.parse(sends.findLast((l) => / POST \/api\/mls\/messages 200 /.test(l))?.split(" ")[0] ?? "");
    // 9. The content push for B, handed to B's Simulator.
    let push = null;
    for (const deadline = Date.now() + 30_000; !push && Date.now() < deadline; pause(1000)) {
      const { pushes } = await (await fetch(`http://127.0.0.1:${PORT}/__test/pushes`)).json();
      push = pushes.filter((p) => p.at >= tapped && p.payload?.ilov3u).at(-1) ?? null;
    }
    if (!push) throw new Error("09: no content push for B within 30 s");
    const payload = path.join(WORK, "push-b.json");
    fs.writeFileSync(payload, JSON.stringify(push.payload));
    const carried = Object.keys(push.payload.ilov3u).join(", ");
    results.push({
      name: "09-push-made",
      ok: push.payload.aps?.alert?.body === "something new ♡" && push.payload.aps?.["mutable-content"] === 1,
      note: `${Buffer.byteLength(JSON.stringify(push.payload))} bytes; alert ${JSON.stringify(push.payload.aps?.alert)}, mutable-content; ilov3u {${carried}}; ${Number.isFinite(keyMessageAt) ? `${push.at - keyMessageAt} ms after the key message` : "?"}`,
    });
    const pushed = Date.now() / 1000;
    quiet("xcrun", ["simctl", "push", B, BUNDLE, payload]);
    const group = quiet("xcrun", ["simctl", "get_app_container", B, BUNDLE, "group.love.ilov3u.app"]).trim();
    const prefs = path.join(group, "Library", "Preferences", "group.love.ilov3u.app.plist");
    let record = null;
    for (const deadline = Date.now() + 25_000; !record && Date.now() < deadline; pause(1000)) {
      try {
        const last = JSON.parse(quiet("plutil", ["-extract", "lastPush", "json", "-o", "-", prefs]));
        if (last.at >= pushed - 1) record = last;
      } catch {
        // Not written yet.
      }
    }
    const file = shot("09-push-on-b", B);
    if (record) {
      results.push({
        name: "09-opened-in-the-extension",
        ok: record.opened === true,
        file,
        note: `opened ${record.opened}, ${record.seconds.toFixed(3)} s, ${record.rounds} rounds, peak ${record.peakMB.toFixed(1)} MB${record.failure ? `, failure ${record.failure}` : ""}`,
      });
      if (record.opened !== true) throw new Error("09: B's notification extension didn't open the push");
    } else {
      // simctl push hands the alert to SpringBoard directly; whether a service extension runs depends
      // on the Mac (none ran on the Intel iMac: its Simulator has no push connection). The alert
      // then shows its fallback, as on a phone whose extension can't open it, and the app catches up.
      results.push({ name: "09-opened-in-the-extension", ok: true, skipped: true, file, note: "no service extension ran for simctl push on this Mac; the fallback alert showed" });
      quiet("xcrun", ["simctl", "launch", "--terminate-running-process", B, BUNDLE]);
      pause(15_000);
    }
    step("09-widget-shows-b", B, "testWidgetShowsSignal", { FLOW_PARTNER: "Robin" });
  } else if (LOOK) {
    // 65. A message each way, and a note in the second phone's jar.
    const hello = { FLOW_TEXT: "the new pink suits us" };
    const back = { FLOW_TEXT: "it really does" };
    step("65-chat-send-a", A, "testChatSend", hello, { open: "ilov3u://open/world/chat" });
    step("65-chat-sees-b", B, "testChatSees", hello, { open: "ilov3u://open/world/chat" });
    step("65-chat-send-b", B, "testChatSend", back);
    step("65-chat-sees-a", A, "testChatSees", back);
    step("65-fill-jar-a", A, "testFillJar", { FLOW_TEXT: "a small note to say good morning" }, { open: "ilov3u://open/world/mail?compose=jar" });
    // 66. Each screen by its link, a few seconds to draw, then its picture.
    for (const [name, sim, open] of [
      ["66-home-a", A, "ilov3u://open/world"],
      ["66-shrine-b", B, "ilov3u://open/world"],
      ["66-chat-a", A, "ilov3u://open/world/chat"],
      ["66-jar-b", B, "ilov3u://open/world/mail?jar=1"],
      ["66-play-a", A, "ilov3u://open/world/play"],
      ["66-game-a", A, "ilov3u://open/world/play?game=charm-grid"],
      ["66-me-a", A, "ilov3u://open/world/me"],
      ["66-settings-a", A, "ilov3u://open/world/me/notifications"],
    ]) {
      log(`${name}: (opening ${open})`);
      quiet("xcrun", ["simctl", "openurl", sim, open]);
      pause(8000);
      results.push({ name, ok: true, file: shot(name, sim), note: open });
    }
  } else if (MEDIA) {
    const since = (t) => logSince(t);
    const seen = (lines, pattern) => lines.filter((l) => pattern.test(l)).length;
    // A content push made after `t` (the newest), handed to `sim`; without a service extension on
    // this Mac the app is brought back so its core catches up.
    const deliver = async (t, sim, name) => {
      let push = null;
      for (const deadline = Date.now() + 30_000; !push && Date.now() < deadline; pause(1000)) {
        push = (await allPushes()).filter((p) => p.at >= t && p.payload?.ilov3u).at(-1) ?? null;
      }
      results.push({ name: `${name}-pushed`, ok: Boolean(push), note: push ? pushNote(push) : "no push within 30 s" });
      if (!push) throw new Error(`${name}: no content push`);
      handOver(sim, push, name);
      quiet("xcrun", ["simctl", "launch", "--terminate-running-process", sim, BUNDLE]);
      pause(15_000);
      return push;
    };

    // 15. A photo: one of the app's own pictures, put in the first phone's library.
    const photo = path.join(WORK, "flow-photo.jpg");
    quiet("sips", ["-s", "format", "jpeg", path.join(ROOT, "public", "app-icons", "original.png"), "--out", photo]);
    quiet("xcrun", ["simctl", "addmedia", A, photo]);
    const sentAt = Date.now();
    step("15-photo-sent-a", A, "testSendPhoto", {}, { open: "ilov3u://open/world/chat" });
    const up = since(sentAt);
    const media = { create: seen(up, / POST \/api\/media 200 /), put: seen(up, / PUT \/api\/media\/local 20\d /), item: seen(up, / PUT \/api\/items\/[0-9a-f-]{36} 200 /) };
    results.push({
      name: "15-sealed-and-uploaded",
      ok: media.create >= 2 && media.put >= 2 && media.item >= 1,
      note: `${media.create} objects made (the photo and its thumbnail), ${media.put} sealed uploads, ${media.item} items`,
    });
    const openedAt = Date.now();
    step("15-photo-opened-b", B, "testSeesPhoto", {}, { open: "ilov3u://open/world/chat" });
    const down = since(openedAt);
    const got = { link: seen(down, / GET \/api\/media\/[A-Za-z0-9_-]{22} 200 /), bytes: seen(down, / GET \/api\/media\/local 200 /) };
    results.push({ name: "15-downloaded-by-b", ok: got.link >= 1 && got.bytes >= 1, note: `${got.link} short links asked for, ${got.bytes} sealed downloads` });

    // 16. The Thinking of you widget, each way.
    step("16-widget-on-b", B, "testAddWidget");
    let tapped = Date.now();
    const sentA = found(step("16-widget-kiss-a", A, "testWidgetSignal"), "FLOW-WIDGET-SENT");
    results.push({ name: "16-sent-from-a-widget", ok: Boolean(sentA), note: sentA?.replaceAll("_", " ") ?? "no confirmation" });
    await deliver(tapped, B, "16-push-on-b");
    step("16-widget-shows-b", B, "testWidgetShowsSignal", { FLOW_PARTNER: "Robin" });
    tapped = Date.now();
    const sentB = found(step("16-widget-kiss-b", B, "testWidgetSignal"), "FLOW-WIDGET-SENT");
    results.push({ name: "16-sent-from-b-widget", ok: Boolean(sentB), note: sentB?.replaceAll("_", " ") ?? "no confirmation" });
    await deliver(tapped, A, "16-push-on-a");
    step("16-widget-shows-a", A, "testWidgetShowsSignal", { FLOW_PARTNER: "Sam" });

    // 17. The Next meeting widget, before and after the meeting is set.
    step("17-con-widget-on-b", B, "testAddConWidget");
    const setAt = Date.now();
    step("17-meeting-set-a", A, "testSetMeeting", {}, { open: "ilov3u://open/world/me/widgets" });
    results.push({ name: "17-meeting-sealed", ok: seen(since(setAt), / PUT \/api\/items\/[0-9a-f-]{36} 200 /) >= 1, note: "an item, like a note" });
    await deliver(setAt, B, "17-push-on-b");
    step("17-meeting-seen-b", B, "testSeesMeeting", {}, { open: "ilov3u://open/world/me/widgets" });
    const shows = found(step("17-con-widget-shows-b", B, "testConWidgetShowsMeeting"), "FLOW-CON-SHOWS");
    results.push({ name: "17-ticket-on-b", ok: Boolean(shows), note: shows?.replaceAll("_", " ") ?? "nothing" });

    const pushes = (await allPushes()).filter((p) => p.payload?.ilov3u);
    const wordy = pushes.filter((p) => /photo|kiss|meeting|station|seeing/i.test(JSON.stringify(p.payload)));
    results.push({ name: "18-no-words-in-pushes", ok: pushes.length > 0 && wordy.length === 0, note: `${pushes.length} pushes, ${wordy.length} with words` });
  } else if (QC6D) {
    const seen = (lines, pattern) => lines.filter((l) => pattern.test(l)).length;
    const tables = async () => (await call("/__test/dump")).tables;
    const post = (route, body) => call(route, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const inviter = (await tables()).invites.at(-1)?.inviter_id;
    if (!inviter) throw new Error("the inviter wasn't found");

    // 52. A hostile sticker: the empty box on the other phone, and its address never asked.
    {
      const sentAt = Date.now();
      step("52-hostile-sticker-sent-a", A, "testGoHome", { FLOW_SHOWING: "hostile sticker sent" }, { open: "ilov3u://open/world/me?lab=sticker" });
      const output = step("52-empty-box-b", B, "testSeesMissingSticker", {}, { open: "ilov3u://open/world/chat" });
      const asked = seen(logSince(sentAt), /\/hostile-sticker\.png /);
      const sealed = (await tables()).sealed_items.length;
      results.push({
        name: "52-hostile-sticker-empty-box",
        ok: /FLOW-STICKER-MISSING yes/.test(output) && asked === 0,
        note: `the second phone shows “a sticker that can’t be shown”; the sticker's address was asked ${asked} times (the server's log since the send); ${sealed} sealed items in the space`,
      });
    }

    // 53. A reported photo, opened on the laptop's tool through the signed-link route, then closed.
    {
      const photo = path.join(WORK, "flow-report-photo.jpg");
      quiet("sips", ["-s", "format", "jpeg", path.join(ROOT, "public", "app-icons", "original.png"), "--out", photo]);
      quiet("xcrun", ["simctl", "addmedia", B, photo]);
      step("53-photo-sent-b", B, "testSendPhoto", {}, { open: "ilov3u://open/world/chat" });
      step("53-photo-seen-a", A, "testSeesPhoto", {}, { open: "ilov3u://open/world/chat" });
      step("53-report-a", A, "testReportPhoto", {}, { open: "ilov3u://open/world/me/report" });
      const row = (await tables()).reports.at(-1);
      const out = path.join(WORK, "moderation");
      fs.rmSync(out, { recursive: true, force: true });
      fs.mkdirSync(out, { recursive: true });
      const fetchedAt = Date.now();
      const fetched = row ? await post("/__test/moderation", { reportId: row.id, out }) : {};
      const lines = logSince(fetchedAt);
      const minted = seen(lines, /POST \/api\/admin\/reports\/[0-9a-f-]{36}\/files 200 /);
      const downloads = seen(lines, /GET \/api\/media\/local 200 /);
      const { privateKeyFile } = await call("/__test/moderation-key");
      let read = "";
      let readOk = false;
      try {
        read = execFileSync(process.execPath, [path.join(ROOT, "scripts", "moderation", "read.mjs"), out, privateKeyFile], { encoding: "utf8" });
        readOk = true;
      } catch (error) {
        read = String(error.stdout ?? error.message);
      }
      fs.writeFileSync(path.join(SHOTS, "53-moderation-read.txt"), read.replace(/\{"at".*$/gm, "{…the item's content…}"));
      const matches = (read.match(/MATCHES the sender's file/g) ?? []).length;
      const links = (fetched.linkCalls ?? []).map((c) => `${c.route} ${c.status} (${c.files} links)`).join(", ");
      results.push({
        name: "53-report-through-signed-links",
        ok: Boolean(row) && readOk && fetched.files === 2 && minted === 1 && downloads === 2 && /: VERIFIED/.test(read) && matches === 2,
        note: `the tool asked the ops route once (${links || "no call"}; the server's log: ${minted} POST …/files 200) and downloaded ${downloads} files through its 5-minute links; read.mjs: ${/: VERIFIED/.test(read) ? "the item VERIFIED" : "not verified"}, ${matches} files MATCH (content elided: ${path.join(SHOTS, "53-moderation-read.txt")})`,
      });
      const closed = moderationTool("close.mjs", [row?.id ?? ""]);
      const after = (await tables()).reports.find((r) => r.id === row?.id);
      results.push({
        name: "53-report-closed",
        ok: closed.ok && Boolean(after?.closed_at) && after?.status === "closed",
        note: closed.ok ? `close.mjs: closed at ${after?.closed_at ?? "?"}; status ${after?.status}` : closed.out.trim().slice(0, 300),
      });
      fs.rmSync(out, { recursive: true, force: true });
    }

    // 54. A push line on a fake clock.
    {
      const before = (await allPushes()).length;
      const planned = await post("/__test/planned-push", {});
      const fresh = (await allPushes()).slice(before);
      const push = fresh.find((p) => p.payload?.aps?.alert?.body === planned.body) ?? null;
      const device = (await tables()).devices.find((d) => d.id === push?.deviceId);
      const sim = device ? (device.user_id === inviter ? A : B) : null;
      const line = PUSH_LINES.find((l) => l.body === planned.body);
      let output = "";
      if (push && sim) {
        quiet("xcrun", ["simctl", "terminate", sim, BUNDLE]);
        handOver(sim, push, "54-push-line-handed");
        output = step("54-push-line-shown", sim, "testSeesNotification", { FLOW_TEXT: planned.body, FLOW_SHOT: path.join(SHOTS, "54-push-line-notification.png") });
      }
      results.push({
        name: "54-push-line-on-a-fake-clock",
        ok: Boolean(line) && Boolean(push) && Boolean(sim) && (planned.sent ?? []).some((s) => s.sent) && /FLOW-PUSH-LINE-SHOWN yes/.test(output) && push.payload.aps.alert.title === "ilov3u",
        file: path.join(SHOTS, "54-push-line-notification.png"),
        note: `${planned.planned ?? 0} planned; the clock moved to ${planned.at ?? "?"}; sent “${planned.body ?? "nothing"}” (${line ? `one of the ${PUSH_LINES.length} lines, ${line.category} → ${line.navigate}` : "not a known line"}) to the ${sim === A ? "first" : sim === B ? "second" : "?"} phone, which showed it`,
      });
    }
  } else if (FINAL) {
    const seen = (lines, pattern) => lines.filter((l) => pattern.test(l)).length;
    const line = (output, tag) => output.match(new RegExp(`${tag} (.+)`))?.[1]?.trim() ?? null;
    const between = (from, to) => logSince(from).filter((l) => Date.parse(l.split(" ")[0]) <= to + 500);
    const who = (l) => l.split(" ").pop();
    const fixture = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts", "fixtures", "klipy-search.json"), "utf8")).data.data;
    const slugOf = Object.fromEntries(fixture.map((g) => [g.title, g.slug]));
    const [gifA, gifB] = ["cute cat", "sleepy"].map((t) => (slugOf[t] ? t : null));
    if (!gifA || !gifB) throw new Error(`the GIF fixture changed: ${Object.keys(slugOf).slice(0, 8).join(", ")}`);

    // 00 (run before step 1). The Privacy Policy at sign-in, opened in Safari from the website.
    {
      const lines = between(privacyAt, privacyAt + 120_000);
      results.push({
        name: "00-privacy-link-at-sign-in",
        ok: seen(lines, / GET \/privacy 200 /) >= 1 && /FLOW-PRIVACY-OPENED safari=true/.test(privacyOut),
        note: `${line(privacyOut, "FLOW-PRIVACY-OPENED") ?? "no report"}; the server served GET /privacy ${seen(lines, / GET \/privacy 200 /)} time(s)`,
      });
    }

    // 49. A GIF each way: KLIPY's direct mode, from the development fixture.
    const gifEachWay = (from, to, fromSim, toSim, title) => {
      const sent = Date.now();
      const output = step(`49-gif-${from}`, fromSim, "testSendGif", { FLOW_GIF: title }, { open: "ilov3u://open/world/chat" });
      const sentAt = Date.now();
      const sender = between(sent, sentAt);
      const searchers = new Set(sender.filter((l) => / POST \/api\/me\/klipy\/fixture 200 /.test(l)).map(who));
      step(`49-gif-seen-${to}`, toSim, "testSeesGif", { FLOW_GIF: title }, { open: "ilov3u://open/world/chat" });
      // Everything since the send from any session but the sender's (the other phone's chat catches up by itself).
      const receiver = between(sent, Date.now()).filter((l) => !searchers.has(who(l)));
      const asked = receiver.filter((l) => /\/api\/me\/(klipy|gifs)/.test(l) && !/ OPTIONS /.test(l));
      const uploads = seen(sender, / POST \/api\/media /);
      const config = seen(sender, / GET \/api\/me\/klipy 200 /);
      results.push({
        name: `49-gif-direct-${from}-to-${to}`,
        ok: searchers.size === 1 && config >= 1 && uploads === 0 && seen(sender, /\/api\/me\/gifs/) === 0 && asked.length === 0 && /FLOW-KLIPY-ATTRIBUTION/.test(output),
        note: `${from}: KLIPY's attribution shown (${/FLOW-KLIPY-ATTRIBUTION/.test(output) ? "search box, network-address line, credit" : "missing"}), asked how to search ${config} time(s) and searched the fixture from ${searchers.size} session, uploaded ${uploads} file(s); ${to} showed “${title}” and asked our server about GIFs ${asked.length} times`,
      });
    };
    gifEachWay("a", "b", A, B, gifA);
    gifEachWay("b", "a", B, A, gifB);

    // 50. Nothing of either GIF on the server: the message holds the slug and address, sealed.
    {
      const WORDS = [gifA, gifB, slugOf[gifA], slugOf[gifB], "data:image/gif", "R0lGOD", "klipy.com", '"slug"', '"gif"'];
      const dump = JSON.stringify(await call("/__test/dump"));
      const log = fs.existsSync(serverLog) ? fs.readFileSync(serverLog, "utf8") : "";
      const where = (text) => WORDS.filter((w) => text.includes(w));
      const hits = { tables: where(dump), log: where(log) };
      results.push({
        name: "50-gifs-sealed-nothing-plain",
        ok: Object.values(hits).flat().length === 0 && dump.includes("sealed_items"),
        note: Object.values(hits).flat().length ? JSON.stringify(hits) : `${log.split("\n").length} log lines and every table: none of ${WORDS.length} words (titles, slugs, the picture, KLIPY's address)`,
      });
    }

    // 51. Me → account → Help & contact: the website's /support in Safari.
    {
      const before = Date.now();
      const output = step("51-help-contact-a", A, "testHelpContact", {}, { open: "ilov3u://open/world/me" });
      const lines = logSince(before);
      results.push({
        name: "51-help-contact-opens-support",
        ok: seen(lines, / GET \/support 200 /) >= 1 && /FLOW-SUPPORT-OPENED safari=true/.test(output),
        note: `${line(output, "FLOW-SUPPORT-OPENED") ?? "no report"}; the server served GET /support ${seen(lines, / GET \/support 200 /)} time(s)`,
      });
    }
  } else if (STORE) {
    const seen = (lines, pattern) => lines.filter((l) => pattern.test(l)).length;
    const tables = async () => (await call("/__test/dump")).tables;
    const post = (route, body) => call(route, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const DAY = 86_400_000;

    // 45. The review invite, and the fresh account that paired through it.
    {
      const t0 = await tables();
      const invite = t0.invites.find((i) => link.includes("#") && i.review === true);
      const space = t0.spaces.find((s) => s.status === "active");
      const members = (t0.space_members ?? []).filter((m) => m.space_id === space?.id && !m.left_at);
      const joiner = t0.users.find((u) => u.id === invite?.accepted_by);
      const days = invite ? (Date.parse(invite.expires_at) - Date.parse(invite.created_at)) / DAY : 0;
      results.push({
        name: "45-review-invite-paired",
        ok: Boolean(invite) && days > 13.9 && days < 14.1 && Boolean(invite.accepted_at) && invite.space_id === space?.id && members.length === 2 && Boolean(joiner) && t0.invites.filter((i) => i.review).length === 1,
        note: `review-invite.mjs: "${reviewInvite.out.trim()}"; the invite lasts ${days.toFixed(2)} days, was accepted by the second phone's new account and made the space (${members.length} members)`,
      });
    }

    // 46. A reported photo, then a legal hold on the report.
    let report = null;
    let hold = null;
    {
      const photo = path.join(WORK, "flow-report-photo.jpg");
      quiet("sips", ["-s", "format", "jpeg", path.join(ROOT, "public", "app-icons", "original.png"), "--out", photo]);
      quiet("xcrun", ["simctl", "addmedia", B, photo]);
      step("46-photo-sent-b", B, "testSendPhoto", {}, { open: "ilov3u://open/world/chat" });
      step("46-photo-seen-a", A, "testSeesPhoto", {}, { open: "ilov3u://open/world/chat" });
      const reportedAt = Date.now();
      step("46-report-a", A, "testReportPhoto", {}, { open: "ilov3u://open/world/me/report" });
      const t1 = await tables();
      report = t1.reports.at(-1);
      const placed = moderationTool("hold.mjs", ["--report", report?.id ?? "", "--reason", "ncmec"]);
      try {
        hold = JSON.parse(placed.out);
      } catch {
        hold = null;
      }
      const t2 = await tables();
      results.push({
        name: "46-report-held",
        ok: Boolean(report) && seen(logSince(reportedAt), / POST \/api\/reports 201 /) === 1 && placed.ok && hold?.copied?.items === 1 && hold?.copied?.files === 2 && (t2.held_items ?? []).length === 1 && (t2.legal_holds ?? []).length === 1,
        note: placed.ok ? `hold.mjs --report … --reason ncmec: the space and the reported account held, ${hold?.copied?.items} sealed item and ${hold?.copied?.files} files copied aside, keep until ${hold?.hold?.keepUntil ?? hold?.keepUntil ?? "?"}` : placed.out.trim().slice(0, 300),
      });
    }

    // 47. The first phone leaves; 8 days pass for the daily job; the held space and its items stay.
    {
      step("47-leave-a", A, "testLeave", {}, { open: "ilov3u://open/world/me/space", faceId: true });
      const daily = await post("/__test/daily", { days: 8 });
      const t3 = await tables();
      const space = t3.spaces.find((s) => s.id === report?.space_id);
      const items = (t3.sealed_items ?? []).filter((i) => i.space_id === report?.space_id);
      step("47-closed-on-b", B, "testSeesClosed", {}, { open: "ilov3u://open/world/me/space" });
      results.push({
        name: "47-held-past-day-7",
        ok: daily.spacesDeleted === 0 && space?.status === "closing" && items.length > 0 && (t3.held_items ?? []).length === 1,
        note: `day 8: ${daily.spacesDeleted} spaces deleted; the space is ${space?.status ?? "gone"} with ${items.length} sealed items still on the server; ${(t3.held_items ?? []).length} held copy`,
      });
    }

    // 48. Released: the space goes on the next run, the hold's copy stays, and the tool reads it.
    {
      const released = moderationTool("hold.mjs", ["--release", hold?.hold?.id ?? hold?.id ?? ""]);
      const daily = await post("/__test/daily", { days: 9 });
      const t4 = await tables();
      const out = path.join(WORK, "moderation");
      fs.rmSync(out, { recursive: true, force: true });
      fs.mkdirSync(out, { recursive: true });
      const fetched = report ? await post("/__test/moderation", { reportId: report.id, out }) : {};
      const { privateKeyFile } = await call("/__test/moderation-key");
      let read = "";
      let readOk = false;
      try {
        read = execFileSync(process.execPath, [path.join(ROOT, "scripts", "moderation", "read.mjs"), out, privateKeyFile], { encoding: "utf8" });
        readOk = true;
      } catch (error) {
        read = String(error.stdout ?? error.message);
      }
      fs.writeFileSync(path.join(SHOTS, "48-moderation-read.txt"), read.replace(/\{"at".*$/gm, "{…the item's content…}"));
      const matches = (read.match(/MATCHES the sender's file/g) ?? []).length;
      results.push({
        name: "48-released-space-gone-copy-kept",
        ok: released.ok && daily.spacesDeleted >= 1 && !t4.spaces.some((s) => s.id === report?.space_id) && (t4.held_items ?? []).length === 1 && readOk && /VERIFIED \(from the legal hold's copy\)/.test(read) && matches === 2 && fetched.files === 2,
        note: `released; day 9: ${daily.spacesDeleted} space deleted, ${(t4.held_items ?? []).length} held copy kept; read.mjs: ${/VERIFIED \(from the legal hold's copy\)/.test(read) ? "VERIFIED from the legal hold's copy" : "not verified"}, ${matches} files MATCH (the output, content elided: ${path.join(SHOTS, "48-moderation-read.txt")})`,
      });
      fs.rmSync(out, { recursive: true, force: true });
    }
  } else if (PROD) {
    const seen = (lines, pattern) => lines.filter((l) => pattern.test(l)).length;
    const tables = async () => (await call("/__test/dump")).tables;
    const post = (route, body) => call(route, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const t0 = await tables();
    const inviter = t0.invites.at(-1)?.inviter_id;
    const deviceOf = (rows, mine) => rows.filter((d) => (d.user_id === inviter) === mine && !d.revoked_at).map((d) => d.id);
    const [deviceA] = deviceOf(t0.devices, true);
    const [deviceB] = deviceOf(t0.devices, false);
    if (!inviter || !deviceA || !deviceB) throw new Error("the two phones' devices weren't found");
    const epochOf = (t) => Number(t.spaces.find((s) => s.status === "active")?.epoch ?? -1);

    // 43. Self-heal: B misses A's commit, then rejoins as itself.
    {
      quiet("xcrun", ["simctl", "terminate", B, BUNDLE]);
      const before = epochOf(await tables());
      step("43-update-keys-a", A, "testGoHome", { FLOW_SHOWING: "keys updated" }, { open: "ilov3u://open/world/me?lab=keys" });
      const committed = epochOf(await tables());
      const { dropped } = await post("/__test/drop-inbox", { deviceId: deviceB, kind: "commit" });
      results.push({ name: "43-commit-dropped", ok: committed === before + 1 && dropped >= 1, note: `epoch ${before} → ${committed} on the first phone's commit; ${dropped} commit dropped from the second phone's inbox` });
      const text = "after the gap ♡";
      step("43-chat-send-a", A, "testChatSend", { FLOW_TEXT: text }, { open: "ilov3u://open/world/chat" });
      const opened = Date.now();
      step("43-chat-sees-b", B, "testChatSees", { FLOW_TEXT: text }, { open: "ilov3u://open/world/chat" });
      const t1 = await tables();
      // The log's last column tells sessions apart (a hash of the token), not devices: the commit
      // table says which device made each commit.
      const rejoins = (t1.mls_commits ?? []).filter((c) => c.device_id === deviceB && Number(c.epoch) >= committed);
      const asked = seen(logSince(opened), / GET \/api\/mls\/space 200 /);
      const live = t1.devices.filter((d) => !d.revoked_at);
      results.push({
        name: "43-healed-as-the-same-device",
        ok: epochOf(t1) === committed + 1 && rejoins.length === 1 && live.some((d) => d.id === deviceB) && live.length === t0.devices.filter((d) => !d.revoked_at).length,
        note: `epoch ${committed} → ${epochOf(t1)} (the second phone's rejoin); ${rejoins.length} commit by the second phone's own device ${deviceB.slice(0, 8)}…; the group read ${asked}× since it opened; ${live.length} live devices, as before: no new device`,
      });
    }

    // 44. A report about a photo, opened by the owner's tool.
    {
      const photo = path.join(WORK, "flow-report-photo.jpg");
      quiet("sips", ["-s", "format", "jpeg", path.join(ROOT, "public", "app-icons", "original.png"), "--out", photo]);
      quiet("xcrun", ["simctl", "addmedia", B, photo]);
      step("44-photo-sent-b", B, "testSendPhoto", {}, { open: "ilov3u://open/world/chat" });
      step("44-photo-seen-a", A, "testSeesPhoto", {}, { open: "ilov3u://open/world/chat" });
      const reportedAt = Date.now();
      step("44-report-a", A, "testReportPhoto", {}, { open: "ilov3u://open/world/me/report" });
      const lines = logSince(reportedAt);
      const t2 = await tables();
      const row = t2.reports.at(-1);
      const files = (t2.report_files ?? []).filter((f) => f.report_id === row?.id);
      const out = path.join(WORK, "moderation");
      fs.rmSync(out, { recursive: true, force: true });
      fs.mkdirSync(out, { recursive: true });
      const fetched = row ? await post("/__test/moderation", { reportId: row.id, out }) : {};
      const { privateKeyFile } = await call("/__test/moderation-key");
      let read = "";
      let readOk = false;
      try {
        read = execFileSync(process.execPath, [path.join(ROOT, "scripts", "moderation", "read.mjs"), out, privateKeyFile], { encoding: "utf8" });
        readOk = true;
      } catch (error) {
        read = String(error.stdout ?? error.message);
      }
      fs.writeFileSync(path.join(SHOTS, "44-moderation-read.txt"), read.replace(/\{"at".*$/gm, "{…the item's content…}"));
      results.push({
        name: "44-report-uploaded",
        ok: Boolean(row) && row.reporter_id === inviter && files.length === 2 && seen(lines, / POST \/api\/reports\/files 201 /) === 2 && seen(lines, / POST \/api\/reports 201 /) === 1,
        note: `${files.length} report files (the photo and its thumbnail, sealed again on the phone), uploaded to reports/<id>; the report names them`,
      });
      const matches = (read.match(/MATCHES the sender's file/g) ?? []).length;
      results.push({
        name: "44-moderation-tool-opens-it",
        ok: readOk && fetched.files === 2 && /: VERIFIED/.test(read) && matches === 2,
        note: `fetched ${fetched.files ?? 0} files; read.mjs: ${/: VERIFIED/.test(read) ? "the item VERIFIED" : "the item not verified"}, ${matches} files MATCH the sender's (the output, content elided: ${path.join(SHOTS, "44-moderation-read.txt")})`,
      });
      fs.rmSync(out, { recursive: true, force: true });
    }
  } else if (FIXES) {
    const seen = (lines, pattern) => lines.filter((l) => pattern.test(l)).length;
    const line = (output, tag) => output.match(new RegExp(`${tag} (.+)`))?.[1]?.trim() ?? null;
    const tables = async () => (await call("/__test/dump")).tables;
    const between = (from, to) => logSince(from).filter((l) => Date.parse(l.split(" ")[0]) <= to + 500);
    const who = (l) => l.split(" ").pop();
    const fixture = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts", "fixtures", "giphy-search.json"), "utf8"));
    const gifs = (fixture.data ?? fixture).map((g) => g.title);
    const [gifA, gifB] = ["cute cat", "sleepy"].map((t) => (gifs.includes(t) ? t : null));
    if (!gifA || !gifB) throw new Error(`the GIF fixture changed: ${gifs.slice(0, 8).join(", ")}`);
    // What must never reach the server: a GIF's address, its picture or its words, the check-ins',
    // the locations' and the birthday's fields (quoted keys: no ciphertext or timestamp holds them).
    const WORDS = ["giphy.com", "data:image/gif", "R0lGOD", gifA, gifB, '"gif"', '"mood"', '"energy"', '"feeling"', '"lat"', '"lon"', '"km"', '"birthday"', "birthdays", "public_profile"];

    // 38. A GIF each way, as sealed media.
    const gifEachWay = async (from, to, fromSim, toSim, title, n) => {
      const sent = Date.now();
      step(`38-gif-${from}`, fromSim, "testSendGif", { FLOW_GIF: title }, { open: "ilov3u://open/world/chat" });
      const sentAt = Date.now();
      const sender = between(sent, sentAt);
      const searchers = new Set(sender.filter((l) => / POST \/api\/me\/gifs 200 /.test(l)).map(who));
      step(`38-gif-seen-${to}`, toSim, "testSeesGif", { FLOW_GIF: title }, { open: "ilov3u://open/world/chat" });
      // The receiving phone may already have it before its own step (its chat catches up every 4 s
      // while it's open): everything since the send, from any session but the sender's.
      const receiver = between(sent, Date.now()).filter((l) => !searchers.has(who(l)));
      // A file's five-minute link (GET /api/media/<object id>; "local" is the development store's own download).
      const links = receiver.filter((l) => / GET \/api\/media\/(?!local )[A-Za-z0-9_-]{16,} 200 /.test(l));
      // A GIF request of the receiver's (a CORS preflight carries no session: the sender's search).
      const asked = receiver.filter((l) => /\/api\/me\/gifs/.test(l) && !/ OPTIONS /.test(l));
      const { media_objects: objects = [] } = await tables();
      const claimed = objects.filter((o) => o.item_id);
      results.push({
        name: `38-gif-sealed-${from}-to-${to}`,
        ok: searchers.size === 1 && seen(sender, / POST \/api\/media 200 /) >= 1 && links.length >= 1 && asked.length === 0 && claimed.length >= n,
        note: `${from} searched (${searchers.size} session), uploaded ${seen(sender, / POST \/api\/media 200 /)} sealed file(s); ${to} fetched ${links.length} file link(s) from its own session and asked for GIFs ${asked.length} times; ${claimed.length} claimed objects`,
      });
    };
    await gifEachWay("a", "b", A, B, gifA, 1);
    await gifEachWay("b", "a", B, A, gifB, 2);

    // 39. The little drawer on both phones.
    step("39-drawer-a", A, "testOpenDrawer", { FLOW_SHOWING: "it’s in your sticker book" }, { open: "ilov3u://open/world/me" });
    step("39-drawer-b", B, "testOpenDrawer", { FLOW_SHOWING: "it’s in your sticker book" }, { open: "ilov3u://open/world/me" });
    {
      const { drawers = [], days = [], kv = [] } = await tables();
      const raw = kv.find((r) => r.key === "stickers")?.value ?? [];
      const book = typeof raw === "string" ? JSON.parse(raw) : raw;
      const today = drawers.map((r) => String(r.day).slice(0, 10));
      const columns = [...new Set([...drawers, ...days].flatMap((r) => Object.keys(r)))].sort();
      results.push({
        name: "39-drawer-each-day-only",
        ok: drawers.length === 2 && new Set(drawers.map((r) => r.user_id)).size === 2 && !columns.some((c) => /_at$/.test(c)) && today.every((d) => book.some((e) => e.day === d && !e.game)),
        note: `${drawers.length} drawer rows, ${days.length} day rows, columns ${columns.join(", ")}; the book has ${book.length} sticker(s), today's among them`,
      });
    }

    // 40. Distance on for both, seen without reopening; then off on A.
    const [la1, lo1] = PLACES.a.map((d) => (d * Math.PI) / 180);
    const [la2, lo2] = PLACES.b.map((d) => (d * Math.PI) / 180);
    const km = 2 * 6371.0088 * Math.asin(Math.sqrt(Math.sin((la2 - la1) / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin((lo2 - lo1) / 2) ** 2));
    const far = [roundDistance(km).text, roundDistance(km, { miles: true }).text].join("|");
    step("40-distance-on-a", A, "testDistanceOn", { FLOW_SHOWING: "distance shows once they turn it on too" }, { open: "ilov3u://open/world/me" });
    step("40-distance-on-b", B, "testDistanceOn", { FLOW_SHOWING: "finding where you both are" }, { open: "ilov3u://open/world/me" });
    const updatedA = line(step("40-me-updates-a", A, "testMeTabUpdates", { FLOW_SHOWING: far }), "FLOW-ME-UPDATED");
    const updatedB = line(step("40-me-updates-b", B, "testMeTabUpdates", { FLOW_SHOWING: far }), "FLOW-ME-UPDATED");
    results.push({ name: "40-me-tab-updates-without-reopening", ok: Boolean(updatedA && updatedB), note: `“${far.replace("|", "” or “")}” on A (within ${updatedA} of looking) and on B (within ${updatedB}), neither reopened after the other turned it on` });
    const off = Date.now();
    step("40-distance-off-a", A, "testDistanceOff", { FLOW_SHOWING: "they’d like to see how far apart you are" });
    const offB = line(step("40-off-seen-b", B, "testMeTabUpdates", { FLOW_SHOWING: "distance shows once they turn it on too" }), "FLOW-ME-UPDATED");
    {
      const { locations = [] } = await tables();
      const forgot = seen(logSince(off), / DELETE \/api\/items\/locations 200 /);
      results.push({
        name: "40-distance-off",
        ok: forgot === 1 && locations.length === 1 && Boolean(offB),
        note: `A forgot its rows (${forgot} DELETE); ${locations.length} row left (B's); B's card said so after ${offB} without reopening`,
      });
    }

    // 41. Two check-ins from the Shortcut; the app shows one and deletes the older.
    step("41-away-a", A, "testGoHome", { FLOW_SHOWING: "until we meet" }, { open: "ilov3u://open/world/me" });
    const shortcut = Date.now();
    const said = [1, 2].map((n) => line(step(`41-shortcut-a-${n}`, A, "testShortcutCheckIn"), "FLOW-SHORTCUT"));
    const saves = seen(between(shortcut, Date.now()), / PUT \/api\/items\/[0-9a-f-]{36} 200 /);
    const opened = Date.now();
    step("41-shows-one-a", A, "testMeTabUpdates", { FLOW_SHOWING: "cloud · feeling it out" }, { open: "ilov3u://open/world/me" });
    step("41-partner-sees-b", B, "testMeTabUpdates", { FLOW_SHOWING: "feeling it out · cloud" });
    {
      const deletes = logSince(opened).filter((l) => / DELETE \/api\/items\/[0-9a-f-]{36} 200 /.test(l));
      results.push({
        name: "41-shortcut-check-ins-tidied",
        ok: said.every((s) => s?.startsWith("Checked_in")) && saves >= 2 && deletes.length === 1,
        note: `Shortcut said ${said.map((s) => `“${s?.replaceAll("_", " ")}”`).join(", ")}; ${saves} item saves; opening the app deleted ${deletes.length} superseded mood item; both Me tabs show cloud`,
      });
    }

    // 42. Nothing plain reached the server.
    {
      const pushes = (await allPushes()).filter((p) => p.payload?.ilov3u);
      const dump = JSON.stringify(await call("/__test/dump"));
      const live = JSON.stringify((await call("/__test/live")).published);
      const log = fs.existsSync(serverLog) ? fs.readFileSync(serverLog, "utf8") : "";
      const where = (text) => WORDS.filter((w) => text.includes(w));
      const hits = { pushes: where(JSON.stringify(pushes)), live: where(live), log: where(log), tables: where(dump) };
      const any = Object.values(hits).flat();
      const wordy = pushes.filter((p) => p.payload.aps?.alert?.body !== "something new ♡");
      results.push({
        name: "42-nothing-plain-on-the-server",
        ok: any.length === 0 && wordy.length === 0 && dump.includes("sealed_items"),
        note: any.length || wordy.length ? JSON.stringify({ ...hits, wordy: wordy.length }) : `${pushes.length} pushes, the live channel, ${log.split("\n").length} log lines and every table: none of ${WORDS.length} words`,
      });
    }
  } else if (DAYS) {
    const seen = (lines, pattern) => lines.filter((l) => pattern.test(l)).length;
    const line = (output, tag) => output.match(new RegExp(`${tag} (.+)`))?.[1]?.trim() ?? null;
    const tables = async () => (await call("/__test/dump")).tables;
    // London to Paris on a great circle, rounded as the app rounds it (shared/distance.js): 50s above
    // 100 km. Approximate locations move each end by a little, never across a step.
    const [la1, lo1] = PLACES.a.map((d) => (d * Math.PI) / 180);
    const [la2, lo2] = PLACES.b.map((d) => (d * Math.PI) / 180);
    const km = 2 * 6371.0088 * Math.asin(Math.sqrt(Math.sin((la2 - la1) / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin((lo2 - lo1) / 2) ** 2));
    const expected = [roundDistance(km).text, roundDistance(km, { miles: true }).text];
    // What must never reach the server: the check-ins' and the locations' fields, as the phone writes
    // them (quoted keys: no ciphertext or timestamp can hold them by chance, and the app-written day
    // bundle has none of them).
    const WORDS = ['"feeling"', '"energy"', '"mood"', '"presentation"', '"lat"', '"lon"', '"accuracy"', '"km"'];

    // 32. The first phone turns distance on: iOS asks, the card waits for the partner.
    const first = step("32-distance-on-a", A, "testDistanceOn", { FLOW_SHOWING: "distance shows once they turn it on too" }, { open: "ilov3u://open/world/me" });
    const asked = line(first, "FLOW-LOCATION-ASKED");
    results.push({ name: "32-asked-while-using-only", ok: Boolean(asked?.includes("roughly how far apart")), note: asked ? `iOS asked: ${asked.slice(0, 220)}` : "iOS didn't ask" });
    {
      const rows = (await tables()).locations ?? [];
      results.push({ name: "32-nothing-shared-yet", ok: rows.length === 0, note: `${rows.length} location rows while only one has it on` });
    }

    // 33. The second phone turns it on and shares where it is; the first hasn't heard yet.
    // 34. Each phone opened again (sent Home, then its link: the app syncs as it comes back, and with
    // both on, the first shares too): both see how far apart. The throwaway server gives the phones no
    // live connection, so coming back to the app is what tells it; locations refresh on opening anyway.
    const shared = Date.now();
    step("33-distance-on-b", B, "testDistanceOn", { FLOW_SHOWING: "finding where you both are" }, { open: "ilov3u://open/world/me" });
    step("34-away-a", A, "testGoHome", { FLOW_SHOWING: "until we meet" });
    const onA = line(step("34-distance-sees-a", A, "testDistanceSees", {}, { open: "ilov3u://open/world/me" }), "FLOW-DISTANCE")?.replaceAll("_", " ");
    step("34-away-b", B, "testGoHome", { FLOW_SHOWING: "until we meet" });
    const onB = line(step("34-distance-sees-b", B, "testDistanceSees", {}, { open: "ilov3u://open/world/me" }), "FLOW-DISTANCE")?.replaceAll("_", " ");
    results.push({ name: "34-both-see-about-n", ok: Boolean(onA && onB && onA === onB && expected.includes(onA)), note: `A: ${onA ?? "nothing"}; B: ${onB ?? "nothing"} (great circle ${km.toFixed(1)} km: ${expected.join(" or ")})` });
    {
      const { locations = [], sealed_items: items = [] } = await tables();
      const devices = new Set(locations.map((r) => r.device_id));
      const columns = Object.keys(locations[0] ?? {}).sort();
      const puts = seen(logSince(shared), / PUT \/api\/items\/locations 200 /);
      results.push({
        name: "34-one-sealed-row-per-device",
        ok: locations.length === 2 && devices.size === 2 && !items.some((r) => String(r.id).startsWith("loc-")) && !columns.some((c) => /lat|lon|km|key/.test(c)),
        note: `${locations.length} rows (${devices.size} devices) after ${puts} uploads; columns ${columns.join(", ")}; no location among the items`,
      });
    }

    // 35. A check-in each way, each in that person's own day.
    const checked = Date.now();
    step("35-check-in-a", A, "testCheckIn", { FLOW_MOOD: "Rose", FLOW_FEELING: "Happy" }, { open: "ilov3u://open/world?quick=status" });
    step("35-away-b", B, "testGoHome", { FLOW_SHOWING: "until we meet" }, { open: "ilov3u://open/world/me" });
    step("35-check-in-seen-b", B, "testSeesPartnerCheckIn", { FLOW_SHOWING: "they’re happy · rose" }, { open: "ilov3u://open/world/me" });
    step("35-check-in-b", B, "testCheckIn", { FLOW_MOOD: "Night", FLOW_FEELING: "Content" }, { open: "ilov3u://open/world?quick=status" });
    step("35-away-a", A, "testGoHome", { FLOW_SHOWING: "until we meet" }, { open: "ilov3u://open/world/me" });
    step("35-check-in-seen-a", A, "testSeesPartnerCheckIn", { FLOW_SHOWING: "they’re content · night" }, { open: "ilov3u://open/world/me" });
    {
      const lines = logSince(checked);
      const { moods, person_state: state } = await tables();
      results.push({
        name: "35-check-ins-are-sealed-items",
        ok: seen(lines, / PUT \/api\/items\/[0-9a-f-]{36} 200 /) >= 2 && seen(lines, / \/api\/me\/(mood|address|prefs)\b/) === 0 && moods === undefined && state === undefined,
        note: `${seen(lines, / PUT \/api\/items\/[0-9a-f-]{36} 200 /)} item saves; no /me/mood, /me/address or /me/prefs; no moods or person_state table`,
      });
    }

    // 36. The little drawer, once a day for each.
    const drawn = Date.now();
    const keepsake = line(step("36-drawer-a", A, "testOpenDrawer", { FLOW_SHOWING: "it’s in your sticker book" }, { open: "ilov3u://open/world/me" }), "FLOW-DRAWER-BEFORE");
    const again = line(step("36-drawer-again-a", A, "testOpenDrawer", { FLOW_SHOWING: "opened today" }, { open: "ilov3u://open/world/me" }), "FLOW-DRAWER-BEFORE");
    step("36-drawer-b", B, "testOpenDrawer", { FLOW_SHOWING: "it’s in your sticker book" }, { open: "ilov3u://open/world/me" });
    {
      const opens = logSince(drawn).filter((l) => / POST \/api\/me\/drawer 200 /.test(l));
      const { drawers = [] } = await tables();
      const people = new Set(drawers.map((r) => r.user_id));
      results.push({
        name: "36-drawer-once-a-day-each",
        ok: Boolean(keepsake?.startsWith("psst") && again?.startsWith("opened_today")) && opens.length === 2 && new Set(opens.map((l) => l.split(" ").pop())).size === 2 && drawers.length === 2 && people.size === 2,
        note: `first visit “${keepsake?.replaceAll("_", " ")}”, second “${again?.replaceAll("_", " ")}”; ${opens.length} opens from ${new Set(opens.map((l) => l.split(" ").pop())).size} sessions; ${drawers.length} drawer rows for ${people.size} people`,
      });
    }

    // 37. Nothing plain reached the server: pushes, the live channel, its log, any table.
    {
      const pushes = (await allPushes()).filter((p) => p.payload?.ilov3u);
      const dump = JSON.stringify(await call("/__test/dump"));
      const live = JSON.stringify((await call("/__test/live")).published);
      const log = fs.existsSync(serverLog) ? fs.readFileSync(serverLog, "utf8") : "";
      const where = (text) => WORDS.filter((w) => text.includes(w));
      const hits = { pushes: where(JSON.stringify(pushes)), live: where(live), log: where(log), tables: where(dump) };
      const any = Object.values(hits).flat();
      const wordy = pushes.filter((p) => p.payload.aps?.alert?.body !== "something new ♡");
      results.push({
        name: "37-nothing-plain-on-the-server",
        ok: any.length === 0 && wordy.length === 0 && dump.includes("sealed_items"),
        note: any.length || wordy.length ? JSON.stringify({ ...hits, wordy: wordy.length }) : `${pushes.length} pushes, the live channel, ${log.split("\n").length} log lines and every table: none of ${WORDS.length} fields`,
      });
    }
  } else if (SHRINE) {
    const seen = (lines, pattern) => lines.filter((l) => pattern.test(l)).length;
    const fallback = "something new ♡";
    const bio = "two little moons since the spring";
    const note = "see you friday";
    const reaction = "🥹";
    const song = process.env.ILOV3U_FLOW_SONG || null;
    const hello = "the shrine looks so good";
    // What must never reach the server: the shrine's words and choices, the looks', the song's link.
    const WORDS = [bio, note, "two little moons", "instant photo", "polaroid", "sky dots", "\"dots\"", "paper notes", "pixel retro", "music.apple.com", hello, "shrine_hero", "shrine_bio", "shrine_notice"];
    const pushesSince = async (t) => (await allPushes()).filter((p) => p.at >= t && p.payload?.ilov3u);
    // The pushes made since `t`, once they've stopped coming (up to 30 s).
    const settled = async (t) => {
      let last = -1;
      let list = [];
      for (const deadline = Date.now() + 30_000; Date.now() < deadline; pause(3000)) {
        list = await pushesSince(t);
        if (list.length === last) break;
        last = list.length;
      }
      return list;
    };

    // 26. The first phone decorates the shrine.
    const photo = path.join(WORK, "flow-photo.jpg");
    quiet("sips", ["-s", "format", "jpeg", path.join(ROOT, "public", "app-icons", "original.png"), "--out", photo]);
    quiet("xcrun", ["simctl", "addmedia", A, photo]);
    const decorated = Date.now();
    step("26-decorate-a", A, "testDecorateShrine", { FLOW_TEXT: bio, FLOW_FRAME: "instant photo", FLOW_BACKGROUND: "sky dots", FLOW_PIN: note }, { open: "ilov3u://open/world" });
    {
      const lines = logSince(decorated);
      const items = seen(lines, / PUT \/api\/items\/[0-9a-f-]{36} 200 /);
      const pushes = await settled(decorated);
      const wordy = pushes.filter((p) => p.payload.aps?.alert?.body !== fallback || WORDS.some((w) => JSON.stringify(p.payload).includes(w)));
      // Four changes (photo, look, bio, pin): four parts, the photo's file item and four notices;
      // only the notices push.
      results.push({ name: "26-only-the-notices-push", ok: items >= 9 && pushes.length === 4 && wordy.length === 0, note: `${items} items sealed and uploaded, ${seen(lines, / POST \/api\/media 200 /)} file; ${pushes.length} pushes (the notices), ${wordy.length} with words` });
      if (pushes[0]) handOver(B, pushes.at(-1), "26-notice-push-on-b");
    }

    // 27. The second phone sees the shrine and reacts; 28. the first sees the reaction.
    step("27-shrine-on-b", B, "testShrineSees", { FLOW_TEXT: bio, FLOW_PIN: note, FLOW_PARTNER: "Robin", FLOW_REACT: reaction }, { open: "ilov3u://open/world" });
    const reacted = Date.now();
    step("28-reaction-on-a", A, "testShrineSeesReaction", { FLOW_REACT: reaction }, { open: "ilov3u://open/world" });
    {
      const pushes = await settled(reacted - 15_000);
      results.push({ name: "28-a-reaction-pushes-nothing", ok: pushes.length === 0, note: `${pushes.length} pushes for the reaction (reactions are quiet)` });
    }

    // 29. Each their own chat look, after a message each way.
    step("29-chat-send-a", A, "testChatSend", { FLOW_TEXT: hello }, { open: "ilov3u://open/world/chat" });
    step("29-chat-sees-b", B, "testChatSees", { FLOW_TEXT: hello }, { open: "ilov3u://open/world/chat" });
    step("29-chat-send-b", B, "testChatSend", { FLOW_TEXT: "ours ♡" });
    step("29-chat-sees-a", A, "testChatSees", { FLOW_TEXT: "ours ♡" });
    const looked = Date.now();
    step("29-look-a", A, "testPickChatLook", { FLOW_THEME: "cream", FLOW_BUBBLE: "paper notes" });
    step("29-look-b", B, "testPickChatLook", { FLOW_THEME: "dark", FLOW_BUBBLE: "pixel retro" });
    // The first phone after the second picked: still its own (the screenshot).
    step("29-own-look-still-a", A, "testChatSees", { FLOW_TEXT: "ours ♡" }, { open: "ilov3u://open/world/chat" });
    {
      const lines = logSince(looked);
      const pushes = await settled(looked);
      const events = (await call("/__test/live")).published.filter((e) => e.at >= looked);
      results.push({
        name: "29-looks-are-items",
        ok: seen(lines, / PUT \/api\/items\/[0-9a-f-]{36} 200 /) >= 2 && pushes.length === 0 && !events.some((e) => e.name === "look"),
        note: `${seen(lines, / PUT \/api\/items\/[0-9a-f-]{36} 200 /)} item saves, ${pushes.length} pushes, ${events.length} said live (${[...new Set(events.map((e) => e.name))].join(", ") || "nothing"})`,
      });
    }

    // 30. A song link's preview.
    if (song) {
      const added = found(step("30-song-a", A, "testAddSongLink", { FLOW_SONG: song }, { open: "ilov3u://open/world" }), "FLOW-SONG-ADDED");
      results.push({ name: "30-song-looked-up-on-the-phone", ok: Boolean(added), note: added?.replaceAll("_", " ") ?? "no song" });
      const playing = found(step("30-song-plays-b", B, "testPlaySong", {}, { open: "ilov3u://open/world" }), "FLOW-SONG-PLAYING");
      results.push({ name: "30-preview-plays", ok: playing === "preview", note: playing ? "the 30-second preview played on the second phone" : "not playing" });
    } else {
      results.push({ name: "30-song", ok: true, skipped: true, note: "skipped: no ILOV3U_FLOW_SONG" });
    }

    // 31. Nothing plain reached the server: pushes, the live channel, its log, any table.
    {
      const pushes = (await allPushes()).filter((p) => p.payload?.ilov3u);
      const dump = JSON.stringify(await call("/__test/dump"));
      const live = JSON.stringify((await call("/__test/live")).published);
      const log = fs.existsSync(serverLog) ? fs.readFileSync(serverLog, "utf8") : "";
      const where = (text) => WORDS.filter((w) => text.includes(w));
      const hits = { pushes: where(JSON.stringify(pushes)), live: where(live), log: where(log), tables: where(dump) };
      const any = Object.values(hits).flat();
      results.push({ name: "31-nothing-plain-on-the-server", ok: any.length === 0 && dump.includes("sealed_items"), note: any.length ? JSON.stringify(hits) : `${pushes.length} pushes, the live channel, ${log.split("\n").length} log lines and every table: none of ${WORDS.length} words or links` });
    }
  } else if (CHAT) {
    const since = (t) => logSince(t);
    const seen = (lines, pattern) => lines.filter((l) => pattern.test(l)).length;
    const said = async () => (await call("/__test/live")).published;
    const hello = { FLOW_TEXT: "meet me by the little bridge at six" };
    const back = { FLOW_TEXT: "on my way, bring the umbrella" };
    const WORDS = ["bridge", "umbrella", "pancake", "awake", "Robin", "Sam"];

    // 21. A message each way, typed for a few seconds first.
    step("21-chat-send-a", A, "testChatSend", hello, { open: "ilov3u://open/world/chat" });
    step("21-chat-sees-b", B, "testChatSees", hello, { open: "ilov3u://open/world/chat" });
    step("21-chat-send-b", B, "testChatSend", back);
    step("21-chat-sees-a", A, "testChatSees", back);
    {
      const events = await said();
      const typing = events.filter((e) => e.name === "typing");
      const channels = [...new Set(events.map((e) => e.channel))];
      const speakers = new Set(typing.filter((e) => !e.data?.stop).map((e) => e.data?.from));
      const wordy = events.filter((e) => WORDS.some((w) => JSON.stringify(e).includes(w)));
      results.push({
        name: "21-typing-on-the-space-channel",
        ok: channels.length === 1 && /^space:[0-9a-f-]{36}$/.test(channels[0]) && speakers.size === 2 && [...speakers].every((id) => ID.test(id ?? "")) && wordy.length === 0,
        note: `${events.length} said on ${channels.join(", ").replace(ID, ":id")}: ${typing.length} typing from ${speakers.size} people, ${events.filter((e) => e.name === "sync").length} sync; ${wordy.length} with words`,
      });
    }

    // 22. A photo to see once: one of the app's own pictures, put in the first phone's library.
    const photo = path.join(WORK, "flow-photo.jpg");
    quiet("sips", ["-s", "format", "jpeg", path.join(ROOT, "public", "app-icons", "original.png"), "--out", photo]);
    quiet("xcrun", ["simctl", "addmedia", A, photo]);
    const onceAt = Date.now();
    step("22-once-sent-a", A, "testSendOncePhoto", {}, { open: "ilov3u://open/world/chat" });
    const up = since(onceAt);
    results.push({ name: "22-once-sealed-and-uploaded", ok: seen(up, / POST \/api\/media 200 /) >= 1 && seen(up, / PUT \/api\/items\/[0-9a-f-]{36} 200 /) >= 1, note: `${seen(up, / POST \/api\/media 200 /)} objects made, ${seen(up, / PUT \/api\/items\/[0-9a-f-]{36} 200 /)} items` });
    const openAt = Date.now();
    step("22-once-opened-b", B, "testOpenOncePhoto", {}, { open: "ilov3u://open/world/chat" });
    const viewed = seen(since(openAt), / POST \/api\/items\/[0-9a-f-]{36}\/viewed 200 /);
    results.push({ name: "22-once-told-the-server", ok: viewed >= 1, note: `${viewed} "viewed" (the server takes its objects away)` });
    step("22-once-opened-on-a", A, "testChatSees", { FLOW_TEXT: "a view-once photo, opened" }, { open: "ilov3u://open/world/chat" });

    // 23. A signal of their own, both ways.
    const signal = { FLOW_SIGNAL: "pancake time" };
    step("23-name-signal-a", A, "testNameSignal", { ...signal, FLOW_PARTNER: "Sam" });
    step("23-sees-signal-b", B, "testChatSees", { FLOW_TEXT: "Robin sent you pancake time" });
    step("23-send-back-b", B, "testSendNamedSignal", { ...signal, FLOW_PARTNER: "Robin" });
    step("23-sees-signal-a", A, "testChatSees", { FLOW_TEXT: "Sam sent you pancake time" });

    // 24. The icon's badge, counted on the phone.
    step("24-away-b", B, "testGoHome", { FLOW_SHOWING: "privacy on this phone" }, { open: "ilov3u://open/world/me/you" });
    step("24-chat-send-a", A, "testChatSend", { FLOW_TEXT: "are you awake" });
    step("24-back-b", B, "testGoHome", { FLOW_SHOWING: "privacy on this phone", FLOW_STAY: "10" }, { open: "ilov3u://open/world/me/you" });
    const one = found(step("24-badge-b", B, "testBadge", { FLOW_BADGE: "1" }), "FLOW-BADGE");
    results.push({ name: "24-badge-one", ok: Boolean(one), note: `the icon says ${one?.replaceAll("_", " ") ?? "nothing"}` });
    step("24-reads-b", B, "testChatSees", { FLOW_TEXT: "are you awake" }, { open: "ilov3u://open/world/chat" });
    step("24-away-again-b", B, "testGoHome", { FLOW_SHOWING: "Message", FLOW_STAY: "8" });
    const none = found(step("24-badge-cleared-b", B, "testBadge", { FLOW_BADGE: "0" }), "FLOW-BADGE");
    results.push({ name: "24-badge-cleared", ok: Boolean(none), note: `the icon says ${none?.replaceAll("_", " ") ?? "nothing"}` });

    // No words in any push made in the run.
    const pushes = (await allPushes()).filter((p) => p.payload?.ilov3u);
    const wordy = pushes.filter((p) => p.payload?.aps?.alert?.body !== "something new ♡" || WORDS.some((w) => JSON.stringify(p.payload).includes(w)));
    results.push({ name: "25-no-words-in-pushes", ok: pushes.length > 0 && wordy.length === 0, note: `${pushes.length} pushes, ${wordy.length} with words` });
  } else if (PRIVACY) {
    // 19. A dated letter across time zones. The reader's zone: one a few hours from the Mac's
    // (the writer's) in which tomorrow, the day the writer picks, hasn't begun.
    const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const tomorrow = localDay(new Date(Date.now() + 86_400_000), here);
    const offset = (tz, at) => {
      const p = zonedParts(at, tz);
      return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(at.getTime() / 60_000) * 60_000;
    };
    const now = new Date();
    const zone = ["Pacific/Pago_Pago", "Pacific/Kiritimati", "Asia/Tokyo"].find(
      (tz) => Math.abs(offset(tz, now) - offset(here, now)) >= 3 * 3_600_000 && opensAtMidnight(tomorrow, tz).getTime() > Date.now() + 3_600_000,
    );
    if (!zone) throw new Error("19: no reader's zone to try from this Mac's");
    const expected = opensAtMidnight(tomorrow, zone);
    quiet("xcrun", ["simctl", "terminate", B, BUNDLE]);
    const moved = await call("/__test/tz", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tz: zone, quietHours: false }) });
    results.push({ name: "19-reader-moves", ok: moved.tz === zone && moved.quietHours === false, note: `the second phone's person now in ${zone}, quiet hours off` });
    // The writer's app started again, so its session carries the reader's zone.
    quiet("xcrun", ["simctl", "terminate", A, BUNDLE]);
    pause(2000);
    const letter = { FLOW_TITLE: "for when you wake up", FLOW_TEXT: "this one waited for your midnight, not mine." };
    const wrote = Date.now();
    step("19-dated-letter-a", A, "testWriteDatedLetter", letter, { open: "ilov3u://open/world/mail?compose=letter" });
    const letterId = idIn(logSince(wrote), / PUT \/api\/items\/[0-9a-f-]{36} 200 /);
    if (!letterId) throw new Error("19: the letter's upload isn't in the server's log");
    step("19-held-on-b", B, "testLetterHeld", letter, { open: `ilov3u://open/world/mail?item=${letterId}` });
    const due = await call("/__test/due", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ item: letterId }) });
    const was = due.was ? new Date(due.was) : null;
    const midnight = was ? zonedParts(was, zone) : null;
    results.push({
      name: "19-opens-at-the-readers-midnight",
      ok: Boolean(was) && was.getTime() === expected.getTime() && localDay(was, zone) === tomorrow && midnight.hour === 0 && midnight.minute === 0,
      note: was
        ? `visible_at ${was.toISOString()} = 00:00 on ${localDay(was, zone)} in ${zone}; the writer's own midnight would be ${was.getTime() === opensAtMidnight(tomorrow, here).getTime() ? "the same (wrong)" : "different"}, UTC midnight ${was.getTime() === Date.parse(`${tomorrow}T00:00:00Z`) ? "the same (wrong)" : "different"}`
        : "no visible_at",
    });
    const letterPush = await waitPush(letterId);
    results.push({ name: "19-pushed-on-its-day", ok: Boolean(letterPush) && letterPush.at >= Date.parse(due.visibleAt), note: letterPush ? pushNote(letterPush) : "no push within 30 s" });
    if (!letterPush) throw new Error("19: no push for the letter on its day");
    handOver(B, letterPush, "19-push-on-b");
    step("19-open-and-heart-b", B, "testOpenLetterAndHeart", letter, { open: `ilov3u://open/world/mail?item=${letterId}` });

    // 20. The app switcher's picture of the app: the newest one iOS took after `since`.
    const snapshots = (sim) => {
      const data = quiet("xcrun", ["simctl", "get_app_container", sim, BUNDLE, "data"]).trim();
      const dir = path.join(data, "Library", "SplashBoard", "Snapshots");
      if (!fs.existsSync(dir)) return [];
      return fs
        .readdirSync(dir, { recursive: true })
        .map((f) => path.join(dir, f))
        .filter((f) => f.endsWith(".ktx") && !f.split(path.sep).includes("downscaled"))
        .map((f) => ({ f, t: fs.statSync(f).mtimeMs }));
    };
    // Its most common colour and that colour's share of the picture (sips reads the KTX texture).
    const picture = (sim, since, name) => {
      let newest = null;
      for (const deadline = Date.now() + 20_000; !newest && Date.now() < deadline; pause(1000)) {
        newest = snapshots(sim).filter((x) => x.t >= since).sort((x, y) => y.t - x.t)[0]?.f ?? null;
      }
      if (!newest) return null;
      const file = path.join(SHOTS, `${name}-switcher.png`);
      const bmp = path.join(WORK, `${name}-switcher.bmp`);
      quiet("sips", ["-s", "format", "png", newest, "--out", file]);
      quiet("sips", ["-s", "format", "bmp", newest, "--out", bmp]);
      const b = fs.readFileSync(bmp);
      const start = b.readUInt32LE(10);
      const width = b.readInt32LE(18);
      const height = Math.abs(b.readInt32LE(22));
      const bytes = b.readUInt16LE(28) / 8;
      const row = Math.ceil((width * bytes) / 4) * 4;
      const counts = new Map();
      for (let y = 0; y < height; y += 1)
        for (let x = 0; x < width; x += 1) {
          const i = start + y * row + x * bytes;
          // Within a few levels: the texture is compressed.
          const key = ((b[i + 2] >> 3) << 16) | ((b[i + 1] >> 3) << 8) | (b[i] >> 3);
          counts.set(key, (counts.get(key) ?? 0) + 1);
        }
      fs.rmSync(bmp, { force: true });
      const [key, count] = [...counts].sort((x, y) => y[1] - x[1])[0];
      const colour = [(key >> 16) << 3, ((key >> 8) & 255) << 3, (key & 255) << 3];
      return { file, share: count / (width * height), colour };
    };
    // The cover (ios/App/App/ChatPlugin.swift coverColor): rgb(232, 219, 242), whole.
    const COVER = [232, 219, 242];
    // (Within a little: the picture is a compressed texture, perhaps in the display's colour space.)
    const isCover = (p) => p.share >= 0.9 && p.colour.every((c, i) => Math.abs(c - COVER[i]) <= 16);
    const describe = (p) => (p ? `${Math.round(p.share * 100)}% of it rgb(${p.colour.join(", ")})` : "no picture");
    const away = (name, sim, showing, open) => {
      const since = Date.now();
      step(name, sim, "testGoHome", { FLOW_SHOWING: showing }, { open });
      return picture(sim, since, name);
    };

    const plain = away("20-switcher-plain-a", A, "privacy on this phone", "ilov3u://open/world/me/you");
    results.push({ name: "20-switcher-plain-a", ok: Boolean(plain) && !isCover(plain), file: plain?.file, note: `the control, nothing on: ${describe(plain)}` });
    step("20-app-lock-on-a", A, "testSwitchOn", { FLOW_SWITCH: "lock with Face ID" }, { open: "ilov3u://open/world/me/you" });
    const locked = away("20-switcher-locked-a", A, "privacy on this phone|ilov3u is locked", null);
    results.push({ name: "20-switcher-covered-a", ok: Boolean(locked) && isCover(locked), file: locked?.file, note: `the app lock on: ${describe(locked)}` });
    step("20-unlocks-a", A, "testUnlocks", { FLOW_SHOWING: "privacy on this phone" }, { open: "ilov3u://open/world/me/you", faceId: true });
    step("20-locked-notifications-on-b", B, "testSwitchOn", { FLOW_SWITCH: "locked notifications" }, { open: "ilov3u://open/world/me/you" });
    const lockedB = away("20-switcher-locked-b", B, "privacy on this phone", null);
    results.push({ name: "20-switcher-covered-b", ok: Boolean(lockedB) && isCover(lockedB), file: lockedB?.file, note: `locked notifications on: ${describe(lockedB)}` });

    // No words in any push made in the run.
    const pushes = await allPushes();
    const words = [letter.FLOW_TITLE, letter.FLOW_TEXT, "Robin", "Sam"];
    const wordy = pushes.filter((p) => p.payload?.aps?.alert?.body !== "something new ♡" || words.some((word) => JSON.stringify(p.payload).includes(word)));
    results.push({ name: "21-no-words-in-pushes", ok: pushes.length > 0 && wordy.length === 0, note: `${pushes.length} pushes, ${wordy.length} with words` });
  } else if (MAIL) {
    const letter = { FLOW_TITLE: "for a slow sunday", FLOW_TEXT: "this one waited a day to reach you, and here it is." };
    const toB = { FLOW_TEXT: "drink some water and stretch a little" };
    const toA = { FLOW_TEXT: "a small note to say good morning" };

    // 10. A dated letter, held.
    const wrote = Date.now();
    step("10-dated-letter-a", A, "testWriteDatedLetter", letter, { open: "ilov3u://open/world/mail?compose=letter" });
    const letterId = idIn(logSince(wrote), / PUT \/api\/items\/[0-9a-f-]{36} 200 /);
    if (!letterId) throw new Error("10: the letter's upload isn't in the server's log");
    const early = await pushesFor(letterId);
    results.push({ name: "10-held-no-push", ok: early.length === 0, note: early.length ? "pushed before its day" : "no push before its day" });
    step("10-held-on-b", B, "testLetterHeld", letter, { open: `ilov3u://open/world/mail?item=${letterId}` });

    // 11. Its day comes; its push at that time; opened and hearted; the heart on the writer's phone.
    const due = await call("/__test/due", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ item: letterId }) });
    const dueAt = Date.parse(due.visibleAt);
    const letterPush = await waitPush(letterId);
    results.push({ name: "11-pushed-at-visible-at", ok: Boolean(letterPush) && letterPush.at >= dueAt, note: letterPush ? `${letterPush.at - dueAt} ms after its visible_at; ${pushNote(letterPush)}` : "no push within 30 s" });
    if (!letterPush) throw new Error("11: no push for the letter at its time");
    handOver(B, letterPush, "11-push-on-b");
    const read = Date.now();
    step("11-open-and-heart-b", B, "testOpenLetterAndHeart", letter, { open: `ilov3u://open/world/mail?item=${letterId}` });
    const marks = [...new Set(logSince(read).filter((l) => / PUT \/api\/items\/[0-9a-f-]{36} 200 /.test(l)).map((l) => l.match(ID)[0]))].filter((id) => id !== letterId);
    const markPushes = (await allPushes()).filter((p) => marks.includes(p.payload?.ilov3u?.item));
    results.push({ name: "11-marks-as-items", ok: marks.length >= 2 && markPushes.length === 0, note: `${marks.length} items (the opened mark and the heart), ${markPushes.length} pushes for them` });
    step("11-sees-heart-a", A, "testSeesReaction", letter, { open: `ilov3u://open/world/mail?letter=${letterId}` });

    // 12 and 13. The jar, each way.
    for (const [n, writer, owner, words] of [["12", A, B, toB], ["13", B, A, toA]]) {
      const [w, o] = writer === A ? ["a", "b"] : ["b", "a"];
      const filled = Date.now();
      step(`${n}-fill-jar-${w}`, writer, "testFillJar", words, { open: "ilov3u://open/world/mail?compose=jar" });
      const noteId = idIn(logSince(filled), / PUT \/api\/jars\/notes\/[0-9a-f-]{36} 200 /);
      if (!noteId) throw new Error(`${n}: the jar note isn't in the server's log`);
      const push = await waitPush(noteId);
      results.push({ name: `${n}-jar-pushed`, ok: Boolean(push), note: push ? pushNote(push) : "no push within 30 s" });
      if (!push) throw new Error(`${n}: no push for the jar note`);
      handOver(owner, push, `${n}-push-on-${o}`);
      const drew = Date.now();
      step(`${n}-pull-jar-${o}`, owner, "testPullJar", words, { open: `ilov3u://open/world/mail?item=${noteId}` });
      let pulled = null;
      for (const deadline = Date.now() + 20_000; !pulled && Date.now() < deadline; pause(1000)) pulled = logSince(drew).find((l) => l.includes(` POST /api/jars/pulls/${noteId} 200 `)) ?? null;
      results.push({ name: `${n}-draw-recorded`, ok: Boolean(pulled), note: pulled ? `first draw at ${pulled.split(" ")[0]}` : "no POST /api/jars/pulls within 20 s" });
    }

    // No words in any push made in the run.
    const pushes = await allPushes();
    const words = [letter.FLOW_TITLE, letter.FLOW_TEXT, toB.FLOW_TEXT, toA.FLOW_TEXT, "Robin", "Sam"];
    const wordy = pushes.filter((p) => p.payload?.aps?.alert?.body !== "something new ♡" || words.some((word) => JSON.stringify(p.payload).includes(word)));
    results.push({ name: "14-no-words-in-pushes", ok: pushes.length > 0 && wordy.length === 0, note: `${pushes.length} pushes, ${wordy.length} with words` });
  } else {
    step("05-leave-a", A, "testLeave", {}, { open: "ilov3u://open/world/me/space", faceId: true });
    step("05-closed-on-b", B, "testSeesClosed", {}, { open: "ilov3u://open/world/me/space" });
    step("06-ask-reopen-a", A, "testAskToReopen", {}, { open: "ilov3u://open/world/me/space" });
    step("06-accept-reopen-b", B, "testAcceptReopen", {}, { open: "ilov3u://open/world/me/space" });
    step("06-open-again-a", A, "testSpaceOpen", {}, { open: "ilov3u://open/world/me/space" });
    // Back in the new group: after the accept (the accepter's phone founds a new group with the
    // leaver's devices), the leaver's phone takes its welcome and sends its card through it. Read from
    // the server's log: the other session's inbox ack and message after the accept.
    {
      const deadline = Date.now() + 90_000;
      let rejoined = null;
      while (!rejoined && Date.now() < deadline) {
        const lines = fs.existsSync(serverLog) ? fs.readFileSync(serverLog, "utf8").trim().split("\n") : [];
        const at = lines.findIndex((l) => / POST \/api\/space\/reopen\/accept 200 /.test(l));
        if (at >= 0) {
          const accepter = lines[at].split(" ").pop();
          const after = lines.slice(at + 1).filter((l) => l.split(" ").pop() !== accepter);
          const ack = after.find((l) => / POST \/api\/mls\/inbox\/ack 200 /.test(l));
          const sent = after.find((l) => / POST \/api\/mls\/messages 200 /.test(l));
          if (ack && sent) rejoined = `welcome taken ${ack.split(" ")[0]}, card sent ${sent.split(" ")[0]}`;
        }
        if (!rejoined) pause(3000);
      }
      results.push({ name: "06-back-in-a", ok: Boolean(rejoined), note: rejoined ?? "the leaver's phone didn't join the new group within 90 s" });
      if (!rejoined) throw new Error("06-back-in-a failed: the leaver's phone didn't join the new group");
    }
    step("07-delete-b", B, "testDeleteAccount", {}, { open: "ilov3u://open/world/me/delete" });
    step("07-closed-on-a", A, "testSeesClosed", {}, { open: "ilov3u://open/world/me/space" });
  }
} catch (error) {
  failed = error;
} finally {
  server.stdin.end();
  server.kill("SIGTERM");
  // The release bundle back in the app's public/ folder.
  try {
    run("npx", ["cap", "copy", "ios"], { stdio: "ignore" });
  } catch {
    log("put the release bundle back by hand: npx cap copy ios");
  }
}

fs.writeFileSync(path.join(SHOTS, "results.json"), `${JSON.stringify({ at: new Date().toISOString(), phones: { A, B }, results, failed: failed?.message ?? null }, null, 2)}\n`);
for (const r of results) log(`${r.skipped ? "SKIP" : r.ok ? "ok  " : "FAIL"} ${r.name}${r.file ? `  ${r.file}` : ""}${r.note ? `  (${r.note})` : ""}${r.retried ? "  (retried once)" : ""}`);
if (failed) {
  console.error(`[flow] ${failed.message}`);
  process.exit(1);
}
const missed = results.filter((r) => !r.ok);
if (missed.length) {
  console.error(`[flow] checks failed: ${missed.map((r) => r.name).join(", ")}`);
  process.exit(1);
}
const skipped = results.filter((r) => r.skipped).length;
log(`all ${results.filter((r) => r.ok && !r.skipped).length} steps passed${skipped ? `, ${skipped} skipped` : ""}`);
