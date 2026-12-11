# Phase 2e: a symmetric client, and 2c's leftovers

The design is [design/ACCOUNTS.md](design/ACCOUNTS.md) section 4 ("Roles become seats and people",
"Symmetric paths"). Before this phase the client still laid out by seat: one phone read and the other
wrote, with an admin desk, previews of the other's jar and games, and test sections. Now both phones
run the same screens, and a person is `me` or `partner` from `shared/people.js`.

## 1. The client by person, not seat

- `src/lib/session.js` drops `LAYOUT`, `useIsAdmin`, `useIsOwner`, `useSeat` and `seatOfUser`. Screens
  call `usePeople()` (`me`, `partner`, `isMe`, `whose`, `otherOf`), with `NOBODY` from people.js
  before sign-in.
- What was one person's is now both people's:
  - **notes & letters** (`src/world/mail`): one layout for both. It shows this person's own jar, with
    the pencil to fill their partner's, then the letters and notes they got, the letters and notes
    they sent (with the partner's opened/reaction marks), and what's on its way (with cancel). The
    composers moved from `MailAdmin.jsx` to `MailWrite.jsx`. `MailSection` used an undefined
    `mail.partnerB`, so the composers never opened; they open now.
  - the edit pencil (`src/shared/edit/EditPencil.jsx`, which was `admin/AdminEdit.jsx`). Its CSS
    classes didn't match the JSX before this change; now they do.
  - the gallery (yours / theirs), stickers, the secret word's picker (`WordPicker.jsx`), the me tab
    (settings, companion, meeting, profile), home (pins, songs, glance), the letters page, and the
    tab bar's counts.
- Development only: the development sign-in (seat a / seat b of the development space) and the
  sheet lab.
- Server routes: `routes/admin.js` became `routes/write.js` under `/write/*`, with the same rules
  for both people. `/admin/*` keeps only the app bundle's signatures, which are operations and not
  a person.
  - Letters are author-checked on change and delete, and each person has their own signature
    (`signature:<userId>`).
  - `/me/letters` marks each letter `from: "me" | "partner"`.
  - The sent-notes view holds only what this person sent.
  - Only the author cancels a note.
- The iPhone: the Notes widget no longer treats seat b as the writer. Both phones show their own
  last sent note, stamped when it's opened, and the empty state is the same. `ChatCrypto.swift`
  loses its per-seat wording lookup, and the App Group no longer holds a seat. `confirmOwner` is
  now `confirmItsYou`.
- Gendered field names that changed: `seenByHer` → `seenByPartner`, `heardByHer` → `heardByPartner`,
  and the jar's `her` marks → `reader`.

**The test:** `scripts/test-people-only.mjs` scans every `.js/.jsx/.mjs/.css` file in `src/` and
`shared/` and fails on:
- role words anywhere (`admin`, owner or admin checks, `partnerA`/`partnerB` identifiers, `LAYOUT`,
  one-sided screens);
- "partner A / B" as copy in code;
- any seat check (`.seat`, seat comparisons, `=== "a"/"b"`, the seat helpers, `SEATS`,
  `data-seat`) outside `shared/people.js` and the allowlist.

It also tests its own detector. The allowlist:

| Path | Why |
|---|---|
| `shared/people.js` | The one place seats are defined. |
| `shared/duo/` | Turn order: the duo rules key their two players by seat. |
| `src/world/play/together/` | Turn order and colour: whose turn it is, and each player's pieces (`data-owner`). |
| `src/lib/chatCrypto/` | Legacy: the passphrase chat keys are per seat (the server's shape) until phase 5. |
| `src/shared/opening/AppSignIn.jsx` (devSignIn lines) | Development only: the development sign-in. |
| `src/lib/session.js` (devSignIn lines) | Development only: the same. |
| `rhythm-tap/songs.js` (one line) | Not a seat: "b" is a flat in a note name. |

## 2. ACCOUNTS section 4's symmetric paths

`scripts/test-symmetric-paths.mjs` runs each path from both sides with two accounts:

- **Note jar:**
  - Each person fills the other's jar and opens their own.
  - The writer sees what they wrote, with the reader's pulls and reaction.
  - `?jar=partner` gives your own jar. An `exclude` list is a 400, and the writer can't react for
    the reader.
  - The client's preview code is gone (`useJar`, the reveals, the papers). Every pull used to send
    `exclude`, which the strict server now refuses.
- **Play rewards:**
  - Both people earn into the one collection, with no preview-only side.
  - **Fixed:** a reward counted once per game and reason for the whole space, so the second person
    earned nothing. It now counts once per person (`by`).
- **Duo games:**
  - Either person starts a match and both play.
  - Neither view holds the other's hidden board, and neither can move for the other.
  - The client's "just peeking" branches are gone (`useDuo`, `DuoStage`).
- **ChatLook:** each person keeps their own bubbles and typing, and either changes the space's theme
  and background for both. This was already covered by `test-chat-look.mjs` and is unchanged; the
  client's "just peeking" error is gone.
- **Letters, little notes and pins:**
  - Each person writes, signs their own, and only the writer changes or deletes.
  - The writer reads their own sealed letter.
  - Each person sees what they sent, with the other's marks.
  - Each pin says whose it is.

## 3. The old chat keys: kept until phase 5

Chat still reads the passphrase keyring, so nothing was deleted. What depends on it:
- **The client:** `src/lib/chatCrypto.js` (sealing and opening messages, files, history, private
  items and memory snapshots, and `useChatKeys`). It's used by:
  - `src/lib/chat.js`, `useChatRoom`, the composer, and the media and memories views;
  - `ChatLook.jsx` (the background photo);
  - `NativeApp.jsx` (sealing a widget tap);
  - `LockSettings`, `LockScreen` and `PassphraseForm` (`unlockChatKeys`);
  - `deviceUser.js` (`forgetDeviceKeys`).
- **The server:** `/me/chat/keys` and `lib/chatKeys.js`.
- **The iPhone:** `ChatCrypto.swift` and the Keychain chat key (`chatCrypto/native.js`).

New accounts never get a passphrase key, so the keyring reports "plain" and chat runs plain (A12)
until phase 5's MLS replaces it. ENCRYPTION section 11's removals happen then.

## 4. Moderation tools for the laptop

`scripts/moderation/` runs on its own:
- Node only, `node:` built-ins and sibling files only; no repo imports, no dependencies.
- `fetch.mjs` reads a report over a minimal Postgres client (`pg.mjs`: TLS by default, SCRAM-SHA-256).
- `scripts/test-moderation-tools.mjs` checks:
  - the imports;
  - the RFC 7677 SCRAM vector;
  - a copy of the folder in a temp directory against a fake Postgres server: a report fetched and
    read (VERIFIED), a wrong password, a bad id, and a server without TLS.

| File | Bytes | SHA-256 |
|---|---|---|
| README.md | 1315 | `25d8628ee65586754f4af47fdd0254ae08637e8a0ef5becd552b30c5f021b731` |
| fetch.mjs | 2037 | `53558d8118352cf1b3d8aae9ac522c499f54b530d82c297f631b3c40512b577c` |
| items.mjs | 3704 | `e013478a91679392eab38c3490b31a80d6f30799bcc6e9c207f3e9150ac3c12b` |
| keygen.mjs | 1131 | `ca6e996d14c0a9ecb9f5c83f338fd8e79599170cfc8c95c6889fad3f1e860d15` |
| pg.mjs | 9463 | `1a323deca5f7ceaa557a1397a0ea13223fca4761b9072bfe966694bccc4d06fe` |
| read.mjs | 1846 | `20b7fbb0ade18a39ab2f4ae7f4cb6624c54fa8b5a9feee164e651ebb6a2ccba7` |
| report-seal.mjs | 4464 | `b4ca4725a93b3417915a28e9c61b583613ba57d891a31e7df3ea504c083e59dc` |

## 5. The three ignored cargo tests

Each one is a child process that its parent test starts again offline, with `--exact --ignored`.
Run alone, it returns at once without the parent's environment. So all three already run offline,
inside their parents, on every `cargo test`.

| Ignored test | Run by |
|---|---|
| `ilov3u-store/tests/store.rs` `child_increments` | `two_processes_increment_one_counter_without_losing_any` |
| `ilov3u-store/tests/store.rs` `child_holds_the_lock` | `a_process_waits_for_the_lock_then_gives_up` |
| `ilov3u-mls/tests/scenarios.rs` `child_process_takes_messages` | `two_processes_share_one_store` |

## Still open

- The iPhone's jar notification card still has a preview branch (`isPreview` in
  `NotificationContent/Jar/*`). The server no longer sends `preview`, so the branch never runs; it
  can go with the next card work.
- "partner A / partner B" in prose comments: 404 lines in 198 files under `src/` and `shared/`, and
  68 in the iOS sources. They're tidied in every file this phase touched. The test checks code and
  copy, not prose.
- The daily drawer still adds its sticker once a day for the space, not once per person.
