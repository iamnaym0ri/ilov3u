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
// ILOV3U_FLOW_GAMES=1 (phase 7a, the games' platform) runs steps 1–4, then:
//  55 four in a row to the end: the first phone challenges, then each phone drops in turn (seven
//     pieces) until four of the first phone's stand in column 1; both phones show how it ended, the
//     server holds the finished match, both got the game's sticker and one play is counted; every
//     push about it said only "your move";
//  56 a doodle round: the second phone picks the easy word, draws and sends; the doodle is a sealed
//     item the match names (no stroke in any table); the first phone guesses it from the letters;
//  57 hush with both here: the second phone opens it and waits for the first; the first sees the
//     second here, and the "here" events go over the space's one live channel; both hold ready,
//     and each lays down its card, lowest first: level 1 cleared.
// Phase 7b adds (ILOV3U_FLOW_GAMES=7b runs 1–4 and these, without 55–57):
//  59 a bouquet made in the first phone's bouquet maker and given; the second phone unwraps it
//     (the match holds only the sealed item's id and when it was opened; a sticker each);
//  60 a quiz round: one question and two answers written and answered; the server matched tags,
//     and no question or answer is in any table;
//  61 us, in pieces with a photo: one of the app's own pictures from the library, a caption, 3×3;
//     the second phone slides it back (no caption in any table);
//  62 the secret word to the end: the second phone sets "wisp" for the first, which plants "wish"
//     (3 in bloom, the bee on the first) and then finds it;
//  63 a whisper grid match to the end: six whispers, each pair planted and in bloom;
//  64 every push for a made thing said only "something new ♡" (58: the rest only "your move").
// Screenshots default to ~/ilov3u-agent/reports/p7b-shots.
//
// ILOV3U_FLOW_LOOK=1 (setup 2j, the colours of the v5 logo) runs steps 1–4, then:
//  65 a message each way in the chat and a note in the second phone's jar, so the screens have
//     something on them;
//  66 each screen opened by its link and photographed: home (the shrine) on both phones, the chat,
//     the jar, play, a game, Me, and a settings screen (notifications; the app's settings live in
//     Me). No words are read: the pictures are what's checked.
//  67 the chat's looks sheet by its link (?look=theme, bubbles, background, words): free and plus,
//     and the new handmade ones brought into view (&at=<key>);
//  68 home, the chat, the looks sheet, the jar and Us in the dark preview (?scheme=dark);
//  69 the chat header up close (#270): the header lab's samples (a short and a very long name,
//     streak 0 and 128, large text, a chosen look) in dark, then in light, then light again.
// Screenshots default to ~/ilov3u-agent/reports/p2j-shots.
//
// ILOV3U_FLOW_CHATRUN=1 (#268, #269, #270: the two-phone chat run) runs steps 1–4, then the chat
// both ways with neutral sample pictures (drawn here) and a sample video (ios/scripts/
// make-sample-video.swift) in the first phone's library:
//  70 the empty chat with its E2E card, light and dark;
//  71 albums of 1, 2, 3 (with a caption), 4, 5 and 10 from the first phone; 72 the second sees all;
//  73 the viewer on the 10: its counter, two swipes, a double-tap zoom, then a swipe down;
//  74 a heart and a reply on the caption; the first phone sees both;
//  75 the first phone deletes its 1-photo album: it folds away on both;
//  76 a spoiler album: one tap on the second phone shows all three;
//  77 a photo to see once, opened once; 78 an album mixed with the video;
//  79 a GIF each way (the development fixture); 80 a voice note (the Mac's microphone; soft);
//  81 a signal and its answer in kind; 82 a message edited, another deleted, both seen across;
//  83 pictures: the chat on both phones light and dark, the GIF box, the album lab's counts and its
//     viewer, the looks sheet's five tabs light and dark, the header lab, and Us light and dark;
//  84 each picks a look (a shared theme, their own bubbles): drawn both ways;
//  85 Us (us-profile v2): the first phone sets sad, 2 of 8 in its own half; the second sees it and
//     sends the comfort ("send i love you"), which the first sees in the chat (soft);
//  86 the second sets cosy, 6 of 8; the first sees it; 87 Us on both phones.
// Soft steps (80, and 85–86: new on two phones) are recorded and the run goes on. Screenshots default to
// ~/ilov3u-agent/reports/p2k-chat-run.
//
// It builds a development web bundle pointed at the throwaway server into the iOS project's
// public/ folder, and puts the release bundle back afterwards (npx cap copy ios). Development only.
//
//   npm run ios:flow
//   ILOV3U_FLOW_MAIL=1 npm run ios:flow
//   ILOV3U_FLOW_MEDIA=1 npm run ios:flow
//   ILOV3U_FLOW_PRIVACY=1 npm run ios:flow
//   ILOV3U_FLOW_CHAT=1 npm run ios:flow
//   ILOV3U_FLOW_DAYS=1 npm run ios:flow
//   ILOV3U_FLOW_FIXES=1 npm run ios:flow
//   ILOV3U_FLOW_PROD=1 npm run ios:flow
//   ILOV3U_FLOW_STORE=1 npm run ios:flow
//   ILOV3U_FLOW_FINAL=1 npm run ios:flow
//   ILOV3U_FLOW_6D=1 npm run ios:flow
//   ILOV3U_FLOW_GAMES=1 npm run ios:flow
//   ILOV3U_FLOW_LOOK=1 npm run ios:flow
//   ILOV3U_FLOW_CHATRUN=1 npm run ios:flow
//   ILOV3U_FLOW_US=1 npm run ios:flow
//   ILOV3U_FLOW_GATE=1 npm run ios:flow
//   ILOV3U_FLOW_PAUSE=1 npm run ios:flow
//   ILOV3U_FLOW_KEPT=1 npm run ios:flow
//   ILOV3U_FLOW_113=1 npm run ios:flow
//   ILOV3U_FLOW_SIMS=<udid-a>,<udid-b> npm run ios:flow
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { localDay, zonedParts } from "../shared/time.js";
import { opensAtMidnight } from "../shared/surprise.js";
import { roundDistance } from "../shared/distance.js";
import { PUSH_LINES } from "../server/content/pushLines.js";
import { encodePng } from "./lib/png.mjs";
import { noteBody, noteLine } from "../shared/feelings.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUSH = process.env.ILOV3U_FLOW_PUSH === "1";
const MAIL = process.env.ILOV3U_FLOW_MAIL === "1";
const MEDIA = process.env.ILOV3U_FLOW_MEDIA === "1";
const PRIVACY = process.env.ILOV3U_FLOW_PRIVACY === "1";
const CHAT = process.env.ILOV3U_FLOW_CHAT === "1";
const DAYS = process.env.ILOV3U_FLOW_DAYS === "1";
const FIXES = process.env.ILOV3U_FLOW_FIXES === "1";
const PROD = process.env.ILOV3U_FLOW_PROD === "1";
const STORE = process.env.ILOV3U_FLOW_STORE === "1";
const FINAL = process.env.ILOV3U_FLOW_FINAL === "1";
const QC6D = process.env.ILOV3U_FLOW_6D === "1";
// ILOV3U_FLOW_GAMES=7b runs 1–4 and phase 7b's steps only (59–64, and 58 for their turn pushes).
const GAMES = process.env.ILOV3U_FLOW_GAMES === "1" || process.env.ILOV3U_FLOW_GAMES === "7b";
const ONLY_7B = process.env.ILOV3U_FLOW_GAMES === "7b";
const LOOK = process.env.ILOV3U_FLOW_LOOK === "1";
// ILOV3U_FLOW_US=1 is the chat run's Us part alone (steps 1–4, the Us lab's states and Us light
// and dark, then 85–87), for Us changes without the whole chat run.
//
// ILOV3U_FLOW_FIX281=1 (#281: the fixes before build 3; #285: only what they touch) runs steps 1–4 with
// the server's live stand-in (ILOV3U_FAKE_LIVE=stream: the phones get a live channel, as with Ably), then:
//  88 the empty chat, light and dark (its lock centred over its title), and no streak at 0;
//  89 presence on two phones: each header says "active" while the other is in the app; each phone types
//     without sending while the other's header says "typing…" (the two run side by side), then
//     "active" again, both ways; the server's own record of who is here and what it said;
//  90 a message with a heart on it, both phones, light and dark;
//  92 a signal and its answer, and the signals open: the drawn pictures, light and dark; then the
//     streak (1: both sent today) and its bubble: opens, closes by itself, on a second tap, elsewhere;
//  93 the first phone sad; the second sees it and uses both buttons of their half's sheet (the comfort,
//     which arrives, and "message", which opens the chat); the first's chat sad, happy and grumpy,
//     light and dark;
//  94 each tab light and dark (a look only), then the labs: Us's sheets, the header with the streak's
//     bubble open, the album viewer, and the looks sheet's theme, background and privacy tabs.
// Screenshots default to ~/ilov3u-agent/reports/p2k-fix281/after.
//
// ILOV3U_FLOW_FIX289=1 (#289 B and D, build 4) is FIX281's 90, 93 and 94 (a message of the first
// phone's own in the chat, its chat in each tint, every tab and the labs), then:
//  95 a feeling note: the first phone turns lonely with a full battery; 60 s later it sends one sealed
//     note, and the second phone's push for it carries no words. No service extension runs for simctl
//     push on this iMac, so the second phone is then handed the push as its extension words it
//     (shared/feelings.js, the same words the core's golden cases check): its banner, light and dark;
//     then the widgets screen's mock (drawn signals) and the notifications settings, light and dark.
// ILOV3U_FLOW_SHRINE2=1 (#299 C, lists/69, 71, 72, 74, 75) runs steps 1–4, then each person's shrine,
// made by their partner:
//  40 the empty ones, light and dark: the second phone's own (nothing made for it yet) and the one
//     the first phone makes;
//  41 the first phone makes the second's: the portrait (a neutral sample picture) in its frame, the
//     name in the frame, the caption and its place, four pins about them; leaving the shrine sends
//     the session's one notice (one push, the neutral words);
//  42 a candle lit and an offering left: each pushes at once, the neutral words;
//  43 the second phone's own shrine as made: the name, caption and portrait (opened there), the
//     candle thanked and the offering accepted with a heart, a wish of its own (all quiet);
//  44 the first phone sees the thanks and ticks the wish off;
//  45 the sheet's pictures, light and dark: theirs, the candle ledge, the pinboard, one's own and its
//     board, and the editor. No push and nothing the server keeps holds the shrine's words.
// Screenshots default to ~/ilov3u-agent/reports/p2l-shrine.
// ILOV3U_FLOW_SHRINE_LOOK=1 (with SHRINE2; build 6's five small fixes): steps 1–4, the design (41)
// and only the top and the board, light and dark (no gestures, thanks or editor), to its own folder.
const SHRINE_LOOK = process.env.ILOV3U_FLOW_SHRINE_LOOK === "1";
// ILOV3U_FLOW_PROMISES=1 (lists/100 D, lists/110 section 3): the sign-in line in both states (the
// pages unpublished, then published) before anyone signs up, steps 1–4 as bun and mochi, then:
//  10–11 a photo deleted by its sender: gone from the chat, from both phones' opened files
//        (Library/Caches/Media) and its delivered notification from the other phone;
//  12–13 a reported photo removed by the operator (remove.mjs): gone on both phones, written down;
//  14    a warning (act.mjs): "a message from ilov3u" on the other phone, its push wordless;
//  15    a report from a message's own menu, the message already picked, then sent;
//  16    "your data": the phone's zip holds a photo;
//  17    the privacy policy and the terms, read in the app.
// Light and dark pictures of each, to ~/ilov3u-agent/reports/p2n-promises.
const PROMISES = process.env.ILOV3U_FLOW_PROMISES === "1";
// ILOV3U_FLOW_GATE=1 (#344 D, B1: settings without a space), on the first phone alone, the pages
// published: a new person's first step and its quiet links (20), the step's pages sheet (21), the
// sign-up carried on to the pairing screen and its "settings" link (22–23), the settings (24),
// privacy, terms & help (25), the Privacy Policy read in the app (26), then delete account (27–28):
// back at the sign-in, no account left on the server. Light and dark, to
// ~/ilov3u-agent/reports/p2n-gate. No pairing; the second phone stays idle.
// ILOV3U_FLOW_PAUSE=1 (#352: a suspension doesn't erase the phone) runs steps 1–4 as bun and mochi,
// then: a message both see (30); the second person suspended with act.mjs, nothing revoked: the
// phone shows our words after a launch, its device, session and store as they were, and its live
// connection ended (31); the first writes meanwhile, and no push goes to the paused phone (32);
// lifted: the same phone opens as the same device with its history, and the message sent meanwhile
// arrives (33); then suspend --erase: the phone is signed out in the pause's own words and its store
// and opened files are gone (34). Light and dark, to ~/ilov3u-agent/reports/p2n-pause.
// ILOV3U_FLOW_352=1 runs GATE, then PAUSE, in one build (to ~/ilov3u-agent/reports/p2n-352).
// ILOV3U_FLOW_113=1 (lists/113, #359 part 3) runs PAUSE's 1–4, 30 and 31, then: the paused phone's
// help & contact, which its words name, and "use another account": the sign-in under it with the
// real terms line, and the page pushed up under the clock (35, light: the sign-in has no dark look);
// the Privacy Policy's short version, its end and a list in section 2 (36–38); the Terms' numbered
// list in section 5 (39); the report's choices with one picked (40). 36–40 light and dark (opened
// with ?scheme=), to ~/ilov3u-agent/reports/p2o-113. It stops there (no 32–34).
// ILOV3U_FLOW_KEPT=1 (#354: someone else's ilov3u on this phone is asked about first), on the first
// phone alone: bun signs up (40); bun's session runs out, and after a launch the sign-in shows with
// bun's store kept (41); a new person signs in and is asked, light and dark (42); "go back": the
// sign-in again, no device row left on the new person's account, bun's store as it was (43);
// another new person signs in, is asked again and erases it: the age step, bun's store gone (44).
// To ~/ilov3u-agent/reports/p2n-kept. The second phone stays idle.
const KEPT = process.env.ILOV3U_FLOW_KEPT === "1";
const RUN352 = process.env.ILOV3U_FLOW_352 === "1";
const GATE = process.env.ILOV3U_FLOW_GATE === "1" || RUN352;
const RUN113 = process.env.ILOV3U_FLOW_113 === "1";
// ILOV3U_FLOW_OPENING=1 (lists/123): the new opening, recorded on the first phone (simctl io
// recordVideo; these launches alone are without --ui-test-still, so the real scenes play). Fresh
// install: the hero onto the sign-in, phone light and phone dark; two everyday scenes onto the sign-in;
// Reduce Motion's still version. Then 1–4 (sign up, pair), and: the first open after signing in (the
// hero) onto home; an everyday one onto home; someone who chose dark (the ground turns dark under the
// mark); a slow start (the server held, so home waits); the page loader in Play; the app lock (the
// opening holds under Face ID, then leaves). Videos to ~/ilov3u-agent/reports/p2p-opening; frames are
// cut from them afterwards.
const OPENING = process.env.ILOV3U_FLOW_OPENING === "1";
// lists/125: the first run as one journey. ILOV3U_FLOW_ONBOARD=motion (with ILOV3U_FLOW_STILL=0): the
// two phones sign up, invite, join by link, check the safety code and go into the app with the real
// motion, both screens recorded the whole way (frames of every hand-over are cut afterwards).
// ILOV3U_FLOW_ONBOARD=paths (the still mode): each side path once (under 18; quit halfway and come
// back; settings without a space; a wrong link; no connection; then the pairing; the safety code and a
// new recovery code in settings; a new phone with the recovery code typed by hand, a wrong one first;
// starting over; five devices; a browser on "/" and "/pair#…"; the keyboard, VoiceOver's order and the
// largest text on a small phone, ILOV3U_FLOW_SMALL). Shots to ~/ilov3u-agent/reports/p2q-onboarding.
const ONBOARD = process.env.ILOV3U_FLOW_ONBOARD || "";
// ILOV3U_FLOW_PLUS=1 (#408, #411: build 11), built with ILOV3U_PLUS_TEST=1 (plus on, the test store):
// on a fresh install the intro by tapping (opening, five pages, a swipe back, the sign-in; pages 3 and
// 4 in dark too), a relaunch without it, and an invite opened over it on the second phone going
// straight to the sign-in; then 1–4 as bun and mochi, and plus: the paywall from settings, the store's
// sheet cancelled (still the paywall), then bought: welcome to plus, a slide, the summary; the partner
// unlocked; restore purchases: welcome back. To ~/ilov3u-agent/reports/p2s-plus.
const PLUS = process.env.ILOV3U_FLOW_PLUS === "1";
// ILOV3U_FLOW_B12=1 (#409, #413, #417: build 12): 1–4 as bun and mochi, then notes & letters as the
// source app's design in ilov3u's look: a letter written and sealed on the first phone, its envelope
// and the open letter on the second; a note in the second phone's jar, drawn there; that page in dark;
// then a couple-made emoji drawn and named on the first phone, sent, seen on the second and used as
// its reaction. To ~/ilov3u-agent/reports/p2t-build12.
const B12 = process.env.ILOV3U_FLOW_B12 === "1";
// ILOV3U_FLOW_B14=1 (lists/142, request 445: build 14): the first phone signs up as seat a (bun) and
// makes an invite; the second, a fresh install, comes in by "i have an invite" (the sign-in, 18 or
// over in one tap, the join screen), joins, and both see the safety code; "finish setting up" on the
// second; the shrine's candle timed on the first (visible / confirmed); an emoji drawn; Us; then the
// first signs out and in again as seat a, lands in the same space, and a message still reaches the
// second. To ~/ilov3u-agent/reports/p2v-build14.
const B14 = process.env.ILOV3U_FLOW_B14 === "1";
// ILOV3U_FLOW_B15=1 (lists/142 Part B + lists/144, request 445: build 15): the pairing of B14, then the
// first phone decorates the second's shrine in the new editor (photo + frame, name, caption, a pin, one
// save), hangs a gift by the frame and lights a candle; the shrine light and dark on both phones. To
// ~/ilov3u-agent/reports/p2w-build15.
const B15 = process.env.ILOV3U_FLOW_B15 === "1";
// ILOV3U_FLOW_B16=1 (lists/146: build 16), with ILOV3U_FLOW_SIMS=<an iPhone 11>,<an iPad> and
// ILOV3U_FLOW_THIRD=<a 17 Pro Max> (started once the first two are shut down): the intro's five pages, the
// sign-in, the invite screen and every step pictured on each; page 1 and the sign-in in dark too; then the
// keyboard on the first two: the invite field, the chat, a letter, the shrine editor's name and caption,
// each before, open and after (the two compared point by point). To ~/ilov3u-agent/reports/p2x-build16.
// ILOV3U_FLOW_B16=2: only the second phone's intro, the pairing, and the keyboard after it.
const B16 = Boolean(process.env.ILOV3U_FLOW_B16);
// ILOV3U_FLOW_B18=1 (lists/152: build 18, the new shrine), with ILOV3U_FLOW_SIMS=<an iPhone 11>,<an iPad>:
// the pairing, then on the first phone every frame and the patterned backdrops in the editor, words with
// the keyboard up, a song's part, a gift left and moved, a candle, dark, Reduce Motion (the still mode),
// a video backdrop, and the real motion; the partner's own shrine on the iPad. To
// ~/ilov3u-agent/reports/p2y-build18.
const B18 = process.env.ILOV3U_FLOW_B18 === "1";
// ILOV3U_FLOW_B487=1 (request 487: the chat refined, games kept): the pairing; a burst each way, light
// and dark; the first phone back up the chat when one more comes (the "new" pill); then four in a
// row: a move, the app killed and opened again, the game where it was, the partner's move, and one
// more. To ~/ilov3u-agent/reports/p2z-487.
const B487 = process.env.ILOV3U_FLOW_B487 === "1";
// ILOV3U_FLOW_B491=1 (request 491: a love note on their lock screen): the pairing; tap to ink, cold and
// warm; a note drawn and sent; the partner's chat, its notification on the Lock Screen (the Debug
// app's preview of what the extension builds: no extension runs for simctl push on this iMac), the
// Lock Screen and Home Screen widgets (light and dark); the replay and a draw-back; the canvas in
// dark. Timings: link to ink, send to push, send to the widget's picture. To ~/ilov3u-agent/reports/p3a-491.
// ILOV3U_FLOW_B498=1 (request 498: notifications that make their sound, presence): the pairing (each phone
// saves its own time zone by itself); the second phone in the background while a message, a photo, a
// signal and a love note come: each push as the server made it (a sound, nothing passive), handed over,
// its banner pictured; what the first phone's island would show while it's on the shrine; then the
// server's presence words: active, idle on leaving, inactive as the app is swiped closed.
// To ~/ilov3u-agent/reports/p3b-498.
const B491 = process.env.ILOV3U_FLOW_B491 === "1";
const B498 = process.env.ILOV3U_FLOW_B498 === "1";
// ILOV3U_FLOW_B503=1 (request 503: drawing on their screen): the pairing; tap to ink in a Release build
// (installed over the Debug one, then back); a drawing on the partner's lock screen: the question asked
// once, the ink over their page, wiped off; the partner gives a picture of their Home Screen, the next one
// is drawn on it; their Lock Screen (the notification, the Live Activity as the Debug app starts it) and
// the drawing opened on their own screen; an answer; the widgets in three sizes, light and dark, and
// without paper; the settings; the wallpaper action in Apple's Shortcuts. To ~/ilov3u-agent/reports/p3c-503.
// ILOV3U_FLOW_B509=1 (request 509: round 2, the love theme): the pairing, then the two phones stay up while the
// file ILOV3U_FLOW_HOLD exists; the walk through the screens is FlowUITests testWalk (FLOW_OPS), one call per
// screen. To ~/ilov3u-agent/reports/p3d-509.
const B509 = process.env.ILOV3U_FLOW_B509 === "1";
const B503 = process.env.ILOV3U_FLOW_B503 === "1";
// ILOV3U_FLOW_IPAD=1 (#429: before the owner's own test, an iPhone and an iPad): run it with
// ILOV3U_FLOW_SIMS=<an iPhone>,<an iPad> (the same iPhone app, in its phone shape on the iPad). The
// second phone (the iPad) goes through the intro by tapping; 1–4; then a message each way and a photo
// from the iPad; a signal each way and a feeling; a letter and a jar note opened there; a bouquet each
// way; the iPad turned once and the chat's keyboard; the iPad deletes its account and the first phone
// sees the space closed. To ~/ilov3u-agent/reports/p2u-ipad.
const IPAD = process.env.ILOV3U_FLOW_IPAD === "1";
// ILOV3U_FLOW_MOCHI=1 (#433, #435): App Review with mochi, the demo partner (tools/demo-partner).
// The first phone is a reviewer from a fresh install: signs up, opens the review link, joins mochi,
// then does each thing mochi answers, and each answer is checked in mochi's own log and pictured;
// mochi stopped and started again; a report; the second phone a second reviewer at the same time;
// leaving, and the link working again. To ~/ilov3u-agent/reports/p2u-mochi.
const MOCHI = process.env.ILOV3U_FLOW_MOCHI === "1";
const MOCHI_KEY = randomBytes(32).toString("base64url");
const MOCHI_LINK = randomBytes(18).toString("base64url");
const MOCHI_PORT = 18790 + Math.floor(Math.random() * 1000);
const PAUSE = process.env.ILOV3U_FLOW_PAUSE === "1" || RUN352 || RUN113;
const SHRINE2 = process.env.ILOV3U_FLOW_SHRINE2 === "1" || SHRINE_LOOK;
// lists/101: the shrine's sheet uses the made-up couple (ilov3u-store-demo: bun on the first phone,
// mochi on the second) and their drawings; every other run keeps Robin and Sam.
const [NAME_A, NAME_B] = SHRINE2 || PROMISES || GATE || PAUSE || KEPT || OPENING || ONBOARD || PLUS || B12 || B14 || B15 || B16 || B18 || B487 || B491 || B498 || B503 || B509 ? ["bun", "mochi"] : ["Robin", "Sam"];
const US_ONLY = process.env.ILOV3U_FLOW_US === "1";
const FIX289 = process.env.ILOV3U_FLOW_FIX289 === "1";
const FIX281 = process.env.ILOV3U_FLOW_FIX281 === "1" || FIX289;
// ILOV3U_FLOW_ONLY=93,94 runs only those of FIX281's step groups (after steps 1–4): a fixed check run
// again alone (#285).
const ONLY = (process.env.ILOV3U_FLOW_ONLY || (FIX289 ? "90,93,94,95" : "")).split(",").map((part) => part.trim()).filter(Boolean);
const want = (group) => ONLY.length === 0 || ONLY.includes(group);
// ILOV3U_FLOW_PROMISES=1 ILOV3U_FLOW_ONLY=00: only the sign-in line's shots (both states), then the
// run ends as if done (no sign-up, no pairing). With ILOV3U_FLOW_SHOTS, the full run's shots stay.
// GATE ends the same way after its own steps.
class SignInOnly extends Error {}
const CHATRUN = process.env.ILOV3U_FLOW_CHATRUN === "1" || US_ONLY || FIX281;
// lists/66 U8: the app starts in its still mode (src/lib/still.js: Reduce Motion everywhere, CSS
// animations in 1 ms, a "scene settled" flag), and the tests wait on that flag instead of XCTest's
// wait for the app to go idle (60 s a tap on an animated page). ILOV3U_FLOW_STILL=0 runs the old way.
const STILL = process.env.ILOV3U_FLOW_STILL !== "0";
const APP_ARGS = STILL ? ["--ui-test-still"] : [];
// Request 491: the Debug app's preview of the love note's notification, shown when the phone locks.
if (B491 || B503) APP_ARGS.push("--ui-test-love-push");
// lists/123: the opening's recordings alone start the app without the still mode, so the real scenes play.
const REAL_OPENING = [];
const SHOTS =
  process.env.ILOV3U_FLOW_SHOTS ||
  path.join(os.homedir(), "ilov3u-agent", "reports", MOCHI ? "p2u-mochi" : B509 ? "p3d-509" : B503 ? "p3c-503" : B498 ? "p3b-498" : B491 ? "p3a-491" : B487 ? "p2z-487" : IPAD ? "p2u-ipad" : B18 ? "p2y-build18" : B16 ? "p2x-build16" : B15 ? "p2w-build15" : B14 ? "p2v-build14" : B12 ? "p2t-build12" : PLUS ? "p2s-plus" : ONBOARD ? `p2q-onboarding/${ONBOARD}` : OPENING ? "p2p-opening" : KEPT ? "p2n-kept" : RUN113 ? "p2o-113" : RUN352 ? "p2n-352" : GATE ? "p2n-gate" : PAUSE ? "p2n-pause" : PROMISES ? "p2n-promises" : SHRINE_LOOK ? "p2l-shrine-build6" : SHRINE2 ? "p2l-shrine" : FIX289 ? "p2k-fix289" : FIX281 ? "p2k-fix281/after" : US_ONLY ? "p2k-us-run" : CHATRUN ? "p2k-chat-run" : LOOK ? "p2j-shots" : GAMES ? "p7b-shots" : QC6D ? "p6d-shots" : FINAL ? "p6c-shots" : STORE ? "p6b-shots" : PROD ? "p6a-shots" : FIXES ? "p5d-shots" : DAYS ? "p5c-shots" : CHAT ? "p5a-shots" : PRIVACY ? "p4c-shots" : MEDIA ? "p4b-shots" : MAIL ? "p4a-shots" : PUSH ? "p3d-shots" : "p2d-shots");
const WORK = process.env.ILOV3U_FLOW_WORK || path.join(os.homedir(), "ilov3u-agent", "build", "flow");
const [A, B] = (process.env.ILOV3U_FLOW_SIMS || "C9144E09-A43A-4544-AA1C-BA92D68EBB59,8E34D87E-E994-4EFB-8BEF-D2279431F7CE").split(",");
const BUNDLE = "love.ilov3u.app";
const PUBLIC = path.join(ROOT, "ios", "App", "App", "public");

const run = (cmd, args, options = {}) => execFileSync(cmd, args, { cwd: ROOT, stdio: "inherit", ...options });
const quiet = (cmd, args) => execFileSync(cmd, args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const log = (line) => console.log(`[flow] ${line}`);

fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(WORK, { recursive: true });

// lists/110: made-up details (example.invalid), so the two pages read as published ones do.
const PROMISE_LEGAL = { LEGAL_OWNER_NAME: "Sample Owner", LEGAL_POSTAL_ADDRESS: "1 Sample Lane, Sampletown", LEGAL_CONTACT_EMAIL: "hello@example.invalid", LEGAL_CONTACT_PHONE: "+1 555 0100", LEGAL_US_STATE: "Sample State", LEGAL_EFFECTIVE_DATE: "1 March 2027", LEGAL_BACKUP_RETENTION: "7 days" };

// 1. The throwaway server.
const serverLog = path.join(WORK, "server.log");
fs.rmSync(serverLog, { force: true });
// A free port (ILOV3U_FLOW_PORT to choose one); the web bundle is built against it.
const server = spawn(process.execPath, [path.join(ROOT, "scripts", "core-test-server.mjs")], {
  cwd: ROOT,
  // Its requests go to server.log in the work folder (no tokens), for reading a failed step.
  env: { ...process.env, ILOV3U_TEST_PORT: process.env.ILOV3U_FLOW_PORT || "0", ILOV3U_TEST_LOG: serverLog, ...(PROMISES || GATE || PAUSE || KEPT ? { ILOV3U_FAKE_APNS: "1", ILOV3U_FAKE_LIVE: "1", ...PROMISE_LEGAL } : {}), ...(ONBOARD ? { ILOV3U_FAKE_APNS: "1", ILOV3U_FAKE_LIVE: "1", ...PROMISE_LEGAL, ILOV3U_TEST_WEB: path.join(WORK, "site") } : {}), ...(PUSH || MAIL || MEDIA || PRIVACY || CHAT || SHRINE2 || DAYS || FIXES || PROD || QC6D || GAMES || LOOK || CHATRUN || B12 || B14 || B15 || B16 || B18 || B487 || B491 ? { ILOV3U_FAKE_APNS: "1" } : {}), ...(CHAT || SHRINE2 || DAYS || FIXES || PROD || GAMES || LOOK || CHATRUN || B12 || B14 || B15 || B16 || B18 || B487 || B491 ? { ILOV3U_FAKE_LIVE: "1" } : {}), ...(FIX281 ? { ILOV3U_FAKE_LIVE: "stream" } : {}), ...(B498 || B503 ? { ILOV3U_FAKE_APNS: "1", ILOV3U_FAKE_LIVE: "stream" } : {}), ...(MOCHI ? { ILOV3U_FAKE_APNS: "1", ILOV3U_FAKE_LIVE: "stream", DEMO_PARTNER_KEY_SHA256: createHash("sha256").update(MOCHI_KEY).digest("hex") } : {}) },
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
const FLOW_STARTED = Date.now();
try {
  // 2. A development web bundle (the development sign-in shows) pointed at it, in the app's public/.
  const web = path.join(WORK, "web");
  run("npx", ["vite", "build", "--mode", "development", "--outDir", web, "--emptyOutDir", "--logLevel", "warn"], {
    env: { ...process.env, NODE_ENV: "development", VITE_API_ORIGIN: `http://127.0.0.1:${PORT}` },
  });
  fs.rmSync(PUBLIC, { recursive: true, force: true });
  fs.cpSync(web, PUBLIC, { recursive: true });
  // lists/125: the website as a browser gets it (a production build: no development sign-in), on the
  // throwaway server's own origin (ILOV3U_TEST_WEB), for Safari's "/" and "/pair#…".
  if (ONBOARD)
    run("npx", ["vite", "build", "--mode", "production", "--outDir", path.join(WORK, "site"), "--emptyOutDir", "--logLevel", "warn"], {
      env: { ...process.env, NODE_ENV: "production", VITE_API_ORIGIN: `http://127.0.0.1:${PORT}` },
    });

  // 3. The app, signed to run locally (its Keychain groups and App Group are honoured), and the UI tests.
  const appData = path.join(WORK, "dd-app");
  run("xcodebuild", ["-project", "ios/App/App.xcodeproj", "-scheme", "App", "-configuration", "Debug", "-sdk", "iphonesimulator", "-arch", "x86_64", "-derivedDataPath", appData,
    "CODE_SIGN_STYLE=Manual", "CODE_SIGN_IDENTITY=-", "DEVELOPMENT_TEAM=", "PROVISIONING_PROFILE_SPECIFIER=", "-quiet", "build"]);
  const appPath = path.join(appData, "Build", "Products", "Debug-iphonesimulator", "App.app");
  // Request 503: the same app in Release, with the web bundle a build ships (only its server is this one).
  let releaseApp = null;
  if (B503 && process.env.ILOV3U_FLOW_RELEASE !== "0") {
    const shipped = path.join(WORK, "web-release");
    run("npx", ["vite", "build", "--mode", "production", "--outDir", shipped, "--emptyOutDir", "--logLevel", "warn"], { env: { ...process.env, NODE_ENV: "production", VITE_API_ORIGIN: `http://127.0.0.1:${PORT}` } });
    fs.rmSync(PUBLIC, { recursive: true, force: true });
    fs.cpSync(shipped, PUBLIC, { recursive: true });
    run("xcodebuild", ["-project", "ios/App/App.xcodeproj", "-scheme", "App", "-configuration", "Release", "-sdk", "iphonesimulator", "-arch", "x86_64", "-derivedDataPath", appData,
      "CODE_SIGN_STYLE=Manual", "CODE_SIGN_IDENTITY=-", "DEVELOPMENT_TEAM=", "PROVISIONING_PROFILE_SPECIFIER=", "-quiet", "build"]);
    releaseApp = path.join(appData, "Build", "Products", "Release-iphonesimulator", "App.app");
    fs.rmSync(PUBLIC, { recursive: true, force: true });
    fs.cpSync(web, PUBLIC, { recursive: true });
  }
  run("ruby", ["ios/scripts/flow-tests.rb"]);
  const testData = path.join(WORK, "dd-tests");
  run("xcodebuild", ["-project", "ios/FlowTests/FlowTests.xcodeproj", "-scheme", "FlowUITests", "-destination", `platform=iOS Simulator,id=${A},arch=x86_64`, "-derivedDataPath", testData, "-quiet", "build-for-testing"]);
  const products = path.join(testData, "Build", "Products");
  const xctestrun = path.join(products, fs.readdirSync(products).find((f) => f.endsWith(".xctestrun")));

  // 4. Both Simulators fresh: booted, Keychain emptied, the app installed.
  const ready = (sim) => {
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
    // Request 506: the App Group outlives the app while another test app shares it: the run before's answer
    // to "may their drawings land here?" goes, as on a new phone.
    if (B503) {
      const prefs = path.join(quiet("xcrun", ["simctl", "get_app_container", sim, BUNDLE, "group.love.ilov3u.app"]).trim(), "Library", "Preferences", "group.love.ilov3u.app");
      for (const key of ["drawnOnScreen", "drawnShown", "loveNoteShown", "loveNoteShownAt"]) {
        try {
          quiet("xcrun", ["simctl", "spawn", sim, "defaults", "delete", prefs, key]);
        } catch {
          // Not there.
        }
      }
    }
    // Face ID enrolled (Features → Face ID → Enrolled in Simulator's menu): leaving asks for it
    // (AuthPlugin.confirmItsYou), and the step answers with a matching face (`faceId` below).
    quiet("xcrun", ["simctl", "spawn", sim, "notifyutil", "-s", "com.apple.BiometricKit.enrollmentChanged", "1"]);
    quiet("xcrun", ["simctl", "spawn", sim, "notifyutil", "-p", "com.apple.BiometricKit.enrollmentChanged"]);
  };
  for (const sim of [A, B]) ready(sim);
  // Phase 5c: the two phones in different cities (approximate location is what the app asks for).
  const PLACES = { a: [51.5072, -0.1276], b: [48.8566, 2.3522] };
  if (DAYS || FIXES || MOCHI) {
    quiet("xcrun", ["simctl", "location", A, "set", PLACES.a.join(",")]);
    quiet("xcrun", ["simctl", "location", B, "set", PLACES.b.join(",")]);
  }
  log(`phones: A ${A}, B ${B}`);
  // Each app started with its console (Capacitor's bridge log and the web view's console) in a file.
  for (const [name, sim] of [["a", A], ["b", B]])
    execFileSync("xcrun", ["simctl", "launch", "--terminate-running-process", `--stdout=${path.join(WORK, `app-${name}.log`)}`, `--stderr=${path.join(WORK, `app-${name}.log`)}`, sim, BUNDLE, ...APP_ARGS], {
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
  const step = (name, sim, test, extra = {}, { open, faceId = false, soft = false } = {}) => {
    const settings = { ...extra, FLOW_OUT: out, FLOW_STILL: STILL ? "1" : "0", ...(ONBOARD && !STILL ? { FLOW_NOIDLE: "1" } : {}) };
    const startedAt = Date.now();
    const before = fs.existsSync(out) ? fs.readFileSync(out, "utf8").length : 0;
    let output = "";
    let ok = true;
    let retried = null;
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      log(`${name}: ${test}${open ? ` (opening ${open.replace(/#.*/, "#…")})` : ""}${attempt > 1 ? " (again)" : ""}`);
      if (attempt > 1) {
        // The app brought forward again (no restart), then the step's link opened again.
        quiet("xcrun", ["simctl", "launch", sim, BUNDLE, ...APP_ARGS]);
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
    results.push({ name, test, ok, file, seconds: Math.round((Date.now() - startedAt) / 1000), ...(retried ? { retried } : {}) });
    // A moment for both phones to settle before the next step (the still app's next step waits on
    // its "scene settled" flag as well).
    pause(STILL ? 1000 : 3000);
    if (!ok) {
      fs.writeFileSync(path.join(WORK, `${name}.log`), output);
      const why = output.split("\n").filter((l) => /error:|failed|XCTAssert/.test(l)).slice(0, 6).join("\n");
      // A soft step (CHATRUN's voice note: the Mac's microphone) is recorded, and the run goes on.
      if (soft) {
        results.at(-1).soft = true;
        results.at(-1).why = why.slice(0, 600);
        log(`${name}: failed (soft, the run goes on)`);
        return output;
      }
      throw new Error(`${name} failed:\n${why}`);
    }
    // What the test reported, printed or written to FLOW_OUT.
    return `${output}\n${fs.existsSync(out) ? fs.readFileSync(out, "utf8").slice(before) : ""}`;
  };
  const found = (output, tag) => output.match(new RegExp(`${tag} (\\S+)`))?.[1] ?? null;

  // The fewest slides that put a dealt puzzle back (breadth first): the places tapped, in order.
  const solveSlides = (tiles, n) => {
    const goal = Array.from({ length: n * n }, (_, i) => i).join(",");
    const seen = new Map([[tiles.join(","), null]]);
    const queue = [tiles];
    while (queue.length) {
      const board = queue.shift();
      const keyOf = board.join(",");
      if (keyOf === goal) {
        const slides = [];
        for (let at = keyOf; seen.get(at); at = seen.get(at).from) slides.unshift(seen.get(at).tap);
        return slides;
      }
      const gap = board.indexOf(n * n - 1);
      for (const next of [gap - n, gap + n, gap % n ? gap - 1 : -1, gap % n < n - 1 ? gap + 1 : -1]) {
        if (next < 0 || next >= n * n) continue;
        const moved = [...board];
        [moved[gap], moved[next]] = [moved[next], moved[gap]];
        const id = moved.join(",");
        if (!seen.has(id)) {
          seen.set(id, { from: keyOf, tap: next });
          queue.push(moved);
        }
      }
    }
    throw new Error("an unsolvable puzzle");
  };

  // Phase 6c: the sign-in screen's Privacy Policy link, before anyone signs up (checked in 49–51's block).
  const privacyAt = Date.now();
  const privacyOut = FINAL ? step("00-privacy-link-a", A, "testSignUpPrivacyLink") : "";
  const pages = async (published) =>
    (await fetch(`http://127.0.0.1:${PORT}/__test/pages`, { method: "POST", headers: { "content-type": "application/json", connection: "close" }, body: JSON.stringify({ published }) })).json();
  const relaunch = (sim, name) => {
    execFileSync("xcrun", ["simctl", "launch", "--terminate-running-process", `--stdout=${path.join(WORK, `app-${name}.log`)}`, `--stderr=${path.join(WORK, `app-${name}.log`)}`, sim, BUNDLE, ...APP_ARGS], { env: { ...process.env, SIMCTL_CHILD_NSUnbufferedIO: "YES" }, stdio: "ignore" });
    pause(8000);
  };
  const darkShot = (name, sim) => {
    quiet("xcrun", ["simctl", "ui", sim, "appearance", "dark"]);
    pause(3000);
    results.push({ name, ok: true, file: shot(name, sim) });
    quiet("xcrun", ["simctl", "ui", sim, "appearance", "light"]);
    pause(2000);
  };
  // #344 D: settings without a space, on the first phone alone (see GATE above).
  if (GATE) {
    await pages(null);
    relaunch(A, "a");
    step("20-step-links-light-a", A, "testSees", { FLOW_SHOWING: "new person (development)", FLOW_TAP: "new person (development)", FLOW_THEN: "privacy, terms & help" });
    darkShot("20-step-links-dark-a", A);
    step("21-step-pages-light-a", A, "testSees", { FLOW_SHOWING: "privacy, terms & help", FLOW_TAP: "privacy, terms & help", FLOW_THEN: "Privacy Policy" });
    darkShot("21-step-pages-dark-a", A);
    step("22-sign-up-a", A, "testSignUpFromAge", { FLOW_NAME: NAME_A, FLOW_SHOWING: "Privacy Policy" });
    step("23-pairing-settings-link-light-a", A, "testSees", { FLOW_SHOWING: "settings" });
    darkShot("23-pairing-settings-link-dark-a", A);
    step("24-settings-light-a", A, "testSees", { FLOW_SHOWING: "settings", FLOW_TAP: "settings", FLOW_THEN: "people you’ve blocked" });
    darkShot("24-settings-dark-a", A);
    step("25-legal-light-a", A, "testSees", { FLOW_SHOWING: "privacy, terms & help", FLOW_TAP: "privacy, terms & help", FLOW_THEN: "Help & contact" });
    darkShot("25-legal-dark-a", A);
    step("26-policy-light-a", A, "testSees", { FLOW_SHOWING: "Privacy Policy", FLOW_TAP: "Privacy Policy", FLOW_THEN: "The short version" });
    darkShot("26-policy-dark-a", A);
    step("27-delete-light-a", A, "testSees", { FLOW_SHOWING: "delete account", FLOW_TAP: "delete account", FLOW_THEN: "Confirm (development)" }, { open: "ilov3u://open/world/me/settings" });
    darkShot("27-delete-dark-a", A);
    step("28-deleted-light-a", A, "testDeleteAccount");
    darkShot("28-deleted-dark-a", A);
    const { tables } = await (await fetch(`http://127.0.0.1:${PORT}/__test/dump`, { headers: { connection: "close" } })).json();
    const left = tables.users.length;
    results.push({ name: "28-no-account-left", ok: left === 0, note: `${left} accounts on the server after the delete` });
    if (left !== 0) throw new Error(`28-no-account-left failed: ${left} accounts on the server`);
    // GATE alone ends here; with PAUSE, the first phone signs up again for the couple's run.
    if (!PAUSE) throw new SignInOnly();
  }
  // #354: someone else's ilov3u on this phone, on the first phone alone (see KEPT above).
  if (KEPT) {
    const test = async (route, body) =>
      (await fetch(`http://127.0.0.1:${PORT}${route}`, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", connection: "close" }, body: body ? JSON.stringify(body) : undefined })).json();
    const people = async () => {
      const { tables } = await test("/__test/dump");
      return { users: [...tables.users].sort((x, y) => Date.parse(x.created_at) - Date.parse(y.created_at)).map((u) => u.id), devices: tables.devices };
    };
    // The core's store, by table: `total` every row (items, group state, named values), `group`
    // its items and group state (bun's keys and key packages; none in a new, unstarted store).
    const store = (sim) => {
      const file = path.join(quiet("xcrun", ["simctl", "get_app_container", sim, BUNDLE, "group.love.ilov3u.app"]).trim(), "Core", "core.sqlite");
      const count = (table) => {
        if (!fs.existsSync(file)) return 0;
        const ran = spawnSync("sqlite3", [file, `select count(*) from ${table}`], { encoding: "utf8" });
        return ran.status === 0 ? Number(ran.stdout.trim()) : /no such table/.test(ran.stderr ?? "") ? 0 : NaN;
      };
      const [items, mls, meta] = ["items", "mls", "meta"].map(count);
      return { total: items + mls + meta, group: items + mls };
    };
    const storeRows = (sim) => store(sim).total;
    const ASKED = "this phone still keeps someone else";
    relaunch(A, "a");
    step("40-sign-up-a", A, "testSignUp", { FLOW_NAME: NAME_A });
    const [bun] = (await people()).users;
    const rows = storeRows(A);
    // 41. bun's session runs out: the phone keeps bun's store for bun's next sign-in.
    const { ranOut } = await test("/__test/session-runs-out", { userId: bun });
    relaunch(A, "a");
    step("41-ran-out-a", A, "testSees", { FLOW_SHOWING: "new person (development)" });
    const bunsGroup = store(A).group;
    results.push({ name: "41-store-kept", ok: ranOut >= 1 && bunsGroup > 0 && storeRows(A) === rows, note: `${ranOut} session(s) ran out; the store: ${storeRows(A)} rows, ${bunsGroup} of them keys and group state (after the sign-up ${rows})` });
    // 42. Someone else signs in: asked before anything goes.
    step("42-asked-light-a", A, "testSees", { FLOW_SHOWING: "new person (development)", FLOW_TAP: "new person (development)", FLOW_THEN: ASKED });
    darkShot("42-asked-dark-a", A);
    // 43. "go back": the sign-in again; no device row on their account; bun's store as it was.
    step("43-went-back-a", A, "testSees", { FLOW_SHOWING: ASKED, FLOW_TAP: "go back", FLOW_THEN: "new person (development)" });
    {
      const { users, devices } = await people();
      const theirs = devices.filter((d) => d.user_id === users[1]).length;
      results.push({ name: "43-no-device-row", ok: users.length === 2 && theirs === 0, note: `${users.length} accounts; ${theirs} device row(s) on the one that went back` });
      results.push({ name: "43-store-kept", ok: storeRows(A) === rows, note: `the store: ${storeRows(A)} rows (bun's: ${rows})` });
    }
    // 44. Another new person: asked again, and "erase it and carry on": the age step, the store gone.
    step("44-asked-again-a", A, "testSees", { FLOW_SHOWING: "new person (development)", FLOW_TAP: "new person (development)", FLOW_THEN: ASKED });
    step("44-erased-light-a", A, "testSees", { FLOW_SHOWING: ASKED, FLOW_TAP: "erase it and carry on", FLOW_THEN: "how old are you?" });
    darkShot("44-erased-dark-a", A);
    {
      // The app may open a new, empty store for the new person at once: bun's keys and group state
      // are what must be gone.
      const left = store(A);
      const { users, devices } = await people();
      const theirs = devices.filter((d) => d.user_id === users[2] && !d.revoked_at).length;
      results.push({ name: "44-store-erased", ok: left.group === 0 && left.total < rows && theirs === 1, note: `the store: ${left.total} rows, ${left.group} keys and group state (bun's: ${rows}, ${bunsGroup}); ${theirs} live device(s) on the one that carried on` });
    }
    throw new SignInOnly();
  }
  // lists/110 fix 2: the sign-in line while the pages are unpublished, then once they are.
  if (PROMISES) {
    await pages(false);
    relaunch(A, "a");
    step("00-signin-test-line-light-a", A, "testSees", { FLOW_SHOWING: "this is a test version of ilov3u" });
    darkShot("00-signin-test-line-dark-a", A);
    await pages(null);
    relaunch(A, "a");
    step("00-signin-real-line-light-a", A, "testSees", { FLOW_SHOWING: "By continuing, you agree to the" });
    darkShot("00-signin-real-line-dark-a", A);
    if (ONLY.includes("00")) throw new SignInOnly();
  }
  // lists/123: a launch recorded from the home screen (the app quit first), without the still mode.
  const record = async (name, sim, { ms = 7000, launch = true, during = null } = {}) => {
    const file = path.join(SHOTS, `${name}.mov`);
    fs.rmSync(file, { force: true });
    if (launch) {
      try {
        quiet("xcrun", ["simctl", "terminate", sim, BUNDLE]);
      } catch {
        // Not running (just installed).
      }
    }
    pause(1500);
    const recorder = spawn("xcrun", ["simctl", "io", sim, "recordVideo", "--codec=h264", "--force", file], { stdio: ["ignore", "ignore", "pipe"] });
    await new Promise((resolve) => {
      const timer = setTimeout(resolve, 6000);
      recorder.stderr.on("data", (data) => /Recording started/i.test(String(data)) && (clearTimeout(timer), resolve()));
    });
    pause(600);
    const startedAt = Date.now();
    if (launch) execFileSync("xcrun", ["simctl", "launch", sim, BUNDLE, ...REAL_OPENING], { stdio: "ignore" });
    const helper = during?.();
    pause(ms);
    helper?.kill?.("SIGTERM");
    const ended = new Promise((resolve) => recorder.on("exit", resolve));
    recorder.kill("SIGINT");
    await ended;
    const ok = fs.existsSync(file) && fs.statSync(file).size > 0;
    results.push({ name, ok, file, note: `${launch ? "cold launch" : "recorded"} ${Math.round((Date.now() - startedAt) / 100) / 10} s` });
    if (!ok) throw new Error(`${name}: no recording`);
  };
  if (OPENING) {
    // The setup's launch was in the still mode, which never picks a scene: the hero is still to come.
    quiet("xcrun", ["simctl", "ui", A, "appearance", "light"]);
    await record("o01-hero-signin-light", A, { ms: 13000 });
    // The hero again for a dark phone: a fresh install.
    quiet("xcrun", ["simctl", "terminate", A, BUNDLE]);
    quiet("xcrun", ["simctl", "uninstall", A, BUNDLE]);
    quiet("xcrun", ["simctl", "install", A, appPath]);
    quiet("xcrun", ["simctl", "ui", A, "appearance", "dark"]);
    pause(2000);
    await record("o02-hero-signin-dark-phone", A, { ms: 13000 });
    quiet("xcrun", ["simctl", "ui", A, "appearance", "light"]);
    await record("o03-everyday-signin-1", A, { ms: 9000 });
    await record("o04-everyday-signin-2", A, { ms: 9000 });
    // Reduce Motion (Settings, Accessibility, Motion), read by the web view on its next start.
    quiet("xcrun", ["simctl", "spawn", A, "defaults", "write", "com.apple.Accessibility", "ReduceMotionEnabled", "-bool", "true"]);
    await record("o05-reduce-motion-signin", A, { ms: 8000 });
    quiet("xcrun", ["simctl", "spawn", A, "defaults", "write", "com.apple.Accessibility", "ReduceMotionEnabled", "-bool", "false"]);
    relaunch(A, "a");
  }
  // lists/125: the first run as one journey (ONBOARD above). Ends the run like the sign-in-only modes.
  if (ONBOARD) {
    const test = async (route, body) =>
      (await fetch(`http://127.0.0.1:${PORT}${route}`, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", connection: "close" }, body: body ? JSON.stringify(body) : undefined })).json();
    const marks = [];
    const orders = () =>
      (fs.existsSync(out) ? fs.readFileSync(out, "utf8") : "")
        .split("\n")
        .filter((line) => line.startsWith("FLOW-ORDER "))
        .map((line) => line.slice("FLOW-ORDER ".length));
    // A phone fresh: the app gone, its Keychain emptied, installed again and started.
    const fresh = (sim, name) => {
      for (const args of [["terminate", sim, BUNDLE], ["uninstall", sim, BUNDLE]]) {
        try {
          quiet("xcrun", ["simctl", ...args]);
        } catch {
          // Not running, or not installed.
        }
      }
      quiet("xcrun", ["simctl", "keychain", sim, "reset"]);
      quiet("xcrun", ["simctl", "install", sim, appPath]);
      relaunch(sim, name);
    };
    // A phone's screen recorded from now until stop() (frames only when it changes).
    const recordOn = async (name, sim) => {
      const file = path.join(SHOTS, `${name}.mov`);
      fs.rmSync(file, { force: true });
      const recorder = spawn("xcrun", ["simctl", "io", sim, "recordVideo", "--codec=h264", "--force", file], { stdio: ["ignore", "ignore", "pipe"] });
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, 6000);
        recorder.stderr.on("data", (data) => /Recording started/i.test(String(data)) && (clearTimeout(timer), resolve()));
      });
      const startedAt = Date.now();
      return {
        startedAt,
        stop: async () => {
          const ended = new Promise((resolve) => recorder.on("exit", resolve));
          recorder.kill("SIGINT");
          await ended;
          results.push({ name, ok: fs.existsSync(file) && fs.statSync(file).size > 0, file, note: `recorded ${Math.round((Date.now() - startedAt) / 1000)} s` });
        },
      };
    };
    const secretOf = (link) => link.split("#")[1];
    // The same step reused in settings ("make a new recovery code"), recorded: as it moves, then with
    // Reduce Motion on (read by the web view when it starts): the same step, cross-faded. Phone A, in
    // the app with a space.
    const settingsStepRecorded = async () => {
      for (const [label, reduce] of [["m10-settings-step-motion-a", false], ["m11-settings-step-reduce-motion-a", true]]) {
        quiet("xcrun", ["simctl", "spawn", A, "defaults", "write", "com.apple.Accessibility", "ReduceMotionEnabled", "-bool", reduce ? "true" : "false"]);
        relaunch(A, "a");
        quiet("xcrun", ["simctl", "openurl", A, "ilov3u://open/world/me/recovery"]);
        pause(4000);
        const rec = await recordOn(label, A);
        try {
          step(`${label}-shown`, A, "testSees", { FLOW_SHOWING: "make a new recovery code", FLOW_TAP: "make a new recovery code", FLOW_THEN: "a new recovery code" });
          pause(2500);
          step(`${label}-back`, A, "testSees", { FLOW_SHOWING: "a new recovery code", FLOW_TAP: "back", FLOW_THEN: "make a new recovery code" });
          pause(2000);
        } finally {
          await rec.stop();
        }
      }
      quiet("xcrun", ["simctl", "spawn", A, "defaults", "write", "com.apple.Accessibility", "ReduceMotionEnabled", "-bool", "false"]);
    };
    const loadNow = () => os.loadavg().map((n) => n.toFixed(1)).join(" ");

    // ONBOARD=retake (ILOV3U_FLOW_STILL=0): what a motion run left to do. The first run on phone A
    // alone, filmed with phone B shut down (a calm Mac: the four picture changes' timing), then B back,
    // the pairing (not filmed), and the settings step (m10, m11) filmed again.
    if (ONBOARD === "retake") {
      quiet("xcrun", ["simctl", "shutdown", B]);
      // Booting both phones at the start lifts the load into the hundreds for minutes: the film waits
      // for the one-minute load to come down (ILOV3U_FLOW_CALM, 12 by default; 8 minutes at most).
      const calm = Number(process.env.ILOV3U_FLOW_CALM || 12);
      const waitFrom = Date.now();
      while (os.loadavg()[0] > calm && Date.now() - waitFrom < 8 * 60 * 1000) pause(10000);
      results.push({ name: "t00-load-before", ok: os.loadavg()[0] <= calm, note: `load ${loadNow()} (1, 5, 15 min) after ${Math.round((Date.now() - waitFrom) / 1000)} s, phone B shut down` });
      const rec = await recordOn("t-a", A);
      const from = Date.now();
      try {
        step("t01-first-run-a", A, "testFirstRun", { FLOW_NAME: NAME_A });
      } finally {
        marks.push({ name: "t01-first-run-a", phone: "a", from: from - rec.startedAt, to: Date.now() - rec.startedAt });
        await rec.stop();
        fs.writeFileSync(path.join(SHOTS, "marks.json"), `${JSON.stringify(marks, null, 2)}\n`);
      }
      results.push({ name: "t01-load-after", ok: true, note: `load ${loadNow()} (1, 5, 15 min)` });
      quiet("xcrun", ["simctl", "boot", B]);
      quiet("xcrun", ["simctl", "bootstatus", B, "-b"]);
      relaunch(B, "b");
      step("t02-first-run-b", B, "testFirstRun", { FLOW_NAME: NAME_B });
      const link = found(step("t03-invite-a", A, "testInvite"), "FLOW-INVITE");
      if (!link?.startsWith("https://ilov3u.love/pair#")) throw new Error("no invite link");
      step("t04-sent-a", A, "testSees", { FLOW_SHOWING: "your invite is ready", FLOW_TAP: "done", FLOW_THEN: "off it goes" });
      step("t05-asked-a", A, "testSees", { FLOW_SHOWING: "off it goes!", FLOW_TAP: "continue", FLOW_ALLOW: "1", FLOW_THEN: "saving their spot" });
      // #403: the pairing filmed on both phones as well ("you're both here!", the safety code, into
      // the app), for the hand-overs between two different pages.
      const pairA = await recordOn("t-pair-a", A);
      const pairB = await recordOn("t-pair-b", B);
      try {
        step("t06-join-b", B, "testJoin", { FLOW_PARTNER: NAME_A }, { open: `ilov3u://pair#${secretOf(link)}` });
        step("t07-safety-code-a", A, "testSafetyCode");
        step("t07-safety-code-b", B, "testSafetyCode");
        step("t08-into-the-app-a", A, "testCompareLater");
        step("t08-into-the-app-b", B, "testCompareLater");
      } finally {
        await pairA.stop();
        await pairB.stop();
      }
      step("t09-home-a", A, "testSees", { FLOW_SHOWING: "notes" });
      await settingsStepRecorded();
      throw new SignInOnly();
    }

    if (ONBOARD === "motion") {
      const recs = { [A]: await recordOn("m-a", A), [B]: await recordOn("m-b", B) };
      // Each step's time on its phone's recording, for cutting the hand-overs' frames afterwards.
      const timed = (name, sim, testName, extra = {}, options = {}) => {
        const from = Date.now();
        try {
          return step(name, sim, testName, extra, options);
        } finally {
          marks.push({ name, phone: sim === A ? "a" : "b", from: from - recs[sim].startedAt, to: Date.now() - recs[sim].startedAt });
        }
      };
      try {
        timed("m01-first-run-a", A, "testFirstRun", { FLOW_NAME: NAME_A });
        timed("m01-first-run-b", B, "testFirstRun", { FLOW_NAME: NAME_B });
        const link = found(timed("m02-invite-a", A, "testInvite"), "FLOW-INVITE");
        if (!link?.startsWith("https://ilov3u.love/pair#")) throw new Error("no invite link");
        timed("m03-sent-a", A, "testSees", { FLOW_SHOWING: "your invite is ready", FLOW_TAP: "done", FLOW_THEN: "off it goes" });
        timed("m04-asked-a", A, "testSees", { FLOW_SHOWING: "off it goes!", FLOW_TAP: "continue", FLOW_ALLOW: "1", FLOW_THEN: "saving their spot" });
        timed("m05-join-b", B, "testJoin", { FLOW_PARTNER: NAME_A }, { open: `ilov3u://pair#${secretOf(link)}` });
        const codeA = found(timed("m06-safety-code-a", A, "testSafetyCode"), "FLOW-SAFETY");
        const codeB = found(timed("m06-safety-code-b", B, "testSafetyCode"), "FLOW-SAFETY");
        results.push({ name: "m06-codes-match", ok: Boolean(codeA) && codeA === codeB, note: "60 digits, the same on both phones" });
        timed("m07-into-the-app-a", A, "testCompareLater");
        timed("m07-into-the-app-b", B, "testCompareLater");
        pause(7000);
        marks.push({ name: "m08-home", phone: "both", from: Date.now() - recs[A].startedAt - 7000, to: Date.now() - recs[A].startedAt });
        // The inviter's phone was told when the invite was accepted (server/push/paired.js).
        const { pushes } = await test("/__test/pushes");
        const told = pushes.filter((p) => p.payload?.aps?.alert?.body === "your person is here ♡");
        results.push({ name: "m08-inviter-told", ok: told.length === 1, note: `${told.length} "your person is here" push(es), payload navigate ${told[0]?.payload?.navigate ?? "-"} ("off it goes!" showed: GET /invites said joinPush)` });
      } finally {
        await recs[A].stop();
        await recs[B].stop();
        fs.writeFileSync(path.join(SHOTS, "marks.json"), `${JSON.stringify(marks, null, 2)}\n`);
      }
      // Both phones are in the app (the tab bar), with no link opened.
      step("m08-home-a", A, "testSees", { FLOW_SHOWING: "notes" });
      step("m08-home-b", B, "testSees", { FLOW_SHOWING: "notes" });
      await settingsStepRecorded();
      throw new SignInOnly();
    }

    // ONBOARD=paths: each side path once, in the still mode.
    const C = process.env.ILOV3U_FLOW_SMALL;
    if (!C) throw new Error("ILOV3U_FLOW_SMALL: a small phone's Simulator (an iPhone SE) for the keyboard and text-size steps");
    const NAME_C = "pip";
    // 10. Under 18: refused, kindly.
    step("10-under-18-a", A, "testFirstRun", { FLOW_YEAR: "2012", FLOW_EXPECT: "sorry, not yet" });
    // 11-12. Quit halfway (at the picture), and come back: the name is kept, the next step is pairing.
    fresh(A, "a");
    const codeOut = step("11-quit-halfway-a", A, "testFirstRun", { FLOW_SIGNIN: "seat a (development)", FLOW_YEAR: "none", FLOW_NAME: NAME_A, FLOW_STOP: "picture" });
    const codeA = found(codeOut, "FLOW-RECOVERY");
    results.push({ name: "11-recovery-code-read", ok: /^[A-Z0-9]{28}$/.test(codeA ?? ""), note: "the native alert's code, kept for the new phone (a throwaway server)" });
    relaunch(A, "a");
    step("12-came-back-a", A, "testSees", { FLOW_SHOWING: "now for your person" });
    step("12-order-pair-a", A, "testReadingOrder", { FLOW_SHOWING: "now for your person", FLOW_STEP: "now for your person" });
    // 13. Settings without a space, from the pairing step.
    step("13-settings-no-space-a", A, "testSees", { FLOW_SHOWING: "now for your person", FLOW_TAP: "settings", FLOW_THEN: "people you’ve blocked" });
    step("13-back-to-pairing-a", A, "testSees", { FLOW_SHOWING: "now for your person" }, { open: "ilov3u://open/world" });
    // 14. Wrong links: an invite that doesn't exist (the server says so), then one cut short when it
    // was copied (the core says it isn't an invite's shape; neither reads as "no connection").
    const gone = `ilov3u://pair#${randomBytes(16).toString("base64url")}`;
    step("14-wrong-link-a", A, "testSees", { FLOW_SHOWING: "this invite doesn’t work any more" }, { open: gone });
    step("14-cut-short-link-a", A, "testSees", { FLOW_SHOWING: "this invite link doesn’t look right" }, { open: `ilov3u://pair#${"Zq9".repeat(8)}` });
    step("14-back-from-wrong-link-a", A, "testSees", { FLOW_SHOWING: "you’ve got an invite?", FLOW_TAP: "back", FLOW_THEN: "now for your person" });
    // 15. The second phone signs up (each step's picture and what VoiceOver moves through).
    step("15-first-run-b", B, "testFirstRun", { FLOW_NAME: NAME_B, FLOW_SNAPS: SHOTS, FLOW_SNAP: "15-step-b", FLOW_ORDER: "1" });
    // 16. The invite, then no connection while the second phone opens it, then the connection back.
    const link = found(step("16-invite-a", A, "testInvite"), "FLOW-INVITE");
    if (!link?.startsWith("https://ilov3u.love/pair#")) throw new Error("no invite link");
    step("16-order-invite-a", A, "testReadingOrder", { FLOW_SHOWING: "your invite is ready", FLOW_STEP: "your invite is ready" });
    await test("/__test/offline", { on: true });
    try {
      step("17-no-connection-b", B, "testSees", { FLOW_SHOWING: "couldn’t connect" }, { open: `ilov3u://pair#${secretOf(link)}` });
    } finally {
      await test("/__test/offline", { on: false });
    }
    step("18-connection-back-b", B, "testSees", { FLOW_SHOWING: "try again", FLOW_TAP: "try again", FLOW_THEN: `${NAME_A} invited you` });
    step("18-order-found-b", B, "testReadingOrder", { FLOW_SHOWING: `${NAME_A} invited you`, FLOW_STEP: "invited you" });
    step("19-join-b", B, "testJoin", { FLOW_PARTNER: NAME_A });
    const codeAs = found(step("19-safety-code-a", A, "testSafetyCode"), "FLOW-SAFETY");
    const codeBs = found(step("19-safety-code-b", B, "testSafetyCode"), "FLOW-SAFETY");
    results.push({ name: "19-codes-match", ok: Boolean(codeAs) && codeAs === codeBs, note: "60 digits, the same on both phones" });
    step("19-order-safety-a", A, "testReadingOrder", { FLOW_SHOWING: "your safety code", FLOW_STEP: "your safety code" });
    step("19-continue-a", A, "testCompareLater");
    step("19-continue-b", B, "testCompareLater");
    // Straight into the app on both phones, no link opened (the joiner came by the invite's link, to
    // /world/pair: not "you're already in a space").
    step("19-into-the-app-a", A, "testSees", { FLOW_SHOWING: "notes" });
    step("19-into-the-app-b", B, "testSees", { FLOW_SHOWING: "notes" });
    step("19-home-a", A, "testPartnerCard", { FLOW_PARTNER: NAME_B }, { open: "ilov3u://open/world/me/space" });
    step("19-home-b", B, "testPartnerCard", { FLOW_PARTNER: NAME_A }, { open: "ilov3u://open/world/me/space" });
    // 20-21. The same steps in settings: the safety code, a new recovery code (looked at, not made).
    step("20-settings-safety-code-a", A, "testSees", { FLOW_SHOWING: "your safety code" }, { open: "ilov3u://open/world/me/safety" });
    darkShot("20-settings-safety-code-dark-a", A);
    step("21-settings-recovery-a", A, "testSees", { FLOW_SHOWING: "make a new recovery code", FLOW_TAP: "make a new recovery code", FLOW_THEN: "a new recovery code" }, { open: "ilov3u://open/world/me/recovery" });
    // 22-23. The browser: an invite link where the app isn't, and the home page with its footer.
    const site = `http://127.0.0.1:${PORT}`;
    step("22-browser-invite-b", B, "testSafariInvite", { FLOW_COPY: "1", FLOW_SNAPS: SHOTS, FLOW_SNAP: "22-browser-invite-b" }, { open: `${site}/pair#${secretOf(link)}` });
    step("23-browser-home-b", B, "testSafariInvite", { FLOW_SHOWING: "a little world for two", FLOW_SNAPS: SHOTS, FLOW_SNAP: "23-browser-home-b" }, { open: `${site}/` });
    try {
      quiet("xcrun", ["simctl", "terminate", B, "com.apple.mobilesafari"]);
    } catch {
      // Already gone.
    }
    // 24-28. The small phone: the keyboard; a new phone for bun with the code typed by hand (a wrong
    // one first); starting over; five devices; the largest text.
    try {
      quiet("xcrun", ["simctl", "boot", C]);
    } catch {
      // Already booted.
    }
    quiet("xcrun", ["simctl", "bootstatus", C, "-b"]);
    quiet("xcrun", ["simctl", "ui", C, "content_size", "large"]);
    fresh(C, "c");
    step("24-keyboard-age-c", C, "testKeyboardUp", { FLOW_SIGNIN: "new person (development)", FLOW_SHOWING: "how old are you?", FLOW_FIELD: "the year you were born", FLOW_TEXT: "1990" });
    step("24-order-age-c", C, "testReadingOrder", { FLOW_SHOWING: "how old are you?", FLOW_STEP: "how old are you? (small phone)" });
    fresh(C, "c");
    step("25-new-phone-c", C, "testSees", { FLOW_SHOWING: "seat a (development)", FLOW_TAP: "seat a (development)", FLOW_THEN: "welcome back" });
    step("25-order-welcome-back-c", C, "testReadingOrder", { FLOW_SHOWING: "welcome back", FLOW_STEP: "welcome back" });
    step("25-typed-by-hand-c", C, "testRestoreTyped", { FLOW_CODE: codeA, FLOW_FIRST: "AAAABBBBCCCCDDDDEEEEFFFFGGGG", FLOW_SNAPS: SHOTS, FLOW_SNAP: "25-typed-by-hand-c" });
    step("25-keyboard-name-c", C, "testKeyboardUp", { FLOW_SHOWING: "what should your person call you?", FLOW_FIELD: "your name", FLOW_TEXT: NAME_A });
    // Starting over, on yet another fresh install for bun: the recovery code is asked first.
    fresh(C, "c");
    step("26-start-over-asked-c", C, "testSees", { FLOW_SHOWING: "seat a (development)", FLOW_TAP: "seat a (development)", FLOW_THEN: "welcome back" });
    step("26-start-over-c", C, "testSees", { FLOW_SHOWING: "welcome back", FLOW_TAP: "no code and no other device? start over", FLOW_THEN: "start over?" });
    step("26-order-start-over-c", C, "testReadingOrder", { FLOW_SHOWING: "start over?", FLOW_STEP: "start over?" });
    step("26-started-over-c", C, "testSees", { FLOW_SHOWING: "start over?", FLOW_TAP: "sign in again to start over (development)", FLOW_THEN: "a spare key, just in case" });
    // Five devices: seat b already signed in on five (made here), then this phone.
    await test("/__test/reset-limits", {});
    for (let i = 1; i <= 5; i += 1)
      await fetch(`${site}/api/auth/dev/sign-in`, { method: "POST", headers: { "content-type": "application/json", "x-ilov3u": "1", connection: "close" }, body: JSON.stringify({ seat: "b", device: { platform: "ios", label: `test phone ${i}` } }) });
    fresh(C, "c");
    step("27-five-devices-c", C, "testSees", { FLOW_SHOWING: "seat b (development)", FLOW_TAP: "seat b (development)", FLOW_THEN: "five devices already" });
    step("27-order-five-devices-c", C, "testReadingOrder", { FLOW_SHOWING: "five devices already", FLOW_STEP: "five devices already" });
    step("27-replaced-one-c", C, "testSees", { FLOW_SHOWING: "five devices already", FLOW_TAP: "test phone 1", FLOW_THEN: "a spare key, just in case" });
    // The largest text size (Settings → Accessibility → Larger Text), each step's picture.
    quiet("xcrun", ["simctl", "ui", C, "content_size", "accessibility-extra-extra-extra-large"]);
    fresh(C, "c");
    step("28-largest-text-c", C, "testFirstRun", { FLOW_NAME: NAME_C, FLOW_SNAPS: SHOTS, FLOW_SNAP: "28-largest-text-c" });
    quiet("xcrun", ["simctl", "ui", C, "content_size", "large"]);
    fs.writeFileSync(path.join(SHOTS, "reading-order.txt"), `${orders().join("\n\n")}\n`);
    results.push({ name: "29-reading-order", ok: orders().length >= 10, note: `${orders().length} steps read (reading-order.txt)` });
    const keyboards = (fs.existsSync(out) ? fs.readFileSync(out, "utf8") : "").split("\n").filter((line) => line.startsWith("FLOW-KEYBOARD "));
    results.push({ name: "29-keyboard", ok: keyboards.length === 2 && keyboards.every((line) => /field=true continue=true/.test(line)), note: keyboards.join(" / ") });
    const copied = (fs.existsSync(out) ? fs.readFileSync(out, "utf8") : "").includes("FLOW-COPIED yes");
    results.push({ name: "29-browser-copied", ok: copied, note: "“i have ilov3u already” copied the link (the clipboard, never ilov3u://)" });
    throw new SignInOnly();
  }
  if (PLUS) {
    if (process.env.ILOV3U_PLUS_TEST !== "1") throw new Error("ILOV3U_FLOW_PLUS needs ILOV3U_PLUS_TEST=1 (plus switched on in the build)");
    step("i01-intro-page-1-a", A, "testIntroShown");
    step("i02-intro-page-2-a", A, "testIntroNext", { FLOW_PAGE: "2" });
    step("i03-intro-page-3-a", A, "testIntroNext", { FLOW_PAGE: "3" });
    step("i04-intro-page-4-a", A, "testIntroNext", { FLOW_PAGE: "4" });
    step("i05-intro-swipe-back-a", A, "testIntroBack", { FLOW_PAGE: "3" });
    step("i05-intro-page-4-again-a", A, "testIntroNext", { FLOW_PAGE: "4" });
    step("i05-intro-page-5-a", A, "testIntroNext", { FLOW_PAGE: "5" });
    step("i06-intro-sign-in-a", A, "testIntroToSignIn");
    relaunch(A, "a");
    step("i07-relaunch-no-intro-a", A, "testIntroGone");
    // Pages 3 and 4 in the dark preview, on the second phone's own fresh intro (the app is light
    // unless a link says ?scheme=, src/lib/scheme.js).
    quiet("xcrun", ["simctl", "openurl", B, "ilov3u://open/world?scheme=dark"]);
    pause(4000);
    step("i03-intro-dark-page-1-b", B, "testIntroShown");
    step("i03-intro-dark-page-2-b", B, "testIntroNext", { FLOW_PAGE: "2" });
    step("i03-intro-page-3-b-dark", B, "testIntroNext", { FLOW_PAGE: "3" });
    step("i04-intro-page-4-b-dark", B, "testIntroNext", { FLOW_PAGE: "4" });
    // An invite opened while the intro is up on a fresh install: straight to the sign-in.
    step("i08-invite-skips-intro-b", B, "testIntroGone", {}, { open: "ilov3u://pair#flowInviteNotReal0123456789" });
    // The made-up invite forgotten: the second phone fresh again for its sign-up (its intro skipped there).
    quiet("xcrun", ["simctl", "terminate", B, BUNDLE]);
    quiet("xcrun", ["simctl", "uninstall", B, BUNDLE]);
    quiet("xcrun", ["simctl", "keychain", B, "reset"]);
    quiet("xcrun", ["simctl", "install", B, appPath]);
    relaunch(B, "b");
  }
  if (IPAD) {
    step("i01-intro-page-1-b", B, "testIntroShown");
    for (const page of ["2", "3", "4", "5"]) step(`i0${page}-intro-page-${page}-b`, B, "testIntroNext", { FLOW_PAGE: page });
    step("i06-intro-sign-in-b", B, "testIntroToSignIn");
  }
  if (MOCHI) {
    const chat = "ilov3u://open/world/chat";
    const us = "ilov3u://open/world/me";
    const mail = "ilov3u://open/world/mail";
    const duo = (game) => `ilov3u://open/world/play?duo=${game}`;
    const base = `http://127.0.0.1:${MOCHI_PORT}`;
    const mochiLog = path.join(WORK, "mochi.log");
    const mochiDir = path.join(WORK, "mochi");
    fs.rmSync(mochiDir, { recursive: true, force: true });
    fs.rmSync(mochiLog, { force: true });
    const mochiEnv = { ...process.env, ILOV3U_API: `http://127.0.0.1:${PORT}/api`, DEMO_PARTNER_KEY: MOCHI_KEY, DEMO_PARTNER_LINK: MOCHI_LINK, DEMO_PARTNER_PORT: String(MOCHI_PORT), DEMO_PARTNER_DIR: mochiDir, DEMO_PARTNER_CORE: path.join(ROOT, "core", "target", "debug", "mochi-core") };
    const startMochi = () => spawn(process.execPath, [path.join(ROOT, "tools", "demo-partner", "keep-alive.mjs")], { env: mochiEnv, stdio: ["ignore", fs.openSync(mochiLog, "a"), fs.openSync(mochiLog, "a")] });
    let keeper = startMochi();
    process.on("exit", () => stopMochi());
    const stopMochi = () => {
      keeper.kill("SIGKILL");
      try {
        execFileSync("pkill", ["-9", "-f", path.join(ROOT, "tools", "demo-partner", "mochi.mjs")]);
      } catch {}
    };
    pause(2500);
    const logText = () => (fs.existsSync(mochiLog) ? fs.readFileSync(mochiLog, "utf8") : "");
    const count = (re) => (logText().match(re) ?? []).length;
    const ANSWER = / answered | played | declined /g;
    const ANSWER_LINE = / answered | played | declined /;
    // One row: the reviewer's action; then mochi's answer (`answers` more lines in its log within
    // 60 s); then a picture of where the answer shows.
    // ILOV3U_FLOW_MOCHI_FROM=16: the table's rows before 16 are skipped (a run again after a fix).
    const from = Number(process.env.ILOV3U_FLOW_MOCHI_FROM || 0);
    // ILOV3U_FLOW_MOCHI_TO=N: rows after N skipped too (one row again, after a fix).
    const to = Number(process.env.ILOV3U_FLOW_MOCHI_TO || 99);
    const row = (name, sim, test, extra = {}, opts = {}, { answers = 1, snap = chat, wait = 60000 } = {}) => {
      const n = Number(name.slice(0, 2));
      if (n >= 10 && (n < from || n > to)) return log(`${name}: skipped (ILOV3U_FLOW_MOCHI_FROM=${from}, _TO=${to})`);
      const before = count(ANSWER);
      if (test) step(name, sim, test, extra, opts);
      const until = Date.now() + wait;
      while (count(ANSWER) < before + answers && Date.now() < until) pause(1000);
      const got = count(ANSWER) - before;
      pause(4000);
      if (snap) {
        quiet("xcrun", ["simctl", "openurl", sim, snap]);
        pause(3500);
      }
      const file = shot(`${name}-answer`, sim);
      const lines = logText().split("\n").filter((l) => ANSWER_LINE.test(l)).slice(-Math.max(got, 1)).map((l) => l.replace(/^\S+ /, "").replace(/ m[0-9a-f]{8}/, ""));
      results.push({ name: `${name}-answer`, ok: got >= answers, file, note: lines.join(" / ") });
      log(`${name}: mochi ${got >= answers ? "answered" : "DID NOT answer"} (${lines.join(" / ")})`);
      if (got < answers) throw new Error(`${name}: mochi didn't answer`);
    };
    const inviteLink = async () => (await (await fetch(`${base}/r/${MOCHI_LINK}`)).text()).match(/https:\/\/ilov3u\.love\/pair#[A-Za-z0-9_-]+/)?.[0];
    const join = async (sim, who, name) => {
      step(`01-sign-up-${who}`, sim, "testSignUp", { FLOW_NAME: name });
      // The review link, as the reviewer sees it in Safari (each visit makes its own invite).
      quiet("xcrun", ["simctl", "openurl", sim, `${base}/r/${MOCHI_LINK}`]);
      pause(6000);
      results.push({ name: `02-review-link-${who}`, ok: true, file: shot(`02-review-link-${who}`, sim) });
      // The page's "open in the app" (on a phone, its button is the universal link).
      const link = await inviteLink();
      if (!link) throw new Error("the review link gave no invite");
      step(`03-join-${who}`, sim, "testJoin", { FLOW_PARTNER: "mochi" }, { open: `ilov3u://pair#${link.split("#")[1]}` });
      step(`04-compare-later-${who}`, sim, "testCompareLater");
    };
    await join(A, "a", NAME_A);
    pause(8000);
    // What mochi brought: its picture, a feeling and battery, its first message, jar notes and
    // letters, a little shrine.
    step("05-card-a", A, "testPartnerCard", { FLOW_PARTNER: "mochi" }, { open: "ilov3u://open/world/me/space" });
    results.push({ name: "05-first-message-a", ok: true, file: (quiet("xcrun", ["simctl", "openurl", A, chat]), pause(4000), shot("05-first-message-a", A)) });
    step("05-feeling-a", A, "testSeesToday", { FLOW_FEELING: "happy", FLOW_BATTERY: "6" }, { open: us });
    results.push({ name: "05-mail-a", ok: true, file: (quiet("xcrun", ["simctl", "openurl", A, mail]), pause(4000), shot("05-mail-a", A)) });
    results.push({ name: "05-shrine-a", ok: true, file: (quiet("xcrun", ["simctl", "openurl", A, "ilov3u://open/world?at=top"]), pause(5000), shot("05-shrine-a", A)) });
    step("05-shrine-for-you-a", A, "testSees", { FLOW_SHOWING: "you", FLOW_TAP: "you" }, { open: "ilov3u://open/world?at=top", soft: true });

    // ILOV3U_FLOW_MOCHI_439=1 (#439): only the six small things, then stop. 2 and 5 are the pictures
    // above (the shrine for them: flowers and "for you, from mochi"; its drawing in the chat header
    // and on Us). A row that fails here is noted and the run goes on.
    const photo = path.join(WORK, "mochi-cat.png");
    fs.copyFileSync(path.join(os.homedir(), "ilov3u-agent", "in", "116-captures", "demo", "cat.png"), photo);
    if (process.env.ILOV3U_FLOW_MOCHI_439 === "1") {
      const tryRow = (...args) => {
        try {
          row(...args);
        } catch (error) {
          results.push({ name: `${args[0]}-answer`, ok: false, note: String(error.message).slice(0, 200) });
          log(`${args[0]}: ${error.message}`);
        }
      };
      // ILOV3U_FLOW_MOCHI_439_ROWS=81,82: only those rows (a short run again after a fix).
      const rows439 = (process.env.ILOV3U_FLOW_MOCHI_439_ROWS || "").split(",").filter(Boolean).map(Number);
      const want = (n) => !rows439.length || rows439.includes(n);
      // 1. Here while it runs: the chat header says "active".
      if (want(80)) step("80-active-a", A, "testSeesPresence", { FLOW_STATE: "active", FLOW_WAIT: "60" }, { open: chat, soft: true });
      // 3. The same kind twice within a minute: the first answered, the second only a heart.
      // (The second straight after the first: a row's own waits would take it past the minute.)
      if (want(81)) {
        tryRow("81-jar-note-1", A, "testFillJar", { FLOW_TEXT: "you're a very good demo, mochi" }, { open: "ilov3u://open/world/mail?compose=jar" }, { answers: 0, wait: 1000, snap: null });
        tryRow("81-jar-note-2", A, "testFillJar", { FLOW_TEXT: "and one more for your jar" }, { open: "ilov3u://open/world/mail?compose=jar" }, { answers: 2, snap: chat });
      }
      // A new chat look is two changes at once (colour and bubbles): one line, not two.
      if (want(82)) tryRow("82-chat-look", A, "testPickChatLook", { FLOW_THEME: "cream", FLOW_BUBBLE: "paper notes" }, { open: chat }, { answers: 2 });
      // 4. A flood: five messages at once get a written answer at most every 3 seconds, the rest hearts.
      if (want(83)) tryRow("83-flood", A, "testChatBurst", { FLOW_TEXTS: "mochi|are you there|hello|hellooo|hi hi" }, { open: chat }, { answers: 5, wait: 40000 });
      // 6. What #437 hadn't seen: a sticker, a new photo, the streak, paper boats, the teacup, the other makes.
      if (want(84)) tryRow("84-sticker", A, "testPasteSticker", {}, { open: chat, soft: true });
      if (want(85)) quiet("xcrun", ["simctl", "addmedia", A, photo]);
      if (want(85)) tryRow("85-new-photo", A, "testCardPhoto", {}, { open: us, soft: true });
      // The streak's line comes with a new day's first message: mochi stopped, its memory of their
      // last day set one day back (the run can't wait for midnight), started again, a message.
      if (want(86)) {
      stopMochi();
      pause(1500);
      const stateFile = path.join(mochiDir, "state.json");
      const saved = JSON.parse(fs.readFileSync(stateFile, "utf8"));
      const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
      for (const acct of Object.values(saved.accounts)) acct.lastTheirDay = yesterday;
      fs.writeFileSync(stateFile, JSON.stringify(saved));
      keeper = startMochi();
      pause(4000);
      tryRow("86-streak", A, "testChatSend", { FLOW_TEXT: "good morning mochi" }, { open: chat });
      }
      if (want(87)) {
      step("87-boats-challenge-a", A, "testDuoOpen", { FLOW_START: "challenge", FLOW_EXPECT: "ready ♡|shuffle" }, { open: duo("paper-boats"), soft: true });
      tryRow("87-boats-ready", A, "testDuoTaps", { FLOW_TAPS: "ready", FLOW_EXPECT: "tap a square|waiting" }, { open: duo("paper-boats"), soft: true }, { snap: duo("paper-boats"), wait: 60000 });
      tryRow("87-boats-throw", A, "testDuoTaps", { FLOW_TAPS: "row 3, column 3|row 3, column 3", FLOW_EXPECT: "tap a square|splash|hit" }, { open: duo("paper-boats"), soft: true }, { snap: duo("paper-boats"), wait: 60000 });
      }
      if (want(88)) tryRow("88-teacup", A, "testDuoTaps", { FLOW_TAPS: "the cup in place 1|shuffle for me", FLOW_SEND: "send to", FLOW_EXPECT: "sent" }, { open: duo("teacup-shuffle"), soft: true }, { answers: 2, snap: duo("teacup-shuffle"), wait: 90000 });
      if (want(89)) tryRow("89-fortune", A, "testDuoTaps", { FLOW_TYPE: "you will have a lovely day", FLOW_AWAY: "a fortune for you", FLOW_SEND: "send to", FLOW_EXPECT: "sent" }, { open: duo("fortune-send"), soft: true }, { snap: duo("fortune-send"), wait: 90000 });
      if (want(90)) tryRow("90-colour", A, "testDuoTaps", { FLOW_TAPS: "a drop more rose|a drop more rose|a drop more sky", FLOW_TYPE: "the sea at six", FLOW_AWAY: "colour club", FLOW_SEND: "send to", FLOW_EXPECT: "sent" }, { open: duo("colour-club"), soft: true }, { snap: duo("colour-club"), wait: 90000 });
      if (want(91)) tryRow("91-quiz", A, "testQuizWrite", { FLOW_QUESTION: "what's my favourite colour?", FLOW_CHOICES: "pink|blue", FLOW_PICK: "1", FLOW_EXPECT: "sent" }, { open: duo("quizzes"), soft: true }, { snap: duo("quizzes"), wait: 90000 });
      if (want(92)) quiet("xcrun", ["simctl", "addmedia", A, photo]);
      if (want(92)) tryRow("92-pieces", A, "testPiecesSend", { FLOW_CAPTION: "us", FLOW_EXPECT: "sent" }, { open: duo("us-in-pieces"), soft: true }, { snap: duo("us-in-pieces"), wait: 90000 });
      results.push({ name: "93-health", ok: true, note: JSON.stringify(await (await fetch(`${base}/health`)).json()) });
      stopMochi();
      throw new SignInOnly();
    }

    // The table, row by row.
    row("10-message", A, "testChatSend", { FLOW_TEXT: "hi mochi! i love you" }, { open: chat });
    quiet("xcrun", ["simctl", "addmedia", A, photo]);
    row("11-photo", A, "testSendAlbum", { FLOW_COUNT: "1", FLOW_TOTAL: "1" }, { open: chat });
    const videoTool = path.join(WORK, "make-sample-video");
    if (from <= 12 && to >= 12) {
    run("swiftc", ["-O", "-o", videoTool, path.join(ROOT, "ios", "scripts", "make-sample-video.swift")], { stdio: "ignore" });
    const video = path.join(WORK, "mochi-sample.mp4");
    fs.rmSync(video, { force: true });
    run(videoTool, [video], { stdio: "ignore" });
    quiet("xcrun", ["simctl", "addmedia", A, video]);
    }
    row("12-video", A, "testSendAlbum", { FLOW_COUNT: "1", FLOW_TOTAL: "1" }, { open: chat });
    row("13-voice", A, "testVoiceNote", { FLOW_SECONDS: "3" }, { open: chat, soft: true });
    quiet("xcrun", ["simctl", "addmedia", A, photo]);
    row("14-view-once", A, "testSendOncePhoto", {}, { open: chat });
    row("15-reaction", A, "testReactAndReply", { FLOW_TEXT: "hi, i'm mochi" }, { open: chat });
    row("16-own-emoji-made", A, "testMakeEmoji", { FLOW_NAME: "nap" }, { open: chat });
    // The emoji panel from making it stays open; a fresh start shows the chat alone.
    if (from <= 16) relaunch(A, "a");
    row("16-own-emoji-reaction", A, "testReactWithEmoji", { FLOW_NAME: "nap" }, { open: chat });
    row("17-signal", A, "testSendSignal", { FLOW_SIGNAL: "a big hug" }, { open: chat });
    row("18-feeling-low", A, "testSetToday", { FLOW_FEELING: "sad", FLOW_BATTERY: "2" }, { open: us });
    row("19-letter", A, "testWriteLetter", { FLOW_TITLE: "for mochi", FLOW_TEXT: "a little letter to see what you do with it. have a lovely day." }, { open: "ilov3u://open/world/mail?compose=letter" }, { snap: mail });
    row("20-jar-note", A, "testFillJar", { FLOW_TEXT: "you're a very good demo, mochi" }, { open: "ilov3u://open/world/mail?compose=jar" }, { snap: mail });
    row("21-shrine", A, "testShrineGestures", { FLOW_OFFERING: "a flower" }, { open: "ilov3u://open/world?at=ledge", soft: true }, { snap: "ilov3u://open/world?at=ledge" });
    row("22-next-hug", A, "testSetMeeting", {}, { open: "ilov3u://open/world/me/widgets" });
    row("23-distance", A, "testDistanceOn", { FLOW_SHOWING: "distance shows once they turn it on too" }, { open: "ilov3u://open/world/me/meet" }, { snap: "ilov3u://open/world/me/meet" });
    row("24-bouquet", A, "testBouquetGive", { FLOW_FLOWERS: "5", FLOW_EXPECT: "sent ♡" }, { open: "ilov3u://open/world/play?game=bouquet" }, { answers: 1, snap: chat });
    if (from <= 24 && to >= 24) step("24-bouquet-back-a", A, "testDuoOpen", { FLOW_START: "open it", FLOW_EXPECT: "a bouquet, just for you|make one back" }, { open: duo("bouquet-gift"), soft: true });
    row("25-doodle", A, "testDoodleDraw", { FLOW_START: "let’s play", FLOW_EXPECT: "mochi’s guessing|waiting for mochi’s guess" }, { open: duo("doodle-post") }, { answers: 2, wait: 90000 });
    // The reviewer challenges and goes first; mochi answers each piece with its own.
    for (const [n, column] of [[1, "4"], [2, "3"], [3, "5"]]) row(`26-four-in-a-row-${n}`, A, "testDuoColumn", { FLOW_COLUMN: column, ...(n === 1 ? { FLOW_START: "challenge" } : {}) }, { open: duo("four-in-a-row") }, { snap: duo("four-in-a-row") });
    // Hush, live: mochi stays here, holds ready and lays its card down in its own time (it may go first).
    if (from <= 27 && to >= 27) {
    const hushBefore = count(/ played hush /g);
    step("27-hush-ready-a", A, "testHushReady", { FLOW_START: "start together", FLOW_EXPECT: "hold to begin|mochi is ready" }, { open: duo("hush") });
    step("27-hush-play-a", A, "testHushPlay", { FLOW_EXPECT: "played so far|level|hold" });
    for (const until = Date.now() + 30000; !/ played hush play/.test(logText()) && Date.now() < until; ) pause(1000);
    const hushLines = logText().split("\n").filter((l) => / played hush /.test(l)).map((l) => l.replace(/^\S+ /, "").replace(/ m[0-9a-f]{8}/, ""));
    results.push({ name: "27-hush-answer", ok: count(/ played hush /g) - hushBefore >= 2 && / played hush play/.test(logText()), file: shot("27-hush-answer", A), note: hushLines.join(" / ") });
    log(`27-hush: ${hushLines.join(" / ")}`);
    }

    // Never quiet: a song link, a GIF, an edit, an unsend, a new chat look.
    row("30-song-link", A, "testChatSend", { FLOW_TEXT: "https://music.apple.com/us/album/a/1?i=2" }, { open: chat, soft: true });
    row("31-gif", A, "testSendGif", { FLOW_GIF: "cute cat" }, { open: chat });
    // The edit step changes a message already in the chat: it goes first, then its edit, each answered.
    row("32-to-edit", A, "testChatSend", { FLOW_TEXT: "see you at 7" }, { open: chat });
    row("32-edit", A, "testEditMessage", { FLOW_TEXT: "see you at 7", FLOW_EDIT: "see you at 8" }, { open: chat });
    row("33-unsend", A, "testUnsend", { FLOW_TEXT: "see you at 8" }, { open: chat });
    row("34-chat-look", A, "testPickChatLook", { FLOW_THEME: "cream", FLOW_BUBBLE: "paper notes" }, { open: chat });

    // It survives: stopped, a message while it's down, started again; the answer comes late.
    if (from <= 42 && to >= 40) {
    stopMochi();
    pause(2000);
    row("40-while-down", A, "testChatSend", { FLOW_TEXT: "are you asleep, mochi?" }, { open: chat }, { answers: 0, wait: 1000 });
    pause(8000);
    keeper = startMochi();
    row("41-after-restart", A, null, {}, {}, { answers: 1, wait: 60000 });
    const health = await (await fetch(`${base}/health`)).json();
    results.push({ name: "42-health", ok: health.ok === true && Boolean(health.lastAnsweredAt), note: JSON.stringify(health) });
    }

    // The safety side: a report of mochi's message goes as any report, and mochi goes on.
    if (from <= 51 && to >= 50) step("50-report-a", A, "testReportFromMessage", { FLOW_TEXT: "hi, i'm mochi" }, { open: chat });
    row("51-after-report", A, "testChatSend", { FLOW_TEXT: "still there?" }, { open: chat });

    // A second reviewer at the same time: their own mochi.
    if (from <= 61 && to >= 60) {
    await join(B, "b", NAME_B);
    pause(8000);
    row("60-second-reviewer", B, "testChatSend", { FLOW_TEXT: "hello mochi, it's me" }, { open: chat });
    results.push({ name: "61-first-still-own-a", ok: true, file: (quiet("xcrun", ["simctl", "openurl", A, chat]), pause(4000), shot("61-first-still-own-a", A)) });
    }

    // Leaving: the app closes the space; mochi lets it go; the link works again.
    if (to < 70) {
      stopMochi();
      throw new SignInOnly();
    }
    const closedBefore = count(/ closing /g);
    step("70-leave-a", A, "testLeave", {}, { open: "ilov3u://open/world/me/space", faceId: true });
    const until = Date.now() + 40000;
    while (count(/ closing /g) === closedBefore && Date.now() < until) pause(1000);
    results.push({ name: "71-mochi-let-go", ok: count(/ closing /g) > closedBefore, note: logText().split("\n").filter((l) => / closing /.test(l)).slice(-1)[0] ?? "" });
    // The reviewer left, so their screen says so, and they can still block mochi (its old account).
    step("72-closed-a", A, "testSees", { FLOW_SHOWING: "You left this space." }, { open: "ilov3u://open/world/me/space" });
    step("73-block-a", A, "testSees", { FLOW_SHOWING: "block mochi", FLOW_TAP: "block mochi", FLOW_THEN: "mochi can’t invite you" }, { open: "ilov3u://open/world/me/space" });
    // The link again, in Safari: a fresh invite from a fresh mochi.
    quiet("xcrun", ["simctl", "openurl", A, `${base}/r/${MOCHI_LINK}`]);
    pause(6000);
    const again = await fetch(`${base}/r/${MOCHI_LINK}`);
    results.push({ name: "74-link-again-a", ok: again.status === 200 && /pair#/.test(await again.text()), file: shot("74-link-again-a", A), note: `status ${again.status}` });
    results.push({ name: "75-health-after", ok: true, note: JSON.stringify(await (await fetch(`${base}/health`)).json()) });
    stopMochi();
    throw new SignInOnly();
  }
  if (B16) {
    const snaps = (name) => ({ FLOW_SNAPS: SHOTS, FLOW_SNAP: name });
    const still = (sim) => quiet("xcrun", ["simctl", "status_bar", sim, "override", "--time", "9:41", "--batteryState", "charged", "--batteryLevel", "100"]);
    // (Dark is a preview a link turns on: src/lib/scheme.js.)
    const look = (sim, how) => (quiet("xcrun", ["simctl", "openurl", sim, `ilov3u://open/world?scheme=${how}`]), pause(5000));
    const seatA = "seat a (development)";
    const tour = (sim, who) => {
      still(sim);
      look(sim, "dark");
      step(`01-intro-dark-${who}`, sim, "testIntroShown");
      look(sim, "light");
      step(`02-intro-${who}`, sim, "testIntroTour", snaps(`02-intro-${who}`));
      step(`03-sign-in-dark-${who}`, sim, "testSees", { FLOW_SHOWING: "a little world" }, { open: "ilov3u://open/world?scheme=dark" });
      look(sim, "light");
    };
    // Same picture? The share of points that differ, of the whole glass.
    const same = (name) => {
      const [one, two] = ["1-before", "4-after"].map((part) => {
        const bmp = path.join(WORK, `${part}.bmp`);
        quiet("sips", ["-s", "format", "bmp", path.join(SHOTS, `${name}-${part}.png`), "--out", bmp]);
        return fs.readFileSync(bmp);
      });
      let off = one.length === two.length ? 0 : one.length;
      for (let i = 200; i < Math.min(one.length, two.length); i += 4) if (Math.abs(one[i] - two[i]) > 12) off += 1;
      results.push({ name: `${name}-same`, ok: one.length === two.length, note: `${((off * 400) / one.length).toFixed(3)} % of the points differ` });
    };
    const keyboard = (name, sim, extra, options) => {
      step(name, sim, "testKeyboardSlides", { ...extra, ...snaps(name) }, { ...options, soft: true });
      if (fs.existsSync(path.join(SHOTS, `${name}-4-after.png`))) same(name);
    };
    const short = process.env.ILOV3U_FLOW_B16 === "2";
    if (!short) tour(A, "a");
    tour(B, "b");
    step("04-steps-a", A, "testFirstRun", { FLOW_SIGNIN: seatA, FLOW_YEAR: "none", FLOW_NAME: NAME_A, ...snaps("04-steps-a") });
    step("04-steps-b", B, "testFirstRun", { FLOW_NAME: NAME_B, ...snaps("04-steps-b") });
    const paste = { FLOW_SHOWING: "you’ve got an invite?", FLOW_FIELD: "the invite link", FLOW_BUTTON: "open the invite", FLOW_HEADING: "tap the link" };
    for (const [who, sim] of short ? [] : [["a", A], ["b", B]]) {
      step(`05-join-${who}`, sim, "testSees", { FLOW_SHOWING: "now for your person", FLOW_TAP: "i have an invite", FLOW_THEN: "you’ve got an invite?" });
      keyboard(`06-kb-invite-${who}`, sim, paste);
      step(`06-back-${who}`, sim, "testSees", { FLOW_SHOWING: "you’ve got an invite?", FLOW_TAP: "back", FLOW_THEN: "now for your person" });
    }
    const invite = found(step("07-invite-a", A, "testInvite"), "FLOW-INVITE");
    if (!invite?.startsWith("https://ilov3u.love/pair#")) throw new Error("no invite link");
    step("08-opened-b", B, "testSees", { FLOW_SHOWING: `${NAME_A} invited you` }, { open: `ilov3u://pair#${invite.split("#")[1]}` });
    step("09-join-b", B, "testJoin", { FLOW_PARTNER: NAME_A });
    step("10-safety-code-a", A, "testSafetyCode");
    step("10-safety-code-b", B, "testSafetyCode");
    step("10-continue-a", A, "testCompareLater");
    step("10-continue-b", B, "testCompareLater");
    for (const text of ["good morning", "did you sleep well?", "i made tea", "and toast", "come over later?", "i’ll bring the blanket"]) step("11-chat-a", A, "testChatSend", { FLOW_TEXT: text }, { open: "ilov3u://open/world/chat" });
    const chat = "ilov3u://open/world/chat";
    const letter = "ilov3u://open/world/mail?compose=letter";
    // ILOV3U_FLOW_HOLD=<a file>: the two paired phones and their server stay up while it exists.
    for (const hold = process.env.ILOV3U_FLOW_HOLD; hold && fs.existsSync(hold); ) await new Promise((done) => setTimeout(done, 2000));
    for (const [who, sim, other] of [["a", A, NAME_B], ["b", B, NAME_A]]) {
      keyboard(`12-kb-chat-${who}`, sim, { FLOW_SHOWING: "Message", FLOW_FIELD: "Message", FLOW_HEADING: "i’ll bring the blanket" }, { open: chat });
      keyboard(`13-kb-letter-title-${who}`, sim, { FLOW_SHOWING: "a new letter", FLOW_FIELD: "title", FLOW_BUTTON: "seal it", FLOW_HEADING: "a new letter" }, { open: letter });
      keyboard(`13-kb-letter-${who}`, sim, { FLOW_SHOWING: "a new letter", FLOW_FIELD: "the letter", FLOW_BUTTON: "seal it", FLOW_HEADING: "a new letter", FLOW_TALL: "1", FLOW_TEXT: "dear you,\n\nit rained all day\n\nand i thought of\n\nthe blue umbrella\n\nand the\n\nlast bus home" });
      step(`14-editor-${who}`, sim, "testSees", { FLOW_SHOWING: "light a candle", FLOW_TAP: `Decorate ${other}’s shrine`, FLOW_THEN: `${other}’s shrine`, FLOW_CLOSE_FIRST: "1" }, { open: "ilov3u://open/world" });
      keyboard(`14-kb-name-${who}`, sim, { FLOW_SHOWING: `${other}’s shrine`, FLOW_FIRST: "name", FLOW_FIELD: "what you call", FLOW_BUTTON: "save", FLOW_HEADING: `${other}’s shrine` });
      keyboard(`14-kb-caption-${who}`, sim, { FLOW_SHOWING: `${other}’s shrine`, FLOW_FIRST: "caption", FLOW_FIELD: "a line under", FLOW_BUTTON: "save", FLOW_HEADING: `${other}’s shrine` });
    }
    const third = process.env.ILOV3U_FLOW_THIRD;
    if (third) {
      for (const sim of [A, B]) quiet("xcrun", ["simctl", "shutdown", sim]);
      ready(third);
      quiet("xcrun", ["simctl", "launch", third, BUNDLE, ...APP_ARGS]);
      tour(third, "max");
      step("04-steps-max", third, "testFirstRun", { FLOW_NAME: NAME_B, ...snaps("04-steps-max") });
      step("05-join-max", third, "testSees", { FLOW_SHOWING: "now for your person", FLOW_TAP: "i have an invite", FLOW_THEN: "you’ve got an invite?" });
      step("06-back-max", third, "testSees", { FLOW_SHOWING: "you’ve got an invite?", FLOW_TAP: "back", FLOW_THEN: "now for your person" });
      step("07-invite-max", third, "testInvite");
    }
    throw new SignInOnly();
  }
  if (B18) {
    const snaps = (name) => ({ FLOW_SNAPS: SHOTS, FLOW_SNAP: name });
    const home = { open: "ilov3u://open/world" };
    const soft = { ...home, soft: true };
    // A soft step that stopped can leave the editor open: the next one starts from the app's first screen.
    // (ILOV3U_FLOW_ONLY=10,13,17: only those.)
    const walk = (...args) => {
      if (!want(args[0].slice(0, 2))) return;
      step(...args);
      if (!results.at(-1).ok) relaunch(args[1], args[1] === A ? "a" : "b");
    };
    const look = (sim, how) => (quiet("xcrun", ["simctl", "openurl", sim, `ilov3u://open/world?scheme=${how}`]), pause(4000));
    const still = (name, sim, link) => want(name.slice(0, 2)) && (quiet("xcrun", ["simctl", "openurl", sim, link]), pause(5000), results.push({ name, ok: true, file: shot(name, sim) }));
    for (const sim of [A, B]) quiet("xcrun", ["simctl", "status_bar", sim, "override", "--time", "9:41", "--batteryState", "charged", "--batteryLevel", "100"]);
    step("01-seat-a", A, "testFirstRun", { FLOW_SIGNIN: "seat a (development)", FLOW_YEAR: "none", FLOW_NAME: NAME_A });
    const invite = found(step("02-invite-a", A, "testInvite"), "FLOW-INVITE");
    if (!invite?.startsWith("https://ilov3u.love/pair#")) throw new Error("no invite link");
    step("03-invite-first-b", B, "testInviteFirst");
    step("04-join-b", B, "testJoin", { FLOW_PARTNER: NAME_A }, { open: `ilov3u://pair#${invite.split("#")[1]}` });
    step("05-safety-code-a", A, "testSafetyCode");
    step("05-safety-code-b", B, "testSafetyCode");
    step("05-continue-a", A, "testCompareLater");
    step("05-continue-b", B, "testCompareLater");
    const demo = path.join(WORK, "b18-portrait.png");
    fs.writeFileSync(demo, fs.readFileSync(path.join(os.homedir(), "ilov3u-agent", "in", "116-captures", "demo", "mochi-portrait.png")));
    quiet("xcrun", ["simctl", "addmedia", A, demo]);
    walk("10-frames-a", A, "testShrineV3Looks", { FLOW_PHOTO: "1", FLOW_FRAMES: process.env.ILOV3U_FLOW_FRAMES || "simple|crochet|satin ribbon|lace|gold filigree|flower wreath|drifting stars|rising hearts|pearls|fairy lights|drifting petals", FLOW_BACKDROPS: process.env.ILOV3U_FLOW_BACKDROPS || "gingham|starry night|clouds|little hearts|bubbles|candy stripes|moonlit", FLOW_SAVE: "1", ...snaps("10") }, soft);
    walk("11-words-a", A, "testShrineV3Words", { FLOW_NAME: "mochi", FLOW_TEXT: "the calmest blue in every room", ...snaps("11") }, soft);
    walk("12-song-a", A, "testShrineV3Song", snaps("12"), soft);
    walk("13-gifts-a", A, "testShrineV3Gifts", snaps("13"), soft);
    walk("14-swiped-a", A, "testSees", { FLOW_SHOWING: "light a candle", FLOW_SWIPE: "3", ...snaps("14") }, soft);
    look(A, "dark");
    walk("15-dark-a", A, "testSees", { FLOW_SHOWING: "light a candle", FLOW_SWIPE: "2", ...snaps("15") }, soft);
    look(A, "light");
    still("16-own-light-b", B, "ilov3u://open/world?whose=mine");
    walk("17-own-b", B, "testSees", { FLOW_SHOWING: "light one back", FLOW_WAIT: "120", FLOW_SWIPE: "2", ...snaps("17") }, { open: "ilov3u://open/world?whose=mine", soft: true });
    // A night scene in the light scheme (the clock turns white), then the real motion, not the still mode.
    walk("18-night-a", A, "testShrineV3Looks", { FLOW_FRAMES: "drifting stars", FLOW_BACKDROPS: "moonlit", FLOW_SAVE: "1", ...snaps("18") }, soft);
    still("19-chat-after-night-a", A, "ilov3u://open/world/chat");
    const real = (name, link) => {
      if (!want(name.slice(0, 2))) return;
      execFileSync("xcrun", ["simctl", "launch", "--terminate-running-process", A, BUNDLE, ...REAL_OPENING], { stdio: "ignore" });
      pause(12000);
      still(name, A, link);
    };
    real("20-motion-night-a", "ilov3u://open/world");
    still("21-motion-ledge-a", A, "ilov3u://open/world?at=ledge");
    // Their own video behind the shrine.
    const video = process.env.ILOV3U_FLOW_VIDEO;
    if (video) {
      relaunch(A, "a");
      quiet("xcrun", ["simctl", "addmedia", A, video]);
      step("22-video-a", A, "testShrineV3Looks", { FLOW_FRAMES: "fairy lights", FLOW_OWN: "1", FLOW_SAVE: "1", ...snaps("22") }, soft);
      real("23-motion-video-a", "ilov3u://open/world");
    }
    throw new SignInOnly();
  }
  if (B509) {
    for (const sim of [A, B]) quiet("xcrun", ["simctl", "status_bar", sim, "override", "--time", "9:41", "--batteryState", "charged", "--batteryLevel", "100"]);
    step("01-seat-a", A, "testFirstRun", { FLOW_SIGNIN: "seat a (development)", FLOW_YEAR: "none", FLOW_NAME: NAME_A });
    const invite = found(step("02-invite-a", A, "testInvite"), "FLOW-INVITE");
    if (!invite?.startsWith("https://ilov3u.love/pair#")) throw new Error("no invite link");
    step("03-invite-first-b", B, "testInviteFirst");
    step("04-join-b", B, "testJoin", { FLOW_PARTNER: NAME_A }, { open: `ilov3u://pair#${invite.split("#")[1]}` });
    step("05-continue-a", A, "testCompareLater");
    step("05-continue-b", B, "testCompareLater");
    fs.writeFileSync(path.join(WORK, "hold.json"), JSON.stringify({ A, B, port: PORT, xctestrun, testData, shots: SHOTS, out, args: APP_ARGS, appPath }));
    log("holding");
    for (const hold = process.env.ILOV3U_FLOW_HOLD; hold && fs.existsSync(hold); ) await new Promise((done) => setTimeout(done, 2000));
    throw new SignInOnly();
  }
  if (B503) {
    const chat = { open: "ilov3u://open/world/chat" };
    const now = (name, sim) => results.push({ name, ok: true, file: shot(name, sim) });
    const snaps = (name) => ({ FLOW_SNAPS: SHOTS, FLOW_SNAP: name });
    const soft = { soft: true };
    for (const sim of [A, B]) quiet("xcrun", ["simctl", "status_bar", sim, "override", "--time", "9:41", "--batteryState", "charged", "--batteryLevel", "100"]);
    step("01-seat-a", A, "testFirstRun", { FLOW_SIGNIN: "seat a (development)", FLOW_YEAR: "none", FLOW_NAME: NAME_A });
    const invite = found(step("02-invite-a", A, "testInvite"), "FLOW-INVITE");
    if (!invite?.startsWith("https://ilov3u.love/pair#")) throw new Error("no invite link");
    step("03-invite-first-b", B, "testInviteFirst");
    step("04-join-b", B, "testJoin", { FLOW_PARTNER: NAME_A }, { open: `ilov3u://pair#${invite.split("#")[1]}` });
    step("05-safety-code-a", A, "testSafetyCode");
    step("05-safety-code-b", B, "testSafetyCode");
    step("05-continue-a", A, "testCompareLater");
    step("05-continue-b", B, "testCompareLater");
    // Request 506: ILOV3U_FLOW_ONLY=506, drawing on their lock screen from start to end, then switched off.
    if (ONLY.includes("506")) {
      const lock = { open: "ilov3u://open/world/draw?on=lock" };
      const group = quiet("xcrun", ["simctl", "get_app_container", B, BUNDLE, "group.love.ilov3u.app"]).trim();
      const pref = (key) => {
        try {
          return quiet("plutil", ["-extract", key, "raw", "-o", "-", path.join(group, "Library", "Preferences", "group.love.ilov3u.app.plist")]).trim();
        } catch {
          return ""; // Not written yet.
        }
      };
      const newest = () => pref("loveNoteShown").match(/[0-9a-f-]{36}/i)?.[0]?.toLowerCase() ?? null;
      const came = (name, before) => {
        let id = newest();
        for (const deadline = Date.now() + 60_000; (!id || id === before) && Date.now() < deadline; id = newest()) pause(500);
        if (!id || id === before) throw new Error(`${name}: no new drawing in the partner's store`);
        results.push({ name, ok: true, note: "in the partner's store" });
        return id;
      };
      step("30-chat-b", B, "testSees", { FLOW_SHOWING: "Message" }, chat);
      step("31-draw-lock-a", A, "testDrawNote", snaps("31-draw-lock-a"), lock);
      step("32-arrives-wiped-b", B, "testDrawnArrives", { FLOW_ASK: "1", ...snaps("32-arrives-wiped-b") });
      step("33-draw-back-b", B, "testDrawNote", snaps("33-draw-back-b"), lock);
      step("34-answer-a", A, "testDrawnArrives", { FLOW_ASK: "1", ...snaps("34-answer-a") });
      let before = newest();
      step("35-draw-again-a", A, "testDrawNote", {}, lock);
      const id = came("35-came-b", before);
      pause(4000);
      step("36-locked-b", B, "testLockedNote", { FLOW_SHOWING: "drew on your screen", ...snaps("36-locked-b") });
      step("37-unlock-b", B, "testGoHomeUnlocked");
      relaunch(B, "b");
      step("38-opened-draw-back-b", B, "testDrawnArrives", { FLOW_BACK: "1", ...snaps("38-opened-draw-back-b") }, { open: `ilov3u://open/world/draw?item=${id}` });
      step("39-answer-b", B, "testDrawNote", {});
      step("40-answer-a", A, "testDrawnArrives", snaps("40-answer-a"));
      // The switch off: it reaches the chat, and nothing lies over the page or shows on the lock screen.
      step("41-switch-off-b", B, "testSees", { FLOW_SHOWING: `let ${NAME_A}’s drawings land here`, FLOW_TAP: `let ${NAME_A}’s drawings land here`, ...snaps("41-switch-off-b") }, { open: "ilov3u://open/world/me/drawings" });
      // iOS writes the App Group's file a few seconds later.
      let off = pref("drawnOnScreen");
      for (const deadline = Date.now() + 20_000; off !== "false" && Date.now() < deadline; off = pref("drawnOnScreen")) pause(1000);
      results.push({ name: "41-is-off-b", ok: off === "false", note: off });
      if (off !== "false") throw new Error(`the switch isn't off: ${off}`);
      step("42-chat-b", B, "testSees", { FLOW_SHOWING: "Message" }, chat);
      before = newest();
      step("43-draw-off-a", A, "testDrawNote", {}, lock);
      came("43-came-b", before);
      step("44-nothing-b", B, "testDrawnStaysAway", snaps("44-nothing-b"));
      step("45-locked-off-b", B, "testLockedNote", { FLOW_SHOWING: "drew you a little love note", ...snaps("45-locked-off-b") });
      step("46-unlock-b", B, "testGoHomeUnlocked");
      throw new SignInOnly();
    }
    // 1. Tap to ink in Release, over this install (the same account and store), then the Debug app again.
    if (releaseApp) {
      quiet("xcrun", ["simctl", "terminate", B, BUNDLE]);
      quiet("xcrun", ["simctl", "install", A, releaseApp]);
      const cold = [];
      for (let i = 0; i < 4; i += 1) {
        try {
          quiet("xcrun", ["simctl", "terminate", A, BUNDLE]);
        } catch {
          // Not running.
        }
        pause(4000);
        quiet("xcrun", ["simctl", "openurl", A, `ilov3u://open/world/draw?t=${Date.now()}`]);
        pause(9000);
        cold.push(step(`10-ink-release-${i}-a`, A, "testInkReady", {}, soft).match(/FLOW-INK (.+)/)?.[1] ?? "none");
      }
      results.push({ name: "10-tap-to-ink-release", ok: true, note: `link to ink, then link to the page's start, ms: ${cold.join(" | ")}` });
      quiet("xcrun", ["simctl", "install", A, appPath]);
      relaunch(A, "a");
      relaunch(B, "b");
    }
    // 2. The partner's Home Screen, for later: pictured, put in their photos.
    const homeOf = path.join(WORK, "home-b.png");
    quiet("xcrun", ["simctl", "terminate", B, BUNDLE]);
    pause(3000);
    quiet("xcrun", ["simctl", "io", B, "screenshot", homeOf]);
    // A JPEG a little smaller: Photos files a PNG of the screen's own size under screenshots, away from the picker's first picture.
    const homePhoto = path.join(WORK, "home-b.jpg");
    quiet("sips", ["-s", "format", "jpeg", "-Z", "2600", homeOf, "--out", homePhoto]);
    quiet("xcrun", ["simctl", "addmedia", B, homePhoto]);
    relaunch(B, "b");
    // 3. On their lock screen (a drawn one: nothing given yet). Asked, then over their page, then wiped.
    step("12-chat-b", B, "testSees", { FLOW_SHOWING: "Message" }, chat);
    step("13-draw-lock-a", A, "testDrawNote", snaps("13-draw-lock-a"), { open: "ilov3u://open/world/draw?on=lock" });
    step("14-arrives-b", B, "testDrawnArrives", { FLOW_ASK: "1", ...snaps("14-arrives-b") });
    // 4. Their real Home Screen given, and drawn on.
    step("15-give-home-b", B, "testGiveScreen", snaps("15-give-home-b"), { open: "ilov3u://open/world/me/drawings", soft: true });
    // ILOV3U_FLOW_ONLY=widgets: straight on to the answer and the widgets.
    if (want("screens")) {
      step("16-draw-home-a", A, "testDrawNote", { FLOW_SETTLE: "6", ...snaps("16-draw-home-a") }, { open: "ilov3u://open/world/draw?on=home" });
      pause(5000);
      step("17-locked-b", B, "testLockedNote", { FLOW_SHOWING: "drew on your screen", ...snaps("17-locked-b") }, soft);
      now("17-lock-screen-b", B);
      const group = quiet("xcrun", ["simctl", "get_app_container", B, BUNDLE, "group.love.ilov3u.app"]).trim();
      const shownIds = (quiet("plutil", ["-extract", "loveNoteShown", "raw", "-o", "-", path.join(group, "Library", "Preferences", "group.love.ilov3u.app.plist")]).match(/[0-9a-f-]{36}/i) ?? [])[0]?.toLowerCase();
      step("18-unlock-b", B, "testGoHomeUnlocked", {}, soft);
      relaunch(B, "b");
      step("19-opened-b", B, "testDrawnArrives", { FLOW_BACK: "1", ...snaps("19-opened-b") }, { open: `ilov3u://open/world/draw?item=${shownIds}` });
    } else step("19-canvas-b", B, "testSees", { FLOW_SHOWING: "your love note" }, { open: "ilov3u://open/world/draw?on=home" });
    step("20-answer-b", B, "testDrawNote", snaps("20-answer-b"));
    // The first phone is asked too, and sees the answer on its own screen.
    step("20-answered-a", A, "testDrawnArrives", { FLOW_ASK: "1", ...snaps("20-answered-a") });
    // 5. A note on paper, then the widgets.
    step("21-note-a", A, "testDrawNote", snaps("21-note-a"), { open: "ilov3u://open/world/draw" });
    pause(6000);
    quiet("xcrun", ["simctl", "terminate", B, BUNDLE]);
    for (const [size, pages] of [["small", "0"], ["medium", "1"], ["large", "2"]]) {
      step(`22-widget-${size}-b`, B, "testPlaceLoveNote", { FLOW_PAGES: pages, ...snaps(`22-widget-${size}-b`) }, soft);
    }
    darkShot("23-widgets-dark-b", B);
    step("24-no-paper-b", B, "testLoveNoteNoPaper", snaps("24-no-paper-b"), soft);
    // 6. Settings and the canvas, dark; then the wallpaper: the photo, the guide, the action.
    relaunch(B, "b");
    step("25-wallpaper-b", B, "testWallpaperPhoto", snaps("25-wallpaper-b"), { open: "ilov3u://open/world/me/drawings", soft: true });
    quiet("xcrun", ["simctl", "openurl", A, "ilov3u://open/world/draw?on=lock&scheme=dark"]);
    pause(4000);
    now("26-canvas-dark-a", A);
    quiet("xcrun", ["simctl", "openurl", A, "ilov3u://open/world/chat?scheme=light"]);
    step("27-shortcut-b", B, "testWallpaperShortcut", snaps("27-shortcut-b"), soft);
    step("28-tried-b", B, "testWallpaperTried", snaps("28-tried-b"), soft);
    throw new SignInOnly();
  }
  if (B491) {
    const chat = { open: "ilov3u://open/world/chat" };
    const now = (name, sim) => results.push({ name, ok: true, file: shot(name, sim) });
    const snaps = (name) => ({ FLOW_SNAPS: SHOTS, FLOW_SNAP: name });
    for (const sim of [A, B]) quiet("xcrun", ["simctl", "status_bar", sim, "override", "--time", "9:41", "--batteryState", "charged", "--batteryLevel", "100"]);
    step("01-seat-a", A, "testFirstRun", { FLOW_SIGNIN: "seat a (development)", FLOW_YEAR: "none", FLOW_NAME: NAME_A });
    const invite = found(step("02-invite-a", A, "testInvite"), "FLOW-INVITE");
    if (!invite?.startsWith("https://ilov3u.love/pair#")) throw new Error("no invite link");
    step("03-invite-first-b", B, "testInviteFirst");
    step("04-join-b", B, "testJoin", { FLOW_PARTNER: NAME_A }, { open: `ilov3u://pair#${invite.split("#")[1]}` });
    step("05-safety-code-a", A, "testSafetyCode");
    step("05-safety-code-b", B, "testSafetyCode");
    step("05-continue-a", A, "testCompareLater");
    step("05-continue-b", B, "testCompareLater");
    // 1. Tap to ink: the app not running, then running (the chat in front). The link is what a widget's tap opens.
    quiet("xcrun", ["simctl", "terminate", A, BUNDLE]);
    pause(3000);
    quiet("xcrun", ["simctl", "openurl", A, `ilov3u://open/world/draw?t=${Date.now()}`]);
    const cold = found(step("10-ink-cold-a", A, "testInkReady"), "FLOW-INK");
    results.push({ name: "10-tap-to-ink-cold", ok: Number.parseInt(cold, 10) > 0, note: `${cold} ms from the link to a canvas that takes ink (the app not running)` });
    relaunch(A, "a");
    step("11-chat-a", A, "testSees", { FLOW_SHOWING: "Message" }, chat);
    quiet("xcrun", ["simctl", "openurl", A, `ilov3u://open/world/draw?t=${Date.now()}`]);
    const warm = found(step("11-ink-warm-a", A, "testInkReady"), "FLOW-INK");
    results.push({ name: "11-tap-to-ink-warm", ok: Number.parseInt(warm, 10) > 0, note: `${warm} ms (the app running, the chat in front)` });
    // 2. A love note, drawn and sent; the partner in their chat.
    step("12-chat-b", B, "testSees", { FLOW_SHOWING: "Message" }, chat);
    // The partner's Lock Screen widget, placed before anything comes and once iOS's notification question
    // is answered in the chat (locking the phone over the question loses it). Its editor can be fiddly:
    // soft; the step leaves the editor and unlocks whatever happens.
    step("12-lock-widget-b", B, "testLockScreenWidget", snaps("12-lock-widget-b"), { soft: true });
    step("12-chat-again-b", B, "testSees", { FLOW_SHOWING: "Message" }, chat);
    const sent = step("13-draw-a", A, "testDrawNote", snaps("13-draw-a"));
    const sendAt = Number(found(sent, "FLOW-SEND-AT"));
    now("13-sent-chat-a", A);
    let push = null;
    for (const deadline = Date.now() + 30_000; !push && Date.now() < deadline; pause(500)) {
      const { pushes } = await (await fetch(`http://127.0.0.1:${PORT}/__test/pushes`, { headers: { connection: "close" } })).json();
      push = pushes.find((p) => p.at >= sendAt && p.payload?.ilov3u) ?? null;
    }
    results.push({ name: "13-send-to-push", ok: Boolean(push), note: push ? `${push.at - sendAt} ms from the tap to the push handed to APNs (fake); ${Buffer.byteLength(JSON.stringify(push.payload))} bytes, alert ${JSON.stringify(push.payload.aps?.alert)}` : "no push in 30 s" });
    const group = quiet("xcrun", ["simctl", "get_app_container", B, BUNDLE, "group.love.ilov3u.app"]).trim();
    const prefs = path.join(group, "Library", "Preferences", "group.love.ilov3u.app.plist");
    let kept = null;
    for (const deadline = Date.now() + 40_000; !kept && Date.now() < deadline; pause(500)) {
      try {
        const shown = quiet("plutil", ["-extract", "loveNoteShown", "raw", "-o", "-", prefs]).trim();
        const at = Number(quiet("plutil", ["-extract", "loveNoteShownAt", "raw", "-o", "-", prefs]).trim());
        if (shown && at * 1000 >= sendAt) kept = Math.round(at * 1000 - sendAt);
      } catch {
        // Not written yet.
      }
    }
    results.push({ name: "13-send-to-widget-picture", ok: kept != null, note: kept != null ? `${kept} ms from the tap to the picture kept sealed on the partner's phone and its widgets asked to draw (the app in front; the extension's path needs the iPhone)` : "not kept in 40 s" });
    step("14-sees-b", B, "testSees", { FLOW_SHOWING: "a love note for you" }, chat);
    now("14-sees-b", B);
    // 3. The partner's Lock Screen: the notification, and the Lock Screen widget with the note.
    step("15-locked-b", B, "testLockedNote", { FLOW_SHOWING: "drew you a little love note", ...snaps("15-locked-b") });
    now("16-lock-screen-b", B);
    // 4. The Home Screen widget, light and dark (the app closed first: unlocking goes to the Home Screen).
    quiet("xcrun", ["simctl", "terminate", B, BUNDLE]);
    step("17-widget-b", B, "testLoveNoteWidget", { FLOW_SHOWING: "a love note" }, { soft: true });
    darkShot("17-widget-dark-b", B);
    // 5. The replay and a draw-back; the first phone watches the answer. (A link can't start the closed app
    // from the Today View: launched first.)
    relaunch(B, "b");
    step("18-replay-b", B, "testOpenNote", { ...snaps("18-replay-b"), FLOW_DRAW_BACK: "1" }, chat);
    step("19-draw-back-b", B, "testDrawNote", snaps("19-draw-back-b"));
    step("20-sees-a", A, "testSees", { FLOW_SHOWING: "a love note for you" }, chat);
    now("20-sees-a", A);
    step("21-replay-a", A, "testOpenNote", snaps("21-replay-a"), chat);
    // 6. Dark: the chat with the notes, and the canvas on the night paper.
    quiet("xcrun", ["simctl", "openurl", A, "ilov3u://open/world/chat?scheme=dark"]);
    pause(3500);
    now("22-chat-dark-a", A);
    quiet("xcrun", ["simctl", "openurl", A, "ilov3u://open/world/draw?scheme=dark"]);
    pause(3500);
    step("23-canvas-dark-a", A, "testDrawNote", { ...snaps("23-canvas-dark-a"), FLOW_PAPER: "night", FLOW_SHOT_ONLY: "1" });
    quiet("xcrun", ["simctl", "openurl", A, "ilov3u://open/world/chat?scheme=light"]);
    throw new SignInOnly();
  }
  if (B498) {
    const chat = { open: "ilov3u://open/world/chat" };
    const api = async (route) => (await fetch(`http://127.0.0.1:${PORT}${route}`, { headers: { connection: "close" } })).json();
    const presence = async (since) => (await api("/__test/live")).published.filter((p) => p.name === "presence" && Date.parse(p.at) >= since).map((p) => p.data);
    step("01-seat-a", A, "testFirstRun", { FLOW_SIGNIN: "seat a (development)", FLOW_YEAR: "none", FLOW_NAME: NAME_A });
    const invite = found(step("02-invite-a", A, "testInvite"), "FLOW-INVITE");
    if (!invite?.startsWith("https://ilov3u.love/pair#")) throw new Error("no invite link");
    step("03-invite-first-b", B, "testInviteFirst");
    step("04-join-b", B, "testJoin", { FLOW_PARTNER: NAME_A }, { open: `ilov3u://pair#${invite.split("#")[1]}` });
    step("05-safety-code-a", A, "testSafetyCode");
    step("05-safety-code-b", B, "testSafetyCode");
    step("05-continue-a", A, "testCompareLater");
    step("05-continue-b", B, "testCompareLater");
    const demo = path.join(WORK, "b18-portrait.png");
    if (fs.existsSync(demo)) quiet("xcrun", ["simctl", "addmedia", A, demo]);
    step("06-chat-a", A, "testSees", { FLOW_SHOWING: "Message" }, chat);
    step("06-chat-b", B, "testSees", { FLOW_SHOWING: "Message" }, chat);
    const left = Date.now();
    step("07-home-b", B, "testGoHome", { FLOW_SHOWING: "Message" });
    pause(2000);
    const said = await presence(left);
    results.push({ name: "07-left-is-idle", ok: said.at(-1)?.state === "idle", note: JSON.stringify(said.map((x) => x.state)) });
    // Each thing sent, its push as the server made it, handed to the second phone in the background.
    const arrives = async (name, test, extra, open = chat) => {
      const from = Date.now();
      step(`${name}-a`, A, test, extra, { ...open, soft: true });
      let push = null;
      for (const deadline = Date.now() + 30_000; !push && Date.now() < deadline; pause(500)) push = (await api("/__test/pushes")).pushes.find((p) => p.at >= from && p.payload?.ilov3u) ?? null;
      const aps = push?.payload?.aps ?? {};
      results.push({ name: `${name}-loud`, ok: Boolean(push && aps.sound) && aps["interruption-level"] === undefined, note: JSON.stringify(aps) });
      if (!push) return;
      const file = path.join(WORK, `${name}-push.json`);
      fs.writeFileSync(file, JSON.stringify(push.payload));
      quiet("xcrun", ["simctl", "push", B, BUNDLE, file]);
      pause(1500);
      results.push({ name: `${name}-banner-b`, ok: true, file: shot(`${name}-banner-b`, B) });
      pause(6000);
    };
    await arrives("10-message", "testChatSend", { FLOW_TEXT: "are you awake?" });
    await arrives("11-photo", "testSendPhoto", {});
    await arrives("12-signal", "testSendSignal", { FLOW_SIGNAL: "a big hug" });
    await arrives("13-love-note", "testDrawNote", {}, { open: "ilov3u://open/world/draw" });
    // The island's data: the first phone on the shrine, a message from the second.
    step("20-shrine-a", A, "testSees", { FLOW_SHOWING: "light a candle" }, { open: "ilov3u://open/world" });
    step("20-message-b", B, "testChatSend", { FLOW_TEXT: "awake and hungry" }, chat);
    pause(2500);
    const island = fs.readFileSync(path.join(WORK, "app-a.log"), "utf8").match(/\[incoming\][^\n]*/g) ?? [];
    results.push({ name: "20-island-a", ok: island.some((line) => line.includes("awake and hungry")), note: island.join(" / ").slice(0, 400) });
    const closing = Date.now();
    step("21-closed-b", B, "testCloseApp", {}, { soft: true });
    pause(2500);
    const last = await presence(closing);
    results.push({ name: "21-closed-is-inactive", ok: last.at(-1)?.state === "inactive", note: JSON.stringify(last.map((x) => x.state)) });
    throw new SignInOnly();
  }
  if (B487) {
    const chat = { open: "ilov3u://open/world/chat" };
    const four = { open: "ilov3u://open/world/play?duo=four-in-a-row" };
    const now = (name, sim) => results.push({ name, ok: true, file: shot(name, sim) });
    for (const sim of [A, B]) quiet("xcrun", ["simctl", "status_bar", sim, "override", "--time", "9:41", "--batteryState", "charged", "--batteryLevel", "100"]);
    step("01-seat-a", A, "testFirstRun", { FLOW_SIGNIN: "seat a (development)", FLOW_YEAR: "none", FLOW_NAME: NAME_A });
    const invite = found(step("02-invite-a", A, "testInvite"), "FLOW-INVITE");
    if (!invite?.startsWith("https://ilov3u.love/pair#")) throw new Error("no invite link");
    step("03-invite-first-b", B, "testInviteFirst");
    step("04-join-b", B, "testJoin", { FLOW_PARTNER: NAME_A }, { open: `ilov3u://pair#${invite.split("#")[1]}` });
    step("05-safety-code-a", A, "testSafetyCode");
    step("05-safety-code-b", B, "testSafetyCode");
    step("05-continue-a", A, "testCompareLater");
    step("05-continue-b", B, "testCompareLater");
    const burstA = "good morning|did you sleep okay?|i dreamt we had a tiny bakery|you made the cinnamon buns|and i ate all of them|sorry not sorry|what are you up to today?";
    step("10-burst-a", A, "testChatBurst", { FLOW_TEXTS: burstA }, chat);
    now("10-burst-a", A);
    step("11-sees-b", B, "testSees", { FLOW_SHOWING: "sorry not sorry" }, chat);
    step("12-burst-b", B, "testChatBurst", { FLOW_TEXTS: "morning sleepyhead|a bakery?? i love it|only if we call it buns & co|lunch together at one?" }, chat);
    now("12-burst-b", B);
    step("13-sees-a", A, "testSees", { FLOW_SHOWING: "lunch together at one?" }, chat);
    now("13-sees-a", A);
    darkShot("14-dark-a", A);
    darkShot("14-dark-b", B);
    // Further up the chat when one more comes: the pill says so, nothing pulls the chat down.
    step("15-up-a", A, "testSees", { FLOW_SHOWING: "lunch together at one?", FLOW_SWIPE_DOWN: "3" }, chat);
    step("15-one-more-b", B, "testChatBurst", { FLOW_TEXTS: "bring the good snacks" }, chat);
    pause(2500);
    now("15-pill-a", A);
    // Four in a row: a move, then the app killed and opened again.
    step("20-four-move-a", A, "testDuoColumn", { FLOW_START: "challenge", FLOW_COLUMN: "4" }, four);
    quiet("xcrun", ["simctl", "terminate", A, BUNDLE]);
    pause(2000);
    relaunch(A, "a");
    step("21-four-after-kill-a", A, "testDuoOpen", { FLOW_EXPECT: "their turn|waiting|mochi’s turn" }, four);
    now("21-four-after-kill-a", A);
    step("22-four-move-b", B, "testDuoColumn", { FLOW_COLUMN: "3" }, four);
    step("23-four-move-a", A, "testDuoColumn", { FLOW_COLUMN: "5" }, four);
    now("23-four-continued-a", A);
    throw new SignInOnly();
  }
  if (B15) {
    const snaps = (name) => ({ FLOW_SNAPS: SHOTS, FLOW_SNAP: name });
    const seatA = "seat a (development)";
    step("01-seat-a", A, "testFirstRun", { FLOW_SIGNIN: seatA, FLOW_YEAR: "none", FLOW_NAME: NAME_A });
    const invite = found(step("02-invite-a", A, "testInvite"), "FLOW-INVITE");
    if (!invite?.startsWith("https://ilov3u.love/pair#")) throw new Error("no invite link");
    step("03-invite-first-b", B, "testInviteFirst");
    step("04-join-b", B, "testJoin", { FLOW_PARTNER: NAME_A }, { open: `ilov3u://pair#${invite.split("#")[1]}` });
    step("05-safety-code-a", A, "testSafetyCode");
    step("05-safety-code-b", B, "testSafetyCode");
    step("05-continue-a", A, "testCompareLater");
    step("05-continue-b", B, "testCompareLater");
    // The joiner names themselves later ("finish setting up", request 445 A2): until then the first
    // phone calls them "your partner", and the designer's nickname for them is what the shrine shows.
    // The portrait: the store demo's own drawing (our art), in the first phone's library.
    const demo = path.join(WORK, "b15-portrait.png");
    fs.writeFileSync(demo, fs.readFileSync(path.join(os.homedir(), "ilov3u-agent", "in", "116-captures", "demo", "mochi-portrait.png")));
    quiet("xcrun", ["simctl", "addmedia", A, demo]);
    const name = "mochi";
    const caption = "the calmest blue in every room";
    step("10-decorate-a", A, "testDecorateShrine15", { FLOW_PARTNER: "your partner", FLOW_NAME: name, FLOW_TEXT: caption, FLOW_FRAME: "pearls", FLOW_GIFT: "a moon charm", FLOW_REASONS: "you make mornings soft|your laugh", ...snaps("10-decorate-a") }, { open: "ilov3u://open/world" });
    step("11-shrine-swiped-a", A, "testSees", { FLOW_SHOWING: caption, FLOW_SWIPE: "3", ...snaps("11-shrine-swiped-a") }, { open: "ilov3u://open/world" });
    quiet("xcrun", ["simctl", "openurl", A, "ilov3u://open/world?scheme=dark"]);
    pause(3000);
    step("12-shrine-dark-a", A, "testSees", { FLOW_SHOWING: caption, ...snaps("12-shrine-dark-a") }, { open: "ilov3u://open/world" });
    quiet("xcrun", ["simctl", "openurl", A, "ilov3u://open/world?scheme=light"]);
    step("13-own-shrine-b", B, "testSees", { FLOW_SHOWING: caption, FLOW_WAIT: "180", FLOW_SWIPE: "2", ...snaps("13-own-shrine-b") }, { open: "ilov3u://open/world?whose=mine" });
    throw new SignInOnly();
  }
  if (B14) {
    const snaps = (name) => ({ FLOW_SNAPS: SHOTS, FLOW_SNAP: name });
    const seatA = "seat a (development)";
    step("01-seat-a", A, "testFirstRun", { FLOW_SIGNIN: seatA, FLOW_YEAR: "none", FLOW_NAME: NAME_A });
    const invite = found(step("02-invite-a", A, "testInvite"), "FLOW-INVITE");
    if (!invite?.startsWith("https://ilov3u.love/pair#")) throw new Error("no invite link");
    step("03-invite-first-b", B, "testInviteFirst", snaps("03-invite-first-b"));
    step("04-join-b", B, "testJoin", { FLOW_PARTNER: NAME_A }, { open: `ilov3u://pair#${invite.split("#")[1]}` });
    const safeA = found(step("05-safety-code-a", A, "testSafetyCode"), "FLOW-SAFETY");
    const safeB = found(step("05-safety-code-b", B, "testSafetyCode"), "FLOW-SAFETY");
    if (!safeA || safeA.length !== 60 || safeA !== safeB) throw new Error(`the safety codes differ: ${safeA} / ${safeB}`);
    results.push({ name: "05-safety-codes-match", ok: true, note: "60 digits, equal on both phones" });
    step("05-continue-a", A, "testCompareLater");
    step("05-continue-b", B, "testCompareLater");
    step("06-finish-setup-b", B, "testSees", { FLOW_SHOWING: "finish setting up", ...snaps("06-finish-setup-b") }, { open: "ilov3u://open/world" });
    const timed = step("07-shrine-timing-a", A, "testShrineTiming", {}, { open: "ilov3u://open/world?at=ledge" });
    const candle = timed.match(/FLOW-TIMING candle (\S+)\/(\d+)/);
    results.push({ name: "07-shrine-candle-ms", ok: Boolean(candle), note: candle ? `visible ${candle[1]} ms, confirmed ${candle[2]} ms` : "no reading" });
    step("08-emoji-made-a", A, "testMakeEmoji", { FLOW_NAME: "nap", ...snaps("08-emoji-made-a") }, { open: "ilov3u://open/world/chat" });
    step("09-us-a", A, "testSees", { FLOW_SHOWING: "our story", FLOW_CLOSE_FIRST: "1" }, { open: "ilov3u://open/world/me" });
    step("10-sign-out-in-a", A, "testSignOutIn", { FLOW_SIGNIN: seatA, ...snaps("10-sign-out-in-a") }, { open: "ilov3u://open/world/me/settings" });
    step("11-chat-after-a", A, "testChatSend", { FLOW_TEXT: "back again, same space" }, { open: "ilov3u://open/world/chat" });
    step("11-chat-sees-b", B, "testChatSees", { FLOW_TEXT: "back again, same space" }, { open: "ilov3u://open/world/chat" });
    throw new SignInOnly();
  }
  step("01-sign-up-a", A, "testSignUp", { FLOW_NAME: NAME_A });
  step("01-sign-up-b", B, "testSignUp", { FLOW_NAME: NAME_B });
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
  step("02-join-b", B, "testJoin", { FLOW_PARTNER: NAME_A }, { open: `ilov3u://pair#${link.split("#")[1]}` });
  const codeA = found(step("03-safety-code-a", A, "testSafetyCode"), "FLOW-SAFETY");
  const codeB = found(step("03-safety-code-b", B, "testSafetyCode"), "FLOW-SAFETY");
  if (!codeA || codeA.length !== 60 || codeA !== codeB) throw new Error(`the safety codes differ: ${codeA} / ${codeB}`);
  results.push({ name: "03-safety-codes-match", ok: true, note: "60 digits, equal on both phones" });
  step("03-continue-a", A, "testCompareLater");
  step("03-continue-b", B, "testCompareLater");
  step("04-card-on-a", A, "testPartnerCard", { FLOW_PARTNER: NAME_B }, { open: "ilov3u://open/world/me/space" });
  step("04-card-on-b", B, "testPartnerCard", { FLOW_PARTNER: NAME_A }, { open: "ilov3u://open/world/me/space" });
  if (PLUS) {
    step("p01-paywall-a", A, "testPlusPaywall", {}, { open: "ilov3u://open/world/me/plus" });
    step("p02-sheet-cancelled-a", A, "testPlusBuy", { FLOW_ANSWER: "Cancel" });
    step("p03-bought-welcome-a", A, "testPlusBuy", { FLOW_ANSWER: "Ok" });
    step("p04-welcome-slide-1-a", A, "testPlusWelcome", { FLOW_OPEN: "1" });
    step("p04-welcome-summary-a", A, "testPlusWelcome", { FLOW_NEXT: "6" });
    step("p04-welcome-done-a", A, "testPlusWelcome", { FLOW_END: "1" });
    step("p05-partner-unlocked-b", B, "testPlusShows", { FLOW_SHOWING: `plus is on, thanks to ${NAME_A}` }, { open: "ilov3u://open/world/me/plus" });
    step("p06-restore-welcome-back-a", A, "testPlusRestore", {}, { open: "ilov3u://open/world/me/plus" });
    step("p06-restore-done-a", A, "testPlusWelcome", { FLOW_END: "1" });
    step("p07-plus-on-a", A, "testPlusShows", { FLOW_SHOWING: "plus is on for you both" });
    throw new SignInOnly();
  }
  if (IPAD) {
    const chat = "ilov3u://open/world/chat";
    const us = "ilov3u://open/world/me";
    const snaps = (name) => ({ FLOW_SNAPS: SHOTS, FLOW_SNAP: name });
    step("10-chat-a", A, "testChatSend", { FLOW_TEXT: "hello from the phone" }, { open: chat });
    step("10-chat-b", B, "testChatSend", { FLOW_TEXT: "hello back from the ipad" }, { open: chat });
    const photo = path.join(WORK, "ipad-cat.png");
    fs.writeFileSync(photo, fs.readFileSync(path.join(os.homedir(), "ilov3u-agent", "in", "116-captures", "demo", "cat.png")));
    quiet("xcrun", ["simctl", "addmedia", B, photo]);
    step("11-photo-b", B, "testSendAlbum", { FLOW_COUNT: "1", FLOW_TOTAL: "1" });
    step("11-chat-sees-a", A, "testChatSees", { FLOW_TEXT: "hello back from the ipad" }, { open: chat });
    step("12-signal-a", A, "testSendSignal", { FLOW_SIGNAL: "a big hug" }, { open: chat });
    step("12-signal-b", B, "testSendSignal", { FLOW_SIGNAL: "a big hug" }, { open: chat });
    step("13-feeling-b", B, "testSetToday", { FLOW_FEELING: "cosy", FLOW_BATTERY: "6" }, { open: us });
    step("13-feeling-sees-a", A, "testSeesToday", { FLOW_FEELING: "cosy", FLOW_BATTERY: "6" }, { open: us });
    const letter = { FLOW_TITLE: "for a slow sunday", FLOW_TEXT: "this one is for the quiet part of your day. i hope it finds you warm and a little sleepy." };
    const note = { FLOW_TEXT: "drink some water and stretch a little, i'm proud of you" };
    step("20-letter-sealed-a", A, "testWriteLetter", letter, { open: "ilov3u://open/world/mail?compose=letter" });
    step("21-letter-open-b", B, "testOpenLetterTile", { ...letter, ...snaps("21-letter-open-b") }, { open: "ilov3u://open/world/mail" });
    step("22-jar-note-written-a", A, "testFillJar", note, { open: "ilov3u://open/world/mail?compose=jar" });
    step("23-jar-note-drawn-b", B, "testDrawJar", { ...note, ...snaps("23-jar-note-drawn-b") }, { open: "ilov3u://open/world/mail" });
    const bouquet = { FLOW_FLOWERS: "5", FLOW_EXPECT: "sent ♡" };
    const opened = { FLOW_START: "open it", FLOW_EXPECT: "a bouquet, just for you|make one back" };
    step("30-bouquet-b", B, "testBouquetGive", bouquet, { open: "ilov3u://open/world/play?game=bouquet" });
    step("30-bouquet-opened-a", A, "testDuoOpen", opened, { open: "ilov3u://open/world/play?duo=bouquet-gift" });
    step("31-bouquet-a", A, "testBouquetGive", bouquet, { open: "ilov3u://open/world/play?game=bouquet" });
    step("31-bouquet-opened-b", B, "testDuoOpen", opened, { open: "ilov3u://open/world/play?duo=bouquet-gift" });
    step("40-rotate-keyboard-b", B, "testRotateKeyboard", snaps("40-rotate-keyboard-b"), { open: chat });
    step("50-settings-b", B, "testSees", { FLOW_SHOWING: "delete account", FLOW_TAP: "delete account", FLOW_THEN: "Confirm (development)", FLOW_CLOSE_FIRST: "1" }, { open: "ilov3u://open/world/me/settings" });
    step("51-deleted-b", B, "testDeleteAccount");
    step("52-closed-a", A, "testSeesClosed", {}, { open: "ilov3u://open/world/me/space" });
    throw new SignInOnly();
  }
  if (B12) {
    const letter = { FLOW_TITLE: "for a slow sunday", FLOW_TEXT: "this one is for the quiet part of your day. i hope it finds you warm and a little sleepy." };
    const note = { FLOW_TEXT: "drink some water and stretch a little, i'm proud of you" };
    // The in-test pictures (the letter being written, the envelope, the jar, the empty tab, the doodle).
    const snaps = (name) => ({ FLOW_SNAPS: SHOTS, FLOW_SNAP: name });
    step("20-letter-sealed-a", A, "testWriteLetter", { ...letter, ...snaps("20-letter-sealed-a") }, { open: "ilov3u://open/world/mail?compose=letter" });
    step("21-letter-open-b", B, "testOpenLetterTile", { ...letter, ...snaps("21-letter-open-b") }, { open: "ilov3u://open/world/mail" });
    step("22-jar-note-written-a", A, "testFillJar", note, { open: "ilov3u://open/world/mail?compose=jar" });
    step("23-jar-note-drawn-b", B, "testDrawJar", { ...note, ...snaps("23-jar-note-drawn-b") }, { open: "ilov3u://open/world/mail" });
    quiet("xcrun", ["simctl", "openurl", B, "ilov3u://open/world?scheme=dark"]);
    pause(3000);
    step("24-mail-dark-b", B, "testSees", { FLOW_SHOWING: "the note jar", FLOW_CLOSE_FIRST: "1" }, { open: "ilov3u://open/world/mail" });
    quiet("xcrun", ["simctl", "openurl", B, "ilov3u://open/world?scheme=light"]);
    pause(2000);
    const emoji = { FLOW_NAME: "nap" };
    step("30-emoji-made-a", A, "testMakeEmoji", { ...emoji, ...snaps("30-emoji-made-a") }, { open: "ilov3u://open/world/chat" });
    step("31-emoji-sent-a", A, "testSendEmoji", emoji);
    step("32-emoji-reaction-b", B, "testReactWithEmoji", { ...emoji, ...snaps("32-emoji-reaction-b") }, { open: "ilov3u://open/world/chat" });
    throw new SignInOnly();
  }
  if (OPENING) {
    // Signing in asked for the hero on the next open (AppSignIn, heroNextOpen); the steps since were
    // links into the running app. Home first, so each open lands there.
    quiet("xcrun", ["simctl", "openurl", A, "ilov3u://open/world"]);
    pause(3000);
    await record("o06-hero-home", A, { ms: 13000 });
    await record("o07-everyday-home", A, { ms: 10000 });
    // Someone who chose dark: the launch image is light, and the ground turns dark under the mark.
    quiet("xcrun", ["simctl", "openurl", A, "ilov3u://open/world?scheme=dark"]);
    pause(3000);
    await record("o08-chose-dark-home", A, { ms: 10000 });
    quiet("xcrun", ["simctl", "openurl", A, "ilov3u://open/world?scheme=light"]);
    pause(3000);
    // A slow start: the server held, so home's first screen isn't ready; the pair wait, then the cap.
    process.kill(server.pid, "SIGSTOP");
    try {
      await record("o09-slow-start-home", A, { ms: 15000 });
    } finally {
      process.kill(server.pid, "SIGCONT");
    }
    pause(4000);
    // The page loader in Play: a game's own code, loaded the first time it opens.
    quiet("xcrun", ["simctl", "terminate", A, BUNDLE]);
    execFileSync("xcrun", ["simctl", "launch", A, BUNDLE, ...REAL_OPENING], { stdio: "ignore" });
    pause(9000);
    await record("o10-page-loader-play", A, { launch: false, ms: 4000, during: () => (quiet("xcrun", ["simctl", "openurl", A, "ilov3u://open/world/play?game=bouquet"]), null) });
    // The app lock: the opening holds while Face ID's prompt is up, then leaves onto the app.
    relaunch(A, "a");
    step("o11-app-lock-on-a", A, "testSwitchOn", { FLOW_SWITCH: "lock with Face ID" }, { open: "ilov3u://open/world/me/you" });
    await record("o11-app-lock-home", A, {
      ms: 14000,
      during: () => spawn("sh", ["-c", `sleep 4; while :; do xcrun simctl spawn ${A} notifyutil -p com.apple.BiometricKit_Sim.pearl.match; sleep 1.5; done`], { stdio: "ignore" }),
    });
    throw new SignInOnly();
  }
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
      quiet("xcrun", ["simctl", "launch", "--terminate-running-process", B, BUNDLE, ...APP_ARGS]);
      pause(15_000);
    }
    step("09-widget-shows-b", B, "testWidgetShowsSignal", { FLOW_PARTNER: "Robin" });
  } else if (PAUSE) {
    // #352: a suspension waits; --erase empties the phone.
    const chat = "ilov3u://open/world/chat";
    const tables = async () => (await call("/__test/dump")).tables;
    const byTime = (rows) => [...rows].sort((x, y) => Date.parse(x.created_at) - Date.parse(y.created_at));
    const [userA, userB] = byTime((await tables()).users).map((u) => u.id);
    const opsKey = (await call("/__test/ops-key")).opsKey;
    const tool = (file, args) => {
      const ran = spawnSync(process.execPath, [path.join(ROOT, "scripts", "moderation", file), ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, ILOV3U_OPS_KEY: opsKey, ILOV3U_API: `${api}/api` } });
      return { ok: ran.status === 0, out: `${ran.stdout ?? ""}${ran.stderr ?? ""}${ran.error ? ran.error.message : ""}` };
    };
    const liveDevicesOf = async (userId) => (await tables()).devices.filter((d) => d.user_id === userId && !d.revoked_at).map((d) => d.id).sort();
    const sessionsOf = async (deviceIds) => (await tables()).sessions.filter((s) => deviceIds.includes(s.device_id) && !s.revoked_at && !s.rotated_at).length;
    // The core's store (the App Group's Core folder) and the opened files (Library/Caches/Media).
    const coreFiles = (sim) => {
      const dir = path.join(quiet("xcrun", ["simctl", "get_app_container", sim, BUNDLE, "group.love.ilov3u.app"]).trim(), "Core");
      return fs.existsSync(dir) ? fs.readdirSync(dir).sort() : [];
    };
    // What the store holds (its items and its group state), 0 when there's none: the app may open a
    // new, empty store as soon as it starts again after an erase.
    const storeRows = (sim) => {
      const file = path.join(quiet("xcrun", ["simctl", "get_app_container", sim, BUNDLE, "group.love.ilov3u.app"]).trim(), "Core", "core.sqlite");
      if (!fs.existsSync(file)) return 0;
      const count = (table) => {
        const ran = spawnSync("sqlite3", [file, `select count(*) from ${table}`], { encoding: "utf8" });
        return ran.status === 0 ? Number(ran.stdout.trim()) : /no such table/.test(ran.stderr ?? "") ? 0 : NaN;
      };
      return count("items") + count("mls");
    };
    const openedFiles = (sim) => {
      const dir = path.join(quiet("xcrun", ["simctl", "get_app_container", sim, BUNDLE, "data"]).trim(), "Library", "Caches", "Media");
      return fs.existsSync(dir) ? fs.readdirSync(dir) : [];
    };
    // 30. A message before the pause, on both phones.
    const before = "see you at the lake";
    step("30-before-a", A, "testChatSend", { FLOW_TEXT: before }, { open: chat });
    step("30-before-b", B, "testChatSees", { FLOW_TEXT: before }, { open: chat });
    const deviceB = await liveDevicesOf(userB);
    const storeB = coreFiles(B);
    const rowsB = storeRows(B);
    // 31. Suspended without --erase: nothing revoked; the phone asks when it opens and shows our words.
    const pausedAt = Date.now();
    const paused = tool("act.mjs", ["suspend", userB]);
    results.push({ name: "31-act-says-nothing-lost", ok: paused.ok && /revokes nothing/.test(paused.out) && /"kept": 1/.test(paused.out), note: paused.out.replace(/\s+/g, " ").slice(0, 240) });
    if (!paused.ok) throw new Error(`act.mjs suspend: ${paused.out.trim()}`);
    relaunch(B, "b");
    step("31-paused-light-b", B, "testSees", { FLOW_SHOWING: "your account is paused", FLOW_TAP: "check again", FLOW_THEN: "a message from ilov3u" });
    darkShot("31-paused-dark-b", B);
    {
      const kept = await liveDevicesOf(userB);
      const sessions = await sessionsOf(kept);
      const store = coreFiles(B);
      const { revoked = [] } = await call("/__test/live");
      results.push({ name: "31-nothing-revoked", ok: JSON.stringify(kept) === JSON.stringify(deviceB) && sessions >= 1, note: `devices ${kept.join(",")} (before ${deviceB.join(",")}), ${sessions} live session(s)` });
      const rows = storeRows(B);
      results.push({ name: "31-store-kept", ok: store.length > 0 && storeB.every((f) => store.includes(f)) && rows >= rowsB && rowsB > 0, note: `Core: ${store.join(", ")}; ${rows} rows (before ${rowsB})` });
      results.push({ name: "31-live-ended", ok: deviceB.every((id) => revoked.some((r) => r.clientId === id)), note: `revoked: ${revoked.map((r) => r.clientId).join(", ") || "none"}` });
    }
    if (RUN113) {
      // The app is light unless a link says ?scheme= (src/lib/scheme.js), so each screen is opened in
      // both; the sign-in has no dark look (31 and 35 are light only).
      const withScheme = (link, scheme) => `${link}${link.includes("?") ? "&" : "?"}scheme=${scheme}`;
      // 35. Our words name help & contact, and it opens from there; "use another account" shows the
      // sign-in under "check again", the real terms line with it, pushed up under the clock.
      step("35-help-light-b", B, "testSees", { FLOW_SHOWING: "help & contact", FLOW_TAP: "help & contact", FLOW_THEN: "Your account is suspended" });
      relaunch(B, "b");
      step("35-another-light-b", B, "testSees", { FLOW_SHOWING: "use another account", FLOW_TAP: "use another account", FLOW_THEN: "By continuing", FLOW_SWIPE: "1" });
      // 36–39. The pages' lists with their dots (and numbers), and no rule closing the short version;
      // 40. the report's choices: one picked, the others empty rings.
      const legal = "ilov3u://open/world/me/legal";
      for (const scheme of ["light", "dark"]) {
        relaunch(A, "a");
        step(`36-privacy-${scheme}-a`, A, "testSees", { FLOW_SHOWING: "Privacy Policy", FLOW_TAP: "Privacy Policy", FLOW_THEN: "The short version" }, { open: withScheme(legal, scheme) });
        step(`37-short-end-${scheme}-a`, A, "testSees", { FLOW_SHOWING: "The short version", FLOW_SWIPE: "1" });
        step(`38-privacy-list-${scheme}-a`, A, "testSees", { FLOW_SHOWING: "The short version", FLOW_TAP: "2. What we can", FLOW_THEN: "Locked on your phone" });
        relaunch(A, "a");
        step(`39-terms-${scheme}-a`, A, "testSees", { FLOW_SHOWING: "Terms of Use", FLOW_TAP: "Terms of Use", FLOW_THEN: "The short version" }, { open: withScheme(legal, scheme) });
        step(`39-terms-numbered-${scheme}-a`, A, "testSees", { FLOW_SHOWING: "The short version", FLOW_TAP: "5. No tolerance", FLOW_THEN: "share, request or create" });
        relaunch(A, "a");
        step(`40-report-${scheme}-a`, A, "testSees", { FLOW_SHOWING: "Harassment", FLOW_TAP: "Threats" }, { open: withScheme("ilov3u://open/world/me/report", scheme) });
      }
      quiet("xcrun", ["simctl", "openurl", A, withScheme("ilov3u://open/world/chat", "light")]);
      throw new SignInOnly();
    }
    // 32. The partner writes meanwhile; nothing is pushed to the paused phone.
    const meanwhile = "thinking of you, see you soon";
    step("32-meanwhile-a", A, "testChatSend", { FLOW_TEXT: meanwhile }, { open: chat });
    pause(4000);
    {
      const toB = (await allPushes()).filter((p) => p.at >= pausedAt && deviceB.includes(p.deviceId));
      results.push({ name: "32-no-push-while-paused", ok: toB.length === 0, note: `${toB.length} push(es) to the paused phone` });
    }
    // 33. Lifted: the same phone opens as the same device, with its history, and the new message.
    const lifted = tool("act.mjs", ["unsuspend", userB]);
    if (!lifted.ok) throw new Error(`act.mjs unsuspend: ${lifted.out.trim()}`);
    relaunch(B, "b");
    step("33-meanwhile-b", B, "testChatSees", { FLOW_TEXT: meanwhile }, { open: chat });
    step("33-history-light-b", B, "testChatSees", { FLOW_TEXT: before }, { open: chat });
    darkShot("33-history-dark-b", B);
    {
      const now = await liveDevicesOf(userB);
      results.push({ name: "33-same-device", ok: JSON.stringify(now) === JSON.stringify(deviceB), note: `devices after the lift ${now.join(",")} (before ${deviceB.join(",")})` });
    }
    // 34. --erase: every device signed out; the phone erases what it kept, in the pause's own words.
    const erased = tool("act.mjs", ["suspend", userB, "--erase", "--yes"]);
    results.push({ name: "34-act-says-what-it-costs", ok: erased.ok && /erases what it kept/.test(erased.out) && /"erased": true/.test(erased.out), note: erased.out.replace(/\s+/g, " ").slice(0, 240) });
    if (!erased.ok) throw new Error(`act.mjs suspend --erase: ${erased.out.trim()}`);
    relaunch(B, "b");
    step("34-erased-light-b", B, "testSees", { FLOW_SHOWING: "ilov3u paused this account after a report" });
    darkShot("34-erased-dark-b", B);
    {
      let rows = storeRows(B);
      for (const deadline = Date.now() + 30_000; rows !== 0 && Date.now() < deadline; pause(2000)) rows = storeRows(B);
      const files = openedFiles(B);
      const left = await liveDevicesOf(userB);
      results.push({ name: "34-phone-empty", ok: rows === 0 && files.length === 0 && left.length === 0, note: `Core: ${coreFiles(B).join(", ") || "gone"} with ${rows} rows (before the erase: items and group state); opened files: ${files.length}; live devices: ${left.length}` });
    }
  } else if (PROMISES) {
    const chat = "ilov3u://open/world/chat";
    const withScheme = (link, scheme) => `${link}${link.includes("?") ? "&" : "?"}scheme=${scheme}`;
    const picture = (label, sim, link, wait = 9000) => {
      log(`${label}: (opening ${link})`);
      quiet("xcrun", ["simctl", "openurl", sim, link]);
      pause(wait);
      results.push({ name: label, ok: true, file: shot(label, sim), note: link });
    };
    const tables = async () => (await call("/__test/dump")).tables;
    const byTime = (rows) => [...rows].sort((x, y) => Date.parse(x.created_at) - Date.parse(y.created_at));
    const [userA, userB] = byTime((await tables()).users).map((u) => u.id);
    // The newest item by `userId` (with stored files when `media`), and its files' ids.
    const newestBy = async (userId, { media = false } = {}) => {
      const t = await tables();
      const withFiles = new Set(t.media_objects.filter((o) => o.item_id).map((o) => o.item_id));
      const item = byTime(t.sealed_items.filter((i) => i.author_user_id === userId && !i.deleted_at && (!media || withFiles.has(i.id)))).at(-1);
      return item ? { id: item.id, objects: t.media_objects.filter((o) => o.item_id === item.id).map((o) => o.id) } : null;
    };
    // Each phone's opened files (MediaScheme: Library/Caches/Media/<object id>).
    const opened = (sim) => {
      const dir = path.join(quiet("xcrun", ["simctl", "get_app_container", sim, BUNDLE, "data"]).trim(), "Library", "Caches", "Media");
      return fs.existsSync(dir) ? fs.readdirSync(dir) : [];
    };
    const filesOf = (objects) => ({ a: opened(A).filter((f) => objects.includes(f)).length, b: opened(B).filter((f) => objects.includes(f)).length });
    const waitGone = (objects, ms = 30_000) => {
      let left = filesOf(objects);
      for (const deadline = Date.now() + ms; (left.a || left.b) && Date.now() < deadline; pause(2000)) left = filesOf(objects);
      return left;
    };
    const demo = (name) => {
      const file = path.join(WORK, `promise-${name}`);
      fs.copyFileSync(path.join(os.homedir(), "ilov3u-agent", "in", "310-demo", name), file);
      quiet("xcrun", ["simctl", "addmedia", B, file]);
    };
    const opsKey = (await call("/__test/ops-key")).opsKey;
    // A moderation tool as the owner runs it (the ops key in its environment), both its outputs kept.
    const tool = (file, args) => {
      const ran = spawnSync(process.execPath, [path.join(ROOT, "scripts", "moderation", file), ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, ILOV3U_OPS_KEY: opsKey, ILOV3U_API: `${api}/api` } });
      return { ok: ran.status === 0, out: `${ran.stdout ?? ""}${ran.stderr ?? ""}${ran.error ? ran.error.message : ""}` };
    };
    // What a push shows and says besides its sealed parts: the alert, and the app's own keys.
    const shown = (p) => JSON.stringify({ aps: p.payload?.aps, kind: p.payload?.kind, navigate: p.payload?.navigate });
    const began = Date.now();

    // 10–11. A photo, deleted by its sender: gone from the chat, both phones' files and the notification.
    demo("mochi.png");
    step("10-photo-sent-b", B, "testSendPhoto", {}, { open: chat });
    step("10-photo-seen-a", A, "testSeesPhoto", {}, { open: chat });
    const first = await newestBy(userB, { media: true });
    if (!first) throw new Error("10: no photo item on the server");
    // The sender's chat shows its own photo from the picked file until the app opens again; once
    // reopened, it opens the stored copy like any other (so both phones hold one).
    quiet("xcrun", ["simctl", "terminate", B, BUNDLE]);
    step("10-photo-reopened-b", B, "testSeesPhoto", {}, { open: chat });
    pause(4000);
    const before = filesOf(first.objects);
    results.push({ name: "10-opened-on-both", ok: before.a > 0 && before.b > 0, note: `${first.objects.length} stored file(s); opened copies: A ${before.a}, B ${before.b}` });
    // Its notification on the first phone, as the extension would have left it (simctl runs no extension here).
    // The app closed first: while it's open, nothing is shown or listed (Notifications.swift willPresent).
    {
      quiet("xcrun", ["simctl", "terminate", A, BUNDLE]);
      const file = path.join(WORK, "promise-notification.json");
      fs.writeFileSync(file, JSON.stringify({ aps: { alert: { title: NAME_B, body: "a photo for you ♡" } }, itemId: first.id }));
      quiet("xcrun", ["simctl", "push", A, BUNDLE, file]);
      pause(2500);
    }
    step("10-notified-a", A, "testSeesNotification", { FLOW_TEXT: "a photo for you" });
    step("11-delete-b", B, "testUnsend", { FLOW_TILE: "last", FLOW_TOTAL: "0" }, { open: chat });
    step("11-gone-a", A, "testSeesChange", { FLOW_TOTAL: "0" }, { open: chat });
    {
      const left = waitGone(first.objects);
      results.push({ name: "11-files-gone-on-both", ok: before.a > 0 && before.b > 0 && !left.a && !left.b, note: `opened copies left: A ${left.a}, B ${left.b} (of ${before.a} and ${before.b})` });
      const row = (await tables()).sealed_items.find((i) => i.id === first.id);
      results.push({ name: "11-tombstone", ok: Boolean(row?.deleted_at) && !row?.ciphertext, note: row ? `deleted_at ${row.deleted_at ? "set" : "missing"}, ciphertext ${row.ciphertext ? "kept" : "gone"}` : "row gone" });
    }
    step("11-notification-gone-a", A, "testNotificationGone", { FLOW_TEXT: "a photo for you" });

    // 12–13. A reported photo, removed by the operator (remove.mjs, the ops key): gone on both phones.
    demo("bun.png");
    step("12-photo-sent-b", B, "testSendPhoto", {}, { open: chat });
    step("12-photo-seen-a", A, "testSeesPhoto", {}, { open: chat });
    const second = await newestBy(userB, { media: true });
    quiet("xcrun", ["simctl", "terminate", B, BUNDLE]);
    step("12-photo-reopened-b", B, "testSeesPhoto", {}, { open: chat });
    pause(4000);
    const before2 = filesOf(second.objects);
    step("12-report-a", A, "testReportPhoto", {}, { open: "ilov3u://open/world/me/report" });
    const reported = byTime((await tables()).reports).at(-1);
    const named = Array.isArray(reported?.item_ids) ? reported.item_ids : JSON.parse(reported?.item_ids ?? "[]");
    results.push({ name: "12-report-names-it", ok: named.includes(second.id), note: `report ${reported?.id ?? "none"}: ${named.length} item(s)` });
    const removed = tool("remove.mjs", [reported.id, second.id]);
    results.push({ name: "12-operator-removes", ok: removed.ok && /"removed"/.test(removed.out), note: removed.out.replace(/\s+/g, " ").slice(0, 200) });
    if (!removed.ok) throw new Error(`remove.mjs: ${removed.out.trim()}`);
    step("13-removed-a", A, "testSeesChange", { FLOW_TOTAL: "0" }, { open: chat });
    step("13-removed-b", B, "testSeesChange", { FLOW_TOTAL: "0" }, { open: chat });
    {
      const left = waitGone(second.objects);
      results.push({ name: "13-files-gone-on-both", ok: before2.a > 0 && before2.b > 0 && !left.a && !left.b, note: `opened copies left: A ${left.a}, B ${left.b} (of ${before2.a} and ${before2.b})` });
      const logged = (await tables()).moderation_actions.filter((r) => r.report_id === reported.id);
      results.push({ name: "13-written-down", ok: logged.some((r) => r.action === "remove"), note: logged.map((r) => `${r.action} at ${r.created_at}`).join(", ") || "nothing" });
    }

    // 14. A warning: "a message from ilov3u" on the second phone; its push has no words.
    const warning = "after a report, please keep your messages kind. our rules are in the terms.";
    const warned = Date.now();
    const sent = tool("act.mjs", ["warn", userB, "--text", warning, "--yes"]);
    results.push({ name: "14-act-says-readable", ok: sent.ok && /readable by the ilov3u server/.test(sent.out), note: sent.ok ? "warned; the tool said the words are readable by the server" : sent.out.slice(0, 200) });
    if (!sent.ok) throw new Error(`act.mjs: ${sent.out.trim()}`);
    pause(3000);
    {
      const pushes = (await allPushes()).filter((p) => p.at >= warned && p.payload?.kind === "notice");
      const wordy = pushes.filter((p) => p.payload.aps?.alert?.body !== "something new ♡" || p.payload.aps?.alert?.title || shown(p).includes("messages kind"));
      results.push({ name: "14-push-wordless", ok: pushes.length > 0 && wordy.length === 0, note: `${pushes.length} notice push(es), ${wordy.length} with words: ${pushes[0] ? JSON.stringify(pushes[0].payload) : "none"}` });
      // The push as Apple would bring it, to the second phone with the app open (the fake APNs only
      // records it): it shows nothing there, and the page fetches the account at once.
      if (pushes[0]) handOver(B, pushes[0], "14-notice-push-b");
    }
    step("14-notice-light-b", B, "testAccountNotice", { FLOW_TEXT: warning, FLOW_OK: "0" }, { open: withScheme("ilov3u://open/world", "light") });
    picture("14-notice-dark-b", B, withScheme("ilov3u://open/world", "dark"));
    step("14-notice-ok-b", B, "testAccountNotice", { FLOW_TEXT: warning }, { open: withScheme("ilov3u://open/world", "light") });
    {
      const notice = (await tables()).account_notices.find((n) => n.text === warning);
      results.push({ name: "14-notice-seen-once", ok: Boolean(notice?.seen_at), note: notice ? `seen_at ${notice.seen_at ? "set" : "missing"}` : "no notice row" });
    }

    // 15. A report from the message's own menu: the message already picked, then sent.
    const message = "saving you the last bite tonight";
    step("15-text-b", B, "testChatSend", { FLOW_TEXT: message }, { open: chat });
    step("15-sees-a", A, "testChatSees", { FLOW_TEXT: message }, { open: chat });
    const said = await newestBy(userB);
    step("15-report-picker-light-a", A, "testReportFromMessage", { FLOW_TEXT: message, FLOW_SEND: "0" }, { open: withScheme(chat, "light") });
    picture("15-report-picker-dark-a", A, withScheme(`ilov3u://open/world/me/report?item=${said.id}`, "dark"));
    step("15-report-sent-a", A, "testReportFromMessage", { FLOW_TEXT: message }, { open: withScheme(chat, "light") });
    {
      const last = byTime((await tables()).reports).at(-1);
      const ids = Array.isArray(last?.item_ids) ? last.item_ids : JSON.parse(last?.item_ids ?? "[]");
      results.push({ name: "15-report-holds-the-message", ok: last?.id !== reported.id && ids.includes(said.id), note: `report ${last?.id}: ${ids.length} item(s), the message ${ids.includes(said.id) ? "in it" : "missing"}` });
    }

    // 16. "your data": the phone's own zip holds a photo.
    demo("mochi.png");
    step("16-photo-sent-b", B, "testSendPhoto", {}, { open: chat });
    step("16-photo-seen-a", A, "testSeesPhoto", {}, { open: chat });
    step("16-export-a", A, "testExportZip", {}, { open: withScheme("ilov3u://open/world/me/data", "light") });
    {
      const tmp = path.join(quiet("xcrun", ["simctl", "get_app_container", A, BUNDLE, "data"]).trim(), "tmp");
      const folder = fs.readdirSync(tmp).filter((f) => f.startsWith("export-")).map((f) => path.join(tmp, f)).find((f) => fs.existsSync(path.join(f, "ilov3u-on-this-phone.zip")));
      const listing = folder ? quiet("unzip", ["-l", path.join(folder, "ilov3u-on-this-phone.zip")]) : "";
      const media = listing.split("\n").filter((l) => /(^|\s|\/)media\/[^/\s]+$/.test(l.trim()));
      results.push({ name: "16-zip-has-a-photo", ok: media.length > 0, note: folder ? `${media.length} photo file(s) in media/, ${listing.split("\n").filter((l) => /items\/\S+\.json$/.test(l)).length} item file(s)` : "no zip in the app's tmp folder" });
    }
    step("16-export-closed-a", A, "testExportZip", { FLOW_CLOSE: "1" });

    // 17. The privacy policy and the terms, read in the app, light and dark.
    for (const scheme of ["light", "dark"]) {
      step(`17-privacy-${scheme}-a`, A, "testSees", { FLOW_SHOWING: "Privacy Policy", FLOW_TAP: "Privacy Policy", FLOW_THEN: "The short version" }, { open: withScheme("ilov3u://open/world/me/legal", scheme) });
      step(`17-privacy-closed-${scheme}-a`, A, "testSees", { FLOW_SHOWING: "The short version", FLOW_CLOSE: "1" });
      step(`17-terms-${scheme}-a`, A, "testSees", { FLOW_SHOWING: "Terms of Use", FLOW_TAP: "Terms of Use", FLOW_THEN: "The short version" }, { open: withScheme("ilov3u://open/world/me/legal", scheme) });
      step(`17-terms-closed-${scheme}-a`, A, "testSees", { FLOW_SHOWING: "The short version", FLOW_CLOSE: "1" });
    }
    for (const sim of [A, B]) quiet("xcrun", ["simctl", "openurl", sim, "ilov3u://open/world?scheme=light"]);

    // Light and dark of the rest: the chat as it is now, and the report screen.
    for (const scheme of ["light", "dark"]) picture(`18-chat-${scheme}-a`, A, withScheme(chat, scheme));
    quiet("xcrun", ["simctl", "openurl", A, "ilov3u://open/world?scheme=light"]);

    // No push since the run began carries a word of what was sent or said.
    {
      // Alerts only (a widgets push has none); the sealed parts are ciphertext.
      const pushes = (await allPushes()).filter((p) => p.at >= began && p.payload?.aps?.alert);
      const words = [message, warning, NAME_A, NAME_B, "photo"];
      const wordy = pushes.filter((p) => p.payload.aps.alert.body !== "something new ♡" || p.payload.aps.alert.title || words.some((w) => shown(p).includes(w)));
      results.push({ name: "18-no-words-in-pushes", ok: pushes.length > 0 && wordy.length === 0, note: `${pushes.length} pushes, ${wordy.length} with words` });
    }
  } else if (CHATRUN) {
    // Neutral sample pictures for the library (no real photos): soft tints in five shapes, a white
    // frame, and as many white dots as the picture's number, so each can be told apart.
    const SHAPES = [[600, 800], [800, 600], [700, 700], [300, 1200], [1200, 300]];
    const TINTS = [[246, 211, 225], [217, 230, 245], [227, 239, 223], [248, 230, 201], [235, 228, 220]];
    const media = path.join(WORK, "chat-run-media");
    fs.rmSync(media, { recursive: true, force: true });
    fs.mkdirSync(media, { recursive: true });
    const picture = (n) => {
      const [width, height] = SHAPES[(n - 1) % SHAPES.length];
      const [r, g, b] = TINTS[(n - 1) % TINTS.length];
      const data = Buffer.alloc(width * height * 4);
      const dot = Math.min(width, height) / 14;
      const dots = Array.from({ length: n }, (_, i) => [width / 2 + (i - (n - 1) / 2) * dot * 2.4, height / 2]);
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          const o = (y * width + x) * 4;
          const edge = Math.min(x, y, width - 1 - x, height - 1 - y);
          const white = (edge >= 14 && edge < 20) || dots.some(([cx, cy]) => (x - cx) ** 2 + (y - cy) ** 2 < dot * dot);
          data[o] = white ? 255 : r;
          data[o + 1] = white ? 255 : g;
          data[o + 2] = white ? 255 : b;
          data[o + 3] = 255;
        }
      const file = path.join(media, `sample-${String(n).padStart(2, "0")}.png`);
      fs.writeFileSync(file, encodePng({ width, height, data }, { alpha: false }));
      return file;
    };
    const pictures = Array.from({ length: 10 }, (_, i) => picture(i + 1));
    const video = path.join(media, "sample.mp4");
    // FIX281 sends no photos or videos (#285: albums aren't run again), so its library stays as it is.
    if (!FIX281) {
      run("swift", [path.join(ROOT, "ios", "scripts", "make-sample-video.swift"), video]);
      // The picker's newest are 1, then 2 … 10; albums take pictures only, 78 the video too (FLOW_VIDEO).
      quiet("xcrun", ["simctl", "addmedia", A, video]);
      for (const file of [...pictures].reverse()) quiet("xcrun", ["simctl", "addmedia", A, file]);
    }
    const plainShot = (name, sim, open, wait = 8000) => {
      log(`${name}: (opening ${open})`);
      quiet("xcrun", ["simctl", "openurl", sim, open]);
      pause(wait);
      results.push({ name, ok: true, file: shot(name, sim), note: open });
    };
    const chat = "ilov3u://open/world/chat";

    const us = "ilov3u://open/world/me";
    // The Us mock's states, from the Us lab's sample halves (the real page, sample values), and Us itself.
    const usShots = (prefix, scheme) => {
      plainShot(`${prefix}-us-${scheme}-a`, A, `${us}?scheme=${scheme}`);
      plainShot(`${prefix}-us-${scheme}-b`, B, `${us}?scheme=${scheme}`);
      for (const state of ["full", "mine", "theirs", "care", "invite", "long", "apart-off", "fresh", "unpaired"])
        plainShot(`${prefix}-us-lab-${state}-${scheme}-a`, A, `ilov3u://open/world/us-lab?state=${state}&scheme=${scheme}`, state === "mine" ? 8000 : undefined);
    };
    if (US_ONLY) {
      for (const scheme of ["light", "dark"]) usShots("83", scheme);
      for (const sim of [A, B]) quiet("xcrun", ["simctl", "openurl", sim, `${us}?scheme=light`]);
    } else if (FIX281) {
      // A test on one phone while the next step runs on the other (89: typing on one, "typing…" on
      // the other): its own out file and logs; `waitFor` polls the file, `done` is its exit code.
      const alongside = (name, sim, test, extra) => {
        const file = path.join(WORK, `${name}.out`);
        fs.writeFileSync(file, "");
        const settings = { ...extra, FLOW_OUT: file, FLOW_STILL: STILL ? "1" : "0" };
        log(`${name}: ${test} (alongside the next step)`);
        const logs = fs.openSync(path.join(WORK, `${name}.log`), "w");
        const child = spawn(
          "xcodebuild",
          ["test-without-building", "-xctestrun", xctestrun, "-destination", `platform=iOS Simulator,id=${sim},arch=x86_64`, "-derivedDataPath", `${testData}-alongside`, `-only-testing:FlowUITests/FlowUITests/${test}`],
          { cwd: ROOT, stdio: ["ignore", logs, logs], env: { ...process.env, ...Object.fromEntries(Object.entries(settings).map(([k, v]) => [`TEST_RUNNER_${k}`, v])) } },
        );
        const done = new Promise((resolve) => child.on("exit", (code) => resolve(code ?? 1)));
        return {
          done,
          said: () => fs.readFileSync(file, "utf8"),
          waitFor(tag, ms) {
            for (const until = Date.now() + ms; Date.now() < until; pause(2000)) if (fs.readFileSync(file, "utf8").includes(tag)) return true;
            return false;
          },
        };
      };
      const liveRecord = async () => (await fetch(`http://127.0.0.1:${PORT}/__test/live`)).json();

      if (want("88")) {
        // 88. The empty chat, its lock centred over its title; no streak at 0.
        plainShot("88-empty-chat-light-a", A, `${chat}?scheme=light`);
        plainShot("88-empty-chat-dark-b", B, `${chat}?scheme=dark`);
        quiet("xcrun", ["simctl", "openurl", B, `${chat}?scheme=light`]);
        pause(4000);
        step("88-no-streak-a", A, "testStreakTip", { FLOW_DAYS: "0" }, { open: chat });
      }

      if (want("89")) {
        // 89. Presence on two phones: "active" both ways; "typing…" while the other types (the two run
        // side by side), then "active" again; both ways.
        step("89-active-a", A, "testSeesPresence", { FLOW_STATE: "active" }, { open: chat });
        step("89-active-b", B, "testSeesPresence", { FLOW_STATE: "active" }, { open: chat });
        for (const [who, typer, seer, other] of [["a", A, B, "b"], ["b", B, A, "a"]]) {
          const typing = alongside(`89-typing-${who}`, typer, "testKeepTyping", { FLOW_TEXT: "thinking of you", FLOW_SECONDS: "50" });
          const started = typing.waitFor("FLOW-TYPING-STARTED", 180_000);
          log(`89-typing-${who}: ${started ? "typing" : "never started typing"}`);
          if (started) step(`89-sees-typing-${other}`, seer, "testSeesPresence", { FLOW_STATE: "typing…", FLOW_WAIT: "40" });
          else results.push({ name: `89-sees-typing-${other}`, test: "testSeesPresence", ok: false, why: `phone ${who.toUpperCase()} never started typing` });
          const typedExit = await typing.done;
          results.push({ name: `89-typing-${who}`, test: "testKeepTyping", ok: typedExit === 0, file: shot(`89-typing-${who}`, typer), note: typing.said().trim().replaceAll("\n", "; ") });
          step(`89-stopped-${other}`, seer, "testSeesPresence", { FLOW_STATE: "active", FLOW_WAIT: "30" });
        }
        const record = await liveRecord();
        const typedEvents = record.published.filter((event) => event.name === "typing");
        const typers = new Set(typedEvents.filter((event) => !event.data?.stop).map((event) => event.data?.from));
        results.push({
          name: "89-live",
          ok: typers.size === 2 && typedEvents.some((event) => event.data?.stop) && Object.values(record.here).some((ids) => ids.length >= 2),
          note: `present: ${JSON.stringify(Object.values(record.here).map((ids) => ids.length))}; typing said ${typedEvents.filter((e) => !e.data?.stop).length}× by ${typers.size} people, stopped ${typedEvents.filter((e) => e.data?.stop).length}×`,
        });
      }

      if (want("90")) {
        // 90. A message with a heart on it, seen on both phones, light and dark.
        const loved = "you made my whole day";
        // Each phone opens the chat first (FIX289 runs 90 straight after 04, on the space screen).
        step("90-text-a", A, "testChatSend", { FLOW_TEXT: loved }, { open: chat });
        step("90-heart-b", B, "testReactAndReply", { FLOW_TEXT: loved }, { open: chat });
        step("90-sees-heart-a", A, "testSeesReactAndReply");
        plainShot("90-heart-dark-a", A, `${chat}?scheme=dark`);
        plainShot("90-heart-dark-b", B, `${chat}?scheme=dark`);
        for (const sim of [A, B]) quiet("xcrun", ["simctl", "openurl", sim, `${chat}?scheme=light`]);
        pause(4000);
      }

      if (want("92")) {
        // 92. A signal and its answer, then the signals open: the drawn pictures, light and dark.
        step("92-signal-a", A, "testSendSignal", { FLOW_SIGNAL: "a big hug" });
        step("92-signal-answered-b", B, "testAnswerSignal");
        plainShot("92-signal-dark-b", B, `${chat}?scheme=dark`);
        quiet("xcrun", ["simctl", "openurl", B, `${chat}?scheme=light`]);
        step("92-signals-open-a", A, "testOpenSignals");
        plainShot("92-signals-open-dark-a", A, `${chat}?scheme=dark`);
        quiet("xcrun", ["simctl", "openurl", A, `${chat}?scheme=light`]);
        pause(4000);

        // 92s. Both sent something today: the streak is 1; its bubble opens on a tap and closes by itself,
        // on a second tap and on a tap elsewhere (#277).
        step("92-streak-a", A, "testStreakTip", { FLOW_DAYS: "1" }, { open: chat });
      }

      if (want("93")) {
        // 93. The first phone sad: the second sees it on their half and uses both of its sheet's buttons
        // (the comfort, then "message", which opens the chat); the comfort arrives. Then its chat in
        // each tint (sad, happy, grumpy), light and dark.
        step("93-feel-sad-a", A, "testSetToday", { FLOW_FEELING: "sad", FLOW_BATTERY: "2" }, { open: `${us}?scheme=light` });
        step("93-their-half-b", B, "testSeesToday", { FLOW_FEELING: "sad", FLOW_BATTERY: "2", FLOW_COMFORT: "send i love you" }, { open: us });
        step("93-comfort-a", A, "testChatSees", { FLOW_TEXT: "Sam says I love you" }, { open: chat });
        for (const feeling of ["sad", "happy", "grumpy"]) {
          if (feeling !== "sad") step(`93-feel-${feeling}-a`, A, "testSetToday", { FLOW_FEELING: feeling, FLOW_BATTERY: "4" }, { open: `${us}?scheme=light` });
          plainShot(`93-chat-${feeling}-light-a`, A, `${chat}?scheme=light`);
          plainShot(`93-chat-${feeling}-dark-a`, A, `${chat}?scheme=dark`);
        }
      }

      if (want("94")) {
        // 94. One look at each tab (the status-bar strip, the tint and the clipping fix reach them all),
        // light and dark; then the labs: Us's sheets, the header (the streak's bubble open, long names),
        // the album viewer's ✕, and the looks sheet's tabs.
        const TABS = [["shrine", "ilov3u://open/world"], ["notes", "ilov3u://open/world/mail"], ["chat", chat], ["play", "ilov3u://open/world/play"], ["us", us]];
        for (const scheme of ["light", "dark"]) {
          for (const [tab, url] of TABS) plainShot(`94-tab-${tab}-${scheme}-a`, A, `${url}?scheme=${scheme}`);
          for (const state of ["mine", "theirs", "care"]) plainShot(`94-us-lab-${state}-${scheme}-a`, A, `ilov3u://open/world/us-lab?state=${state}&scheme=${scheme}`);
          plainShot(`94-header-${scheme}-a`, A, `ilov3u://open/world/header-lab?scheme=${scheme}`);
          plainShot(`94-header-tip-${scheme}-a`, A, `ilov3u://open/world/header-lab?tip=1&scheme=${scheme}`);
          plainShot(`94-viewer-${scheme}-a`, A, `ilov3u://open/world/album-lab?count=10&viewer=10&scheme=${scheme}`, 10000);
          for (const tab of ["theme", "background", "privacy"]) plainShot(`94-looks-${tab}-${scheme}-a`, A, `${chat}?look=${tab}&scheme=${scheme}`);
        }
        for (const sim of [A, B]) quiet("xcrun", ["simctl", "openurl", sim, "ilov3u://open/world?scheme=light"]);
      }

      if (want("95")) {
        // 95. A feeling note (#289 D; the Us v2 SPEC section 7): set, settled, pushed without words.
        const before = Date.now();
        step("95-feel-lonely-a", A, "testSetToday", { FLOW_FEELING: "lonely", FLOW_BATTERY: "6" }, { open: `${us}?scheme=light` });
        let note = null;
        for (const deadline = Date.now() + 120_000; !note && Date.now() < deadline; pause(2000)) {
          note = (await allPushes()).find((p) => p.at >= before && p.payload?.ilov3u?.item && p.payload.aps?.alert) ?? null;
        }
        const text = note ? JSON.stringify(note.payload) : "";
        results.push({
          name: "95-feeling-note-pushed",
          ok: Boolean(note) && note.at - before >= 55_000 && !/lonely|battery|feeling|missing|Robin/i.test(text) && note.payload.aps.alert.body === "something new ♡",
          note: note ? `${Math.round((note.at - before) / 1000)} s after the step began (60 s settle); ${pushNote(note)}` : "no push within 120 s",
        });
        // Only the one: nothing more while the feeling stays.
        pause(15_000);
        const more = (await allPushes()).filter((p) => p.at >= before && p.payload?.ilov3u?.item && p.payload.aps?.alert).length;
        results.push({ name: "95-one-note", ok: more === 1, note: `${more} alerting push(es) to the second phone since the change` });
        // The banner as the second phone's extension words it: title the name, the line without its lead.
        const worded = {
          aps: { alert: { title: "Robin", body: noteBody(noteLine("lonely", 6, "Robin"), "Robin") }, sound: "chat.caf", category: "FEEL_MISS", "thread-id": "feelings" },
          ilov3u: { kind: "feeling_note" },
        };
        // The app shows no banner while it's open, so it's closed first: the banner lands on the home screen.
        for (const scheme of ["light", "dark"]) {
          quiet("xcrun", ["simctl", "ui", B, "appearance", scheme]);
          try {
            quiet("xcrun", ["simctl", "terminate", B, BUNDLE]);
          } catch {
            // Not running.
          }
          pause(3000);
          const file = path.join(WORK, `95-worded-${scheme}.json`);
          fs.writeFileSync(file, JSON.stringify(worded));
          quiet("xcrun", ["simctl", "push", B, BUNDLE, file]);
          pause(1500);
          results.push({ name: `95-feeling-banner-${scheme}-b`, ok: true, file: shot(`95-feeling-banner-${scheme}-b`, B), note: `${worded.aps.alert.title}: ${worded.aps.alert.body} (FEEL_MISS: "send miss you")` });
          pause(6000);
        }
        quiet("xcrun", ["simctl", "ui", B, "appearance", "light"]);
        for (const scheme of ["light", "dark"]) {
          plainShot(`95-widgets-${scheme}-a`, A, `ilov3u://open/world/me/widgets?scheme=${scheme}`);
          plainShot(`95-notifications-${scheme}-b`, B, `ilov3u://open/world/me/notifications?scheme=${scheme}`);
        }
        for (const sim of [A, B]) quiet("xcrun", ["simctl", "openurl", sim, "ilov3u://open/world?scheme=light"]);
      }
    } else {
      // 70. The empty chat, with its E2E card, before anything is said.
      plainShot("70-empty-chat-a", A, `${chat}?scheme=light`);
      plainShot("70-empty-chat-dark-b", B, `${chat}?scheme=dark`);
      quiet("xcrun", ["simctl", "openurl", B, `${chat}?scheme=light`]);

      // 71–72. Albums of 1, 2, 3 (with a caption), 4, 5 and 10; the second phone sees them all.
      const caption = "the picnic, all three";
      let total = 0;
      for (const count of [1, 2, 3, 4, 5, 10]) {
        total += count;
        step(`71-album-${count}-a`, A, "testSendAlbum", { FLOW_COUNT: String(count), FLOW_TOTAL: String(total), ...(count === 3 ? { FLOW_TEXT: caption } : {}) }, { open: count === 1 ? chat : undefined });
      }
      step("72-albums-seen-b", B, "testSeesAlbum", { FLOW_TOTAL: String(total), FLOW_LOADED: "1", FLOW_TEXT: caption }, { open: chat });
      // 73. The viewer on the 10: left open at 3 / 10 for its picture, then closed with a swipe down.
      step("73-viewer-b", B, "testViewer", { FLOW_COUNT: "10" });
      step("73-viewer-closed-b", B, "testViewerClose");
      // 74. A heart and a reply on the caption; the first phone sees both.
      const reply = "best day ♡";
      step("74-react-reply-b", B, "testReactAndReply", { FLOW_TEXT: caption, FLOW_REPLY: reply });
      step("74-sees-react-reply-a", A, "testSeesReactAndReply", { FLOW_REPLY: reply });
      // 75. The first phone deletes its 1-photo album: it folds away on both.
      total -= 1;
      step("75-delete-album-a", A, "testUnsend", { FLOW_TILE: "first", FLOW_TOTAL: String(total) });
      step("75-sees-deleted-b", B, "testSeesChange", { FLOW_TOTAL: String(total) });
      // 76. A spoiler album of three: hidden on the second phone (its picture), then one tap shows all.
      total += 3;
      step("76-spoiler-a", A, "testSendAlbum", { FLOW_COUNT: "3", FLOW_TOTAL: String(total), FLOW_SPOILER: "1" });
      step("76-spoiler-seen-b", B, "testSeesAlbum", { FLOW_TOTAL: String(total) });
      step("76-spoiler-revealed-b", B, "testRevealSpoiler");
      // 77. A photo to see once, opened once.
      step("77-once-a", A, "testSendOncePhoto");
      step("77-once-opened-b", B, "testOpenOncePhoto");
      // 78. An album mixed with the video (the newest video and pictures 1, 2).
      quiet("xcrun", ["simctl", "addmedia", A, video]);
      total += 3;
      step("78-mixed-a", A, "testSendAlbum", { FLOW_COUNT: "3", FLOW_TOTAL: String(total), FLOW_VIDEO: "1" });
      step("78-mixed-seen-b", B, "testSeesAlbum", { FLOW_TOTAL: String(total) });
      // 79. A GIF each way (the development fixture).
      step("79-gif-a", A, "testSendGif", { FLOW_GIF: "cute cat" });
      step("79-gif-seen-b", B, "testSeesGif", { FLOW_GIF: "cute cat" });
      step("79-gif-b", B, "testSendGif", { FLOW_GIF: "sleepy" });
      step("79-gif-seen-a", A, "testSeesGif", { FLOW_GIF: "sleepy" });
      // 80. A voice note (the Simulator records from the Mac's microphone): soft.
      const voice = step("80-voice-a", A, "testVoiceNote", { FLOW_SECONDS: "3" }, { soft: true });
      if (/FLOW-VOICE-SENT yes/.test(voice)) step("80-voice-seen-b", B, "testSeesVoiceNote", {}, { soft: true });
      // 81. A signal and its answer in kind.
      step("81-signal-a", A, "testSendSignal", { FLOW_SIGNAL: "a big hug" });
      step("81-signal-answered-b", B, "testAnswerSignal");
      // 82. A message edited, another deleted; both seen across.
      step("82-text-a", A, "testChatSend", { FLOW_TEXT: "see you at 7" });
      step("82-edit-a", A, "testEditMessage", { FLOW_TEXT: "see you at 7", FLOW_EDIT: "see you at 8" });
      step("82-edit-seen-b", B, "testSeesChange", { FLOW_TEXT: "see you at 8", FLOW_EDITED: "1" });
      step("82-oops-a", A, "testChatSend", { FLOW_TEXT: "oops, wrong chat" });
      step("82-oops-seen-b", B, "testChatSees", { FLOW_TEXT: "oops, wrong chat" });
      step("82-delete-a", A, "testUnsend", { FLOW_TEXT: "oops, wrong chat" });
      step("82-delete-seen-b", B, "testSeesChange", { FLOW_GONE: "oops, wrong chat" });
      // 83. Pictures: both chats light and dark, the GIF box, the album lab and its viewer, the looks
      // sheet's tabs, the header lab, and Us.
      for (const scheme of ["light", "dark"]) {
        plainShot(`83-chat-${scheme}-a`, A, `${chat}?scheme=${scheme}`);
        plainShot(`83-chat-${scheme}-b`, B, `${chat}?scheme=${scheme}`);
        step(`83-gif-box-${scheme}-b`, B, "testOpenGifBox", {}, { open: `${chat}?scheme=${scheme}` });
        plainShot(`83-albums-${scheme}-a`, A, `ilov3u://open/world/album-lab?scheme=${scheme}`);
        plainShot(`83-albums-10-${scheme}-a`, A, `ilov3u://open/world/album-lab?count=10&scheme=${scheme}`);
        plainShot(`83-viewer-${scheme}-a`, A, `ilov3u://open/world/album-lab?count=10&viewer=10&scheme=${scheme}`, 10000);
        for (const tab of ["theme", "background", "bubbles", "words", "privacy"]) plainShot(`83-looks-${tab}-${scheme}-a`, A, `${chat}?look=${tab}&scheme=${scheme}`);
        plainShot(`83-header-${scheme}-a`, A, `ilov3u://open/world/header-lab?scheme=${scheme}`);
        usShots("83", scheme);
      }
      for (const sim of [A, B]) quiet("xcrun", ["simctl", "openurl", sim, "ilov3u://open/world?scheme=light"]);
      // 84. Each picks a look: a shared theme (cream), their own bubbles (paper notes, pixel retro).
      step("84-look-a", A, "testPickChatLook", { FLOW_THEME: "cream", FLOW_BUBBLE: "paper notes" }, { open: chat });
      step("84-look-b", B, "testPickChatLook", { FLOW_THEME: "cream", FLOW_BUBBLE: "pixel retro" }, { open: chat });
      plainShot("84-look-seen-a", A, chat);
      plainShot("84-look-seen-b", B, chat);
    }
    // 85–87. Us on two phones (us-profile v2): each sets today in their own half; the other sees it on
    // their half without reopening; a feeling that needs care offers its comfort, which arrives.
    if (!FIX281) {
    step("85-us-set-a", A, "testSetToday", { FLOW_FEELING: "sad", FLOW_BATTERY: "2" }, { open: us, soft: true });
    step("85-us-sees-b", B, "testSeesToday", { FLOW_FEELING: "sad", FLOW_BATTERY: "2", FLOW_COMFORT: "send i love you" }, { open: us, soft: true });
    step("85-us-comfort-a", A, "testChatSees", { FLOW_TEXT: "Sam says I love you" }, { open: chat, soft: true });
    step("86-us-set-b", B, "testSetToday", { FLOW_FEELING: "cosy", FLOW_BATTERY: "6" }, { open: us, soft: true });
    step("86-us-sees-a", A, "testSeesToday", { FLOW_FEELING: "cosy", FLOW_BATTERY: "6" }, { open: us, soft: true });
    plainShot("87-us-a", A, us);
    plainShot("87-us-b", B, us);
    }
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
      // 67 (lists/68): the chat's looks sheet, its free and plus choices, by its link.
      ["67-looks-theme-a", A, "ilov3u://open/world/chat?look=theme"],
      ["67-looks-bubbles-a", A, "ilov3u://open/world/chat?look=bubbles"],
      ["67-looks-background-a", A, "ilov3u://open/world/chat?look=background"],
      ["67-looks-words-b", B, "ilov3u://open/world/chat?look=words"],
      ["67-looks-new-themes-a", A, "ilov3u://open/world/chat?look=theme&at=letter"],
      ["67-looks-new-themes-2-a", A, "ilov3u://open/world/chat?look=theme&at=denim"],
      ["67-looks-new-bubbles-a", A, "ilov3u://open/world/chat?look=bubbles&at=crochet"],
      ["67-looks-new-typing-a", A, "ilov3u://open/world/chat?look=bubbles&at=yarn"],
    ]) {
      log(`${name}: (opening ${open})`);
      quiet("xcrun", ["simctl", "openurl", sim, open]);
      pause(8000);
      results.push({ name, ok: true, file: shot(name, sim), note: open });
    }
    // 68: the same screens in the dark preview (lib/scheme.js: a link's ?scheme=, kept on the
    // phone), then back to light.
    for (const [name, sim, open] of [
      ["68-dark-home-a", A, "ilov3u://open/world?scheme=dark"],
      ["68-dark-chat-a", A, "ilov3u://open/world/chat?scheme=dark"],
      ["68-dark-looks-a", A, "ilov3u://open/world/chat?look=theme&scheme=dark"],
      ["68-dark-looks-new-a", A, "ilov3u://open/world/chat?look=theme&at=quilt&scheme=dark"],
      ["68-dark-jar-b", B, "ilov3u://open/world/mail?jar=1&scheme=dark"],
      ["68-dark-me-b", B, "ilov3u://open/world/me?scheme=dark"],
    ]) {
      log(`${name}: (opening ${open})`);
      quiet("xcrun", ["simctl", "openurl", sim, open]);
      pause(8000);
      results.push({ name, ok: true, file: shot(name, sim), note: open });
    }
    // 69 (#270): the chat header up close, the lab's samples (src/world/chat/HeaderLab.jsx) at
    // 375 pt, in dark and then light, to sit beside 66-chat-a and 68-dark-chat-a.
    for (const [name, sim, open] of [
      ["69-header-dark-a", A, "ilov3u://open/world/header-lab?scheme=dark"],
      ["69-header-light-a", A, "ilov3u://open/world/header-lab?scheme=light"],
    ]) {
      log(`${name}: (opening ${open})`);
      quiet("xcrun", ["simctl", "openurl", sim, open]);
      pause(8000);
      results.push({ name, ok: true, file: shot(name, sim), note: open });
    }
    for (const sim of [A, B]) quiet("xcrun", ["simctl", "openurl", sim, "ilov3u://open/world?scheme=light"]);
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
      quiet("xcrun", ["simctl", "launch", "--terminate-running-process", sim, BUNDLE, ...APP_ARGS]);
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
  } else if (GAMES) {
    const tables = async () => (await call("/__test/dump")).tables;
    const inviter = (await tables()).invites.at(-1)?.inviter_id;
    if (!inviter) throw new Error("the inviter wasn't found");
    const seatOf = async (userId) => (await tables()).space_members.find((m) => m.user_id === userId)?.seat ?? null;
    const seatA = await seatOf(inviter);
    const seatB = seatA === "a" ? "b" : "a";
    const match = async (game) => (await tables()).duo_matches.filter((m) => m.game === game).sort((x, y) => Date.parse(y.created_at) - Date.parse(x.created_at))[0] ?? null;
    const duoLink = (game) => `ilov3u://open/world/play?duo=${game}`;
    const pushesBefore = (await allPushes()).length;

    if (!ONLY_7B) {
    // 55. Four in a row to the end: the first phone (Robin) challenges and goes first; seven pieces.
    {
      const game = "four-in-a-row";
      const moves = [
        [A, "1", "Sam’s thinking|waiting for Sam", { FLOW_START: "challenge" }],
        [B, "2", "Robin’s thinking|waiting for Robin"],
        [A, "1", "Sam’s thinking|waiting for Sam"],
        [B, "2", "Robin’s thinking|waiting for Robin"],
        [A, "1", "Sam’s thinking|waiting for Sam"],
        [B, "2", "Robin’s thinking|waiting for Robin"],
        [A, "1", "you won!"],
      ];
      moves.forEach(([sim, column, expect, extra = {}], n) => {
        step(`55-four-move-${n + 1}-${sim === A ? "a" : "b"}`, sim, "testDuoColumn", { FLOW_COLUMN: column, FLOW_EXPECT: expect, ...extra }, { open: duoLink(game) });
      });
      const seen = found(step("55-four-result-b", B, "testDuoOpen", { FLOW_EXPECT: "Robin got this one" }, { open: duoLink(game) }), "FLOW-DUO-SEES");
      const row = await match(game);
      const all = await tables();
      const stickers = (all.kv.find((r) => r.key === "stickers")?.value ?? []).filter((e) => e.game === game);
      const progress = all.game_progress.filter((r) => r.game === game).map((r) => r.data?.finished ?? 0);
      const plays = all.game_stats.filter((r) => r.game === game).reduce((sum, r) => sum + r.plays, 0);
      results.push({
        name: "55-four-in-a-row-to-the-end",
        ok: row?.status === "done" && row?.result?.winner === seatA && Boolean(seen) && stickers.length === 2 && progress.length === 2 && progress.every((n) => n === 1) && plays === 1,
        note: `the match ${row?.status}, won by the first phone's seat (${row?.result?.winner} = ${seatA}) in version ${row?.version}; the second phone shows “${(seen ?? "nothing").replaceAll("_", " ")}”; ${stickers.length} stickers (${stickers.map((e) => e.id).join(", ")}); finished ${progress.join(", ")}; ${plays} play counted`,
      });
    }

    // 56. A doodle round: the second phone draws, the first guesses.
    {
      const game = "doodle-post";
      step("56-doodle-draw-b", B, "testDoodleDraw", { FLOW_START: "let’s play", FLOW_EXPECT: "Robin’s guessing|waiting for Robin’s guess" }, { open: duoLink(game) });
      const row = await match(game);
      const word = row?.state?.secret?.word ?? "";
      const drawing = row?.state?.drawing ?? null;
      const all = await tables();
      const item = all.sealed_items.find((i) => i.id === drawing);
      const text = JSON.stringify(all);
      results.push({
        name: "56-doodle-sealed",
        ok: /^[0-9a-f-]{36}$/.test(drawing ?? "") && Boolean(item) && item.author_user_id !== inviter && !/"strokes"/.test(text),
        note: `the match names the doodle ${drawing ? drawing.slice(0, 8) + "…" : "nothing"}, a sealed item of the second phone's (${item ? `${item.padded_size ?? "?"} bytes sealed` : "not found"}); no stroke in any table`,
      });
      const seen = found(step("56-doodle-guess-a", A, "testDoodleGuess", { FLOW_WORD: word, FLOW_EXPECT: "pick a word to draw" }, { open: duoLink(game) }), "FLOW-DUO-SEES");
      const after = await match(game);
      results.push({
        name: "56-doodle-round-guessed",
        ok: Boolean(seen) && after?.state?.round === 2 && after?.state?.last?.guessedBy === seatA,
        note: `the first phone spelled the ${word.length}-letter word from the tiles; round ${after?.state?.round}, ${after?.state?.points ?? 0} ♡; it shows “${(seen ?? "nothing").replaceAll("_", " ")}”`,
      });
    }

    // 57. Hush with both here, over the space's one live channel.
    {
      const game = "hush";
      const liveBefore = (await call("/__test/live")).published.length;
      step("57-hush-open-b", B, "testDuoOpen", { FLOW_START: "start together", FLOW_EXPECT: "waiting for Robin|hold to begin" }, { open: duoLink(game) });
      const here = found(step("57-hush-ready-a", A, "testHushReady", { FLOW_EXPECT: "hold to begin" }, { open: duoLink(game) }), "FLOW-DUO-SEES");
      step("57-hush-ready-b", B, "testHushReady", { FLOW_EXPECT: "hold to begin|Robin is ready" });
      const live = (await call("/__test/live")).published.slice(liveBefore);
      const heres = live.filter((p) => p.name === "here");
      const channels = new Set(live.map((p) => p.channel));
      const row = await match(game);
      results.push({
        name: "57-hush-both-here",
        ok: Boolean(here) && row?.state?.phase === "play" && heres.length >= 2 && channels.size === 1,
        note: `the first phone saw “${(here ?? "nothing").replaceAll("_", " ")}” (the second one here); ${heres.length} "here" events and ${live.length - heres.length} others, all on ${channels.size} channel (${[...channels].join(", ")}); phase ${row?.state?.phase}`,
      });
      const hands = row?.state?.private ?? {};
      const lowFirst = (hands[seatA]?.[0] ?? 101) < (hands[seatB]?.[0] ?? 101) ? [A, B] : [B, A];
      step(`57-hush-play-${lowFirst[0] === A ? "a" : "b"}`, lowFirst[0], "testHushPlay", { FLOW_EXPECT: "played so far|level|hold" });
      step(`57-hush-play-${lowFirst[1] === A ? "a" : "b"}`, lowFirst[1], "testHushPlay", { FLOW_EXPECT: "level|hold|played so far" });
      const after = await match(game);
      results.push({
        name: "57-hush-level-cleared",
        ok: after?.state?.cleared === 1 && after?.state?.level === 2 && after?.state?.hearts === row?.state?.hearts,
        note: `cards ${hands[seatA]?.[0]} (first phone) and ${hands[seatB]?.[0]} (second), lowest first; level ${after?.state?.level}, ${after?.state?.cleared} cleared, ${after?.state?.hearts} hearts`,
      });
    }
    }

    // Phase 7b: made for each other, and the two redesigns.
    const seatSim = (seat) => (seat === seatA ? A : B);
    const sealedBy = async (id) => (await tables()).sealed_items.find((i) => i.id === id) ?? null;
    const collectedBoth = async (game) => (await tables()).kv.find((r) => r.key === "stickers")?.value?.filter((e) => e.game === game).length ?? 0;
    const finishedBoth = async (game) => (await tables()).game_progress.filter((r) => r.game === game).map((r) => r.data?.finished ?? 0);
    // Words a step typed: none may show in any table (counted before, so a word the app already
    // holds elsewhere, a card's noun say, doesn't count).
    const plainCount = async (words) => {
      const text = JSON.stringify(await tables()).toLowerCase();
      return Object.fromEntries(words.map((w) => [w, text.split(w.toLowerCase()).length - 1]));
    };
    const noNewPlain = (before, after) => Object.keys(before).filter((w) => after[w] > before[w]);

    // 59. A bouquet made on the first phone and given; the second phone unwraps it.
    {
      const game = "bouquet-gift";
      step("59-bouquet-give-a", A, "testBouquetGive", { FLOW_EXPECT: "sent ♡" }, { open: "ilov3u://open/world/play?game=bouquet" });
      const sent = await match(game);
      const item = await sealedBy(sent?.state?.item);
      const seen = found(step("59-bouquet-open-b", B, "testDuoOpen", { FLOW_START: "open it", FLOW_EXPECT: "a bouquet, just for you|make one back" }, { open: duoLink(game) }), "FLOW-DUO-SEES");
      const row = await match(game);
      const keys = Object.keys(row?.state ?? {}).sort().join(",");
      const finished = await finishedBoth(game);
      results.push({
        name: "59-bouquet-made-and-opened",
        ok: row?.status === "done" && Boolean(item) && item.author_user_id === inviter && Boolean(seen) && keys === "item,maker,openedAt,phase,receiver" && finished.length === 2 && finished.every((n) => n === 1) && (await collectedBoth(game)) === 2,
        note: `the match points to a sealed item of the first phone's (${item ? `${item.padded_size ?? "?"} bytes` : "not found"}); its board holds only ${keys}; ${row?.status}; the second phone shows “${(seen ?? "nothing").replaceAll("_", " ")}”; finished ${finished.join(", ")}`,
      });
    }

    // 60. A quiz round: the first phone writes one question and its answer, the second answers.
    {
      const game = "quizzes";
      const words = ["which tea first thing?", "lemon balm", "earl grey"];
      const before = await plainCount(words);
      step("60-quiz-write-a", A, "testQuizWrite", { FLOW_QUESTION: words[0], FLOW_CHOICES: `${words[1]}|${words[2]}`, FLOW_PICK: "2", FLOW_EXPECT: "sent ♡" }, { open: duoLink(game) });
      const seen = found(step("60-quiz-answer-b", B, "testQuizAnswer", { FLOW_ANSWER: words[2], FLOW_EXPECT: "1 of 1 matched" }, { open: duoLink(game) }), "FLOW-DUO-SEES");
      const row = await match(game);
      const leaked = noNewPlain(before, await plainCount(words));
      results.push({
        name: "60-quiz-round",
        ok: row?.status === "done" && row?.result?.score === 1 && JSON.stringify(row?.state?.matches) === "[true]" && Boolean(seen) && leaked.length === 0,
        note: `${row?.result?.score} of ${row?.result?.total} matched (the server compared tags: ${JSON.stringify(row?.state?.matches)}); the second phone shows “${(seen ?? "nothing").replaceAll("_", " ")}”; ${leaked.length ? `in plain: ${leaked.join(", ")}` : "no question or answer in any table"}`,
      });
    }

    // 61. Us, in pieces with a photo: the first phone sends one of the app's own pictures, 3×3; the
    // second phone opens it and slides it back (the slides worked out here from the dealt tiles).
    {
      const game = "us-in-pieces";
      const caption = "us by the sea";
      const photo = path.join(WORK, "flow-photo.jpg");
      quiet("sips", ["-s", "format", "jpeg", path.join(ROOT, "public", "app-icons", "original.png"), "--out", photo]);
      quiet("xcrun", ["simctl", "addmedia", A, photo]);
      const before = await plainCount([caption]);
      step("61-pieces-send-a", A, "testPiecesSend", { FLOW_CAPTION: caption, FLOW_EXPECT: "sent ♡" }, { open: duoLink(game) });
      const sent = await match(game);
      const tiles = sent?.state?.tiles ?? [];
      // The labels follow the board as it moves: work them out tap by tap.
      const labels = [];
      const board = [...tiles];
      for (const at of solveSlides(tiles, 3)) {
        labels.push(`piece ${board[at] + 1}`);
        const gap = board.indexOf(8);
        [board[gap], board[at]] = [board[at], board[gap]];
      }
      const seen = found(step("61-pieces-solve-b", B, "testPiecesSolve", { FLOW_PIECES: labels.join("|"), FLOW_EXPECT: "back together in" }, { open: duoLink(game) }), "FLOW-DUO-SEES");
      const row = await match(game);
      const item = await sealedBy(sent?.state?.item);
      const media = (await tables()).media_objects?.length ?? 0;
      const leaked = noNewPlain(before, await plainCount([caption]));
      results.push({
        name: "61-us-in-pieces-with-a-photo",
        ok: row?.status === "done" && row?.state?.slides === labels.length && Boolean(item) && item.author_user_id === inviter && media > 0 && Boolean(seen) && leaked.length === 0,
        note: `dealt ${JSON.stringify(tiles)}, back in ${row?.state?.slides} slides; the photo and caption are a sealed item of the first phone's, the photo sealed media (${media} objects); the second phone shows “${(seen ?? "nothing").replaceAll("_", " ")}”; ${leaked.length ? "the caption in plain" : "no caption in any table"}`,
      });
    }

    // 62. The secret word to the end: the second phone sets four letters for the first, which finds
    // them on the second try.
    {
      const [word, first, note] = ["wisp", "wish", "for the walk home"];
      const before = await plainCount([word, first, note]);
      step("62-secret-word-set-b", B, "testSecretWordSet", { FLOW_WORD: word, FLOW_NOTE: note, FLOW_EXPECT: "today" }, { open: "ilov3u://open/world/play?game=secret-word" });
      const seen = found(step("62-secret-word-guess-a", A, "testSecretWordGuess", { FLOW_GUESSES: `${first}|${word}`, FLOW_EXPECT: "2 tries|it was" }, { open: "ilov3u://open/world/play?game=secret-word" }), "FLOW-DUO-SEES");
      const progress = (await tables()).game_progress.find((r) => r.game === "secret-word" && r.user_id === inviter)?.data ?? {};
      const play = Object.values(progress.plays ?? {}).at(-1) ?? null;
      const leaked = noNewPlain(before, await plainCount([word, first, note]));
      results.push({
        name: "62-secret-word-to-the-end",
        ok: play?.solved === true && play?.rows?.length === 2 && play.rows[0].blooms === 3 && play.rows[0].seeds === 0 && play.rows[0].bee === 0 && Boolean(seen) && leaked.length === 0,
        note: `the first phone's plants: ${JSON.stringify(play?.rows)}; it shows “${(seen ?? "nothing").replaceAll("_", " ")}”; ${leaked.length ? `in plain: ${leaked.join(", ")}` : "no letter of it in any table"}`,
      });
    }

    // 63. A whisper grid match to the end: six whispers, each for one of the whisperer's pairs, and
    // the planter plants that pair (the script reads the keys from the server's board).
    {
      const game = "whisper-grid";
      const { whisperProblem } = await import("../shared/duo/whisper-grid.js");
      step("63-whisper-start-a", A, "testDuoOpen", { FLOW_START: "start together", FLOW_EXPECT: "your pairs still to bloom|Sam whispers first" }, { open: duoLink(game) });
      const candidates = ["moonlit", "velvet", "harbour", "lantern", "meadow", "sunbeam", "pebble", "drizzle", "hammock", "orchard", "cinnamon", "driftwood", "marmalade", "snowfall"];
      const whispers = [];
      for (let turn = 0; turn < 6; turn += 1) {
        const row = await match(game);
        const { cards, giver, bloomed } = row.state;
        const key = row.state.private[giver].key;
        const pair = ["1", "2", "3"].find((p) => [...key].some((mark, at) => mark === p && !bloomed[at]));
        const at = [...key].flatMap((mark, i) => (mark === pair ? [i] : []));
        const word = candidates.find((w) => !whispers.includes(w) && !whisperProblem(w, cards));
        whispers.push(word);
        const planter = giver === "a" ? "b" : "a";
        const last = turn === 5;
        step(`63-whisper-${turn + 1}-give-${seatSim(giver) === A ? "a" : "b"}`, seatSim(giver), "testWhisperGive", { FLOW_WORD: word, FLOW_EXPECT: "Sam is planting|Robin is planting" }, { open: duoLink(game) });
        step(`63-whisper-${turn + 1}-plant-${seatSim(planter) === A ? "a" : "b"}`, seatSim(planter), "testWhisperPlant", { FLOW_CARDS: at.map((i) => cards[i]).join("|"), FLOW_EXPECT: last ? "all six pairs" : "your pairs still to bloom|now Sam is thinking|now Robin is thinking" }, { open: duoLink(game) });
      }
      const row = await match(game);
      const text = JSON.stringify(await tables());
      const leaked = whispers.filter((w) => text.includes(`"${w}"`));
      const finished = await finishedBoth(game);
      results.push({
        name: "63-whisper-grid-to-the-end",
        ok: row?.status === "done" && row?.result?.won === true && row?.result?.score === 6 && row?.state?.turns?.every((t) => t.bloom) && leaked.length === 0 && finished.every((n) => n === 1),
        note: `${row?.state?.turns?.length} whispers (sealed ids), every plant bloomed; won with ${row?.result?.score} drops of dew left; ${leaked.length ? `in plain: ${leaked.join(", ")}` : "no whisper in any table"}; finished ${finished.join(", ")}`,
      });
    }

    // Every push about a match said only "your move", and a made thing's only "something new ♡".
    const duoPushes = (await allPushes()).slice(pushesBefore).filter((p) => !p.payload?.ilov3u?.item);
    const madePushes = duoPushes.filter((p) => p.payload?.aps?.alert?.body === "something new ♡");
    const turnPushes = duoPushes.filter((p) => !madePushes.includes(p));
    const wordyOf = (list) => list.filter((p) => /four|doodle|hush|won|Robin|Sam|bouquet|quiz|tea|lemon|pieces|lilac|photo|whisper|secret|wisp/i.test(JSON.stringify(p.payload.aps)));
    const wordy = [...turnPushes.filter((p) => p.payload?.aps?.alert?.body !== "your move"), ...wordyOf(turnPushes)];
    results.push({ name: "58-turn-pushes-say-only-your-move", ok: turnPushes.length > 0 && wordy.length === 0, note: `${turnPushes.length} turn pushes, ${wordy.length} saying anything else` });
    results.push({ name: "64-made-pushes-say-only-something-new", ok: madePushes.length >= 3 && wordyOf(madePushes).length === 0, note: `${madePushes.length} pushes for a made thing (a bouquet, a quiz, a photo puzzle), ${wordyOf(madePushes).length} saying anything else` });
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
      const output = step("51-help-contact-a", A, "testHelpContact", {}, { open: "ilov3u://open/world/me/settings" });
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
    step("39-drawer-a", A, "testOpenDrawer", { FLOW_SHOWING: "it’s in your sticker book" }, { open: "ilov3u://open/world/me/settings" });
    step("39-drawer-b", B, "testOpenDrawer", { FLOW_SHOWING: "it’s in your sticker book" }, { open: "ilov3u://open/world/me/settings" });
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
    step("40-distance-on-a", A, "testDistanceOn", { FLOW_SHOWING: "distance shows once they turn it on too" }, { open: "ilov3u://open/world/me/meet" });
    step("40-distance-on-b", B, "testDistanceOn", { FLOW_SHOWING: "finding where you both are" }, { open: "ilov3u://open/world/me/meet" });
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
    step("41-away-a", A, "testGoHome", { FLOW_SHOWING: "until we meet" }, { open: "ilov3u://open/world/me/meet" });
    const shortcut = Date.now();
    const said = [1, 2].map((n) => line(step(`41-shortcut-a-${n}`, A, "testShortcutCheckIn"), "FLOW-SHORTCUT"));
    const saves = seen(between(shortcut, Date.now()), / PUT \/api\/items\/[0-9a-f-]{36} 200 /);
    const opened = Date.now();
    step("41-shows-one-a", A, "testMeTabUpdates", { FLOW_SHOWING: "social battery" }, { open: "ilov3u://open/world/me" });
    step("41-partner-sees-b", B, "testMeTabUpdates", { FLOW_SHOWING: "social battery" });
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
    const first = step("32-distance-on-a", A, "testDistanceOn", { FLOW_SHOWING: "distance shows once they turn it on too" }, { open: "ilov3u://open/world/me/meet" });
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
    step("33-distance-on-b", B, "testDistanceOn", { FLOW_SHOWING: "finding where you both are" }, { open: "ilov3u://open/world/me/meet" });
    step("34-away-a", A, "testGoHome", { FLOW_SHOWING: "until we meet" });
    const onA = line(step("34-distance-sees-a", A, "testDistanceSees", {}, { open: "ilov3u://open/world/me/meet" }), "FLOW-DISTANCE")?.replaceAll("_", " ");
    step("34-away-b", B, "testGoHome", { FLOW_SHOWING: "until we meet" });
    const onB = line(step("34-distance-sees-b", B, "testDistanceSees", {}, { open: "ilov3u://open/world/me/meet" }), "FLOW-DISTANCE")?.replaceAll("_", " ");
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
    step("35-away-b", B, "testGoHome", { FLOW_SHOWING: "until we meet" }, { open: "ilov3u://open/world/me/meet" });
    step("35-check-in-seen-b", B, "testSeesPartnerCheckIn", { FLOW_SHOWING: "feeling happy" }, { open: "ilov3u://open/world/me" });
    step("35-check-in-b", B, "testCheckIn", { FLOW_MOOD: "Night", FLOW_FEELING: "Content" }, { open: "ilov3u://open/world?quick=status" });
    step("35-away-a", A, "testGoHome", { FLOW_SHOWING: "until we meet" }, { open: "ilov3u://open/world/me/meet" });
    step("35-check-in-seen-a", A, "testSeesPartnerCheckIn", { FLOW_SHOWING: "feeling peaceful" }, { open: "ilov3u://open/world/me" });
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
    const keepsake = line(step("36-drawer-a", A, "testOpenDrawer", { FLOW_SHOWING: "it’s in your sticker book" }, { open: "ilov3u://open/world/me/settings" }), "FLOW-DRAWER-BEFORE");
    const again = line(step("36-drawer-again-a", A, "testOpenDrawer", { FLOW_SHOWING: "opened today" }, { open: "ilov3u://open/world/me/settings" }), "FLOW-DRAWER-BEFORE");
    step("36-drawer-b", B, "testOpenDrawer", { FLOW_SHOWING: "it’s in your sticker book" }, { open: "ilov3u://open/world/me/settings" });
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
  } else if (SHRINE2) {
    const fallback = "something new ♡";
    const name = NAME_B;
    const caption = "my favourite person";
    const place = "since the day by the lake";
    const wish = "a picnic on a sunny day";
    const pins = {
      FLOW_REASONS: "your laugh|how you hum when you cook|you always save me the last bite",
      FLOW_FAVOURITES: "strawberry milk|rainy sundays|tiny notebooks",
      FLOW_AMAZING: "drawing cats|naps|remembering birthdays",
      FLOW_CHEER: "warm tea|a slow walk|the silly song",
    };
    const offering = "a flower";
    // What must never reach the server or a push: the shrine's words, its choices, the gestures' kinds.
    const WORDS = [name, caption, place, wish, "your laugh", "strawberry milk", "drawing cats", "warm tea", "fairy", "\"ledge\"", "\"candle\"", "\"offering\"", "\"reasons\"", "\"about\"", "shrine_notice", "shrine_look", "shrine_hero"];
    const pushesSince = async (t) => (await allPushes()).filter((p) => p.at >= t && p.payload?.ilov3u);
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
    const wordy = (pushes) => pushes.filter((p) => p.payload.aps?.alert?.body !== fallback || WORDS.some((w) => JSON.stringify(p.payload).includes(w)));
    const withScheme = (link, scheme) => `${link}${link.includes("?") ? "&" : "?"}scheme=${scheme}`;
    const picture = (label, sim, link, wait = 9000) => {
      log(`${label}: (opening ${link})`);
      quiet("xcrun", ["simctl", "openurl", sim, link]);
      pause(wait);
      results.push({ name: label, ok: true, file: shot(label, sim), note: link });
    };
    // The portrait: mochi's own drawing from the store demo (ilov3u-store-demo.zip, our own art).
    {
      const demo = path.join(os.homedir(), "ilov3u-agent", "in", "310-demo", "mochi-portrait.png");
      const file = path.join(WORK, "shrine-portrait.png");
      fs.copyFileSync(demo, file);
      quiet("xcrun", ["simctl", "addmedia", A, file]);
    }

    // 40. The empty ones.
    const began = Date.now();
    for (const scheme of SHRINE_LOOK ? [] : ["light", "dark"]) {
      picture(`40-empty-own-${scheme}-b`, B, withScheme("ilov3u://open/world?whose=mine&at=top", scheme));
      picture(`40-empty-theirs-${scheme}-a`, A, withScheme("ilov3u://open/world?at=top", scheme));
    }

    // 41. The first phone makes the second's shrine; leaving it sends the session's notice.
    const designed = Date.now();
    step("41-design-a", A, "testDesignShrine", { FLOW_PARTNER: NAME_B, FLOW_NAME: name, FLOW_TEXT: caption, FLOW_PLACE: place, ...pins }, { open: "ilov3u://open/world?at=top&scheme=light" });
    picture("41-left-the-shrine-a", A, "ilov3u://open/world/chat", 6000);
    {
      const pushes = await settled(designed);
      const items = logSince(designed).filter((l) => / PUT \/api\/items\/[0-9a-f-]{36} 200 /.test(l)).length;
      // One notice a session (NOTIFICATIONS.md 1); a 3-minute pause between two changes starts another.
      results.push({ name: "41-the-session-notifies-once", ok: pushes.length >= 1 && pushes.length <= 2 && wordy(pushes).length === 0, note: `${items} items sealed; ${pushes.length} push(es) for the session, ${wordy(pushes).length} with words` });
    }

    // 42. A candle and an offering: each at once.
    const gestured = Date.now();
    if (SHRINE_LOOK) {
      // build 6's look: the top (the caption, the shelf and its candle pills above the tab bar) and the
      // board (the stickers, the long pill, "add a wish" on the person's own), light and dark.
      for (const scheme of ["light", "dark"]) {
        picture(`b6-top-${scheme}-a`, A, withScheme("ilov3u://open/world?at=top", scheme));
        picture(`b6-board-${scheme}-a`, A, withScheme("ilov3u://open/world?at=board", scheme));
        picture(`b6-own-board-${scheme}-b`, B, withScheme("ilov3u://open/world?whose=mine&at=board", scheme));
      }
      for (const sim of [A, B]) quiet("xcrun", ["simctl", "openurl", sim, "ilov3u://open/world?scheme=light"]);
    } else {
    step("42-gestures-a", A, "testShrineGestures", { FLOW_OFFERING: offering }, { open: "ilov3u://open/world?at=ledge" });
    {
      const pushes = await settled(gestured);
      results.push({ name: "42-each-gesture-pushes-at-once", ok: pushes.length === 2 && wordy(pushes).length === 0, note: `${pushes.length} pushes (a candle, an offering), ${wordy(pushes).length} with words` });
      if (pushes[0]) handOver(B, pushes.at(-1), "42-gesture-push-on-b");
    }

    // 43. The second phone's own shrine; 44. the first sees the thanks.
    const thanked = Date.now();
    step("43-own-sees-b", B, "testOwnShrineSees", { FLOW_NAME: name, FLOW_TEXT: caption, FLOW_WISH: wish, FLOW_OFFERING: offering }, { open: "ilov3u://open/world?whose=mine&at=top" });
    step("44-thanks-a", A, "testShrineSeesThanks", { FLOW_NAME: name, FLOW_WISH: wish }, { open: "ilov3u://open/world?at=ledge" });
    {
      const pushes = await settled(thanked);
      results.push({ name: "44-thanks-and-wishes-are-quiet", ok: pushes.length === 0, note: `${pushes.length} pushes for a heart, an accepted offering, a wish and its tick` });
    }

    // 45. The sheet's pictures.
    for (const scheme of ["light", "dark"]) {
      picture(`45-theirs-${scheme}-a`, A, withScheme("ilov3u://open/world?at=top", scheme));
      picture(`45-ledge-${scheme}-a`, A, withScheme("ilov3u://open/world?at=ledge", scheme));
      picture(`45-board-${scheme}-a`, A, withScheme("ilov3u://open/world?at=board", scheme));
      picture(`45-own-${scheme}-b`, B, withScheme("ilov3u://open/world?whose=mine&at=top", scheme));
      picture(`45-own-ledge-${scheme}-b`, B, withScheme("ilov3u://open/world?whose=mine&at=ledge", scheme));
      picture(`45-own-board-${scheme}-b`, B, withScheme("ilov3u://open/world?whose=mine&at=board", scheme));
      step(`45-editor-${scheme}-a`, A, "testSees", { FLOW_SHOWING: "light a candle", FLOW_TAP: `Decorate ${NAME_B}’s shrine`, FLOW_THEN: "frame" }, { open: withScheme("ilov3u://open/world?at=top", scheme) });
      step(`45-editor-closed-${scheme}-a`, A, "testSees", { FLOW_SHOWING: "put it up", FLOW_CLOSE: "1" });
    }
    for (const sim of [A, B]) quiet("xcrun", ["simctl", "openurl", sim, "ilov3u://open/world?scheme=light"]);
    }

    // Nothing the server keeps, and no push, holds the shrine's words.
    {
      const dump = JSON.stringify(await call("/__test/dump"));
      const pushes = await pushesSince(began);
      const kept = WORDS.filter((w) => dump.includes(w));
      results.push({ name: "45-no-words-on-the-server", ok: kept.length === 0 && wordy(pushes).length === 0, note: `${kept.length} of ${WORDS.length} words kept (${kept.join(", ") || "none"}); ${pushes.length} pushes, ${wordy(pushes).length} with words` });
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
  failed = error instanceof SignInOnly ? null : error;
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

const minutes = Math.round((Date.now() - FLOW_STARTED) / 6000) / 10;
fs.writeFileSync(path.join(SHOTS, "results.json"), `${JSON.stringify({ at: new Date().toISOString(), phones: { A, B }, still: STILL, minutes, results, failed: failed?.message ?? null }, null, 2)}\n`);
log(`${minutes} min${STILL ? " (still mode)" : ""}`);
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
