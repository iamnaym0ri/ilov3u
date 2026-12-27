# ilov3u: accounts, pairing and leaving (design)

Phase 1b. The owner accepted it on 8 December 2026. Phase 2c built the server side
([docs/phase-2c.md](../phase-2c.md)); phase 2d built the iPhone's screens
([docs/phase-2d.md](../phase-2d.md)). It sits alongside
[ENCRYPTION.md](ENCRYPTION.md), which covers keys, devices in MLS, recovery and the safety code.
"Space" means a couple's shared space.

## In plain words

**Signing up.**
- You tap "Sign in with Apple", or use a passkey. There's no password and no email to confirm.
- You choose a name and a picture. They're stored inside your space, encrypted, so the server
  never learns them.
- The app saves your recovery key in iCloud Keychain (ENCRYPTION.md section 4) and checks you're
  old enough.

**Pairing.**
- You send your partner a link (Messages, WhatsApp, anything), or show them a QR code.
- They sign up, open the link, and see your name and picture, which the link itself unlocks.
- They tap "Join", and you're a space of two. A link works once and lasts 24 hours.
- Each person is in one space at a time.

**A new phone.**
- Sign in with Apple, or with your passkey, which iCloud Keychain brings along.
- The recovery key comes back the same way, and so does your history.
- Your partner sees "a new device was added".
- Each phone has its own sign-in. You can sign a lost phone out from any other device, or sign out
  every other device at once.

**Your own settings.** Your time zone and your quiet hours. During quiet hours your notifications
arrive silently. What you want to be notified about is yours too, and your partner's phone
respects it.

**Leaving.**
- Settings → Leave the space. You can also block, and report.
- The space closes for both of you at once. Each of you keeps what's on your own phone.
- For 7 days the space stays readable, so you can download anything missing, and the person who
  left can change their mind. Then the server deletes it.
- Deleting your account does the same and also removes your sign-in, keys and devices. It's all done
  inside the app.

**Paying.** One of you subscribes and the whole space unlocks for both. If the space ends, the
subscription stays with whoever pays, and it unlocks their next space.

## Decisions for the owner: accepted

**Accepted (8 December 2026).** The owner accepted every recommendation below (A1–A12): each
"Recommend" is now the decision.

**The owner's further calls (8 December 2026):**
- **Blocks keep a keyed hash of the Apple `sub`** (HMAC-SHA256 with a server secret), so a block
  still holds after the blocked person deletes their account and signs up again with the same Apple
  ID (section 13, item 4). The `sub` itself is never in a block.
- **The identity check-in** (forms of address) is opt-in for each person, off by default, with
  neutral wording while it's off.
- **Reports** are sealed to a moderation public key from the server's settings. While that setting
  is empty, reporting says "Reporting isn't available yet." The owner makes the key pair on the
  laptop (`node scripts/moderation/keygen.mjs`) and reads reports with `scripts/moderation/`.

1. **Your name and picture.**
   - (a) Kept only inside the space, encrypted. Pushes are worded on the phone.
   - (b) Also on the server, in plain text, which is simpler.
   - **Recommend (a).**
2. **Email.**
   - (a) Store none. Apple's sign-in and passkeys need no email, and support happens in the app.
   - (b) Store the address Apple gives us (often a relay), for account notices later.
   - **Recommend (a)**, and revisit before launch.
3. **Ways in.**
   - (a) Sign in with Apple and passkeys, both first-class. You can add a passkey after an Apple
     sign-up, and the reverse.
   - (b) Sign in with Apple only, with passkeys arriving later with the web version.
   - **Recommend (a).**
4. **Pairing invites.**
   - (a) A link or QR code only. It carries a long secret, so even a hacked server can't swap the
     keys.
   - (b) Also a short code to type, which is weaker: a short code can be guessed by the server.
   - **Recommend (a).**
5. **One space per person at a time.**
   - (a) Yes.
   - (b) Allow several spaces.
   - **Recommend (a).**
6. **Changing your mind after leaving.**
   - (a) Within the 7 days, whoever left can undo it, and the other partner must accept. History
     comes back.
   - (b) Leaving is final.
   - **Recommend (a).** A block always ends it.
7. **Quiet hours.**
   - (a) Notifications still arrive, silently.
   - (b) Held until quiet hours end.
   - **Recommend (a).** Scheduled things (jar, notes) move to the end of quiet hours either way.
8. **Age rating.** Apple has replaced 17+ with 13+, 16+ and 18+.
   - (a) 18+.
   - (b) 16+.
   - **Recommend (a)** for a couples app with private photos. The sign-up gate matches the rating.
9. **Where reports go.**
   - (a) To the owner's inbox. Each report is locked to a moderation key that only the owner's laptop
     holds, so the server can't read it. (Phase 6d: the app pins that key in `shared/brand.js` and
     seals to it only; ENCRYPTION.md section 8.)
   - (b) Stored plain on the server.
   - **Recommend (a).**
10. **Gift mode** (one partner curating the other's world, as in the source app).
    - (a) Not in v1. Both partners are equal, and "decorate for each other" (the shrine, phase 5)
      carries the gift idea.
    - (b) An optional mode.
    - **Recommend (a).** Revisit after the beta.
11. **Family Sharing for the subscription.**
    - (a) Off. One payer already unlocks the space.
    - (b) On.
    - **Recommend (a).**
12. **Unencrypted test chat between phases 2 and 3.**
    - (a) Phase 2 drops the passphrase-based chat crypto, and test builds chat unencrypted on test
      data only, until MLS lands in phase 3. No build leaves this iMac before then.
    - (b) Keep a stopgap crypto.
    - **Recommend (a).**

## 1. Identity

**Accounts.**
- **`users`:** one row per person. It holds the account id, status, time zone, quiet hours, the
  public account key (ENCRYPTION.md section 2), when the age check was confirmed, and timestamps.
- **No name or email** (decisions 1 and 2).
- **`user_identities`:** how a person signs in. One row per method:
  - `apple`, holding Apple's stable `sub`;
  - `passkey`, holding the credential id, public key, sign counter and transports.

  A person can have several of each.

**Sign in with Apple** (iOS; the web later uses a Services ID):
1. The app asks AuthenticationServices for an Apple ID credential. The request carries a nonce the
   server issued, hashed.
2. It sends the identity token and the authorization code to `POST /auth/apple`.
3. The server checks the token:
   - its signature against Apple's published keys (cached);
   - the issuer, the audience (our bundle id) and the expiry;
   - the nonce, used once.
4. The server finds or creates the user by `sub`, registers the device and opens a session (section
   2).
5. The authorization code isn't kept. Account deletion asks for a fresh Apple sign-in, swaps that new
   code for a refresh token, and revokes it at `POST https://appleid.apple.com/auth/revoke`, signed
   with a `client_secret` JWT made from the Sign in with Apple key. No Apple tokens are ever stored.
   An account with an Apple identity confirms deletion only with that fresh Apple sign-in, never a
   passkey (phase 6d, QC6 F6: `apple_reauth_required`), so Apple's access is always revoked.
6. **Apple's server notifications** arrive at `POST /auth/apple/notifications`:
   - `consent-revoked` signs out that person's devices;
   - `account-delete` starts a deletion.

**Passkeys:**
- **On iOS:** `ASAuthorizationPlatformPublicKeyCredentialProvider`, with the associated domain
  `webcredentials:ilov3u.love`. The domain serves `/.well-known/apple-app-site-association`.
- **On the server:** `@simplewebauthn/server` (MIT). The relying party is `ilov3u.love`, user
  verification is required, and challenges are stored for 5 minutes and used once.
- **Sync:** passkeys sync through iCloud Keychain, so a new iPhone brings them along.
- **The app plugin:** one small `AuthPlugin` of our own, wrapping both Apple and passkey sign-in, so no
  third-party plugin is needed.

**Email relay addresses.** We store no email (decision 2). If emails ever come, which needs the
owner's approval, the sending domain must be registered with Apple's private relay first.

**Losing every device:**
- **Login:** Apple sign-in on any new Apple device, or a synced passkey.
- **Keys and history:** the recovery key (ENCRYPTION.md section 4).
- **Lost Apple ID and no passkey:** the account can't be reached. Support can't verify a person
  without stored identity details, so the answer is a new account, and pairing again.

## 2. Sessions and devices

- **Devices.** Each sign-in on a new install registers a `devices` row:
  - user, platform, a generic label ("iPhone");
  - app and OS version, push token and push environment;
  - created, last seen, revoked;
  - and, from phase 3, the device's MLS signature key and certificate.

  This row's id is the MLS device id (ENCRYPTION.md section 2). There are at most 5 active devices
  per person.
- **Sessions** are per device:
  - an **access token:** random, 1 hour;
  - a **refresh token:** random, 60 days, rotated on every use.

  Only their SHA-256 hashes are stored. An old refresh token coming back means one of two things:
  - **The answer was lost** (nothing newer was ever used; `sessions.used_at`): the unused session
    ends and the phone gets a new pair, as often as it takes.
  - **Someone holds a copy** (a newer one was used): every session of the device ends, with its
    extension key and push tokens. The device stays, the phone keeps what it holds, and the same
    person's next sign-in there carries on as that device.
- **Signing in again on the same phone** sends the old refresh token back (`previous`). Rotated or
  ended, it names the device when it's this person's own live one. Never for another person or a
  revoked device.
- **ilov3u installed again** finds its session in the Keychain but not its keys. It becomes a new
  device before it restores (`POST /auth/renew-device`, with the session's own two tokens); the old
  one ends in the same step, so the count stays the same.
- **Coming back** (the app): the Keychain remembers how the person last signed in and that passkey's
  id, beside the session. It survives an erase and goes with a deleted account.
- **What still erases a phone:** signed out from another device, a suspension with `--erase`, a
  deleted account, an unknown token.
- **Where tokens live.** The app keeps them in the Keychain (app-only group, this device only). On
  the web later: the refresh token in an `HttpOnly; Secure; SameSite=Strict` cookie on the API host,
  and the access token in memory.
- **Revoking a device:** from Settings → Devices, or because Apple revoked consent. It:
  - revokes the device's sessions and extension key;
  - clears its push token;
  - has another of the person's devices commit the MLS Remove (ENCRYPTION.md section 2).
- **"Sign out other devices"** does that for every device but this one.
- **Extension keys.** The source app's device-key idea (`ilu_…`, hash stored, revocable) returns as
  one key per device, scoped to what the notification extension, the widgets and Siri need:
  - fetch the inbox and items;
  - send a signal;
  - mark something opened;
  - check in from a Shortcut (phase 5c): a new sealed `mood` item. The key can create an item but
    never edit one, so each Shortcut check-in is a new item and readers take the newest of the day.

  It sits in the Keychain group the extensions share. It's never a full session, and it dies with
  the device. Since phase 5c it has no plain routes left: `GET /widget`, `/widget/menu` and
  `PUT /widget/status` are gone, and locations stay with the app's session.
- **MLS.** No device joins the space's group without a session for an account that's a member.
  Removing a device on the server and removing it in MLS happen together.

## 3. Pairing

**The invite:**
1. The inviter's app makes a 128-bit secret.
2. From it, the app derives:
   - the invite id: the only part the server sees;
   - a MAC key;
   - a card key.
3. The app uploads the invite id, plus the inviter's name and picture sealed with the card key.
4. The link is `https://ilov3u.love/pair#<secret>`, and the QR code holds the same.
5. The link lasts 24 h and works once. The inviter can cancel it.

**Joining:**
1. The partner signs up, then opens the link. Their app derives the invite id, fetches the card,
   and shows who invited them.
2. "Join" sends both account keys with MACs (ENCRYPTION.md section 2).
3. The server makes the space: the inviter in seat `a`, the joiner in seat `b`.
4. The inviter's device creates the MLS group the next time it runs. A push wakes it, and its
   notification extension can do the work. That push's words are fixed, "your person is here ♡"
   (`server/push/paired.js`; "something new ♡" with locked notifications), and name nobody.

**Abuse limits:**
- at most 3 open invites per person, and 10 a day;
- accepting is limited to 10 tries per hour per account and 30 per IP;
- an unknown invite id gets the same answer as an expired one;
- invites between blocked accounts fail;
- someone already in a space can't accept.

**Leaving and coming back** (decision 6):
- **Within 7 days:** whoever left can ask to reopen, and the other partner must accept. A new MLS
  group is made, and history comes back from the key backups.
- **Afterwards,** or after a block: only a new invite, which starts an empty space.

## 4. The schema (phase 2 rewrites migration 0000; nothing has shipped)

**New tables:**

| Table | Holds |
|---|---|
| `users` | Section 1. |
| `user_identities` | `user_id`, `method` (`apple`/`passkey`), `apple_sub` (unique), `credential_id` (unique), `public_key`, `counter`, `transports`. |
| `devices` | Section 2. |
| `sessions` | `device_id`, `user_id`, access and refresh hashes with their expiry, `rotated_at`, `revoked_at`. |
| `extension_keys` | `device_id`, `key_hash`, `last_used_at`, `revoked_at`. |
| `spaces` | `id`, `status` (`active`/`closing`/`closed`), `closed_at`, `delete_after`, `closed_by`, `mls_group_id`, `epoch`, `group_info`. |
| `space_members` | `space_id`, `user_id`, `seat` (`a`/`b`), `joined_at`, `left_at`. Unique on (`space_id`, `seat`); one active space per user. |
| `invites` | `id` (derived), `inviter_id`, `card` (sealed), `offer` and `reply` (account keys with MACs), `space_id`, `created_at`, `expires_at`, `accepted_by`, `accepted_at`, `canceled_at`. |
| `invite_attempts` | `user_id`, `ip_hash`, `ok`, `at`: the accept limits. |
| `auth_challenges` | `purpose` (`apple`/`passkey-register`/`passkey-login`), `challenge_hash`, `user_id`, `subject`, `expires_at`, `used_at`. |
| `blocks` | `blocker_id`, `blocked_id`, `blocker_sub_hashes`, `blocked_sub_hashes` (keyed hashes of Apple `sub`s), `created_at`. |
| `reports` | `id`, `reporter_id`, `reported_id`, `space_id`, `reason`, `item_ids`, `sealed` (to the moderation key), `created_at`, `status`, `closed_at` (phase 6d: deleted 2 years after, unless a hold names it). |
| `report_files` | `id` (the object, `reports/<id>` in storage), `report_id` (null until a report names it; swept after a day), `uploader_id`, `size`, `created_at`. Phase 6a. |
| `deletion_requests` | `user_id`, `requested_at`, `run_after`, `done_at`, `apple_revoked_at`, `steps`. |
| `entitlements` | Section 9 (phase 8). |

**`space_id` everywhere.** Every kept table gets a `space_id`, and an author `user_id` where it had a
role (MIGRATION-MAP.md lists each). Unique keys that were global gain `space_id`.

**Roles become seats and people:**
- The source app's `partnerA`/`partnerB` literals become `space_members.seat` (`a`/`b`), used only
  where a stable order matters: who moves first, colours.
- Everything else uses user ids. The API answers relative to the caller, as `me` and `partner`.
- One shared module, `shared/people.js`, offers `me`, `partner`, `seatOf`, `isMe(userId)` and
  `otherSeat`. It replaces the 214 role literals before any account work starts.

**QC's "Phase 2 readiness":**
1. **Global keys.** Rewrite 0000 with `space_id` in every key. Add a scoped-db helper (`db.forSpace(id)`)
   and a test that fails on an unscoped query.
2. **Roles everywhere.** `shared/people.js` first; then the literals go, one area per commit.
3. **Realtime channel names.** The token response names the channel, `space:<id>` (section 11).
4. **Couple settings in env.**
   - `APP_TZ` becomes `users.tz`.
   - The passphrase hashes go.
   - Birthdays, "together since" and the next meeting become encrypted profile and space items
     (MIGRATION-MAP.md).
5. **Unscoped uploads.** Storage paths become `spaces/<space_id>/<random>`. Reads need membership and
   a short-lived signed URL.
6. **Client stores.** IndexedDB and localStorage names carry the user id, and sign-out and leaving
   wipe them. From phase 3 the core's store is the real one.
7. **Partner B's admin powers.**
   - The passphrase reset goes with the passphrases.
   - App test mode becomes a development-only flag per device.
   - The widgets screen works for both partners.

**Symmetric paths:**
- **Note jar:** one jar per partner (owner rule). Each fills the other's jar and opens their own.
  The writer sees their own notes, not a "preview" of the other's jar.
- **Play rewards:** both partners earn them. No preview-only side.
- **Duo games:** both play. Peeking at the other's hidden state goes.
- **ChatLook:** each person picks their own look, and can decorate the space for the other.
- **Gendered wording:** about 170 "he/she" UI strings become "your partner" or their name, which
  comes from the encrypted profile. A test fails on gendered words in UI strings.

## 5. Per-person settings

- **Time zone:** taken from the phone (IANA name) and editable. It sets "your day": moods, daily
  drawers and the times things are released.
- **Quiet hours:** a start and an end in local time. The default is 22:00 to 08:00, editable or off.
- **Notification preferences:** per kind (chat, signals, notes and letters, jar, games, reminders).
  They're an **encrypted item in the space**, because the server doesn't know kinds (ENCRYPTION.md
  decision 4).
  - The sender's core reads the receiver's preferences and asks the server for a push only when the
    receiver wants one.
  - It also says how loud: `active` or `passive`.
- **What the server applies itself:**
  - the receiver's quiet hours: pushes sent then use `interruption-level: passive` with no sound
    (decision 7);
  - scheduled releases that fall in quiet hours move to the end of them;
  - a per-device rate cap.

## 6. Leave, block and report

**Leaving:**
1. Me → account → space → **leave the space**. A sheet explains:
   - each of you keeps what's on your own phone;
   - the space closes now;
   - the server deletes it in 7 days.
2. On the same sheet, **Also block** is a switch, and **Report** opens the report screen first.
3. Confirm with Face ID. Then the break-up flow in ENCRYPTION.md section 8 runs.

**Reporting.** This also works without leaving: Me → account → report something (and Me → account →
space → report something).
1. The reporter picks the items: messages, photos, letters.
2. They pick a reason: harassment, threats, sexual content without consent, a minor's safety, spam,
   or something else. They can add a note.
3. Their phone sends the opened content, each item's id and key, and the reason. It's all sealed to
   the owner's moderation public key (decision 9). A photo, video or voice note goes too: the phone
   seals each file again under a new key that only the sealed report carries, and uploads it with
   the report (phase 6a; ENCRYPTION.md section 8).
4. The server stores it in `reports` (and the files' copies in `report_files`), unreadable to
   itself, and adds to a count.
5. Before the send, the screen lists what goes (phase 6b): the reporter's own account first, then
   who is reported, the reason, the picked items and the note. Nothing is pre-picked, the send row
   does nothing until a reason is picked, and every report is its own tap on it.

**The owner hears of it** (phase 6b): with `REPORT_ALERT_URL` set, the server posts one line to the
owner's ntfy topic, the reason and the open count only (docs/deploy.md, step 2). No email.

**Where reports go.** The owner reads them on the laptop with a small tool that holds the moderation
key, checks each item against its sealed copy (ENCRYPTION.md section 8), and acts:
- warn;
- close the space;
- suspend the account.

Apple expects timely action. Material involving a minor must be reported to NCMEC (the US) or the
local authority.

**Legal holds** (phase 6b; `server/lib/holds.js`). Only the owner places one, with the ops key
(`scripts/moderation/hold.mjs`; the moderator database role can read holds but not make them). A
hold names a space, an account or both; from a report it takes both, and copies the reported sealed
items and their files aside (`held_items`, `holds/<id>/` in storage), still sealed. While it's on:
- the closed space isn't deleted on day 7, and the account's deletion stops before its last step;
- the copies stay for a year from the hold (US 18 U.S.C. 2258A), even after it's released; then the
  daily job deletes them and keeps the hold's row as the record.
The moderation tool falls back to the copy when the space's own items are gone.

**Blocking stops:**
- invites in either direction;
- pairing again;
- any push between the two accounts.

It doesn't remove anything already on a phone.

## 7. Break-up and deletion

- **The 7-day grace** (ENCRYPTION.md decision 9):
  - the space is read-only;
  - both of you can download anything not yet on your phone;
  - whoever left can undo it (decision 6).

  A daily job deletes closed spaces whose `delete_after` has passed.
- **What each phone keeps:** everything already opened, as a read-only archive, until that person
  deletes it.
- **What the server deletes on day 7:**
  - the MLS group, inboxes and GroupInfo;
  - items and media objects in storage;
  - both people's backup records for the space;
  - the space and member rows.

  Blocks and reports stay.
- **Supabase backups.** The free plan's backup retention is unclear (to check in phase 2). Any
  backup holds ciphertext and account rows only, and rolls off by itself.
- **Account deletion** (Me → account → delete account, in the app):
  1. A fresh Apple sign-in, or the passkey.
  2. If you're paired, the space closes as above.
  3. At once, the server deletes your sessions, devices, extension keys, push tokens, vault, key
     backups (in every space you were in), key packages, identities and passkeys.
  4. It revokes the Apple token.
  5. The `users` row goes last (not while a legal hold names the account).

  `deletion_requests` keeps a record of each step until it's done.
- **Starting over** (ENCRYPTION.md section 4: no recovery code and no other device) asks for the same
  fresh sign-in (phase 3e). `POST /account/start-over` checks it and lets that device start over
  once, within 5 minutes; the core's `PUT /mls/account-key { startOver }` uses that up. A retry of a
  start over that went through changes nothing and needs no second sign-in.
- **Data export:**
  - **On the phone:** a zip of what it has opened (text, letters, photos), made on the device at any
    time.
  - **From the server:** the account's own records as JSON, under Me → account → your data.

## 8. Age

- **The rating:** 18+ (decision 8), answered through App Store Connect's new questionnaire. It asks
  about user-generated content, messaging, mature themes and in-app controls. It's set at phase 6.
- **The gate:** sign-up asks Apple's Declared Age Range first, in the app on iOS 26 (phase 6b,
  `AuthPlugin.ageRange`): one age gate, 18. When Apple says 18 or over, or under 18, the phone sends
  only that word (`{ declared: "adult" | "minor" }`) and drops what Apple returned. Elsewhere (older
  iOS, the person declines to share, or Apple can't say), it asks for a birth year and compares it
  against the rating. Either way the server stores only the date it was confirmed. People under
  the age are told why and aren't signed up. The word is as trusted as the birth year: both are the
  person's own phone speaking.
- **The name after Sign in with Apple** (phase 6b). Apple is asked for the name only, never the
  email. The given name Apple shares on a first sign-in prefills the name step, stays in the page's
  memory, and is never sent to the server. The step can be skipped: the partner then sees "your
  partner".

## 9. The subscription link (built in phase 8)

- **RevenueCat:** the app user id is our user id, and the webhook fills `entitlements`: user id,
  product, status, expiry, store, and the original transaction id.
- **The rule:** a space is unlocked while any current member has an active entitlement. The server
  checks it; the app's view comes from `GET /plus` (lists/83: server/lib/plus.js, shared/plus.js).
- **Leaving:** the payer keeps their subscription. It unlocks their next space, and the other partner
  goes back to the free tier when the space closes.
- **Restore:** RevenueCat's restore, on the payer's devices. Transfer rule: purchases follow the
  Apple ID to whoever restores. A support case covers someone restoring on their partner's phone.
- **Family Sharing:** off (decision 11).
- **The 7-day trial:** an App Store introductory offer, once per Apple ID.

## 10. Gift mode

Decision 10. v1 keeps both partners equal. The idea lives on in the shrine's "decorate for each
other", with change notices and reactions (phase 5).

## 11. Security

- **Rate limits:**
  - sign-in: 10 a minute per IP;
  - invites: section 3;
  - reports: 20 a day;
  - the API: 300 a minute per device.

  In memory per instance for now (one Railway instance), and in Postgres for invites and reports.
  There are no passwords, so no lockouts.
- **The client's address** (for the per-IP limits and the hashed IPs): the entry
  `TRUST_PROXY_HOPS` from the right of `X-Forwarded-For` (default 1: the one Railway's proxy adds),
  else the socket's. Entries to its left are the client's own say and never used; `X-Real-IP` is
  never read. **At the first deploy, check Railway's header:** if it adds more than one hop, set
  `TRUST_PROXY_HOPS` to match (1 to 5). `GET /api/admin/client-address` (ops key) shows the address
  taken (docs/deploy.md, step 9).
- **Extension keys** come only in the `Authorization` header, never in a URL (phase 3e), so they
  never land in a proxy's or the host's request log.
- **CSRF and CORS:**
  - The app sends its token in a header, never a cookie, so CSRF doesn't apply to it.
  - CORS allows `capacitor://localhost`, and `https://ilov3u.love` later, without credentials.
  - The web later uses its `SameSite=Strict` cookie only on `/auth/refresh`, which also checks the
    `Origin` header.
- **Signed media links:** short-lived signed storage URLs, 5 minutes, per object, issued only to
  members. They replace the source app's links that never expired.
- **Ably:**
  - one token per device;
  - `clientId` is the device id;
  - its capability allows only subscribe and presence, only on the space's own channel
    (`space:<id>`), and lasts 15 minutes (phase 3e; the client asks again when it runs out);
  - typing goes through `POST /space/typing`, rate-limited, and the server publishes it;
  - clients can't publish.
- **The source app's weak points, fixed:**
  - Shared sign-in phrases and "view as" are gone.
  - The 2-day signed sign-in pass is replaced by per-device sessions you can revoke.
  - The cron job's check, a plain string comparison, becomes constant-time (`timingSafeEqual`).
  - Development sign-in phrases that match the role names are gone.
  - The IP-only unlock limit is replaced by this section's limits.
  - The chat key kept on the server is gone (ENCRYPTION.md).
  - Widget keys with full reach are replaced by scoped extension keys.

## 12. The phase 2 plan

**Routes** (as built in phase 2c; [docs/phase-2c.md](../phase-2c.md) has each body):
- **Sign-in:** `POST /auth/apple/nonce`, `/auth/apple`, `/auth/apple/notifications`,
  `/auth/passkey/{register,login}/{options,verify}`, `/auth/refresh`, `/auth/signout`; and
  `POST /auth/dev/sign-in` for development and the tests only (404 unless `ILOV3U_ENV` is
  `development` or `test`)
- **Your account:** `GET/PATCH /account` (time zone, quiet hours), `POST /account/age`,
  `POST /account/delete/options`, `POST /account/delete`, `POST /account/start-over/options`,
  `POST /account/start-over`, `GET /account/export`
- **Devices:** `GET /devices`, `DELETE /devices/:id`, `POST /devices/signout-others`,
  `POST /devices/:id/extension-key`, `PUT/DELETE /devices/:id/push`, and the link relay
  `/devices/link…`
- **Invites:** `POST /invites`, `GET /invites`, `GET /invites/:id` (the sealed card and offer),
  `DELETE /invites/:id`, `POST /invites/:id/accept`
- **The space:** `GET /space`, `POST /space/leave` (with `block`), `POST /space/reopen`,
  `POST /space/reopen/accept`, `POST /space/reopen/decline`, `POST /space/typing`,
  `GET /realtime/token`
- **Safety:** `GET /reports/key`, `POST /reports/files` (phase 6a), `POST /reports`, `GET/POST /blocks`, `DELETE /blocks/:userId`

**Migrations:** 0000 is rewritten with the new tables and `space_id` on every kept table.

**Which server it is: `ILOV3U_ENV`, failing closed (phase 3e).** The server, the migrations and
`api/index.js` read the mode only from `ILOV3U_ENV`, never from `NODE_ENV` or the host's own
variables, and refuse to start without it (server/configuration.js, `startupIssues`):
- **unset or unknown:** no start;
- **`development` or `test`:** a local database only (PGlite, or Postgres on `localhost`,
  `127.0.0.1` or `[::1]`); any other `DATABASE_URL` or `DATABASE_MIGRATE_URL` refuses to start.
  Missing secrets get local stand-ins. `NODE_ENV=production` with either mode refuses too;
- **`production`:** every check in `productionConfigurationIssues` runs at boot and any issue stops
  it (`npm run check:production` prints the same list). No secret falls back to a development
  value; the dev sign-in, the seeded space, the app's test mode, the old plain chat-key routes and
  deletion's `dev` stand-in all answer 404 or are ignored.

`npm run setup` writes `ILOV3U_ENV=development` into `.env.local`; the tests set `test` (or
`production`, for the production checks).

**Tests on PGlite:**
- Apple tokens signed by a local test key, served from a stub key set;
- passkeys with recorded WebAuthn fixtures;
- session rotation and reuse detection;
- invites: expiry, single use, limits, blocks, one space at a time;
- leaving, reopening and the 7-day job;
- deletion steps;
- the unscoped-query test;
- Ably capability;
- CORS.

**The owner's credential steps.** Each is handed over as a `blocked` handoff at the time, with these
commands checked against the tools then:
1. **Apple:**
   - turn on Sign in with Apple for `love.ilov3u.app` under Certificates, Identifiers & Profiles;
   - create a Sign in with Apple key (a file Apple lets you download once) and note its key id;
   - register `https://<api host>/auth/apple/notifications` for server notifications;
   - add the associated domain `webcredentials:ilov3u.love`.
2. **Railway:**
   - create the project "ilov3u" and a project token (project settings → Tokens);
   - then, in the owner's terminal, `read -rs` puts the project token into the variable the Railway
     CLI reads, without showing it, and `railway variable set` stores the Apple key id, team id and
     key text, each typed at a hidden prompt, never on the command line;
   - set the plain (not secret) variables: `ILOV3U_ENV` to `production` and `NODE_ENV` to
     `production` (phase 3e: without the first the server doesn't start), and `TRUST_PROXY_HOPS`
     only if Railway's `X-Forwarded-For` turns out to carry more than one proxy hop (default 1;
     check at the first deploy, section 11);
   - whether a project token may set variables is still to be confirmed.
3. **Supabase:**
   - create the project "ilov3u" (free; region decided then);
   - copy the pooled connection string;
   - then `railway variable set` stores it as the database URL, again typed at a hidden prompt.

## 13. Risks and open questions

1. **Losing both your Apple ID and your passkeys** locks you out for good (section 1). That's the
   price of storing no email.
2. **Supabase free projects pause** after 7 days of low activity. A quiet beta could pause; a small
   daily health ping keeps it awake. Free-plan backups are unclear, so phase 2 adds our own
   encrypted `pg_dump`.
3. **Railway's free tier** is small, and project-token scope is to be confirmed (section 12).
4. **Blocks are keyed on user ids.** A deleted and re-made account (same Apple ID, same `sub`) gets
   a new user id. Settled (owner's call, 8 December 2026): blocks also keep a keyed hash of each
   person's `sub`, which outlives the account.
5. **The gap between phases 2 and 3** (decision 12): test data only.
6. **App Review** checks sign-in, deletion, reporting, blocking and the rating. All are covered;
   phase 6 walks through the guidelines.
7. **One Apple developer team per app.** `sub` values change if the app moves to another team, so
   Apple's transfer process would be needed.
