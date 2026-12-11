# Phase 2d: accounts on the iPhone (screens and AuthPlugin)

The design is [design/ACCOUNTS.md](design/ACCOUNTS.md) sections 1 to 8, with recovery and the
safety code from [design/ENCRYPTION.md](design/ENCRYPTION.md) sections 2 and 4. The server side is
[phase-2c.md](phase-2c.md). This is what the app gained, the calls the design left open, what waits
on the owner's Apple and domain steps, and how it was tested (Simulator only).

## The owner's change (M8)

Unfinished two-player matches get a nudge at day 3 and expire at day 7 (MIGRATION-MAP.md decision
8, the §3 duo gaps and the §6 bug row). View-once photos stay at 14 days (E8). The games are built
in phase 7.

## Native (ios/)

**`AuthPlugin`** (`ios/App/App/AuthPlugin.swift`, `jsName` `AppAuth`; no third-party plugin):
- **Sign in with Apple:** the server's nonce goes into the request SHA-256 hashed (lowercase hex),
  no scopes are asked (no name, no email), and the identity token and authorization code come back
  for `POST /auth/apple`. Apple's button is drawn by iOS (`ASAuthorizationAppleIDButton`, rendered
  to an image), so no Apple artwork ships in the app.
- **Passkeys:** `ASAuthorizationPlatformPublicKeyCredentialProvider` for the relying party
  `ilov3u.love`, user verification required, attestation none, the server's excluded credentials
  honoured (iOS 17.4+). Options come in and answers go out as WebAuthn JSON (base64url), the shapes
  `@simplewebauthn/server` checks; an options document naming another relying party is refused.
- **The session** in the Keychain: `love.ilov3u.session`, this app only, this device only
  (`…ThisDeviceOnly`, never synced or restored to another phone).
- **The extension key** (`ilu_…`) in the Keychain group shared with the widgets and the
  notification extension (`group.love.ilov3u.app`); `App/Shared/Shared.swift` reads it there.
- **Confirming it's you** before leaving or deleting: `LAContext` with
  `.deviceOwnerAuthentication` (Face ID, or the passcode). A phone with no passcode set has nothing
  to check against, and the sheet's own confirm button is the confirmation.
- The request builders live in the `Ilov3uAuth` target of `ios/Core` so they're unit-tested
  without a phone (`Tests/Ilov3uAuthTests`, against `scripts/test-support/webauthn-fixtures.json`).

**`ToolsPlugin`** (`AppTools`): a QR code as a picture (CoreImage), the camera scanner
(AVFoundation, byte-mode payloads read raw for the safety code) and the share sheet. The app needs
no QR or sharing library.

**The core:** `start(mayCreate:)` answers `needs_restore` for an account whose keys exist elsewhere
(a new phone restores with the recovery code instead of making new keys); `hasKeys`, `wipe` (the
store and its key; with an account id, that account's keys too); `report_items` plus
`ReportSeal` (CryptoKit X25519 + HKDF-SHA256 + AES-256-GCM, the format of
`scripts/moderation/report-seal.mjs`, checked both ways by `core/vectors/report.json`): a report is
sealed on the phone and item keys never reach the web view. A store whose key is no longer in the
Keychain (the Keychain was reset or erased while the App Group folder stayed) can never be opened
again: CoreHost removes it and starts an empty one with a new key, rather than failing every start
with `wrong_key`. The scripted run found this; `CoreHostTests` covers it.

**Entitlements:** Sign in with Apple, `webcredentials:ilov3u.love` and `applinks:ilov3u.love`.
Info.plist explains the camera (scanning a partner's code, taking photos) and Face ID (confirming
before leaving or deleting).

**`ios/KeychainTests`** (made by `ios/scripts/keychain-tests.rb`): a host app signed to run
locally, so CoreHost runs against the Simulator's real Keychain with the real App Group. It checks
the access groups, app-only against shared items, this-device-only, and that the recovery code is
the only synced item (made the real way, against the server). `npm run test:keychain-ios`.

## The app (src/)

- **Signing in** (`shared/opening/AppSignIn.jsx`, `lib/auth.js`): Sign in with Apple, "Use a
  passkey" and "New here? Make a passkey"; at the five-device cap, a choice of which device to sign
  out. Development builds add the development sign-in (seat a, seat b, a new person); release
  builds leave it out (`import.meta.env.DEV`; the release bundle has none of its words). The
  website says to open the app on the iPhone.
- **The session** (`lib/api.js`): restored from the Keychain before the first request; a 401
  refreshes once (one refresh for every request waiting) and retries once. A refused refresh says
  why: revoked or reused tokens erase what the phone kept and the sign-in screen says, calmly, that
  the phone was signed out; an expired session keeps everything for the next sign-in.
- **Onboarding** (`world/onboarding/AccountGate.jsx`), in order: the age question (a birth year;
  the birthday only for the borderline year; someone under 18 is told why, and nothing is kept);
  the core started, or restored on a new phone (from iCloud Keychain, or the typed code); the
  recovery code (iCloud Keychain by default, or "Keep my recovery code myself", shown natively,
  never in the web view); the name and picture the partner sees (stored on the phone, sent sealed
  into the space once paired); then pairing.
- **Pairing** (`world/onboarding/PairHome.jsx`, `lib/pairLink.js`): make an invite (the link, its
  QR code, the share sheet, a 24-hour countdown, cancel; open invites from before can be
  cancelled), or open one: a link (`https://ilov3u.love/pair#…` as a universal link, or the app's
  own `ilov3u://pair#…`), a scanned code, or a pasted link. The secret after `#` is held in memory
  only and taken off the address at once; only the invite id the core derives from it reaches the
  server. The joiner sees the inviter's name and picture, then Join. The inviter's phone founds the
  group as soon as the reply arrives; the joiner's waits for it and joins.
- **The safety code** (`world/onboarding/SafetyCode.jsx`): 60 digits in 12 groups and the QR code;
  scanning the partner's code says match or mismatch. Offered once after pairing ("Compare
  later"), and always under Settings → Space.
- **Settings** (`world/me/AccountScreens.jsx`, the "account" rows of the Me tab):
  - **You:** time zone (from the phone, editable), quiet hours (22:00 to 08:00 when turned on,
    editable, or off), notifications per kind (chat, signals, notes and letters, the jar, games,
    reminders) stored as an encrypted `notify-prefs` item in the space, and the identity check-in
    switch (off by default).
  - **Devices:** the list; remove one (signed out, and removed from the space's group by this
    phone's core); sign out every other device.
  - **Space:** the safety code, the recovery code (show it, or make a new one); **Leave**, a sheet
    with the section 6 words, an "Also block" switch and "Report something first", confirmed with
    Face ID; after leaving, the closed space's details, asking to reopen, and the partner's accept
    or decline. A banner above every page counts down the 7 read-only days.
  - **Report:** what happened (the six reasons), which of the partner's messages, photos or
    letters (up to 50), a note; sealed on the phone. While the server has no moderation key it
    says "Reporting isn't available yet."
  - **Your data:** the server's export (JSON, through the share sheet), and a zip of what this
    phone has opened, made on the phone (`lib/zip.js`, stored entries, checked against `unzip`).
    Once the space is closed, "Delete what's on this phone".
  - **Delete account:** a fresh Sign in with Apple or passkey first, then a plain confirm.
- **What each action wipes on the phone:** signing out, and a session revoked elsewhere: the core's
  store, the person's stores, the extension key (the account keys stay for their next sign-in
  here). Deleting the account: all of that and the account keys. Leaving: the person's stores; the
  core keeps what was opened (see Unresolved).
- The Face ID lock on opening the app is gone: the session in the Keychain is this phone's alone.

## Calls the design left open

1. **Leaving keeps the core's store.** ACCOUNTS.md section 7 says each phone keeps what it opened
   as a read-only archive, and a reopen within the 7 days carries on from it (the e2e test relies
   on that). Leaving erases the person's other stores; "Delete what's on this phone" (Your data)
   erases the archive.
2. **The notification preferences item** is `notify-prefs` with `{kinds: {chat, signals, notes,
   jar, games, reminders}}`, all on until changed. The sender's core reading it before asking for
   a push comes with the items in phase 4.
3. **The name and picture** stay on the phone across leaving (they're the person's own), so the
   next invite doesn't ask again.
4. **No passcode on the phone:** the leave and delete confirmations fall back to the sheet's own
   button (there is nothing for Face ID or a passcode to check).

## Waiting on the owner's Apple and domain steps

Real Sign in with Apple and passkeys can't finish until these are done (the Simulator run used the
development sign-in):
1. In the Apple Developer account, the app id `love.ilov3u.app` with the Sign in with Apple and
   Associated Domains capabilities, and a provisioning profile that includes them.
2. The Team ID in the git-ignored `Signing.local.xcconfig` for the iPhone build, and as the
   `APPLE_TEAM_ID` setting of the website's build on Vercel, so the build writes
   `/.well-known/apple-app-site-association`.
3. The domain `ilov3u.love` pointing at the website, serving that file over HTTPS as JSON with no
   redirect (`vercel.json` sets the type).
4. The server's Sign in with Apple settings (the client ids, and the key id and key text that sign
   the client secret, for revoking at deletion), and the passkey relying party (default
   `ilov3u.love`).
5. For reports: the moderation key pair made on the laptop (phase 2c's `keygen.mjs`) and its public
   half in the server's settings.

## Tests

- `scripts/test-app-accounts.mjs` (9): invite links (both forms, everything else refused), the
  memory-only hold, the countdown, the zip (CRC-32 check value; `unzip` reads every file back),
  the association file and `vercel.json`, the session (one refresh for many requests, refusal
  reasons, no retry loops), and the release build's missing development sign-in.
- `scripts/test-ios-guard.mjs` adds: the Keychain names the extensions read match the ones the app
  writes, and the entitlements and passkey relying party name the brand's domain.
- `scripts/test-core-vectors.mjs`: the report vectors open with the moderation tools.
- Swift: `npm run test:core-ios` (the package: CoreHost, vectors, report sealing, the Apple and
  passkey requests) and `npm run test:keychain-ios` (the host app).
- **The scripted run** (`npm run ios:flow`, `scripts/ios-flow.mjs` with `ios/FlowTests`): two
  Simulators, the app signed to run locally, a development bundle against the real API on a
  throwaway database; XCUITest drives each step and a screenshot follows each one. Deep links (the
  invite, a settings screen) are opened with `simctl openurl` just before a step, the way iOS hands
  a link to the app; the invite uses the app's own `ilov3u://pair#…` form, since the universal link
  needs the real domain.

  The steps run one at a time, one phone after the other, and each first waits for the app to be in
  front with its web view and the words it expects on screen. A step that never started (the app
  not in front, or XCTest's "has not loaded accessibility") is tried once more and listed as
  retried; words missing from the screen fail it at once. Face ID is enrolled on both Simulators,
  and the leave step answers iOS's check with a matching face. The test server can log each request
  (`ILOV3U_TEST_LOG`: time, method, path, status and a short hash telling the two sessions apart,
  never a token); the reopen step reads it.

  The run, on two iPhone 17 Simulators (iOS 26.3, x86_64), 19 steps, all passed with no retries
  (`~/ilov3u-agent/reports/p2d-shots/`, a screenshot per step and `results.json`, kept on the
  iMac):
  1. both sign up (development sign-in, birth year, "Keep my recovery code myself", a name);
  2. A makes an invite (link, countdown), B opens it and joins;
  3. both read their safety codes: 60 digits, equal on both phones; both choose "Compare later";
  4. each phone shows the other's name, sent sealed through the space (a message each way);
  5. A leaves (no block; Face ID), and B sees the space closed;
  6. A asks to reopen, B accepts, A's Space screen reads open again, and the server's log shows A's
     phone taking its welcome to the new group and sending its card through it;
  7. B deletes their account, and A sees the space closed.

  The safety code isn't offered again after a reopen: it belongs to the two accounts' keys, which
  a reopen doesn't change.

## What the scripted run found (fixed)

1. **Settings → Space didn't follow the partner.** Leaving and asking to reopen never showed on the
   partner's phone until the app restarted. The app now asks for the space's state again whenever
   it comes to the front (React Query's focus follows Capacitor's `appStateChange`, since the web
   view doesn't reliably say), every 15 seconds while Settings → Space is open, and on the server's
   `space` event while the chat is open.
2. **A note on Settings → Space outlived what it said** ("Asked…" stayed after the partner had
   deleted their account). A note now belongs to the space's state it was written for.
3. **A store whose Keychain key is gone** (the Keychain reset while the App Group folder stayed)
   failed every start; CoreHost now starts an empty one (`CoreHostTests`).
4. **Confirming it's you** is skipped only on a phone with no passcode; anything else that keeps
   Face ID or the passcode from being asked now refuses instead of going ahead.

## Counts at the handoff

`npm test` 597 of 597 (leak check 0, 20 allowlisted); `cargo test` 45 passed, 0 failed, 3 ignored
(the end-to-end scenarios 6 of 6), wasm32 and `cargo deny` clean, bindings and licences current;
XCTest: the package 17 of 17 (sign-in requests 8, CoreHost 4, vectors 2, report sealing 3), the
host app's Keychain 3 of 3; `test:ios-guard` 7 of 7; the scripted run 19 of 19; `npm run build`
with no development sign-in in the bundle; Debug and stripped Release Simulator builds with no
warnings; the Release app's leak check 0 (8 allowlisted).

## Left open

1. **A Face ID app lock.** The source app's lock on opening (behind its passphrase sign-in) is
   gone: the session in the Keychain belongs to this phone alone. ENCRYPTION.md section 2 calls an
   app lock optional; it isn't built. Face ID now confirms leaving and deleting.
2. **On the website** the session stays in `sessionStorage` until the web version (phase 11).
3. **The partner's changes reach an open app** when it comes to the front, every 15 seconds on
   Settings → Space, and through the live channel only while the chat is open; one live
   connection for the whole app comes with the chat (phase 5).
4. **Real Sign in with Apple, passkeys and universal links** wait for the owner's steps above; the
   run used the development sign-in and the `ilov3u://pair#…` form.
5. **No passcode on the phone** (the leave and delete confirmations fall back to the sheet's
   button) isn't reachable on these Simulators, which report a passcode; it's checked at the
   iPhone sign-off.
