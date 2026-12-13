# Moderation tools

The owner's tools for reports (ACCOUNTS.md section 6). They run on their own: copy this folder
anywhere (the laptop) and run it with Node 22 or later. Node's built-ins only, no packages, nothing
from the rest of the repository.

**On the laptop.** Node 22 or later (the repository pins 24.23.0), on Windows, macOS or Linux, from
any folder. Set each variable for one terminal session only, never in a file and never printed, at a
hidden prompt so it stays out of the shell's history (PowerShell 7:
`$env:ILOV3U_OPS_KEY = Read-Host -MaskInput 'ops key'`; bash: `read -rs ILOV3U_OPS_KEY && export ILOV3U_OPS_KEY`):
- `DATABASE_URL` for `fetch.mjs`: the moderator role through the session pooler,
  `postgresql://ilov3u_moderator.<project ref>:<password>@<session pooler host>:5432/postgres`
  (the role exists after deploy step 4.5);
- `ILOV3U_OPS_KEY` (your ops key) for `fetch.mjs --out`, `close.mjs`, `hold.mjs` and `review-invite.mjs`;
- `ILOV3U_API` only for a server other than `https://ilov3u.love/api`;
- optionally `PGSSLROOTCERT` (the database's CA file, below).

`keygen.mjs` and `read.mjs` need none. On Windows the 0600 file modes don't apply: the private key
sits in `%USERPROFILE%\.ilov3u-moderation\`, which only your account and the machine's
administrators can read; keep the disk encrypted (BitLocker).

| File | What it does |
|---|---|
| `keygen.mjs` | Makes the moderation key pair once. The private key goes to `~/.ilov3u-moderation/moderation.key` (0600); only the public key is printed, for the server's `MODERATION_PUBLIC_KEY`. |
| `fetch.mjs` | Reads one report and the sealed copies of its items from the database (`DATABASE_URL` set in the terminal; read-only). `--open` lists the open reports. With `--out <folder>` it also downloads the report's files, through the server's ops route (`ILOV3U_OPS_KEY`). |
| `read.mjs` | Opens a fetched report with the private key, checks every item against its sealed copy, and opens the report's files into `<folder>/opened/`, checking each against the sender's item. |
| `report-seal.mjs` | The report sealing format (the phone seals the same way). |
| `items.mjs` | The item format: checks an item's key against its commitment and opens it. |
| `media.mjs` | The file format (chunked AES-256-GCM, as the phone seals photos and videos). |
| `pg.mjs` | A small Postgres client (TLS, SCRAM-SHA-256) for `fetch.mjs`. |
| `ops.mjs` | Calls the server's ops routes (`/api/admin/*`) with the ops key from `ILOV3U_OPS_KEY` in the terminal (never an argument, never printed). `ILOV3U_API` points it elsewhere (default `https://ilov3u.love/api`). |
| `close.mjs` | Closes a report once it's dealt with (phase 6d): `node close.mjs <report id>`. The server records when; 2 years later the daily job deletes the report and its files, unless a legal hold names it. |
| `hold.mjs` | Legal holds (phase 6b): `--report <id> --reason ncmec`, `--space <id>`, `--account <id>`, `--list`, `--release <hold id>`. |
| `remove.mjs` | Removes reported items (lists/100): `node remove.mjs <report id> <item id>…`, only ids the report named; a `minor_safety` report's only after a hold. Each goes as its author's delete would, and both phones drop it. |
| `act.mjs` | Warn, send one person a message (`info`), suspend, lift, close a space or an account, or one notice to everyone (lists/100, #344): `node act.mjs warn <account id> --text "<words>" --report <id> --read <folder>`. A suspension keeps the person's phones as they are; `--erase` empties them: read [Suspending](#suspending) first. With a live legal hold, a suspension needs your own `--text`. **A notice's words are readable by the server** (stored as plain text, unlike anything a couple writes): the tool says so and asks before sending (type `yes`, or `--yes`), refuses quotation marks, and refuses any text that shares 4 words or 16 letters in a row (6 characters in Chinese, Japanese or Korean) with the report it answers (`--read`, opened with the private key). The phone gets a push with no words; the app shows the notice. |
| `review-invite.mjs` | App Review's invite (phase 6b): `node review-invite.mjs '<invite link>'` keeps an ordinary invite open 14 days, still single use. The link's secret stays on the laptop. |

```sh
node keygen.mjs
node fetch.mjs --open
node fetch.mjs <report id> --out ~/reports/<report id>
node read.mjs ~/reports/<report id>
node close.mjs <report id>
```

`node fetch.mjs <report id> > report.json` and `node read.mjs report.json` still work for a report
without files.

## A report's files

When a reported item is a photo, a video or a voice note, the reporter's phone opens each of its
files, seals it again under a new key, and uploads that copy with the report. The new keys are
inside the sealed report, so only the private key opens the copies. The copies stay with the report
even if the sender deletes the item.

`fetch.mjs --out` downloads them through the server (phase 6d): it asks the ops route
`POST /api/admin/reports/<id>/files` for a link to each file, good for 5 minutes, and downloads
each into `<folder>/files/<id>` (0600). A link that has run out is asked for once more. It needs
`ILOV3U_OPS_KEY` in the same terminal, never printed (and `ILOV3U_API` for a server other than
`https://ilov3u.love/api`). The storage's service-role key stays on the server: the laptop never
has it, and the moderator database role can't read files.

`read.mjs` prints one line per file:

- **MATCHES the sender's file**: sealed again under the key the sender's item gave it, the copy
  gives exactly the hash in the sender's item. It is the file the sender sent.
- **DIFFERS from the sender's file**: the copy isn't what the sender sent. Don't rely on it.
- **unchecked**: the item is gone (deleted or viewed), so there is nothing to compare with. The
  file opened, but only the reporter's phone vouches for it.

The folder holds opened photos: keep it on the laptop's encrypted disk and delete it when you close
the report.

## Closing a report (phase 6d)

`node close.mjs <report id>` (with `ILOV3U_OPS_KEY` set) marks the report closed and records when.
`--open` stops listing it. Two years after that date the daily job deletes the report, its files'
rows and the stored files (the privacy policy's "2 years after we close the case"), unless a legal
hold names the report; then it waits until the hold is released. Closing again keeps the first
date.

TLS is on unless the address is local or says `sslmode=disable`. Set `PGSSLROOTCERT` to the
database's CA file (Supabase: the project's database settings) to also check its certificate.

## Legal holds (phase 6b)

A report of child sexual abuse material goes to NCMEC (US 18 U.S.C. 2258A), and what it names is
kept for a year. `node hold.mjs --report <report id> --reason ncmec` (with `ILOV3U_OPS_KEY` set):

- holds the report's space and the reported account: the space isn't deleted on its day 7, and the
  account's deletion stops before its last step, until the hold is released;
- copies the reported sealed items and their files aside, still sealed. The copies stay a year
  from the hold, released or not; then the daily job deletes them and keeps the hold's row.

It prints what it copied (`items`, `files`, and any `missing`: an item already gone when the hold
came). `fetch.mjs` falls back to the hold's copy for an item the space no longer has (`held: true`),
and `read.mjs` says "(from the legal hold's copy)". `--list` shows every hold, `--release <hold id>`
ends one. The moderator database role can read holds but never place or change one. It reads only the sealed
items a report names (phase 6d), and the holds' copies.

## Suspending

`node act.mjs suspend <account id> [--text "<words>"]` pauses an account after a report. A
suspension can be lifted, so by default it costs the person nothing they keep (#352):

- **Nothing is revoked.** Their devices stay, but nothing works while it lasts: the app, the widgets,
  Siri and the lock screen buttons show nothing of the couple's, no push reaches them, and a live
  connection ends at once. The phone shows your words (or the default, which says "after a report")
  and asks again each time the app opens. With a live legal hold on the report, the person or their
  space, the server refuses the default: write your own.
- **The phone keeps what it holds.** After `node act.mjs unsuspend <account id>` the same phone opens
  as the same device, with its history, and what the partner sent meanwhile arrives.
- **The space goes on** for the partner. Nothing on the server is deleted.

**`--erase`** is for an intimate picture shared without consent: `node act.mjs suspend <account id>
--erase`, also on an account that's already suspended. The tool says what the person loses and
asks for `yes`. Every device is signed out, and each phone erases what it kept when it next connects
(`src/lib/session.js`): the opened messages, photos and files, and its place in the space's
encrypted group. The account's keys stay in that phone's Keychain, and so does a recovery code kept
in iCloud Keychain. It's refused for a minor's-safety report (given, or still open about the person):
erasing could destroy evidence.

**After an erase and `unsuspend`,** the person signs in again. To see their history again they need
one of:

1. their **recovery code** (the one in iCloud Keychain, or typed in): the history comes back from the
   key backup;
2. **another of their own phones** still in the space, to link this one;
3. **their partner's help:** they start over with new keys, the partner checks the new safety code,
   and the partner's phone brings the space back.

With none of these, they see only what's new from then on. Their partner keeps the history.

`node act.mjs close-account <account id>` closes it for good: the person's own deletion, and the
same Apple account can't start a new one (a scrambled form of its Apple code is kept). Never use it
for someone who asked to delete their own account: they do that in the app.
