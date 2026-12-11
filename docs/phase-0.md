# Phase 0: the clean clone

Phase 0a copied the web app and server; phase 0b added a fresh iPhone project and its extensions
(below, after 0a).

## Phase 0a

ilov3u starts as a copy of the source app's files (never its history), with the source app's
personal content, third-party art and dropped services left behind. This page says what came
over, what is a stub for now, and which phase picks each part up. Keep/drop calls per feature are
in [MIGRATION-MAP.md](design/MIGRATION-MAP.md).

### What came over

- **Client** (`src/`): the app shell and tab bar, home, chat, notes and letters, the jar mechanic,
  signals, settings, the sketchbook and studio, the games (29 solo, 10 together, quizzes, the doodle
  gallery), the companion engine (with the motion fixes from the source app's last round) and the
  Face ID lock.
- **Server** (`server/`): the Hono API (24 route mounts under `/api`), drizzle on Postgres or
  PGlite, sign-in by shared passphrase per role, chat with end-to-end encryption, web push and APNs
  token push, the push planner, the duo game engine, the widget endpoints.
- **Shared** (`shared/`): the brand module, signals, the duo game rules and word lists, stickers,
  the meet countdown, chat previews.
- **Database:** one fresh migration, `server/db/migrations/0000_init.sql` (25 tables), from the
  pruned schema. Nothing from the source app's 16 migrations or its data.
- **Tests and tools** (`scripts/`): 44 test files (421 tests), `check-leaks.mjs`, `serve.mjs`,
  `setup-dev.mjs`, `migrate.mjs`, `check-production-config.mjs`,
  `make-placeholder-icons.mjs`.
- **Assets** (`public/`): the Allura and Parisienne web fonts (OFL), 30 Fluent Emoji stickers (MIT),
  generated placeholder icons.
- **Lockfile:** the source app's `package-lock.json` minus the dropped packages (116 entries
  removed, no version changed).

### Renamed

- Brand: one module, `shared/brand.js` (name `ilov3u`, domain `ilov3u.love`, bundle id, URL scheme,
  Keychain and crypto labels). The chat's associated data is `ilov3u/chat/v0`.
- Roles: `partnerA` and `partnerB` (the source app's two hard-coded people). Display names default
  to "Partner A" and "Partner B".
- Local storage, IndexedDB and cache keys use the `ilov3u` prefix.
- Time: one `DEFAULT_TZ` (`shared/timeZone.js`, UTC) wherever the source app had a fixed zone,
  until phase 2 gives each person their own. The server's day boundary comes from `APP_TZ`
  (default `DEFAULT_TZ`); the meet countdown's sample places are London and New York.

### Left behind

- All personal content: letters, the jar library, photos, profile details, personal copy and the
  signal wording. Placeholders stand in (below).
- Third-party characters, wallpapers and images; a paint-mixing library whose licence forbids commercial use (replaced by
  `src/lib/paintMix.js`, written for this app); fonts of unknown origin (the emoji fallback subsets).
- Admin "view as", the admin desk, the public profile page and its faves, the birthday takeover,
  the Today page's daily-writer cards, the install/OTA path.
- Feeds, events, the AI daily writer, cosplay, atelier, merch, collection and saved looks, and
  their tables.
- npm packages: the paint mixer, a lyrics-sync API (unused), openai, anthropic, ffmpeg, neon,
  qstash, the OTA updater and pitchy. (music-metadata stays: the client reads uploaded songs' tags with it.)
- The source app's `ios/`, `docs/`, `worker/`, `mobile/`, host configs and fixtures.

### Stubs

Each sits behind the interface the callers already use, so the real thing drops in later.

| Stub | Where | Now | Real one |
|---|---|---|---|
| Blob storage | `server/lib/blob.js` | local-disk adapter in development (`.data/uploads`); production answers "unavailable" | phase 2 (hosting) |
| Delayed-job queue | `server/lib/queue.js` | no queue; callers take their no-queue path, `POST /api/jobs` with `CRON_SECRET` does the work | phase 2 (hosting) |
| Background work | `server/lib/background.js` | runs right away | phase 2 (hosting) |
| Daily bundle | `server/engine/day.js`, `daily.js` | a greeting per part of the day and one drawer sticker; no cards, song or content pushes | later (content pass) |
| Birthdays | `server/lib/birthday.js` | none configured; every day is ordinary | phase 2 (per-person data) |
| Con widget events | `server/routes/widget.js` `upcomingEvents()` | always `[]`; the widget's gallery preview shows made-up events | anniversaries later |
| Content | `server/content/*.js`, `shared/taps.js`, `src/shared/play/*` | neutral placeholder copy (moods, feelings, luck, stickers, signals, greetings, mascot lines) | copy pass |
| Companion | `src/world/companions` | the engine and its placeholder only; the mascot is a simple placeholder drawing | step 9 (the companion art) |
| Icons | `public/icons`, `public/app-icons`, `public/favicon.svg`; the iPhone icons (0b) | generated hearts (`npm run icons`), a generated "<3" on iOS (`npm run ios:assets`) | art pass |
| Backdrops | chat petals, the scene behind the app | CSS gradients instead of images | art pass |

### Not done in 0a

- `ios/`: done in phase 0b (below).
- Auth and tenancy stay as the source app had them (two roles, shared passphrases, no users or
  couples): phase 2.
- Chat crypto stays the source app's (static P-256 keys, one chat key): the Rust core and MLS in
  phase 3. Notes, letters and moods are still plaintext: phase 4.
- Stats and distance: phase 5. Web push and the PWA stay dormant until phase 11.
- Games: the falling-block game's look and pieces, and the luck reward economy, are reworked in
  phase 8.

### Checks

- `npm test`: the leak check over the tree and every commit, then 421 tests.
- `npm run build`: `vite build`, then the leak check over `dist/`.
- The server starts on PGlite with migration 0000 (`npm run serve`).

## Phase 0b

### The iPhone project

A fresh `npx cap add ios` (Capacitor 8, Swift Package Manager), app id `love.ilov3u.app`, name
`ilov3u`, iOS 17, iPhone only, portrait. The web build it carries is `dist-app/` (`npm run
build`, then `npx cap sync ios`).

| Target | Bundle id | What it is |
|---|---|---|
| App | `love.ilov3u.app` | the Capacitor shell, the chat and Keychain plugins, notification actions, the Siri shortcut, the Face ID unlock, the alternate icons |
| NotificationService | `love.ilov3u.app.notifications` | decrypts chat previews and signals, attaches the letter and jar images |
| NotificationContent | `love.ilov3u.app.notecard` | the long-press cards: Letter, FormalLetter, Jar and the signal reply card |
| Widgets | `love.ilov3u.app.widgets` | the Notes, Jar, Signals and Con widgets |

- Shared Swift (`ios/App/Shared/`): the app group store, the intents, the chat crypto and the
  signal words. App group `group.love.ilov3u.app`; Keychain services `love.ilov3u.app.*`; URL
  scheme `ilov3u`. All of them come from `shared/brand.js` and the guard test holds them there.
- The extension targets are made by `ios/scripts/targets.rb` (`npm run ios:targets`, the
  `xcodeproj` gem): re-runnable, a second run changes nothing.
- Signing: no Team ID in the repository. `DEVELOPMENT_TEAM` comes from
  `ios/App/Config/Signing.local.xcconfig` (git-ignored; copy the committed `.example`), included by
  `ios/App/Config/Base.xcconfig`. No profiles or certificates.
- Entitlements: `aps-environment` development and the app group. The privacy manifests list only
  UserDefaults: the app's own (the badge plugin) and the shared app group's (all four targets).
- Info.plist: plain usage strings for the camera, microphone, photos and Face ID. No background
  audio, no alternate app names for Siri, no export-compliance key (phase 6 decides it).
- Assets (`npm run ios:assets`, `scripts/make-ios-assets.mjs`): placeholder icons (a "<3" in white
  and pink with a red shadow; the main icon and four alternates), the splash, the letter and jar
  images, the notification and Signals sounds and the Signals haptic, all generated from code.
- Signal words: `shared/taps.js` is the source; `npm run ios:signals` writes the Swift table, and a
  test fails if the two drift.

### Ported as they were

The widgets (Notes, Jar, Signals, Con), the notification cards (Letter, FormalLetter, Jar, the
signal reply card), the notification service, the chat plugin and the Keychain plugin, with only
ids, names and personal copy changed. The CardLab render labs came too (`ios/CardLab/`). This
line used to say their samples were made up; they were the source app's own with the names
swapped. Phase 0e wrote every sample from scratch and moved every date (below).

### Left behind in 0b

- The in-app install path: `installUpdate`, every `itms-services` link and the private "step
  aside" selector. The signed OTA returns in phase 0c.
- Background audio, the Siri alternate app names and the export-compliance key.
- The source app's personal copy in the cards and widgets: the letter greetings and sign-offs, the
  mascot letter's fan label and sign-off, the Con widget's venue list and city label, the per-person
  signal wording, the hug, morning and water reply categories.
- The companion art (chibis): step 9. The shrine: phase 5.
- From the labs: the progress notes, the jar reference images and the WebDriverAgent tools.

### Phase 0a follow-ups (done in 0b)

- Domain `ilov3u.love` throughout (`shared/brand.js`).
- Third-party names: the leak check's IP patterns now match anywhere in a word, plus four more
  names and one colour. What they caught is gone: a chat theme, a typing style and a backdrop drawn
  on a character, a leek sticker, a herbalist set and backdrop, an opponent and its lines, a
  game buddy's look and the character's teal (charms and palettes recoloured).
- `THIRD_PARTY_NOTICES.md`: the shipped libraries and the iPhone app's fonts and assets.
- One `DEFAULT_TZ` (above).

### Stubs and interim parts (0b)

| What | Now | Next |
|---|---|---|
| `scripts/build-app-web.mjs` | copies `dist/` to `dist-app/` without the service worker and the update bundle | replaced in 0c by `scripts/build-app-bundle.mjs` |
| Privacy manifest | no file-timestamp reason (nothing reads timestamps without the updater) | back in 0c, with a disk-space reason |
| Icons and splash | generated placeholders | art pass |
| Signing | local xcconfig, development push | phase 6 (release) |

### Checks (0b)

- `npm test`: the leak check over the tree and every commit, then the tests (including
  `scripts/test-ios-guard.mjs`, `npm run test:ios-guard`).
- `npm run build`, `npx cap sync ios`, `npm run core:ios` (from phase 3 on: the Rust core's
  framework, which every target links; docs/phase-3.md), then a simulator build of all four targets:
  `xcodebuild -project ios/App/App.xcodeproj -scheme App -sdk iphonesimulator -arch x86_64
  CODE_SIGNING_ALLOWED=NO build` (`-arch arm64` on Apple silicon).
- `node scripts/check-leaks.mjs --path <the built App.app>`: the leak check over the app. Run it
  on a stripped Release build (`-configuration Release DEPLOYMENT_POSTPROCESSING=YES`), the shape
  that ships: a Debug build carries the build machine's home folder in its binaries (rpaths and
  debug info, for the debugger), so the check flags it there.

## Phase 0c

The signed over-the-air updates of the app's web code are back, ported from the source app as
they were. The sideload path stays out: no IPA, no `itms-services` link, no mobileconfig, no
`installUpdate`, no `suspend` selector (the guard test still checks).

### Signed web-bundle updates

How it works, end to end:

1. **Build** (`npm run build` = `vite build`, `scripts/build-app-bundle.mjs`, the `dist` leak
   check). Every build is stamped with a version from its commit's time, `1.YYYYMMDD.HHMMSS` in
   UTC (`vite.config.js`, `shared/appVersion.js`; `VERCEL_GIT_COMMIT_SHA` names the commit on
   Vercel). The bundle builder writes `dist/app-bundle/latest.json`: the version, `minBuild`,
   `appBuild`, and every app file with its SHA-256 and its URL on the site; and `dist-app/` for
   `npx cap sync ios`, with `ota-builtin-hashes.json`. The same commit builds the same files, so
   anyone can rebuild a release and compare (two builds of this commit gave the same manifest).
2. **Sign** (`node scripts/sign-app-bundle.mjs`, on the signing Mac, after a deploy). It reads the
   live `latest.json`, builds the same commit itself from a clean `git archive` (`npm ci
   --ignore-scripts`, a clean environment with only the public inputs in
   `mobile/app-build-env.json`, a macOS sandbox that can't read the key's folder), and signs only if
   every file's SHA-256, the version, `minBuild` and `appBuild` match what the site serves. The
   signature is ECDSA P-256 with SHA-256 over the canonical manifest
   (`shared/appBundleSignature.js`, `canonicalBundle`): a context label, the version, `minBuild`,
   `appBuild` and every file's name and hash, sorted by name. It stores the signature with
   `PUT /api/app-bundle/signature` and reads it back the way the app will.
3. **Serve** (`server/routes/appBundle.js`). The server only keeps and hands out signatures; it
   keeps one only if it verifies with the app's key. Behind **`APP_UPDATES=1`**, off by default
   (the routes answer 404).
4. **Take** (`src/lib/appUpdates.js`, `@capgo/capacitor-updater` 8.54.2 in manual mode, no Capgo
   cloud). On launch and on each return to the app (at most every 10 minutes) the app fetches
   `latest.json` and its signature from the URLs in `shared/brand.js` (`BRAND.updates`, on
   `ilov3u.love`). Nothing in the manifest counts until the signature verifies with the key the app
   carries. Then: a version that isn't newer is ignored; one that needs newer native code
   (`minBuild` above this build) waits; otherwise the updater downloads exactly the signed files,
   checks each one's SHA-256 natively, and switches on the next trip to the background. A bundle is
   reused only if this app verified it itself. Each launch calls `notifyAppReady`; a version that
   never does is rolled back by the updater (`appReadyTimeout`, 10 s).

**The switch is one config value**: `BRAND.updates.publicKey` in `shared/brand.js`, the public
half of the signing key (SPKI, base64). While it is empty the app makes no update check and the
server stores no signature. No key of the source app's, public or private, is in this repository.

**Making ilov3u's signing key** is an owner step, done once, in the owner's own terminal on the
signing Mac, from this repository (Node 24):

```
node scripts/sign-app-bundle.mjs --init-key
```

It writes the private key to `~/.ilov3u-signing/app-bundle-key.pem` (folder 700, file 600; it never
leaves that Mac) and prints only the public half, which goes into `BRAND.updates.publicKey` in a
commit of its own. `node scripts/sign-app-bundle.mjs --public-key` prints it again later. Signing a
deploy also needs the site live (phase 6 on): `node scripts/sign-app-bundle.mjs --dry-run` checks
everything and signs without publishing.

### Rules for updates

- **App Review 2.5.2.** An update may change the app's web code, but never its purpose: no new
  primary features, no different kind of app, nothing that changes what was reviewed. Larger changes
  go through a store build and review.
- **Web code only.** An update carries HTML, CSS, JavaScript, fonts and images from the web build.
  Anything native (plugins, widgets, notification cards, sounds, the icon, entitlements, Info.plist)
  needs a store build. When web code starts relying on native code that older builds don't have,
  raise `minBuild` in `mobile/app-native.json`: older apps keep their version until they install
  the new build. `appBuild` there names the newest store build (null until there is one); an older
  app shows a short note to update from the App Store.

### Config added

| Name | Where | Default |
|---|---|---|
| `BRAND.updates.publicKey` | `shared/brand.js` | empty: updates off |
| `BRAND.updates.manifestUrl`, `.signatureUrl` | `shared/brand.js` | `https://ilov3u.love/app-bundle/latest.json`, `https://ilov3u.love/api/app-bundle/signature` |
| `APP_UPDATES` | server environment | unset: the signature routes are off |
| `mobile/app-native.json` | `minBuild`, `appBuild` | 1, null |
| `mobile/app-build-env.json` | the public build inputs the signer uses | `VITE_VAPID_PUBLIC_KEY` empty |

No deploy config was added (Vercel, Railway): the site doesn't serve `latest.json` yet.

### iPhone project

- `@capgo/capacitor-updater` (MPL-2.0, unmodified) is in the SPM package (`npx cap sync ios`
  regenerates `ios/App/CapApp-SPM/Package.swift` from `package.json`); its settings are in
  `capacitor.config.json` (`autoUpdate: false`, no update, stats or channel URLs).
- The privacy manifest lists what the updater does: UserDefaults (CA92.1), file timestamps
  (C617.1) and free disk space before a download (E174.1, `checkDiskSpace`). The source app's
  manifest didn't list the disk-space reason.

### Phase 0a review follow-ups

- **Parisienne** is the unmodified OFL release from `@fontsource/parisienne` everywhere. The site
  imports the package's CSS (latin and latin-ext); the old `public/fonts/parisienne-400.woff2` was
  byte-identical to the package's latin file anyway. The iPhone copies (the letter card, the Signals
  and Notes widgets) are the package's WOFF unwrapped losslessly to TTF (`npm run ios:fonts`,
  `scripts/make-ios-fonts.mjs`; every table byte for byte, checked by `scripts/test-fonts.mjs`).
  The Notes widget's renamed copy is gone: it uses Parisienne itself now. The old TTFs had the same
  outlines plus TrueType hinting, which iOS doesn't use. Allura stays.
- **npm audit fix** (no `--force`): 22 advisories became 11; what is left is in the 0c handoff.
- **Comments**: he/she words for the source couple now name the roles (partner A, partner B), and
  pointers to the source app's design notes, decision dates and owner quotes are gone (comments
  only: the minified code is unchanged). Test names too.
- **ChatPage**: the dead preview branches (the old view-as) are gone, with the prop through the
  thread, messages, hold menu and composer.
- `ios/scripts/targets.rb` now drops a file's reference when the file is gone from a folder it
  scans.

### Checks (0c)

- `npm test`; `node --test scripts/test-app-signing.mjs` (the OTA: signatures, tampering,
  canonical form, the key switch, the version and build gates, the app's updater with a fake
  Capgo, the server route and its flag, the signer's checks) and `scripts/test-fonts.mjs`.
- `npm run build` twice: the same canonical manifest; the `dist` leak check.
- `npx cap sync ios`, then the Debug and stripped Release simulator builds, and the leak check over
  the Release `App.app`.


## Phase 0d

The decisions on the 0b open items.

### Parisienne on the iPhone

- The three copies (the letter card, the Signals and Notes widgets) are now the upstream release,
  byte for byte: `ofl/parisienne/Parisienne-Regular.ttf` from google/fonts at commit
  `816c0221c70e4ceee577414378031924a2c802e9`, SHA-256
  `bc9ee17f022e20bc700797e5f557d14bfa43af0c98d9e6c9c5c1ca4ec7aacd57`. Beside each is the upstream
  `OFL.txt` (SHA-256 `1dd84b611f4bed7f9ff9089e76a96337b187e6f283a4ab33bcb987f844f2c4db`).
  `npm run ios:fonts` fetches both and checks the hashes; `--check` and `scripts/test-fonts.mjs`
  check the committed copies offline.
- Neither earlier copy matched it. The 0b copy (the source app's) and the 0c one (unwrapped from
  `@fontsource/parisienne`) were both a latin subset of it, so the upstream file replaces them.
- The 0b "NotesWidget Script" copy was the same subset with only its names changed (family,
  full and PostScript names, the STAT table dropped), so it couldn't clash with the Signals
  widget's copy in the same extension process. That clash only matters between different files.
  Every copy is now the same upstream file, so whichever registers first is the same face, and
  the rename isn't needed. No modified Parisienne ships.
- The website still loads `@fontsource/parisienne`.

### Upload folder

- The home stage's photo folder id is `gallery` (`shared/uploadFolders.js`, the home photo check,
  `StageEditors`, `test-home`). It was free as a folder id; `photos` was already a separate folder.
  "Gallery" in the studio's artwork gallery is UI wording, and that gallery uploads to `art`.
  No migration names the folder.
- `server/lib/media.js` no longer looks for a photo list in the public profile setting; nothing
  writes one.

### The mascot's letter

- The mechanism stays: `GET /me/letters` sends the mascot's letter as `mascot`, and the author id
  is `mascot`. FormalLetter keeps its night paper and the sprig by the signature.
- Its words are ilov3u's own (`server/content/mascotLetter.js`): no character name or look, and no
  birthday or fan-writing framing. The labels say "a note from your mascot". The step-9 chibi
  will voice it.
- The website's Letters page crashed without the letter (0a had removed it); it opens again.

### Stickers and the paper doll

- The herb scarf and the herb basket are gone from the paper doll, and so is the basket in the
  spring picnic set. A saved look that wore either drops it. The wardrobe is redone with the
  chibis (step 9).
- The herbal tea sticker stays: its art is the app's own hand-drawn SVG.
- The herb patch game's own "Herb basket" sticker (`st-herb-basket`, its own drawing) stays.

### Deferred

- The CardLab Jar and WidgetCon simulator labs aren't built. Their video tools need ffmpeg,
  which isn't installed for now.

### Checks (0d)

- `npm test` (the leak check over the tree and history, then the tests),
  `npm run test:ios-guard`, `npm run build` (vite, the app bundle, the `dist` leak check).
- `npx cap sync ios`, then the simulator build of all four targets.

## Phase 0e

The fixes from the phase 0 QC review.

### Quiz photos

- The Openverse search asks for `license_type=commercial,modification`, and the server takes only
  `cc0`, `pdm`, `by` and `by-sa` (`shared/stockPhotos.js`, used by both). NC and ND photos never
  reach a quiz; `scripts/test-quizzes.mjs` checks both sides.
- A shown photo keeps its credit: title, creator, licence (linked to its deed) and source. The
  quiz teaser on the play home shows the same credit without links.

### CardLab samples

- Every sample letter, note, widget caption and event in `ios/CardLab/` and in the Notes widget's
  gallery preview is new, written for ilov3u. Every date moved: the events by 182 days, the
  widget clocks to another day, and the sample time zone is UTC. The event names are made up.
- The leak check's words file has the source's neighbourhood and event name now.
- The fix is folded into the commits that brought the labs in (see History below).

### The shrine

- `src/shrine/` holds the source app's public page parts: `ProfilePage`, `ProfileCard`,
  `InterestTiles`, `PublicStatus` (today card, bio, links, loves, view count, intro splash, pin
  board), `EnterSplash`, `Door` and `SongCard`, with `WorldWelcome` and `InterestIcon`.
  `src/shrine/index.js` exports them all. Nothing imports the folder yet, so no build ships it.
- Phase 5 mounts `ProfilePage` on `/` for visitors, inside `PlayfulProvider` and `MusicProvider`
  (the motion toggle, the mascot and the intro song need them). It needs these routes, which
  don't exist yet: `GET /api/public/profile` (name, avatarUrl, badges, bioLines, socials, loves,
  today, pins, song, showViews, views), `POST /api/public/view` (returns `{ views }`) and
  `GET /api/me/public-preview`, plus a settings section at `/world/settings#public-profile`.
- Left out: the cosplay shelf and portrait, the birthday banner, ribbon and name, the source
  copy, and the interests tied to the source (four of seven; artist, ballet and fashion stay).
  The portrait is a plain paper frame; the copy is neutral.
- `simple-icons` (CC0) and `react-parallax-tilt` (MIT) are back, in `THIRD_PARTY_NOTICES.md`. The
  logos are their owners' trademarks, so a logo only ever links to the user's own profile:
  TikTok and Instagram open it, Discord copies the username. The song card links to a song, so
  it names the service in words. `scripts/test-shrine.mjs` holds that rule.
- `typewriter-effect` didn't come back: `src/shrine/Typewriter.jsx` does the same with the same
  options.
- Tests: `scripts/test-shrine.mjs` bundles the folder on its own, renders each part with sample
  data, and keeps the source's lilac tint check for the mood cards.

### Tests ported

- `scripts/test-games-pastime.mjs`, `test-app.mjs`, `test-production.mjs`, `test-redesign.mjs` and
  the kept parts of `test-personal-world.mjs`, with only the wording renamed.
- Not ported, with their features: `test-personal-world`'s public profile tests (phase 5, with
  the routes above) and its identity check-in tests (phase 2); `test-production`'s sign-in
  provider and blob storage tests (not in ilov3u); `test-redesign`'s birthday and feed tests
  (dropped).

### Licences file

- `npm run build` writes `licences.txt` into `dist/` and `dist-app/`
  (`scripts/build-licences.mjs`): every npm package in the web bundle (vite's licence list) plus
  the fonts and service worker parts it misses, every Swift package in the iPhone app, the
  notices, the OFL and where the MPL-2.0 source is. `--check` fails the build if either copy is
  missing or doesn't list React, Capacitor and Capgo.
- Credits links it and shows it in the dialog, so it works offline in the app.

### Third-party names

- The paper doll's idol stage set is gone. The song, producer and character id in
  `src/shared/music/songTags.js`, `scripts/test-home.mjs` and `scripts/test-me-section.mjs` are
  neutral sample data. The words file has patterns for the song and the producer now. Folded.
- Herbalist pass: the paper doll's court robes set and palace backdrop are gone (the robe stays
  as a single dress), and the memory drawer's lines are neutral, without the poison shelf. The
  herb sequence and herb patch games, the "Herb basket" sticker and the buddy's line stay.
  "cosplay" stays as an emoji search word.

### Widgets screen

- `src/world/me/WidgetsScreen.jsx` is the source app's screen: the live snapshot of what each
  widget shows, the previews, and "try a signal", on the existing routes.
- For phase 2, which makes the two people equal and removes partner B's admin powers: the screen
  uses `GET /api/admin/hub/widgets` (partner A's snapshot only), `GET /api/admin/app-test`,
  `POST /api/admin/app-test/mode` and `POST /api/admin/app-test/try`, all partner B only
  (`app.use("/admin/*", requireRole("partnerB"))` in `server/app.js`). The other admin powers
  under `/api/admin`: `credentials` (read, and `partnerA/reset`), `letters` (with
  `test-announcement`), `artworks` notes and reactions, `signature`, `love-notes`, `note-jar`,
  `games/secret-word` and `app-bundle`; and the note jar's partner B preview
  (`server/routes/noteJar.js`).
- Phase 2b: the screen is the same for both people. It reads `GET /api/me/widgets` (each person's
  own snapshot), and app test mode moved to `GET /api/app/test`, `POST /api/app/test/mode` and
  `POST /api/app/test/try`: development only (404 in production), a flag on one install of the app
  (`app_devices.test_until`, named by its widget key or the `x-ilov3u-device` header).

### Smaller fixes

- The check-in's social battery hint is playful and clean.
- The identity part of the check-in (presentation, and how to address the person) stays as it is
  for phase 2, which makes the check-in per person.
- `scripts/check-companion-pages.mjs` returns in step 9 with the companion art. It drives a
  browser, so it needs Playwright, which isn't installed.
- Each `scripts/leak-allowlist.json` entry has a `count`: the most hits of its label it allows in
  one file. More than that fails, so a new hit can't hide behind an old entry.
- The stale comments the review listed match the code.

### History

- The CardLab and third-party name fixes are folded into the commits that brought the content in,
  as in 0b, so no commit carries it. Every commit's author and committer dates are now +0000,
  the same instants as before; that includes `main`'s start commit, so `main` points at the
  rewritten one (same tree and message). The reflog is expired and the old objects pruned.
- From now on every commit is made with `TZ=UTC`.

### Checks (0e)

- In a fresh clone: `npm ci`, `npm test`, `npm run build`, the leak check over the tree, history,
  `dist` and the stripped Release `App.app`, `npx cap sync ios`, Debug and stripped Release
  simulator builds of all four targets, and `npm run test:ios-guard`.

## Phase 6: before every TestFlight upload

A Debug build carries this Mac's home folder in its binaries (rpaths and debug info). That's
accepted because Debug builds never leave this Mac. What ships is checked instead, every time:

0. Build the Rust core for the archive (`npm run core:ios`; see docs/phase-3.md) and run
   `npm run core:test`, which includes `cargo deny check`. Recheck the two advisories
   `core/deny.toml` ignores (RUSTSEC-2026-0620 in curve25519-dalek 4, RUSTSEC-2026-0387 in
   crypto-bigint 0.5): each must still have no fixed version reachable through OpenMLS's provider
   and still not touch suite 0x0001 on a stable toolchain. Remove an ignore as soon as its fix is
   reachable. Do the same at every OpenMLS upgrade.
1. Archive with `node scripts/ios-archive.mjs <dir>` (phase 6b), not Xcode's Product › Archive: the
   script passes the path mapping to the Swift packages too, which don't read the project's
   xcconfig.
2. The script runs the leak check on the archived app, extensions included, and on each dSYM. Each
   must report 0 leaks; the only allowlisted hits are the `App.app/...` byte matches in
   `scripts/leak-allowlist.json`.
3. It also counts this Mac's home folder, byte for byte, in the `.app` and every dSYM: it must be 0.
   Source paths show as `/ilov3u/ios/App/...` and everything else under the home folder as `/~/...`.
4. Upload with symbols (phase 6b; until then they stayed here, phase 6a found the home folder 80
   times in `App.app.dSYM` and 16 in each extension's). `ios/App/ExportOptions.plist` sets
   `uploadSymbols` to true (docs/deploy.md, Apple step 8). Keep the archive anyway.
5. Upload only when all of these pass.
