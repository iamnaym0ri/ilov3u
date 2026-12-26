# Phase 4: notes, letters and the jar, end to end

The design is in [design/ENCRYPTION.md](design/ENCRYPTION.md): section 3 covers items, section 6
pushes and cards, and section 7 what the server sees. The rows and tables are in
[design/MIGRATION-MAP.md](design/MIGRATION-MAP.md). This page covers what 4a and 4b built, and
the choices the design left open.

## 4a: notes, letters and jars as sealed items

The screens and cards are still the source app's. Only three things changed: the data path, the
accounts and the wording. Notes, letters (formal ones too) and jar notes go through the core's
`send(kind, json, media)`. The server keeps an item's id, author, times, size and `visible_at`, and
nothing else.

### The item kinds

The JSON goes inside the ciphertext. The kind is sealed with it, so the server can't see it.

| Kind | JSON | Push |
|---|---|---|
| `note` | `{ title, text, kind: "note" \| "update" \| "surprise" }` | a content push, now or at its time |
| `letter` | `{ title, text, kind: "birthday" \| "open_when" \| "note", openWhen?, paper? }` | a content push, now or on its day |
| `jar` | `{ jar: owner's user id, text, feelings: [...] }` | none (request 519: one soft reminder at most, 3 days apart) |
| `reaction` | `{ parent, reaction: "heart" \| one emoji }`, one per person per item | none |
| `opened` | `{ parent }`: the reader opened it, or drew it from the jar | none |

The web turns items into the section's old shapes in `src/world/mail/mailItems.js`. On the phone,
the cards do the same in Ilov3uKit's `CardItem`. The core's tests are in `items.rs` and
`tests/e2e.rs`.

### Children: reactions and opened marks

- **A child is an item that names its parent.** The core checks the parent first: it must be open
  on this phone and must not be a child itself.
- **Children send no push.** Their key messages go without an `itemId`, so the server never claims
  a push for them. The core remembers which item a child's key message belongs to
  (`Purpose::KeyMessage`), but only on the phone. It isn't sent.
- **Deleting a parent deletes its children everywhere**, following decision 7:
  - each phone drops the children when it hears of the delete;
  - the child's author's phone deletes them on the server;
  - the delete sheet says it plainly: "It goes from both phones and from the server. Screenshots
    can't be undone."

### Dated letters and scheduled notes

- **The release time is `visible_at`.** A letter's date counts from 00:00 UTC on its day. A
  scheduled note uses its time. A surprise uses the time from `GET /release/surprise`. *4c: a
  letter opens at 00:00 in the receiver's zone, and the phone picks a surprise's time; the route is
  gone (see 4c).*
- **The server moves a release out of the partner's quiet hours.** `putItem` shifts it to the end
  of them.
- **The held-item sweep sends the push at that time** (`server/push/held.js`).
- **"Skip the wait" releases early.** So does taking a letter's date off. Both are an edit with no
  `visible_at`, and the next sweep sends the push.
- **The partner's phone can't show what's on its way.** It has the key but not the item, and the
  kind is inside the item. So a dated letter doesn't appear there before its day. The source app
  showed a sealed envelope with the date; that's listed under Unresolved. The writer's phone shows
  the letter sealed, with its date.

### The jar

- **Each person has one jar, and the partner fills it.** A note joins the jar at 08:00 the next
  morning in the owner's time zone, or later if their quiet hours run past 08:00.
- **No push when notes join (request 519).** At most one soft reminder in 3 days
  (`jars.reminded_at`).
  It comes between 19:00 and 22:00 their time, when a note has waited over 24 hours.
- **The draw happens on the owner's phone.** The core picks the note and keeps the rotation and
  the "seen" list. The first draw is recorded with `POST /jars/pulls/<item>` (`jar_pulls.pulled_at`).
  Every later draw stays on the phone.
- **`jar_pulls` stays bounded:** one row per note, written when the note goes in and deleted with
  the item.

### What went from the server

- **Tables:** `letters`, `love_notes`, `jar_notes`, and the `notejar:*` documents in `kv`.
- **Routes** (all now answer 404, tested in `scripts/test-jars.mjs`):
  - `/me/letters*`, `/me/notes*`, `/me/note-jar*`;
  - `/write/letters*`, `/write/love-notes*`, `/write/note-jar*`;
  - `/widget/note`, `/widget/notes/:id/open`, `/widget/letters/:id` (and `/open`),
    `/widget/jar/pull`.
- **Jobs:** `love-note`, `note-jar` and `note-jar-reminder`. The held-item sweep and the daily job
  do their work now.
- **Libraries:** `lib/loveNotes.js`, `lib/noteJar.js`, `lib/letterCard.js`,
  `routes/loveNotes.js`, `routes/noteJar.js` and `routes/noteJarFill.js`, with their tests.

**New routes:**
- `PUT /jars/notes/:id` and `POST /jars/pulls/:id`;
- `GET /release/jar` and `GET /release/surprise`;
- `GET /me/mascot-letter` (the mascot's letter stays app content);
- `GET /write/signature`;
- `PATCH /account`, for `lockedNotifications` and `appLock`.

**Pushes:** these features send content pushes only. The alert is "something new ♡" with ids; the
phone does the wording.

### Locked notifications and the app lock

Both settings are per person and off by default. They live on the server (in `users`) so they
follow the person to every device, and the app passes them to the core. With locked notifications
on:
- **Notifications:** the service extension keeps the neutral words and gives notes, letters, the
  jar and signals the `LOCKED` category.
- **Cards:** the card shows "something new ♡" and an "Open with Face ID" button
  (`LAContext.deviceOwnerAuthentication`). Only after Face ID does it read the item.
- **Widgets:** they show neutral states with no words or counts. The Notes widget says "something
  new ♡ / open ilov3u to see it."

**Lock with Face ID** (in Account → Privacy) locks the app each time it opens (`AppLock.jsx`).
*4c: with either setting on, a native cover hides the app in the app switcher (see 4c).*

### The cards and widgets on iPhone

- **The cards read the core's store.** Letter, FormalLetter, Jar and the signal card draw from
  `CardItem`.
  - **A long letter:** its key message arrives without the box. The card fetches and opens it
    through the core (`CoreHost.fetchFromExtension`).
  - **Opening and drawing:** opening a card sends only that item's own requests
    (`CoreHost.sendQueued`). That covers the opened mark, its key message and the jar's
    first-draw record, so the app doesn't need to be running.
  - **Cleanup:** the dead `isPreview` branch is gone.
- **The Notes widget** reads `widget_snapshot`'s `latestNote` and `sentNote`. Its peel marks the
  note opened through the core. The jar widget's count also comes from the core.
- **Dropped:**
  - the Notes widget's pass-in animation, which needed a plaintext copy of the note in the App
    Group;
  - "try it on my phone".
- **Tests:**
  - `npm run test:cards-ios` (`ios/CardTests`, made by `ios/scripts/card-tests.rb`) renders each
    card from a real store item, and checks that a locked card shows nothing of its item;
  - `CardItemTests` in the Ilov3uKit package runs each kind through a store.

### Free limits

`shared/limits.js` counts three limits in one place: 3 locked letters, 30 jar notes and 2 papers.
Nothing is gated by them until phase 8.

### A late start over

A start over needs a fresh sign-in from the last 5 minutes. If it comes later than that, the
server refuses it (`reauth_required`). The core then reports `start_over_reauth` and holds
everything that depends on the start over. The app asks for a fresh sign-in (`StartOverAgain` in
`AccountGate.jsx`), syncs, and the start over goes through. Tested in
`a_late_start_over_waits_for_a_fresh_sign_in`.

### Tests

- **Core** (`npm run core:test`): cargo passes 64 tests, with 3 ignored as before. `items.rs` has
  4 unit tests. `tests/e2e.rs` has 18, all against the real server on PGlite with two accounts:
  - each kind through send, schedule and release, react, open, edit and delete, with the children
    gone;
  - the jar both ways;
  - a recovery restore that brings items and their children back;
  - a late start over;
  - a card in a notification drawing and opening through the core.

  The wasm build and `cargo deny` pass.
- **Server** (`scripts/test-jars.mjs`, 8 tests):
  - a jar note's 08:00 release moved past quiet hours;
  - a dated letter whose day falls in quiet hours, opened and pushed when they end and not a
    second before;
  - one push per morning's release;
  - the evening reminder;
  - the first draw recorded once, with the row bounded;
  - the legacy routes answering 404 and their tables gone;
  - no words in any push;
  - the two lock settings.

  `scripts/test-mail-items.mjs` covers the web's item shapes. `npm test`: 628 of 628 pass, and the
  leak check finds 0 leaks.
- **iPhone, XCTest** (`npm run test:core-ios`, 27 tests, and `npm run test:cards-ios`, 2 tests):
  each card from its store item, rendered; a locked card shows nothing of its item.
- **Two phones on two Simulators** (`ILOV3U_FLOW_MAIL=1 npm run ios:flow`). All 27 steps passed;
  the screenshots and `results.json` are in `~/ilov3u-agent/reports/p4a-shots`.
  - **A letter sealed until tomorrow.** The date comes from iOS's own date picker. The server
    holds it with no push, and the other phone shows nothing of it.
  - **Its day comes.** The test server's `POST /__test/due` moves that item's `visible_at` to now,
    instead of waiting a day. The sweep's content push goes 0.1–1 s after the release time. That
    push goes to the other Simulator, the letter opens there from its link, and gets hearted. The
    opened mark and the heart arrive as two items with no pushes, and the writer's phone shows the
    heart.
  - **The jar both ways.** Each note is filled, released with "skip the wait" and pushed. Its owner
    opens the link and draws it, and the first draw is recorded.
  - **Pushes:** none of the 5 pushes in the run carries any words.
- **Two app fixes the run found:**
  - A notification's `?item=` link gave up if the app was already syncing as it came forward. It
    now waits for that sync, then asks once more.
  - A jar link didn't close a letter that was already open. The jar's greeting now closes it.

### Not done in 4a

- **The partner can't see that a dated letter is coming** (see "Dated letters and scheduled notes"
  above). The owner can choose to show something neutral, such as "something sealed opens on
  <date>". It would show for scheduled notes and jar notes too. *Done in 4b, the owner's call: a
  sealed envelope with its date, for letters only.*
- **The notification card itself isn't driven on this Mac.** On the Intel iMac, `simctl push` runs
  no service extension, so no content extension opens either. That leaves three things untested
  outside XCTest: the locked card's Face ID, a long letter fetched by the card, and a jar draw from
  the card. They need a check on a phone.
- **A jar draw from a card** uses no feeling and an energy of 2. The extension can't read the
  app's mood.
- **Later phases:** "Save to our memories" comes back in phase 5, and doodle pushes in phase 7.
- **Still off:** the Notes widget's push-token upload. *On in 4b.*

## 4b: sealed files, the widgets and Siri

Photos, videos, voice notes and the other files are sealed on the phone, and the server keeps
ciphertext it can't open. Every widget, the notification buttons, Siri and the icon's quick action
read and send through the core on the phone. Nothing reaches a plain route any more.

### Files: sealing and opening

- **The seal** (`ilov3u-crypto` `media.rs`; Swift `sealFile(input:output:)` and
  `openFile(mediaRef:input:output:)`). Each file gets its own random key and is sealed with
  AES-256-GCM in 64 KiB chunks, STREAM-style, then padded to a Padmé size. The reference that opens
  it, `{ key, hash, size, sealed_size }`, never leaves the sealed item.
- **Memory stays flat.** Both directions stream from one file to another. Under `cargo test` on
  this iMac (the AES crates built optimised), a 200 MB file seals in 2.83 s and opens in 2.72 s
  (about 70 MB/s), with a peak of 320 KiB above the starting point either way, the same as for a
  2 MB file (`ilov3u-core/tests/media_memory.rs`).
- **One item per upload.** A file goes up as an item of kind `media`. Its sealed body carries
  `files`: `[{ object, ref, role: "full" | "thumb", mime, width, height, duration }]`. On
  `PUT /items/:id`, the server learns only the object ids, so it can tie each stored file to its
  item.
- **Thumbnails** are made on the phone and sealed as separate small objects: a 360 px JPEG for a
  photo (ImageIO, without decoding the full picture) and a poster frame for a video. Notification
  cards and widgets only ever open a thumbnail.
- **The page never holds a key.** The web view hands a file to the app in pieces (`mediaStage`,
  `mediaAppend`). The app seals it, uploads it and sends the item (`sendMedia`). An item reaches
  the page as `files` without the `ref`. The page shows a file at
  `ilov3u-media://item/<item id>/<full|thumb>`. That URL is served by the app itself
  (`MediaScheme.swift`): it downloads, opens into the app's own cache (300 MB, complete file
  protection), serves byte ranges for video, and deletes a view-once file once it has shown.
- **Plain rows name a file as `media:<item id>`** (a song's file, a chat photo), never as a link.
  `src/lib/api.js` turns those into page URLs and back. The website has no core yet, so it shows a
  placeholder and says files are added from the app.
- **Chat photos and voice notes** are media items now. The chat still adds its own phase-2 sealing on
  top until the chat moves into the core in phase 5.

### Where the files live

- **One storage adapter** (`server/lib/storage.js`), with two implementations behind the same
  interface:
  - **local disk** for development and the tests (`MEDIA_DIR`), with HMAC-signed links back to
    `/api/media/local`;
  - **Supabase Storage** for production. It's written against Supabase's REST API with `fetch`, no
    client library. It's configured, but nothing exercises it until the owner makes the project.
- **The layout:** `spaces/<space id>/<object id>`. An object id is 22 characters (128 random bits).
  The `media_objects` row says which space the object is in, who uploaded it, its declared sealed
  size, and the item that names it.
- **The routes** (`server/routes/media.js`, members only):
  - `POST /api/media { size }` makes the row and gives a signed upload link for that one path
    (5 minutes on local disk; Supabase's signed upload links last 2 hours). An object holds at most
    256 MB.
  - `GET /api/media/:id` gives a 5-minute download link. Only the space's members can ask; the
    extension key may too, for a card or a widget.
  - `DELETE /api/media/:id` takes back an upload no item names yet.
- **Deletion goes through the adapter, everywhere:**
  - deleting an item, or a view-once item being viewed, removes its files;
  - an edit that names other files removes the ones it dropped;
  - `deleteClosedSpaces` removes the whole `spaces/<id>/` folder;
  - account deletion removes that person's uploads that no item claims;
  - the daily job sweeps uploads no item claimed within a day.
- **The legacy routes are gone:** `lib/blob.js`, `lib/media.js`, `lib/mediaLinks.js` and the
  plain upload routes.

### The owner's Supabase step

The owner does this once, in ilov3u's own Supabase project; nothing is shared with any other app.

1. In Storage, create a **private** bucket named `media`. Set its file size limit to about 256 MB.
   Leave its allowed types empty: every object is ciphertext, sent as `application/octet-stream`.
2. In Railway, set four variables on the production service: the storage mode, which is
   `supabase`; the project's URL (`https://<project>.supabase.co`); the project's service role key,
   pasted straight from Supabase's API settings into Railway and nowhere else; and the bucket name,
   `media`. The variable names are `MEDIA_STORAGE`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and
   `MEDIA_BUCKET`, as listed in `.env.example`.
3. Redeploy. `npm run check:production` refuses to start if only part of the connection is set.
   Until all of it is set, uploads answer "not connected yet" and everything else works.

### The widgets

All four read `widgetSnapshot()` from the core's store on the phone, with the device's extension
key. With locked notifications on, each shows a neutral face.

- **Little note:** the newest note or letter each way (done in 4a).
- **Note jar:** the jar's count of new notes.
- **Thinking of you:** seven signals by default. A tap seals and sends the signal through the core,
  in the widget's own process. The partner's last signal shows for six hours.
- **Next meeting** (the source app's "Next con" widget, same kind, `NextConWidget`): a ticket counting
  down to the space's next meeting. Two new sealed item kinds feed it:
  - `together` `{ since: "YYYY-MM-DD", setAt }`;
  - `meeting` `{ at: ISO instant, zone, place?, setAt }`.

  Either person sets them. Each person edits their own item, and the newest `setAt` wins on both
  phones. Clearing one is a new version, `{ cleared: true, setAt }`. Setting "together since" sends
  no push; setting a meeting does.
- **The Widgets screen** (Me → home screen widgets) is the same for both people. It shows what this
  phone's widgets show, from the same snapshot, and is where "together since" and "next meeting"
  are set. On the website there's no core, so it says the widgets live on the phone.
- **Widget push updates** (iOS 26). Each widget is registered with WidgetKit's push handler. The
  push token goes to `POST /api/widget/push-token` with the extension key. When an item for a person
  lands, the server sends their phone one `widgets` push (`{"aps":{"content-changed":true}}`, no
  content), at most 12 an hour (`server/push/widgets.js`). The widgets then read what's new from
  the core's store. Revoking the device (signing out revokes it) or deleting the account clears
  the token; rotating keys doesn't.
- **`routes/widget.js` keeps only** the push-token route and the check-in routes for Shortcuts.
  The check-ins become items in phase 5. `GET /widget/app`, `POST /widget/tap`,
  `POST /widget/reply` and `GET /me/widgets` are gone.

### Siri, quick actions and notification buttons

- **Siri and Shortcuts** ("Send a little tap", `Shared/Intents.swift`) seal and send the signal
  through the core, in whichever process runs the intent. With no core set up, it says to open
  the app once.
- **The icon's quick action** "Send a ♡" sends a `signal` item through the core.
- **A notification's buttons** (♡ back, Reply, "hug back" and the like) and the card's own buttons
  go through the core. There's no plain fallback any more.

### Pushes

Content pushes only: "something new ♡" with ids, and the phone does the wording. The last worded
pushes went with the plain widget routes.

### Dated letters: the sealed envelope

The owner decided (9 Dec) that a dated letter shows the partner a sealed envelope with its date.
The sender's key message for a dated letter carries a small sealed teaser,
`{ kind: "letter", opensAt }`, inside the MLS message. The partner's phone shows "a sealed letter"
and the day it opens. Scheduled notes and jar notes carry no teaser and still show nothing until
their time.

The server learns nothing new: the item it stores is the same ciphertext with the same fields
(`tests/e2e.rs`). "Skip the wait" removes the teaser with the old version.

### Free and paid

The limits stay counted in one place (`shared/limits.js`), now behind one switch, `LIMITS_ON`. It's
off: every count is made, and nothing is gated.

### Tests

- **Core** (`npm run core:test`): cargo passes 71 tests, with 3 ignored as before. The wasm build
  and `cargo deny` pass.
  - `tests/e2e.rs` has 21, all against the real server on PGlite. New in 4b:
    - a photo and its thumbnail sealed on one phone, fetched and opened byte for byte on the
      partner's, the server holding only ciphertext, and both stored files deleted with the item;
    - "together since" and "next meeting" in both phones' widget snapshots, the newest winning, a
      clear emptying them, and nothing while notifications are locked;
    - a dated letter's sealed envelope with its date, and nothing for a scheduled note.
  - `ilov3u-crypto/tests/vectors.rs` has 15. New: files ending on and either side of a chunk edge,
    padding that crosses one, the exact sealed length, and every kind of tampering refused
    (truncated, reordered, extended, a flipped byte, a wrong size, a wrong key).
  - `tests/media_memory.rs`: 200 MB sealed and opened from file to file, with a counting allocator.
    The peak is 320 KiB either way, for 2 MB and for 200 MB.
- **Server:**
  - `scripts/test-media.mjs`, 14 tests: the local adapter's links (one path, one operation, until
    they expire), its paths (only `spaces/<space id>/<object id>`), sizes and ranges; the requests
    the Supabase adapter makes; uploads for members only, with an expiring download link; an item's
    files claimed by it and deleted with it (view-once, a doodle deleted, the unclaimed sweep, an
    account or a closed space deleted); the plain upload and widget routes gone; production's
    storage settings.
  - `scripts/test-widget-push.mjs`, 3 tests: the push token with the extension key only, a
    content-changed push with no words, and a token Apple says is gone, forgotten.
  - `scripts/test-media-page.mjs` (3) and `scripts/test-widget-values.mjs` (4) cover the page's side.
  - `npm test`: 644 of 644 pass, and the leak check finds 0 leaks.
- **iPhone, XCTest**, all at the final head:
  - `npm run test:core-ios`, 29 tests: Auth 8; Kit 21 (ApiHost 4, CoreHost 12, CoreVector 2,
    ReportSeal 3). New in CoreHost:
    - a 6.8 MB, 3024×4032 photo is sealed and sent from one phone in 0.76 s;
    - the other phone's extension host opens its thumbnail in 0.05 s, with memory growing by
      0.02 MB (the test allows 12 MB);
    - the full file opens byte for byte, the server's copy isn't a JPEG, and a delete leaves a 404;
    - together-since and the next meeting reach both snapshots, and hide while locked.
  - `npm run test:cards-ios`, 6 tests, now against the core test server: CardRender 2 and
    IntentAndWidget 4. Siri's tap sends a sealed signal through the core, and sends nothing when
    there's no core. The Con widget's ticket is the next meeting from the core's store, and a
    locked Con widget shows nothing.
  - `npm run test:keychain-ios`, 3 tests. `npm run test:ios-guard`, 8 tests.
- **Two phones on two Simulators** (`ILOV3U_FLOW_MEDIA=1 npm run ios:flow`). All 32 steps passed;
  the screenshots and `results.json` are in `~/ilov3u-agent/reports/p4b-shots`.
  - **A photo.** It's picked on A from the Photos picker, then sealed and uploaded as two objects,
    the photo and its thumbnail, under one item. B asks for one short link, downloads the sealed
    file once, and the photo shows in B's chat.
  - **Widget signals both ways.** A kiss from A's Thinking of you widget arrives as a 1,096-byte
    content push, and B's widget shows "from Robin". Then B sends one back, and A's shows "from Sam".
  - **The Con widget.** A sets the next meeting on the Widgets screen. It's a sealed item with a
    1,300-byte push, and B's ticket reads "Next meeting: seeing each other. Tomorrow. Thursday
    10 December."
  - **Pushes:** none of the 5 pushes in the run carries any words.
- **The app fix the run found:** B's chat sometimes had the message before B's core had its media
  item, and the photo didn't load. The page scheme now syncs once and looks again. A picture that
  still doesn't open says so.
- **Builds:** `npm run build` (47 licences, 740 files, no leaks in `dist`); the Debug and stripped
  Release Simulator builds with 0 warnings; the Release app's leak check 0.

### Not done in 4b

- **Supabase Storage isn't exercised.** It's written and tested against the requests it makes,
  but nothing has stored a file there yet. That waits for the owner's step above. Its signed upload
  links last 2 hours, Supabase's fixed time, against 5 minutes on local disk.
- **The website can't add or show files** until it has the core (wasm). It shows a placeholder.
- **The chat's phase-2 sealing still sits on top of media items** until the chat moves into the
  core in phase 5. `ChatCrypto.sealTap` and `sealReply` are no longer called; they go with it.
- **The Me page's meet card and "our day"** still read the plain values behind `/me/meet` until
  phase 5. Only the widget reads the sealed `together` and `meeting` items.
- **The Shortcuts check-in routes** stay in `routes/widget.js` until they become items in phase 5.
- **Moderation can't see files.** A report's sealed items are fetched, but not the files they name.
- **Test mode** only holds back plain chat sends. Sends through the core go out as normal.
- **Video metadata isn't stripped** before sealing (ENCRYPTION §12, item 14). Chat photos are
  re-encoded on the phone before sealing, which drops theirs; a GIF goes as it is. *4c: PNG
  text and EXIF chunks and GIF comments are stripped (see 4c); video stays as it is.*
- **The sealed size gives the file's size, roughly** (ENCRYPTION §12, item 15). From 64 KiB up,
  Padmé rounds a file up by at most about 3%.
- **`sendMedia` holds the core's queue while the files upload.** Other sends wait for a large
  video.
- **The notification and widget extensions aren't driven on this Mac.** On the Intel iMac,
  `simctl push` runs no service extension, so the flow relaunches the app to catch up. WidgetKit's
  push handler is registered, but a real widget push needs a phone.

## 4c: the phase 4 QC fixes

The QC review of 4a and 4b (`~/ilov3u-agent/reports/qc-phase4.md`, on the iMac) passed with
fixes. All nine findings and the nits are fixed here, with the owner's calls on F2 and F3, and the
core's item list gets filters before chat items land in phase 5.

### The findings

- **F1: a partner could delete the other's files through a feature.** A `media:` ref in any
  feature's plain row (a chat message, a sticker, a chat background, a song, a home photo or pin, a
  quiz, a game's photo, a doodle) must now name the writer's own item, one that has stored objects
  (`server/lib/mediaRefs.js` `requireOwnMedia`; otherwise 403 `not_your_file`). Refs the row
  already had, and the shared sticker shelf, are let through. `dropItem` refuses an item with no
  `media_objects` rows, or one by anyone but the given author, and every chat drop path passes it:
  the sender for a delete or a view-once, the caller for the key migration.
  *Test:* `scripts/test-media-refs.mjs` (the QC's probe both ways: 403 and the item intact), and
  `test-symmetric-paths` "only the author edits or deletes, both ways" over an item and eight
  feature writes.
- **F2: a plain name on the server.** `PUT` and `GET /write/signature`, `lib/signature.js` and
  every `signature:*` row (migration `0001`) are gone, and `/me/today` no longer sends one. Names
  come from the sealed `profile` item: it gains `signature` (set at sign-up, "How you sign
  letters"), and a letter carries its writer's signature in its own sealed body.
  `src/lib/account.js` `useNames` and `useNamesById` give every screen the names.
  *Test:* `scripts/test-no-plain-names.mjs`: every write route, called by both people with name
  fields, leaves no marker in any table.
- **F3: the server picked a surprise's time.** The phone picks it now (`shared/surprise.js`
  `surpriseTime`), from the partner's zone and the space's notification hours, which come with
  `GET /session` (`partner.tz`, `space.notificationHours`). `putItem` still moves it past quiet
  hours. `GET /release/surprise` is gone.
  *Test:* `test-personal-world` (the session's fields, the quiet-hours move, the route 404) and
  `test-partner-clock`.
- **F4: the app switcher showed the app under the app lock.** A native cover (`ChatPlugin`
  `setCover`) is on whenever the app lock or locked notifications are. It's opaque, and the phone
  keeps the setting, so a launch is covered before the page loads. The chat lock's cover is a
  second reason for the same cover. The app lock asks for Face ID only once the app is back in
  front.
  *Test:* the two-phone flow reads the app switcher's own picture (below).
- **F5: a dated letter opened at 00:00 UTC.** It opens at 00:00 on its day in the **receiver's**
  zone (`opensAtMidnight`), unless their quiet hours move it later.
  *Test:* `test-partner-clock` (zones either side of UTC, a DST day), and the flow across zones.
- **F6: PNG and GIF metadata.** PNGs lose `eXIf`, `tEXt`, `iTXt` and `zTXt`; GIFs lose comment and
  application blocks, keeping only a fresh loop count (`src/lib/imageMeta.js`, on every upload and
  chat GIF). Video is still sealed as recorded.
  *Test:* `scripts/test-image-meta.mjs`, with a PNG that carries `eXIf`.
- **F7: a failed storage delete left an orphan.** The row now goes to a `removing` state
  (`media_objects.removing_at`) before the delete; if storage refuses, the row stays, and the daily
  job tries again (`retryRemovals`, after 10 minutes). Removing rows count for nothing and give no
  links. *Test:* `test-media` (a storage that fails once, then the retry).
- **F8: storage wasn't counted.** `GET /media/usage` sums the bytes a space stores against
  `STORAGE_LIMITS` (1 GB free, 20 GB paid) in `shared/limits.js`, counted and not gated. The
  MIGRATION-MAP §4 table is whole again. *Test:* `test-media`.
- **F9: the extension key could edit, and links ignored holds.** An extension key's `PUT` only
  creates (403 `create_only` for an id that exists; a retried create still gets 409). No download
  link while the naming item is held from the asker, or once it's deleted or viewed, and an
  unclaimed upload's link is its uploader's only. *Test:* `test-media`, two tests.
- **The nits:**
  - the widget push token's unused `kinds` is gone on both sides;
  - the doc lines about rotating keys and the dated letter;
  - the mascot letter's route comment;
  - `test-symmetric-paths` has the A-to-B direction back, with the feature paths.

### The core's items, by kind

`core.items()` read and opened every item on every call. Now `items({ kinds, since, limit })`
reads only what's asked (`Engine::items_where`, the FFI's `items_where`, `CorePlugin.items`):
- `kinds`: the item kinds, from a per-kind index the store keeps beside the full list (an
  `index:<kind>` row per kind, built once from the full list on an older store);
- `since`: only items updated at or after it (a `Date` or seconds);
- `limit`: the newest that many, still oldest first.

The mail section (`MAIL_KINDS`), the widgets screen (`WIDGET_KINDS`) and the notification
settings ask for their kinds only. Exports and reports still read everything.

With 5,002 items in one store (Release build, this iMac):

| Call | Items back | Time |
|---|---|---|
| `items()` (everything, as before) | 5,002 | 76 ms |
| mail kinds | 1,152 | 19 ms |
| widget kinds | 768 | 13 ms |
| the last 50 of one kind | 50 | 5.3 ms |
| `since` (no kind) | 102 | 89 ms |
| building the kind index on an old store | | 126 ms once |

*Tests:* the Rust `index_tests` (5,002 items), `test-core-js`, and the iOS host's round trip
(`CoreHostTests`).

### The names on screen

The server's "your partner" placeholders are filled from the profile items wherever the phone has
its core: chat, the memories page, the home card, the games and the person's own name on the me
tab and the home stage. The placeholder stays on the website without a core, in a web push's
words, and in the Shortcuts check-in route, which has no core (phase 5).

### Tests

- **Server and web** (`npm test`): 666 of 666 pass, 22 more than 4b, and the leak check finds 0
  leaks. New files: `test-media-refs` (5), `test-no-plain-names` (3), `test-partner-clock` (5) and
  `test-image-meta` (4); `test-media` has 15, `test-symmetric-paths` 6 and `test-core-js` 6.
- **Core** (`npm run core:test`): cargo passes 72 tests, with 3 ignored as before (the new one is
  the 5,002-item index test). The wasm build and `cargo deny` pass.
- **iPhone, XCTest:** `test:core-ios` 29 (the host's round trip now reads items by kind),
  `test:cards-ios` 6, `test:keychain-ios` 3, and `test:ios-guard` 8. The Debug and the stripped
  Release Simulator builds have no warnings, and the Release app has no leaks.
- **Two phones on two Simulators** (`ILOV3U_FLOW_PRIVACY=1 npm run ios:flow`). All 27 steps passed;
  the screenshots, the app switcher's pictures and `results.json` are in
  `~/ilov3u-agent/reports/p4c-shots`.
  - **A letter across zones.** Both Simulators share the Mac's zone, so the test server's
    `POST /__test/tz` moves the second person to `Pacific/Pago_Pago` (quiet hours off, so the
    midnight isn't moved). The first phone, started again, writes a letter sealed until tomorrow.
    The server's `visible_at` is 00:00 on that day in Pago Pago, not the writer's midnight or UTC's.
    It's held on the second phone, its day comes, and it opens there and is hearted.
  - **The app switcher.** iOS keeps the app switcher's picture in the app's
    `Library/SplashBoard`; the script reads it with `sips`. With nothing on, it's the app (the
    control). With the app lock on it's the cover, all of it one colour bar the icon, and Face ID
    opens the app again. On the other phone, with locked notifications on, it's the cover too.
  - **Pushes:** none of the 3 in the run carries any words.
- **An app fix the run found:** a letter opened from its link while still sealed stayed sealed
  after the phone caught up. It now opens when its time comes.

### Not done in 4c

- **Quiet hours still move a dated letter.** With the receiver's quiet hours on (22:00 to 08:00
  by default), a letter's midnight becomes the end of them, so it opens at 08:00 their time. That's
  the rule `putItem` keeps for every release; the letter screen says so.
- **The full item list is still one row.** Each new item rewrites the store's `index` row, which
  grows with the item count. Chat items in phase 5 want it paged.
- **The chat-key migration** drops only the caller's own files from the old rows; a partner's
  stay until that partner migrates or the space goes.
- **A chat message must follow its file item.** A message naming an item the server doesn't have
  yet is refused (403), so the item has to be put first.
- **A GIF keeps its loop count**, written fresh; everything else in its extension blocks goes.
- **Migration `0001`** is the first after `0000`. Both can be folded into one before the first
  deploy.
- **The Shortcuts check-in route** keeps "your partner": it has no core to read the profile.
- **The app switcher's picture is read on the Simulator only.** On a phone it wants a look by
  hand.
