# Before the App Store release

TestFlight builds don't need this list; the App Store release does. Work through it in order, on the
day the release is prepared, after the build is uploaded and before **Submit for Review** in App
Store Connect. Every step is the owner's or names who runs it.

## 1. The legal pages are published, and the app shows the same text

```sh
node scripts/check-store-ready.mjs
```

It stops (exit 1) unless `https://ilov3u.love/privacy`, `/terms` and `/support` each answer **200**,
and the app's own pages (`/api/pages/<name>/text`, what the legal sheet in the app loads) carry the
**same version** as the website's (the page's `ilov3u-page-version` mark). A 503 means one of the
seven `LEGAL_*` values is unset or not plain words: [deploy.md step 11](deploy.md). It only reads
those six addresses.

**Don't submit until it prints "Ready".** The release can't go out while the terms can't be read.

## 2. Sign-up opened by itself

While a `LEGAL_*` value is unset, the server makes new accounts only through Sign in with Apple from
the app (the identity token's audience is exactly `love.ilov3u.app`), and refuses a new passkey
account with "sign-up opens soon ♡" (`server/auth/signupGate.js`). Once step 1 passes, the gate is
open with no new build. Check it once on the website: making an account with a passkey works.

## 3. Before the limits are switched on

`LIMITS_ON` (`shared/limits.js`) is off. Before it's switched on:

- **The free candle a day counts the same from both places:** the shrine's ledge in the app and
  "light one back" on a candle's notification (`RustCore.lightCandle`, which skips the limits
  module today). Two candles in a day from the lock screen must count as the ledge counts them.

## 4. Copy and promises

- **GIFs:** `KLIPY_CONFIRMED_NO_ADS` in `server/pages.js` flips to `true` only with Klipy's written
  answer; until then the policy says what Klipy's own policy allows.
- **The policy's sentences that wait for a fix** (LEGAL-AUDIT.md A2): each is true in the build being
  submitted, or the sentence is changed first.

## 5. The build itself

- Dynamic Type (the pre-launch QC list, #276): check that reading text follows the phone's text size
  (a native bridge and one CSS scale for reading text, capped at 1.3).
- The SDK: from April 2027 App Store uploads need the iOS 27 SDK (Xcode 27). Apple's upload
  currently warns about it (90725).
- The archive and upload scripts' own checks pass (`scripts/ios-archive.mjs`, `scripts/ios-upload.mjs`):
  leaks 0, symbols included, the moderation key pinned.

## 6. Open items: fixed before the release (#370)

Each needs code or a run before the release; none is in build 8. Tick it here when it lands.

- [ ] **A restore makes everyone a new device (the 2b fault again, for everyone at once).** After a
  restore, every phone's newer session is unknown to the database, so `previousDevice`
  (`server/auth/tokens.js`) finds nothing: every sign-in makes a second device (D2) while the phone's
  core stays the first (D1), and messages stop. Fix: **in restore mode only**
  (`RESTORED_FROM_BACKUP=1`), let the sign-in name its old device id, and reuse that device when it's
  the same person's own live device (never another person's, never a revoked device).
- [ ] **A lost answer makes a new device.** If a sign-in's answer never reaches the phone,
  `startSession` has already revoked the session the phone sent as `previous`, so the retry finds it
  revoked and makes a new device. Fix: accept a `previous` that was revoked by a sign-in on that same
  live device (and by nothing else: a sign-out, a suspension with `--erase` or a closed account still
  refuse it).
- [ ] **One restore drill, on a copy of the database, with two simulators.** Back up; send messages
  both ways; restore the copy (with step 1 of the restore section below); sign in again on both
  phones; send both ways again. The encrypted group on the server is then older than the phones'
  too, which nobody has tried yet: say what happens to messages sent after the backup.
- [ ] **The report's item checkboxes** (`src/world/me/AccountScreens.jsx`, the items to report) in
  the same style as its reason rings (`MeSection.css`, `input[type="radio"]`); with lists/80.

## Restoring the database from a backup (any time, release or not)

A backup doesn't know the sessions made after it. Without this step, every phone that refreshed since
the backup hears "signed out" and erases what it holds (#359 2a). So, **first, before the server goes
back online:**

1. **Set `RESTORED_FROM_BACKUP=1`** on the server's Railway service (the owner, in Railway's
   settings for ilov3u's own project). With it on, a refresh token the database doesn't know, or one
   it thinks was already used, is answered as run out (`expired: true`) and nothing is revoked
   (`server/auth/tokens.js` `refreshSession`). Each person signs in again, and their phone keeps its
   store for them. The server says so in its log at every start while it's on.
2. Then restore the database and bring the server back. Check the log line from step 1 is there.
3. **Leave it on for at least 60 days** (the longest a session the backup doesn't know can live in a
   phone), then unset it. While it's on, a refresh token used twice no longer signs its device out.
