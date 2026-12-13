# Phase 7: the games

## 7a: the games' platform and the two-player games

Request #176 (MIGRATION-MAP §3 and §6's game rows; decisions E11, M2, M3, M7 and M8). Every game is
free. The server referees the two-player games and keeps their boards. What anyone types or draws
is sealed on their phone, and the moves point to it. ENCRYPTION.md §7, "Games", lists what the
server sees for each kind of game.

### The games on the platform

- **Solo (28)**, each with an entry in `shared/games/catalogue.js`: its tags, the few fields a
  finished game reports, each field's range, its best and its stickers.
  - artsy: bouquet, colour by number, kaleidoscope, palette party, paper doll
  - brain: charm grid, herb sequence, lantern puzzle, memory drawer, odd jar, picture stitch,
    secret word, shy shade, three in a row
  - dexterity: boop the cats, mochi tower, petal catch, rhythm tap
  - luck: capsule, cards, cups, fortune, lanterns
  - pastime: charm drop, charm merge, herb match, us in pieces (slide-us), spot the difference
- **Two-player (10)**, refereed by `shared/duo/<game>.js`: four in a row, letter garden, paper
  boats, one in common, doodle post, folded monsters, somewhere between, whisper grid, hush, meet
  in the middle.
- **Gone:** crane flight (decision 2: a Flappy Bird clone). Its folder, its notice row and its
  tests are removed; its sticker file moved to the dexterity shelf.

### Matches

- **One live match per game per space.** A unique index enforces it. A second start, from either
  phone, gets the live match back (`existing: true`), including when two starts race on real
  PostgreSQL.
- **Clocks.** Any move restarts both clocks:
  - **Day 3 with no move:** the person whose move it is gets one "your move".
  - **Day 7 with no move:** the match expires (`sweepMatches`, part of the hourly sweep).
  - An expired match, or one nobody moved in (abandoned), counts for nothing and earns nothing.
- **Pushes.** Every push about a match says only "your move" (title `ilov3u`). The rules' content
  pushes and the end-of-match push are gone.
- **"Here".** Live games keep using the heartbeat (`POST /me/duo/here`). The "here" event goes over
  the space's one live channel.

### Refereeing and sealed parts

- **The server checks every move against the game's rules and keeps the board.**
- **Typed and drawn parts are sealed `play` items** (ENCRYPTION.md §3): doodles, the monsters' parts
  and names, clues, own cards and words. A move names the item by id. The server checks that the
  item is the mover's own, not deleted and not view-once, and keeps only the id
  (`checkSealedParts`).
  - The phone side is `src/lib/gameSeal.js` and `together/sealedParts.js`.
- **No live ink.** The live signals are numbers and seats only.
- **Meet in the middle compares tags.** It compares HMAC tags under a match key, which is itself a
  sealed `key` item.
- **The secret word:**
  - The partner sets it; the setter's words stay on the setter's phone.
  - Each guess goes as tags per place and per letter count. The server answers with the colours.
  - The answer never reaches the guesser's phone, even after a loss.
  - There's no tin of fallback words: a day nobody set has no puzzle.
- **Pictures in game data.** Pictures in any game's data are bundled assets or sealed media. A start
  or a move that holds any other address is refused (`holdsAddress`).

### Progress, rewards, popularity

- **`game_progress(space_id, user_id, game, data)`** replaces the `kv` rows. It holds finished
  counts, bests per space and the values a reward counts. Updates use a revision compare-and-swap.
- **Solo results.** A finished solo game sends `POST /me/games/:game/finish { result }`:
  - Only the catalogue's fields, each within its range. Anything else gets a 400.
  - A best is kept only from a result inside the range.
- **Stickers come from the server**, from a finished game or a finished match. No route takes a
  sticker id (`POST /me/stickers` answers 404).
  - Rhythm tap's "all three songs" now needs 70 per cent on each, checked on the server.
  - Fortune's stickers are given by the server too.
- **`game_stats(game, plays, week)`** has no space id. A finished match adds one play. A solo game
  adds at most one per person every 15 seconds.
  - The hub shows a "more like …" row after a game closes: games sharing a tag, the most played
    first (`similarGames`, `GET /me/games/popular`).
- **Games and wins on the stats screen** are counted on the phone (`together/gameTotals.js`) from
  each finished match's outcome (`GET /me/duo/results`). The server sends the game, when it ended
  and who won, never the board.
- **Free (M3).** Extra modes, skins and history past 30 days are counted in `shared/limits.js`
  (`GAME_LIMITS`, `countGame`), never gated. The extra modes are the little pond, the 5×5 garden
  and one in common's trial.

### Legacy

- **Migration `0006_games`:**
  - deletes the `duo:*`, `games-luck:*`, `play:played:*` and secret word `kv` rows;
  - adds `game_progress` and `game_stats`, with RLS;
  - adds `duo_matches.expires_at` and `reminded_at`.
- **These routes answer 404:** `GET /me/play`, `POST /me/play/played`, `POST /me/stickers`,
  `POST /me/games/luck/best` and the secret word's `PUT /play`.

### Tests

New or rewritten:
- `test-duo-matches.mjs` (6)
- `test-games-catalogue.mjs` (7)
- `test-play.mjs` (9)
- `test-games-brain.mjs` (18): a property test that tag feedback equals the plain scoring.
- `test-games-luck.mjs` (13)
- doodle post (16)
- folded monsters (11)
- `scripts/pg/test-games-race.mjs` (2)
- the core's e2e (2):
  - a whole somewhere-between match with sealed clues, plus a sealed doodle;
  - four in a row's refusals, then day 3 and day 7 on a fake clock.

Results at head are in the handoff. The two-simulator run (`ILOV3U_FLOW_GAMES=1 npm run ios:flow`)
covers:
- **55:** four in a row to the end;
- **56:** a doodle round;
- **57:** hush with both here, level 1 cleared;
- **58:** the turn pushes.

### Unresolved

- **`release/1.0` (6d) still has the old games:** crane flight, the copycat designs, the secret
  word's tin and duo pushes with words in them. Whatever ships from it ships those.
- **Still plain:**
  - the quizzes' questions and answers (`/me/quizzes`);
  - the captions under "us, in pieces" photos (the photos themselves are sealed media).
  - Both move to sealed items in 7b (done).
- **Rewards now arrive when a game ends.** Mid-game milestones (cards' streaks, cups' rounds) come
  with the result.
- **A lost secret word is never revealed** to the guesser. That is by design (the answer never
  reaches their phone). The setter can tell them.
- **The core's stats `games` field** stays at zero. Matches aren't items, and the widget doesn't
  show games.
- **Whisper grid's clash check** (a clue that is a word on the board) runs on the phones. The
  server can't read the clue.

## 7b: made for each other, and two redesigns

Request #218 (decisions E11, M2, M3). One partner makes something, the other receives it and opens
or plays it, then both see how it went. Everything made is a sealed `play` item on the maker's
phone; the match only points to it. The server keeps what it needs to referee and to grant the
reward, and nothing typed, drawn or photographed. ENCRYPTION.md §7, "Games", has the table.

### The made games

Each is a rules module in `shared/duo/` built on `gift.js`: the starter is the maker, the other one
the receiver, and only the receiver moves. `madeView` hides `state.private` until the end. The
screens share `together/games/_made/` (the maker's frame, the wrapped gift, "sent ♡").

| Game | What's made (sealed part) | What the server sees and keeps |
| --- | --- | --- |
| a bouquet for you (`bouquet-gift`) | the bouquet maker's bouquet and its note (`bouquet`) | the item's id; when it was opened |
| dress them up (`doll-gift`) | the dress-up's look, backdrop and name (`outfit`) | the item's id; when it was opened |
| a fortune for you (`fortune-send`) | a written fortune, or the fortune tin's slip (`fortune`) | the item's id; when it was opened |
| colour club (`colour-club`) | the colour's name (`colour`) | the recipe (drops of six paints), its colour, each try's drops and score |
| us, in pieces (`us-in-pieces`) | a photo (sealed media, `media:<id>`) and its caption (`photo`) | the size, the order the tiles were dealt in, the slides that put them back |
| teacup shuffle (`teacup-shuffle`) | nothing typed | the cup and the swaps (numbers); the receiver's phone gets the swaps only when they ask to watch |
| quizzes (`quizzes`) | the questions and choices with the round's key (`quiz`); each person's picks (`answers`) | how many questions and choices; HMAC tags of the maker's picks until they're compared, then only matched or not |

- **The solo games give what they made:** the bouquet maker's "give it to …", the dress-up's "dress
  … up in it" and the fortune tin's "send this one to …" seal it and start the match from their own
  screens.
- **Us, in pieces** is cut on the phones. The server deals only the tiles' order, and replays the
  receiver's slides to check that the board ends solved. The solo slide puzzle keeps drawn pictures
  only; "send a photo puzzle ♡" opens the made game.
- **Quizzes compare tags.** Beside each set of picks the phone sends HMAC-SHA-256 of `q<n>:<choice>`
  under the round's key, which rides inside the sealed quiz. The server learns which answers
  matched, never what anyone picked or what it said. Each person's answers item shows to the other
  at the end.
- **Colour club** scores a try by the distance between the two mixed colours (ΔE in Lab, 100 at a
  perfect match). Three tries; 96 or more ends it at once; 80 or more counts as a win.
- **Teacup shuffle:** 3 cups, 3 to 12 swaps, three paces. The gentle pace is free; the brisk and
  quick paces are counted as extras in `shared/limits.js`, never gated. The same goes for us, in
  pieces' 5×5.

### Matches, pushes, rewards

- **As in 7a:** one live match per game; a nudge on day 3; expiry on day 7. A made thing nobody
  opened has no move in it, so it ends as abandoned and earns nothing.
- **Pushes:** a made game's start tells the receiver only "something new ♡" (`MADE_PUSH`); a move
  in any other game says only "your move". The home card shows "something new from … ♡" for a made
  game that's waiting.
- **Rewards** come from the server, from finished matches only. There's one sticker per made game,
  for both of them, from our own sticker set.
- **Art** is bundled and our own: the gift box, the fortune cookie, the cups, the pot and the bee.

### The secret word, ours

- **Lengths:** the partner sets a word of any length from 4 to 7 letters, sealed as before (its key
  in a `key` item, the server only tags). The guesser gets four more tries than the word has letters
  (8 to 11).
- **Feedback: a plant per guess.** The guess is answered with a little plant beside it:
  - a **flower** for each letter in its right place;
  - a **seed** for each letter that's in the word somewhere else.
  These are counted for the whole guess and never shown letter by letter. No letter is coloured,
  and neither is the keyboard.
- **The bee.** Each guess that has a right-place letter the bee hasn't shown yet lets the bee settle
  on one of them (the leftmost new one). That place is pinned above the garden. So the guesser
  learns at most one place per guess, and the rest is deduction from the counts.
- **No grid, no on-screen keyboard.** Guesses are lines in a garden list, typed in a plain text
  field. The guess list is the shared word list (4 to 7 letters of it). The old 5-letter dictionary
  is gone.
- **The server** works out each plant from tags (`shared/games/secretWord.js` `plant`). It keeps
  only the counts and the bee's place, never a letter. The "found it in three tries or fewer"
  sticker replaces the old "two tries" one.

### Whisper grid, ours

- **The garden:** 24 nouns on a 4×6 board.
- **Each key:** 3 pairs of cards that belong together, and 2 weeds. The two keys never share a
  card: 12 pair cards and 4 weeds between them, and 8 plain cards.
- **A turn:**
  - **The whisper:** one word for one of the whisperer's own pairs, with no number. A whisper always
    means two cards.
  - **The plant:** the other partner picks two cards at once.
    - Both cards of one pair: the pair **blooms**.
    - Otherwise the planter hears only how many of the two were halves of the whisperer's pairs (0,
      1 or 2), never which.
  - A weed costs an extra drop of dew and is pulled.
  - Then the roles swap, unless the next whisperer has no pairs left.
- **The clock and the end:** every whisper takes a drop of dew, out of 12. All six pairs in bloom
  wins, and the score is the dew left. There is no instant loss.

**How it differs from Codenames Duet:**

| | Codenames Duet | Whisper grid |
| --- | --- | --- |
| board | 25 cards on 5×5 | 24 cards on 4×6 |
| keys | each sees 9 agents and 3 assassins; the two keys overlap | each holds 3 pairs and 2 weeds; the keys never share a card |
| clue | a word and a number | one word, no number; it always means one pair |
| guessing | one card at a time, each revealed, as many as you dare | two cards at once, judged as a pair; a miss tells only how many halves |
| losing | an assassin ends the game at once | a weed costs dew; the game ends only when the dew runs out |
| winning | find all 15 agents within 9 turns | grow all 6 pairs before the 12 drops of dew are gone; the score is the dew left |

### Legacy

- **Migration `0007_made_games`** deletes, in every space:
  - the plain quizzes (`kv` rows `quiz:*`);
  - the slide puzzle's photo list (setting `games.pastime.slidePhotos`);
  - the secret word's old plays (they held five-letter colours);
  - the old whisper grid matches (5×5 boards).
- **These answer 404:** `/me/quizzes`, `/me/games/pastime/*`. The stock photo hosts are gone from
  `shared/contentPolicy.js`.

### Tests

- `test-duo-made.mjs` (7): the rules of each made game, the parts the core may seal, the limits,
  and the server end to end for each game. It checks:
  - one "something new ♡" push;
  - stickers only after the end;
  - an unopened gift abandoned with nothing earned;
  - no words in the tables;
  - one live match per game.
- `test-duo-whisper-grid.mjs` (11): the deal, the keys, plants, halves, weeds, the dew, the win and
  the views.
- `test-games-brain.mjs`: the secret word's plants and bee (plain and from tags, a property test at
  every length), words of 7 and 4 letters through the API, and the screen (no colour tiles, no
  grid, no keyboard colours).
- `test-games-pastime-route.mjs` (2): the gone routes and migration 0007.
- The core's e2e (2), through the real core and server:
  - each made game from one phone to the other, with a real sealed photo for us, in pieces, and
    HMAC tags checked against Node's;
  - a six-letter secret word, and a whisper grid match to the end.
- The two-simulator run (`ILOV3U_FLOW_GAMES=1 npm run ios:flow`; `ILOV3U_FLOW_GAMES=7b` skips 7a's
  55–57) adds:
  - **59:** a bouquet made and opened;
  - **60:** a quiz round;
  - **61:** us, in pieces with a photo;
  - **62:** a secret word to the end;
  - **63:** a whisper grid match;
  - **64:** the made pushes: only "something new ♡", with no words.

### Unresolved

- **`release/1.0` still has the old games** (as in 7a): the plain quizzes, the 5-letter secret word
  and the 5×5 whisper grid.
- **Decided in the 7b review (lists/66), done in 2k/2l:**
  - **U5:** a game's push opens `/world/play?match=<id>` only. The phone asks
    `GET /me/duo/matches/:id` which game that is once the app is open (7a's "your move" too). A test
    checks that no field of any push names a game.
  - **U3:** a made thing (bouquet, paper doll, fortune, colour club, us in pieces, teacups, quiz)
    never expires. It waits in "for you" until it's opened. The day-3 nudge stays, and the reward
    comes on opening. Its maker can take it back while it's unopened ("take it back" in the menu;
    `withdrawn`, counted for nothing). The day-7 expiry (M8) is for two-player matches only.
  - **U4:** a changed client could read a sealed part its phone holds early (the teacups' swaps when
    they ask to watch). Accepted: partners trust each other's clients (ENCRYPTION.md section 1).
  - **U2:** quizzes stay text-only for v1, and there will never be a stock picker (licensing).
    **A later idea:** photo questions from your own library, as sealed E2E media.
  - **U1:** the unused `QUIZ` notification category is gone (apns.js, Notifications.swift).
  - **U6:** the leak check's dSYM entries match by name shape (the Rust core's are v0-mangled names
    only), a moved count is a warning, and code-signature digests aren't scanned.
  - **U7:** the bouquet picture has 20 points of room each side (logic.js `VIEW`). The papers turned
    about the tie reach x −17 and 314, past the old 0–300 edge.
  - **U8:** the UI tests' still mode (`--ui-test-still`, src/lib/still.js) and the "scene settled"
    flag; XCTest's idle wait is off in still runs.

## The rest of phase 7: the plan

These games become two-player in three groups. Each group uses the 7a platform: a rules module in
`shared/duo/`, the server as referee, and sealed parts for anything typed, drawn or photographed.

### 7b: made for each other (sent, sealed, async): done, above

- **Bouquet maker:** make a bouquet for your partner; it arrives as a gift card (a sealed `play`
  part).
- **Paper doll:** dress your partner's doll and send the look.
- **Colour club:** one mixes a colour, the other matches it by eye. The server keeps the target
  and scores the match.
- **Us, in pieces:** send a photo as a slide puzzle. The photo is sealed media and the caption moves
  into the sealed item, which ends the plain captions.
- **Fortune slip:** "send this one to your partner".
- **Teacup shuffle:** one sets the shuffle (kept secret by the server), the other follows it.
- **Quizzes:** questions and answers become sealed items, which ends the plain quizzes.

### 7c: taking turns (async, a board on the server)

- **Herb sequence:** take turns adding one note to a shared sequence.
- **Memory drawer:** classic pairs, taking turns. The server holds the hidden layout.
- **Charm ladder (charm merge):** one board, alternate moves to the crown together.
- **Mochi tower:** one tower together, taking turns. The physics becomes a deterministic shared
  module, so the server can referee each drop.
- **Lilac cards:** a higher-or-lower streak duel. The server holds the deck.
- **Three in a row:** becomes four in a row's quick mode (3×3).

### 7d: live together (both here, one live channel)

- **Odd jar:** the same puzzle as a live race, best of five.
- **Shy shade:** the same swatches as a live race.
- **Boop the cats:** the same field, live; most boops wins. The server seeds the field and checks
  each boop's timing.
- **Rhythm tap:** each taps one lane of the same song.
- **Look twice (spot the difference):** each sees one picture; tap a difference together.
- **Charm drop:** clears send a charm to the partner's jar. This comes after its new core (below).

These stay solo: colour by number, kaleidoscope, charm grid, lantern puzzle, picture stitch, petal
catch, capsule, wishing lanterns and herb match.

### Redesigns (decision 2), alongside the groups

These five are high copycat risk:
- **Secret word:** no green and yellow squares, any length from 4 to 7 letters, our own reveal. The
  tag scheme already works for any length. Done in 7b.
- **Charm drop:** a new core. Charms of 1 to 3 cells in a round jar, clearing by colour groups, no
  10×20 well and no tetrominoes.
- **Whisper grid:** a 4×6 garden, with different counts and turn limits. Done in 7b.
- **One in common:** order 5 (31 cards, 6 pictures), our own art, no round cards.
- **Somewhere between:** a path between two places instead of a half-dial, with our own scoring.

These are medium risk and get their own look and goals: doodle post (word bank and scoring), hush
(theme, hearts, levels), charm ladder, herb match and mochi tower.
