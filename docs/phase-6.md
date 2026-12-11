# Phase 6: ready for production

## 6d: the phase 6 QC fixes

The QC (PASS WITH FIXES) found ten things; each is fixed below with a test that fails without it.

### F1: an external join removes only the joiner's own old leaf

A device rejoining by external commit (self-heal) may remove at most one leaf, and only its own: the
same account, the same device id and the same signature key (`ilov3u-mls` `check_removal`,
`Refusal::ExternalRemoval`). `Member` carries `device_key`, and the core's "same device" (the
partner's notes, the away list) compares it (`Member::same_device`, `KnownDevice`). So whoever holds
an account key can't swap one of its devices for a key of their own without a "device joined" note.
OpenMLS can't be made to build such a commit, so the test hands the receivers' own check a forged
joiner (`check_external_join`, test-hooks only). Test: `scenarios.rs`
`an_external_join_with_a_new_key_under_an_existing_device_id_is_refused`.

### F2: production's settings

`check:production` passes only with every setting (docs/deploy.md, "Every setting, by name"). The
server won't start in production without `CRON_SECRET`, the moderation key (equal to the app's pin)
or the Apple revoke key, and logs a warning by name for the rest. Tests: `test-startup.mjs` (each
variable: the refusal, the warning, the check).

### F3: no address from a message reaches the page

- **Stickers:** `sticker.builtin` is one of the app's own stickers (`shared/stickers.js`, its id or
  bundled path), on both ends: the sender refuses anything else, and the receiver shows an empty box
  ("a sticker that can't be shown").
- **The other sealed fields:** a song must parse as a known song link; a picture's source is a
  media reference, a bundled path, `data:image/` or `blob:` (`pageSafeSrc`); a GIF is
  `static.klipy.com` only (6c).
- **The page's policy:** `index.html` carries a Content-Security-Policy filled at build
  (`shared/contentPolicy.js`): pictures and sound from the app itself, `data:`, `blob:`, the media
  scheme, the API, `static.klipy.com`, the music services' cover hosts (and Apple's preview host
  for sound) and Openverse's thumbnails (the quiz photo picker, before a photo is copied in).
- Tests: `test-sealed-urls.mjs`, `test-chat-items.mjs`; the two-Simulator run's 52.

### F4: a forced rejoin still shows who joined

Before a heal deletes its copy of the group, the core keeps the member list; after the rejoin it
notes each device that joined or was removed meanwhile. Test: `e2e.rs`
`a_device_added_while_the_partner_is_forced_to_rejoin_still_shows_as_joined`.

### F5: the moderation key is pinned

`BRAND.moderation.publicKey` in `shared/brand.js`. The app seals reports only to it and says
"reporting is paused" if the server offers another; production refuses a different
`MODERATION_PUBLIC_KEY`; a signed archive waits for the pin. Tests: `test-report-key.mjs`,
`test-startup.mjs`, `test-ios-guard.mjs`.

### F6: deleting an Apple account takes Apple's sign-in

An account with an Apple identity confirms deletion only by signing in with Apple again
(`apple_reauth_required` for a passkey), so Apple's access is always revoked. The delete screen
offers the passkey only to accounts without Apple. Test: `test-accounts.mjs`.

### F7: the moderator's reach

The moderator role reads only the sealed items a report names. The laptop gets a report's files from
`POST /api/admin/reports/<id>/files` (the ops key), which answers 5-minute links; the storage's
service-role key stays on Railway. Tests: `scripts/pg/test-moderator-policy.mjs` (real Postgres),
`test-migrations-fold.mjs`, `test-report-moderation.mjs`; the two-Simulator run's 53.

### F8: closed reports go after 2 years

`node close.mjs <report id>` (`POST /api/admin/reports/<id>/close`) records `closed_at` (migration
`0005_report_closed_at`). The daily job deletes each report closed more than 2 years ago, with its
files' rows and stored files, unless a legal hold names it. Test: `test-report-moderation.mjs`.

### F9: App Privacy and reports (optional disclosure)

The owner's call: the manifest stays as it is. What a report sends meets each of Apple's
optional-disclosure criteria (App Privacy Details, "Optional disclosure"; all four must hold):

| Apple's criterion | Where the report meets it |
|---|---|
| Not used for tracking: not linked with third-party data for advertising or advertising measurement, nor shared with a data broker | Only the owner's laptop opens a report (sealed to the pinned moderation key, F5). It goes to no one else; the new-report alert carries only the reason and a count. `NSPrivacyTracking` is false, with no tracking domains |
| Not used for third-party advertising, the developer's advertising or marketing, or Other Purposes | Used only to review the report and act on it, and deleted 2 years after it's closed (F8; the privacy policy's reports section) |
| Collected only in infrequent cases, not part of the app's primary functionality, and optional for the user | Reporting is a safety tool, reached only by choice: Me → account → report something (also under space), or the leave sheet's "Report something first". Nothing is ever sent automatically |
| Provided by the user in the app's interface; clear what is collected; the user's name or account name prominently displayed in the submission form alongside the other data; the user affirmatively chooses to provide it each time | The report screen's "what's sent" list (`reportSummary`, above the send button): "you, as the person reporting (*your name*): your account goes with it", who is reported, the reason, the picked items and the note. Nothing is pre-picked, sending needs a reason, and each report is its own tap (`test-report-items.mjs`) |

### F10: the away list

The server refuses an `away` id for a device it has seen in the last 28 days
(`away_recently_seen`). Test: `test-delivery.mjs`.

### Nits and the 6c leftovers

- The stale lines in this file (GIFs, planned pushes, the boot check) are marked 6c/6d.
  One replica (`"numReplicas": 1`; since setup 2g a setting on the Railway service, docs/deploy.md
  step 7).
- **The daily push lines:** 30 lines of at most 60 characters (`server/content/pushLines.js`),
  English, with no wellness advice and nothing suggestive. Each day's bundle carries three, picked
  by the day (`engine/day.js`, `DAY_VERSION` 2). Tests: `test-push-lines.mjs`,
  `test-planned-pushes.mjs`; the two-Simulator run's 54.
- **The pages:** the owner's v2 policy and terms (the GIF sentence, the "Me → Account → …" menu
  paths), byte for byte; their hashes are in `test-pages.mjs`.

### Guideline 2.5.19, with 2.5.2 and DPLA 3.3.1(B)

2.5.19 (16 October 2026): "Don't include any hidden, dormant, or undocumented features in your app;
your app's functionality should be clear to end users and App Review." Walked through the build:

- **Development screens aren't in it.** The labs (sheets, keys, sticker, companions, games, quiz
  entries) and the "(development)" sign-in and confirm buttons sit behind `import.meta.env.DEV`. A
  production build drops them: no lab chunk and no "(development)" text in `dist/` (checked at this
  head). No game is `devOnly`, so the store build shows every game it carries.
- **Nothing is switched on after review.** Each server setting that turns a feature on is set before
  the first upload (deploy.md step 12: `check:production` passing, `KLIPY_APP_KEY` set, the
  moderation key pinned). `GIF_PRIVATE_MODE` changes only where a GIF's picture comes from (KLIPY or
  a sealed copy): same screens, same function. See Unresolved.
- **Over-the-air updates carry fixes and content only (2.5.2).** DPLA 3.3.1(B) allows downloaded
  interpreted code only if it doesn't change the app's primary purpose, doesn't make a store for
  other code, and doesn't bypass signing, the sandbox or other security features. Ours are web files
  run by WebKit (anything native needs a store build, and `minBuild` holds a bundle back from older
  builds), signed on the signing Mac with `--purpose fix` or `--purpose content` (anything else is
  refused), and checked file by file on the phone (6b). Updates are off at launch (`APP_UPDATES`).
- **Region and content.** Distance off in South Korea's storefront is told to App Review in the
  notes (deploy.md step 12), and the person sees "distance isn't available in your region". The
  day's bundle (questions, push lines) is content the app already knows how to show:
  `DAY_VERSION` rejects anything newer.

## 6c: the last code before deploy

### Distance in South Korea

Distance is off where the App Store storefront is South Korea's (`KOR`): StoreKit's
`Storefront.current` when the app opens and `Storefront.updates` after that
(`ios/App/App/RegionPlugin.swift`, "AppRegion"; the rule is Ilov3uKit's `DistanceRegion`, and
`RegionGate` keeps the last storefront known on the phone). There:
- no switch, and no location prompt: the meet card says "distance isn't available in your region",
  and `LocationPlugin` refuses `request` and `current` with `region` before it touches Core Location;
- this person's `distance` item says off, `{ on: false, setAt, unavailable: "region" }`, and their
  location items are deleted (the core's `forgetLocations`, every phone of theirs);
- the partner's phone reads that item and says "distance isn't available in your partner's region".
When the storefront is elsewhere again, the item goes back to a plain "off". The storefront is the
App Store account's country, so the check never needs a location. Tests: `DistanceRegionTests`
(XCTest), `scripts/test-distance-region.mjs`.

### GIFs from KLIPY

KLIPY in direct mode, ads never on:
- `POST /api/me/gifs` is gone. `GET /api/me/klipy` gives a signed-in phone KLIPY's app key
  (`KLIPY_APP_KEY`) and whether private mode is on (`GIF_PRIVATE_MODE`, off).
- The phone searches `api.klipy.com` itself (natively, so no CORS): `content_filter=low` (KLIPY's
  levels follow Tenor's; low is up to PG-13) and `rating=pg-13`, 24 a page, never a `customer_id`.
  It keeps only GIFs on `static.klipy.com`.
- The picker's box says "Search KLIPY", a line under it says "GIFs come from KLIPY, which sees your
  device's network address", and "Powered by KLIPY" sits under the grid (and in Art & credits).
- The sealed message holds `{ slug, url, mime, still?, width, height, alt }`. The partner's phone
  loads it from KLIPY (no referrer). A GIF naming any other host shows an empty GIF box.
- Private mode keeps 5d's path, for when KLIPY agrees in writing: the sender's phone fetches the GIF
  and seals it as the message's own file, so the partner's phone never contacts KLIPY.
- Development and the tests: with no key, `{ fixture: true }`, and the picker asks
  `POST /api/me/klipy/fixture` (`scripts/fixtures/klipy-search.json`, KLIPY's shape, our own drawn
  GIFs as `data:` URLs). Never in production, and never by an app that talks to `ilov3u.love`.

Tests: `test-gifs.mjs` (the 404, the key route, the client), `test-gifs-dev.mjs` (the fixture),
`test-gif-sealed.mjs` (both message shapes), FlowUITests `testSendGif` (the attribution).

### The website's pages

`/privacy`, `/terms` and `/support` are served by the server (`server/pages.js`). The privacy policy
and terms are the owner's files byte for byte (sha256 `2640739e…5bdfe` and `ad7e3857…eae0c`, as
sent), published by rule: no draft notes, "(DRAFT)" or sources section, and the UK age-check
paragraph dropped. Their placeholders fill from seven `LEGAL_*` variables at deploy
(docs/deploy.md, step 11); `check:production` asks for them, and a production server missing one
answers 503 "not published yet" rather than show a placeholder. Plain HTML: no script, no cookie,
nothing from elsewhere; `default-src 'none'`. In the app: the sign-in screen links the Terms of Use
and the Privacy Policy, and Me → account → Help & contact opens `/support`, in Safari. Tests:
`test-pages.mjs`.

### Planned surprise pushes

The server's 30-second timer sends each due planned push (`sendDuePlannedPushes`): claimed once,
checked again (still in the space, still wanted), and moved past the person's quiet hours if they
started since it was planned. The daily job plans today and tomorrow for each person, in their own
zone, so the Americas' next day is planned before it starts. Test: `test-planned-pushes.mjs` (a fake
clock over 48 hours, three zones, quiet hours changed after planning).

### The Me tab

"your saves", "the merch shelf", "see your page like friends do" and the "your page" group (what
friends can see, how the app talks about you) are gone, with their screens, routes and anchors, and
the website shell's matching links. Test: `test-me-rows.mjs` (every row goes to a screen that
exists; fails on the old tab).

### Away devices

A device with no leaf update for 30 days is taken out by any member's next commit, of either
account, and rejoins as itself when it opens (ENCRYPTION.md section 12, risk 4). The device list
says "removed after 30 days away". This closes 6b's "a leaf that runs out".

### The two-simulator run

`ILOV3U_FLOW_FINAL=1 node scripts/ios-flow.mjs` passes all 22 steps on the first run:
- **00, the privacy link at sign-in:** the sign-in screen's Privacy Policy link opens Safari on
  the policy's heading; the server served `GET /privacy` once.
- **49, a GIF each way:** each phone's picker shows "Search KLIPY", the network-address line and
  "Powered by KLIPY", asks `GET /me/klipy` once, searches the fixture, uploads no file; the other
  phone shows the GIF, from the message's own address, asking the server for nothing.
- **50, nothing plain:** 493 server log lines and every table hold none of 9 words (the GIFs'
  titles and slugs, the picture's bytes, KLIPY's address).
- **51, Help & contact:** Me → account → Help & contact opens Safari on `/support`'s heading; the
  server served `GET /support` once.

The other 16 are the usual sign-up, invite, join, safety code and partner card steps.

### Tests

- `npm test`: 754 pass, 0 fail; its leak check: 0 leaks (182 commits, the build).
- `npm run test:pg`: 3 pass.
- `npm run build`: 717 files, 0 leaks.
- `cargo test` (the core): 96 pass, 4 ignored; the wasm32 build; `cargo deny` ok.
- XCTest: Ilov3uKit 46 (with `DistanceRegionTests`), auth 13, cards 7, keychain 3.
- `test-ios-guard.mjs`: 11 pass.
- The unsigned Release archive (`ios-archive.mjs --unsigned`): "ready to upload, symbols included",
  0 leaks in the app and its 6 dSYMs, no home folder, 4 of 4 privacy manifests.
- The two-simulator run: 22 of 22.

### Unresolved

- **There are no surprise pushes to send yet.** Each day's bundle has `pushes: []`: the source app's
  content engine that wrote them wasn't ported. Sending works (tested), but nobody gets one until
  their words are written. Owner's call: write them, or leave the feature out.
- **KLIPY's PG-13.** KLIPY documents `content_filter` (off, low, medium, high), not `rating`. The
  phone sends `content_filter=low` and `rating=pg-13`; KLIPY should confirm that low is its PG-13.
- **The privacy policy's GIF sentence** says a GIF message holds "only the GIF's ID". It holds the
  GIF's KLIPY slug and address (and its size, still and title), sealed. The policy is the owner's
  file, kept byte for byte: please change the sentence, and its hash in `test-pages.mjs` with it.
- **The policy and terms say "Settings →"** in places; the app's words are "Me → account →".
- **`<backup retention period>`** is a placeholder in the privacy policy too: it fills from
  `LEGAL_BACKUP_RETENTION`.
- **KLIPY and advertising.** As the policy's own draft note says, until KLIPY confirms in writing,
  section 9's "we don't let any of these providers use your information for their own advertising"
  is shown as "Klipy's own privacy policy allows it to use search words for advertising. We've
  switched Klipy's ads off in ilov3u and asked Klipy not to." (`KLIPY_CONFIRMED_NO_ADS` in
  `server/pages.js`).
- **Sign-in shows links, not a checkbox:** "By signing in you agree to the Terms of Use. How your data
  is handled: Privacy Policy." Say if you want an "I agree" box.
- **The policy's draft notes, checked against the code:** the time zone and quiet hours are in the
  `users` table; typing goes over Ably and isn't stored; locations are shared only once both have
  distance on; the website sets no cookies and has no analytics.
- **A first launch in Korea, offline:** until StoreKit answers (`state()` waits up to 3 seconds),
  an unknown storefront allows distance; the switch only asks for location when tapped, and the
  answer is kept for the next launch.
- **The leak check and the privacy policy.** The policy names a country that is also on this Mac's
  identity-words list, as a jurisdiction (its data protection officer line, and a draft note that
  isn't published). `scripts/leak-allowlist.json` allows those two hits in
  `server/content/pages/privacy.md` only; anywhere else the word still fails the check.

## 6b: App Store compliance, the code side

### Export compliance

`ITSAppUsesNonExemptEncryption` is NO (`ios/App/App/Info.plist`): standard algorithms only (MLS,
X25519, Ed25519, AES-GCM, SHA-2, HKDF), and France off at launch. App Store Connect's answers are in
docs/deploy.md, Apple step 7.

### Privacy manifests

- **The app's** (`ios/App/App/PrivacyInfo.xcprivacy`). No tracking, no tracking domains. Collected,
  linked to the person, for App Functionality only: User ID (the account's and each device's ids),
  Device ID (push tokens, the update check's device id), Product Interaction (which features are
  used when: item kinds and times, drawers opened, games), Other Diagnostic Data (app and system
  versions per device, error counts in the logs) and Other Data Types (the time zone, quiet hours,
  the date the age question was answered). Search History is not linked (a GIF search's words go
  through the server to GIPHY and aren't kept; 6c: the phone sends them straight to KLIPY, with no
  customer id, and our server never sees them). No email, name, location, contacts or photos: what
  two people send each other is end-to-end encrypted, so it isn't collected.
- **Required-reason APIs, checked against the Swift sources, ours and the plugins':** UserDefaults
  (CA92.1 the app's own and two plugins' state; 1C8F.1 the App Group shared only with this app's
  extensions), file timestamps (C617.1: the media cache's oldest-out trim, sealed sizes, the
  updater's bundles), disk space (E174.1: the updater checks free space before writing a bundle)
  and, found in this pass, the active keyboards (54BD.1: `ChatPlugin`'s reaction field asks for the
  emoji keyboard when one is installed).
- **Ilov3uCore.framework's** (`core/apple/PrivacyInfo.xcprivacy`, copied into each framework by
  `build-xcframework.sh`). Nothing collected. The bundled SQLite calls `stat`/`fstat`/`lstat`
  (C617.1, its own database in the App Group) and `statfs`/`fstatfs` (it reads the volume's type for
  its locking; E174.1 is the nearest listed reason, see Unresolved).
- **Capacitor's own:** `Capacitor.framework` and `Cordova.framework` carry theirs (both slices);
  the archive check finds all four in the app.
- **No email (decision A2):** Sign in with Apple asks for the name only (`requestedScopes =
  [.fullName]`); the server keeps Apple's `sub` and nothing else from its token, and ignores Apple's
  email events; no table has an email column.

### The weekly leaf update

Each device updates its own leaf when it has read its inbox to the end, is in step, and 7 days
have passed since its leaf last changed, or its key package's lifetime ends within 7 days. Its own
commits count. Joins check every leaf's lifetime again (6a Unresolved 1). See ENCRYPTION.md section
2 and section 12, risk 3.

### Crash symbols

Release maps every path under the home folder to `/~` (`Base.xcconfig`; `scripts/ios-archive.mjs`
passes it to the Swift packages too), drops the debug info's Clang-module references and the Swift
modules' serialised search paths. The Rust core's C is mapped as well (`build-xcframework.sh`), and
it ships stripped. `ExportOptions.plist` uploads symbols again. `ios-archive.mjs` checks each dSYM
before an upload.

### Legal hold and the new-report alert

- **The hold** (ACCOUNTS.md section 6): moderation only, through the ops key. It pauses the day-7
  deletion and the account's last deletion step, and keeps the reported sealed items and files a
  year (`server/lib/holds.js`, `scripts/moderation/hold.mjs`).
- **The alert** (proposal, built): an ntfy topic in `REPORT_ALERT_URL`. One line per new report,
  the reason and the open count only, urgent for a minor's safety. No email, no names, no ids. The
  owner makes a random topic and subscribes in the ntfy app (docs/deploy.md, step 2). Without it,
  `fetch.mjs --open` is the way to look.

### App Review

- **The review invite:** an ordinary invite the demo account makes, extended to 14 days by the
  owner with the ops key (`review-invite.mjs`). It stays single use; the link's secret never leaves
  the laptop (docs/deploy.md, step 12).
- **The name after Sign in with Apple:** prefilled with the given name Apple shares, kept in memory
  only, and the step can be skipped.

### Age

Apple's Declared Age Range first, on iOS 26 (one gate, 18). Only its word goes up; what Apple
returned is dropped on the phone. Otherwise, as before, the birth year. The server keeps only the
date (ACCOUNTS.md section 8).

### Guideline 1.2: Sensitive Content Warnings

With the person's Sensitive Content Warnings (or Communication Safety) on, the partner's photos and
videos are analysed on the phone (SensitiveContentAnalysis) and a sensitive one shows blurred with
"may be sensitive · tap to view"; a tap shows the message's photos. Off, nothing is analysed. Their
own photos are never analysed. The entitlement is in docs/deploy.md, Apple step 1.

### Confirmed against the code

- **Time zone and quiet hours** are plain columns on `users` (`tz`, `quiet_start`, `quiet_end`):
  the server times pushes with them. **Typing is never stored:** `POST /space/typing` publishes
  "typing" on the space's Ably channel and keeps nothing (`server/routes/space.js`).
- **No location before both opt in:** the page shares only when its own and the partner's newest
  `distance` items say on (`src/lib/days.js` `shareLocationNow`), and the core refuses otherwise
  (`location.rs` `partner_on`, decision M6).
- **No geo-IP, crash reporter, analytics or cookies.** The client address is only HMAC-hashed for
  the rate limits (`server/auth/rateLimit.js`) and never stored or looked up; no crash SDK or
  MetricKit; no analytics SDK; sessions are bearer tokens, and no route sets a cookie.
- **The report screen** lists what's sent before the send (phase 6b): "you, as the person
  reporting: your account goes with it", who is reported, the reason, the picked items and the
  note. Nothing is pre-picked, the send row does nothing until a reason is picked, and each report
  is its own tap (`test-report-items.mjs`).
- **Over-the-air updates carry only fixes and content (guideline 2.5.2).** Enforced three ways:
  - they can only be web files run by WebKit: anything native needs a store build, and `minBuild`
    holds a bundle back from older native builds (`src/lib/appUpdates.js`);
  - each is signed on the signing Mac, and the phone checks the signature and every file's
    SHA-256 (the server can't make one);
  - the signer must say what it is every time, `--purpose fix` or `--purpose content`, and
    anything else is refused before the build (`sign-app-bundle.mjs`, `test-app-signing.mjs`).
    A new feature is a store build through App Review.
- **App copy:** no wellness advice and no innuendo. The scan found playful lines only: a fortune
  ("the stars say: drink some water. the stars are very practical."), a sticker ("Label reads:
  drink water.") and the letter field's example ("drink some water, cutie ♡").
- **The menu paths, as built:**
  - report: Me → account → report something (also Me → account → space → report something, and
    "Report something first" on the leave sheet);
  - block: Me → account → space → leave the space → "also block";
  - leave: Me → account → space → leave the space (Face ID);
  - delete account: Me → account → delete account (a fresh Apple sign-in or passkey);
  - export: Me → account → your data ("download your account data", "save what's on this phone");
  - invite: after sign-up, "Pair with your partner" → Make an invite (the only place: one space at
    a time);
  - contact: none in the app yet (see Unresolved; 6c: Me → account → Help & contact).

### The daily job at 04:00 UTC

No one gets a day's drawer or push at the wrong local time:
- **The drawer and the day** are made when the phone asks (`GET /me/today`), for the asker's own
  day in their own time zone. The job only makes them early; for anyone west of UTC−4 at 04:00
  UTC it makes the day that's ending, which nobody is shown and the sweep removes after 7 days.
- **Jar pushes** (the 08:00 note and the 19:00 reminder) run on the server's 30-second timer, each
  in the owner's own time zone and moved past their quiet hours (`server/lib/jars.js`).
- **Planned surprise pushes** are planned in each person's own day and hours, never before now and
  moved past quiet hours (`server/push/planner.js`). They are never sent at launch: they go out
  only through a job queue, and none is configured (`server/lib/queue.js`). See Unresolved. (6c:
  the server's 30-second timer sends them, `sendDuePlannedPushes`; 6d: their lines are written,
  `server/content/pushLines.js`.)

### GIFs

No change. GIPHY's API terms forbid proxying its media and keeping copies, which is how the app
would need to send them sealed. Owner's call. (6c: KLIPY in direct mode.)

### Unresolved

- **Planned surprise pushes are never sent.** They go out only through a job queue, and none is
  configured (`server/lib/queue.js` is a stub), so at launch nobody gets one: no wrong time, but no
  push either. If they should ship: send due planned pushes from the server's 30-second timer, as
  held pushes are, and have the daily job plan each person's next day too (at 04:00 UTC the
  Americas' new day hasn't started, so today's run plans the day that's ending, and nothing).
  (Done in 6c.)
- **No contact path.** The app has no "contact us", and App Store Connect needs a Support URL and a
  Privacy Policy URL; `ilov3u.love` serves neither page yet. The owner chooses the published
  contact (decision A2 is about not storing users' emails). (Done in 6c: the website's pages.)
- **Rows in Me that lead nowhere** (from the source app): "your saves", "the merch shelf", "see
  your page like friends do", and the "your page" group. App Review checks every screen; remove
  them, or say what they should be. (Removed in 6c.)
- **SQLite's `statfs`.** The core's bundled SQLite reads the volume's type with `statfs`/`fstatfs`,
  which Apple lists under disk space; E174.1 is the nearest reason. The alternative is building
  SQLite without it (a patched `libsqlite3-sys`).
- **A leaf that runs out.** A device added and then away for all of its key package's 30 days
  blocks joins to its space until it opens the app or its own account removes it (ENCRYPTION.md
  section 12, risk 3). (Done in 6c: away devices.)
- **App Review's pairing** finishes when the demo phone next opens the app, so the owner keeps it
  open during review (docs/deploy.md, step 12).
- **View-once photos** aren't under the sensitive-content blur: they open full screen only after a
  deliberate tap, and the chat shows no picture of them before that.

## 6a: the code side

### Self-heal (ENCRYPTION.md section 12, risk 3)

A phone that can't follow the space's group rejoins it by itself, as the same device.

- **When.** The inbox answer now carries the space's epoch, read before its rows. The core rejoins
  in three cases:
  - it has read its whole inbox and is still behind (a commit refused or lost);
  - a message names an epoch it hasn't reached;
  - it last read the inbox more than 30 days ago.
- **How.** It fetches the GroupInfo and makes an external commit with its own signature key, so
  OpenMLS removes its old leaf in the same commit. The group must have the same id and the two
  pinned accounts. Then:
  - it reads its key backups again;
  - it asks the other devices to send again the keys of items they wrote (`keys_wanted`);
  - it sends again the keys of its own.
- **What the partner sees:** nothing. A commit that removes and adds the same device posts no note.
- **A failed rejoin** writes one warning to the device's notes and is tried again after an hour.
- **Lifetimes.** Joins skip OpenMLS's key-package lifetime check on members' leaves (see Unresolved).
- **Tests** (`e2e.rs`):
  - `a_device_that_misses_a_commit_rejoins_as_itself_and_reads_what_came_after`;
  - `a_device_away_past_the_inboxs_30_days_rejoins_and_gets_the_keys_again` (a fake clock, 31 days).

  The throwaway server gained `POST /__test/drop-inbox` and `POST /__test/age-inbox`.

### Reports with files (ACCOUNTS.md section 6, ENCRYPTION.md section 8)

- **On the phone** (`Ilov3uKit/ReportFiles.swift`): a reported photo, video or voice note is opened,
  sealed again under a new key and uploaded with `POST /reports/files`. The new keys are only in the
  report sealed to the moderation key, which names the uploads.
- **On the server:** the table `report_files` (migration `0001_report_files`).
  - A file is claimed by one report, its uploader's, within a day.
  - At most 20 files per report, and 60 uploads per person per day.
  - The daily job sweeps unnamed uploads.
- **The owner's tool:**
  - `fetch.mjs --out <folder>` downloads the files (Supabase, or `--media-dir`);
  - `read.mjs <folder>` opens each one, then seals it again under the key in the sender's item and
    compares hashes: MATCHES, DIFFERS, or unchecked when the item is gone.
- **Tests:**
  - `e2e.rs` `a_reported_photo_is_sealed_again_for_the_moderator_and_the_tool_opens_it`;
  - `test-report-files.mjs`, `test-moderation-files.mjs` (`media.mjs` against `core/vectors/media.json`
    and every broken blob it names);
  - XCTest `ReportSealTests`.

### Migrations

- **The fold.** 0000–0005 are one `0000_init.sql`. The old chain is a fixture
  (`scripts/fixtures/migrations-0000-0005/`). `test-migrations-fold.mjs` checks that the folded
  schema equals the chain's: every column by rank, 253 constraints, 65 indexes and 4 sequences.
- **`0001_report_files`.**
- **`0002_lock_data_api`.** Row-level security on every table, and no grants for Supabase's `anon`
  and `authenticated` roles, so the project's Data API reaches nothing. A test checks every table
  after the last migration, and that the moderator role (`server/db/roles/moderator.sql`) reads
  only reports, report files and sealed items.

### Production

- **The boot check.** The server refuses production without `NODE_ENV=production`, or with a
  malformed `MODERATION_PUBLIC_KEY`. (6d: and without `CRON_SECRET`, the Apple revoke key or a
  moderation key equal to the app's pin; it warns on the rest.)
- **Release builds:**
  - push through APNs production (`ILOV3U_APS_ENVIRONMENT`);
  - tell the server so with the token (`ToolsPlugin.pushEnvironment`, instead of the web bundle's
    mode);
  - pin the extensions to `https://ilov3u.love/api`.
- **Railway** serves the site and the API from one replica (`scripts/site.mjs`), and a cron service
  runs the daily job (`scripts/cron-daily.mjs`). Each service's settings live on the service
  (docs/deploy.md step 7; the 6d `railway.json` files were removed in setup 2g).
- **The address check.** `GET /api/admin/client-address` (ops key) checks `TRUST_PROXY_HOPS` at the
  first deploy.
- **`docs/deploy.md`** has every setting by name and the owner's steps.

### Audits

- **npm.** `npm audit --omit=dev`: 0 advisories in the 142 production packages. All 9 in the full
  tree are dev-only: 8 moderate (drizzle-kit's `@esbuild-kit` esbuild; vite-plugin-pwa's
  workbox-build, glob and minimatch) and 1 high (`tar`). None of them ships or runs on the server.
- **cargo deny.** Both ignores are still needed. `curve25519-dalek` 4.1.3 and `crypto-bigint` 0.5.5
  come only through `openmls_rust_crypto` 0.6.0, the latest stable. The fixes arrive with 0.7.0,
  which is still a release candidate (with OpenMLS 0.10.0-rc.1).
- **Licence notices.** `public/licences.txt` (504,636 bytes: React, Capacitor, Capgo, OpenMLS, the
  RustCrypto crates, uniffi, the fonts' OFL) is in the Release app, both the simulator build and
  the archive.
- **The leak check on an archive.** An unsigned Release archive for a generic iPhone
  (`xcodebuild … -destination generic/platform=iOS archive`):
  - the `.app`, extensions included: 0 leaks (798 files, 6 allowlisted hits), and no home folder in
    any binary;
  - its dSYMs: the home folder in every one of ours (80 hits in the app's, 16 in each
    extension's). Capacitor's and Cordova's dSYMs come prebuilt and hold only their own build
    machine's paths.

  So the symbols stay on this Mac. `ios/App/ExportOptions.plist` exports without them, and
  `test-ios-guard.mjs` checks it.

### Found in the two-simulator run

The run (`ILOV3U_FLOW_PROD=1 npm run ios:flow`) passes all 21 steps.
- Step 43: the second phone misses the first's commit and rejoins as its own device (epoch 2 → 3,
  one commit by that device, still two live devices). It then shows the message sent in the gap.
- Step 44: the first phone reports the second's photo. The tool verifies the item and opens both
  files, each matching the sender's.

The first run found these three bugs:

- **A cold start synced before it had a session.** The page asks for a sync as soon as the app is
  active, which can be before it has handed the core its token and API root. The core's requests
  then went with no token to the built-in root. In production that's a round of 401s; against a
  test server, four 20-second timeouts that held the core's queue (80 s of "Getting your keys
  ready…"). `CoreHost.drive` now sends nothing until the token is set, and the requests wait in the
  outbox. Test: `CoreHostSessionTests` (fails without the guard: the account key, key packages and
  inbox go out).
- **The report screen called a photo "chat".** It looked for `media`, but the core hands an item's
  files over as `files`. Now in `src/lib/reportItems.js`. Test: `test-report-items.mjs` (fails on the
  old check).
- **The keys lab committed twice.** Development's StrictMode runs an effect twice. It now commits once
  per visit.

### The age gate (ACCOUNTS.md section 8)

As specified: a birth year, 18 and over, and only the date it was answered is stored. The year is
now the one every time zone has reached (UTC−12). On New Year's Eve in the Americas, UTC is already
in the next year, and a 17-year-old counted a year older. Test: `test-accounts.mjs`.

### The phase 5d leftovers

- Sent, failed and skipped planned pushes go 7 days after their day.
- The page's dynamic import of the API is gone, and so is the build's warning
  (`test-dynamic-imports.mjs`).
- The test server's `/__test/due` takes the seq lock (`test:pg`).
- `ILOV3U_PG_BIN` and a local Postgres are in the README.

### Unresolved

- **No weekly leaf update.** ENCRYPTION.md section 2 asks each device to update its leaf at least
  every 7 days; the core has no timer for it. That's why joins skip the leaf lifetime check. (Done
  in 6b.)
- **App updates on Railway.** Over-the-air updates there need git history in the build to date the
  commit. Check with `sign-app-bundle.mjs --dry-run` before turning on `APP_UPDATES`.
- **`TRUST_PROXY_HOPS`** is 1 for Railway's one proxy, but that can only be confirmed at the first
  deploy, with the address check (docs/deploy.md, step 9).
- **One daily job for every time zone.** The daily job runs once, at 04:00 UTC, as before. (6b
  answers it: "The daily job at 04:00 UTC".)
- **Export compliance.** `ITSAppUsesNonExemptEncryption` is still unset. It waits for the export
  answer (ENCRYPTION.md section 9). (Done in 6b.)
- **Vercel isn't used at launch.** Railway serves the site and the API from one origin:
  - the app's pinned API root and the association file live on the same host;
  - there is one proxy hop to trust;
  - no second origin can get round the address limits.

  Vercel can come back as a static front later; the server's settings don't change.
- **The dSYMs** keep this Mac's paths, so crash reports from Apple come unsymbolicated and are
  symbolicated here from the archive. (Done in 6b: they upload.)
