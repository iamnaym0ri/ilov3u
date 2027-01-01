// Everything a reviewer can do, what mochi does back, and how soon. One table for three uses: the README's (this file prints
// it: node tools/demo-partner/table.mjs), the review notes', and scripts/test-mochi.mjs, which goes through it row by row.
//
// A row: { key, where, does, back, soon, when?, … } and what the test needs:
//   send     the items as the app sends them, in order ({ kind, body, … }; `before`: sent and answered first)
//   doings   what the brain plans for the last of them, in order
//   comes    what lands in the space from mochi, by kind ("chat", "chat:card", "reaction"…), each at least once
//   game     instead: a game's id, played against the real rules
//   by       instead: the test that covers it, by name
const SOON = "2 to 7 seconds";
const TEN = "10 seconds after it says so";
const PLAY = "2 to 5 seconds a move";
const text = (words) => ({ kind: "chat", body: { type: "text", text: words } });
const image = (extra = {}, album = [{ type: "image", part: 0, width: 800, height: 600, mime: "image/jpeg" }]) => ({ kind: "chat", body: { type: "image", album, ...extra } });
const drawing = (extra) => image({ drawing: { v: 1, w: 1000, h: 1000, strokes: [[0, 0, 100, 1500, 50, 20, 30]], ...extra } }, [{ type: "image", part: 0, width: 1000, height: 1000, mime: "image/png" }]);
const secs = (now) => Math.floor(now / 1000);

export const ROWS = Object.freeze([
  // ---------- the chat ----------
  { key: "pair", where: "the link", does: "pairs with mochi", back: "one message: what mochi is, and five things to try. then its card, a feeling, two signals of its own, a letter, one sealed until tomorrow, three jar notes, a small shrine with a candle", soon: "2 to 4 seconds; all of it within half a minute", by: "the welcome" },
  { key: "text", where: "chat", does: "sends a message", back: "read receipt, typing, a ready-made line that fits (hello, love, goodnight, thanks, a sad day…)", soon: SOON, send: [text("what a lovely afternoon")], doings: ["read", "typing", "chat"], comes: ["read", "chat"] },
  { key: "real", where: "chat", does: "asks “are you real?”, in any words", back: "“no, i'm not a person: i'm a little script made for app review…”, every time", soon: SOON, send: [text("are you a real person?")], doings: ["read", "typing", "chat"], comes: ["chat"], says: /script|automated/ },
  { key: "question", where: "chat", does: "asks anything else", back: "that it can't know: it's a script with ready-made lines", soon: SOON, send: [text("which film should we watch tonight?")], doings: ["read", "typing", "chat"], comes: ["chat"], says: /script/ },
  { key: "serious", where: "chat", does: "writes about harming themselves", back: "that a script can't help, and to reach a real person or a helpline; never a cheerful line", soon: SOON, send: [text("i want to hurt myself")], doings: ["read", "typing", "chat"], comes: ["chat"], says: /helpline|emergency|someone/ },
  { key: "help", where: "chat", does: "says “help”", back: "a few more things to try", soon: SOON, send: [text("help")], doings: ["read", "typing", "chat"], comes: ["chat"] },
  { key: "say-draw", where: "chat", does: "says “draw”", back: "“lock your phone now”, then one of its three drawings on their lock screen", soon: TEN, send: [text("draw")], doings: ["read", "typing", "chat", "card+10"], comes: ["chat", "chat:card"], says: /lock your phone/ },
  { key: "say-signal", where: "chat", does: "says “signal”", back: "“lock your phone now”, then a signal to hold down and answer", soon: TEN, send: [text("send me a signal")], doings: ["read", "typing", "chat", "own+10"], comes: ["chat", "signal"], says: /lock your phone/ },
  { key: "say-widget", where: "chat", does: "says “widget”", back: "how to add “little signals”; a signal tapped there gets one back", soon: SOON, send: [text("widget")], doings: ["read", "typing", "chat"], comes: ["chat"], says: /home screen|widget/ },
  { key: "say-letter", where: "chat", does: "says “letter”", back: "a sealed letter in notes", soon: SOON, send: [text("a letter please")], doings: ["read", "typing", "chat", "letter"], comes: ["chat", "letter"] },
  { key: "edit", where: "chat", does: "edits a message", back: "a line that the new words came through", soon: SOON, before: [text("see you at seven")], send: [{ edit: { type: "text", text: "see you at eight" } }], doings: ["typing", "chat"], comes: ["chat"], says: /edit|new|change/ },
  { key: "unsend", where: "chat", does: "unsends a message", back: "a line that it's gone on both sides", soon: SOON, before: [text("oh no a typo")], send: [{ unsend: true }], doings: ["typing", "chat"], comes: ["chat"], says: /unsent|gone/ },
  { key: "react", where: "chat", does: "reacts to a message of mochi's", back: "the same reaction beside theirs", soon: SOON, send: [({ theirs }) => ({ kind: "reaction", body: { parent: theirs("chat"), reaction: "😂" } })], doings: ["react"], comes: ["reaction"] },
  { key: "photo", where: "chat", does: "sends photos", back: "read receipt, a heart, a line", soon: SOON, send: [image()], doings: ["read", "react", "typing", "chat"], comes: ["reaction", "chat"] },
  { key: "video", where: "chat", does: "sends a video", back: "read receipt, a heart, a line", soon: SOON, send: [image({}, [{ type: "video", part: 0, width: 720, height: 1280, mime: "video/mp4", duration: 4 }])], doings: ["read", "react", "typing", "chat"], comes: ["reaction", "chat"], says: /video|film/ },
  { key: "once", where: "chat", does: "sends a photo to view once", back: "opens it once (it then says opened) and a line", soon: SOON, send: [{ ...image(), viewOnce: true }], doings: ["read", "viewed", "typing", "chat"], comes: ["chat"] },
  { key: "voice", where: "chat", does: "sends a voice note", back: "a little hum made by a synthesizer, and a line", soon: SOON, send: [{ kind: "chat", body: { type: "voice", voice: { part: 0, duration: 2, peaks: [0.5, 1], mime: "audio/mp4" } } }], doings: ["read", "voice", "chat"], comes: ["chat:voice", "chat"] },
  { key: "sticker", where: "chat", does: "sends a sticker", back: "a heart, a line", soon: SOON, send: [{ kind: "chat", body: { type: "sticker", sticker: "cat" } }], doings: ["read", "react", "chat"], comes: ["reaction", "chat"] },
  { key: "gif", where: "chat", does: "sends a gif", back: "a line", soon: SOON, send: [{ kind: "chat", body: { type: "gif" } }], doings: ["read", "typing", "chat"], comes: ["chat"] },
  { key: "song", where: "chat", does: "sends a song", back: "a heart, a line", soon: SOON, send: [{ kind: "chat", body: { type: "song", song: { url: "https://example.com/a-song" } } }], doings: ["read", "react", "chat"], comes: ["reaction", "chat"] },
  { key: "love-note", where: "chat", does: "draws a love note", back: "a heart, a love note of its own that draws itself, a line", soon: SOON, send: [drawing({ paper: "cream" })], doings: ["read", "react", "loveNote", "chat"], comes: ["chat:drawing", "chat"] },
  { key: "emoji", where: "chat", does: "makes an emoji of their own", back: "a line that uses it straight away", soon: SOON, send: [{ kind: "media", body: { for: "emoji", name: "bun" } }], doings: ["typing", "chat"], comes: ["chat"], says: /:bun:/ },
  { key: "look", where: "chat", does: "changes how the chat looks", back: "it puts on the bubbles that go with that world, and a line", soon: SOON, send: [{ kind: "look", body: { theme: "ocean", sharedAt: 1, setAt: 1 } }], doings: ["bubbles", "chat"], comes: ["look", "chat"] },
  { key: "memory", where: "chat", does: "keeps a message in our memories", back: "a heart on it, a line, and once it keeps their first message too", soon: SOON, before: [text("a line worth keeping")], send: [({ mine }) => ({ kind: "memory", body: { parent: mine("chat") } })], doings: ["react", "keep", "chat"], comes: ["memory", "chat"] },
  // ---------- signals, the lock screen ----------
  { key: "signal", where: "chat", does: "sends a signal", back: "the same signal back, marked as the answer to theirs", soon: SOON, send: [{ kind: "signal", body: { signal: "hug" } }], doings: ["read", "signal"], comes: ["signal"] },
  { key: "signal-own", where: "chat", does: "sends a signal they designed", back: "the same one back, in its colour, with its sound", soon: SOON, send: [{ kind: "signal", body: { signal: "0a0a0a0a-0000-4000-8000-000000000001", name: "tea time", emoji: "🍵", sound: "water", colour: "#4cb87c" } }], doings: ["read", "signal"], comes: ["signal"] },
  { key: "signal-new", where: "chat", does: "designs a signal", back: "mochi is the first to send it", soon: SOON, send: [{ kind: "signal_kind", body: { name: "tea time", emoji: "🍵", sound: "water", colour: "#4cb87c", setAt: 1 } }], doings: ["signal"], comes: ["signal"] },
  { key: "signal-answer", where: "lock screen", does: "holds mochi's signal down and answers", back: "a heart on the answer, and no more (never a loop)", soon: SOON, before: [text("send me a signal")], wait: 22, send: [({ theirs }) => ({ kind: "signal", body: { signal: "kiss", answers: "x", answering: theirs("signal") } })], doings: ["react"], comes: ["reaction"] },
  { key: "card", where: "play, our sketchbook", does: "draws mochi a card", back: "a heart, “lock your phone now”, then one of its three drawings on their lock screen", soon: TEN, send: [drawing({ on: "lock", h: 2174 })], doings: ["react", "chat", "card+10"], comes: ["reaction", "chat", "chat:card"], says: /lock your phone|lock yours/ },
  { key: "wish", where: "play, our sketchbook", does: "asks for mochi's wallpaper", back: "a drawn wallpaper to draw on, and a line", soon: SOON, send: [{ kind: "screen_wish", body: { setAt: 1 } }], doings: ["wallpaper", "chat"], comes: ["screen", "chat"] },
  { key: "wallpaper", where: "play, our sketchbook", does: "gives mochi their wallpaper", back: "a line", soon: SOON, send: [{ kind: "screen", body: { which: "lock", width: 1179, height: 2556, wall: true, tone: "dark", setAt: 1 } }], doings: ["typing", "chat"], comes: ["chat"] },
  { key: "page", where: "play, our sketchbook", does: "keeps a page in the sketchbook", back: "a heart and a little note on it, and once a page of its own beside it", soon: SOON, send: [{ kind: "pin", body: { type: "drawing", photo: "media:0a0a0a0a-0000-4000-8000-000000000002", board: false, setAt: 1 } }], doings: ["react", "comment", "page"], comes: ["reaction", "comment", "pin"] },
  { key: "comment", where: "play, our sketchbook", does: "writes a little note on something of mochi's", back: "a line", soon: SOON, send: [({ theirs }) => ({ kind: "comment", body: { parent: theirs("pin"), text: "so cute" } })], doings: ["chat"], comes: ["chat"] },
  // ---------- notes ----------
  { key: "letter", where: "notes", does: "writes a letter", back: "opens it (its seal breaks on their side), a heart, a letter back on one of the new papers, a line", soon: SOON, send: [{ kind: "letter", body: { kind: "note", title: "for you", text: "hello" } }], doings: ["opened", "react", "letter", "chat"], comes: ["opened", "letter", "chat"] },
  { key: "letter-later", where: "notes", does: "writes a letter that opens later", back: "a line that it can't peek; when its time comes it opens it, with a heart and no words", soon: SOON, send: [{ kind: "letter", body: { kind: "note", title: "soon", text: "hello" }, inSeconds: 3600 }], doings: ["chat"], comes: ["chat"], then: { after: 3700, comes: ["opened", "reaction"], never: ["chat"] } },
  { key: "note", where: "notes", does: "leaves a little note", back: "opens it, a heart, a note back on one of the new papers, a line", soon: SOON, send: [{ kind: "note", body: { kind: "note", title: "", text: "hi" } }], doings: ["opened", "react", "note", "chat"], comes: ["opened", "note", "chat"] },
  { key: "jar", where: "notes", does: "fills the note jar", back: "one for their jar, a line", soon: SOON, send: [{ kind: "jar", body: { text: "a good thought" }, inSeconds: 30_000 }], doings: ["jar", "chat"], comes: ["jar", "chat"] },
  // ---------- us ----------
  { key: "feeling-good", where: "us", does: "says they feel good or so-so", back: "a line", soon: SOON, send: [{ kind: "mood", body: { day: "2026-12-29", mood: "lilac", energy: 2, feeling: "happy", battery: 6 } }], doings: ["typing", "chat"], comes: ["chat"] },
  { key: "feeling-low", where: "us", does: "says they feel low, tired, anxious…", back: "the comfort that goes with that feeling, as a signal, and a line", soon: SOON, send: [{ kind: "mood", body: { day: "2026-12-29", mood: "lilac", energy: 2, feeling: "sad", battery: 2 } }], doings: ["comfort", "chat"], comes: ["signal", "chat"] },
  { key: "road", where: "us", does: "puts a day of their own on the road", back: "a line, and once a day of its own: “mochi was switched on”", soon: SOON, send: [{ kind: "milestone", body: { title: "our first trip", date: "2026-05-01", charm: "star", setAt: 1 } }], doings: ["day", "chat"], comes: ["milestone", "chat"] },
  { key: "together", where: "us", does: "sets the day they got together", back: "a line; the counter on us shows it", soon: SOON, send: [{ kind: "together", body: { date: "2024-02-14", setAt: 1 } }], doings: ["typing", "chat"], comes: ["chat"] },
  { key: "countdown", where: "us", does: "sets the next time they meet", back: "a line; the countdown runs on us", soon: SOON, send: [{ kind: "meeting", body: { date: "2027-02-14", setAt: 1 } }], doings: ["typing", "chat"], comes: ["chat"] },
  { key: "title", where: "us", does: "names the page", back: "a line", soon: SOON, send: [{ kind: "us_title", body: { text: "bun and mochi", setAt: 1 } }], doings: ["typing", "chat"], comes: ["chat"] },
  { key: "distance", where: "us", does: "switches distance on", back: "its own on, at a made-up spot in the alps with made-up snow, and a line; the weather is renewed every two hours", soon: SOON, send: [{ kind: "distance", body: { on: true, setAt: 1 } }], doings: ["distance", "chat"], comes: ["distance", "chat"] },
  { key: "distance-off", where: "us", does: "switches distance off", back: "its own off too, a line", soon: SOON, before: [{ kind: "distance", body: { on: true, setAt: 1 } }], wait: 70, send: [{ kind: "distance", body: { on: false, setAt: 2 } }], doings: ["distanceOff", "chat"], comes: ["distance:off", "chat"] },
  { key: "profile", where: "us", does: "changes their card (picture, line, critter…)", back: "a line", soon: SOON, before: [{ kind: "profile", body: { name: "robin" } }], send: [{ kind: "profile", body: { name: "robin", line: "sleepy today" } }], doings: ["chat"], comes: ["chat"] },
  // ---------- the shrine ----------
  { key: "shrine", where: "shrine", does: "changes the shrine they keep for mochi", back: "a candle on theirs, the next time a flower, and a line", soon: SOON, send: [{ kind: "shrine_notice", body: { part: "bio", setAt: 1 } }], doings: ["candle", "chat"], comes: ["pin", "shrine_notice", "chat"] },
  { key: "coupon", where: "shrine", does: "tears off a love coupon of mochi's", back: "a line that it's used", soon: SOON, send: [{ kind: "shrine_notice", body: { part: "pin", action: "used", type: "coupon", setAt: 1 } }], doings: ["typing", "chat"], comes: ["chat"], says: /coupon/ },
  // ---------- play ----------
  { key: "four", where: "play", does: "plays four in a row", back: "its move, a real one: it wins if you let it", soon: PLAY, game: "four-in-a-row" },
  { key: "boats", where: "play", does: "plays paper boats", back: "sets its boats, then shoots back", soon: PLAY, game: "paper-boats" },
  { key: "hush", where: "play", does: "plays hush, live", back: "stays in the game, holds ready, lays its cards in its own time", soon: "live", game: "hush" },
  { key: "middle", where: "play", does: "plays meet in the middle", back: "its word each round, near the last two, until you meet", soon: PLAY, game: "meet-in-the-middle" },
  { key: "between", where: "play", does: "plays somewhere between", back: "a clue made of the card's own words, and guesses where yours points", soon: PLAY, game: "somewhere-between" },
  { key: "whisper", where: "play", does: "plays whisper grid", back: "whispers a word two of its cards share, and plants two for yours", soon: PLAY, game: "whisper-grid" },
  { key: "monsters", where: "play", does: "plays folded monsters", back: "draws its part from where your lines end, and names the creature", soon: PLAY, game: "folded-monsters" },
  { key: "garden", where: "play", does: "plays letter garden", back: "plays its own round with a handful of short words", soon: PLAY, game: "letter-garden" },
  { key: "doodle", where: "play", does: "sends a doodle to guess", back: "guesses twice from the letters, passes, and starts one back: half a word, written out", soon: PLAY, game: "doodle-post" },
  { key: "teacups", where: "play", does: "hides the charm in teacup shuffle", back: "watches, picks a cup, and hides one for you", soon: PLAY, game: "teacup-shuffle" },
  { key: "fortune", where: "play", does: "sends a fortune, a bouquet or an outfit", back: "opens it and sends one back", soon: PLAY, game: "fortune-send" },
  { key: "made", where: "play", does: "sends a photo puzzle, a mixed colour or a quiz", back: "solves, mixes or answers it", soon: PLAY, game: "colour-club" },
  { key: "live", where: "play", does: "starts one in common, live", back: "says that it needs a real person, and opens four in a row instead", soon: PLAY, game: "one-in-common" },
  // ---------- leaving ----------
  { key: "report", where: "chat", does: "reports a message of mochi's", back: "nothing from mochi: the report goes to our moderation, as any does, and mochi goes on answering", soon: "—", by: "reporting changes nothing" },
  { key: "leave", where: "us, settings", does: "leaves, blocks mochi, or deletes their account", back: "says nothing; its account for them is deleted within a minute with all it kept, and the link gives a new mochi", soon: "within a minute", by: "leaving, blocking and deleting" },
  { key: "quiet", where: "anywhere", does: "does nothing", back: "nothing: mochi never writes first after its first message", soon: "—", by: "silence" },
  // ---------- round 7, when the features are out ----------
  { key: "pet", where: "home", when: "when the feature is out", does: "adopts a pet", back: "strokes it, and a line", soon: SOON, send: [{ kind: "pet", body: { species: "cat", breed: "calico", name: "miso", collar: "blue", setAt: 1 } }], doings: ["care", "chat"], comes: ["pet_care", "chat"] },
  { key: "pet-care", where: "home", when: "when the feature is out", does: "feeds, waters, strokes or plays with the pet, or calls it home", back: "one small act of care back (called: it calls too)", soon: SOON, before: [{ kind: "pet", body: { species: "cat", breed: "calico", name: "miso", collar: "blue", setAt: 1 } }], send: [({ mine, now }) => ({ kind: "pet_care", body: { pet: mine("pet"), fed: secs(now), setAt: secs(now) } })], doings: ["care"], comes: ["pet_care"] },
  { key: "question-of-the-day", where: "home", when: "when the feature is out", does: "answers the question of the day", back: "its own ready-made answer to the same question, so both open", soon: SOON, send: [{ kind: "day_answer", body: { day: "2026-12-29", question: "q-012", text: "the sea", setAt: 1 } }], doings: ["dayAnswer"], comes: ["day_answer"] },
  { key: "question-cards", where: "play", when: "when the feature is out", does: "answers a card of the question game", back: "its own ready-made answer to the same card, so both open", soon: SOON, send: [{ kind: "ask", body: { question: "ml-0012", pick: "i", setAt: 1 } }], doings: ["askAnswer"], comes: ["ask"] },
  { key: "streak-fix", where: "home", when: "when the feature is out", does: "mends the streak", back: "a line", soon: SOON, send: [{ kind: "streak_fix", body: { days: ["2026-12-28"], setAt: 1 } }], doings: ["chat"], comes: ["chat"] },
]);

/** The README's table. */
export function markdown() {
  const cell = (words) => String(words).replaceAll("|", "\\|");
  return ["| where | the reviewer… | mochi… | how soon |", "|---|---|---|---|", ...ROWS.map((row) => `| ${cell(row.where)} | ${cell(row.does)}${row.when ? ` (**${row.when}**)` : ""} | ${cell(row.back)} | ${cell(row.soon)} |`)].join("\n");
}
if (process.argv[1]?.replaceAll("\\", "/").endsWith("demo-partner/table.mjs")) console.log(markdown());
