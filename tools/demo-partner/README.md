# mochi, the demo partner for App Review

A small separate program, **not in the app**. When Apple's reviewer tries ilov3u alone, their partner is "mochi": an
ordinary account with its own keys that pairs through an ordinary invite and answers what they do. It's openly a script:
fixed lines only, no AI service, nothing sent anywhere but the space. Its first message, and the line on its card, say so:

> hi, i'm mochi, a little script made for app review. i answer by myself with ready-made lines.

It never pretends to be a person. Asked "are you real?" in any words, it says it again, every time; no line of its own
claims to feel, sleep, watch or remember anything (`scripts/test-mochi.mjs` holds the lines to that).

## What's in here

- `mochi.mjs`: starts it: the settings, the review link, the health address.
- `house.mjs`: looks after everybody who paired: invites, the welcome, the answers, who has left, its own check of itself.
- `brain.mjs`: which of the person's actions are new, and what mochi does about each (pure). `lines.mjs`: every word it can
  say. `tour.mjs`: the five things to try. `doings.mjs`: its hands: how each doing becomes items in the space.
- `games.mjs`, `wordplay.mjs`: the games through `/api/me/duo`, the server refereeing as always.
- `core.mjs`, `core-rpc/`: ilov3u's own engine (`core/crates/ilov3u-core`, unchanged) behind JSON lines on stdin and stdout.
  It seals and opens exactly as a phone does, in its own store per space.
- `presence.mjs`: "active" in the chat's header. `page.mjs`: the review link's page.
- `drawings.json`, `assets/`: its own drawings as strokes, and their pictures (`make-drawings.mjs`); its face and its hum
  (`make-assets.mjs`).
- `table.mjs`: the table below, as data: the tests run every row, and `node tools/demo-partner/table.mjs` prints it.
- `Dockerfile`, `Dockerfile.dockerignore`, `start.sh`, `railway.json`: for Railway. `keep-alive.mjs`: starts it again on a Mac or any plain machine.
- `smoke.mjs`: a headless check against a throwaway local server.

## The way in

The review notes give one fixed link: `https://<mochi's address>/r/<DEMO_PARTNER_LINK>`. Each visit makes a fresh single-use
invite (24 hours) and shows it as a button (the universal link `https://ilov3u.love/pair#…`) and as text to paste under
"i have an invite". A second reviewer, or the next update, needs nothing new.

From the link to paired, with the app installed and signed up: **pair with mochi** → **join mochi** → **compare later** (3
taps). Without the app: the button's page offers the app; after installing and signing up, the same button again (the invite
lasts a day), or paste the text under "i have an invite".

## A tour, not a chat

After pairing, mochi sends one message: what it is, and five things to try in any order (say hi, send a signal, draw a card
for the lock screen, write a letter or note, play four in a row). After each it says "that worked ♡" and names the next one.
What's best seen on a locked phone is announced ("lock your phone now") and comes ten seconds later. One message at a time;
mochi never writes first after that, and says nothing about what was done more than three minutes ago, except to answer it.
While the tour runs, a first signal or card is answered with the tour's words; afterwards as in the table.

## Everything it answers

| where | the reviewer… | mochi… | how soon |
|---|---|---|---|
| the link | pairs with mochi | one message: what mochi is, and five things to try. then its card, a feeling, two signals of its own, a letter, one sealed until tomorrow, three jar notes, a small shrine with a candle | 2 to 4 seconds; all of it within half a minute |
| chat | sends a message | read receipt, typing, a ready-made line that fits (hello, love, goodnight, thanks, a sad day…) | 2 to 7 seconds |
| chat | asks “are you real?”, in any words | “no, i'm not a person: i'm a little script made for app review…”, every time | 2 to 7 seconds |
| chat | asks anything else | that it can't know: it's a script with ready-made lines | 2 to 7 seconds |
| chat | writes about harming themselves | that a script can't help, and to reach a real person or a helpline; never a cheerful line | 2 to 7 seconds |
| chat | says “help” | a few more things to try | 2 to 7 seconds |
| chat | says “draw” | “lock your phone now”, then one of its three drawings on their lock screen | 10 seconds after it says so |
| chat | says “signal” | “lock your phone now”, then a signal to hold down and answer | 10 seconds after it says so |
| chat | says “widget” | how to add “little signals”; a signal tapped there gets one back | 2 to 7 seconds |
| chat | says “letter” | a sealed letter in notes | 2 to 7 seconds |
| chat | edits a message | a line that the new words came through | 2 to 7 seconds |
| chat | unsends a message | a line that it's gone on both sides | 2 to 7 seconds |
| chat | reacts to a message of mochi's | the same reaction beside theirs | 2 to 7 seconds |
| chat | sends photos | read receipt, a heart, a line | 2 to 7 seconds |
| chat | sends a video | read receipt, a heart, a line | 2 to 7 seconds |
| chat | sends a photo to view once | opens it once (it then says opened) and a line | 2 to 7 seconds |
| chat | sends a voice note | a little hum made by a synthesizer, and a line | 2 to 7 seconds |
| chat | sends a sticker | a heart, a line | 2 to 7 seconds |
| chat | sends a gif | a line | 2 to 7 seconds |
| chat | sends a song | a heart, a line | 2 to 7 seconds |
| chat | draws a love note | a heart, a love note of its own that draws itself, a line | 2 to 7 seconds |
| chat | makes an emoji of their own | a line that uses it straight away | 2 to 7 seconds |
| chat | changes how the chat looks | it puts on the bubbles that go with that world, and a line | 2 to 7 seconds |
| chat | keeps a message in our memories | a heart on it, a line, and once it keeps their first message too | 2 to 7 seconds |
| chat | sends a signal | the same signal back, marked as the answer to theirs | 2 to 7 seconds |
| chat | sends a signal they designed | the same one back, in its colour, with its sound | 2 to 7 seconds |
| chat | designs a signal | mochi is the first to send it | 2 to 7 seconds |
| lock screen | holds mochi's signal down and answers | a heart on the answer, and no more (never a loop) | 2 to 7 seconds |
| play, our sketchbook | draws mochi a card | a heart, “lock your phone now”, then one of its three drawings on their lock screen | 10 seconds after it says so |
| play, our sketchbook | asks for mochi's wallpaper | a drawn wallpaper to draw on, and a line | 2 to 7 seconds |
| play, our sketchbook | gives mochi their wallpaper | a line | 2 to 7 seconds |
| play, our sketchbook | keeps a page in the sketchbook | a heart and a little note on it, and once a page of its own beside it | 2 to 7 seconds |
| play, our sketchbook | writes a little note on something of mochi's | a line | 2 to 7 seconds |
| notes | writes a letter | opens it (its seal breaks on their side), a heart, a letter back on one of the new papers, a line | 2 to 7 seconds |
| notes | writes a letter that opens later | a line that it can't peek; when its time comes it opens it, with a heart and no words | 2 to 7 seconds |
| notes | leaves a little note | opens it, a heart, a note back on one of the new papers, a line | 2 to 7 seconds |
| notes | fills the note jar | one for their jar, a line | 2 to 7 seconds |
| us | says they feel good or so-so | a line | 2 to 7 seconds |
| us | says they feel low, tired, anxious… | the comfort that goes with that feeling, as a signal, and a line | 2 to 7 seconds |
| us | puts a day of their own on the road | a line, and once a day of its own: “mochi was switched on” | 2 to 7 seconds |
| us | sets the day they got together | a line; the counter on us shows it | 2 to 7 seconds |
| us | sets the next time they meet | a line; the countdown runs on us | 2 to 7 seconds |
| us | names the page | a line | 2 to 7 seconds |
| us | switches distance on | its own on, at a made-up spot in the alps with made-up snow, and a line; the weather is renewed every two hours | 2 to 7 seconds |
| us | switches distance off | its own off too, a line | 2 to 7 seconds |
| us | changes their card (picture, line, critter…) | a line | 2 to 7 seconds |
| shrine | changes the shrine they keep for mochi | a candle on theirs, the next time a flower, and a line | 2 to 7 seconds |
| shrine | tears off a love coupon of mochi's | a line that it's used | 2 to 7 seconds |
| play | plays four in a row | its move, a real one: it wins if you let it | 2 to 5 seconds a move |
| play | plays paper boats | sets its boats, then shoots back | 2 to 5 seconds a move |
| play | plays hush, live | stays in the game, holds ready, lays its cards in its own time | live |
| play | plays meet in the middle | its word each round, near the last two, until you meet | 2 to 5 seconds a move |
| play | plays somewhere between | a clue made of the card's own words, and guesses where yours points | 2 to 5 seconds a move |
| play | plays whisper grid | whispers a word two of its cards share, and plants two for yours | 2 to 5 seconds a move |
| play | plays folded monsters | draws its part from where your lines end, and names the creature | 2 to 5 seconds a move |
| play | plays letter garden | plays its own round with a handful of short words | 2 to 5 seconds a move |
| play | sends a doodle to guess | guesses twice from the letters, passes, and starts one back: half a word, written out | 2 to 5 seconds a move |
| play | hides the charm in teacup shuffle | watches, picks a cup, and hides one for you | 2 to 5 seconds a move |
| play | sends a fortune, a bouquet or an outfit | opens it and sends one back | 2 to 5 seconds a move |
| play | sends a photo puzzle, a mixed colour or a quiz | solves, mixes or answers it | 2 to 5 seconds a move |
| play | starts one in common, live | says that it needs a real person, and opens four in a row instead | 2 to 5 seconds a move |
| chat | reports a message of mochi's | nothing from mochi: the report goes to our moderation, as any does, and mochi goes on answering | — |
| us, settings | leaves, blocks mochi, or deletes their account | says nothing; its account for them is deleted within a minute with all it kept, and the link gives a new mochi | within a minute |
| anywhere | does nothing | nothing: mochi never writes first after its first message | — |
| home | adopts a pet (**when the feature is out**) | strokes it, and a line | 2 to 7 seconds |
| home | feeds, waters, strokes or plays with the pet, or calls it home (**when the feature is out**) | one small act of care back (called: it calls too) | 2 to 7 seconds |
| home | answers the question of the day (**when the feature is out**) | its own ready-made answer to the same question, so both open | 2 to 7 seconds |
| play | answers a card of the question game (**when the feature is out**) | its own ready-made answer to the same card, so both open | 2 to 7 seconds |
| home | mends the streak (**when the feature is out**) | a line | 2 to 7 seconds |

Each kind of answer has four or more lines, taken in turn. Gentle limits (`gentle()` in `brain.mjs`): the same kind of thing
again within a minute gets a heart (a typed message is talk, never "the same again"); a written answer comes at most every 3
seconds and at most 3 in one look, the rest a heart or nothing, so there's never a queue. An answer more than ten minutes late
(it was restarted) says that it's late.

The pet, the question of the day and the mended streak are prepared for items of kinds `pet`, `pet_care`, `day_answer`, `ask` and
`streak_fix` (`core/crates/ilov3u-core/src/items.rs`); nothing happens until the app sends them. Its answers to the question
of the day fit any question; answers for certain questions go into `BY_KEY` in `brain.mjs`, by the question's key.

## It never fails quietly

- Every ten minutes mochi writes itself a message from a second account of its own and waits for the answer, all the way
  through the server and both cores. `GET /health` says when that last worked and how long it took: 200 when it did in the
  last half hour (or it started less than four minutes ago), else 503. `{ ok, startedAt, lastTickAt, lastAnsweredAt,
  lastEndToEndAt, endToEndMs, lastFailure, spaces, places, waitingInvites, failing }`. Nothing private.
- What failed is tried again on the next look, where it stopped; nothing is said twice. A restart picks up where it was.
- If nothing moves for five minutes it stops, and whoever runs it starts it again. If its core hangs, it's started again.
- Every visit of the link gives a new mochi with its own account, so reviewers never meet or wait for each other. Leaving,
  blocking and deleting the account end that mochi within a minute, with all it kept.

## How the way in is protected

- The server has two routes for mochi only (`server/routes/demo.js`): `POST /api/demo/sign-in` and `POST /api/demo/delete`.
  They answer 404 unless the request carries the key whose SHA-256 is `DEMO_PARTNER_KEY_SHA256` (constant-time, as the ops
  key). With that variable unset, they don't exist.
- They make and open **demo accounts only**, each marked by a `demo` identity; an account without that mark is never opened or
  deleted with the key. At most 12 are open at once: mochi uses at most 6 spaces, 3 waiting invites and 2 for its own check.
- At most 60 invites a day; a newer one replaces the oldest waiting. A space closes after 14 days; when all six are taken, the
  one that was silent longest (half an hour at least) makes room.
- The review link's path is itself a secret (`DEMO_PARTNER_LINK`); anything else answers 404.
- mochi answers only the person's own actions, never its own items, and accepts no invite but the one of its own check.

## Starting and stopping

On Railway: `Dockerfile` and `railway.json` in this folder, one service with a volume at `/data`, one replica, restarted
always. (Railway no longer reads a config file for a service, and none may lie in the repository's root: docs/deploy.md
step 7. `railway.json` is the written record of the settings to make on the service.)

On a Mac or any machine:

```sh
source ~/ilov3u-agent/tools/rust/env.sh          # the core's Rust toolchain (core/README.md)
cargo build --release --manifest-path tools/demo-partner/core-rpc/Cargo.toml
ILOV3U_API=https://<the api>/api DEMO_PARTNER_KEY=… DEMO_PARTNER_LINK=… \
  node tools/demo-partner/keep-alive.mjs         # Ctrl-C (or SIGTERM) stops it
```

It keeps everything in `DEMO_PARTNER_DIR` (`~/.ilov3u-mochi` by default, readable by its user only): `state.json` (its
sessions, what it answered) and each space's sealed store. If that folder is lost, its demo accounts stay open and hold their
places: delete them before it starts again.

## Secrets it needs (names only)

| where | name | what |
|---|---|---|
| mochi | `DEMO_PARTNER_KEY` | the key itself (32+ characters) |
| mochi | `DEMO_PARTNER_LINK` | the review link's secret path (24 to 100 letters, digits, `-`, `_`) |
| the API server | `DEMO_PARTNER_KEY_SHA256` | the key's SHA-256 (64 hex); unset = off |

Also, not secret: `ILOV3U_API`, `DEMO_PARTNER_PORT` (or `PORT`, default 8790), `DEMO_PARTNER_DIR`,
`DEMO_PARTNER_CORE` (the built `mochi-core`), and `DEMO_PARTNER_CLOSE`: `1` once the review is over. mochi then leaves every space,
deletes its accounts, makes no new ones, and says in its log and at `/health` (`left: 0`) when it can be switched off.

## Checking it

- `node --test scripts/test-mochi.mjs`: every row of the table, the lines, the tour, two at once, leaving, a restart, a server
  that's away, its own check, and the games by their real rules. No core, server or packages.
- `node --test scripts/test-demo-partner.mjs`: the server's two routes.
- `node tools/demo-partner/smoke.mjs`: headless, with the real core, against a throwaway local server.
- `ILOV3U_FLOW_MOCHI=1 npm run ios:flow`: a reviewer on a simulator from a fresh install (`scripts/ios-flow.mjs`).
  `ILOV3U_FLOW_MOCHI_FROM=N` and `ILOV3U_FLOW_MOCHI_TO=N` run only some rows; `ILOV3U_FLOW_MOCHI_439=1` runs a second set
  instead, `ILOV3U_FLOW_MOCHI_439_ROWS=81,83` only some of those.
