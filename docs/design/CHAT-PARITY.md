# The chat: parity with the source app (lists/68)

lists/68 asked for the source app's whole chat: its design, UX and logic, ported as they are,
adapting only what ilov3u has to change. The chat was ported file by file in phases 4–6 (the same
45 files, `src/world/chat/`). This pass went through every feature again, ported what was still
missing, and lists each one here.

**Ported** means the source's components, CSS, timings and edge cases as they are.
**Adapted** means ported, with only what ilov3u has to change. **Skipped** gives the reason.

ilov3u keeps its own parts (lists/68 "keep ilov3u's own"):
- E2E/MLS, sealed media and the item store; per-space accounts (no hard-coded two people);
- the GIF provider and its privacy design (KLIPY direct mode);
- no personal copy, and the phase-0 drops stay dropped;
- the default look on the app palette (theme v4/v5);
- the limits module, with `LIMITS_ON` still false.

| # | Feature | The source app | ilov3u | Status |
|---|---|---|---|---|
| CH-01 | Composer: button layout and order | paper clip, field, signal heart, voice/send | same order and timings (Composer.jsx) | ported (placeholder copy made generic) |
| CH-02 | GIF box: search, trending, grid, preview | GIPHY via its server; debounced search, 3 even columns, ideas, paging | the same sheet, grid, debounce (300 ms), ideas and paging (gifBox.js); KLIPY direct, notice and credit | UI ported; provider adapted (ilov3u's own) |
| CH-03 | Add photo / album flow | tray, up to 10, spoiler/view-once switches | same tray and switches; files sealed per part | adapted (sealed media) |
| CH-04 | Voice: hold or tap, lock, cancel, waveform | recorder, peaks, 0.8 s minimum | same recorder and peaks; sealed and uploaded as it sends | adapted (sealed media) |
| CH-05 | Signal entry point | the heart opens the seven | the seven, then named signals, then "+" | ported; named signals are ilov3u's (M5) |
| CH-06 | Stickers and Genmoji | rich field (contenteditable) | same RichField.jsx | ported |
| CH-07 | Keyboard lift | keyboard.js | same | ported |
| CH-08 | Bubbles: grouping, tails, timestamps, read marks | Chat.css, Message.jsx | same | ported |
| CH-09 | Edit/unsend tombstones, gap folding | server edit and delete | edit = the item edited forward; unsend = the item deleted; same tombstones and folding | adapted (item store) |
| CH-10 | Quote rows and their thread line | server-filled quotes | filled from loaded items (withQuotes), "an earlier message" when further back | adapted (item store) |
| CH-11 | Signal hearts, bursts, sounds, heartbeat haptic | signals.jsx, Chat.css | same | ported |
| CH-12 | Answer in kind or "reply with…" | send one back / the other six | same; a named signal answers in kind only | ported |
| CH-13 | Per-signal colours and motion | SIGNAL_LOOK | same colours and motion (tested) | ported |
| CH-14 | 30 signals an hour | counted by its server (TAPS_PER_HOUR) | counted on the sending phone (shared/taps.js `canSignal`): a sealed signal is invisible to ilov3u's server | adapted (this pass) |
| CH-15 | Spoilers: dust shaped to each line, ring reveal, re-cover after 60 s, caption-only | dust.js, spoiler.jsx | same (rules in spoilerRules.js, tested) | ported |
| CH-16 | View once | its server's opened mark | the core's viewed mark; files gone for good after opening | adapted (item store) |
| CH-17 | Memories (hold to save) | server copies | a memory item freezing a sealed copy | adapted (item store) |
| CH-18 | Reactions: double-tap ♥, the quick row by your usage, "+" | reactions.js; double-tap from two quick pointer taps | same, plus WebKit's own double-tap (`dblclick`) as a second path to the same heart, never twice for one double-tap (Message.jsx `onDoubleClick`, DOUBLE_GUARD_MS) | ported; the second path added, and the page no longer zooms on a double-tap (#273: on the Simulator a double-tap zoomed the chat instead) |
| CH-19 | Swipe to reply, album mosaic and viewer, save to Photos | media.jsx, viewer.js, savePhotos.js | same | ported |
| CH-20 | Chat looks: every theme, background, bubble design and typing indicator; a shared theme and per-person bubbles; the editor and its live preview | 8 themes, 14 bubbles, 9 typing styles; the theme and background shared | 13 themes, 20 bubbles, 11 typing styles; the theme and background shared again (this pass: the newer `sharedAt` of the two look items), bubbles, typing and font each person's own on both phones; the same editor and live preview | adapted: three skipped (two character-tied themes and one typing style, phase-0 IP drops); the first theme on the app palette; the rest keep their own palettes (#259 U2) |
| CH-21 | Typing styles and presence | per-person typing; active/asleep from its server | same styles; presence from the partner's clock and the live channel | adapted (no server check-in) |
| CH-22 | Jump to unread and scroll | MessageScroller | same | ported |
| CH-23 | The preview mode (one person peeking at the other's side) | viewAs | none: no hard-coded people in ilov3u | skipped (per-space accounts) |
| CH-24 | Passphrase lock form | PassphraseForm.jsx | Face ID / the phone's own lock (lock/) | skipped (ilov3u's own lock) |
| CH-25 | The header | name and presence; a memories pill on the right | their photo (tap: Us), the name and the streak, presence and the E2E tag, then design and memories as icon buttons (header.jsx) | ilov3u's own (#270: the one place ilov3u differs on purpose) |
| CH-26 | The default look in dark mode | no dark mode (src/ has none outside a dev banner); every theme stays as drawn | the default (pink) look follows the app into dark, flat bg (themes.css's last block); chosen looks keep their own palettes, as the source's do | adapted (#268 fixes 1 and 2) |
| CH-27 | The empty chat | the source's line, "say hi ♡ everything you two send stays right here." | the same line, under ilov3u's promise card (NOTIFICATIONS.md §4: the lock, "just you two in here ♡", three bullets, "how it works" opening the E2E sheet; the chat's own colours, AA in every look) | ilov3u's own (#268: the empty chat with the E2E card) |

## The header (#270, the owner's final word)

#268 settled it: where the two differ, the source app wins, except the header. Left to right:
1. **Their photo**, 40 pt round, from their Us profile (the partner card's `picture`); a soft
   initial when there's none. A tap opens Us (`/world/me`). The target is 44 pt.
2. **The name and the streak.** The display name, with the streak right after it: a small drawn
   flame and its number (days in a row you both sent something, `useStats`), flickering gently
   (stilled by Reduce Motion), nothing at 0. VoiceOver reads "128 days in a row". Under the
   name, small: the presence in the source's words ("typing…", "active", "sleep" with its moon,
   "inactive"), then the E2E tag (NOTIFICATIONS.md §3.1; a tap opens the §3.2 sheet, e2e.jsx).
3. **Far right:** chat design (the palette; opens the looks sheet), then memories (the
   bookmark). One size and style, 44 pt targets, VoiceOver "chat design" and "memories", no
   text pill.

A long name gives way with "…" (Chat.css `.chat__name`; the looks sheet's preview the same,
#268 fix 8); the photo, the streak and both buttons are `flex: none`, so they never move or
shrink. The header sits outside the scroller over the look's bar colour with a 0.5 pt hairline,
so it stays put while messages scroll; a chosen look tints it as the source's looks do.

Tested in scripts/test-chat-header.mjs (the order, streak 0 and 128, photo or initial, labels, the
CSS that keeps the parts in place). Photographed by the LOOK flow's step 69 from the dev-only
header lab (`/world/header-lab`: short and very long names, streak 0 and 128, large text, a
chosen look; light and dark).

## Images: 1, 2 and more (#269)

The owner: "for one image, 2 or more, just like it does it." Checked against the source line by
line (paths are the source app's, `src/world/chat/` unless named). ilov3u's `media.jsx`,
`layout.js`, `viewer.js` and every `.album`/`.tile` rule in `Chat.css` are the source's; the only
changes are what E2E needs (each file sealed; its size inside the sealed item, `lib/chatItems.js`
`albumOf`, so the space is right before anything opens), the colour tints, and the sensitive-photo
veil (phase 6b).

**One photo or video** (`media.jsx:181-191`, `layout.js:28`, `Chat.css:26-27, 807-829`)
- No bubble around it: it stands alone in `.msg__media`, which clips it with a radius of
  `max(the design's radius, 14px)`, a 1 pt shadow, and `overflow: hidden`.
- Its own shape, `width / height`, kept between 0.42 (very tall) and 3 (very wide); no size known:
  square. Width `min(--bubble-max, 440 × ratio)`, where `--bubble-max` is `min(78vw, 360px)`;
  height follows the ratio, so at most 440 pt. A portrait at 375 pt is 292.5 × 390; a 1:4 shot is
  184.8 × 440; a 4:1 panorama is 292.5 × 97.5.
- `object-fit: cover`, centred (`Chat.css:865`). A video is `contain` on black when solo, and
  plays in the bubble on a tap (`media.jsx:77-97`); in an album a tap opens the viewer.

**2 to 10** (`layout.js:8-25`, `Chat.css:821-853`; at most 10: `lib/chat.js:17`)
- 2: side by side, a 2:1 row. 3: the "feature": one big on the left (2fr, both rows) and two
  stacked on the right (1fr), the whole 3:2. 4: 2 + 2. 5 and up: rows of three (each 3:1), with
  what's left over (one, 2:1 full width, or two, 2:1) on top: 5 = 2+3, 7 = 1+3+3, 10 = 1+3+3+3.
- Always the bubble's full width; 3 pt gaps; order left to right, top to bottom, as picked.
- Outer corners round (the `.msg__media` clip), inner corners square. No "+N": all ten show.
- Each tile crops from its centre (`cover`); shapes don't change the layout.

**What goes with them** (`Message.jsx:352-366`, `Chat.css:346, 434-445, 485, 578, 818`)
- A caption is its own bubble under the album, 3 pt below (`.bubble--caption`); the status line
  (sending, sent, read) goes under the last piece, as for words. Reactions sit under the last piece, overlapping it by 7 pt.
  A reply's quote sits above, with its small thumb (the first photo, `QuoteThumb`).
- Runs group like words (same sender, within 5 min, the same day: `ChatPage.jsx:49, 272`): a
  run's inner corners are 7 pt. Photos sent one by one stay separate messages, grouped as a run,
  never merged into one album.
- Videos: a frosted play mark (52 pt solo, 36 pt in an album) and the length bottom-left
  (`Chat.css:887, 912`). GIFs are their own message (ratio 0.5–2.4, `min(--bubble-max,
  300 × ratio)` wide, a "GIF" badge: `Chat.css:968-982`). Stickers have no bubble and no box.

**States** (`media.jsx:42-158`, `Chat.css:855, 943`, `Message.jsx:401`)
- Before it opens: the tile's soft colour at its final size (nothing moves when it arrives),
  then a 240 ms fade-in. While sending: this phone's own copy under a progress ring.
- Failed: the message dims and its status says so, with "try again" (not when it was too big).
- There is no "delete one photo": unsending removes the whole message (as in the source).
- No network: no state of its own; a send that can't go through fails into the same "try again".

**Spoilers and view once** (`spoiler.jsx:11-70`, `media.jsx:77-90`, `Message.jsx:322-346`)
- A spoiler album is dust over every tile with one pill; the first tap reveals every hidden part
  of the message at once (all photos and a hidden caption); it covers itself again after 60 s,
  not while one of its photos is open.
- View once replaces the album with a card ("photo", "3 photos", "video"); opened once, full
  screen; it can't be held to save; closing it is for good. Not a spoiler at the same time.

**The viewer** (`viewer.js:29-80`, PhotoSwipe)
- It grows out of the tapped tile (none with Reduce Motion), fits the screen, double-tap 2.5×,
  pinch to 5×, swipes through the message's photos and videos without looping, a counter when
  there are several, swipe down or ✕ to close. Videos play with sound and native controls.
- Saving, replying and reacting are in the hold menu on the message (`HoldMenu.jsx`,
  `savePhotos.js`), not inside the viewer: the same in ilov3u.

**Choosing and sending** (`Composer.jsx:27, 146-168, 329-356, 405`, `attachments.js:6-7, 88, 95`)
- Picked order is album order. The tray shows each one with a remove ✕, the video's length and,
  with view once on, its mark; "N of 10 attached" for VoiceOver.
- Over ten: "up to 10 at a time ♡ the first N are in." Ten already: "up to 10 at a time ♡".
- Videos up to 180 s and 60 MB. A caption up to 500 characters (none on
  view once).

**Proof (this pass)**
- `scripts/test-chat-album.mjs` (5): the numbers in Chat.css; one photo in every shape; 2–10 ×
  portrait, landscape, square, very tall, very wide and mixed against boxes worked out by hand
  from the rules above; no tile outside or overlapping, at 375 and 390 pt; the 10 limit and its
  words. `layout.js` `albumBoxes` is the model.
- Rendered on the iMac (WebKit, the same markup, each app's own CSS): 60 cases × 2 widths,
  660 tiles, **0 differ** from the source (largest gap 0 pt); the model is within 0.03 pt of what
  WebKit draws. Every bubble design (20) × both sides × 3 themes × 1, 2, 3, 5 and 10 photos
  (600 cases): every tile inside its clip, never below a 14 pt corner.
- The two-phone run (send 1, 2, 3, 4, 5 and 10, a caption, a spoiler, view once, a mixed album
  with a video; open, swipe, close, react, reply, unsend one): see "The two-phone run" below.

## What changed since the last post (#268, #269, #270, #273)

- **#268 fixes 1, 2 and 8** (d112f01): the default look follows the app into dark, on a flat
  background (CH-26); a long name gives way with "…" in the looks sheet's preview too.
- **#268 fixes 3–7** (7aff5be): the looks sheet's tabs are one row that scrolls sideways with a soft
  edge fade; "plus" sits on the caption line and "new" is a small dot; every tile holds both
  bubbles whole; ornaments are drawn, never glyphs; the companion is behind `COMPANIONS_ON` (off).
  The sheet's chrome and the shrine follow dark.
- **#269** (51db3f0): the photos are laid out exactly as the source's, 1 to 10, every shape (the
  rules, the model and its render diff are in "Images" above).
- **#270** (d112f01): the header, final (CH-25).
- **#273** (this pass):
  - the empty chat's promise card (CH-27, NOTIFICATIONS.md §4), which the empty chat never had;
  - in the app a double-tap never zooms the page any more. Capacitor turns pinching off, but a
    double-tap on a message still zoomed the chat to about 1.5×, and with pinching off it stayed
    there. The app's viewport is now fixed (main.jsx; the website keeps its zoom), and a double-tap
    also hearts through WebKit's own double-tap event (CH-18);
  - a photo left open in the viewer closes when its page goes away. The viewer sits on the
    document, so before this it covered whatever opened next (viewer.js `closeViewer`; the chat
    and the album lab close it as they unmount).
  - the looks sheet opens on its saved tab with that tab in view: the row now scrolls to it a frame
    after the sheet lays out (ChatLook.jsx `LookTabs`). Before, it could open at "privacy" with the
    tab itself hidden off the row's edge. Checked in WebKit; not yet photographed on a phone.

## The two-phone run (#273: ILOV3U_FLOW_CHATRUN)

Two Simulators (A and B), each signed up and paired, on a throwaway server, with neutral sample
pictures (soft tints with 1 to 10 white dots) and a 2 s sample video in A's library. Shots:
`~/ilov3u-agent/reports/p2k-chat-run` on the iMac.

| Step | What happened on the two phones | Rows proven |
|---|---|---|
| 70 | the empty chat: the promise card and the source's line, A light and B dark | CH-27, CH-25, CH-26 |
| 71–72 | A sends albums of 1, 2, 3 (with a caption), 4, 5 and 10; B sees all 25 tiles, every one loaded | CH-03, CH-19 (mosaic) |
| 73 | B opens the 10 at 1 / 10, swipes to 2 and 3, double-taps to zoom and back, swipes down to close | CH-19 (viewer) |
| 74 | B double-taps the caption: a heart (first try); holds it, "reply", sends; A sees both | CH-18, CH-10 |
| 75 | A unsends its 1-photo album: it folds away on both (24 tiles) | CH-09 |
| 76 | A sends a 3-photo spoiler; B sees the dust, one tap shows all three | CH-15 |
| 77 | A sends a photo to see once; B opens it once, then "opened" on both | CH-16 |
| 78 | A sends the video with two photos; B sees all three (30 tiles) | CH-03 |
| 79 | a GIF each way, with the KLIPY notice and credit | CH-02 |
| 80 | a voice note: **not proven** (soft): on the Simulator the hold on the microphone became a text selection under a system overlay. To check on the iPhone | (CH-04) |
| 81 | A sends "a big hug"; B sends one back in kind: "You hugged Robin back" | CH-05, CH-11, CH-12 |
| 82 | A edits a message (B sees it, marked edited) and unsends another (gone on both) | CH-09 |
| 83 | the shots: both chats light and dark, the GIF box, the album lab (1–5 and 10) and its viewer, the looks sheet's 5 tabs, the header lab, and Us | CH-20, CH-25, CH-26 |
| 84 | each picks a look: a shared theme, their own bubbles, drawn both ways | CH-20 |

Run 9 of this mode, at f36dfbb: every hard step passed. Six soft steps did not: the voice note
(80) and the five Us steps (85–86), which the Us run (ILOV3U_FLOW_US) has since redone. That Us run passed
all 40 steps, both ways: A set "sad, 2 of 8" and B saw it; B's comfort ("send i love you")
arrived in A's chat as "Sam says I love you"; B set "cosy, 6 of 8" and A saw it. Shots:
`~/ilov3u-agent/reports/p2k-us-run`.

## Free and paid looks (one config: `shared/limits.js` LOOK_LIMITS)

The counts are final once the owner confirms them.
- **Free:** 4 themes (pink, pure white, cream, dark), 3 bubble designs (soft & round, paper
  notes, fluffy cloud), 2 typing styles (hearts, classic dots), 2 backgrounds (the theme's own,
  little hearts), and the default font and sound. "Plain" (no background) and "quiet" (no
  sound) are never paid.
- **Paid (✦ plus):** every other look, the theme editor, photo wallpapers, fonts and sounds.
- **New, handmade (paid):**
  - 7 themes: picnic gingham, letter paper, crochet blanket, linen & thread, pressed flowers,
    denim & stitches, night quilt;
  - 6 bubble designs: stitched felt, crochet trim, airmail, lace doily, sewn buttons, gingham;
  - 3 typing styles: ball of yarn, a little letter, running stitch.

  Every theme and bubble pair passes WCAG AA (scripts/test-chat-themes.mjs).

## Tests

The source's chat tests number 69. Ported where they apply:
- layout (2), reactions (4), signals (5 → 6), themes (4 → 8), when (3 → 4);
- view once and spoilers (4, now on the phone: scripts/test-chat-port.mjs);
- its look tests (5, now on the sealed look items: test-chat-themes);
- the signal cap (one of its server tests: test-chat-port).

Not ported, with the reason:
- Its server chat tests (19) and its crypto (17), cache (3) and live (3) tests are for the source
  app's own server, crypto and live-channel code. ilov3u replaced those with the item store, the
  core and their own tests (test-delivery, test-chat-items, test-gif-sealed, test-live, the
  core's e2e and notify tests).

New in this pass (scripts/test-chat-port.mjs, 8): spoilers, re-cover, dust lines, previews that
never give a spoiler or a view-once away, signal hearts, the signal cap, the GIF box, and the free
and paid looks.

New in #273: test-chat-port +2 (a double-tap's second path; the viewer closing with its page),
test-chat-header +1 (the promise card's words, link and colours, AA in every look).
