# Phase 3: the Rust end-to-end core

The design is [design/ENCRYPTION.md](design/ENCRYPTION.md); this is what was built, how to build it,
and the choices the design left open. The crates and commands are in [core/README.md](../core/README.md).

## Building the iPhone app now needs the core

```sh
npm run build && npx cap sync ios
npm run core:ios     # ios/Core/Ilov3uCore.xcframework + ios/Core/Sources/Ilov3uKit/Ilov3uKit.swift
```

Run `npm run core:ios` **before any iOS build**, on a fresh clone and after any change under `core/`.
The framework is git-ignored; the App target and the three extensions link it (through the
`Ilov3uKit` package product), so without it Xcode stops at `import Ilov3uKit`. It needs the Rust
toolchain in `core/rust-toolchain.toml` (1.100.1, with the iOS targets) and `uniffi-bindgen`, which
the workspace builds. `npm run test:core-ios` runs the package's XCTests on the simulator, with
the real server on PGlite for the round trip (`ILOV3U_SIM_DESTINATION` picks another simulator).

## 3a: crypto and the build pipeline

`ilov3u-crypto` (items, media, backups, the vault, the recovery and safety codes, device
certificates), the JSON vectors written by a second implementation (`core/vectors/generate.mjs`,
node:crypto only), the framework build, the bindings, cargo-deny and the licence list.

The owner's calls on 3a (8 Dec 2026):
- **Advisories:** both ignores in `core/deny.toml` are accepted, with their reasons there. Recheck
  them at every OpenMLS upgrade and before every TestFlight upload (phase-0.md, "Phase 6", step 0).
- **`target-lexicon`'s licence exception** (Apache-2.0 WITH LLVM-exception) is accepted: it's in the
  bindings generator only, never shipped.
- **The MLS interop vectors aren't vendored.** `core/vectors/mls-interop.json` pins the commit and
  each file's sha256; `core/scripts/mls-vectors.mjs` fetches them at test time into
  `core/target/mls-vectors/<commit>/` (git-ignored) and checks them. Offline, `npm run
  core:interop` prints a skip and runs nothing. Their removal was folded into the commit that had
  added them (nothing had been published), so no commit holds them.

## 3b: MLS groups and the store

**`ilov3u-mls`** (ENCRYPTION.md §2, §4):
- **Credentials.** A device's `BasicCredential` identity is its device certificate. The space's two
  account keys sit in group-context extension `0xF0A1` (`0x01 || seat a's key || seat b's key`),
  listed as a required capability, so every device that ever joins understands it.
- **Checks** on every Welcome, Add, external join and Update: a valid certificate whose device key
  is the leaf's signature key, an account key that is one of the two, at most 2 accounts and 5
  devices each (decision 14 (a)), no device id twice. A refusal is
  `Incoming::Refused(SecurityWarning)` and nothing is merged.
- **Commit rules,** enforced by every receiver: an Update (or the commit's own path) may only renew
  the committer's own leaf (same account and device id); Add and Remove only for the proposer's
  own account; an external join only for the joiner's own account; every other proposal type is
  refused (pre-shared keys, re-init, group-context-extension changes, custom). The account keys
  can't change (the partner-assisted restore, decision 3, waits for the owner).
- **Founding at pairing.** The inviter's device makes the group (random 32-byte id) and adds its
  own other devices and the partner's devices in the group's first commit. That one commit is the
  only place the partner's devices are added by the other account, and nobody processes it: every
  other device joins from its Welcome, which it checks whole against the keys it pinned at pairing.
- **Key packages:** 10 one-time ones and a last-resort one, each lasting 30 days; the leaf
  capabilities list the account-key extension and the last-resort extension.
- **Wire format:** handshakes and application messages go out encrypted (mixed-ciphertext policy);
  external joins are public, as MLS requires. 5 past epochs kept.
- **The server's one commit per epoch:** a device's commit stays pending until the server accepts
  it (`confirm_commit`); on a 409 it's dropped (`discard_commit`), the winner processed, and the
  operation retried.
- **Linking** (`ilov3u_crypto::link`): the QR code carries a one-time X25519 key, a 16-byte link
  secret and the account key. The new device replies with its own one-time key and a confirm tag;
  the channel keys come from the X25519 secret with the link secret as salt, so a server that swaps
  either key can neither confirm nor read. The old device sends the account key and the backup key;
  the new one checks the account key against the QR code, certifies itself and is added.
- **Pairing** (`ilov3u_crypto::pairing`): the 128-bit invite secret gives the invite id, the MAC key
  and the card key (HKDF-SHA256); each side's account key travels with an HMAC-SHA256 over the
  role, the invite id, the account id and the key; the card (name and picture) is padded and sealed
  with AES-256-GCM.
- **Recovery join:** the vault gives back the account key; the device certifies itself and joins
  by external commit from the GroupInfo the server holds, then removes the lost device.
- **Removal:** a device removes its own account's devices; signing out is a proposal another device
  commits. A removed device can't read any later epoch.

**`ilov3u-store`** (ENCRYPTION.md §6, §10): one SQLite file in the App Group. Row keys are
HMAC-SHA256 under a key derived from the store key, so neither group ids nor item ids show; each
value is sealed with AES-256-GCM under a per-row key, bound to its row. A fixed check row refuses the
wrong store key at open. Every read and write happens inside `Store::transact`: the cross-process
file lock (waiting at most 5 s by default), then one SQLite transaction, then release. The core is
sans-I/O, so nothing inside waits on the network. SQLite runs with a 256 KiB page cache, no memory
map, a rollback journal (`TRUNCATE`) rather than WAL, because WAL keeps a lock on its shared-memory
file while a connection is open, and iOS kills a suspended process holding a lock in a shared
container, and `secure_delete`, so a deleted epoch's secrets don't stay in free pages. File
protection ("until first user authentication") and the backup exclusion are Swift's to set when the
`Core` object first opens the store (next slice).

**Vectors:** `pairing.json` (the derivations, both MACs, the sealed card, 9 MAC checks including a
swapped key and a reflected MAC, 5 bad cards) and `link.json` (the QR code, the reply, the channel
keys, the sealed keys, a swapped reply key, a low-order key, keys for another account).

**Scenarios** (`crates/ilov3u-mls/tests/scenarios.rs`, each phone with its own SQLite store):
pairing; pairing with a server that swaps keys; linking; the recovery join; removal and signing
out; rule-breaking commits and a Welcome with a stranger, refused; a commit race; key-package
exhaustion; two OS processes sharing one store.

**First memory and time figures** (this Intel iMac, x86_64 macOS, release profile as shipped;
`npm run core:measure`): a fresh process opens the store, loads the device and the group, and
processes one application message. About 16 ms in all (store open about 3 ms, loading about 5 ms,
processing about 7 ms, commit about 1.5 ms), with the lock held about 13 ms. Peak resident memory
about 3.3 MB, against 1.5 MB for the same binary doing nothing; peak footprint about 1.3 MB against
1.0 MB. The iPhone, inside the notification extension, measures the real budget at the phase 3
sign-off.

## 3c: the delivery service, the engine and the phone

The owner's calls on 3b (8 Dec 2026):
- **The founding exception** stays, narrowly: only the founding commit may add the other account's
  devices, and only the devices of the two account keys pinned (by MAC) at pairing; every joiner
  checks the whole Welcome. `a_founding_commit_with_a_third_account_is_refused` covers a third
  account's key package, a Welcome naming one, and a founding that swaps the partner's account.
- **The byte layouts** are accepted, and they are the web core's spec: ENCRYPTION.md Appendix A
  (crypto) and Appendix B (the engine's messages, the outbox, the delivery routes).
- **A joined member's leaf** is an `Option` (none until the Welcome is merged), not `u32::MAX`.
- **On-device measuring** waits for the iPhone.

**The delivery service** (`server/lib/delivery.js`, `server/routes/delivery.js`, tables in
migration 0000; routes in Appendix B): everything under `/api/mls` and `/api/items` needs a
session and goes through `db.forSpace`; all but registration, the account key, the space and the
vault need the device header naming a live device of the signed-in person. The server only
stores and relays sealed bytes:
- devices: at most 5 per person; a revoked device's requests are refused;
- key packages: 10 one-time and a last-resort one per device; a claimed one-time package is deleted;
- commits: one per epoch, by a compare-and-swap on the space's epoch and the primary key
  (space, epoch); the first wins, the rest get `409 {epoch}`; the GroupInfo is kept for external
  joins; the commit fans out to every other live device, the Welcome to the added ones;
- inboxes: per device, in order, deleted on acknowledgement, dropped after 30 days;
- items: id, version, author (person and device), time, padded size, the ciphertext or a blob
  path, the commitment, `visible_at`, view-once. Only the latest version is kept; only the author
  writes; a delete leaves a tombstone and takes both people's key backups and the blob; "viewed"
  (view-once, by the partner) takes the ciphertext and the blob; until `visible_at` the partner's
  devices see a stub without the ciphertext and a fetch is `403 held`;
- key backups per person and item (latest version), the vault per person, locations latest per
  device and gone after 24 hours. The daily job prunes inboxes past 30 days and stale locations.
The existing feature routes are unchanged. A local `.data/pglite` made before this slice lacks the
new tables (0000 was regenerated in place): delete it.

**`ilov3u-core`**, the engine, is sans-I/O: every call works on the sealed store in one
transaction and queues HTTP requests in a persisted outbox; the host sends them and hands back the
answers (`next_requests`, `handle_response`), so the app, the notification extension and the
widgets can share one store across processes (each request leased for 60 s). A failed request is
parked until the next `sync()`. It does: the account key and this device's certificate,
registration and key packages (topped up below 5); pairing (`invite`, `accept_invite`,
`finish_pairing`; the inviter founds the group); linking (`link_offer` … `link_finish`, then
`add_device`); `remove_device` (one's own; for this device, a leave proposal); `update_keys`;
recovery (`join_with_recovery`: the vault, a new certificate, an external join, the key backups,
then every item since the start); `sync`; `handle_push`; `send`, `edit`, `delete`, `mark_viewed`,
`open_item`, `items`; `seal_file` and `open_file`; the safety code and its QR scan; `devices`;
`close` (signing out); and a minimal `widget_snapshot`. Each item version has a fresh key, sent
in an MLS application message with the ciphertext's hash (and the ciphertext itself when it is
3 KiB or less and not time-locked); every key is backed up under the backup key.

**`ilov3u-ffi`** exports one `Core` object (a `Mutex` around the engine) and the free functions,
with every error in one `CoreError` enum. The framework now links `ilov3u-mls` and `ilov3u-store`
too: ios-arm64 3,256,160 bytes (was 426,096), simulator 7,073,504 bytes (x86_64 3,804,128, arm64
3,239,648; was 851,952): the dynamic framework's binary, local symbols already stripped.

**On the phone** (`ios/Core/Sources/Ilov3uKit/CoreHost.swift`, `ios/App/App/CorePlugin.swift`):
`CoreHost` keeps the store key in the Keychain group the app and its extensions share
(`group.love.ilov3u.app`), the account and backup keys in the app's own group, both "after first
unlock, this device only"; the recovery code is the one iCloud Keychain item, unless the person
keeps it. The store lives in the App Group's `Core` folder, protected "until first user
authentication" and excluded from backups. It sends the core's requests with the session token and
the device id. `CorePlugin` (`AppCore`) runs every call on its own serial queue and returns content
and statuses only; the recovery code is shown in a native alert. `src/lib/core.js` is the page's
one interface over it (and over the wasm core later); nothing in the app calls it yet.

**Tests:**
- `core/crates/ilov3u-core/tests/e2e.rs`, the engine against the real server on PGlite
  (`scripts/core-test-server.mjs`, an empty database; skipped without node_modules): two accounts
  made by the development sign-in, one with two devices: pairing through the invite routes, linking
  through the link relay, the safety code; sending, editing, deleting, view-once; `visible_at`
  holding an item back; removing a device; a recovery join reading the history from the backups;
  a commit race settled by the 409; leaving (both sides closed) and a reopen founding a new group
  (phase 2c).
- `scripts/test-delivery.mjs`: one commit per epoch (and a concurrent race), inbox order and
  acknowledgement, the 30 days, revocation, versions, backups and the vault, deletes, view-once,
  `visible_at`, locations, two spaces kept apart, no session or device.
- XCTest (`npm run test:core-ios`): `CoreHost` pairing, sending and opening against the server,
  then signing out; the Keychain items' attributes; the store key and a wrong one. The package's
  test bundle has no host app, so it has no Keychain on the simulator (-34018): the tests keep
  keys in memory (`CoreKeyStore`), and the app uses the Keychain.

## 3d: pushes, the extensions and the restore

**`/admin/*` takes the ops key** (`server/auth/opsKey.js`), never a session: the request carries the
key, the server hashes it and compares the hash with `OPS_KEY_SHA256` (constant time). Without
`OPS_KEY_SHA256` every admin route answers 404; a session, a wrong key or the hash itself gets 401.
**The owner's step:** make a long random key in your own terminal, keep it in your password
manager, and set the SHA-256 of it (64 hex characters) as `OPS_KEY_SHA256` in the server's config.
The key itself goes in no config and no repository.

**The APNs sender** (`server/push/apns.js`, ENCRYPTION.md §11): Node's `http2` and an ES256
provider token signed with `node:crypto`; the token lasts 40 minutes (renewed at once on
`ExpiredProviderToken`, never more than once in 20 minutes otherwise); a production
`BadDeviceToken` is tried once on the sandbox gateway; `410`/`Unregistered` clears the token.
`@parse/node-apn` and node-forge are gone.

**Content pushes** (`server/push/content.js`; the payload is ENCRYPTION.md Appendix B, "Pushes"): a
new item's key message (`POST /mls/messages` with `itemId`) pushes the partner's devices an alert
with `mutable-content`, the words "something new ♡", the space and item ids, and, within 4 KB, the
device's waiting MLS messages and the sealed item. Never words. Quiet hours make it passive and
silent; at most 30 per device in 10 minutes. **Held items** are pushed when `visible_at` comes
(`server/push/held.js`: at boot, every 30 s and in the daily job; claimed once, so a restart neither
loses nor repeats one). The legacy feature pushes are unchanged until the features move to the core.

**The notification extension** calls `CoreHost.handlePush(payload, budget: 20)`: the core
processes the carried messages, opens the item from the sealed copy when it can, else asks for one
fetch (inbox or item) and opens on the second call; at most two rounds, then the words, sound,
category, thread and picture go on the notification, the result is saved, and the widgets reload.
The store lock waits at most 5 s; a busy lock, no network, a missing key or a store the app hasn't
made leaves the fallback. The extension never creates or wipes the store
(`CoreHostConfig.appExtension`), and its API base is the one the app last used (App Group, https,
or a local http server on the simulator only). With locked notifications on, the words stay
neutral. Its last run is kept in the App Group (`lastPush`: time, rounds, peak memory, outcome).

**Widgets and replies through the core.** The "Thinking of you" widget's buttons seal the signal in
the widget's own process (`CoreHost.sendFromExtension`, the core's `send_requests(item_id)`: only
that item's upload and key message, with the extension key) and show what last came from the
partner ("😘 from Sam ♡", for 6 hours) from `widgetSnapshot`. A notification reply, a heart and the
"send one back" buttons go through the core in the app, in the background, when the notification
came from the core. The extension key may now `POST /mls/messages` and `PUT /items/:id`; commits,
backups, the vault and devices still need the app's session.

**Starting over and the partner-assisted restore** (ENCRYPTION.md §4, Appendix B). With no recovery
code and no other device, "Start over" on the restore screen (after a confirmation listing what's
lost) makes new keys; the server signs the account's other devices out and deletes its key backups
and vault. Both phones then show the safety-code change: a notice in the space and a banner ("Check
it") until the two check each other again. Only then does the partner's phone offer "Help restore":
one commit replaces the old account key with the new one, takes the old devices out and adds the
new one; every device checks exactly that. The helper then sends the space's item keys over MLS (200
to a message; never view-once), and the new phone, which holds its Welcome until its person checks
too, backs them up under its new backup key and reads the history again.

**Measured** (this Intel iMac, iOS 26 simulator; the iPhone figures wait for the sign-off):
- `handlePush` in XCTest against the real server: a chat message carried in the push 15 ms (no
  fetch); a letter, too large to ride along, 66 ms (one item fetch); an ids-only signal 32 ms (one
  inbox fetch); a busy store gives up at 5.0 s with the fallback; no network 12 ms, fallback
  ("network", no second try). Peak footprint 18.8–19.4 MB, of the whole test process (XCTest
  included), so an upper bound for the extension's own.
- A widget send through the core: 144 ms in XCTest, 129 ms in `e2e.rs` (the item and its key message).
- The two-simulator run (`ILOV3U_FLOW_PUSH=1 npm run ios:flow`): after pairing, the kiss on one
  phone's widget went through the core in the widget's process (`PUT /api/items/:id` and
  `POST /api/mls/messages`, both 200; "sent to Sam" on the widget); the server's push for the other
  phone was 1,096 bytes (the fallback words, the ids, its waiting MLS message and the sealed item)
  and left 171 ms after the key message; that phone's widget then showed "😘 from Robin". `simctl
  push` on this Mac hands the alert to SpringBoard without running a service extension (the
  Simulator's push service has no connection here), so that step is skipped and the other phone's
  app catches up instead, as a phone whose extension can't open a push would. The extension's own
  run, and its memory, are measured on the iPhone.

**Tests:** `scripts/test-apns.mjs` (against a local http2 server: the token and its renewal, dead
tokens, the sandbox fallback, the content payload within 4 KB, quiet hours and the cap, a held item
pushed on time and one whose time came while the server was down, pushed when it boots:
`test-support/held-restart-child.mjs`),
`scripts/test-delivery.mjs` (starting over), `e2e.rs` (`a_partner_assisted_restore_after_starting_over`,
`a_widget_signal_goes_through_the_core_in_the_widget_process`), the MLS scenario
`a_partner_assisted_restore_replaces_one_key_and_nothing_else` (and its refusals),
`CoreHostPushTests` (XCTest: budget, busy lock, missing key, no network, the extension's send).

## 3e: the QC findings

Fixes for the independent QC of phase 3d (F1–F8) and the owner's two additions.

- **F1, failing closed** (`server/configuration.js`, ACCOUNTS.md §12). The mode comes only from
  `ILOV3U_ENV` (`development`, `test`, `production`); unset or unknown, the server, `api/index.js`
  and the migrations refuse to start. Development and test accept only a local database. Production
  runs every `productionConfigurationIssues` check at boot and stops on any; no secret falls back to
  a development value. The dev sign-in, the seeded space, the app's test mode, the old plain
  chat-key routes (`/me/chat/keys…`, 404) and deletion's `dev` stand-in are gated on
  `env.devTools`, true only in development and test. **Railway gains** `ILOV3U_ENV` set to
  `production` and `NODE_ENV` set to `production`. Tests: `scripts/test-startup.mjs` (unset, for the
  server, the API entry and the migrations; unknown; production missing a secret or keeping a
  development stand-in; production fully set; development with a remote database), and
  `test-production.mjs` ("Production reaches none of the development tools").
- **F2, who may send `keys`** (ENCRYPTION.md Appendix B). A device takes `keys` only while it waits
  on its own restore, from the device that committed it (the Welcome's sender, recorded), and only
  for authors who are one of the space's two accounts; opening any item compares the server's
  `author.userId` and `deviceId` with the sealed author and refuses a mismatch. Test: `e2e.rs`
  `a_forged_keys_message_never_chooses_an_items_author` (a stranger's `keys`, the partner planting
  an item sealed as if the restored person wrote it, an author outside the space).
- **F3, logs carry no data.** Database errors carry the query's parameters in their message, so
  routes log `errorLabel(error)` (`server/lib/logSafe.js`: the error's name and code) and nothing
  else. Test: `scripts/test-logs.mjs` (no `console.*` call passes an error or its message; a forced
  database failure in chat, duo and the app's error handler logs only `Error P0001` or `42P01`).
- **F4, the client's address**: the entry `TRUST_PROXY_HOPS` from the right of `X-Forwarded-For`
  (default 1), else the socket's; `X-Real-IP` is never read. **Check Railway's header at the
  first deploy** (ACCOUNTS.md §11). Test: `scripts/test-client-ip.mjs` (spoofed entries to the
  left and a forged `X-Real-IP` don't escape the sign-in limit; two hops).
- **F5**: deleting an account deletes its key backups in every space in the `keys` step. Test:
  `test-accounts.mjs` (A's backups gone, the partner's kept).
- **F6, a checked key that changes** (ENCRYPTION.md §5). A recovery join whose vault says the
  partner was checked, but which finds a different partner key, holds every send and edit
  (`sendsHeld`, and the safety banner says why) until the code is checked again; an unchecked pin
  shows the banner only. Tests: `e2e.rs` `a_recovery_join_holds_sends_when_a_checked_partner_key_changed`,
  `a_recovery_join_with_an_unchecked_pin_shows_the_banner_only`.
- **F7.** The extension key travels only in the `Authorization` header (`?key=` is gone). Release
  builds of the app and its extensions accept only `https://ilov3u.love` as the API base
  (`ILOV3U_API_HOSTS` in `Base.xcconfig`, `Ilov3uApiHosts` in each Info.plist; Debug keeps the
  local simulator server). The recovery code is typed into a native sheet (`restoreTyped`), never
  the web view. Ably tokens last 15 minutes. A rolled-back store row is an accepted risk
  (ENCRYPTION.md §12). Tests: `ApiHostTests` (XCTest), `test-ios-guard.mjs`, `test-personal-world.mjs`
  (`?key=` refused), `test-chat-live.mjs` (15 minutes), `test-core-js.mjs` (`restoreTyped`).
- **F8**: every `:id` route takes only a well-formed id (`server/lib/ids.js`); anything else is a
  404, never a 500. Test: `scripts/test-route-ids.mjs` (every parameterised route, malformed ids).
- **What the server keeps, and why** (ENCRYPTION.md §7): `devices.label`, `devices.last_error`,
  the app and OS versions, `reports.reason`, `invite_attempts.ip_hash`.
- **Starting over asks for a fresh sign-in** (ACCOUNTS.md §7). The start-over screen asks for Sign
  in with Apple or the passkey (deletion's check, now `server/auth/reauth.js`); `POST
  /account/start-over` lets that device start over once within 5 minutes, and `PUT
  /mls/account-key { startOver }` uses it up (`401 reauth_required` without). Tests:
  `test-accounts.mjs` (another Apple ID, another device, single use, the retry), `test-delivery.mjs`
  (in production: no dev stand-in, an expired grant, another device's or another person's),
  `e2e.rs` (refused without, then the restore as before).

## Not yet

- Pairing and linking payloads travel through the page until 2c's routes carry them; the invite
  is a link plus an offer.
- The server doesn't check device certificates; every device does, against the pinned account
  keys.
- Media are sealed whole in memory (`seal_file`); streaming waits for large videos.
- `close()` signs this device out only; the break-up (§8) is 2c's.
- A sign-out is committed by one's own other device, or by the partner's when there is none.
- The chat screen still reads the legacy routes: core signals show in notifications and the
  widget, and on the chat screen when chat moves to the core (phase 4).
- The content-push rate cap and the held sweep's timer live in each server process's memory.
- The legacy plain chat (phase 0's routes) still answers in production until chat moves to the
  core; only its old key routes are closed.
