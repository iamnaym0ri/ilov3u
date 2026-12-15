# mochi, the demo partner for App Review

A small separate program, **not in the app**. When Apple's reviewer tries ilov3u alone, their
partner is "mochi": an ordinary account with its own keys that pairs through an ordinary invite and
answers what they do, 2 to 6 seconds later, like a partner would. Fixed lines only: no AI service,
nothing sent anywhere but the space. It says what it is in its first message:

> hi, i'm mochi, ilov3u's demo partner. i answer by myself, so try anything

- `core-rpc/`: ilov3u's own engine (`core/crates/ilov3u-core`, unchanged) behind JSON lines on
  stdin/stdout. It seals and opens exactly as a phone does, in its own store per space.
- `mochi.mjs`: the runner: the review link, the health address, pairing, the welcome, the answers.
- `brain.mjs`: which of the person's actions are new, and mochi's lines and doings (pure; tested in
  `scripts/test-demo-partner.mjs`).
- `games.mjs`: the games through `/api/me/duo`, the server refereeing as always.
- `keep-alive.mjs`: starts mochi again whenever it stops.
- `make-assets.mjs`: mochi's picture (our own drawing) and its hum for voice notes (`assets/`).
- `smoke.mjs`: a headless check against a throwaway local server.

## The way in

The review notes give one fixed link: `https://<mochi's address>/r/<DEMO_PARTNER_LINK>`. Each
visit makes a fresh single-use invite (24 hours) and shows it as a button (the universal link
`https://ilov3u.love/pair#…`) and as text to paste under "i have an invite". A second reviewer, or
the next update, needs nothing new.

From the link to paired, with the app installed and signed up: **pair with mochi** → **join mochi**
→ **compare later** (3 taps). Without the app: the button's page offers the app; after installing
and signing up, the same button again (the invite lasts a day), or paste the text under
"i have an invite".

## How the way in is protected

- The server has two routes for mochi only (`server/routes/demo.js`): `POST /api/demo/sign-in` and
  `POST /api/demo/delete`. They answer 404 unless the request carries the key whose SHA-256 is
  `DEMO_PARTNER_KEY_SHA256` (constant-time, as the ops key). With that variable unset, they don't
  exist.
- They make and open **demo accounts only**, each marked by a `demo` identity; an account without
  that mark is never opened or deleted with the key. At most 12 are open at once.
- mochi keeps at most 5 spaces, 3 invites waiting (a newer one replaces the oldest) and 20 invites a
  day. A space closes after 14 days. A reviewer leaving, blocking or deleting their account closes it
  at once, and mochi deletes that demo account; the next visit starts clean.
- The review link's path is itself a secret (`DEMO_PARTNER_LINK`); anything else answers 404.
- mochi answers only the person's own actions, at most once each, never its own items. It never
  accepts an invite, so it can never be another mochi's partner.

## Starting and stopping

```sh
source ~/ilov3u-agent/tools/rust/env.sh          # the core's Rust toolchain (core/README.md)
cargo build --release --manifest-path tools/demo-partner/core-rpc/Cargo.toml
ILOV3U_API=https://<the api>/api DEMO_PARTNER_KEY=… DEMO_PARTNER_LINK=… \
  node tools/demo-partner/keep-alive.mjs         # Ctrl-C (or SIGTERM) stops it
```

It keeps everything in `DEMO_PARTNER_DIR` (`~/.ilov3u-mochi` by default, readable by its user
only): `state.json` (its sessions, what it answered) and each space's sealed store. A restart picks
up where it was and answers what it missed, late rather than never. On Railway (later, when we
submit) it's its own service with restart-always and a volume for that folder.

`GET /health` says it's alive and when it last answered: `{ ok, startedAt, lastTickAt,
lastAnsweredAt, spaces, waitingInvites }`. Nothing private.

## Secrets it needs (names only)

| where | name | what |
|---|---|---|
| mochi | `DEMO_PARTNER_KEY` | the key itself (32+ characters) |
| mochi | `DEMO_PARTNER_LINK` | the review link's secret path (24+ letters, digits, `-`, `_`) |
| the API server | `DEMO_PARTNER_KEY_SHA256` | the key's SHA-256 (64 hex); unset = off |

Also, not secret: `ILOV3U_API`, `DEMO_PARTNER_PORT` (or `PORT`, default 8790), `DEMO_PARTNER_DIR`,
`DEMO_PARTNER_CORE` (the built `mochi-core`).

## What mochi does

When they join: its picture and name, a feeling and battery, the first message, 3 jar notes, a
letter to open now and one for tomorrow, and a little shrine for them (flowers in a crochet frame,
since mochi has no picture of them, "for you, from mochi" under it, two pins, a lit candle).

While it runs it's here on each space's live channel (Ably's presence, as the app's own; the flow
server's stand-in in development), so their chat header says "active" (`presence.mjs`).

Then, after each thing they do: a message gets read and answered (by keyword: hi, love you, miss you,
goodnight, morning, thanks, a question; otherwise a rotating set); a photo or video a heart and a
line; a voice note a hum back; a view-once photo is opened and answered; a reaction or their own
emoji the same one back; a signal one back; a low feeling a hug, a good one a happy line; a letter or
a note is opened, hearted and answered with one; a jar note hearted and one back in theirs; the
shrine a candle or a flower; the next hug or days together a line; distance its own turned on (a
made-up spot); a song, GIF, sticker, edit, unsend, new chat look or card a line; anything else a warm
general line. Each kind of answer has 4 or more lines, taken in turn, so never the same one twice
in a row. Gentle limits (`gentle()` in `brain.mjs`): the same kind of thing again within a minute
(a typed message is talk, never "the same again") gets only a heart; a written answer comes at most
every 3 seconds, and at most 3 in one look (a flood, or a pile after a restart), the rest a heart or
nothing, so there's never a queue that goes on answering for minutes. Games: four in a row, paper boats, teacup shuffle and doodle post by turns, hush live;
it opens what they make (bouquet, outfit, fortune, colour, quiz, photo puzzle) and makes one back
where it can; any other game it says kindly that it can't play that one and offers four in a row.
Seen on a simulator: four in a row, paper boats, doodle post, hush, teacup shuffle, and opening a
bouquet, a fortune, a colour, a quiz and a photo puzzle. The outfit (doll gift) is written but not
seen there: its maker is the dress-up game, too many taps for the flow.

## Checking it

- `node --test scripts/test-demo-partner.mjs`: the server routes and the brain's rules.
- `node tools/demo-partner/smoke.mjs`: headless, against a throwaway local server.
- `ILOV3U_FLOW_MOCHI=1 npm run ios:flow`: a reviewer on a simulator from a fresh install, every
  row, a restart, a report, a second reviewer, leaving and blocking (`scripts/ios-flow.mjs`).
  `ILOV3U_FLOW_MOCHI_FROM=N` and `ILOV3U_FLOW_MOCHI_TO=N` run only the table rows from or up to N.
  `ILOV3U_FLOW_MOCHI_439=1` runs #439's rows instead (active, repeats, a flood, a sticker, a new
  photo, the streak, paper boats, teacup, fortune, colour, quiz, photo puzzle);
  `ILOV3U_FLOW_MOCHI_439_ROWS=81,83` only some of them.
