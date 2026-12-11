# Phase 2c: accounts, pairing and leaving (server)

The design is [design/ACCOUNTS.md](design/ACCOUNTS.md), sections 1 to 12; the crypto is
[design/ENCRYPTION.md](design/ENCRYPTION.md) (Appendix B has the invite, link and leaving formats).
This is what was built, the choices the design left open, and what's left for 2d. The iPhone's
sign-in, invite and leaving screens are phase 2d.

## The owner's calls (8 Dec 2026)

- Every recommendation in ENCRYPTION.md (E1–E14), ACCOUNTS.md (A1–A12) and MIGRATION-MAP.md
  (M1–M9) is accepted; each "Decisions for the owner" list says so.
- **Blocks keep a keyed hash of the Apple `sub`** (HMAC-SHA256 under `SUB_HASH_SECRET`), so a block
  holds after the blocked person deletes their account and signs up again with the same Apple ID.
- **The identity check-in** is opt-in for each person (`PATCH /me/prefs {identityCheckin}`), off by
  default, worded neutrally. While it's off, a check-in is a colour, a feeling and an energy level,
  and forms of address can't be set.
- **Reports** are sealed to the moderation public key in `MODERATION_PUBLIC_KEY`. While that's
  empty, `GET /reports/key` says `{available: false}` and `POST /reports` answers 503 "Reporting
  isn't available yet."

## What was built

**Sign-in** (`server/auth/`; no passwords, no email, no JOSE library):
- `apple.js`: the nonce (stored as the SHA-256 Apple echoes, 5 minutes, used once); identity tokens
  checked against Apple's key set (RS256, cached a day, refetched for an unknown key id at most
  every 5 minutes): issuer, audience (`APPLE_CLIENT_IDS`, the bundle id by default), expiry and
  issue time with 60 s leeway; server-to-server notifications (`consent-revoked` signs the person
  out everywhere, `account-delete` deletes the account, email events are ignored); the ES256
  `client_secret` and the revoke (code → refresh token → revoked at once; nothing of Apple's is
  stored but the `sub`).
- `passkeys.js`: `@simplewebauthn/server` (MIT). Relying party `ilov3u.love`, user verification
  required, discoverable credentials, attestation none, ES256 and RS256. A passkey starts an
  account (the options choose its id, which is the passkey's user handle) or is added to the
  signed-in account.
- `challenges.js`: every challenge single-use for 5 minutes; only its hash is stored.
- `tokens.js`: one `devices` row per install; per-device sessions (a random access token for an
  hour, a random refresh token for 60 days, rotated on every use, only hashes stored); a rotated
  token coming back revokes the device; at most 5 live devices, a sixth sign-in names one of the
  person's own to replace; revoking ends sessions, extension keys, the push token and key
  packages; extension keys (`ilu_…`) per device.
- `rateLimit.js`: sign-in 10 a minute per IP (hashed), the API 300 a minute per device.
- `session.js`: `requireAccount({adult})` (signed in, the age answered unless `adult: false`) and
  `requireMember()` (in a space; a closed space's people read it for 7 days and every change
  answers `space_closed`). Extension keys reach only the widget, notification and signal routes.
- `POST /auth/dev/sign-in`: development and the tests sign in as a seat of the seeded space, a
  given user id, or a new person. Production answers 404.

**Accounts** (`server/lib/account.js`): found or made by Apple `sub`; time zone and quiet hours;
the age question (a birth year, 18+, the birthday asked only for the borderline year; only the
date it was answered is stored, and an under-18 account is deleted at once); deletion in the
section 7 steps, each recorded in `deletion_requests` (the space closes, devices, keys, vault,
pushes, invites and link channels go, Apple is revoked or the skip recorded, identities go, and
the `users` row goes once the partner's 7 days are over); `GET /account/export`.

**Pairing** (`server/lib/invites.js`): the server holds the derived invite id, the sealed card, the
offer and, once accepted, the reply. 24 hours, single use; 3 open and 10 a day per person;
accepting 10 tries an hour per account and 30 per IP (counted in `invite_attempts`); an unknown,
expired, used, cancelled or blocked invite all answer the same 404 `invite_gone`; one space per
person (pairing cancels both people's other open invites). The inviter's device picks up the reply
from `GET /space` and founds the group.

**A space's life** (`server/lib/spaceLife.js`): leaving closes the space for both at once
(read-only, deleted after 7 days by the daily job, which also finishes deletions waiting on it);
leaving can block; whoever left may ask to reopen within the 7 days and the partner accepts (a new
MLS group at epoch 0) or declines; not after a block or once either is in another space. Blocks
stop invites both ways and pairing again, by account and by the `sub` hash.

**Reports** (`server/lib/reports.js`, `scripts/moderation/`): only about someone one shares or
shared a space with, 20 a day, stored sealed (`0x01 || ephemeral X25519 key || nonce ||
AES-256-GCM`, the format in `scripts/moderation/report-seal.mjs`). They outlive the space and the
accounts. The owner's tools:
- `node scripts/moderation/keygen.mjs` makes the key pair on the laptop (the private key in
  `~/.ilov3u-moderation/moderation.key`, mode 0600; it prints only the public key);
- `node scripts/moderation/fetch.mjs --open` lists open reports and `fetch.mjs <id> > report.json`
  reads one with the sealed copies of its items (read-only, with the database address in the
  owner's terminal);
- `node scripts/moderation/read.mjs report.json` opens it and checks each item's key against its
  sealed copy's commitment, and the content against the opened copy.

**Quiet hours** (`server/lib/quietHours.js`): pushes during them go out passive and silent (APNs
`interruption-level: passive`, no sound; web push `silent`). A held item's `visible_at` and a
scheduled note that would land inside them move to their end.

**The core joins in:** `invite(card)` returns the link, invite id, sealed card and offer;
`invite_id_of`, `open_invite_card` and `link_offer_id` derive what the server is asked for; the
e2e tests pair through `/invites` and link through `/devices/link`; `close(block)` sends the
"closed" message, posts `/space/leave` and drops the group state; `reopen()` founds the new group;
`sign_out()` is the old wipe. The server checks each device's certificate against the account key
at registration (`server/lib/certificates.js`, tested against `core/vectors/device-certificate.json`).
`CoreHost`, `CorePlugin` and `src/lib/core.js` carry the new calls.

**Gone with the passphrases:** `credentials` and `unlock_attempts`, `/session/unlock`,
`/session/app`, `/admin/credentials`, `/me/passphrase/check`, `npm run hash`, the seat-b admin
desk (both people reach the same screens), the website-closed hold of seat a's notifications,
`shared/oneSided.js`, and the "Partner A"/"Partner B" fallbacks (the server says "your partner";
names come from the encrypted profile in 2d). Test mode is per iPhone install.

## Routes

| Route | What |
|---|---|
| `POST /auth/apple/nonce` | a nonce for the Apple ID request |
| `POST /auth/apple` | `{identityToken, authorizationCode?, device}` → the session (201 for a new account) |
| `POST /auth/apple/notifications` | Apple's signed events `{payload}` |
| `POST /auth/passkey/register/options`, `/verify` | make a passkey: sign-up, or added to the session |
| `POST /auth/passkey/login/options`, `/verify` | sign in with one |
| `POST /auth/refresh` | `{refreshToken}` → new tokens |
| `POST /auth/signout` | this device |
| `POST /auth/dev/sign-in` | development only (404 in production) |
| `GET/PATCH /account` | time zone, quiet hours, how you sign in |
| `POST /account/age` | `{birthYear, birthdayPassed?}` |
| `POST /account/delete/options`, `POST /account/delete` | a fresh sign-in (Apple or passkey), then deletion |
| `GET /account/export` | the account's records as JSON |
| `GET /devices`, `DELETE /devices/:id`, `POST /devices/signout-others` | devices |
| `POST /devices/:id/extension-key`, `PUT/DELETE /devices/:id/push` | the widgets' key, the push token |
| `POST /devices/link`, `GET/DELETE /devices/link/:offer`, `PUT …/reply`, `PUT …/keys` | the link relay |
| `POST/GET /invites`, `GET/DELETE /invites/:id`, `POST /invites/:id/accept` | pairing |
| `GET /space`, `POST /space/leave`, `POST /space/reopen`, `…/reopen/accept`, `…/reopen/decline` | a space's life |
| `GET /reports/key`, `POST /reports` | reports |
| `GET/POST /blocks`, `DELETE /blocks/:userId` | blocks |

Every sign-in answers `{userId, newAccount, needsAge, deviceId, accessToken, accessExpiresAt,
refreshToken, refreshExpiresAt}`; the app sends `Authorization: Bearer <access token>` and
`x-ilov3u-device`.

## Settings

`SESSION_SECRET` and `SUB_HASH_SECRET` (random, at least 32 characters; the second is never
changed), `APPLE_CLIENT_IDS` (default the bundle id), `APPLE_TEAM_ID`, `APPLE_KEY_ID`,
`APPLE_PRIVATE_KEY` (without them deletion still runs and records that Apple wasn't revoked),
`PASSKEY_RP_ID` and `PASSKEY_ORIGINS` (default `ilov3u.love`), `MODERATION_PUBLIC_KEY`,
`ABLY_API_KEY`. `npm run check:production` (server/configuration.js) refuses a production
start without the two secrets.

## Tests

- `scripts/test-accounts.mjs` (14): Apple tokens against a local key set (bad signature, unknown
  key, audience, issuer, expiry, issue time, unknown, used and stale nonces), notifications, the
  passkey fixtures (sign-up, sign-in, an added laptop, single use, wrong purpose, no user
  verification, other origin, other relying party, unknown, expired), rotation and reuse, expiry,
  the device cap and replacing, the sign-in limit, the age gate, settings, deletion with Apple's
  revoke (the `client_secret` verified), deletion in a space and the daily job, the blocked-sub
  hash across a deleted and re-made account, CORS.
- `scripts/test-pairing.mjs` (11): invites (reading, accepting once, the reply for the inviter,
  expiry, cancelling, one answer for every unusable invite, the open/day/accept limits per account
  and per IP), one space per person, blocks, leaving and the 7 days, reopening (who may ask and
  answer, decline, a new group, not after a block or the 7 days), reports (unavailable, sealed,
  opened and each item checked by the moderation tools, including every `core/vectors/item.json`
  case), quiet hours (across midnight and both clock changes; passive pushes), per-device Ably
  tokens, two invite-made spaces kept apart.
- `scripts/test-support/webauthn-fixtures.json` is written by `webauthn-fixtures.mjs`, a software
  authenticator shaped like an iPhone passkey (attestation none, ES256, backed up, counter 0).
  They aren't recorded from a device; 2d can add one recorded from the iPhone.
- The core's e2e tests sign in through `/auth/dev/sign-in` and add leaving and reopening.

## Left for 2d

- **The screens:** Sign in with Apple and passkeys (an `AuthPlugin` of our own), the age question,
  invites (link and QR), leave/block/report, devices, deletion and export. Until then the app and
  the website sign in only through the development sign-in (development builds), and production
  says "Sign in with Apple arrives with the next update."
- **Tokens in the Keychain** and Face ID to reopen the app: the session is in `sessionStorage`
  for now, and the Face ID unlock calls are stubs.
- **The client's seat switch** (`LAYOUT` and the transitional `useIsAdmin`/`useIsOwner` in
  `src/lib/session.js`, about 26 files): the server is symmetric now; the screens still lay out by
  seat.
- **The old chat keyring** (`src/lib/chatCrypto/`) has no passphrase to open it any more and is
  dormant: the chat moves to the core's MLS group.
- **Scheduled jar releases** aren't moved out of quiet hours yet (the jar moves into the core in
  phase 4); notes and held items are.
- **Recorded passkey fixtures** from a real iPhone (above).
