# ilov3u: end-to-end encryption (design)

Phase 1a. The owner accepted it on 8 December 2026. Phase 3 built the core
([docs/phase-3.md](../phase-3.md)) and phase 2c the server's accounts and pairing; phases 4–5 move
each feature onto it. "The core" means the Rust library described in section 10.

## In plain words

**What's protected.** Everything the two of you write, send or keep in your space: chat messages,
signals, reactions, notes, letters, jar notes, photos, videos, voice notes, moods, shrine items and
locations. Each one is locked on the phone that made it, with its own key, and only your phones and
your partner's phones can open it.

**From whom.** From us, the people running ilov3u. From anyone who breaks into our server, database
or file storage. From the hosting companies, Apple's push service and anyone listening on the
network. They only ever hold locked boxes. The keys stay on your phones, apart from one copy kept in
your own backup, which is locked with your recovery key.

**What the server can still see.** Who has an account and who is paired with whom. Which devices
you have. When each of you sends something, roughly how big it is, and how often. It can't see what
you said, what a photo shows, or (decision 4) even whether it was a letter or a chat message.
Section 7 lists everything.

**When a phone is lost:**
- **Recovery key in iCloud Keychain (the default):** your new iPhone signs in, finds the key, and
  brings back your whole history.
- **You kept the key yourself:** type it in, with the same result.
- **Old phone still works:** scan a code from it instead.
- **Your partner** always sees "a new device was added".
- **Phone and recovery key both gone:** your partner's phone can give your shared history back once
  you've checked each other again (decision 3). Otherwise you start again, with only new things.
- **The lost phone itself:** remove it from another of your devices and it gets nothing new. What's
  already on it is protected by its passcode.

**Checking it's really your partner.** Each couple has a safety code: 60 digits and a QR code. Scan
each other's code once. It only changes if one of you starts over without a recovery key, and then
you both see that it changed.

**Notifications.** Your phone opens each notification itself; the server only sends "something new
♡". With locked notifications on, even your phone shows only that until you open the app.

**Break-up.** Each of you keeps what's on your own phone. The shared space closes straight away, and
its copy on the server is deleted after 7 days.

**Updates.** Over-the-air app updates are signed on the owner's Mac. A hacked server can't slip in
changed code; at most it can hold an update back.

**Honest limits.**
- Nothing stops a partner taking screenshots.
- Deleting removes a thing from both phones and the server, but not from a screenshot or a modified
  app.
- An unlocked phone in someone else's hand shows whatever is on it.

## Decisions for the owner: accepted

**Accepted (8 December 2026).** The owner accepted every recommendation below (E1–E14): each
"Recommend" is now the decision.

1. **Trusting new phones.**
   - (a) Each person's account key vouches for their own devices. You check each other once, and a
     new phone doesn't change the code (you both still see "a new device was added").
   - (b) Check every device separately.
   - **Recommend (a).**
2. **What the recovery key brings back.**
   - (a) Everything still on the server: chat, notes, letters, jar, photos. This needs a key backup
     on the server, locked with the recovery key.
   - (b) Only your identity; a new phone starts with an empty history.
   - **Recommend (a).**
3. **Phone and recovery key both lost.**
   - (a) Your partner's phone restores your shared history after you check each other again, in
     person or on a video call. It reveals nothing new, because your partner already has all of it.
   - (b) Not offered.
   - **Recommend (a).**
4. **What the server knows about each item.**
   - (a) Only "an item", its rough size and any schedule. It can't tell a letter from a chat message.
   - (b) Its type too. Simpler server code, but more for the server to know.
   - **Recommend (a).**
5. **Locked notifications by default.**
   - (a) Off. iOS already hides the words while the phone is locked ("Show Previews: When
     Unlocked"). Each person can turn the lock on, and it covers the widgets too.
   - (b) On for everyone.
   - **Recommend (a).**
6. **A partner's safety code changes.**
   - (a) A notice in the space and a banner until you check again. Messages keep flowing.
   - (b) Sending is blocked until you check again.
   - **Recommend (a).**
7. **Deleting.**
   - (a) You can delete anything you sent, at any time, from both phones and the server. The app says
     plainly that screenshots can't be undone.
   - (b) Only within an hour of sending.
   - (c) Delete for yourself only.
   - **Recommend (a).**
8. **Unopened view-once photos expire after:** (a) 14 days, (b) 30 days, (c) never.
   **Recommend (a).**
9. **The 7 days after a break-up.**
   - (a) The space turns read-only. Each of you can still download anything not yet on your phone,
     but nothing new can be sent.
   - (b) Frozen at once: only what's already on each phone stays.
   - **Recommend (a).**
10. **The shrine (the public page).**
    - (a) Shrine items are private by default. Publishing one makes a plain copy that anyone can
      read, and it's labelled as public.
    - (b) The whole shrine is public.
    - (c) No public page.
    - **Recommend (a).**
11. **Games (phase 7).**
    - (a) Board-game moves stay readable by the server, which referees the turns. Anything typed is
      encrypted. This keeps the ported games as they are.
    - (b) Everything is encrypted and the phones referee.
    - **Recommend (a).** Decide whether moves count as "content".
12. **Where encrypted photos are stored.**
    - (a) Supabase Storage, in ilov3u's own project: 1 GB free, and it only ever holds locked files.
    - (b) Cloudflare R2: 10 GB free, but a new sign-up.
    - **Recommend (a)** for the beta.
13. **France.** An app with its own standard encryption needs a French declaration to be on the App
    Store in France.
    - (a) Leave France out until the declaration is filed.
    - (b) File it before the first release.
    - **Recommend (a).**
14. **Devices per person:** (a) up to 5, (b) no limit. **Recommend (a).**

## 1. Threat model

Things to protect: content (items and media), keys, and who can read the space.

**A malicious or breached server.** This includes its database, storage, Railway, Supabase, Ably and
APNs.
- It can see the metadata in section 7.
- It can delay, drop, reorder or withhold traffic. Devices detect replays and gaps, but can't force
  delivery.
- It can release a time-locked item early.
- It can't read anything.
- It can't add a hidden device or swap a key without being noticed:
  - a device needs an account key's signature;
  - a swapped account key changes the safety code;
  - every device that joins is announced to both partners.

**A stolen phone.**
- **Locked:** Data Protection and the passcode protect it.
- **Before the first unlock after a restart:** nothing in the core's store or Keychain can be read.
- **After the first unlock:** an attacker with a working exploit could reach the store key. We need
  that access class so notifications can open while the phone is locked, and it's weaker than iOS's
  "complete" class.
- **Unlocked:** whoever holds it sees what's on it.
- **Removing it** (section 2) stops anything new reaching it. An optional Face ID app lock helps.

**A partner after a break-up.**
- They keep what's on their own phone, by design.
- They get nothing new: the space is closed, their devices delete the group's state, and the server
  refuses them.
- While you're together, your partner can read the whole space. That's what it's for.

**A partner's own modified app, in a game** (accepted, lists/66 U4). Partners trust each other's
clients. A game's sealed parts (a teacup shuffle's swaps, a made thing's hidden half, a quiz's
answers) are opened by the players' own phones, and a phone sometimes holds one before its owner
should look (the receiver asks to watch the teacups, and their phone gets the swaps). A modified
app could peek early. That only spoils a game between the two of them: it reads nothing the space
doesn't already share with them. The server, as referee, sees only numbers and tags (section 7,
Games), so a breached server can't peek at all.

**A network attacker.** TLS on every connection, with end-to-end encryption on top. They see only
timing and sizes to our hosts.

**A compromised update host** (Vercel, the server, the repository): see 1.1.

**Out of scope:**
- a compromised iOS or malware on the phone;
- Apple's signing of store builds;
- the owner's signing Mac, which is trusted;
- coercion.

### 1.1 Signed over-the-air updates

**What they protect.** The screens of the bundled app are web code, and they see opened content. The
phone only switches to a new version when:
- its file list is signed with the key on the owner's signing Mac; and
- every file matches its SHA-256.

So a hijacked host, server or repository can't make phones run changed screens.

**What they don't protect:**
- **Withholding.** A host can keep phones on an older version. It can't roll them back below the
  version they have.
- **The signing Mac.** Whoever holds that key can ship screens that read whatever they ask the core
  to open. The bridge between the screens and the core is the boundary.
- **Native code** (the core, extensions and widgets). That ships only in store builds, signed by
  Apple.
- **The web version (later).** A browser loads code fresh from the host on every visit (section 12).

**Rule:** keys never cross into the web view. The screens ask the core to send or open and get
content back, never a key. Today's chat passes its key from JavaScript to the Keychain; that goes.

## 2. MLS setup

- **Protocol:** MLS 1.0 (RFC 9420), using OpenMLS with its RustCrypto provider, pinned to one version.
- **Ciphersuite:** `MLS_128_DHKEMX25519_AES128GCM_SHA256_Ed25519` (0x0001), MLS's
  mandatory-to-implement suite: X25519, AES-128-GCM, SHA-256 and Ed25519. It's the best tested and
  the most interoperable. Post-quantum comes later (section 12).

### Keys and credentials

- **Account key.** One Ed25519 key pair per person, made at sign-up.
  - The public half is stored with the account.
  - The private half is on each of that person's devices (Keychain, app-only access group, this
    device only) and in their vault (section 4).
- **Device keys.** Each device has its own MLS signature key (Ed25519) and leaf keys, which OpenMLS
  manages.
- **Device certificate.** The account key signs `"ilov3u device v1"`, the account id, the device id,
  the device's signature key and the issue time. The MLS credential is a `BasicCredential` whose
  identity is this certificate.
- **The space's two account keys** sit in an app-defined group-context extension. Every device
  therefore agrees on them, and only a commit can change them.
- **Checks.** Every device checks every credential it meets: Welcome, Add, external join, update.
  - The signature must be valid.
  - The account key must be one of the space's two.
  - There can be no more than 2 accounts and 5 devices per account.
  - Anything else is refused, and the space shows a security warning.
- **Binding to the login.** The server records which account key belongs to which login. The
  partner pins it at pairing, authenticated by the invite secret, and checks it with the safety
  code. A login reset can't change it silently.

### Pairing, the crypto side (ACCOUNTS.md has the flow)

- The invite link or QR carries a 128-bit secret in the `#fragment`, which never reaches the server.
  An invite id (the only part the server sees) and a MAC key are derived from it.
- Each side sends its account key with a MAC under that key, and checks the other's. A server that
  swaps a key fails the MAC. An invite lasts 24 h and is used once.
- The inviter's device creates the group (a random 32-byte group id) with its own devices. It then
  adds the partner's devices from their key packages.

### Key packages

- Each device uploads 10 one-time key packages and 1 last-resort package. They carry its
  certificate, last 30 days, and are topped up when the app opens.
- The server hands one out per request and deletes it, except the last-resort one.
- They're used when one device adds another: pairing, linking, and a partner-assisted restore.

### One group per space

- **Members:** one MLS group per couple. Its members are devices, not people: 2 accounts, each with
  up to 5 devices.
- **Wire format:** handshake messages go encrypted (OpenMLS's mixed-ciphertext policy), so the
  server can't read proposals. External joins are public, as MLS requires.
- **Ratchet tree:** Welcome and GroupInfo carry it.

### Adding and removing devices

- **Linking, with an old device to hand.**
  1. The old device shows a QR code carrying a one-time X25519 key.
  2. That key sets up a short-lived channel, which the server relays without being able to read it.
  3. The old device sends the account key and the backup key over that channel.
  4. The new device publishes its certificate and a key package.
  5. The old device commits an Add and sends the Welcome.
- **No old device, with the recovery key.** The vault gives back the account key. The device
  certifies itself and joins with an external commit, using the latest GroupInfo held by the server.
- **Removing.** Another of your devices sends a Remove commit, and the server revokes that device's
  session and push token at the same moment. Signing out removes the device itself.
- **Notices.** Every join and every removal posts a notice for both partners.

### Epochs, commits and who may commit

- **Any device may commit:**
  - an Update of its own leaf: at least every 7 days, and after any removal. Since phase 6b the core
    does it by itself: when a device has read its inbox to the end and is in step, and 7 days have
    passed since its leaf last changed (its own commit or its join), or its leaf's key-package
    lifetime ends within 7 days, it commits an Update (`leaf_update_due`, `LEAF_DAYS`). Its own
    commits count, so a device that commits anyway never sends an extra one;
  - an Add or Remove of its own account's devices;
  - an external join for its own account. Since phase 6d (QC6 F1) the join may remove at most one
    leaf, and only the joiner's own old leaf: the same account, the same device id and the same
    signature key. A join with a new key under an existing device id is refused
    (`ExternalRemoval`); a new key is a new device, added by one of the account's devices. Test:
    `scenarios.rs` `an_external_join_with_a_new_key_under_an_existing_device_id_is_refused`.
- **No device may add or remove the other account's devices.** The one exception is a
  partner-assisted restore (section 4), after the two of you have checked each other again. It also
  updates the account-key extension.
- **The server accepts one commit per epoch:** the first to arrive. Others get a 409, process the
  winner, and retry.
- **Every device enforces these rules.** A commit that breaks them is refused, and the space offers
  to rebuild the group from verified devices (section 12).
- **Old epochs:** a device keeps its last 5 epochs' secrets to read late messages, then deletes them
  (forward secrecy).

### The fast way (one request for a message, one for a catch-up)

Since build 17 a message is one request, and so is everything a phone asks when it opens. What's
sealed, and how, is unchanged: these only carry the same bytes in fewer trips.

- **`POST /mls/send`** stores the sealed item, puts its MLS message in the other devices' inboxes
  and takes the writer's own wrapped key record, all or nothing (`server/lib/send.js`). Asked again
  with the same version and commitment, it changes nothing, so a lost answer never sends twice.
- **`POST /mls/sync`** takes what the phone has read and its key records, and answers with the
  inbox, the item changes, the key package count and the account keys. `?app=1` (opening, coming
  back) adds what the page asks then: the session, the account, the space, the games' summary and a
  token to listen on the live channel (`server/lib/comingBack.js`).
- **The live event says what it was about.** `sync { v, from, to: { device: [seq, before] }, change:
  [seq, before] }`: each device's own inbox number and the change number, each with the one before
  it. A phone that has the one before knows nothing is missing. A phone that doesn't, or that hears
  nothing more for 0.25 s, asks once (`handle_live` in `fast.rs`).
- **The sealed message is inside the event** (`message`, and `item` when it's small): the same locked
  bytes the server has, which Ably can't open either (the owner's yes, 16 Dec; the privacy policy,
  section 9, says so). Ably keeps what's said for two minutes, its own default, and nothing asks for
  longer. One switch turns it off without a release (`ILOV3U_SEALED_LIVE=0` on the server): the event
  then carries only numbers, and the phone fetches the message itself.
- **A phone takes each thing once.** Inbox numbers it has read and versions it has are passed over,
  whichever way they come: the event, a push, a catch-up, or the last two minutes the channel
  repeats to a phone that joins it.
- **Without the live channel** an open screen of the two of them asks every 4 s, as before.
- **Older builds** use the older routes, which stay.

### What the server (the delivery service) stores

- **Per space:** the group id, the epoch number, the latest GroupInfo (public keys and certificates
  only; each commit uploads a new one) and the device list.
- **Per device:** an ordered inbox of MLS messages, each deleted once the device confirms it. After
  30 days unconfirmed it's dropped, and that device must rejoin. It does so by itself (section 12,
  risk 3, "self-heal").
- **Also:** key packages, the item store (section 3), key backups and vaults (section 4), and push
  tokens.
- **Never:** private keys, epoch secrets, item keys or plaintext.

## 3. Per-item keys

### Every item

1. **A key per version.** The author's device makes a random 256-bit key for each version of an
   item. HKDF-SHA256 (salt: the item id) turns it into:
   - an encryption key;
   - a nonce;
   - a 32-byte key commitment.

   Each key seals exactly one plaintext, so a nonce never repeats.
2. **Sealing.** The plaintext (the type, the words, media references with their keys, and what it
   replies to) is padded to a Padmé size and sealed with AES-256-GCM. The additional data is
   `ilov3u/item/v1`, the space id, the item id, the version, and the author's account and device.
3. **Storage.** The server keeps:
   - the item id, version and author;
   - the time and the padded size;
   - the ciphertext, or a blob path for media;
   - the key commitment;
   - optional flags: "visible at" and view-once.
4. **Delivery.** The key goes to every device in the space in an MLS application message. It carries
   the item id, the version, the key, and the SHA-256 of the ciphertext. MLS authenticates the
   sender, and the hash stops the server swapping the ciphertext. Small items ride in the same
   delivery, and the same push.
5. **Backup.** Each device adds the key to its owner's key backup (section 4).

The same scheme covers each chat message, signal, note, letter, jar note, shrine item and mood. A
reaction is a small item that points at its parent.

**The chat, as built (phase 5a).** Every part of the chat is an item sent with `send`; the server's
chat tables and routes are gone (section 7):
- `chat` `{ type: text|image|gif|sticker|voice|song, text?, replyTo?, spoiler?, spoilerCaption?,
  album?, caption?, clientId? }`: a message. Its files (an album's photos and videos with their
  thumbnails, a voice note, a sticker) are named by the item itself (`files[]` with each file's
  `part` and role) and claimed by it (`attachObjects`). A reply holds only the id it answers; the
  quote is filled in on the phone. A song card holds its https link and nothing else
  (`song: { url }`): the phone fetches the title, cover and preview from the music service.
- `signal` `{ signal, answers?, answering?, name?, emoji?, sound?, clientId? }`: one of the seven,
  or a named one, whose words travel inside the item so the partner's phone words it even before it
  has the catalogue.
- `signal_kind` `{ name, emoji, sound }`: a signal the two of them named; the open ones are the
  space's catalogue (the chat's picker and the Signals widget read it from the store).
- `us_title` `{ text, font, colour, effect, scene?, wear?, setAt }` or `{ cleared, setAt }`: how the Us
  page looks, one small item either of them may write; the newest one counts. `scene` is the picture
  behind the two of them, `wear` how each one's picture and name are dressed (`me` is who wrote it).
  Never a photo or a name: those stay in each person's own card.
- `reaction`, `memory` (`{ parent }`, "our memories") and `read` (`{ through }`, a read receipt):
  small child items with no push of their own, gone with their parent (the 4a rule).
- Edits and deletes are 4a's: a new version, or the author's delete with its children. The partner
  gets "hide for me", which hides the item on that phone only (nothing is sent).
- Paging reads the store in the order this phone learned the items (each item's `place`), so the
  history's cursor is a per-phone sequence number, never a time (MIGRATION-MAP section 6).

**Games (phase 7a, 7b).** `play` `{ game, part, text?, media?, … }`: what someone types, draws,
makes or photographs in a game, sealed on their phone; a match's start or move names it by id
(section 7). `part` is one of `drawing`, `strip`, `word`, `clue`, `name`, `key` (a tag key, with the
setter's note as `text`), `guesses` (a secret word guesser's own guesses) or, for the made games
(7b), `bouquet`, `outfit`, `colour`, `photo`, `fortune`, `quiz` (with the round's tag key inside)
and `answers`. `text` is 200 characters at most, a picture is only ever `media` as `media:<item id>`
(a photo the space sealed, never an address), and the whole body is 64 KB at most (the core's
`check_play`). No push of their own: the server's "your move" or "something new ♡" is the only one.

Locations use it too, with three differences:
- they're never backed up;
- the server keeps only the latest one per device;
- it deletes that after 24 h.

### Scheduled and time-locked items

This covers letters with an unlock date, jar notes released over time, and scheduled notes.
- The key goes out when the item is written.
- The server holds the ciphertext back from the partner's devices until the item's "visible at"
  time, then pushes it.
- The partner has the key but not the box. The server enforces the timing: a breached one could
  release early, but still couldn't read.
- As built (phase 4a, with 4b's envelope and 4c's zones):
  - A dated letter opens at 00:00 on its day **in the receiver's time zone** (phase 4c). The
    writer's phone works the instant out from the partner's zone, which comes with the space data
    (`GET /session`'s `partner.tz`), and sends it as the item's `visible_at`
    (`shared/surprise.js` `opensAtMidnight`). A jar note waits for 08:00 in the jar owner's zone.
    A "surprise me" note's time is picked on the writer's phone too, at random inside the space's
    notification hours in the partner's zone (`surpriseTime`; the hours come with `GET /session`).
    The server never picks it, so it can't tell a surprise from any other scheduled note.
  - Quiet hours (22:00 to 08:00 by default) never move a dated letter: it opens at the receiver's
    midnight, and its push in quiet hours is silent (4c Unresolved 1, the owner's call A7). A
    note's time and a surprise's are moved past the partner's quiet hours on the writer's phone
    (`shared/quietHours.js` `sendAtFor`); `putItem` no longer moves any time, it only hushes the
    push.
  - The held-item sweep (push/held.js) sends the content push at that time. The jar's notes
    released together make one push.
  - Until then, the partner's phone has the key but not the item's kind, because the kind is sealed
    in the ciphertext. A dated letter is the exception (phase 4b, the owner's call): its key message
    carries a small sealed teaser, `{ kind: "letter", opensAt }`, so the partner's phone shows a
    sealed envelope with its date. Its title and words stay held. Scheduled notes and jar notes show
    nothing until their time. The writer's phone shows the letter as sealed, with its date.

### Edits, deletes and view-once

- **Edit.** A new version with a new key. The server keeps only the latest version, and devices drop
  the old key.
- **Delete.** Only the author can delete; for the partner's items there's "hide for me".
  - The server deletes the ciphertext, media and backup records.
  - It keeps a tombstone (id and time) for devices that were offline.
  - An MLS message tells devices to drop the plaintext, the key and any delivered notification.
- **View-once** (photos and videos).
  - The key is never backed up, and a restore doesn't hand it to a new device. One exception (request
    565): one nobody has opened yet, whose key a recovered phone asks for again (section 12.3).
  - After viewing, the recipient's device deletes the key, the plaintext and the file, and tells the
    server, which deletes the blob.
  - Unopened ones expire (decision 8).
  - The sender's other devices don't keep it either.
  - As built (phase 5a): the phone reads the bytes into memory for the viewer, then `markViewed`
    drops the key, the sealed body and the cached files on the phone and queues
    `POST /items/:id/viewed`; the server deletes the objects and says "sync" so the sender's phone
    shows "opened". Unopened ones expire after 14 days (E8): the daily sweep deletes them and each
    phone drops them the same way. A restore from the backup never brings one back. A view-once
    photo never shows its words or its picture in a notification.

### Media

- **Its own key.** Each file (photo, video, voice note, and each thumbnail) gets a random key,
  separate from the item key.
- **Chunks.** Files are sealed in 64 KiB chunks with AES-256-GCM, STREAM-style: the nonce is the
  chunk number plus a last-chunk flag. Videos can stream, and the extensions only ever open small
  thumbnails.
- **Location stripped.** Photo location data (EXIF/GPS) is removed on the phone before sealing:
  the chat redraws a photo before it goes, and a thumbnail is a new JPEG with no metadata. A video's
  own metadata is taken out before it's sealed too (phase 5a, `src/lib/videoMeta.js`): the `udta`,
  `meta` and `uuid` boxes go (location, make and model, software, XMP), the movie, track and media
  headers' times become zero, and the chunk offsets move with them; the picture and sound are
  untouched (section 12, item 15).
- **The item carries the details:** each file's key, hash, size and type (`files[]` in a `media`
  item's sealed body, with the file's role, "full" or "thumb", and its dimensions). Instead of a
  blurred preview, a small thumbnail (a 360 px JPEG, or a video's poster frame) is sealed as its own
  object, and the extensions open only that.
- **The stored blob** is ciphertext padded to a Padmé size, at `spaces/<space id>/<object id>`
  behind one storage adapter (local disk in development and tests, Supabase Storage in
  production). It goes up through a signed link for that one path and comes down through a
  5-minute link that only the space's members (and their devices' extension keys) can ask for
  (decision 12). The server learns which item names which objects (`PUT /items` lists the object
  ids), so the files go with their item.
- **Built in phase 4b.** `sealFile` and `openFile` stream from file to file in flat memory: a 200 MB
  file peaks at about 320 KiB either way. The page never holds a key: the app seals, uploads and
  sends, and shows files to the page through its own `ilov3u-media:` URL scheme.

### The shrine

Shrine items live in the space like any other item. Publishing one to the public page (decision 10)
is a separate, explicit step that uploads a plain copy. Unpublishing deletes that copy.

**Built in phase 5b.** The shrine is the app's home page, the same on both phones, and every part of
it is a sealed item. No public copy exists yet: the public page waits for phase 11, so nothing of
the shrine is plain anywhere.

- **The parts, newest wins:** `shrine_hero` `{ photo: "media:<id>", frame, focus, setAt }`,
  `shrine_look` `{ background, font, colour, animation, setAt }` and `shrine_bio` `{ lines, setAt }`.
  The newest `setAt` shows, whoever set it. Only an item's author can edit it, so each person edits
  their own forward, and a partner "swaps" the hero by setting their own, newer one; the other's
  stays underneath and comes back if the newer one is taken down.
- **Pins and songs, each their own item:** `pin` `{ type: photo | note | song | memory | drawing,
  text, photo, url, ref, colour, style, board, setAt }` and `song` `{ url, title, artist, cover,
  preview, setAt }` (the newest is "our song"; more make a playlist). A drawing with `board: false`
  is in the doodle gallery only: the doodles moved here from the `artworks` table. A `comment`
  `{ parent, text }` is a child of a pin (a doodle's notes), deleted with it. Reactions are the usual
  `reaction` items.
- **Notices:** each change also posts a `shrine_notice` `{ part, action, ref, setAt }`. It's the only
  shrine item that asks for a push, and the push carries no words, like every content push; the
  partner's phone words it ("there's a new hero photo") through the core, and the partner answers
  with a reaction on it. The parts themselves ask for no push.
- **Photos** are redrawn on the phone before they're sealed (the location and camera data gone),
  then sealed and uploaded like any media item; the hero names its `media:<id>`.
- **Songs are links** (Apple Music, Spotify, YouTube). The phone looks up the title, cover and
  30-second preview itself, from Apple's public lookup or MusicKit, and plays them there, so the
  server never learns the song. Song uploads are gone (no files, no `kind: upload`).
- **Sharing a picture** of the shrine: the phone draws it (a snapshot of the page), redraws that as a
  plain sRGB PNG and keeps only the PNG's pixel chunks (no location, no Exif, no text), then hands
  it to the share sheet. Nothing goes to the server.
- **Free and paid** are counted on the phone (`shared/limits.js` `countShrine`), never enforced while
  everything is free: 12 pins, one song, three frames and three backgrounds are free.

### Each person's chat look

**Built in phase 5b.** Each person keeps one `look` item of their own: `{ theme, bubble, typing,
font, sound, background, wallpaper: "media:<id>", photo, custom, setAt }`, edited forward. Each picks
their own: the partner's look says only how their messages and their "typing…" are drawn on the
other phone. A wallpaper is only ever their own sealed photo. The chat lock stays on the phone and is
never in an item. The sounds are drawn on the phone from a few notes (Web Audio), with no files. The
plain look (`/me/looks`, the `chat_prefs` table and the space's `chat_look` setting) is gone
(migration 0003). The free four themes and every bubble are counted against the paid editor,
wallpapers, fonts and sounds by `countLook`, never enforced while everything is free.

### Each person's day: check-ins, status, dates and stats

**Built in phase 5c.** All of these are quiet items: none of them asks for a push.

- **Check-ins:** a check-in is a `mood` item `{ day, zone, mood, feeling?, energy 0-4, note?, setAt }`.
  `day` is the author's own day, in their own zone, so two people a date line apart each check in
  on their own day. One is kept per person per day: an edit changes it, and a Shortcut check-in
  makes a new one, because the extension key may create an item but never edit one (Appendix B,
  "The extensions' key"). Readers take the newest check-in of the day, and since phase 5d the app
  deletes its person's older ones of that day when it next reads the check-in, so one stays.
- **Status:** a person's status and preferences (forms of address, what they share, motion, the
  corner, their companion, hints) are one `status` item each, edited forward. Before 5c these were
  the plain `person_state` row.
- **Dates:** "together since" and the next meeting were already sealed `together` and `meeting`
  items in 4b. The Me tab's meet card and "our day" now read only those items; the plain settings
  dates are gone.
- **Stats** are counted on the phone from the items it holds (`ilov3u-core` `stats`):
  - messages and signals each person sent, by signal;
  - letters, notes and jar notes;
  - days together;
  - the streak of days you both sent something, on the phone's own calendar;
  - games and wins (empty until phase 7).

  The page shows "this week" and "all time", and the Stats widget reads the same counts. Nothing
  about stats is sent, stored or worked out on the server.

### Locations

**Built in phase 5c (decision M6).** Each person turns distance on or off with their own `distance`
item `{ on, setAt }`. A location is shared only while both people's newest `distance` item says
on; the core refuses otherwise.

- **What's shared:** the phone asks iOS for a reduced-accuracy fix ("when in use" only, on opening
  the app, never in the background). It rounds the fix to 0.01° and seals `{ lat, lon, at }` under a
  fresh key, as item `loc-<device>`.
- **How it travels:** the ciphertext goes to `PUT /items/locations`, and the key goes to the space
  in an MLS `AppMessage::Location`.
- **Not a stored item:** a location isn't kept with the space's items. It has no index, no history
  and no widget news, and its key is never backed up, so a restore brings no location back.
- **Short-lived:** only the newest location per device exists. Every read drops locations older
  than 24 hours. The server deletes them on every read and on its own hourly sweep (phase 5d), so no
  row outlives about 25 hours.
- **Turning distance off** deletes this person's locations here and on the server
  (`DELETE /items/locations`, all their devices). Every other phone, the partner's and (since phase
  5d) this person's own other devices, drops them as soon as the `distance` item that says off
  arrives, or the rows are gone.
- **What's shown:** the distance, worked out on the phone, as "about N km" (rounded to 10 under
  100 km and to 50 above), "close by" under 5 km, or miles where the region uses miles. There is
  no map.

## 4. Recovery and new devices

Each person has three secrets:
- **Account key** (section 2).
- **Backup key.** 256 random bits, held on all of that person's devices. It wraps every item key
  their devices learn into a key backup on the server: one record per item version, sealed with
  AES-256-GCM, with the item id and version as additional data.
- **Recovery key.** 128 random bits, shown as 28 characters in 7 groups of 4, with a checksum.
  - It locks the **vault** on the server, which holds the account key, the backup key, the partner's
    pinned account key and the "verified" state.
  - It's separate from login: signing in gets you your account, not your keys.
  - 128 random bits need no slow hashing.

**What it restores:** your identity, plus every item key in the backup. That covers everything still
on the server: chat, notes, letters, jar, photos and videos, the shrine and moods.

**What it doesn't restore:**
- view-once items;
- locations;
- anything never sent;
- deleted items;
- a closed space after its 7 days.

**iCloud Keychain, the default:**
- At setup the recovery key is saved to iCloud Keychain as a synced item (`kSecAttrSynchronizable`,
  readable after first unlock).
- iCloud Keychain is end-to-end encrypted by Apple. A new iPhone on the same Apple ID gets the key
  automatically.
- **Opting out:** "Keep my recovery key myself" shows the key once to write down, then deletes the
  synced copy. You can opt back in later.
- **A new recovery key:** made from a working device; it writes a new vault and deletes the old one.
  After a leak, the device also makes a new backup key and re-wraps the backup in the background.

**Device-only keys.** The store key, the device keys, and each device's copies of the account and
backup keys are Keychain items marked "this device only". The core's store is excluded from
iCloud/Finder backups. Restoring a phone backup onto a new iPhone therefore brings nothing readable;
the new phone goes through the vault instead.

**Without the recovery key:**
- **An old device is to hand:** link with the QR code. Nothing is lost.
- **No old device:** after a fresh Apple or passkey sign-in (within 5 minutes, as for deleting the
    account; ACCOUNTS.md section 7), you get a new account key, and your partner sees the safety
    code change.
  - **With a partner-assisted restore (decision 3):** once you've checked each other again, your
    partner's device adds your new device and sends the space's item keys over MLS. Your device backs
    them up under your new backup key.
  - **Without one:** only new things from then on.

## 5. Verification

- **The safety code.** Signal's construction, adapted:
  - each person gets 30 digits from 5,200 rounds of SHA-512 over their account id and account key;
  - the two halves are sorted, so both phones show the same 60 digits (12 groups of 5).
- **The QR code.** It holds a version number, the phone's own account key, and the partner key that
  phone has. One scan checks both directions. On a match, the scanning phone marks you verified and
  tells the other phone over MLS.
- **At a distance:** read the digits to each other on a video call.
- **It covers** the two account keys, and through them every device certificate.
- **It changes** when an account key changes: starting over without the recovery key, or a
  partner-assisted restore.
- **It doesn't change** when a phone joins by linking or with the recovery key, when the app is
  reinstalled and recovered, or when a device is removed.
- **On a change:** a notice in the space, and a banner until you check again (decision 6).
- **A checked key that changes while you recover** (phase 3e). When a phone recovers from the vault
  and the vault says you'd checked your partner's code, but the space now carries a different key
  for them, that phone sends nothing (no new items, no edits) until the two of you check the code
  again. A partner key that was never checked shows the banner only, as above.
- **Every device join is announced** whether or not you're verified. Both of you can see the full
  device list in settings.

## 6. Notifications and widgets

- **The push.** The server sends every content push as an alert with `mutable-content`. It carries:
  - a neutral fallback, "something new ♡" (the server doesn't know the type);
  - the space and item ids;
  - the MLS messages and the small sealed item, when they fit in 4 KB.
- **The service extension** calls `core.handlePush(payload)`, which:
  1. takes the store lock, waiting at most 5 s;
  2. fetches anything missing from the inbox, in one request that Swift makes;
  3. processes the MLS messages and opens the item;
  4. returns the title, words, sound, category, thread and bundled picture (envelope or jar);
  5. saves the result, so the app and widgets don't decrypt it again;
  6. reloads the widgets.

  It aims to finish within 20 of the 30 seconds iOS allows.
- **Notes inside notifications.** The content extension draws the note or letter card from the
  store. A long letter is fetched and opened through the core.
- **When it can't decrypt.** The fallback text stays. Causes include:
  - the lock is busy;
  - there's no network;
  - a key hasn't arrived yet;
  - the phone hasn't been unlocked since a restart;
  - memory runs out.

  A notification always appears, and the app catches up the next time it opens.
- **The lock screen.**
  - iOS's own "Show Previews" setting applies. Its default, "When Unlocked", shows only "ilov3u"
    while the phone is locked.
  - **With locked notifications on (decision 5):** the extension still does its work but shows
    "something new ♡". Cards need Face ID, and the widgets show neutral states.
- **The chat's pushes** (phase 5a): content pushes only, worded on the phone by the core like any
  item ("Sam", "📷 a photo: us", "Sam sent you pancake time 🥞"). The server's worded chat pushes
  are gone. A plain photo attaches its thumbnail, and only its thumbnail (`pushThumbnail`: the
  item's thumb file, at most 1 MB, never a view-once one); a spoiler or a view-once photo shows no
  picture and no words. With the chat lock's hidden previews on, a chat message keeps the neutral
  words.
- **The partner's picture** (#304, Communication Notifications, the app's App ID only). A push from
  the partner (chat, feeling notes, comforts and signals, notes, letters, shrine notices, a letter
  they opened, the next time they set to meet) shows their picture large, with the small app badge.
  The app's own pushes (the jar, little surprises) keep the app icon.
  - **The picture comes from this phone.** The app keeps a small decrypted copy (180 px, made from
    the picture in the partner's sealed profile item) in the App Group, readable after first unlock
    and excluded from backup. The server and Apple's push never carry it, or a link to it. No picture
    set: the app's own letter avatar, drawn on the phone.
  - **What iOS is given.** The service extension donates an `INSendMessageIntent` and updates the
    notification from it. The intent holds no message words (`content` is nil); the sender is the
    name this person sees, the picture, and a random handle; the conversation id is random too. Both
    ids are made on this phone. None is an Apple ID, email, phone number or server account id.
  - **When it goes.** The copy is replaced when the partner changes their picture and deleted when
    they remove it, and on unpairing, blocking (either side: the space closing), signing out and
    deleting the account. iOS keeps donated interactions, and they hold the picture, so they're
    deleted in the same places (by the app at once, and by the extension before its next donation).
    The random ids go with the copy, so a next partner gets new ones.
  - **When it doesn't show.** With locked notifications on, the chat lock's hidden previews, or an
    item that couldn't be opened, nothing is wrapped: "something new ♡" stays, with the app icon.
- **The badge** (phase 5a) is counted on the phone (`badge(day)`: unread chat messages, the
  partner's unopened notes and letters, the jar's new notes today). No push carries a number; the
  service extension sets it after opening an item, and the app whenever it syncs.
- **Replies and widget buttons.** A reply typed into a notification runs in the app, in the
  background, through the core. Widget buttons (send a signal) run in the widget's own process,
  also through the core. Since phase 4b so do Siri's intent, the icon's quick action and every
  notification button; no plain route is left for any of them.
- **The widgets** (phase 4b) all read `widgetSnapshot()` from the store: the newest note each way,
  the jar's count, the partner's last signal, and the space's "together since" and next meeting
  (two small sealed item kinds, the newest set by either person winning). With locked
  notifications the snapshot carries none of it, and each widget shows a neutral face. Phase 5a
  adds the space's named signals (`signals`, only ids and sounds while locked) for the Signals
  widget's large size, whose buttons send them through the core with their words inside, and the
  chat's unread count.
- **Widget push updates** (iOS 26). WidgetKit gives the widgets their own push token, which goes to
  the server with the extension key. When an item lands for a person, their phone gets one push
  of type `widgets` with no content (`{"aps":{"content-changed":true}}`), at most 12 an hour; the
  widgets then read the store.
- **Where the keys are.**
  - The store key is in a Keychain group the app and extensions share (after first unlock, this
    device only).
  - The account and backup keys are in an app-only group.
  - The store is SQLite in the App Group, with file protection "until first user authentication".
    It holds the MLS state and the opened items, each value sealed with the store key.
- **iOS limits.** The service extension gets about 24 MB of memory (observed, not documented) and 30
  seconds. Widgets get about 30 MB and short budgets. So:
  - the core is one dynamic framework, shared by every target;
  - the core has no network or TLS code; Swift does the HTTP;
  - SQLite runs with a small cache;
  - the extensions only decode thumbnails;
  - peak memory is measured on the iPhone at the phase 3 sign-off.
- **Shared state.** One cross-process file lock in the App Group guards every change to the state.
  It's held for milliseconds, never across a network call, and never while suspended: iOS kills a
  suspended process that holds a lock in a shared container (`0xdead10cc`).

## 7. What the server can still see

**It can see:**
- **Accounts:** the sign-in identity (email or Apple relay address, per ACCOUNTS.md), the account id,
  the account public key and the creation date. No name and no birthday: a person's name, picture,
  how they sign letters and their birthday (`MM-DD`, since phase 5d) live in their sealed `profile`
  item (phase 4c removed the last plain name, the letter signature setting, and its rows; phase 5d
  the `birthdays` and `public_profile` settings, migration 0005). The server greets nobody on a
  birthday: the phones do, from those items.
- **The pairing:** who is paired with whom and since when, plus break-ups, blocks and reports.
- **Devices:** how many, push tokens, app and iOS versions, IP addresses, last seen, and when each
  joined or left.

  **Columns kept on purpose, and why** (phase 3e):
  - `devices.label` (the name you give a device, such as "iPhone"): so the device list and the
    sixth-device prompt can tell your devices apart. It's yours to change, and it goes with the
    device.
  - `devices.last_error` (the push service's status and reason for the last failed push, such as
    `410: Unregistered`; never a payload; cleared by the next push that arrives): so a dead token is
    retired and a failing one shows in the device's push status.
  - `devices.app_version` and `devices.os_version`: to know when an old build can be retired and
    which devices a fix must reach. Version numbers only, no device model or identifier.
  - `reports.reason` (the category picked from a fixed list, such as "harassment"): to route and
    count reports. The report itself is sealed to the moderation key (section 8).
  - `report_files` (phase 6a): each reported file's sealed size, who uploaded it, when, and which
    report names it. The bytes are ciphertext under a key only the sealed report holds.
  - `invite_attempts.ip_hash` (a keyed hash of the address, never the address): so the invite limits
    (ACCOUNTS.md section 3) hold per address. The daily job deletes rows older than a day.
- **Activity:** when each item is sent, by which account and device, its padded size, edits,
  deletes, view-once openings, schedules, and MLS epochs and commits.
  - **The `view_once` flag** (`sealed_items.view_once`) is plain, so the server can work out the
    expiry and delete the files when it's opened. Only a photo or a video can be view-once, so the
    flag marks the item as one of those.
- **Counts:** items per day, the number of media files, and total bytes stored.
- **Notes, letters and the jar** (phase 4a). They're sealed items like everything else, so their
  words, titles, kinds and feelings are in the ciphertext. Around them the server sees:
  - each item's `visible_at`: a dated letter's day, a scheduled note's time, a jar note's morning
    (08:00 for the jar's owner), each moved past the partner's quiet hours; and when an edit takes
    the time off early ("skip the wait", a letter's date removed).
  - **which items are jar notes:** `jar_pulls` has one row per note, written when the note is put in
    the jar and deleted with the item, so it stays bounded.
  - **when each jar note was first drawn** (`jar_pulls.pulled_at`). That is a read mark for that
    note, kept so the evening reminder only mentions notes still undrawn. Every later draw, and the
    draw's rotation, stay on the owner's phone.
  - when each jar's owner was last reminded (`jars.reminded_at`): notes that join the jar make no push,
    and there is at most one reminder in 3 days (`jars.announced_at` is from before that and unused).
  - **reactions and opened marks are items too:** small ones whose key message asks for no push.
    The server can't read them, but an item with no push, sent soon after another, could hint that
    it's a reaction or an opened mark.
  - key messages carry nothing new. The phone keeps to itself which item a reaction's key message
    belongs to; it isn't sent.
- **Files** (phase 4b): each stored object's id, space, uploader, declared sealed size (Padmé
  padded), when it was uploaded, which item names it and when it was claimed
  (`media_objects.item_id`, `attached_at`), and when its delete from storage started
  (`media_objects.removing_at`, phase 4c: a delete storage refuses keeps its row in this state, and
  the daily job tries it again); and who asks for a download link, and when. Whether a file is a
  photo, a video or a voice note, and which one is a thumbnail, is inside the sealed item. A
  thumbnail is a second, smaller object of the same item. The bytes each space stores are summed
  from these rows (`GET /media/usage`, phase 4c: counted, not gated). A link is refused while the
  naming item is held from the asker, or once it's deleted or viewed (phase 4c).
- **A file named in a feature's plain row** (a quiz, a game's photo) must be the writer's own file
  item, one with stored objects (phase 4c). Chat messages and stickers aren't plain rows any more
  (phase 5a), nor are the chat's background, the songs, the home's photos and pins and the doodles
  (phase 5b): their files are named by their own sealed items. Deleting such a row drops only that writer's
  item, so one partner can't delete the other's files through a feature.
- **Each person's time zone** (`users.tz`, as their phone says) goes to the partner's phone with
  the space data (`GET /session`'s `partner.tz`), along with the space's notification hours (phase
  4c). The phones use them to pick a dated letter's midnight and a surprise note's time; the server
  only sees the resulting `visible_at`.
- **"Together since" and the next meeting** are sealed items like any other. Setting a meeting
  makes a push and setting "together since" doesn't, so the server could guess which small items
  are which from that. Since phase 5c they are the only copy: the plain `together_since` and
  `next_meeting` settings are gone (migration 0004).
- **Each person's day** (phase 5c). Check-ins, status and preferences are sealed `mood` and
  `status` items (section 3). None of them pushes, so the server sees only small quiet items.
  - **Gone:** the `moods` and `person_state` tables, the `daily_feeling:*`, `address_overrides`,
    `together_since` and `next_meeting` settings (migration 0004), and the routes `/me/mood`,
    `/me/address`, `/me/prefs`, `/me/meet`, `/write/hub/meet`, `/write/hub/together`, `/widget`,
    `/widget/menu` and `/widget/status`, which answer 404.
  - **Kept for 7 days:** what the server still writes for a person's day is app-written: the
    day's bundle (greetings and the drawer's sticker, the same for everyone that day) in `days`, and
    the drawer each person opened, with its sticker, in `drawers`. Each table has one row per person
    per day, in that person's own day (`users.tz`), and keeps that day and nothing finer: no time of
    day (phase 5d dropped `days.generated_at` and `drawers.opened_at`, migration 0005). The server's
    hourly sweep deletes rows more than 7 days old.
  - **What it learns:** that a person opened their drawer that day. The request itself comes at the
    moment they open it; only the day is kept.
  - **The sticker book** (the space's `kv` row `stickers`) stays plain until phase 8, for as long as
    the space: each sticker's id and the day it was added; a game's reward also says which game,
    why, who and when. Both drawers and the capsule add to it with a compare-and-swap (phase 5d), so
    two at once never lose one.
  - **Planned pushes** (`planned_pushes`): each person's surprise notifications for a day, from the
    day's bundle (the same text for everyone): the day, the slot, the time each is planned for
    inside that person's notification hours, whether and when it was sent, and the push service's
    reason if it failed. These rows aren't pruned yet.
  - **Gone in phase 5d:** the `birthdays` and `public_profile` settings (migration 0005 deletes
    their rows), the server's birthday greeting and `birthdayNote`, and the birthday-only sticker.
  - **Stats** are counted on the phones. No route, table or job counts them, and no server code is
    keyed to an item type.
- **Locations** (phase 5c, section 3). The `locations` table has one row per device:
  `{ space_id, device_id, user_id, ciphertext, commitment, padded_size, updated_at }`.
  - **Replaced:** each new location overwrites the device's row.
  - **Deleted after 24 hours:** every read deletes the rows older than 24 hours, and so does the
    server's own hourly sweep (phase 5d; the daily job too), so no row outlives about 25 hours.
  - **Opting out:** turning distance off deletes all of that person's rows at once
    (`DELETE /items/locations`).
  - **What the server sees:** that a device shared a location and when, and that both people have
    distance on (only then are locations sent). It never sees where, how far apart, or the key,
    which travels in MLS and is never backed up.
  - **No push:** sharing a location sends none. The key message wakes the partner's phone on the
    live channel like any other.
- **A dated letter's teaser** (`{ kind: letter, opensAt }`, the owner's call, 9 Dec) travels inside
  the MLS key message. The server stores nothing new for it.
- **Widget push tokens** (`devices.widget_push_token`, `widget_push_env`): one per device, so the
  widgets can be woken. The pushes carry nothing.
- **A drawing on the lock screen** (request 503; `server/push/liveStart.js`). Only a server may ask
  Apple to start a Live Activity, so the phone that got a drawing asks for itself, once the drawing is
  in its own store (`POST /widget/live-start`, the extension key): its start token and an opaque id it
  made up, both passed on to Apple and neither stored. **What the server learns:** that this phone put
  something on its lock screen, and when; as that follows a push by a second or two, it can guess that
  the item before it was a drawing on a screen. Never the drawing, nor which item by name. With locked
  notifications, hidden previews or the switch off, the phone doesn't ask; nor in quiet hours, unless
  ilov3u was used on it in the last 30 minutes. Then it says so (`awake`, request 568; not stored). The
  server logs one line for each ask: started, or why not, with no id and no token.
- **Screenshots to draw on** (`screen` items, request 503) are sealed files like any photo, quiet, and
  gone from both phones when taken back. **The wish for one** (`screen_wish`, request 568) is an item
  like any other to the server, with a push; it's no message, and an app before 1.0 (25) shows it only as
  "something new ♡". A drawing for the lock screen is a `chat` item with `drawing.on` in its sealed body: the
  app leaves those out of the chat, the server can't tell them apart.
- **The chat** (phase 5a). Messages, signals, named signals, reactions, read receipts and "our
  memories" are sealed items, seen like any other item (above). Around them:
  - **typing:** the composer tells the server at most every 2.5 s (`POST /space/typing`), and the
    server says `typing { from: user id }` on the space's channel; nothing is stored, and Ably sees
    it. Presence is Ably's (the phones' device ids, mapped to people by the token's `people`).
  - **active, idle, inactive** (request 498): each phone says its own state when it comes to the
    front, leaves it, and every 4 minutes between (`POST /space/presence`; as iOS closes the app, the
    native side with the extension key, `POST /widget/presence`). The server keeps each phone's last
    word in its memory only (`server/lib/presence.js`), for an hour at most: no table, no log, no
    earlier ones. The partner hears a change on the channel (`presence { from, state, at, now }`, so
    Ably sees it pass) and gets the last word in the answer to their own. It's plain: the server and
    Ably already see when a phone connects.
  - **"sync":** after a commit, a message, a delete, a view-once opened or expired, the server says
    `sync` on the space's channel, the phones' one live connection (`space:<id>`; their token may
    only listen and be present). It carries the devices' ids and inbox numbers, the change number and
    the sealed message (section 2, "The fast way"), never a word.
  - **each person's chat look** is their own sealed `look` item since phase 5b (section 3); the
    plain `/me/looks` and its table are gone, and the server no longer says `look` on the channel.
  - **GIF searches go from the phone straight to KLIPY** (phase 6c, "direct mode"). The server
    only gives a signed-in phone KLIPY's app key and whether private mode is on (`GET
    /me/klipy`, `Cache-Control: private, no-store`); the search words never reach the server
    (`POST /me/gifs`, the old GIPHY pass-through, answers 404). The phone asks KLIPY with the
    app's key, `content_filter=low` and `rating=pg-13`, never a `customer_id`, with no referrer
    and no cookies, so KLIPY sees the words and the phone's network address, not who the person
    is. The picker says so: "GIFs come from KLIPY, which sees your device's network address",
    "Search KLIPY", "Powered by KLIPY". A development or test server with no key answers from a
    fixture (`POST /me/klipy/fixture`, our own drawn GIFs) and refuses in production.
  - **A chosen GIF is named, not copied** (direct mode): the sealed `chat` item's body holds the
    GIF's slug and its `https://static.klipy.com/` address (both checked when sent and when
    read; anything else shows as a missing GIF), its size and its words for screen readers. The
    server sees an item like any other and no file. The partner's phone loads the GIF from
    KLIPY's media server, so KLIPY sees the partner's address too, and which GIF it loaded.
  - **Private mode** (`GIF_PRIVATE_MODE=1`, off): the phase 5d path is kept. The sender's phone
    fetches the chosen GIF, seals and uploads it as the message's own file, like a photo
    (section 3, "Media"); the message names no KLIPY address and the partner's phone never
    contacts KLIPY.
  - **play together's "here"** (who has the play screen open) lives in the server's memory, not in
    a document.
  - The old plain chat is gone: its routes answer 404, and `chat_messages`, `chat_reactions`,
    `chat_reads`, `chat_stickers`, `memories` and the `chat:presence:*`, `chat:typing:*` and
    `duo:here:*` documents are dropped (migration 0002).
- **Catching up** (5a follow-up): a phone back after a while fetches its waiting items and backs up
  their keys in batches of up to 100 (`POST /items/fetch { ids }`, `PUT /items/backups`), not one
  request per item: 2,000 waiting items took 52 requests in the test. The server sees how many items
  a phone asks for at once, as it saw each one before.
- **The shrine** (phase 5b) is sealed items (section 3): the server sees items, never their kinds,
  parts or words. Notices push like any content push and the parts don't, so a quiet item followed
  by a pushed one could hint at a shrine change. The plain home, songs, doodles and looks are gone:
  `songs`, `artworks`, `artwork_notes` and `chat_prefs` are dropped, along with the `home_content`,
  `home_seen:*` and `chat_look` settings and each person's pinned doodles (migration 0003), and
  `/me/home*`, `/embed/youtube`, `/me/songs*`, `/me/artworks*`, `/write/artworks*`, `/me/pins*` and
  `/me/looks` answer 404. A test reads every table, every push and every log line after a shrine is
  decorated both ways and finds none of its words, kinds or links (the core's e2e).
- **Two settings per person:** whether their notifications are locked (`users.locked_notifications`)
  and whether the app locks with Face ID (`users.app_lock`). They're kept so each setting follows
  the person to all of their devices. Pushes are worded the same either way ("something new ♡"); the
  phone does the wording.

- **Games** (phase 7a and 7b, MIGRATION-MAP §3 and §6). The server is the referee of the two-player games
  and the keeper of the solo games' progress; what it holds, per kind of game:
  - **Two-player matches** (`duo_matches`, one live match per game per space, a unique index): the
    game, whose turn, the board and its moves, the score and how it ended, when each move came,
    and who started. The board is what the rules need to check a move (four in a row's discs,
    paper boats' fleets, hush's numbers, one in common's cards, letter garden's letters and the
    words each found from the game's own dictionary). It is plain, as the moves are.
  - **What anyone types or draws in a match is a sealed `play` item** (section 3, part `drawing`,
    `strip`, `word`, `clue`, `name`, `key` or `guesses`): doodle post's doodles, folded monsters'
    parts and names, somewhere between's clues and own cards, whisper grid's whispers, meet in the
    middle's words. A move names the item by id; the server checks it's the mover's own, not
    deleted and not view-once, and keeps only the id. Live play sends no ink: the live signals
    are `aim`, `dial`, `hold`, `number`, `peek`, `reach` and `typing`, each a number or a seat.
  - **Meet in the middle and the secret word compare words as tags:** HMAC-SHA-256 under a key
    that is itself a sealed `key` item (base64url, 43 characters). Meet in the middle's two picks
    match when their tags do. A secret word guess sends a tag per place and per letter and count
    (`pos`, `has`) and which places repeat a letter (`cls`); the server compares them with the
    setter's (shared/games/secretWord.js). Since 7b a word is 4 to 7 letters, and the server
    keeps only each guess's plant: how many letters are in the right place, how many elsewhere,
    and the one place the bee pins. It learns those counts and that place, as the guesser does,
    and which places of a guess repeat a letter, never a letter. The answer never reaches the
    guesser's phone, even after a loss. The setter's words live only on the setter's phone, and
    each guesser's past guesses are a sealed `guesses` item.
  - **Made for each other** (7b; docs/phase-7.md "7b"): what was made is a sealed `play` item and
    the match holds its id; the receiver hears only "something new ♡". Per game, the server holds:
    - a bouquet, an outfit, a fortune: the item's id and when it was opened;
    - colour club: the recipe (drops of six paints), its colour, each try's drops and score; the
      colour's name is sealed;
    - us, in pieces: the size, the order the tiles were dealt in and the slides that put them back;
      the photo is sealed media and its caption is in the sealed item, so the puzzle is cut on
      the phones;
    - teacup shuffle: the cup and the swaps, numbers only, sent to the receiver's phone when they
      ask to watch;
    - quizzes: how many questions and choices, and HMAC tags of the maker's picks under the round's
      key (sealed inside the quiz) until the receiver's tags are compared; then only which
      matched. The questions, the choices and both sets of picks are sealed.
  - **Whisper grid** (redesigned in 7b): the 24 cards, both keys (pairs and weeds), the dew, and
    each turn's whisper id, the two cards planted, and whether they bloomed or how many were
    halves. Each phone gets its own key, and the other's only at the end.
  - **Solo games** (`game_progress`, one row per person per game per space): how many times each
    was finished, its best (only from a report inside the game's checked range,
    shared/games/catalogue.js), the values a reward counts (the pictures finished, the songs
    cleared at 70 per cent) and whether it was opened. A finished game sends only the few fields
    its entry lists (a score, a level, a picture's id), never free text or an address.
  - **Stickers** are given by the server from a finished game or match, into the space's sticker
    book (above). No route takes a sticker id from a phone (`POST /me/stickers` answers 404).
  - **Popularity** (`game_stats`, app-wide): plays per game per week, with no space or person.
  - **Pictures** in any game's data are the app's bundled assets or the space's sealed media
    (`media:` references); a start or a move that holds any other address is refused.
  - **Turn pushes say only "your move"**, and a made game's start only "something new ♡": no game
    name, no clue, no score in the alert (the tap's `navigate` path names the game, as every match
    push's does). A match with no move in 3 days nudges once, and one with none in 7 days expires
    uncounted and unrewarded (an unopened gift is abandoned, the same).
  - **Games and wins on the stats screen** are counted on the phone from each finished match's
    outcome (`GET /me/duo/results`: the game, when, the winning seat or "won together").
  - **Nothing in the games is plain any more** (7b): the plain quizzes and the slide puzzle's
    captions are gone.
  - **Gone:** the `duo:*`, `games-luck:*`, `play:played:*` and secret word `kv` rows (migration
    0006_games), and `GET /me/play`, `POST /me/play/played`, `POST /me/stickers`, `PUT /me/games/secret-word/play`
    and `POST /me/games/luck/best`, which answer 404. Migration 0007_made_games (7b) deletes the
    plain quizzes (`quiz:*` rows), the `games.pastime.slidePhotos` setting, the secret word's
    old plays and the old 5×5 whisper grid matches; `/me/quizzes` and `/me/games/pastime/*`
    answer 404.

**It can't see:**
- words or photos;
- what type an item is (decision 4), except that a jar note is known to be one, and a view-once
  item to be a photo or a video (above);
- which signal was sent, or the names of the signals the two of you made;
- what anyone typed, only that they were typing;
- reactions, check-ins (moods, feelings, energy, notes), status or read receipts. Reactions and
  opened marks are sealed items; the only plain read mark is a jar note's first draw (above);
- where either of you is, or how far apart you are (a location is sealed, kept for at most a day,
  and only the newest per device);
- your stats (counted on the phones);
- the shrine: its photo, frames, look, bio, pins, songs, notices and comments (no public copy is
  made until phase 11);
- which songs you picked or looked up (the phone asks the music service itself);
- a birthday (a field of the sealed `profile` item);
- what anyone types or draws in a two-player game, or the secret word's letters (phase 7a: sealed
  items and tags; the quizzes and "us, in pieces" captions are still plain, above).

**The same view** belongs to Railway (the server), Supabase (database and storage), Vercel (the web),
Ably (live events: ids, counters, timing and the sealed messages on their way) and Apple (push timing and size).

## 8. Break-up, account deletion and reports

**Leaving the space** ("leave", or "leave and block"):
1. The device sends a final "space closed" MLS message and tells the server.
2. The server closes the space at once: no new items, commits or pushes. The partner's devices get
   the notice.
3. Each device marks the space read-only and deletes its MLS state, after which nothing more can be
   decrypted. It keeps everything it has already opened.
4. For 7 days the server copy stays read-only (decision 9).
5. On day 7 the server deletes, for the space:
   - the group and the inboxes;
   - GroupInfo;
   - items and media;
   - both people's backup records;
   - the pairing.

   The host's database backups may hold ciphertext a little longer.

**Block:** the server refuses invites between the two accounts. No crypto is involved. Each person
keeps their account key, and a later space starts clean.

**Account deletion:**
- If you're paired, the space closes the same way.
- At once, the server deletes the vault, the backup records, key packages, devices, push tokens and
  sessions. The account row goes last.
- It's done from inside the app, as App Store guideline 5.1.1(v) requires.

**Reports:**
- The reporter chooses what to send: the opened content, plus each item's id and key.
- The moderator checks it against the sealed copy still on the server. The key commitment proves it
  is the key that was used.
- Without a key, nothing can be checked.
- **Files (phase 6a).** A reported photo, video or voice note goes too. The reporter's phone opens
  each of the item's files, seals it again under a new key (the same file format, section 3), and
  uploads it to `reports/<id>` (`POST /reports/files`); the report names the uploads. The new keys,
  and each file's place in the item, travel only inside the report sealed to the moderation key.
  The owner's tool opens each copy, seals it again under the key in the sender's item, and compares
  the result with that item's file hash: equal means it's exactly the file the sender sent. The
  copies stay with the report even if the sender deletes the item; uploads no report names are
  swept after a day.
- **The key is pinned (phase 6d, QC6 F5).** The app seals a report only to the moderation key in
  `shared/brand.js` (`BRAND.moderation.publicKey`), never to whatever key the server offers. If
  `/reports/key` answers another key, the app seals nothing and says reporting is paused; a
  production server whose `MODERATION_PUBLIC_KEY` differs from the pin won't start. So whoever
  controls the server or its settings still can't read reports.
- **The owner's laptop never holds the storage key (phase 6d, QC6 F7).** The tool gets a report's
  files through an ops-key route that mints 5-minute download links; the moderator database role
  reads only the sealed items a report names.
- **Closing (phase 6d, QC6 F8).** `close.mjs` records when a report is closed. Two years later the
  daily job deletes it, its files' rows and the stored files, unless a legal hold names it.

## 9. Export compliance

- **Standard algorithms only.** The core uses standard IETF algorithms and nothing else: MLS (RFC
  9420), X25519, Ed25519, AES-GCM, SHA-256/512 and HKDF. They're built into the app rather than
  taken from iOS, so App Store Connect's answer is "industry standard algorithm, not provided within
  the Apple operating system".
- **France and CCATS.** Apple's table asks for the French encryption declaration only if the app is
  distributed in France (decision 13). It doesn't ask for a CCATS; that's for proprietary algorithms.
- **US rules.** In US terms this is consumer mass-market encryption (5D992.c). Since 2021, BIS no
  longer wants the annual self-classification report for most mass-market products.
- **Set in phase 6b.** `ITSAppUsesNonExemptEncryption` is NO in Info.plist: standard algorithms
  only, and France off at launch. App Store Connect's answers are in docs/deploy.md (Apple step 7).
  Turning France on needs the French declaration first.

## 10. The phase 3 plan

### Crates

One Cargo workspace in `core/`, with `Cargo.lock` and `rust-toolchain.toml` committed:
- **`ilov3u-crypto`:** pure functions, no I/O, and it builds for wasm. It covers:
  - item sealing and media STREAM;
  - the key commitment;
  - backup wrapping and the vault;
  - the recovery and safety codes;
  - device certificates.
- **`ilov3u-mls`:** wraps OpenMLS: the group's lifecycle, credential checks, commit rules and message
  types.
- **`ilov3u-store`:** OpenMLS's `StorageProvider` plus the item store, on SQLite (rusqlite, bundled).
  Values are sealed with the store key, and the cross-process lock lives here. Native only; the web
  gets an IndexedDB store later.
- **`ilov3u-core`:** the engine: sync, push handling and sending. It's sans-I/O: it hands back
  requests, and the host does the HTTP.
- **`ilov3u-ffi`:** uniffi proc-macro bindings for Swift.
- **Later, `ilov3u-wasm`:** wasm-bindgen, with OpenMLS's `js` feature.

### The uniffi surface

One object, `Core`. Errors come back as one enum. Calls are synchronous, and Swift runs them off the
main thread.
- **Opening:** `open(dir, storeKey)`, `status()`
- **Account:** `createAccountKey()`, `certifyDevice()`, `sealVault()`/`openVault()`,
  `newRecoveryCode()`
- **Pairing:** `invite()`, `acceptInvite(link)`, `finishPairing(reply)`
- **Devices:** `linkOffer()`, `linkAccept(qr)`, `removeDevice(id)`, `joinWithRecovery(code)`
- **Traffic:** `nextRequests()`, `handleResponse(id, body)`, `handlePush(payload)`
- **Items:** `send(kind, json, media)`, `open(id)`, `edit(id, json)`, `delete(id)`,
  `markViewed(id)`
- **Media:** `sealFile(in, out)`, `openFile(ref, out)`
- **Trust:** `safetyCode()`, `verifyScan(qr)`, `devices()`
- **Space:** `close()`
- **Widgets:** `widgetSnapshot()`

### Swift and the plugin

- **`ios/Core`:** a Swift package wrapping `Ilov3uCore.xcframework` (one dynamic framework) and the
  generated bindings. App, NotificationService, NotificationContent and Widgets all link it.
- **`CorePlugin`** (Capacitor) replaces the key handling in ChatPlugin. Its methods are `status`,
  `sync`, `send`, `open`, `edit`, `delete`, `safetyCode`, `verifyScan`, the recovery steps (set up,
  show, restore), `linkDevice`, `removeDevice` and `closeSpace`. It returns content and never keys.
- **`src/lib/core.js`:** one JavaScript interface, backed by the native plugin now and by wasm later.

### Test vectors and tests

- **MLS interop vectors** (mlswg/mls-implementations), run against the pinned OpenMLS: crypto-basics,
  key-schedule, secret-tree, message-protection and welcome.
- **Our own JSON vectors** in `core/vectors/`, for:
  - item sealing and media chunks;
  - the key commitment;
  - backup wrapping and the vault;
  - the recovery and safety codes;
  - device certificates.

  `cargo test`, XCTest on the simulator, and later the wasm tests all check the same bytes.
- **Scenario tests:**
  - pairing, including a server that swaps keys;
  - linking a device, and joining with the recovery key;
  - a partner-assisted restore;
  - removing a device, and the break-up;
  - delete and view-once;
  - commit races;
  - two processes sharing one store.
- **Server:** `node --test` for the delivery service: one commit per epoch, inbox order, holding
  items back until "visible at", and deletes.

### This Intel iMac

- **Rust targets:**
  - `x86_64-apple-darwin`: host tests;
  - `x86_64-apple-ios`: the simulator here;
  - `aarch64-apple-ios`: the iPhone;
  - `aarch64-apple-ios-sim`: so the framework also works on Apple-silicon Macs. It can't run here.
- **The XCFramework** has two slices, `ios-arm64` and `ios-arm64_x86_64-simulator`. The minimum is
  iOS 17, like the app.
- **Later:** `wasm32-unknown-unknown`.

### The toolchain (one `check_go tool-install`)

- **rustup-init:** the official `x86_64-apple-darwin` binary, SHA-256 checked.
  - `RUSTUP_HOME` and `CARGO_HOME` go under `~/ilov3u-agent/tools/rust`, so nothing is shared with
    other projects.
  - The minimal profile, with the stable version pinned in `rust-toolchain.toml`, and the targets
    above.
- **`uniffi-bindgen`,** built from the workspace and pinned with the uniffi crate.
- **`cargo-deny`,** for licences and advisories.
- **Nothing else.** Xcode's clang builds SQLite. No Homebrew, CMake or TLS libraries.
- **Licences:** OpenMLS is MIT, RustCrypto MIT/Apache-2.0, uniffi MPL-2.0 (a notice, like the
  updater's), SQLite public domain. Each gets a row in THIRD_PARTY_NOTICES.

## 11. Phase 0 carry-overs

### `PLAIN_SIGNALS_FOR_NOW` (`server/lib/chatKeys.js`)

**Why it exists.** It lets plain signals and reactions in, because the source app's older builds sent
them unencrypted from widgets, Siri and notification buttons. ilov3u has no such builds and no plain
history.

**MLS retires it:**
- every sender (the app, widgets, Siri, notification replies) goes through the core;
- the new item routes accept only sealed envelopes, so there's no plain field to fill;
- `chatKeys.js` goes completely, taking with it:
  - the flag and `refusePlain*`;
  - the passphrase-wrapped keys;
  - the pass that seals old history;
  - the `ilov3u/chat/v0` formats;
  - `ChatCrypto.swift`.

**Before then,** the flag can already be `false` in phase 2 test builds, since there are no old builds
to serve.

**Retired in phase 5a.** All of it is gone: `chatKeys.js` and `/me/chat/keys`, the passphrase keyring
(`src/lib/chatCrypto*`, `ChatCrypto.swift` and its Keychain items, which the app removes once), the
`ilov3u/chat/v0` and `ilov3u/file/v0` labels, and the plain chat routes.

### The APNs client

`@parse/node-apn` pulls in node-forge, whose advisory has no fix. Phase 3 replaces it with a small
in-house sender:
- Node's built-in `http2`;
- an ES256 token signed with `node:crypto` and refreshed every 20–60 minutes, as Apple requires;
- the sandbox fallback and dead-token clean-up, kept;
- about 150 lines, no dependencies, tested against a local http2 server.

Every content push is an alert with `mutable-content` and the fallback text, and never carries plain
words.

**Done in phase 3d** (`server/push/apns.js`): the token is renewed every 40 minutes (never sooner
than 20, except at once on `ExpiredProviderToken`); a `BadDeviceToken` from production is tried once
on the sandbox gateway; `410` and `Unregistered` clear the device's token. `@parse/node-apn` and
node-forge are gone. `scripts/test-apns.mjs` runs it against a local http2 server.

## 12. Risks and open questions

1. **OpenMLS moves fast.** 0.8 → 0.9 changed its storage format. Pin it, test storage migrations,
   and upgrade on purpose.
2. **Extension memory.** Rust, SQLite and OpenMLS together inside 24 MB is unmeasured; the phase 3
   iPhone sign-off measures it.
   - **Fallback:** the extension only opens a per-epoch notification key (an MLS exporter secret),
     and the app does all MLS processing.
3. **Group forks.** Causes: a refused commit, a device offline for 30+ days, or a lost inbox.
   - **Fix:** rejoin by external commit, or at worst rebuild the group from the verified devices.
   - **Items survive** either way, because their keys are in the backups.
   - **Self-heal (phase 6a).** The core notices it can't follow the group and rejoins on its own:
     - **When.** The inbox answer carries the space's epoch, read before its rows. The core has read
       its whole inbox and is still behind that epoch (a commit refused or lost); or a message names
       an epoch it hasn't reached; or the inbox was last read more than 30 days ago (the server has
       dropped what it held). Not while a commit of its own is pending, and not in a closed or
       restoring space.
     - **How.** It deletes its copy of the group, fetches the GroupInfo and joins by external
       commit as the same device: the same signature key and certificate, so OpenMLS removes the
       old leaf in the same commit (one Remove, one join). The group must have the same id, and
       its members must be the two pinned accounts, or it gives up and says so in the device's
       notes (it tries again after an hour). The core's `Rejoin` is checked like any join of one's
       own account (section 2).
     - **Then.** It reads its key backups again; asks the space's devices for the item keys they
       sent since it was last in step (`keys_wanted`: each device sends again the keys of items it
       wrote itself, because a key's author is checked against the MLS sender); and sends again
       the keys of its own items.
     - **After a recovery join** (request 565). A key that was on its way to the lost phone is in no
       backup. Once the backups and every item change are read, the new device looks for live items
       by other devices whose version it has no key for (held ones too), and sends one `keys_wanted`
       from a day before the oldest one's last change; none missing, none sent. A device that joined
       before this existed looks once, at its first start. Ordinary syncs never look.
     - **What the partner sees.** Nothing. A commit that removes and adds the same device of the
       same account posts no "device joined" or "device removed" note, and it isn't a new device.
       "The same device" is the same account key, device id and signature key (phase 6d).
     - **What the healed device sees** (phase 6d, QC6 F4). Before it deletes its copy of the group
       it keeps the member list; after the rejoin it compares, and notes every device that joined
       or was removed meanwhile ("a device joined: …"), since it never read those commits. Test:
       `e2e.rs` `a_device_added_while_the_partner_is_forced_to_rejoin_still_shows_as_joined`.
     - **Lifetimes** (phase 6b). Joins (a Welcome, an external commit) check every member leaf's
       key-package lifetime again, now that each device updates its leaf weekly (section 2). Only a
       leaf still carrying its key package (a device added and not yet committed) has a lifetime.
       The case of a device added, then away for all of its key package's 30 days (which blocked
       joins until it opened the app) is closed by 4 below: any member's next commit removes it.
       Test: `scenarios.rs` `joins_refuse_a_run_out_leaf_until_its_device_updates_it`.
     - **Tests:** `e2e.rs` `a_device_that_misses_a_commit_rejoins_as_itself_and_reads_what_came_after`
       and `a_device_away_past_the_inboxs_30_days_rejoins_and_gets_the_keys_again` (a fake clock).
4. **Away devices (phase 6c).** A device that hasn't updated its leaf for 30 days is away, and the
   next commit of any member, of either account, removes it from the group.
   - **The leaf's time.** Every leaf a device makes for itself (each commit's update path, the weekly
     Update, an external join) carries a leaf-time extension (`0xF0A2`, 8 bytes, big-endian Unix
     seconds), listed in the leaf's own capabilities. A leaf still carrying its key package counts
     from the key package's `not_before`. Both are signed by the device, so another member can
     check them.
   - **Who removes it.** Whoever commits next adds a Remove for each other device whose leaf time
     is 30 days old. Section 2's rule (a commit removes only its own account's devices) gets one
     exception: a member accepts the partner's Remove of one of its own account's devices only if
     that device's leaf is at least 28 days old by its own clock (two days' margin for clocks).
   - **The server** checks only that each id in the commit's `away` list is a live device of a
     person in the space, not the committer, and (phase 6d, QC6 F10) not seen by the server in the
     last 28 days (`away_recently_seen`). It doesn't hand that device the commit, keeps it
     signed in, marks it `away_at`, and clears the mark when the device's own next commit is
     accepted. The device list says "removed after 30 days away".
   - **Coming back.** When the device opens, its core sees the commit that removed it (or a group
     it can't follow) and self-heals as itself (3 above): no "new device" note on the partner's
     phones, and it reads what came while it was away from the key backups.
   - **Tests:** `scenarios.rs` `a_device_away_for_30_days_is_removed_by_the_next_commit_of_either_account`;
     `e2e.rs` `a_device_away_for_30_days_is_removed_by_the_partners_next_commit_and_rejoins_as_itself`
     (a fake clock); `test-delivery.mjs` (the server's `away` list).
5. **Recovery key exposure.** A leaked recovery key plus server access reads the whole backup.
   iCloud Keychain moves that risk onto the Apple ID and a device passcode.
6. **Server honesty.** Time locks, delivery and deletes depend on the server behaving; reading
   doesn't.
7. **Metadata (section 7) is real.** v1 has no sealed sender and no cover traffic.
8. **The web device (later).** A browser loads code fresh on every visit, so a hijacked web host
   could serve code that reads. Options:
   - web off by default;
   - a signed service worker;
   - a desktop app.

   This is decided in phase 11.
9. **Post-quantum.** Not in v1, so recorded traffic could be read by a future quantum computer.
   OpenMLS's hybrid X-Wing suite is experimental; revisit before launch.
10. **This iMac.** The Apple-silicon simulator slice can't be tested here, and a future Xcode may drop
   Intel Macs.
11. **Free tiers.** Supabase's 1 GB limits media during the beta.
12. **App Review.** User content needs reporting and blocking, and both are planned. End-to-end
    encryption may still draw questions.
13. **Ably** sees timing. The delivery service's own long-poll could replace it later.
14. **A store row rolled back (accepted, phase 3e QC).** Someone with this phone's unlocked
    filesystem could put back an older copy of a row in the core's encrypted store (for example
    one from before a delete or a view-once opening). The store's key is device-only, so the copy
    must come from this same phone, and the server's tombstones and version checks win at the next
    sync. Recorded as an accepted risk; no code change.
15. **A video's own metadata (phase 4b; stripped in phase 5a).** The phone now takes a video's
    `udta`, `meta` and `uuid` boxes out and zeroes its header times before sealing (section 3,
    Media). Left: a timed metadata track (`mebx`, some cameras' per-frame location) is a track of
    its own and stays; and the strip reads the whole file into memory (fine for the chat's videos,
    to stream later).
16. **The size of a file (phase 4b).** Padmé hides a file's exact size, not its scale: a photo, a
    long video and a voice note pad to quite different sizes, and the server sees each size and
    when it was asked for.

## Appendix A. Byte layouts (the spec the web core implements)

Every layout the native core uses, byte for byte, so a second implementation (the web core, phase
11) can be written from this page and checked against `core/vectors/`. Notation: `||` joins bytes;
`u16`, `u32` and `u64` are big-endian; `id(x)` is `u16 length || UTF-8 bytes`; `HKDF(salt, ikm,
info)` is HKDF-SHA256; `AES-GCM(key, nonce, ad, plaintext)` is AES-256-GCM with a 16-byte tag
appended. Every MAC and signature input has fixed-length fields except ids, which are
length-prefixed, so no two inputs share bytes.

**Padding (Padmé).** `pad(m) = m || 0x80 || 0x00…` to `padme(len(m) + 1)` bytes. `padme(L)` for
`L ≥ 2`: `E = floor(log2 L)`, `S = floor(log2 E) + 1`, round `L` up to a multiple of
`2^(E − S)`. Unpadding refuses every form but the canonical one.

**The size floor (lists/100 gap 8).** Before padding, an item's plaintext shorter than 512 bytes
gains a `pad` field of zeros up to 512 (`PLAIN_FLOOR`, ilov3u-core `item_plaintext`), so every small
item pads to 544 bytes, whatever its kind. Longer ones keep Padmé's steps: 32 bytes from 513 to
1023 (544, 576, …), 64 up to 2047, 128 up to 4095, and so on. The size tells only the text's
length band, never its kind: chat messages, notes, captions and long-named signals share those
steps, and every fixed-size kind is under the floor. Items sealed before the floor (builds 1 to 6)
keep their sizes.

**Items** (§3). Info strings `ilov3u/item/v1 key|nonce|commitment`; salt = the item id's UTF-8.
- `enc_key = HKDF(id, item_key, "ilov3u/item/v1 key")` (32), `nonce` (12), `commitment` (32) likewise.
- `ad = "ilov3u/item/v1" || id(space) || id(item) || u32 version || id(author account) ||
  id(author device)`.
- `ciphertext = AES-GCM(enc_key, nonce, ad, pad(plaintext))`. The server stores `commitment`; a
  device checks it (constant time) before opening. Key messages carry `SHA-256(ciphertext)`.

**Media** (§3). `enc_key = HKDF("", file_key, "ilov3u/media/v1 key")`, `prefix =
HKDF("", file_key, "ilov3u/media/v1 nonce")` (7 bytes). The file is padded, then cut into 64 KiB
chunks; chunk `i` is `AES-GCM(enc_key, prefix || u32 i || last?1:0, "ilov3u/media/v1", chunk)`. The
blob is the chunks in order; its hash is `SHA-256(blob)`.

**Key backup record** (§4), 81 bytes: `0x01 || salt(32) || AES-GCM(k, n, ad, item_key)`, with a
fresh random salt, `k = HKDF(salt, backup_key, "ilov3u/backup/v1 key")`, `n` (12) from `… nonce`,
`ad = "ilov3u/backup/v1" || id(item) || u32 version`.

**Vault** (§4), 147 bytes: `0x01 || salt(32) || AES-GCM(k, n, ad, contents)`, `k =
HKDF(salt, recovery_secret, "ilov3u/vault/v1 key")`, `n` from `… nonce`, `ad = "ilov3u/vault/v1"
|| id(account)`. `contents` (98) = `0x01 || flags || account seed(32) || backup key(32) || partner
key(32, zeros if none)`; flags bit 0 = partner pinned, bit 1 = verified (needs bit 0).

**Recovery code** (§4). 128 random bits plus a 12-bit checksum (the first 12 bits of
`SHA-256("ilov3u/recovery/v1" || secret)`), 140 bits as 28 Crockford base-32 characters
(`0-9A-Z` without `I L O U`), shown in 7 groups of 4. Parsing reads `O` as `0` and `I`, `L` as `1`.

**Safety code** (§5). Per person: `h0 = u16 0 || account key || account id`; 5,200 times `h =
SHA-512(h || account key)`; the first 30 bytes, 5 at a time as a 40-bit number mod 100,000, give 6
groups of 5 digits. The code is the two 30-digit strings, smaller first. **QR** (65 bytes): `0x01 ||
own account key || partner key held`.

**Device certificate** (§2): `0x01 || body || Ed25519 signature(64)`, `body = id(account) ||
id(device) || account key(32) || device key(32) || u64 issued_at`; the account key signs `"ilov3u
device v1" || body`. It is the MLS `BasicCredential` identity; the device key must be the leaf's
signature key.

**Account keys extension** (§2): group-context extension `0xF0A1` (MLS private-use range),
contents `0x01 || seat a's account key || seat b's account key`, listed in the group's required
capabilities. The two keys differ.

**Pairing** (§2). From the 16-byte invite secret: `invite_id = HKDF("", s, "ilov3u/invite/v1 id")`
(16), `mac_key` (32, `… mac`), `card_key` (32, `… card`).
- MAC: `HMAC-SHA256(mac_key, "ilov3u pairing v1" || role(1: 'a' inviter, 'b' joiner) ||
  invite_id(16) || id(account) || account key(32))`. Every field is fixed-length but the account id,
  which is length-prefixed.
- Card: `0x01 || nonce(12) || AES-GCM(card_key, nonce, "ilov3u card v1" || invite_id,
  pad(card))`.

**Linking** (§2). QR (81 bytes): `0x01 || offer X25519 key(32) || link secret(16) || account
key(32)`; `offer_id = HKDF("", link secret, "ilov3u/link/v1 id")` (16). Reply (65 bytes): `0x01 ||
reply X25519 key(32) || confirm tag(32)`. With `shared = X25519(…)` (refused if not contributory)
and `t = "ilov3u link v1" || offer key || reply key`: `confirm|key|nonce = HKDF(link secret,
shared, "ilov3u/link/v1 confirm|key|nonce" || t)`; tag = `HMAC-SHA256(confirm, t)`. Sealed keys:
`0x01 || AES-GCM(key, nonce, t, id(account) || account seed(32) || backup key(32))`; the new device
checks the seed's public key against the QR's account key.

**Store** (§6). `index = HKDF("", store_key, "ilov3u/store/v1 index")`, `value = … value`. Row key
`= HMAC-SHA256(index, "ilov3u store v1" || table(1) || name)`; tables 1 MLS, 2 items, 3 meta. A
value is `0x01 || nonce(12) || AES-GCM(HKDF(row key, value, "ilov3u/store/v1 row"), nonce, "ilov3u
store v1" || row key, value)`. The check row (row key 32 zero bytes) holds `"ilov3u store"`.


## Appendix B. The engine's wire formats

What `ilov3u-core` sends and stores beyond Appendix A, so the web core speaks the same.

**Pairing message** (the offer and the reply): `0x01 || id(account) || account key(32) ||
MAC(32)`, the MAC as in Appendix A (role 'a' in the offer, 'b' in the reply). **Invite link:**
`https://ilov3u.love/pair#` then the 16-byte invite secret in base64url without padding (the part
after `#` never reaches a server).

**Invites on the server** (phase 2c). `invite(card)` gives the link, the invite id (the 16-byte id
derived from the secret, info `ilov3u/invite/v1 id`, as 32 lowercase hex characters), the card
sealed with the card key (`0x01 || nonce(12) || AES-256-GCM`, additional data `ilov3u card v1 ||
invite id`) and the offer. The inviter's app uploads `POST /invites {id, card, offer}` (base64) and
sends the link. The partner's app derives the id (`invite_id_of(link)`), fetches `GET /invites/:id`
(`{card, offer, expiresAt}`), opens the card (`open_invite_card(link, card)`), and accepts with
`accept_invite(link, offer)`'s reply: `POST /invites/:id/accept {reply}`. The inviter's device finds
the reply in `GET /space` (`pairing: {inviteId, reply}`) and calls `finish_pairing(reply)`, which
founds the group. The server only ever holds the id, the sealed card and the two pairing messages.

**Linking a device** relays under the offer id: HKDF-SHA256(ikm = link secret, empty salt, info
`ilov3u/link/v1 id`, 16 bytes), as 32 hex characters (`link_offer_id(qr)`), at `/devices/link/:id`.

**Leaving and reopening.** `close(block)` sends `{"t":"closed"}` to every device in the group,
queues `POST /space/leave {block}`, and deletes this device's group state; what it has opened stays,
read-only, and its device keys and key packages stay (a new space or a reopen uses them). A device
that receives `closed` does the same without the request. Every other device of either person
learns it from that message, or from `GET /space` (`status: closing`). `reopen()` (on the device of
the partner who accepted, after `POST /space/reopen/accept`) founds a new group, at epoch 0, with
both pinned account keys. Signing out (`sign_out()`) is different: the device leaves the group and
its state and items are wiped.

**Application messages** (inside MLS, JSON, tagged by `t`):
- `{"t":"key","id","v","k","h","va"?,"vo"?,"ct"?,"cm"?}`: version `v` of item `id` has key `k`
  (32 bytes); `h` = SHA-256 of its ciphertext; `va` its visible-at time (seconds); `vo` view-once.
  A ciphertext up to 3,072 bytes with no `va` rides inline as `ct` with its commitment `cm`, so a
  push opens it without a fetch. A receiver checks `h` (and the commitment) before opening.
- `{"t":"delete","id"}`: the author deleted the item; drop its plaintext, keys and notification.
- `{"t":"verified"}`: the sender checked this person's safety code.
- `{"t":"closed"}`: the sender left the space; the receiver closes it too (below).
- `{"t":"keys_wanted","since"}` (phase 6a): the sender has just rejoined (self-heal, section 12);
  each receiver sends `key` messages again for the items it wrote itself, changed since `since`
  (seconds, at most 30 days back).
Byte fields are standard base64 with padding. A key message for a version no newer than the one
held, or for a deleted or viewed item, is dropped; one from an account that isn't the item's
author is refused with a warning; the author's own other devices don't take view-once keys.
**Opening an item** also compares the server's record of who uploaded it (`author.userId`, and
`author.deviceId` for the same version) with the author sealed in the item; on a mismatch the item
isn't opened (a warning, and it shows as deleted).

**Item plaintext** (before Appendix A's padding and sealing): `{"kind","body","media"}`, where
`body` is the kind's JSON and `media` is null or a media reference (`{"key","hash","size",
"sealed_size"}`: the file key and SHA-256 of the blob in base64, the file's and the blob's sizes).

**The delivery service** (`/api/mls`, `/api/items`; every route needs a session, and all but the
device's registration, the account key, the space and the vault need the device header
`x-ilov3u-device`, naming a live device of the signed-in person). Bytes are base64 in JSON; times are ISO 8601.
- `POST /mls/devices {deviceId, certificate, signatureKey, platform?, label?}`, `PUT
  /mls/account-key {accountKey}`, `GET
  /mls/space` (the two account keys, every live device's certificate, group id, epoch, GroupInfo),
  `DELETE /mls/devices/:id` (own account only).
- `POST /mls/key-packages {keyPackages[], lastResort?}`, `GET /mls/key-packages/count`, `POST
  /mls/key-packages/claim {deviceId}` (a claimed one-time package is deleted; the last-resort one
  stays).
- `POST /mls/commits {epoch, commit, groupInfo, groupId?, welcome?, welcomeFor[]?, removed[]?}`:
  accepted only for the space's current epoch, first wins; the rest get `409 {epoch}`. The
  commit goes to every other live device's inbox, the Welcome to the added ones; removed devices
  are revoked. `GET /mls/group-info` for external joins.
- `POST /mls/messages {message}` (to every other live device), `GET /mls/inbox?limit` (`{messages:
  [{seq, kind: commit|welcome|message, body, at}], more, epoch}`, in order; dropped after 30 days;
  `epoch` is the space's, read before the rows, for self-heal), `POST /mls/inbox/ack {through}`
  (deletes up to that seq).
- `PUT /items/:id {version, ciphertext | blobPath, commitment, paddedSize, visibleAt?, viewOnce?}`
  (only the author; an older version is `409`; a deleted item `410`), `GET /items/:id` (`403
  held` before `visibleAt` for the partner's devices, `410` deleted or viewed), `GET
  /items/changes?since` (latest versions after a cursor, held ones as stubs without ciphertext,
  tombstones), `DELETE /items/:id` (tombstone; both people's key backups and the blob go), `POST
  /items/:id/viewed` (view-once, not the author's own: the ciphertext and the blob go).
- `PUT /items/backups/:id {version, record}`, `GET /items/backups` (this user's records),
  `PUT /mls/vault {sealed}` and `GET /mls/vault` (the user's vault), `PUT /items/locations
  {ciphertext, commitment, paddedSize}` and `GET
  /items/locations` (the latest per device, gone after 24 hours).

**The engine's outbox:** the core never does I/O. `next_requests()` hands out `{id, method, path,
body}` (each leased to one process for 60 s), the host sends it and calls `handle_response(id,
status, body)`. A network failure (status 0), 5xx, 429 or 401 parks the request until the next
`sync()`. Commits wait for any queued inbox fetch, and on a `409` the pending commit is discarded,
the winner fetched and processed, and the operation tried again.

**Pushes** (phase 3d, section 6). A key message that brings a new item goes as `POST /mls/messages
{message, itemId}`; the server then pushes each of the partner's live devices with a token (the
author's own other devices catch up on their next sync). The APNs payload:
```
{"aps": {"alert": {"body": "something new ♡"}, "sound": "default", "mutable-content": 1},
 "ilov3u": {"v": 1, "space": <space id>, "item": <item id>, "version"?: <n>,
            "messages"?: [{"seq": <n>, "kind": "commit"|"welcome"|"message", "body": <base64>}],
            "sealed"?: {"ciphertext": <base64>, "commitment": <base64>}}}
```
- `messages` are that device's waiting inbox entries, oldest first: all of them or none (at most 20;
  they must be processed in order), and only while the payload stays within 4,096 bytes; then
  `sealed`, the item's ciphertext and commitment, under the same limit.
- Never words: the alert is always the fallback. Quiet hours make it `passive` with no sound.
- At most 30 content pushes per device in 10 minutes; past that the message still waits in the
  inbox.
- An item with `visible_at` in the future isn't pushed with its key: it waits (`push_state
  waiting`) and a sweep (at boot, every 30 seconds, and in the daily job) pushes it once its time
  comes, claiming it first (`sent`), so a restart neither loses nor repeats it.

`handle_push(payload)` processes each carried message once (by its `seq`; a later inbox fetch acks
them), opens the item from `sealed` or from the key message's inline `ct` when it can, and
otherwise asks for exactly one fetch (`push_requests()`: the inbox, or `GET /items/:id`); the host
sends it and calls `handle_push` again. It returns how the notification reads (title, words, sound,
category, thread, picture), worded by the core's own copy of the signal words, and saves it so the
app and the widgets don't open the item again. With locked notifications on, the words stay neutral.

**The extensions' key.** The notification extension, the widgets and Siri use the device's
extension key (`POST /devices/:id/extension-key`, kept in the shared Keychain group), not the
session. With it they may read the inbox and items, acknowledge, and send (`POST /mls/messages`,
`PUT /items/:id`, which only creates: an edit stays with the app); commits, key backups, the vault,
the account key, devices and locations stay with the app. A Shortcut check-in (phase 5c) is such a
send: a new `mood` item.
A widget button calls `send_requests(item_id)`, which hands out only that item's upload and key
message; the app backs the key up the next time it syncs.

**Starting over and the partner-assisted restore** (section 4, decision 3).
- `PUT /mls/account-key {accountKey, startOver: true}` from a fresh install (no keys on it): the
  new account key replaces the old one, the account's other devices are signed out, its key backups
  and vault are deleted, and this device's certificate is cleared (it registers again under the new
  key).
- Both phones learn the new key from `GET /mls/space`: it isn't the pinned one, so the space shows
  the safety-code change ("your partner's safety code changed: they started over…") and a banner,
  and verified is cleared until the two check each other again.
- After that check, the partner's device calls `help_restore()`. It commits, in one commit: a
  `GroupContextExtensions` proposal replacing only the restored person's account key in the
  space's account pair, a Remove for every device under the old key, and an Add for each of their
  new devices. Every receiver checks exactly that (`Refusal::BadRestore` otherwise): the
  committer's own key unchanged, every old-key device removed, nothing else removed, every added
  device certified by the new key. The Welcome is checked against the unordered key pair.
- Then the helper sends the space's item keys over MLS, 200 to a message:
  `{"t":"keys","items":[{"id","v","k","h"?,"aa","ad","va"?}]}` (the author's account and device,
  so authorship still checks), followed by `{"t":"verified"}`. View-once keys aren't sent.
- **Who may send `keys`** (phase 3e). A device takes a `keys` message only while it's waiting on its
  own restore, and only from the device that committed that restore (the Welcome's sender: its
  account, account key and device id, recorded when the Welcome is taken). Any other sender is
  refused with a warning (a sibling device of the same account is ignored quietly). Each entry's
  `aa` must be one of the space's two accounts, else it's refused; and since `aa`/`ad` are only the
  sender's word, the item's own sealed author and the server's record (`author.userId` and
  `deviceId`) still decide, as for any item. The helper's `verified` ends the window.
- The new device holds the Welcome and everything after it until its person checks the partner's
  safety code too; then it takes them, backs every key up under its new backup key, and reads the
  history from `GET /items/changes`.
- The server's part: a commit may remove a signed-out device of someone in the space (only the
  restore needs that).
