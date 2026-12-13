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
