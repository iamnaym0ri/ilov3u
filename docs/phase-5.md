# Phase 5: the chat, the shrine, stats and distance

## 5a: the chat and signals on the core

The chat keeps its look (`src/world/chat`, ported as it was) and changes only its transport, its
accounts and a little wording: every message, signal, reaction, read receipt and memory is a sealed
item sent with the core's `send` (ENCRYPTION.md section 3, "The chat, as built"). The server's
plain chat, its tables and the passphrase keyring are gone. 4c's Unresolved 1 is settled first: a
dated letter opens at the receiver's midnight even in quiet hours, with a silent push (A7).

### The items

| Kind | Body (sealed) | Notes |
|---|---|---|
| `chat` | `{ type: "text"\|"image"\|"gif"\|"sticker"\|"voice"\|"song", text?, replyTo?, spoiler?, spoilerCaption?, album?: [{ type, … }], caption?, clientId? }` | Its files (`files[]` in the item's media, each with `part` and role `full`/`thumb`) are claimed by the item itself. A text needs words (4,000 at most). A song holds `song: { url }`, an https link and nothing else. View-once is the item's flag. |
| `signal` | `{ signal, answers?, answering?, name?, emoji?, sound?, clientId? }` | One of the seven, or a named one (`signal` is its `signal_kind` id, its words inside). |
| `signal_kind` | `{ name, emoji, sound }` | The space's catalogue of signals you named; the sound is one of the bundled seven. |
| `reaction` | `{ parent, reaction }` | A child item (4a): one per person per parent, gone with it. ♥ is stored as `heart`. |
| `read` | `{ through }` | A read receipt: the newest of the partner's messages read on this phone. No push. |
| `memory` | `{ parent }` | "Our memories": a child item; a view-once item is never kept. |

Edits and deletes are 4a's (a new version; the author's delete takes the children). The partner
gets "hide for me" (`ItemState::Hidden`, on that phone only). A reply holds only the id it answers
and the phone fills in the quote (`withQuotes`); an answer to a message not loaded reads "an earlier
message".

### What changed

- **Reading.** The chat reads `core.items()` with filters (kinds, `limit`, `before`), paged by each
  item's `place` in this phone's store (MIGRATION-MAP section 6: the cursor is a sequence number,
  never a time). The full-list index row is paged the same way (4c Unresolved 2). A new sync folds
  the newest page in (`refreshLatest`), keeping the pages already loaded.
- **Sending.** Files upload first, three at a time, outside the core's queue (`mediaUpload`, on its
  own queue in `CorePlugin`); the message item then names and claims them (`send(…, { uploads })`,
  `attachObjects`). A failed send keeps its outbox entry for "try again" and gives its uploads back
  (`DELETE /media/:id`). A video's metadata is stripped before sealing (`src/lib/videoMeta.js`).
- **View-once.** Opened: the bytes go to the viewer in memory, then `markViewed` drops the key, the
  body and the files on the phone and tells the server (`POST /items/:id/viewed`), which deletes the
  objects and says "sync". Unopened ones expire after 14 days. A restore never brings one back.
- **One live connection** (2d Unresolved 3): `src/lib/live.js` opens the space's channel once for
  the whole app (`src/lib/appLive.js`, mounted in `NativeApp`). It carries:
  - `sync {}`: something changed for the core. The phone syncs once (shared by every screen,
    `core.sync({ fresh })`), then the chat, the cards, the widgets, the shrine and the badge read
    again;
  - `typing { from, stop? }`: said by the server only (`POST /space/typing`), on this space's
    channel;
  - `look { by, at }` (the chat's look; until 5b, when each person's look became a sealed `look`
    item), `space { status }` (pairing, closing, reopening), and play
    together's `duo`, `here` and `live`;
  - presence: each phone enters with its device id; the token's `people` maps devices to people.
  The token may only listen and be present. With no connection (no Ably key, or asleep), the chat
  checks every 4 s while open, and coming back to the front syncs.
- **Signals.** The seven, plus signals you name (a name, an emoji, one of the seven sounds) from the
  picker's "name one". The catalogue is the space's `signal_kind` items: both pickers and the
  Signals widget read it from the store. Three named are free, counted in `shared/limits.js`
  (`SIGNAL_LIMITS`), not gated; your own art and sounds come with phase 8.
- **Song cards.** A message that is just an https music link (Apple Music, Spotify, YouTube,
  SoundCloud) goes as a song card holding only the link. The phone fetches the title, artist and
  cover (the iTunes lookup, or the service's oEmbed), and an Apple Music preview plays in place.
- **The badge** is the core's `badge(day)`: unread chat, unopened notes and letters, the jar's new
  notes today. The app sets it whenever it syncs; the service extension after opening a push.
- **Notifications.** Chat items are content pushes worded by the core. A plain photo attaches its
  thumbnail and nothing bigger; a spoiler or a view-once one shows neither words nor picture. The
  chat lock's hidden previews keep a message neutral. A notification's Reply sends a `chat` text
  item; "Reply with…" opens the chat at that item.
- **The chat lock** is Face ID, with the passcode as its fallback, or a tap to open without
  biometrics. The passphrase is gone.
- **Names** come from the `profile` item (`useNamesById`); the header's clock from the partner's
  zone.

### What went

- The phase-0 plain chat routes (3e Unresolved 1), `server/lib/chat.js`, `chatKeys.js`,
  `routes/chat.js`, `routes/chatKeys.js`, `appBadge.js`, `shared/chatPreview.js`; they answer 404.
- The passphrase keyring: `src/lib/chatCrypto.js` and `chatCrypto/`, `chatCache.js`,
  `mediaCache.js`, `PassphraseForm.jsx`, `/me/chat/keys`, `ios/App/Shared/ChatCrypto.swift` and its
  Keychain items (`love.ilov3u.app.chat-keys` in the shared group, `…chat-identity`: removed once
  by `ChatPlugin`), the `ilov3u/chat/v0` and `ilov3u/file/v0` labels. The seven's words moved to
  `Shared/AppSignals.swift`. A phone wipes the old IndexedDB stores on sign-out.
- Tables `chat_messages`, `chat_reactions`, `chat_reads`, `chat_stickers` and `memories`, and the
  `chat:presence:*`, `chat:typing:*` and `duo:here:*` documents (migration `0002`).
- The chat's worded pushes and the server's badge count (`/app/unread`).
- The chat's look and GIF search moved to `/me/looks` and `/me/gifs`.

### Tests

- **Two accounts, end to end** (`core/crates/ilov3u-core/tests/e2e.rs`, 4 new): text, a photo, a
  voice note, a reply, a spoiler, a reaction, an edit and a delete (with its children), "hide for
  me", both ways; view-once opened deletes everywhere, unopened survives 13 days and is gone at 15
  (the server's fake clock, `POST /__test/expire-once`), and never comes back on a restore; a
  named signal both ways and the catalogue on both phones; 500 messages with equal timestamps paged
  without a gap or a repeat, with read receipts and the badge.
- **Server** (`scripts/test-live.mjs` and others): the token can't publish; typing reaches only the
  space's channel; the legacy routes answer 404 and their tables are gone; no words in any push or
  log line.
- **The page:** `test-chat-items` (the item JSON both ways, quotes, the catalogue), `test-video-meta`
  (MP4 and MOV, `stco` and `co64`, moov first or last), `test-app-live` (one connection, the
  badge, the old modules gone), `test-core-js` (the chat's calls, the shared sync),
  `test-chat-signals` (the Swift words; no keyring left on the phone).
- **XCTest:** the Signals widget's catalogue comes from the store (a named signal on one phone shows
  on the other's widget; none while locked; the newest three; one let go leaves it; a press sends it
  with its words) and the service extension handles a chat photo (the core's words, its thumbnail
  only, within 12 MB of growth; a view-once one never; the badge counted and cleared).
- **The two-simulator run** (`ILOV3U_FLOW_CHAT=1 npm run ios:flow`): a message each way with typing
  (said on the space's channel only, with no words), a view-once photo opened once, a named signal
  both ways, the icon's badge set and cleared.

## 5b: the shrine, the chat's looks and music

The shrine is the app's home page (`/world`), decorated by the two of you for each other, and every
part of it is a sealed item (ENCRYPTION.md section 3, "The shrine"). Each person's chat look is
their own `look` item. Songs are links, looked up and played on the phone, with MusicKit in the app.
The plain home, songs, doodles and looks are gone from the server. The 5a follow-ups come first.

### 5a's follow-ups

- **Catch-up in batches.** A phone back after a while fetches its waiting items 100 at a time
  (`POST /items/fetch { ids }`, answering `{ items, refused }`) and backs up their keys 100 at a
  time (`PUT /items/backups`), instead of one request each; the core coalesces its queue
  (`FetchMany`, `BackupMany`) and asks again for any id an answer left out. A week offline with
  2,000 items waiting caught up in 52 requests (the e2e test, 494 s in a debug build).
- **A video's metadata.** `cleanVideoFile` reads only the boxes' headers and the `moov` box, never
  the whole file, and drops the timed-metadata tracks (`hdlr meta`, `stsd mebx`, where a phone keeps
  location and camera data over time), blanking their samples.
- **The chat's times** are the phone's own zone (`phoneZone()`), not the app's default.
- **GIF search** keeps and logs nothing of what was searched (ENCRYPTION.md section 7).
- **Why `npm test` went from 666 to 648 in 5a:** 44 tests left with the plain chat and the
  passphrase keyring (`test-chat` 19, `test-chat-crypto` 15, `test-chat-once` 4, `test-chat-cache` 3,
  `test-chat-live` 3), 24 came with the chat on the core (`test-chat-items` 8, `test-live` 6,
  `test-app-live` 4, `test-video-meta` 4, `test-looks` 2) and 2 net elsewhere (`test-apns` +1,
  `test-core-js` +2, `test-media-refs` −1).

### The items

| Kind | Body (sealed) | Pushes |
|---|---|---|
| `shrine_hero` | `{ photo: "media:<id>", frame, focus, setAt }` | no |
| `shrine_look` | `{ background, font, colour, animation, setAt }` | no |
| `shrine_bio` | `{ lines, setAt }` (six lines at most) | no |
| `pin` | `{ type: photo\|note\|song\|memory\|drawing, text?, photo?, url?, ref?, colour, style, board?, prompt?, width?, height?, setAt }` | no |
| `song` | `{ url, title?, artist?, cover?, preview?, catalogId?, setAt }` | no |
| `comment` | `{ parent, text }` (a child of a pin; gone with it) | no |
| `shrine_notice` | `{ part: hero\|pin\|song\|look\|bio, action, ref?, setAt }` | yes, with no words |
| `look` | `{ theme, bubble, typing, font, sound, background, wallpaper?, photo?, custom?, setAt }` | no |

Reactions on notices and pins are the usual `reaction` items. The hero, the shrine's look and the
bio show the newest `setAt` of either person's; only an item's author edits it, so a partner swaps
the hero by setting their own. A doodle kept from the studio is a `pin` with `type: drawing` and
`board: false` (the gallery only) until it's pinned.

### What changed

- **The shrine** (`src/shrine/ProfilePage.jsx`, `Decorate.jsx`, `shrine.css`; the 5b parts file `ShrineParts.jsx` and its flow mode were removed in lists/101;
  `src/lib/shrine.js`, `shared/shrine.js`): names up top, the hero photo in one of 8 frames (a
  "swap it back" when the partner's is up), the song, the bio, "lately on the shrine" (each notice
  in words, with quick reactions), what's new in the rest of the app, and the pinboard (photos,
  notes, songs, memories, doodles; notes on a pin). The look: 8 backgrounds, 4 fonts, 5 colours
  and 4 animations, still for reduced motion and paused for "little motion". The decorate sheet
  has a tab each for the photo, pins, music, look and bio, and shows the free counts ("13 of 12
  free pins · counted, and yours anyway while everything's free"). Without the core (the website)
  it says the shrine lives on your phones.
- **Notices:** each change sends one; the partner's phone words it ("Robin rewrote the bio"), and
  the home's "what's new" counts the ones not yet seen on this phone.
- **Sharing as a picture:** the app's `ShrineShare` plugin snapshots the shrine's card, and
  `Ilov3uKit/ShareImage.swift` redraws it as a plain sRGB PNG with only its pixel chunks (no
  location, no Exif, no text), for the share sheet.
- **Music** (MIGRATION-MAP section 5): one player for the shrine and the chat's song cards
  (`MusicRoom.jsx`): the whole song through MusicKit for a subscriber, else the 30-second preview,
  else the song's own app. Paste a link, or search Apple Music in the decorate sheet once the app
  may use it (the system asks once). `MusicPlugin.swift` (status, authorise, search, play, pause)
  sits on `Ilov3uKit/MusicBridge.swift`, whose catalogue calls are behind a protocol the tests stub;
  `NSAppleMusicUsageDescription` says why.
- **Chat looks** (`src/lib/chatLook.js`, `ChatLook.jsx`, `theme/list.js`, `theme/sounds.js`): each
  person's `look` item; fonts (classic, rounded, handwritten, pixel; theirs drawn in theirs), sounds
  for their messages (soft pop, chime, bubble, kiss, little bell, quiet; Web Audio notes, no files),
  a wallpaper from your own photo, and a theme editor of your own colours (text kept readable on
  each). The chat lock is kept on the phone.
- **The doodle gallery** reads and writes items (`useArtworks.js`): keep, react, notes (comments),
  pin to the shrine, delete. Whether you've seen a note is kept on each phone.
- **Free and paid** (MIGRATION-MAP section 4): `countShrine` and `countLook` in `shared/limits.js`;
  paid choices carry a "✦ paid" or "✦ plus" tag; nothing is stopped.
- The hand, pixel and UI font stacks (`strawpage.css`) no longer name an emoji face. A named one is
  asked for every character the faces before it lack, and on this Intel iMac's Simulator, which
  draws no colour emoji at all (Safari included), every ♡, ♫ and ✧ in those fonts came out as a box
  (the home's "what's new ♡" too, before 5b). Once a list runs out the system's own fallback finds
  the symbol or the emoji. The hand, pixel and stitched faces also carry their Latin
  `unicode-range` now, like the rest.

### What went

- The old home: `HomeSection`, `CentreStage`, the home's `SongCard`, `SongEditor`, `StageEditors`,
  `PinEditor`, `Pinboard`, `useHome.js`, `stage.js`; the song shelf and listening room
  (`SongShelf`, `ListeningPick`, `SongPlayer`, `audioEngine.js`, `songTags.js`, `youtube.js`); the
  Me tab's songs screen and the settings' song shelf; `shrineProfile.js`.
- Server: `routes/home.js`, `routes/songs.js`, `routes/write.js` (the doodles' notes),
  `routes/looks.js`, `lib/homeContent.js`, `lib/songs.js`, `lib/artworkNotes.js`, `lib/looks.js`; the
  `/me/artworks` and `/me/pins` routes; the realtime `look` event. They answer 404.
- Tables `songs`, `artworks`, `artwork_notes` and `chat_prefs`, the `home_content`, `home_seen:*`
  and `chat_look` settings and each person's `prefs.pins` (migration `0003`).

### Tests

- **Two accounts, end to end** (`e2e.rs`, `the_shrine_is_decorated_for_each_other_and_a_restore_brings_it_back`):
  A sets the hero, look, bio, a song and a pin, B sees each; the parts make no push and the
  notice's push has no words, worded by B's notification extension; B reacts and A sees it; B swaps
  the hero (A can't edit B's); 13 pins all arrive (the free 12 counted, not refused) and a comment
  goes with its pin; each person's `look` arrives on the other phone with no push; then the
  server's every table, every push and every log line (`GET /__test/dump`) hold none of the
  shrine's or looks' words, kinds or the song's link; and a recovery restore brings the whole shrine
  back, photo included.
- **Server** (`scripts/test-shrine-server.mjs`): 18 legacy routes answer 404 for both people; the
  tables are gone; migration 0003, run on a database as 5a left it, drops the old home's and look's
  settings and the pinned doodles and keeps everything else.
- **The page:** `test-shrine-items` (newest wins, a swap, pins and songs, notices and comments, the
  free counts), `test-shrine` (the folder bundles on its own, every part renders, every frame and
  background has its CSS, no list-key warning), `test-chat-themes` (each picks their own look, fonts,
  the theme editor's colours readable, the sounds).
- **XCTest:** `MusicBridgeTests` 6 (search answers songs as the page reads them, through a stubbed
  catalogue; only https links and real ids reach the page; no request without words, and the limits
  hold; the person is asked once and a refusal stops the search; a catalogue failure reaches the
  page; the status says who hears the whole song) and `ShareImageTests` 3 (a photo with a location
  is shared with none, and with only pixel chunks; the picture is redrawn upright and capped; what
  isn't a picture shares nothing).
- **The two-simulator run** (`ILOV3U_FLOW_SHRINE=1 npm run ios:flow`, with `ILOV3U_FLOW_SONG` for
  the song): all 29 steps passed (run 6). A decorated the shrine (a photo in the instant-photo
  frame, the bio, the sky-dots background, a pin): 9 items sealed and uploaded with 2 files, 4
  pushes (the notices) with no words; B saw the photo, the bio and the notices, and reacted 🥹 to
  "Robin rewrote the bio"; A saw "their 🥹", and the reaction pushed nothing. A message each way,
  then A picked cream with paper-notes bubbles and B dark with pixel-retro ones: 4 item saves, no
  push, nothing said live; A's chat stayed A's own, with B's messages in B's bubbles. A pasted an
  Apple Music link (looked up on the phone: "Play Gymnopedie No.1") and B played its 30-second
  preview. Then 9 pushes, the live channel, 1,137 server log lines and every table held none of
  the 14 words and links. Screenshots: `~/ilov3u-agent/reports/p5b-shots` (test data only).
  The runs on the way found and fixed: a look saved from the sheet's preview stand-in never went
  out (`saveLook` reads the phone's items now); without a live connection the chat's catch-up
  didn't read the partner's look again (it does now); the hero's frame overflowed on a wide photo
  (its grid column is `minmax(0, 1fr)`); the song row's button sat inside its label; and the font
  stacks above.
- **At head:** `npm test` 648/648 with the leak check at 0. It's 5a's 648 again: 20 went with the
  old home and the shared look (`test-home` 14, `test-looks` 6, one of which moved to `test-gifs`),
  and 20 came (`test-shrine-items` 6, `test-shrine-server` 3, `test-gifs` 2, `test-shrine` +3,
  `test-chat-themes` +2, `test-video-meta` +2, `test-app-live` +1, `test-chat-when` +1,
  `test-delivery` +1, `test-symmetric-paths` −1). `cargo test` 81 passed, 0 failed, 3 ignored
  (`e2e` 27 with the shrine and the 2,000-item catch-up), the wasm32 build and `cargo deny`; the web
  build and `cap sync`; Debug and stripped Release Simulator builds with no warnings, and the
  Release `.app` leak check at 0; XCTest: Ilov3uKit 31 and auth 8, cards 7, keychain 3; the iOS
  guard 8.

## 5c: your days, stats and distance

Each person's day is theirs: a check-in is a sealed `mood` item in the author's own day and zone,
their status and preferences a `status` item, and the Me tab's meet card and "our day" read the 4b
`together` and `meeting` items. The day's app-written bundle and the little drawer are kept per
person (decision M9). Stats are counted on the phones, and distance is opt-in for both, approximate
and short-lived (decision M6). The plain tables and routes go as each part moves (ENCRYPTION.md
sections 3 and 7, MIGRATION-MAP sections 1, 2 and 7).

### 5b's follow-ups

- **The birthday wish:** the source app's wish was purged from history, and `main` was rewritten
  for it (the map of old to new commits is kept off the repo). The leak check now also catches
  copy by hash: `scripts/leak-hashes.json` holds only salted hashes of 6-word runs, and the check
  hashes every 6-word run of every file, history blob, name and build file.
- **A development GIF fixture:** with no GIPHY key, a development or test server answers
  `/me/gifs` from `scripts/fixtures/giphy-search.json`, 30 small GIFs drawn by
  `make-giphy-fixture.mjs`, with no third-party media.
- **test-shrine's key warning** is gone.

### The items

| Kind | Body (sealed) | Pushes |
|---|---|---|
| `mood` | `{ day, zone, mood, feeling?, energy 0-4, note?, setAt }`, in the author's own day; the newest of the day wins | no |
| `status` | `{ address?, identityCheckin?, sharing?, motion?, cornerSmall?, companion?, hints?, setAt }`, one per person, edited forward | no |
| `distance` | `{ on, setAt }`, one per person | no |
| `location` | `{ lat, lon, at }` (0.01°), as `loc-<device>`: never a stored item, never backed up, the newest per device, gone after 24 h | no |
| `together`, `meeting` | 4b's, unchanged; the Me tab's cards now set them too | `meeting` only |

### What changed

- **The Me tab.**
  - The meet card counts down to the `meeting` item, set and edited on the card
    (`countdownBody`).
  - The profile card's "together since" (`togetherBody`) and "our day" read the `together` item,
    and days together count from day 1.
  - The profile card shows each person's check-in and the partner's ("they’re happy · rose
    today", or their own date when their day differs).
- **Check-ins** (`shared/checkin.js`, `src/lib/days.js`): the check-in sheet seals a `mood` item.
  - Forms of address, what's shared, the companion and hints live in the `status` item.
  - The colour's companion is each person's own pick.
  - A check-in without forms of address no longer fails: this was a 2c bug, in which the sheet
    sent an empty address.
- **Shortcuts:** "Check in with ilov3u" (`CheckInIntent.swift`, `Ilov3uKit/CheckIn.swift`) takes a
  colour, a battery level and a mood and seals a new `mood` item with the extension key. The key
  can create an item but never edit one, so a Shortcut check-in is a new item each time.
- **The little drawer** is back on the Me tab (`DrawerCard.jsx`; 5b's shrine had left it out). It
  opens once a day per person, in their own day. Its sticker joins the sticker book, which stays
  plain until phase 8.
- **Stats** (`ilov3u-core` `stats`, `StatsScreen.jsx`, the Stats widget): counts only. The Me
  tab's "our stats" shows this week and all time, and there are small, medium and Lock Screen
  widget sizes, neutral while notifications are locked.
- **Distance:**
  - The meet card has "share roughly where I am".
  - `LocationPlugin.swift` asks once, "while using the app" only, with reduced accuracy
    (`NSLocationDefaultAccuracyReduced`). It takes one fix when the app opens or the switch turns
    on, never in the background.
  - The core shares a location only while both people's `distance` items say on.
  - The card shows "about N km" (`shared/distance.js` and `Ilov3uKit/DistanceText.swift`:
    rounded to 10 under 100 km and to 50 above), "close by" under 5 km, or miles in the US, the UK
    and the other mile regions. There is no map.
  - Turning it off deletes this person's locations here and on the server.
  - The permission string says, in plain words, what's shared. `PrivacyInfo.xcprivacy` lists
    coarse location (linked, app functionality, no tracking).
- **Server:**
  - `days(space_id, user_id, day)` and `drawers(space_id, user_id, day)` are per person, in each
    person's own day (`users.tz`).
  - `PUT /items/locations` replaces the device's row, every read drops rows older than 24 hours,
    the daily sweep does too, and `DELETE /items/locations` removes all of mine.
  - The extension key lost its plain widget routes.
  - Migration `0004` makes these changes.

### What went

- **Server code:** `lib/checkin.js`, `lib/personState.js`, the plain parts of `routes/me.js`,
  `routes/meSection.js` and `routes/widget.js`. `content/moods.js` moved to `shared/moods.js`, which
  the phones word check-ins from.
- **Routes:** `/me/mood`, `/me/address`, `/me/prefs`, `/me/meet`, `/write/hub/meet`,
  `/write/hub/together`, `/widget`, `/widget/menu` and `/widget/status`. They answer 404.
- **Tables and settings:** `moods` and `person_state`, and the `daily_feeling:*`,
  `address_overrides`, `together_since` and `next_meeting` settings (migration `0004`).

### Tests

- **Two accounts, end to end** (`e2e.rs`,
  `days_moods_and_distance_go_between_both_phones_and_nothing_plain_reaches_the_server`):
  - **Check-ins:** A checks in from Kiritimati and B from Pago Pago, a day apart on the same
    instant. Each check-in is in its own author's day on both phones; an edit changes the day's
    check-in, and a bad one is refused.
  - **Dates:** "together since" and the next meeting show on both phones, with 1,030 days together.
  - **Distance:**
    - It stays hidden until both turn it on. A location can't be shared before then.
    - London and Paris show as about 344 km on both phones.
    - Only the newest location per device is kept: after Brussels, then Lyon, there are 3 rows.
    - On a fake clock 25 hours later, every location is gone on the server and on both phones.
    - B opting out deletes B's rows on every phone.
  - **Backups:** key backups grew by the check-ins only, and no location is among the items or
    the backups.
  - **Nothing plain:** no table, push or log line holds a mood, a feeling, a note or a coordinate,
    and a location makes no push.
  - **Restore:** a recovery restore brings the check-ins back and no location.
- **Stats** (`stats.rs`, fixture spaces in `shared/fixtures/stats-spaces.json`):
  - a busy week with known counts, per person and per signal;
  - a streak a missed day ends;
  - "this week" across a time-zone edge: the same messages read from a phone in Sydney, in UTC
    and in New York, where Monday has or hasn't started yet;
  - days on the phone's calendar;
  - a bad day refused.
- **Server:**
  - `test-days-server` 6:
    - day and drawer rows per person, in each person's own day and zone;
    - 14 legacy routes answer 404 for both people;
    - no table or column could hold a mood, a status, a date or a coordinate;
    - locations are one replaceable row per device, gone after 24 hours or on opting out;
    - migration 0004 run on a database as 5b left it;
    - no server code is keyed to the 5c kinds, and nothing counts stats.
  - Many older tests moved off the gone routes (`test-app-bridge`, `test-media`, `test-pairing`,
    `test-spaces-isolation`, `test-personal-world`, `test-logs`, `test-me-section`).
- **The page:**
  - `test-checkin` 8, rewritten on `shared/checkin.js`, including the Swift keys matching the
    page's;
  - `test-distance` 6: the rounding table in km and miles, the regions, the great circle, and no
    map or coordinates on the page.
- **XCTest:**
  - `DistanceTextTests` 3: the shared rounding table in km and miles, and the regions that read
    miles.
  - `StatsCardTests` 2: the Stats widget's numbers from the store, and a Shortcut check-in sealed
    as a `mood` item with the extension key.
- **The two-simulator run** (`ILOV3U_FLOW_DAYS=1 npm run ios:flow`): all 33 steps passed (run 4).
  - **Locations:** A in London and B in Paris (`simctl location`).
  - **Distance on A:** iOS asked once, for "while using the app" only, with the app's own words,
    and nothing was shared while only A had it on.
  - **Distance on B:** B turned it on, then each phone was opened again. Both showed "about 200
    mi" (the Simulators' region is the US; it's "about 350 km" elsewhere). The server held 2 sealed
    rows, one per device, with no key and no coordinate columns.
  - **Check-ins:** a check-in each way (Rose and happy, Night and content), each seen on the
    other's Me tab, as 2 item saves and no plain route.
  - **The drawer:** it opened on A ("Stage star"), and on a second visit said "opened today" with
    no second request; then it opened on B. That made 2 rows for 2 people.
  - **Nothing plain:** none of the check-ins' or locations' fields were in the pushes, the live
    channel, 539 log lines or any table.
  - **Screenshots:** `~/ilov3u-agent/reports/p5c-shots` (test data only).
- **What runs 1 to 3 found:**
  - The phones in the run have no live connection, so a partner's change shows when the app is
    opened again. That's how distance is meant to refresh, so the run reopens each phone.
  - The distance matcher took "how the app talks about you" for "about …".
  - WebKit splits the partner's check-in line into pieces, so the test reads the screen's text in
    order.
  - The keepsake's "it’s in your sticker book" was too faint and now uses the meet card's muted
    style. That is the only change after the run, CSS only.
- **Found at head and fixed:**
  - A report's plaintext must be the sealed bytes, and 5c seals each version's `at`. The record now
    keeps that `at` exactly (`sealed_at`), and `report_items` puts it back. `e2e`'s
    `pair_then_send_edit_delete_and_view_once` caught it.
  - Two of the index unit tests could share a temp store when they started in the same microsecond;
    each store now has its own folder.
- **At head:**
  - `npm test` 668/668 with the leak check at 0. That is 5b's 648, plus 4 for the leak check by
    hash and 4 for `test-gifs-dev` (the 5b follow-ups), plus `test-days-server` 6 and
    `test-distance` 6.
  - `cargo test`: 85 passed, 0 failed, 3 ignored. The core's units are 15 with stats; `e2e` is 28
    with the days and distance test. The 2,000-item catch-up took 624 s in a debug build, beside two
    running Simulators. The wasm32 build and `cargo deny` pass.
  - The web build (715 files) and `cap sync` succeed. Debug and stripped Release Simulator builds
    have no warnings, and the Release `.app` leak check is 0.
  - XCTest: Ilov3uKit 36 and auth 8, cards 7, keychain 3; the iOS guard 8.

## 5d: the phase 5 QC fixes

Every finding of the phase 5 QC is fixed, F1 first. Each fix has a test that fails on the code
before it. ENCRYPTION.md sections 3 and 7 and MIGRATION-MAP are brought up to date.

### The fixes

- **F1, the order of `seq`** (`server/lib/delivery.js`).
  - Every transaction that takes a `seq` now takes `pg_advisory_xact_lock(<seq lock>, hashtext(<space
    id>))` before `nextval`: `putItem`, `tombstoneItem` (deletes, drops), `markViewed`,
    `expireViewOnce` and `deliver` (`acceptCommit`, `relayMessage`). That is `seqTransaction` and
    `lockSeq`. One space's seqs now commit in order, so a reader that saw seq N has seen every seq
    below it.
  - `relayMessage` runs in a transaction.
  - `POST /mls/inbox/ack` takes `{ seqs }`, the exact seqs the phone read (at most 200, a page),
    not `{ through }`; the old body answers 400. The core sends the seqs it read
    (`Purpose::Inbox`).
  - **The test** (`npm run test:pg`, `scripts/pg/`) runs on a real Postgres with two connections.
    One transaction is held after its `nextval`, a later one commits, the feed is read, the first
    commits, and the feed is read again from the cursor. It checks both item changes and the
    inbox. Before the fix, the late one was never read; after it, both are.
- **F2, birthdays.** A birthday is a field of each person's sealed `profile` item (`MM-DD`, set on
  the card at sign-up or from the Me tab's pencil). The Me tab greets on the phone
  (`shared/birthday.js`, `src/lib/birthday.js`), and so does the companion. The server's
  `birthdays` and `public_profile` reads and fields, its birthday greeting, `birthdayNote` and the
  birthday-only sticker are gone. Migration `0005` deletes those settings' rows.
- **F3, locations.** The server prunes them hourly on its own timer (`server/lib/sweeps.js`,
  started by `scripts/serve.mjs` beside `push/held.js`) as well as on every read, so no row
  outlives about 25 hours. The label ("it’s gone after a day") stays true.
- **F4, GIFs.**
  - The search words go in the body of `POST /me/gifs`. The `GET` is gone, and words in the
    address answer 400.
  - The sender's phone fetches the chosen GIF (`src/lib/gifs.js`, from GIPHY's media hosts only)
    and seals it as the message's own file, the 4b path. The item names no address, so the
    partner's phone never contacts GIPHY. An older item that names an address shows an empty GIF
    box and loads nothing.
  - ENCRYPTION.md section 7 says the picker's previews come from GIPHY.
- **F5, the drawer and the days.**
  - The drawer's sticker joins the book through the same compare-and-swap as the capsule's and
    the games' (`server/lib/stickerBook.js`), so concurrent writes keep both stickers.
  - `days` and `drawers` keep the day only: `days.generated_at` and `drawers.opened_at` are
    dropped (migration `0005`). Rows older than 7 days are deleted by the hourly sweep and the
    daily job.
  - Section 7 says what's kept and for how long.
- **F6, section 7.** It now says that:
  - the `view_once` flag marks a photo or a video;
  - text typed in games is private only from phase 7;
  - `planned_pushes` exists, and what it holds.
- **The nits:**
  - The Notes lab's `lab.sh` builds `Shared/*.swift`.
  - The `look` line says "until 5b".
  - The location usage string has no example unit. The photos string covers the chat, the
    shrine and wallpapers.
  - Turning distance off drops your own locations on your other devices too, as soon as the
    switch arrives there (`location.rs` `prune`, run when a `distance` item is stored).
  - Vite's `inlineDynamicImports` warning is gone (the service worker's build sets
    `codeSplitting: false`; `sw.js` is byte for byte the same).
- **From 5c:**
  - **Unresolved 5:** the app deletes this person's superseded same-day moods, which a
    Shortcut makes, when it reads or saves the check-in (`supersededMoods`, `tidyMoods`).
  - **Unresolved 6:** the Me tab and stats update from the one live connection, or from a 4 s
    catch-up while there is none (`useLiveOrPoll`), as the chat does.
  - **Unresolved 8:** `npm run core:test` runs the 2,000-item catch-up alone in `--release`. A
    debug `cargo test` leaves it out (ignored).

### Tests

- **Real Postgres** (`npm run test:pg`, F1). `scripts/pg/cluster.mjs` starts a throwaway
  PostgreSQL 17 cluster (`ILOV3U_PG_BIN`: a local build, outside the repo).
  `scripts/pg/test-seq-order.mjs` uses four connections:
  - **Item changes:** a delete is held after its `nextval` (another connection locks a row it
    deletes), a later put commits, the feed is read, the delete commits, and the feed is read again
    from the cursor.
  - **The inbox:** a commit removing a revoked device is held the same way, a message is relayed,
    the inbox is read and its exact seqs acked, the commit lands, and the inbox is read again.
  - **Before the fix** both fail. Items: first read `[3]`, cursor 3; second read `[]`, so the
    delete is lost. Inbox: first read `[2 message]`; second read `[]`, so the commit is lost.
  - **After it,** the later write waits for the lock. Items: first read `[]`, cursor 1; second read
    `[2 deleted, 3]`. Inbox: first read `[]`; second read `[1 commit, 2 message]`. 2/2 pass.
- **Two accounts, end to end** (`e2e.rs`):
  - `a_gif_arrives_as_sealed_media_both_ways_and_names_no_address`: a GIF each way. It opens byte
    for byte from its sealed file; the body and file entry name no address; the receiving phone
    asks only the server; nothing of it reaches the server plain.
  - `the_birthday_rides_in_the_sealed_profile_item_and_the_greeting_comes_from_it`: A's birthday
    reaches B and A's other phone inside the profile item, and an edit follows. `shared/birthday.js`
    run on each phone's items greets A on 28 February 2027 (a 29 February birthday) and tells B
    "it’s their birthday today ♡" or "3 days till their birthday ♡". No birthday reaches the server.
  - `distance_off_on_one_phone_drops_that_persons_locations_on_their_other_phones`: A turns
    distance off on a1, and a2 drops A's location as the switch arrives. Back on, no old location
    shows until a new one is shared. On the old `prune`, a2 still showed a1's location.
- **Node:**
  - `test-delivery`: exact-seq acks; `through` is refused; another device's ack deletes nothing.
  - `test-sweeps`:
    - the hourly prune on a fake clock (kept at 24 h, gone at 25 h);
    - the 7-day prune;
    - a capsule pull run between the drawer's read and its write, and both people's drawers at
      once (each loses a sticker on the old blind write).
  - `test-days-server`: `birthdays` and `public_profile` are never read, they're in the "no plain
    date" checks, `days`/`drawers` have no time column, and migration `0005` is checked.
  - `test-no-plain-names`: a birthday in every field shape reaches no table.
  - `test-birthday`, `test-gif-sealed`, `test-gifs`: the POST body; words in an address get 400.
  - `test-checkin`: superseded Shortcut moods are tidied, each deleted once, and a failed delete
    is tried again.
  - `test-app-live`: the Me tab's live-or-4-s catch-up.
  - `test-core-scripts`: the catch-up runs in release only.
  - `test-distance`: the usage strings.
- **Two Simulators** (`ILOV3U_FLOW_FIXES=1 npm run ios:flow`, steps 1–4, then 38–42). The phones
  are in London and Paris, with no live connection. 35/35 pass:
  - **38, a GIF each way:** picked from the development fixture on one phone and uploaded there as
    two sealed files, shown on the other from its own file link. The receiving phone never asks
    for GIFs, and the objects are claimed by their items.
  - **39, the drawer** on both phones: one row each, columns `bundle, day, reward, space_id,
    user_id, writer` (no time), and today's sticker in the book.
  - **40, distance on, then off:** "about 350 km" (or "about 200 mi") shows on each Me tab without
    reopening it. Then A turns it off: one `DELETE`, B's row is left, and B's card says "distance
    shows once they turn it on too" without reopening.
  - **41, two check-ins from the real "Check in" Shortcut** (the Shortcuts app, defaults), each
    "Checked in ♡" and a new item. Opening the app shows "cloud · feeling it out", deletes the
    older item (one `DELETE`), and B's Me tab shows "they’re feeling it out · cloud".
  - **42:** none of 15 words (a GIF's address, picture or title, the check-in, location and
    birthday fields) is in any push, the live channel, the log or a table.
  - **Fixed in the runs** (the scripts only):
    - the GIFs button is a toggle (`aria-pressed`);
    - this person's own check-in is a button label;
    - media object ids aren't UUIDs;
    - a CORS preflight has no session;
    - the receiver may catch a GIF up before its own step.
  - **Found and fixed in the app:** overlapping reads deleted the same superseded mood three
    times. Now `onceEach` deletes each once.
- **At head:**
  - `npm test` 686/686 with the leak check at 0. That is 5c's 668, plus 18:
    - `test-birthday` 4, `test-gif-sealed` 4, `test-sweeps` 4 (all new);
    - `test-core-scripts` 1 (new);
    - `test-days-server` +2, `test-checkin` +1, `test-app-live` +1, `test-gifs` +1.
  - `npm run test:pg` 2/2.
  - `cargo test`: 87 passed, 0 failed, 4 ignored. `e2e` is 31: 30 run, and the catch-up is left
    to release. The 2,000-item catch-up in `--release` passes in 330 s with both Simulators
    running. The wasm32 build and `cargo deny` pass.
  - The web build (716 files) and `cap sync` succeed. Debug and stripped Release Simulator builds
    have no warnings, and the Release `.app` leak check is 0.
  - XCTest: Ilov3uKit 36 and auth 8, cards 7, keychain 3; the iOS guard 8.
  - Two Simulators: 35/35.
