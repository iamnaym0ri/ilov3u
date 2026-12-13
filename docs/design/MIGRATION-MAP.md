# ilov3u: migration map (design)

Phase 1c. The owner accepted it on 8 December 2026. It grows the phase 0 map, which was at the repo root, into the plan
for every later phase. It sits alongside [ENCRYPTION.md](ENCRYPTION.md) and [ACCOUNTS.md](ACCOUNTS.md).
Phase 0 detail is in [docs/phase-0.md](../phase-0.md).

**Database migrations (phase 6a).** No production database existed, so migrations 0000–0005 were
folded into one `0000_init.sql` before launch. "Migration 0002" or "0004" below names a step of that
old chain, kept in `scripts/fixtures/migrations-0000-0005/`; `scripts/test-migrations-fold.mjs`
checks the folded schema equals the chain's. `0001_report_files.sql` is the first migration after it.

**Verdicts:**
- **port:** bring the source app's code over and change only ids, accounts, E2E and wording;
- **adapt:** keep the code but reshape it;
- **rebuild:** new code for the same idea;
- **drop:** leave it out.

## In plain words

**What comes over almost as it is:**
- notes and letters, including inside notifications;
- the jars, now one per partner;
- the widgets and notification cards;
- the companion engine;
- signed over-the-air updates;
- chat screens, quizzes, the doodle studio, and most games.

The owner's rule is reuse: we change only what accounts, end-to-end encryption and neutral wording
need.

**What changes:**
- **Everything belongs to a space and a person,** not to "partner A" and "partner B".
- **Everything personal is encrypted** before it leaves the phone.
- **Chat:** keeps its look but gets deep customisation, and signals you name yourselves.
- **The home page becomes the shrine:** your names, a hero photo in cute frames, a pinboard, music,
  a background and a bio, which you decorate for each other.
- **Games:** truly solo games stay solo. The rest become real two-player games (competitive, team or
  just for fun), each redesigned enough to be clearly our own.

**What's new:**
- **Stats:** counts only, worked out on your phones.
- **Distance:** opt-in and encrypted.
- **Accounts and pairing.**
- **Subscriptions:** one partner pays, a generous free tier, and a 7-day trial.

**What's dropped:**
- the source app's personal content and characters;
- uploaded songs: links instead;
- the admin desk;
- the sideload install;
- everything that read personal accounts or used AI;
- anything that copies a famous game too closely.

## Decisions for the owner: accepted

**Accepted (8 December 2026).** The owner accepted every recommendation below (M1–M9): each
"Recommend" is now the decision. **One change (owner, 8 December 2026):** unfinished two-player
matches get a nudge at day 3 and expire at day 7 (decision 8). View-once photos still expire after
14 days (ENCRYPTION.md decision 8).

1. **Music.**
   - (a) Links only (Apple Music, Spotify, YouTube), with Apple Music playing inside the app through
     MusicKit.
   - (b) Keep song uploads.
   - **Recommend (a).** Uploads mean hosting other people's copyrighted music.
2. **Games that copy a famous game** (section 3: secret word, crane flight, charm drop, whisper grid,
   one in common, somewhere between).
   - (a) Redesign each into something clearly ours before phase 7 ships it.
   - (b) Drop them.
   - **Recommend (a)** for whisper grid, one in common, somewhere between and secret word.
     **Recommend (b)** for crane flight. Charm drop gets a new core.
3. **Which games are free.**
   - (a) Every game is free to play; paid adds looks and extra modes.
   - (b) Some games are paid only.
   - **Recommend (a).** It's a generous free tier.
4. **Photo storage.**
   - (a) Free spaces get 1 GB of photos and videos; paid gets 20 GB.
   - (b) No limit.
   - **Recommend (a).** Storage is the one real running cost.
5. **Custom signals.**
   - (a) The 7 defaults plus 3 of your own, free; unlimited with sounds and art on the paid tier.
   - (b) All of it free.
   - **Recommend (a).**
6. **Distance.**
   - (a) Approximate location, shown as a rounded distance, and only when both of you have turned it
     on.
   - (b) Precise, with a map.
   - **Recommend (a).** Precise could be a later opt-in.
7. **Popularity and "similar games".**
   - (a) The server counts plays per game across all spaces, anonymously. Tags pick "similar".
   - (b) No counts.
   - **Recommend (a).** It's metadata the server already sees.
8. **Unfinished two-player matches.**
   - (a) A nudge at day 3 with no moves, and expiry at day 7 (owner's change, 8 December 2026; it
     was a nudge at day 7 and expiry at day 14).
   - (b) Never.
   - **Decided (a)**, with the owner's days.
9. **The source app's daily surprises** (the day bundle and the daily drawer).
   - (a) Keep, as app-written content that's the same for everyone, worked out per person's day.
   - (b) Drop.
   - **Recommend (a).**

## 1. Feature table

Phases: 2 accounts, 3 E2E core, 4 items, cards and widgets, 5 chat, shrine, stats and distance, 6
compliance, 7 games, 8 subscriptions, 9 chibis, 11 web. "E2E" means the content becomes items
(ENCRYPTION.md section 3).

| Feature | Verdict | Phase | Files | What changes |
|---|---|---|---|---|
| Sign-in | rebuild | 2 | `server/auth/*`, `routes/session.js`, `routes/passphrase.js` | Apple and passkeys, sessions per device (ACCOUNTS.md). Passphrases, view-as and `credentials` go. |
| Admin desk, app test mode | drop | 2 | `routes/admin.js`, `lib/appTestMode.js` | The widgets screen and the test hooks become symmetric, or development-only. Done in 2e: the writing routes are `routes/write.js` under `/write/*`, the same for both people; `/admin/*` keeps only the app bundle's signatures (operations, not a person). |
| Notes (little notes) | port | 4 | `src/world/notes`, `lib/loveNotes.js`, `routes/loveNotes.js` | Become items; scheduled ones use "visible at"; the author is a user id. Done in 4a: items of kind `note` (`{title, text, kind}`); `love_notes`, its routes and the love-note job are gone; a surprise's time comes from `GET /release/surprise`. |
| Letters | port | 4 | `src/world/mail`, `lib/letterCard.js`, `NotificationContent/{Letter,FormalLetter}` | Become items; unlock dates use "visible at"; the mascot's letter stays app content. Done in 4a: items of kind `letter` (`{title, text, kind, openWhen?, paper?}`); `letters` and its routes are gone; the mascot's letter is `GET /me/mascot-letter`. |
| Jar | port | 4 | `lib/noteJar.js`, `routes/noteJar*.js`, `NotificationContent/Jar` | One jar per partner, filled by the other. Notes become items. Pull state is bounded (section 6). Done in 4a: items of kind `jar` (`{jar, text, feelings}`); the draw happens on the owner's phone (the core); `jars` and `jar_pulls` keep only what the pushes need (section 2). |
| Notification cards | port | 4 | `ios/App/NotificationContent/*` | Read opened items from the core's store. Done in 4a: Letter, FormalLetter, Jar and the signal card draw from Ilov3uKit's `CardItem`; a long letter is fetched and opened through the core; with locked notifications the card is neutral and opens with Face ID. |
| Notification service | rebuild | 3 | `ios/App/NotificationService`, `Shared/ChatCrypto.swift` | `core.handlePush` (ENCRYPTION.md section 6). Done in 5a: chat items worded by the core, a plain photo's thumbnail only, the badge from the phone's counts; `ChatCrypto.swift` and the sealed-preview pushes are gone (`Shared/AppSignals.swift` keeps the seven's words). |
| Widgets: Notes, Signals, Jar | port | 4 | `ios/App/Widgets/*`, `Shared/Shared.swift`, `routes/widget.js` | Snapshot from the core's store; extension key (ACCOUNTS.md section 2). Signals done in 3d. Notes and the jar's count done in 4a (`widget_snapshot`'s `latestNote` and `sentNote`); neutral while notifications are locked. Done in 4b: the Con widget (now "Next meeting") from sealed `together` and `meeting` items; Siri, the quick action and every notification button through the core; WidgetKit push updates; the plain parts of `routes/widget.js` gone. |
| Con widget | adapt | 4 | `Widgets/Con/*` | Feeds on encrypted anniversaries and meet-ups instead of events. Done in 4b: "Next meeting", a ticket for the space's next meeting, with "together since" in its empty state; neutral while notifications are locked. |
| Widgets screen | port | 4 | `src/world/me/WidgetsScreen.jsx` | Works for both partners. |
| Siri, quick actions | port | 4 | `Shared/Intents.swift`, `AppShortcuts.swift` | Send through the core. Done in 4b: Siri's intent, the icon's "Send a ♡" and the notification buttons send `signal` (and reply) items through the core; with no core set up, Siri says to open the app once. |
| Chat | port the UI, rebuild the transport | 3–5 | `src/world/chat` (46), `lib/chat*.js`, `routes/chat.js` | Messages, media, reactions, replies, spoilers and view-once become items over MLS. `chatKeys.js` goes. Done in 5a: the screens kept as they look; `chat`, `signal`, `signal_kind`, `reaction`, `read` and `memory` items through the core (`src/lib/chat.js`, `src/lib/chatItems.js`; ENCRYPTION.md section 3); view-once opened or expired after 14 days deletes everywhere; read receipts are items; typing from the server, presence from Ably; song cards hold the link, the phone fetches the preview (`src/lib/songCard.js`); a video's metadata stripped before sealing; "hide for me"; the old routes, `lib/chat*.js`, `chatKeys.js`, the passphrase keyring and its tables gone. |
| Chat looks | adapt and extend | 5 | `src/world/chat/ChatLook*`, `chat_prefs` | Deep customisation: themes, bubbles, fonts, wallpapers from your own photos (E2E), sounds. Each person picks their own (section 4). Moved in 5a: `GET`/`PUT /me/looks` (a background is a sealed file item). Done in 5b: each person's own sealed `look` item (`src/lib/chatLook.js`); fonts, sounds (drawn on the phone), photo wallpapers and a theme editor of your own colours; the lock stays on the phone; `/me/looks` and `chat_prefs` gone. |
| Signals | adapt | 5 | `shared/taps.js`, `Widgets/Signals`, `App/Sounds` | 7 defaults plus signals you name yourselves (name, emoji, sound). The words travel inside the item; the widget catalogue comes from the space. Done in 5a: `signal_kind` items are the catalogue (the chat's picker, the Signals widget's large row); named signals counted in `shared/limits.js` (3 free), not gated; own art and sounds wait for phase 8. |
| Mood check-in | adapt | 5 | `routes/me.js`, `moods` | Become items, in each person's own day. Done in 5c: sealed `mood` items `{ day, zone, mood, feeling, energy, note }` in the author's own day and zone, one per person per day (the newest wins); the person's status and preferences are one `status` item; a Shortcut ("Check in with ilov3u") seals a new `mood` item with the extension key; `/me/mood`, `/me/address`, `/me/prefs`, `moods`, `person_state` and `daily_feeling:*` gone. |
| Meet countdown, together since | adapt | 5 | `shared/meetCountdown.js`, `routes/meSection.js` | Encrypted space items; feed the Con widget and distance. Started in 4b: sealed items `together` and `meeting` (set on the Widgets screen) feed the Next meeting widget. Done in 5c: the Me page's meet card (set and edited there too) and "our day" read only those items, with the distance beside the countdown; the plain `together_since` and `next_meeting` settings and `/me/meet`, `/write/hub/meet` and `/write/hub/together` gone. |
| Shrine (home and public page) | rebuild from the source parts | 5 | `src/shrine/*`, `src/world/home/*` | The couple's home: names, hero photo in frames, pinboard, music, background, bio, animations; decorate for each other (section 7). Done in 5b: the app's home (`src/shrine/ProfilePage.jsx`, `Decorate.jsx`; 5b's `ShrineParts.jsx` went in lists/101 for the centre stage, `src/shrine/stage/`), every part a sealed item (`shared/shrine.js`; ENCRYPTION.md section 3); the old home (`HomeSection`, `routes/home.js`, `lib/homeContent.js`) gone. The public page waits for phase 11. |
| Home day bundle, drawer | adapt | 5 | `server/engine/day.js`, `routes/home.js`, `days`, `drawers` | Per space and per person (decision 9). Done in 5c: `days(space_id, user_id, day)` and `drawers(space_id, user_id, day)`, app-written and the same for everyone, in each person's own day and zone; the little drawer is back on the Me tab (5b's shrine had left it out); its sticker joins the plain sticker book until phase 8. 5d: both keep the day only (no time of day) and are deleted after 7 days; the drawer's sticker joins the book by compare-and-swap. |
| Memories (saved) | port | 5 | `memories` | An item pointing at the item it saves. Done in 5a for the chat: `memory { parent }` items; the `memories` table is dropped. |
| Stats | new | 5 | — | Section 7. Done in 5c: counted on the phone (`ilov3u-core` `stats`), a "this week / all time" page and the Stats widget. |
| Distance | new | 5 | — | Section 7. Done in 5c: `distance` items, sealed locations, "about N km" on the meet card. |
| Songs | adapt | 5 | `lib/songs.js`, `routes/songs.js` | Links only (section 5); the cover lookup moves to the phone. Done in 5a for the chat's song cards (`shared/songLinks.js`, `src/lib/songCard.js`). Done in 5b: the shrine's songs are `song` items; MusicKit through the app (`MusicPlugin.swift`, `Ilov3uKit/MusicBridge.swift`); the home player, uploads, `lib/songs.js`, `routes/songs.js` and the `songs` table gone. |
| Uploads | rebuild | 4 | `lib/blob.js`, `lib/media.js`, `routes/uploads.js` | Encrypted media in Supabase Storage under `spaces/<id>/`, through signed URLs. Done in 4b: `media` items sealed on the phone in 64 KiB chunks, thumbnails as their own objects, one storage adapter (`lib/storage.js`: local disk, Supabase), `routes/media.js`, `media_objects`; the legacy files and routes are gone (docs/phase-4.md). |
| Realtime | adapt | 2 | `lib/realtime.js`, `src/lib/chat.js` | Channel `space:<id>`, subscribe and presence only. Done in 5a: one connection for the whole app (`src/lib/live.js`, `src/lib/appLive.js`): `sync` wakes the chat, cards, widgets and shrine; `typing`, `look`, `space`, play together's `duo`, `here` and `live`. |
| Push (APNs, web push, planner) | adapt | 2–3 | `server/push/*`, `routes/push.js` | Per device; the receiver's quiet hours; in-house APNs sender; no plain words. |
| Solo and duo games | see section 3 | 7 | `src/world/play/*`, `shared/duo`, `lib/duo.js` | Space ids, seats, match expiry; typed text E2E. |
| Quizzes | port | 7 | `src/world/play/quizzes`, `lib/quizzes.js` | Commercial-licence photos only (0e); answers per space. Done in 7b as a made game (`shared/duo/quizzes.js`): the questions, choices and both sets of answers are sealed `play` items, the server compares HMAC tags only; the plain quizzes, their routes and the stock photos are gone (migration 0007). |
| Doodle studio, gallery, sketchbook | port | 7 | `src/world/play/Doodle*`, `MiniSketchbook.jsx` | Drawings become E2E media items; they can be pinned to the shrine. Done in 5b for the gallery: a kept doodle is a `pin` item (`type: drawing`, `board: false` until pinned), its notes `comment` items, its reaction a `reaction` item (`src/world/play/gallery/useArtworks.js`); the plain artwork routes and tables gone. The studio itself is phase 7's. |
| Stickers, luck and play rewards | adapt | 8 | `lib/playRewards.js`, `lib/gamesLuck.js`, `content/luck.js`, `routes/play.js` | Rewards earned on the server, not claimed by the phone (section 6). The economy is checked against free and paid. |
| Companion engine | port | 9 | `src/world/companions` | Front-facing chibis only, on the existing engine. |
| Mascot | adapt | 9 | `src/world/mascot`, `content/mascotLetter.js` | The chibi gives it a voice; neutral lines until then. |
| Face ID lock, badge, shortcuts | port | 5 | `src/lib/native.js` | The badge comes from local unread counts. Done in 5a: the core's `badge(day)`, set by the app and the service extension; the chat lock is Face ID (or the passcode), with no passphrase. |
| Icon picker | adapt | 6 | `Assets.xcassets` | Real icons in the art pass. |
| Signed OTA updates | port (done in 0c) | 6 | `shared/appBundleSignature.js`, `scripts/*app-bundle*` | The owner makes the signing key before TestFlight. |
| CardLab | keep (dev tool) | — | `ios/CardLab` | Samples stay made-up. |
| Web push, PWA | keep, dormant | 11 | `push/webpush.js`, `src/lib/pwa.js` | A web device is a core device (wasm). |
| Birthday takeover | drop | — | — | Birthdays and anniversaries become encrypted items. 5d: a birthday is a field of the sealed `profile` item, greeted on the phone; the `birthdays` and `public_profile` settings, the server's greeting and the birthday-only sticker are gone. |
| Feeds, events, AI writer, cosplay, atelier, merch, Scriptable widget, sideload install, third-party characters, paint-mixing library | dropped in phase 0 | — | — | — |

## 2. Data

Every kept table gets `space_id`. An author or owner `user_id` replaces the role text. Where a
column says "items", the row becomes an encrypted item (ENCRYPTION.md section 3): the server keeps
only the id, author, time, size and "visible at", and everything else goes inside the ciphertext.

| Source table | ilov3u | Plain on the server | E2E |
|---|---|---|---|
| `credentials`, `unlock_attempts` | dropped | — | — |
| `settings` | split | Quiet hours go to `users`; app config to env | "Together since", next meeting; the home's words and photos (`home_content`, now shrine items) and the shared look (`chat_look`) are dropped in 5b |
| `person_state` | items (status) and `users` | Time zone | Status, personal preferences; the pinned doodles (`prefs.pins`) are `pin` items since 5b. Dropped in 5c (migration 0004) |
| `moods` | items | — | Mood, energy, note. Dropped in 5c (migration 0004) |
| `days` | `days(space_id, user_id, day)` | The app-written bundle | — (done in 5c; 7 days, day only, 5d) |
| `drawers` | `drawers(space_id, user_id, day)` | The reward | — (done in 5c; 7 days, day only, 5d) |
| `songs` | items (`song`; dropped in 5b) | — | Link, title, artist, cover, preview |
| `letters` | items, with "visible at" | Unlock time | Title, body, kind, reaction |
| `love_notes` | items, with "visible at" | Send time, push result | Title, body, link, reaction |
| `jar_notes` | items in a jar (`jar = owner user_id`) | Release time | Text, feelings |
| `artworks`, `artwork_notes` | items (`pin` drawings, `comment`; dropped in 5b) | — | Picture, caption, reaction, notes |
| `chat_messages`, `chat_reactions` | items (dropped in 5a) | View-once flag and opening | Everything else |
| `chat_reads` | dropped (5a) | — | Read receipts over MLS (`read` items) |
| `chat_prefs` | each person's `look` item (5b; `/me/looks` in 5a; dropped in 5b) | — | Theme, bubbles, typing, font, sound, wallpaper photo, colours |
| `chat_stickers` | items (media; dropped in 5a) | — | Sticker image, label |
| `memories` | items (dropped in 5a) | — | The saved copy |
| `duo_matches` | `duo_matches(space_id, …)` plus `expires_at` | Moves and state (ENCRYPTION.md decision 11) | Typed words, drawings, names |
| `planned_pushes` | `planned_pushes(space_id, user_id, …)` | App-written surprise pushes | — |
| `push_subscriptions` | keyed by `device_id` (web, phase 11) | Endpoint, keys | — |
| `app_devices`, `device_keys` | `devices`, `extension_keys` (ACCOUNTS.md) | — | — |

Done in 4a: `letters`, `love_notes` and `jar_notes` are gone. Their reactions and "opened" marks
are child items (`reaction {parent, reaction}`, `opened {parent}`) with no push of their own.
Deleting a parent deletes its children from both phones and the server.

**`kv` documents become real tables, or go:**
- `chat:presence:*`, `chat:typing:*`, `duo:here:*`: go. Ably presence and server-published typing
  replace them. Done in 5a (migration 0002; play together's "here" is in the server's memory).
- The chat-key identity and migration documents go, replaced by MLS. Done in 5a.
- `duo:<slot>:<game>:<to>` (push dedup): goes, into `duo_matches.notified`.
- `games-luck:*`, `play:played:*`: become `game_progress(space_id, user_id, game, data)`.
- `notejar:state`, `notejar:pull:*`, `notejar:reminded:*`, `notejar:announce:last`: become
  `jars(space_id, owner_id, announced_at, reminded_at)` and `jar_pulls(space_id, item_id,
  pulled_at, created_at)` (done in 4a; ENCRYPTION.md section 7 lists what they show).
- `quiz:item:*`: was to become `quiz_items` (a shared stock-photo cache). Gone instead in 7b: the
  quizzes are sealed and have no stock photos; migration 0007 deletes every `quiz:*` row.
- `daily_feeling:<day>`: becomes items (moods). Done in 5c: deleted by migration 0004, with the
  `address_overrides`, `together_since` and `next_meeting` settings.
- `app_bundle_signatures`: becomes `app_bundles(version, signature, created_at)`.

**New tables:** in ACCOUNTS.md section 4 (accounts) and ENCRYPTION.md section 2 (MLS, items, backups,
vaults); `game_stats` (section 3); and `entitlements` (phase 8).

## 3. Games

Each game is classified as solo, competitive, team, or fun ("somewhere between" style). Copycat risk
refers to App Store guideline 4.3 and others' trade dress.

**Popularity:** `game_stats(game, plays, week)` counts plays across all spaces, with no space id.
**"Similar games":** shared tags, ordered by popularity.

**Tags:** `calm`, `quick`, `words`, `drawing`, `memory`, `logic`, `reflex`, `luck`, `creative`,
`live` (both of you at once), `async` (in turns).

| Game | Class | Two-player idea | Tags | Copycat risk; how to make it ours |
|---|---|---|---|---|
| bouquet maker | fun | Make a bouquet for your partner; it arrives as a gift card | creative, calm | low |
| colour by number | solo | — | calm, creative | low |
| kaleidoscope | solo | — | creative, calm | low |
| colour club (palette) | fun | One mixes a colour; the other matches it by eye | creative | low (own mixer since 0a). Done in 7b |
| paper doll | fun | Dress your partner's doll and send the look | creative | low; wardrobe redone in step 9. Done in 7b ("dress them up") |
| charm grid | solo | — | logic | low (Latin-square puzzles are generic) |
| herb sequence | competitive | Take turns adding one note to a shared sequence | memory, async | low; avoid the "Simon" name, colours and pads |
| lantern corridor | solo | — | logic | low |
| memory drawer | competitive | Classic pairs, taking turns | memory, async | low |
| odd jar | competitive | The same puzzle, live race, best of 5 | quick, live | low |
| picture stitch | solo | — | logic, calm | low (nonograms are generic) |
| secret word | competitive | Each sets a word for the other; it's sealed, so the answer never comes from the server | words, async | **high (Wordle).** No green and yellow squares, no daily global word, any length 4–7, our own reveal style. Done in 7b: a plant per guess (flowers and seeds, counted) and the bee's one pinned place; no grid, no keyboard colours |
| shy shade | competitive | The same swatches, live race | quick, live | low |
| three in a row | competitive | Folded into four in a row as a quick mode | quick | low |
| boop the cats | competitive | Same field, live, most boops wins | reflex, live | low (generic whack-a-mole) |
| paper-crane flight | drop | (Ghost runs would still be Flappy) | reflex | **high (Flappy Bird clones).** Dropped in 7a (decision 2) |
| mochi tower | team | Stack one tower together, taking turns | reflex, async | medium; own physics and look |
| petal catch | solo | — | reflex, calm | low |
| rhythm tap | team | Each taps one lane of the same song | reflex, live | low; our own chiptunes |
| charm capsules | solo | — | luck | low; free only, odds shown |
| lilac cards | competitive | Higher-or-lower streak duel | luck, quick | low |
| teacup shuffle | fun | One sets the shuffle; the other follows it | luck, async | low. Done in 7b (sent, watched once) |
| fortune slip | solo | Plus "send this one to your partner" | luck, calm | low. Done in 7b ("a fortune for you") |
| wishing lanterns | solo | — | luck, calm | low |
| charm drop | competitive | Clears send a charm to your partner's jar | reflex | **high (Tetris trade dress).** A new core: 1–3-cell charms in a round jar, clearing by colour groups, no 10×20 well and no tetrominoes |
| charm ladder | team | One board, alternate moves to reach the crown together | logic, async | medium (2048 clones); the team play and the charm art make it ours |
| herb patch | solo | — | calm | medium (match-3 is crowded); own art and goals |
| us, in pieces | fun | Send your partner a photo as a slide puzzle (E2E) | calm, creative | low. Done in 7b: the photo and its caption sealed, cut on the phones |
| look twice | team | Each sees one picture; tap a difference together | live, memory | low |
| quizzes | fun | Guess each other's answers | words | low. Done in 7b, sealed, without photos |
| doodle post | fun | — | drawing, async | medium (Draw Something): our own word bank and scoring |
| folded monsters | fun | — | drawing, async | low (a public-domain parlour game) |
| four in a row | competitive | — | logic, async | low; not Connect Four's blue grid with red and yellow discs |
| hush | team | — | live | medium (The Mind): our own theme, hearts and levels |
| letter garden | competitive | — | words | low–medium (Boggle): garden plots, not dice |
| meet in the middle | team | — | words | low |
| one in common | competitive | — | quick, live | **high (Dobble).** A different card count and shape (order 5: 31 cards, 6 pictures), our own art, not round cards |
| paper boats | competitive | — | logic, async | low (no "Battleship" name or look) |
| somewhere between | fun | — | words | **high (Wavelength).** No half-dial: a path between two places, our own scoring |
| whisper grid | team | — | words | **high (Codenames Duet).** A 4×6 garden, different counts and turn limits, no key-card look. Done in 7b: pairs and weeds on disjoint keys, a one-word whisper for a pair, two cards planted at once, dew instead of turns (docs/phase-7.md) |

**The 10 duo games' gaps (phase 7):**
- **No expiry.** Add `expires_at` (decision 8): a nudge after 3 days with no moves, and the match
  expires at day 7. One live match per game per space.
- **Text and drawings aren't moderated.** In an E2E space they're reportable through the report flow
  (ACCOUNTS.md section 6). Guesses keep the profanity list.
- **The server referees the moves** (ENCRYPTION.md decision 11).

**As built in phase 7a:**
- **Matches** (`duo_matches`): one live match per game per space (a unique index), a "your move"
  nudge on day 3 with no move and expiry on day 7 (the hourly sweep; expired and abandoned matches
  count for nothing). Every turn push says only "your move". Live games' "here" goes over the one
  live connection.
- **Refereeing:** the server checks every move and keeps the board. Typed words and drawings are
  sealed `play` items the moves point to (ENCRYPTION.md section 7 lists what it sees per game).
- **Progress** (`game_progress(space_id, user_id, game, data)`) replaces the `kv` rows: finished
  counts, bests per space (only within each game's checked range, `shared/games/catalogue.js`),
  and the values a reward counts. Stickers come from the server when a game or a match finishes;
  no route takes a sticker id.
- **Popularity** (`game_stats(game, plays, week)`, no space id) counts finished games and matches;
  the hub's "more like …" row is the games sharing a tag, most played first.
- **Ported:** the ten duo games, with their typed and drawn parts sealed. The copycat redesigns
  (decision 2) wait for the next steps; crane flight is gone. The secret word is set by the
  partner, refereed from tags, and its answer never reaches the guesser's phone.
- **Free (decision 3):** every game in full. The extra modes (the little pond, the 5×5 garden, one
  in common's trial), skins and history past 30 days are counted in `shared/limits.js`
  (`countGame`), never gated.
- **Stats:** games and wins on the stats screen are counted on the phone from each finished
  match's outcome (`GET /me/duo/results`).
- **Gone:** the `duo:*`, `games-luck:*`, `play:played:*` and secret word `kv` rows (migration
  0006_games) and the old routes (`/me/play`, `/me/stickers`, `/me/games/luck/best`, the secret
  word's `PUT /play`), which answer 404.

**As built in phase 7b** (docs/phase-7.md "7b"):
- **Made for each other:** a bouquet for you, dress them up, a fortune for you, colour club, us in
  pieces, teacup shuffle and quizzes. One makes, the other opens or plays, both see the result.
  Everything made is a sealed `play` item the match points to; the server keeps only what it
  referees (a colour's drops, the tiles' order, the cups and swaps, the quiz's answer tags until
  compared). The receiver hears only "something new ♡"; an unopened gift is abandoned at day 7.
  Stickers come from finished matches only.
- **Redesigns (decision 2):** the secret word (4 to 7 letters, plants and the bee) and whisper grid
  (a 4×6 garden of pairs). One in common, somewhere between and charm drop's core come in 7c/7d.
- **Free (decision 3):** teacup shuffle's brisk and quick paces and us in pieces' 5×5 are counted
  in `shared/limits.js`, never gated.
- **Gone:** the plain quizzes (`quiz:*` rows, `/me/quizzes`), the slide puzzle's photo list and
  captions (`games.pastime.slidePhotos`, `/me/games/pastime/*`), the stock photo hosts, the secret
  word's 5-letter plays and the 5×5 whisper grid matches (migration 0007_made_games).

## 4. Free and paid

Generous free, paid customisation (decision 3).

| Area | Free | Paid |
|---|---|---|
| Shrine | Names, one hero photo in 3 frames, 12 pins, one song, 3 backgrounds, the bio, reactions and change notices | Every frame and background, animations, fonts and colours, unlimited pins, a playlist, decoration packs |
| Chat looks | 4 themes, bubbles, the 7 signals plus 3 named ones | Full theme editor, wallpapers from your photos, fonts, sounds, unlimited signals with art and sounds |
| Games | Every game | Piece and board skins, extra modes, history beyond 30 days |
| Letters and jars | Unlimited notes and letters, 3 locked letters at a time, 30 jar notes, 2 papers | Every paper and wax seal, unlimited locked letters and jar notes, jar skins |
| Widgets | Every widget, default looks | Widget themes, your own photos |
| Storage | 1 GB per space | 20 GB per space (decision 4) |
| Stats and distance | Free | — |

The letters-and-jars limits are counted in one place since 4a (`shared/limits.js`), and nothing is
gated by them until phase 8. The shrine's and the chat looks' are counted there too since 5b
(`SHRINE_LIMITS`/`countShrine`: 12 pins, one song, 3 frames, 3 backgrounds; `LOOK_LIMITS`/`countLook`:
lilac, white, cream and dark, every bubble, the classic font and the soft pop), shown as counts and
"✦ paid" tags, never enforced. Storage is counted there too since 4c: the bytes each space stores,
summed from its `media_objects` rows (`STORAGE_LIMITS`, `countStorage`, `GET /media/usage`),
beside `LIMITS_ON` and likewise not gated.

## 5. Music

- **Links:**
  - Apple Music, Spotify and YouTube links become cards. The phone fetches their previews, so the
    server never learns the song.
  - The song lives inside an encrypted item.
- **Apple Music through MusicKit:**
  - search, artwork and 30-second previews for everyone;
  - full playback for Apple Music subscribers, inside the app.
- **Spotify and YouTube** open their own apps. Their SDKs need extra approvals and the right
  accounts.
- **What plays where:**
  - the shrine's song (preview or full);
  - a chat song card (preview, then open). Done in 5a: Apple Music (the iTunes lookup), Spotify,
    YouTube and SoundCloud (their oEmbed) are fetched by the phone; the item holds only the link.
    MusicKit's full playback is still to come;
  - the home player goes.
- **Done in 5b.** Songs are `song` items (the shrine) and links in chat cards; both play through one
  player on the phone (`src/shared/music/MusicRoom.jsx`): the whole song through MusicKit for an
  Apple Music subscriber, else the 30-second preview from the phone's lookup, else the song opens in
  its own app. MusicKit search and artwork come through the app's `Music` plugin
  (`ios/App/App/MusicPlugin.swift`; its catalogue calls behind `Ilov3uKit/MusicBridge.swift`,
  tested with a stubbed catalogue). The home player, uploads (`kind: upload`), `lib/songs.js`,
  `routes/songs.js` and the `songs` table are gone. The owner's step: turn on the MusicKit app
  service for the app's identifier in the Apple Developer account (no key is needed for MusicKit on
  the phone).
- **Uploads are dropped.** The upload code and `kind: upload` go. Hosting copyrighted files would
  need a copyright agent and takedowns, even encrypted.

## 6. Source bugs to fix

| Bug | Where | Phase | Fix |
|---|---|---|---|
| The Ably token can publish | `server/lib/realtime.js:21` | 2 | Subscribe and presence only; the server publishes |
| Media signatures never expire | `server/lib/mediaLinks.js:8-27` | 2, then 4 | 5-minute signed storage URLs, members only (done in 4b: `lib/storage.js`, `routes/media.js`) |
| The cron check is a plain string comparison | `server/routes/jobs.js:23` | 2 | `timingSafeEqual`, behind a header check |
| No per-session revoke | `server/auth/session.js` | 2 | Sessions per device (ACCOUNTS.md section 2) |
| The chat cursor is `createdAt` only | `server/lib/chat.js:234` | 5 | Cursor on (`created_at`, `id`), or a per-space sequence number (done in 5a: the history pages by each item's `place` in this phone's store, a sequence number; tested across 500 messages with equal times) |
| The jar's `seen` arrays are unbounded | `server/lib/noteJar.js:25` | 4 | `jar_pulls` rows, and "seen" kept on the phone (done in 4a: one row per note, gone with it) |
| No match expiry | `server/lib/duo.js` | 7 | `expires_at`: a nudge at day 3 with no moves, expiry at day 7 (done in 7a: `sweepMatches` in the hourly sweep, tested on a fake clock) |
| Bests are reported by the phone | `lib/gamesLuck.js`, `routes/gamesPastime.js` | 7 | Kept per space only, with no global board; the server checks a range (done in 7a: `game_progress`, each field's range in `shared/games/catalogue.js`; `/me/games/luck/best` answers 404) |
| The sticker route accepts any id | `server/routes/play.js:13,26` | 7–8 | The server grants rewards from a finished game or match (done in 7a: `routes/play.js` is gone, `POST /me/stickers` answers 404) |
| The secret word's answer reaches the phone | `lib/secretWord.js` | 7 | The partner sets the word (section 3) (done in 7a: refereed from tags, the answer never reaches the guesser's phone) |

## 7. Stats, distance and the shrine

**Stats** (counts only, worked out on the phones from the space's items):
- messages and signals each of you sent, by signal;
- letters, notes and jar notes;
- days together, and a streak of days you both showed up;
- games played, and wins each in competitive games.

It shows as a "this week / all time" page and an optional widget. There are no charts of words and
no server analytics.

**Distance** (opt-in, E2E):
- Each person turns it on separately. The distance shows only when both have.
- iOS approximate location, "when in use" only: refreshed when the app opens, never in the
  background.
- Each update is an encrypted location item: the server keeps only the latest per device and
  deletes it after 24 h, and it's never backed up (ENCRYPTION.md section 3).
- It shows as a rounded distance ("about 120 km"), next to the meet countdown. There's no map
  (decision 6).
- Turning it off deletes your items.
- Phase 6 checks the App Store privacy label for location that we can't read.

**The shrine** (owner rules, phase 5):
- names up top;
- a hero photo in frames we design, which partners swap;
- a pinboard, music and a background;
- a bio below;
- cute animations.

Partners decorate it for each other: each change posts a notice, gets reactions, and can be shared
as an image only. It's built from the source parts in `src/shrine` and the home page. It stays
private by default (ENCRYPTION.md decision 10). The free and paid split is in section 4.

**Done in 5b:** the shrine is the app's home (`/world`), on sealed items (ENCRYPTION.md section 3):
8 frames, 8 backgrounds, 4 fonts, 5 colours and 4 animations (with the reduced-motion and "little
motion" settings honoured), a pinboard of photos, notes, songs, memories and doodles with comments,
the song and a playlist, the bio, and "lately on the shrine" with reactions. Sharing makes a picture
on the phone, with no location or other metadata in it. The source's public-page routes
(`/api/public/profile`, `/api/public/view`, `/api/me/public-preview`, "its 3 routes" in 0e) aren't
built: nothing of the shrine is public until phase 11.

**Done in 5c:**
- **Stats:** `ilov3u-core` `stats(today, offset)` counts from the items on the phone:
  - messages and signals each person sent, by signal;
  - letters, notes and jar notes;
  - days together (from day 1);
  - the streak of days both sent something, which a missed day ends;
  - games and wins (empty until phase 7).

  "This week" runs Monday to Sunday on the phone's own calendar. It's the Me tab's "our stats" page
  and the Stats widget (small, medium and Lock Screen; neutral while notifications are locked). No
  server route, table or job counts anything, and no server code is keyed to an item type.
- **Distance:**
  - Each person's `distance` item turns it on.
  - The core shares a location only while both are on. The location is rounded to 0.01°, sealed as
    `loc-<device>`, the latest per device, and deleted after 24 hours. It's never backed up. Turning
    distance off deletes it everywhere (ENCRYPTION.md section 3).
  - Location is read by `LocationPlugin`: reduced accuracy, "when in use", on opening the app.
  - It shows as "about N km" (rounded to 10 under 100 km and to 50 above), "close by" under 5 km,
    or miles in the US, the UK and the other mile regions. There is no map.

## 8. QC's "Phase 2 readiness"

| QC item | Answer | Phase |
|---|---|---|
| 1. Every key is global | Rewrite 0000 with `space_id`; a scoped-db helper and a test (ACCOUNTS.md section 4) | 2 |
| 2. Role literals everywhere (214 lines) | `shared/people.js` (`me`, `partner`, seats), then one area at a time | 2 |
| 3. Hard-coded realtime channels | The token response names `space:<id>` | 2 |
| 4. Couple settings in env | Time zone and quiet hours go to `users`; dates become E2E items | 2 and 5 |
| 5. Uploads not scoped | `spaces/<id>/…`, membership-checked signed URLs | 2 and 4 |
| 6. Client stores not scoped | Named per user, wiped on sign-out and leave | 2 |
| 7. Partner B's admin powers | Dropped, or symmetric | 2 |

## 9. Dependencies and risks

**Order:** 2 → 3 → 4 → 5. Then:
- 6 needs 2–5 and the owner's keys;
- 7 needs 3 (typed text E2E) and ENCRYPTION.md decision 11;
- 8 needs 2 (entitlements) and the free/paid list;
- 9 needs only the engine;
- 10 needs 6 and 8;
- 11 needs the wasm core.

**The riskiest parts:**
1. **Phase 3:** OpenMLS inside the notification extension's memory (ENCRYPTION.md section 12).
2. **Phase 4:** moving widgets and cards onto encrypted items without rewriting them. The reuse rule
   meets the E2E rule here.
3. **Phase 7:** redesigning the copycat games enough for 4.3, and splitting server refereeing from
   encrypted text.
4. **Phase 5:** the paid shrine's scope can grow; hold it to section 4.
5. **Phase 6:** App Review (sign-in, reports, rating, encryption export), and the owner's credential
   steps.
6. **Hosting:** Supabase's 1 GB and project pausing; storage costs past the free tier.
