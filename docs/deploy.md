# Deploying ilov3u

Phases 6a–6c. This is how ilov3u goes to production: what runs where, every setting by name, and the
owner's steps in order. No value of a secret appears here or anywhere in the repository. Where a
step needs one, it says where the value comes from and where it goes.

## What runs where

| Piece | Where | What |
|---|---|---|
| The server and the site | **Railway**, one service, **one replica**, at `https://ilov3u.love` | `npm run serve` (`scripts/serve.mjs`): the API under `/api`, the built site (`dist/`), the held pushes every 30 s, the hourly sweep |
| The daily job | **Railway**, a second service (cron) | `node scripts/cron-daily.mjs` at 04:00 UTC: calls `POST /api/jobs/daily` with the cron secret |
| Database | **Supabase** (ilov3u's own project) | Postgres. The server connects as the tables' owner |
| Sealed files | **Supabase Storage**, the private bucket `media` | Ciphertext only: `spaces/<space id>/<object>` and `reports/<object>` |
| Live events | **Ably** | Ids, counters, timing, and sealed messages on their way (`ILOV3U_SEALED_LIVE=0` leaves those out). Each phone gets a 15-minute token to listen on its own space |
| Pushes | **Apple** (APNs) | Token auth from the server |
| Reports | **The owner's laptop** | `scripts/moderation/` with the moderation private key |
| App updates | **The signing Mac** | `scripts/sign-app-bundle.mjs` with the signing key |

**Why Railway serves the site too, and Vercel isn't needed at launch.** The iPhone app talks only to
`https://ilov3u.love/api`: a Release build and its extensions are pinned to that host. Serving the
site and the API from the same Railway service gives:

- **one origin**: nothing to proxy, and no request or time limits from a proxy in the middle;
- **one known proxy hop** in front of the server (Railway's edge), so the per-address limits count
  the right address (`TRUST_PROXY_HOPS` = 1);
- **no second public address** that could reach the API without going through that hop.

`scripts/serve.mjs` serves `/.well-known/apple-app-site-association` as JSON. It never caches the
page or `/app-bundle/latest.json`, and caches `/assets/*` for a year (`scripts/site.mjs`).

**The security headers** (setup 2g; `scripts/site.mjs`, `securityHeaders`). Every response, the
API's included, carries:

| Header | Value |
|---|---|
| `Content-Security-Policy` (the site) | `base-uri 'self'; object-src 'none'; form-action 'self'; frame-ancestors 'none'` |
| `Content-Security-Policy` (`/api/*`) | `default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains`, in production only (`ILOV3U_ENV=production`); no preload |
| `X-Frame-Options` | `DENY` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `no-referrer` |
| `Permissions-Policy` | `camera=(), geolocation=(), microphone=(self), payment=(), usb=(), browsing-topics=()` |

- The page's `img-src` and `media-src` stay in its meta tag (`shared/contentPolicy.js`). They depend
  on the build's API origin, and the iPhone app's page is local, so the meta tag is the only policy
  that reaches the app. A meta policy can't say `frame-ancestors`, so that goes in the header.
- `/privacy`, `/terms` and `/support` keep their own, stricter policy (`server/pages.js`).
- Before 2g, `serve.mjs` sent none of these: only the site's files had `nosniff`, and the API had
  nothing. It wasn't `NODE_ENV`, `ILOV3U_ENV` or Railway's proxy: they were never written.

Vercel comes back with the web app (phase 11). Until then it serves nothing. If `ilov3u.love` is
connected to a Vercel project today, remove the domain there before connecting it to Railway
(step 7).

**One instance.** The rate limits, the daily push cap and play together's "here" are kept in the
server's memory (ACCOUNTS.md section 11), so production runs exactly one replica. Two replicas
would each count on their own. Moving these counters to Postgres comes after launch. During a
deploy, Railway briefly runs the old and new copies side by side. That's harmless: the held pushes
are claimed once, and the sweeps can run twice.

## Every setting, by name

### Railway: the server service

| Variable | Value or source |
|---|---|
| `ILOV3U_ENV` | `production` |
| `NODE_ENV` | `production`. The server refuses to start in production without it (phase 6a) |
| `SITE_URL` | `https://ilov3u.love` |
| `TRUST_PROXY_HOPS` | `1`: Railway's edge adds one `X-Forwarded-For` entry. Check it in step 9 |
| `PORT` | `8080`: the port the server listens on (`scripts/serve.mjs`), set here so it is known before the first deploy. The custom domain's target port is the same number (step 7.4) |
| `DATABASE_URL` | Supabase: the **transaction pooler** connection string (port 6543), user `postgres.<project ref>` |
| `DATABASE_MIGRATE_URL` | Supabase: the **session pooler** connection string (port 5432), the **same user** |
| `SESSION_SECRET` | A new random secret, 32+ characters (see "Making a random secret") |
| `SUB_HASH_SECRET` | A new random secret, 32+ characters. Set it once and never change it |
| `APPLE_CLIENT_IDS` | `love.ilov3u.app` |
| `APPLE_TEAM_ID` | Your 10-character Team ID. The build also reads it to write the association file |
| `APPLE_KEY_ID` | The Sign in with Apple key's id (step 1) |
| `APPLE_PRIVATE_KEY` | That key's text, pasted whole |
| `PASSKEY_RP_ID` | `ilov3u.love` |
| `PASSKEY_ORIGINS` | `https://ilov3u.love` |
| `APNS_KEY` | The push key's text, pasted whole (step 1) |
| `APNS_KEY_ID` | The push key's id |
| `APNS_TEAM_ID` | Your Team ID |
| `APNS_BUNDLE_ID` | `love.ilov3u.app` |
| `MODERATION_PUBLIC_KEY` | Printed by `keygen.mjs` on the laptop (step 2). 43 characters, and the same key as `BRAND.moderation.publicKey` in `shared/brand.js`; the server refuses anything else (phase 6d) |
| `MEDIA_STORAGE` | `supabase` |
| `SUPABASE_URL` | `https://<project ref>.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API keys: the service-role (secret) key. Railway only: it never goes on the laptop (a report's files come through the ops route, step 2) |
| `MEDIA_BUCKET` | `media` |
| `ABLY_API_KEY` | Ably: the key made in step 5 |
| `CRON_SECRET` | A new random secret, 32+ characters |
| `OPS_KEY_SHA256` | The SHA-256 of your ops key (see "Making a random secret"). Without it `/api/admin/*` answers 404, and the laptop can't open a report's files or close a report |
| `DEMO_PARTNER_KEY_SHA256` | Optional, for App Review only: the SHA-256 of the demo partner's key (`tools/demo-partner/README.md`). It lets "mochi" make and sign in its own demo accounts (`/api/demo/*`, demo accounts only). Unset, those routes answer 404 |
| `KLIPY_APP_KEY` | Phase 6c: KLIPY's app key (step 10). Signed-in phones get it and search KLIPY themselves. Without it, the GIF picker says GIFs aren't switched on yet |
| `SIGNUP_PASSKEY_UNTIL` | Optional (#408): an ISO time such as `2026-12-15T10:00:00Z`, at most 24 hours ahead. Until then a **passkey** may make a new account while the sign-up gate is closed (a second test account, e.g. on an iPad with the same Apple ID). Missing, unreadable, past or further ahead: closed, as before. Remove it once the account exists |
| `REVENUECAT_WEBHOOK_SECRET` | Optional until plus is on (lists/83): a new random secret, 32+ characters. In RevenueCat → Integrations → Webhooks, the URL is `https://ilov3u.love/api/webhooks/revenuecat` and the Authorization header is `Bearer <this secret>`. Without it (or the next one) the webhook answers 503 and plus stays off |
| `REVENUECAT_SECRET_KEY` | RevenueCat → API keys: a **secret** (v1) key. Railway only. The server re-fetches each customer with it, never trusting a webhook's body alone |
| `REVENUECAT_IOS_KEY` | RevenueCat → API keys: the app's **public** iOS key (`appl_…`). Signed-in phones get it from `GET /api/plus`, so it needs no new build |
| `PLUS_SANDBOX_USERS` | Optional: comma-separated ilov3u user ids (TestFlight and App Review accounts) whose **sandbox** purchases may unlock plus in production. Everyone else's sandbox purchases unlock nothing here |
| `GIF_PRIVATE_MODE` | Unset (off) at launch. `1` only after KLIPY says in writing that ilov3u may keep copies: then the sender's phone seals each GIF into the message (step 10) |
| `REPORT_ALERT_URL` | Optional (phase 6b): where a new report is announced to you, `https://ntfy.sh/<topic>`; the laptop makes the topic at deploy (see "The new-report alert" in step 2). Without it, check with `fetch.mjs --open` |
| `LEGAL_OWNER_NAME` | Phase 6c: your legal name, as the privacy policy and terms name the operator (step 11) |
| `LEGAL_POSTAL_ADDRESS` | The postal address the policy and terms publish |
| `LEGAL_CONTACT_EMAIL` | The contact email the pages publish (a mailbox you read) |
| `LEGAL_CONTACT_PHONE` | The contact phone number the terms and Help & contact publish |
| `LEGAL_US_STATE` | The US state whose law governs the terms |
| `LEGAL_EFFECTIVE_DATE` | The date the policy and terms take effect, as words (for example "1 March 2027") |
| `LEGAL_BACKUP_RETENTION` | How long the database host keeps its backups (for example "7 days"; step 4.6) |
| `APP_UPDATES` | Unset at launch. `1` once signed updates are checked (step 3) |

Leave unset in production: `APP_ORIGINS`, `MEDIA_DIR`, `VITE_API_ORIGIN`, `APP_BUNDLE_VERSION`,
`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `VITE_VAPID_PUBLIC_KEY` (web push comes with
the web app) and `MUSICBRAINZ_USER_AGENT` (unused: the phone looks songs up itself). Railway sets
`RAILWAY_GIT_COMMIT_SHA` itself.

`npm run check:production`, run with these variables, lists any that are missing or wrong, by name
only, and passes only when **every** one is set (phase 6d): `CRON_SECRET`, `APPLE_TEAM_ID`,
`APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` (the key that revokes Apple's access when an account is
deleted), `MODERATION_PUBLIC_KEY` and the pin in `shared/brand.js`, the three `APNS_*`, the Supabase
pair (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`), `DATABASE_MIGRATE_URL`, `KLIPY_APP_KEY` and the
seven `LEGAL_*`. Run it before every deploy.

The server runs the same checks at boot, but more gently:

- **It won't start** in production without `CRON_SECRET`, `MODERATION_PUBLIC_KEY` (equal to the
  pin, once the pin is set), the Apple revoke key (`APPLE_TEAM_ID`, `APPLE_KEY_ID`,
  `APPLE_PRIVATE_KEY`), or with any other value wrong (secrets, `SITE_URL`, half a Supabase pair).
- **It starts and warns**, by name in its log, without the `APNS_*`, the Supabase pair,
  `DATABASE_MIGRATE_URL`, `KLIPY_APP_KEY` or the brand pin: pushes, uploads or GIFs stay off until
  they're set.
- **It starts without the `LEGAL_*`** values, and until all seven are set `/privacy`, `/terms` and
  `/support` answer "This page isn't published yet" (503).

### Railway: the cron service

| Variable | Value or source |
|---|---|
| `SITE_URL` | `https://ilov3u.love` |
| `CRON_SECRET` | The same as the server's: the reference variable `${{server.CRON_SECRET}}` (the server service is named `server`) rather than a copy |
| `RAILPACK_INSTALL_CMD` | `mkdir -p /app/node_modules && node --version`: Railpack's install step installs nothing for this service (step 7.5). Not a bare `node --version`: Railpack's deploy step copies `/app/node_modules`, and without the folder the build fails ("not found", setup 2h) |

After renaming a service, re-check every `${{service.VAR}}` reference to it: a reference names the
service, and one entered before the rename doesn't resolve after it (setup 2h: the cron's
`${{server.*}}` references were entered while the server was still "ilov3u Server", and had to be
set again).

### Supabase, Ably, Vercel

- **Supabase** and **Ably** have no variables of their own. Their values go into Railway as listed
  above.
- **Vercel:** none at launch.

### The iPhone build

| Where | Setting |
|---|---|
| `ios/App/Config/Signing.local.xcconfig` (git-ignored; copy the `.example`) | `DEVELOPMENT_TEAM`: your Team ID |
| `ios/App/Config/Base.xcconfig` (committed) | `ILOV3U_API_HOSTS` = `ilov3u.love` (Release builds talk to it only); `ILOV3U_APS_ENVIRONMENT` = `development` for Debug, `production` for Release |
| `shared/brand.js` (committed) | `BRAND.moderation.publicKey`: the moderation key's public half (step 2, phase 6d). The app seals reports only to it and stops offering reports if the server's key differs. Set it **before the first archive** |
| `shared/brand.js` (committed) | `BRAND.updates.publicKey`: the signing key's public half (step 3) |

### The owner's laptop (moderation)

These are set in the terminal for one session, never saved in a file and never printed:

- `DATABASE_URL`: the moderator role's session-pooler connection string (step 4);
- `ILOV3U_OPS_KEY` (your ops key) and `ILOV3U_API` (`https://ilov3u.love/api`), for a report's
  files and for closing a report: the server mints a link to each file that lasts 5 minutes.

The service-role key never leaves Railway (phase 6d).

See `scripts/moderation/README.md`.

## Making a random secret

In your own terminal (Node 22 or later). Each run prints a new one. Paste it straight into
Railway's variable and nowhere else:

```sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

**The ops key.** Its hash goes in Railway; the key itself goes in your password manager. This
prints both, once:

```sh
node -e "const c=require('node:crypto');const k=c.randomBytes(32).toString('base64url');console.log('ops key (password manager only):',k);console.log('OPS_KEY_SHA256:',c.createHash('sha256').update(k,'utf8').digest('hex'))"
```

## The owner's steps, in order

### 1. Apple

In the Apple Developer account (Certificates, Identifiers & Profiles):

1. **The App ID `love.ilov3u.app`** needs these capabilities:
   - Sign in with Apple;
   - Associated Domains;
   - Push Notifications;
   - App Groups: `group.love.ilov3u.app` **only** (see below);
   - under App Services, **MusicKit** (the song picker uses the phone's MusicKit; no MusicKit key or
     token is needed);
   - **Declared Age Range** (phase 6b): the age question asks Apple first on iOS 26
     (`com.apple.developer.declared-age-range` in `ios/App/App/App.entitlements`);
   - **Sensitive Content Analysis** (phase 6b, guideline 1.2): received photos and videos blur
     with a tap to view when the person has Sensitive Content Warnings on
     (`com.apple.developer.sensitivecontentanalysis.client` = `analysis`).

   A build signed with a profile that lacks either capability fails to install, so add both before
   the first archive.

   The three extensions each need an App ID with **App Groups** (`group.love.ilov3u.app` only):
   - `love.ilov3u.app.notifications` (the notification service);
   - `love.ilov3u.app.notecard` (the notification card);
   - `love.ilov3u.app.widgets`.

   **Only ilov3u's group on all four** (setup 2b). Apple copies every group assigned to an App ID
   into each profile it makes for it, development and App Store alike, and the profile ships inside
   the app (`embedded.mobileprovision`), where anyone can read it. A group of another app of the
   team, assigned here too, would ship its name in ilov3u: the archive's leak check refuses such a
   build ("don't upload"). To fix one: Identifiers → each of the four `love.ilov3u.app*` App IDs →
   App Groups → Configure → leave only `group.love.ilov3u.app` ticked → Continue → Save (Apple
   warns that the profiles become invalid: that's expected; the next signed archive makes new ones).
   Don't change any other app's identifiers.
2. **The Team ID** (top right of the account, 10 characters) goes in two places:
   - `DEVELOPMENT_TEAM` in `ios/App/Config/Signing.local.xcconfig` on the Mac that builds;
   - `APPLE_TEAM_ID` and `APNS_TEAM_ID` in Railway.
3. **A key for Sign in with Apple** (Keys → new key → Sign in with Apple, configured for the App ID
   `love.ilov3u.app`):
   - download it once;
   - put its key id in `APPLE_KEY_ID` and its text in `APPLE_PRIVATE_KEY`;
   - then delete the download. The server uses it to revoke Apple's link when someone deletes their
     account.
4. **A key for push** (Keys → new key → Apple Push Notifications service):
   - download it once;
   - put its key id in `APNS_KEY_ID` and its text in `APNS_KEY`;
   - delete the download.
5. **Sign in with Apple's server-to-server notifications.** Under the App ID's Sign in with Apple
   settings, set the endpoint to `https://ilov3u.love/api/auth/apple/notifications`.
6. **The association file on `ilov3u.love`.** Apple checks the domain vouches for the app before
   passkeys and invite links work. Railway's build writes
   `/.well-known/apple-app-site-association` when `APPLE_TEAM_ID` is set. After the first deploy,
   "9. Checks after the first deploy" below checks it is served as JSON with no redirect.
7. **App Store Connect:**
   - the app record for `love.ilov3u.app`;
   - the 18+ age rating (questionnaire);
   - **Export compliance** (phase 6b). `ITSAppUsesNonExemptEncryption` is NO in
     `ios/App/App/Info.plist`, so App Store Connect doesn't ask with each build. If it asks for the
     app (App Information → App Encryption Documentation, or a build's "Missing Compliance"):
     - Does your app use encryption? **Yes.**
     - Which algorithms? **Standard encryption algorithms instead of, or in addition to, using or
       accessing the encryption within Apple's operating system** (MLS, X25519, Ed25519, AES-GCM,
       SHA-2, HKDF: ENCRYPTION.md section 9). Not proprietary.
     - Will it be available in France? **No.** France stays off in Pricing and Availability at
       launch; turning it on later needs the French encryption declaration first.
     - No documents to upload, and no CCATS.
   - **App Privacy** (phase 6b): the answers match `ios/App/App/PrivacyInfo.xcprivacy`. Data used
     to track you: none. Data linked to you, for App Functionality only: User ID, Device ID,
     Product Interaction, Other Diagnostic Data, Other Data Types. Data not linked to you: Search
     History (GIF searches: since phase 6c the phone sends them straight to KLIPY, with no
     customer id; our server never sees them). Contact Info: none (no email, decision A2). The
     sealed space content isn't "collected": the server can't read it (ENCRYPTION.md section 7).
   - **The URLs** (phase 6c): Privacy Policy URL `https://ilov3u.love/privacy`; Support URL
     `https://ilov3u.love/support`. The Terms of Use are at `https://ilov3u.love/terms` (the app
     links them at sign-in); to use them as the app's licence agreement instead of Apple's standard
     one, paste their text under App Information → License Agreement. Set them once step 11's pages
     answer.
   - **App Review** (phase 6b): the review invite below, and the notes.
8. **Uploading a build** and **the review invite** come last (step 12): the build carries the
   moderation key's pin (step 2) and the update key (step 3), and the review invite needs the
   deployed server (step 9).

### 2. The moderation key, on the laptop

Copy the `scripts/moderation/` folder to the laptop, then in that folder:

```sh
node keygen.mjs
```

- It writes the private key to `~/.ilov3u-moderation/moderation.key` (0600), which never leaves the
  laptop.
- It prints only the public key. It goes in two places (phase 6d):
  - `MODERATION_PUBLIC_KEY` in Railway;
  - `BRAND.moderation.publicKey` in `shared/brand.js`, in a commit of its own, **before the first
    archive** (step 12). The app seals a report only to this pinned key, so nobody who controls the
    server or its settings can swap in a key of their own.
- Until the pin is set, a production build says "Reporting isn't available yet", `check:production`
  lists it and a signed archive won't start. If Railway's key differs from the pin, the server won't
  start, and an app that meets such a server says "Reporting is paused" instead of sealing to it.
  App Review needs reporting, so do this before submitting.
- A new key later means a new app build: pin it, archive, and set Railway's key once that build
  is out.
- Done in setup 2b: the pin is `ySyYA5G3sAi3VHAx3VU1QuPJJrggNE6pAeL-tFp5ows`, the same as Railway's
  `MODERATION_PUBLIC_KEY`.

**The new-report alert** (phase 6b; optional, no email). The server posts one plain line to an
[ntfy](https://ntfy.sh) topic when a report arrives: "A new report is waiting (Threats). Open
reports: 3." It never names a person, a space or an item; a minor's-safety report comes as urgent.
1. On the laptop, at deploy, make a topic name that nobody can guess: a new random secret (see
   "Making a random secret"). Don't reuse a secret made for anything else, and don't keep it in a
   file.
2. In the ntfy app on your phone, subscribe to that topic on `ntfy.sh` (or on your own ntfy server).
3. In Railway, set `REPORT_ALERT_URL` to `https://ntfy.sh/<the topic>`. The server refuses anything
   but `https://` without a user name or password in it.

Anyone who knows the topic can read the alerts, so treat its name like a password. The line holds
only the reason and a count.

**Legal holds** (phase 6b). A report about child sexual abuse material must be reported to NCMEC
(US 18 U.S.C. 2258A), and what it names must be kept for a year. With your ops key in
`ILOV3U_OPS_KEY` for this terminal only, in `scripts/moderation/`:
- `node hold.mjs --report <report id> --reason ncmec` holds the report's space and the reported
  account, and copies the reported sealed items and their files aside. While the hold is on, the
  space isn't deleted on its day 7 and the account's deletion doesn't finish. The copies stay for
  a year, even after the hold is released, then the daily job deletes them.
- `node hold.mjs --space <id>` or `--account <id>` (with `--reason law_enforcement` or `other`)
  holds without a report.
- `node hold.mjs --list` lists them; `node hold.mjs --release <hold id>` ends one.
- `fetch.mjs` and `read.mjs` fall back to a hold's copy when the space's own items are gone, and
  say so.

### 3. The app-update signing key, on the signing Mac

```sh
node scripts/sign-app-bundle.mjs --init-key
```

1. It writes the private key to `~/.ilov3u-signing/app-bundle-key.pem` and prints the public half.
2. That public half goes into `BRAND.updates.publicKey` in `shared/brand.js`, in a commit of its own,
   **before the App Store build**: the app carries it.
3. Leave `APP_UPDATES` unset at launch.
4. After a deploy, run `node scripts/sign-app-bundle.mjs --purpose fix --commit <release commit>
   --dry-run`, with `<release commit>` the commit step 6 exported. It rebuilds that commit and
   compares it file by file with what `https://ilov3u.love/app-bundle/latest.json` lists.
   - If it matches, set `APP_UPDATES` to `1` and sign for real (the same command without
     `--dry-run`).
   - **The version** is the release commit's own (1.YYYYMMDD.HHMMSS of its commit time). Railway
     builds without git, so it reads it from `mobile/app-commit.json`, which `git archive` filled
     in at the export (setup 2g). Each rebuild of the same release gives the same version and files.
     `latest.json`'s `sourceCommit` names the commit; if it isn't the one given, the signer says
     which to sign and stops.
   - `--trust-live-version` is only for a build without that file (a version from the build time).
   - **Nothing to update** (2h U2): every export gets a version of its own, so a release that changes
     only docs builds the same app files under a new version. The signer fingerprints the files
     (leaving out the version literal and the content hashes in the built files' names) and refuses
     when they are the same as the version it signed last or the store app's built-in bundle. Its
     record of both is `~/.cache/ilov3u-signing/ledger.json`: it writes `signed` after each publish,
     and `scripts/ios-archive.mjs` writes `builtIn` (and `built-in-bundle.json` next to the archive)
     for each signed archive that passes. On a Mac that didn't make the store build, or when the
     uploaded build isn't the last one archived there, pass `--built-in <App.xcarchive or its
     built-in-bundle.json>`. Without a record of the built-in bundle it refuses too.
   - Until a version is signed, phones take nothing: `latest.json` holds no signature, and the
     signature route answers 404 while `APP_UPDATES` is unset. The app downloads only a version
     whose signature verifies with `BRAND.updates.publicKey`, and only files with the signed
     SHA-256s (`src/lib/appUpdates.js`).

### 4. Supabase

1. **The project.** Create one for ilov3u alone, in the region nearest your users. Keep the database
   password in your password manager. From Connect, take the two pooler connection strings:
   - **transaction** (port 6543) → `DATABASE_URL`;
   - **session** (port 5432) → `DATABASE_MIGRATE_URL`.

   Both use the `postgres.<project ref>` user. The tables' owner is the role the migrations ran as,
   and the server must connect as that same role (row-level security, below).
2. **The bucket.** In Storage, create a **private** bucket named `media`:
   - file size limit about 256 MB;
   - no allowed types (everything is ciphertext).
3. **The project URL and service-role key** go into Railway (`SUPABASE_URL`,
   `SUPABASE_SERVICE_ROLE_KEY`).
4. **The Data API.** Under Project Settings → Data API, turn it off (or remove `public` from the
   exposed schemas). Nothing of ilov3u uses it. Migration `0002_lock_data_api` also turns
   row-level security on for every table and takes the `anon` and `authenticated` roles' grants
   away, so the API refuses them even if it is left on.
5. **After the first deploy** (the migrations have run), make the moderation tool's role:
   1. Open the SQL editor and run `server/db/roles/moderator.sql`. It can read only reports, their
      files' rows, legal holds and their copies, and only the sealed items a report names
      (phase 6d). It can't read files: the laptop gets a report's files through the ops route.
   2. Give the role a password in a statement of your own (`ALTER ROLE ilov3u_moderator PASSWORD
      '…'`, with a new random secret).
   3. The laptop connects through the session pooler as `ilov3u_moderator.<project ref>`.
6. **Backups.**
   - On the Free plan there are none: upgrade to Pro for daily backups (7 days), or add
     point-in-time recovery.
   - The database holds the key backups and vaults (sealed). Losing it loses everyone's way back to
     their items on a new phone.
   - Storage objects aren't in database backups. They are ciphertext, and an item whose file is gone
     shows as unavailable.

### 5. Ably

1. Create an app for ilov3u.
2. Make an API key with **publish**, **subscribe** and **presence** on channels `space:*`. The
   server publishes there and mints each phone a token that can only subscribe and be present on
   its own space's channel.
3. Put it in `ABLY_API_KEY`. Without it the app still works, polling every few seconds instead of
   live.

### 6. The first push

The repository on this iMac has the whole history of the build. None of that history leaves it.
The release goes to a **new private remote** as one fresh root commit, made from a clean export of
the release commit's tracked files.

1. On this iMac, with `<commit>` the release commit:

   ```sh
   mkdir -p ~/ilov3u-release && cd ~/ilov3u-release
   git -C ~/ilov3u archive --format=tar <commit> | tar -x
   git init -b main
   git config user.name "$(git -C ~/ilov3u config user.name)"
   git config user.email "$(git -C ~/ilov3u config user.email)"
   git config credential.useHttpPath true
   git add -A
   git commit -m "ilov3u"
   node scripts/check-leaks.mjs
   ```

   - `check-leaks` must pass before anything is pushed.
   - `mkdir -p`: the folder may already hold just `.git`, if the git host's sign-in was set up there
     first (`git init` again is harmless).
   - The two `git config user.*` lines give the commit the repository's own identity. This iMac
     has no global one, and without them git would make one up from the Mac's account and host
     name.
   - `credential.useHttpPath` keeps the git host's token in the keychain for this repository's
     address only.
   - The git host's account name may appear in `.git/config` (the remote) and nowhere in a tracked
     file: it stays on the leak check's list.
2. Create a **private** repository at your git host, with no README, so it is empty, and with
   the **SHA-1** hash algorithm (GitHub's default). A SHA-256 repository refuses this push: "the
   receiving end does not support this repository's hash algorithm" (setup 2b), because every
   repository here is SHA-1. Then:

   ```sh
   git remote add origin <the new private repository's address>
   git push -u origin main
   ```

Later releases: repeat from the next release commit into the same folder, as a new commit on top
(setup 2e ran exactly this). Since setup 2g the export differs from the release commit's tree in
one file: `git archive` writes the release commit and its time into `mobile/app-commit.json`
(`export-subst` in `.gitattributes`), which gives Railway's build the commit's version (step 3):

```sh
cd ~/ilov3u-release
find . -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +   # empty it except .git
git -C ~/ilov3u archive --format=tar <commit> | tar -x
git add -A
git commit -m "ilov3u: <what changed>"
node scripts/check-leaks.mjs
git push origin main
```

Never `--force`: the remote's history only grows.

The private remote's history starts at the first release. Never push the iMac's repository itself,
and never use `--all` or `--mirror`.

**As run in setup 2b** (11 Dec 2026), from release/1.0 at `9b19380`:

```sh
cd ~/ilov3u-release            # held only the owner's .git (credential.useHttpPath already true)
git -C ~/ilov3u archive --format=tar 9b19380680839bff1fc3f71415b4a993366bd87d | tar -x
git init -b main               # "Reinitialized existing Git repository"
git config user.name "$(git -C ~/ilov3u config user.name)"
git config user.email "$(git -C ~/ilov3u config user.email)"
git config credential.useHttpPath true
git add -A
git commit -m "ilov3u"         # e31a88e5567b28b6c7f6bec02cf49e13c5a6f1ad, 1355 files, the same tree as 9b19380
node scripts/check-leaks.mjs   # 0 leak(s), 8 allowlisted hit(s), 1 commit
git remote add origin <the new private repository's address>
git push -u origin main        # refused: the repository was made SHA-256 (step 2); nothing was pushed
```

**Setup 2c**, after the repository was made again as SHA-1: re-exported from release/1.0 at
`6a934df` (deploy.md only, since `9b19380`), with the folder emptied except `.git` and the one
root commit amended (`git add -A && git commit --amend -m "ilov3u"`): `99420aa`, the same tree as
`6a934df`. Then `node scripts/check-leaks.mjs` (0 leaks), `GIT_TRACE_PACKET=1 git push --dry-run
origin main` (the remote says `object-format=sha1`), and `git push -u origin main`: the remote's
`main` is `99420aaf334bf2ba9fedda3c99c96051560b28e0`, one commit.

### 7. Railway

1. **A project for ilov3u**, with two services from the private repository: **`server`** and
   **`cron`**. Each service's settings are set **on the service** (its Settings tab, or Railway's
   API), and the repository holds no Railway config file (setup 2g):
   - **Railway's Config as Code is deprecated**, so ilov3u doesn't use it: Railway's API refuses a
     config-file path ("Config as Code is deprecated");
   - a `railway.json` at the root applies to **every** service from the repository: the cron
     service built the whole app and would have started `npm run serve`;
   - the server's pre-deploy from that file never ran (no migration output; the server logged
     `[held-pushes] Error 42P01`, a missing table, every 30 s). The file had
     `"deploy": { "preDeployCommand": ["npm run db:migrate"] }`. Set on the service, it ran
     ("✓ Migrations applied").

   `test-site.mjs` refuses a `railway*.json`, `railway*.toml` or `railpack.json` at the root, and
   holds the scripts below to this table:

   | Setting | server | cron |
   |---|---|---|
   | Builder | Railpack | Railpack |
   | Build command | `npm run build:deploy` | `node --version` |
   | Pre-deploy command | `["npm run db:migrate"]` | none |
   | Start command | `npm run serve` | `node scripts/cron-daily.mjs` |
   | Cron schedule | none | `0 4 * * *` |
   | Health check path | `/api/health` | none |
   | Restart policy | On failure, 5 retries | Never |
   | Replicas | 1 (us-west2) | none: it runs once a day |

   - **The build** is `npm run build`'s first part, without the dist leak check: that check needs
     this iMac's words file, which never leaves it, and fails closed without it. The leak check on
     the export before every push (step 6) is the gate (setup 2a). It runs on top of Railpack's own
     install (below).
   - **The pre-deploy command** runs in the new deploy's image, before it takes traffic, with the
     **server service's variables**: `npm run db:migrate` connects over `DATABASE_MIGRATE_URL` (the
     session pooler), or `DATABASE_URL` when that isn't set, and refuses to run on any production
     issue (`scripts/migrate.mjs`). If it fails, the deploy stops and the one already live keeps
     serving. Railway's API keeps it as a list, `["npm run db:migrate"]`.
   - **The service is named `server`**: the cron service's reference variable
     `${{server.CRON_SECRET}}` names it. After renaming a service, re-check every
     `${{service.VAR}}` reference to it (setup 2h).

   **Railpack's real build** (the builder above). `railpack plan` (0.46.1, the version Railway ran)
   on a no-`.git` export, with the server's variables and the commands above (setup 2f):
   - **packages:** `mise install` of Node from `.nvmrc` (24.23.0);
   - **install:** the whole tree into `/app` (no `.git`), then `mkdir -p /app/node_modules/.cache`
     and `npm install`, with `CI=true`, `NODE_ENV=production` and `NPM_CONFIG_PRODUCTION=false`, so
     the **dev dependencies are installed** (npm warns "config production Use `--omit=dev`
     instead"); cache `npm-install` at `/root/.npm`;
   - **build:** the tree copied over it, then the build command, with every service variable;
     caches `node-modules` at **`/app/node_modules/.cache`** and `vite` at
     **`/app/node_modules/.vite`**;
   - **runtime:** Railpack's runtime image plus `libatomic1`;
   - **deploy image:** Node, the build step's `/app/node_modules` (dev dependencies included, the
     cache mounts' contents not) and the rest of `/app` (`dist/`, `dist-app/`, the code), with the
     same variables; start `npm run serve`. `npm run db:migrate` runs there before each deploy.

   Three things follow:
   - **Nothing may delete `node_modules` in the build.** The cache mounts sit inside it, and a
     mount point can't be removed: the second deploy's `npm ci --include=dev` (it empties
     `node_modules` first) stopped with "EBUSY ... rmdir '/app/node_modules/.vite'", exit 240. So
     the build is `npm run build:deploy` alone, on Railpack's install; `test-site` refuses `npm ci`
     or a removal of `node_modules` in any build, install or lifecycle step.
   - `prepare` runs in the install. It sets git's hooks path only in the package's own work tree
     and passes quietly anywhere else, even where an install step holds only `package.json` and the
     lock file (Railpack's Node docs describe that for apps without `preinstall` or `postinstall`;
     0.46.1 copies the whole tree here). The first deploy failed on the old `prepare`, a bare
     `git config` ("not in a git directory", exit 128).
   - There's no git in the build. The over-the-air bundle's version comes from
     `mobile/app-commit.json`, which `git archive` filled in with the release commit and its time
     when step 6 exported it (setup 2g): every rebuild of one release gets that commit's version and
     the same files, and the signing Mac's build matches it (step 3). Before 2g the version was the
     build time ("[app-bundle] no git commit to take the version from" in the build log), so every
     rebuild made a new version.

   **Rehearsing it on this iMac** before a push (setup 2f). The Railpack CLI is at
   `~/ilov3u-agent/tools/railpack/bin/railpack` (0.46.1, its SHA-256 checked against the release's
   `checksums.txt` and GitHub's digest). This Mac has no Docker or BuildKit, so `railpack build`
   can't run here: the plan says what Railway will run, and the steps are run by hand on a no-`.git`
   export, with the server's non-secret variables (the block above, one per line in `railway.env`
   outside the folder):
   ```sh
   W=$(mktemp -d) && mkdir "$W/app"
   git -C ~/ilov3u archive --format=tar release/1.0 | tar -x -C "$W/app"
   ENVS=(); while IFS= read -r l; do ENVS+=(--env "$l"); done < railway.env
   railpack plan "${ENVS[@]}" --build-cmd "npm run build:deploy" --start-cmd "npm run serve" -o "$W/plan.json" "$W/app"
   railpack plan "${ENVS[@]}" --build-cmd "node --version" --start-cmd "node scripts/cron-daily.mjs" -o "$W/plan-cron.json" "$W/app"
   cd "$W/app"
   # install, with the plan's variables and an empty npm cache
   env CI=true NODE_ENV=production NPM_CONFIG_PRODUCTION=false npm_config_cache="$W/npm-cache" \
     sh -c 'mkdir -p node_modules/.cache && npm install'
   # the build caches, as real mount points: a disk image on each (rm -rf can't remove them)
   for d in .cache .vite; do
     hdiutil create -quiet -size 256m -fs HFS+ -volname "c$d" "$W/m$d.dmg"
     hdiutil attach -quiet -nobrowse -mountpoint "node_modules/$d" "$W/m$d.dmg"
   done
   env CI=true NODE_ENV=production NPM_CONFIG_PRODUCTION=false $(cat railway.env | xargs) \
     sh -c 'npm run build:deploy'
   for d in .cache .vite; do hdiutil detach -quiet "node_modules/$d"; done   # not in the image
   ```
   Then, against a local Postgres (`initdb`/`pg_ctl` on 127.0.0.1; the server turns TLS off only
   for localhost) and with made-up `SESSION_SECRET`, `SUB_HASH_SECRET`, `CRON_SECRET`,
   `APPLE_PRIVATE_KEY` (any P-256 key), `DATABASE_URL` (with a password; trust auth ignores it)
   and the pinned `MODERATION_PUBLIC_KEY`: `npm run db:migrate`, then `npm run serve`;
   `curl http://127.0.0.1:8080/api/health` answers `{"ok":true}`, and
   `SITE_URL=http://127.0.0.1:8080 CRON_SECRET=<the same> node scripts/cron-daily.mjs` prints
   "[cron] daily job: 200". Setup 2f's run: the install rc 0 (576 packages, all 11 dev
   dependencies), the build rc 0 with both mounts still in place, the migrations applied, health
   200 in 2.1 s, the cron job 200. The old build command on the same mounts failed as on Railway:
   "EBUSY: resource busy or locked, rmdir '.../node_modules/.cache'", exit 240.
2. **Replicas: 1**, set on the server service (the table above); check Settings → Deploy shows 1.
   Don't turn on autoscaling or more regions (see "One instance").
3. **The server's variables**, as listed above.
4. **The custom domain `ilov3u.love`** on the server service:
   - add it with target port **8080**, the `PORT` above. A target port that isn't the one the
     server listens on gives 502s;
   - set the DNS records Railway shows at the domain's registrar, the CNAME and the TXT
     verification record (both are needed);
   - at the apex, use a CNAME-flattening or ALIAS record;
   - HTTPS is Railway's.
5. **The cron service.** The second service from the same repository, with the settings in the
   table above, set before its first deploy:
   - it builds nothing: Railpack still installs the packages (the same install step as above),
     then `node --version` as the build; it starts `node scripts/cron-daily.mjs` at 04:00 UTC
     (`0 4 * * *`) and never restarts;
   - lighter: the service variable `RAILPACK_INSTALL_CMD` set to
     `mkdir -p /app/node_modules && node --version` replaces that install, so nothing is installed.
     `scripts/cron-daily.mjs` imports nothing (it uses Node's own `fetch`), so it needs no packages.
     The folder must exist: Railpack's deploy step copies `/app/node_modules` into the image, and a
     bare `node --version` failed the build there ("not found", setup 2h). With the folder made,
     the build works;
   - its two variables, as listed above.

### 8. Vercel

Nothing at launch (see "What runs where"). If `ilov3u.love` is connected to a Vercel project,
remove it there before step 7.4.

### 9. Checks after the first deploy

- `https://ilov3u.love/api/health` answers `{"ok":true}`. Railway's health check uses the same route.
- **The security headers** (setup 2g): `curl -sI https://ilov3u.love/` and
  `curl -sI https://ilov3u.love/api/health` each show `strict-transport-security`,
  `content-security-policy` (with `frame-ancestors 'none'`), `x-frame-options: DENY`,
  `referrer-policy: no-referrer`, `permissions-policy` and `x-content-type-options: nosniff` (the
  table in "What runs where").
- `curl -sI https://ilov3u.love/.well-known/apple-app-site-association` gives 200,
  `content-type: application/json`, and no redirect.
- **The address check.** `TRUST_PROXY_HOPS`, with the ops key in your terminal:
  ```sh
  curl -s -H "Authorization: Bearer $OPS_KEY" -H "x-ilov3u: 1" https://ilov3u.love/api/admin/client-address
  ```
  On Windows, use `curl.exe` (in Windows PowerShell 5.1 `curl` is another command) and the
  PowerShell variable:
  ```powershell
  curl.exe -s -H "Authorization: Bearer $env:ILOV3U_OPS_KEY" -H "x-ilov3u: 1" https://ilov3u.love/api/admin/client-address
  ```
  The same goes for the `curl -sI` check above.
  - `address` must be your own public address, with `forwardedEntries` 1 and `trustProxyHops` 1.
  - If `address` is Railway's instead of yours, raise `TRUST_PROXY_HOPS` by the number of extra
    entries.
- Railway's deploy log shows the migrations ran (`0000_init`, `0001_report_files`,
  `0002_lock_data_api`, `0003_legal_holds`, `0004_away_devices`, `0005_report_closed_at`).
- **The pages** (phase 6c): `https://ilov3u.love/privacy`, `/terms` and `/support` answer 200, with
  your values where the placeholders were and no "[LEGAL_… is set at deploy]" anywhere. On the
  phone, the sign-in screen's "Privacy Policy" and Me → account → Help & contact open them.
- **GIFs** (phase 6c): the chat's GIF picker shows trending GIFs, "Search KLIPY" and "GIFs come from
  KLIPY, which sees your device's network address"; a GIF sent shows on the partner's phone.
- Run the moderator role script (step 4.5). Then a test report about a photo, from two test
  accounts, opens on the laptop, with `DATABASE_URL`, `ILOV3U_OPS_KEY` and `ILOV3U_API` set for
  that terminal (see "The owner's laptop"):
  - `node fetch.mjs <id> --out <folder>` (the files come through the ops route's 5-minute links);
  - then `node read.mjs <folder>` says VERIFIED and MATCHES;
  - then `node close.mjs <id>` closes it (phase 6d). A closed report and its files are deleted 2
    years after closing, unless a legal hold names it.
- The next morning, the cron service's log shows `[cron] daily job: 200`.
- The same morning, the web service's log shows one `[live-check]` line (#366): the daily job
  revokes the tokens of a client id that belongs to nobody, then says one empty message on
  `check:live`, a channel no phone can listen to. `[live-check] publish ok, revoke ok` means the
  key works and its "revocable tokens" is on. Otherwise the failed part carries Ably's code
  (`revoke failed <code>`), never the key, its name, an id or Ably's words. `publish` and
  `endLive` log `[live] publish failed <code>` or `[live] revoke failed <code>` too, at most once a
  minute for each code. The check never fails the job.

### 10. KLIPY (GIFs)

GIFs come from [KLIPY](https://klipy.com) in its direct mode (phase 6c): each phone searches KLIPY
with the app's key and loads GIFs from KLIPY's media host. KLIPY sees the phone's network address and
the search words, never who searched (no customer id is sent); the picker says so. A GIF message
holds the GIF's KLIPY slug and address, sealed.
1. Make the KLIPY partner account and an app for ilov3u (your own sign-up: the builder never makes
   accounts). Keep ads **off** for the app.
2. Put the app key in Railway as `KLIPY_APP_KEY`. Leave `GIF_PRIVATE_MODE` unset.
3. Ask KLIPY in writing (a) that ilov3u's searches aren't used for advertising and (b) whether ilov3u
   may keep a sealed copy of a sent GIF. Until (a) is confirmed, the privacy policy's section 9 says
   that KLIPY's own policy allows it (`server/pages.js`, `KLIPY_CONFIRMED_NO_ADS`: the builder flips
   it once you forward the answer). Only with (b) in writing, set `GIF_PRIVATE_MODE` to `1`: then the
   partner's phone never contacts KLIPY.

### 11. The website's pages

`/privacy`, `/terms` and `/support` (Help & contact) are served by the server itself from
`server/content/pages/`: your two documents as you sent them (their draft notes, the "(DRAFT)" mark,
the sources section and the UK age-check paragraph are left out when they're shown) and the support
page. Their placeholders are filled from the seven `LEGAL_*` variables (the table above), never from
the repository.
1. Set the seven `LEGAL_*` variables in Railway. Plain words only: no `<` or `>`, 200 characters at
   most each; `LEGAL_CONTACT_EMAIL` must be an email address.
2. Run `npm run check:production` with the server's variables: it lists any that are missing,
   the `LEGAL_*` and the rest (see "Every setting, by name").
3. After the deploy, open each page (step 9) and read it through once.
4. Then set the Privacy Policy and Support URLs in App Store Connect (step 1.7).

### 12. The first archive, the upload and App Review

Only now, with everything before it done:
- step 2's public key in `MODERATION_PUBLIC_KEY` **and** pinned in `shared/brand.js`
  (`BRAND.moderation.publicKey`), committed;
- step 3's public half in `BRAND.updates.publicKey`, committed;
- the server deployed and step 9's checks passed, the pages answering (step 11);
- `KLIPY_APP_KEY` set (step 10) and `npm run check:production` passing. App Review must see every
  feature working: nothing is switched on after review (guideline 2.5.19).

1. **Uploading a build, with its symbols** (phase 6b). On the Mac that builds:
   ```sh
   node scripts/ios-archive.mjs <dir>
   node scripts/ios-upload.mjs <dir>
   node scripts/ios-upload.mjs --status <dir>    # later: the build's processing state
   ```
   **The normal way is the App Store Connect API key** (lists/84), made for ilov3u alone: "ilov3u
   upload", access Admin (the App Store signing is Apple's cloud-managed distribution certificate,
   and only an Admin key may use it). It lives in one folder on the Mac that builds, outside the
   repository:
   - `~/.appstoreconnect/ilov3u/AuthKey_<KEYID>.p8` (the key ID is in the file name) and
     `~/.appstoreconnect/ilov3u/issuer.txt` (one line, the Issuer ID); the folder 700, both files
     600. `ILOV3U_ASC_DIR` names another folder. No other key on the Mac is used, even one in
     `~/.appstoreconnect/private_keys`.
   - Both scripts read it (`scripts/lib/asc-key.mjs`): exactly one `.p8`, an issuer that is a UUID
     once a byte-order mark, carriage returns and spaces are trimmed, and those modes. A folder that
     is there but wrong stops them, saying what to fix; no folder at all means the fallback below.
   - The signed archive passes `-allowProvisioningUpdates` (setup 2a) and the key's three flags
     (`-authenticationKeyPath`, `-authenticationKeyID`, `-authenticationKeyIssuerID`), so automatic
     signing makes or fetches the profiles for the app and its three extensions with the key.
   - `ios-upload.mjs` exports the `.ipa` with `ios/App/ExportOptions.plist` (symbols included),
     signed in with the key; checks what goes up (the leak check on the `.ipa`'s `App.app`, and
     every bundle in `group.love.ilov3u.app` only); finds the app's Apple ID with
     `altool --list-apps` (`ILOV3U_ASC_APP_ID` overrides); uploads with
     `xcrun altool --upload-package … --p8-file-path <the key>`; and keeps the version, the build
     and the Delivery UUID in `<dir>/upload.json` for `--status`.
   - Neither script prints the key, its ID or the issuer: all of xcodebuild's and altool's output
     goes through a redaction first, and after each run they redact the records Apple's tools keep
     of it (the export's `Packaging.log`, the `.xcdistributionlogs` bundle in the temporary folder,
     the archive's `Info.plist`, whose `Distributions` entry names the issuer, and altool's logs in
     `~/Library/Logs/ContentDelivery`). xcodebuild's URL cache
     (`~/Library/Caches/com.apple.dt.xcodebuild`) also holds the issuer; it is Apple's, like the key
     file, and is left alone (accepted by the owner, 12 Dec: the issuer alone can't sign in, the cache
     stays on this Mac, and Apple's database is never cleared or edited). Never run them under `set -x`. `check-leaks` fails on any `.p8` or
     `AuthKey_*` file, any `issuer.txt` and any PEM private key in the repository, its history, the
     build output or an archive, and no allowlist entry can let one through; `.gitignore` keeps
     them out too.
   - **If the key is ever revoked or lost** (the owner, on the laptop): App Store Connect → Users and
     Access → Integrations → App Store Connect API → Team Keys: revoke "ilov3u upload", then
     Generate API Key, the same name, access Admin. Download the `.p8` (Apple offers it once) and
     copy the Issuer ID shown above the list. On the Mac that builds: take the old `.p8` out of the
     folder (it must hold exactly one), put the new `AuthKey_<new KEYID>.p8` in, write `issuer.txt`
     again if the Issuer ID changed, then `chmod 700 ~/.appstoreconnect/ilov3u` and
     `chmod 600 ~/.appstoreconnect/ilov3u/*`. `node scripts/ios-upload.mjs --status <dir>` on the
     last upload's folder checks the new key without uploading anything.
   - **What its errors mean:** "Cloud signing permission error" or "no access to cloud-managed
     distribution certificates": the key isn't Admin (make a new one; don't create certificates).
     401 / NOT_AUTHORIZED on every request: the key ID or the issuer doesn't match, or the key was
     revoked; check the folder and don't retry in a loop.

   **The fallback**, with no key folder: Xcode on that Mac signed in to an Apple ID of the team
   (Xcode → Settings → Accounts) makes the profiles, and `ios-upload.mjs` uploads with
   `-exportArchive` and `destination` set to `upload` (as in setup 2h).
   - **After an App ID changes** (step 1), Xcode keeps using the four `love.ilov3u.app*` profiles
     it cached before (setup 2c: the archive still showed the old groups). Delete those four, and
     only those, from `~/Library/Developer/Xcode/UserData/Provisioning Profiles` (each file's
     `Name` is "iOS Team Provisioning Profile: love.ilov3u.app…"; `security cms -D -i <file>`
     shows it), then archive again so the account makes new ones.
   - **"No Accounts: Add a new account in Accounts settings"** (with "Provisioning profile … doesn't
     include the App Groups capability" for every target) means Xcode has no Apple ID signed in
     and no cached profile to fall back on: sign in again under Xcode → Settings → Accounts.
   - **Each upload needs a new build number** (setup 2i: build 2 of version 1.0). Raise
     `CURRENT_PROJECT_VERSION` in all eight configurations of `ios/App/App.xcodeproj` (the app and
     its three extensions, Debug and Release) and commit it before archiving. Every extension's
     number must equal the app's, or App Store Connect refuses the build. `ios/scripts/targets.rb`
     copies the app's version and build number to the extensions each run, and
     `scripts/test-ios-build-number.mjs` checks all eight match.
   A signed archive refuses to start until `BRAND.moderation.publicKey` is pinned (phase 6d). It
   archives the Release build with every path under the home folder mapped to `/~` (the Swift
   packages' too) and then checks the archive: the leak check on the `.app` and on each dSYM, this
   Mac's home folder in none of them, both privacy manifests (the app's and Ilov3uCore's) plus
   Capacitor's and Cordova's, and `ITSAppUsesNonExemptEncryption` NO. It ends with "ready to
   upload, symbols included" or lists the problems (then don't upload). The Team ID and the
   account holder's name (the signing certificate's) may appear only where Apple puts them: each
   bundle's `embedded.mobileprovision` and each executable's code signature (the leak check reads
   that as `<file>#code-signature`); the Team ID also in the association file in `dist/` (setup 2a,
   2b). Anywhere else either is a leak. Then:
   - from the terminal, export with `ios/App/ExportOptions.plist` (it uploads the symbols), then
     upload the `.ipa` with Apple's Transporter app:
     ```sh
     xcodebuild -exportArchive -archivePath <dir>/App.xcarchive \
       -exportOptionsPlist ios/App/ExportOptions.plist -exportPath <dir>/export -allowProvisioningUpdates
     ```
   - or open the archive in Xcode's Organizer and choose Distribute App → App Store Connect, with
     "Upload your app's symbols" ticked;
   - or, straight to App Store Connect from the terminal with Xcode's signed-in account (setup 2b):
     the same options with `destination` set to `upload`, then `-exportArchive` uploads instead of
     writing an `.ipa`:
     ```sh
     cp ios/App/ExportOptions.plist <dir>/ExportOptions-upload.plist
     /usr/libexec/PlistBuddy -c "Set :destination upload" <dir>/ExportOptions-upload.plist
     xcodebuild -exportArchive -archivePath <dir>/App.xcarchive \
       -exportOptionsPlist <dir>/ExportOptions-upload.plist -exportPath <dir>/upload -allowProvisioningUpdates
     ```

   **As run in setup 2b** (11 Dec 2026), from release/1.0 at `9b19380` (version 1.0, build 1):
   `node scripts/ios-archive.mjs ~/ilov3u-agent/build/setup2b`: ARCHIVE SUCCEEDED (116 s), with
   Xcode's account making the four development profiles; then the checks said "don't upload": each
   of the four profiles listed another app's group beside `group.love.ilov3u.app` (step 1's
   warning), the leak check's only finding (the code signatures, the dSYMs, the home folder and the
   manifests were clean). Nothing was uploaded. After step 1's fix: the archive again, then the
   upload above.

   **Setup 2c** (from `6a934df`): the first archive reused the cached profiles, old groups and all
   (the same four findings); with those four deleted, the next one stopped at "No Accounts" (the
   Apple ID was no longer in Xcode → Settings → Accounts). Nothing was uploaded.

   **Setup 2h** (11 Dec 2026), from release/1.0 at `b04cb46`, with Xcode signed in again: the web
   bundle rebuilt first (`npm run build`, then `cap copy ios`; version 1.20261211.203145, the same
   717 files as `https://ilov3u.love/app-bundle/latest.json`). Then
   `node scripts/ios-archive.mjs ~/ilov3u-agent/build/setup2h`: ARCHIVE SUCCEEDED in 164 s, "ready
   to upload, symbols included". Xcode's account made four new development profiles, each listing
   only `group.love.ilov3u.app` (step 1's fix holds). Then the direct upload above: "Upload
   succeeded", version 1.0, build 1, "Uploaded package is processing" (about 2 minutes).
   - **No password was asked** for either. Both ran unattended in the terminal. The App Store
     signing used Xcode's cloud-managed distribution certificate: this Mac's keychain holds no
     Apple Distribution identity, and none was needed.
   - Two warnings from the upload, neither blocking:
     - the build uses the iOS 26.2 SDK; from April 2027 uploads need the iOS 27 SDK (Xcode 27);
     - "Upload Symbols Failed" for `Ilov3uCore.framework`: the Rust core comes in prebuilt and
       stripped, without a dSYM (`core/scripts/build-xcframework.sh`), so crash reports show its
       frames as addresses. The app's and the extensions' dSYMs went up.

   **Setup 2i** (12 Dec 2026), version 1.0 build 2, from release/1.0 at `1a11c42` (the v5 icon and
   the v3 colours): the web bundle rebuilt first (version 1.20261212.110228). ARCHIVE SUCCEEDED.
   The first check stopped it: the new icon's compressed bytes in `Assets.car` match the short
   pattern twice, where the allowlist expected once. Both are three-byte runs inside image data,
   with no letter on either side, so the allowlist now expects two. The check then said "ready
   to upload, symbols included". Each bundle says 1.0 (2) and is signed for
   `group.love.ilov3u.app` only. `Assets.car`'s AppIcon has the kit's three 1024 px renditions
   (any, dark, tinted).
   - **The upload stopped at "Failed to Use Accounts":** Xcode found no account with App Store
     Connect access for the team. The developer side still worked (the archive's signing), and
     nothing reached the network. Sign in again in Xcode → Settings → Accounts, then run the
     direct upload above against `~/ilov3u-agent/build/setup2i` (the archive is kept there).

   **lists/84** (12 Dec 2026), the same archive (`~/ilov3u-agent/build/setup2i`, version 1.0,
   build 2) with the API key, Xcode still with no account:
   - xcodebuild's direct upload (`destination` upload, the key's three flags) signed with the key
     (the cloud certificate) and reserved build 2 on App Store Connect, then its upload step was
     refused: `401 NOT_AUTHORIZED`, "Account credentials have expired" (it "failed to
     reauthenticate"). The key wasn't at fault: the same key had answered 200 and 201 a moment
     before, and this Mac's clock was 0.9 s from Apple's time. Nothing was uploaded.
   - So the key path became export then altool: the export with the key ("EXPORT SUCCEEDED"; each
     bundle in `group.love.ilov3u.app` only, 6 symbol files, the leak check 0), then
     `altool --upload-package` with the same key: "UPLOAD SUCCEEDED with no errors", Delivery UUID
     `bda10f33-f6ca-4b7d-bf65-3f0ec5a1f62c`. `altool --build-status` a few minutes later: VALID, with
     one warning (90725: from April 2027 uploads need the iOS 27 SDK). `scripts/ios-upload.mjs` does
     these steps.
   - The upload's records held the key ID and the issuer (above); they were redacted afterwards.

   Apple's crash reports then come symbolicated. Keep each archive anyway.
2. **The review invite** (phase 6b). App Review needs two accounts that can pair. Before
   submitting:
   1. On a test phone, sign in as the demo account (one that is in no space) and choose "Make an
      invite"; copy the link (Share → Copy).
   2. On your laptop, in `scripts/moderation/`, with your ops key in `ILOV3U_OPS_KEY` for this
      terminal only: `node review-invite.mjs '<the link>'`. It works out the invite's id from the
      link on the laptop (the link's secret never leaves it) and makes the invite last 14 days.
      It's still single use.
   3. Put the link in App Review's notes, with: "Sign in with Apple with any Apple ID, answer the
      age question, then open this link on the phone to pair with our demo account. Reporting:
      Me → account → report something. GIFs come from KLIPY. Distance between the two phones is
      off in the South Korea storefront (local location law). Over-the-air updates carry only fixes
      and content, signed; every feature is in this build." (Guideline 2.5.19, phase 6d: nothing in
      the build is hidden or switched on later; see docs/phase-6.md.)
   4. Keep the test phone signed in and the app opened now and then until review ends: the invite's
      maker finishes the pairing when it next opens.

## The jobs

| Job | Where | When | What |
|---|---|---|---|
| Held pushes | the server, in process | at boot, then every 30 s | pushes for items whose time came, and (phase 6c) each person's planned surprise pushes once their time comes, outside their quiet hours (`server/push/held.js`, `server/push/planner.js`) |
| The hourly sweep | the server, in process | at boot, then hourly | locations past 24 hours; day bundles, drawers and sent planned pushes past 7 days (`server/lib/sweeps.js`) |
| The daily job | the cron service → `POST /api/jobs/daily` | 04:00 UTC | each person's day and planned pushes, for today and tomorrow in their own zone (phase 6c: so every zone has its next local day planned before it starts); inboxes past 30 days; closed spaces past their 7 days (not while a legal hold keeps them); finished deletions (not for a held account); old sessions, challenges, invites and links; unclaimed uploads (media and report files) after a day; legal holds' copies after their year (phase 6b); closed reports and their files 2 years after closing, unless a hold names them (phase 6d) |

The daily job also runs the hourly sweep's work and the held pushes, so a missed hour is caught,
and then checks the server's own Ably key (`[live-check]`, step 9 above).

## The health route

`GET /api/health` answers `{"ok":true}` once the server has started. It checks nothing else: a
database that is down shows in the routes' errors and Railway's logs.
