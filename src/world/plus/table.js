// Free and plus, all of it: what the paywall shows side by side (Table.jsx). The owner's table in words is owner/FREE-AND-PLUS.md. No
// number is typed here that the app keeps somewhere: each one is counted from the list the chooser itself shows, so this can't say
// something that isn't true any more (scripts/test-plus-table.mjs). Loaded only behind PLUS_ON.
import { EMOJI_FREE, EMOJI_PLUS, FREE_LIMITS, FREE_MENDS, GAME_LIMITS, SHRINE_LIMITS, SIGNAL_LIMITS, STORAGE_LIMITS } from "../../../shared/limits.js";
import { LETTER_FONTS, LETTER_STICKERS, NOTE_FONTS, NOTE_PAPERS, NOTE_STICKERS, PAPERS, SEALS } from "../../../shared/letters.js";
import { ANIMATIONS, BACKGROUNDS, CANDLES, COLOURS, EFFECTS, FONTS, FRAMES, NAME_LINES, OFFERINGS } from "../../../shared/shrine.js";
import { BUBBLES, BACKGROUNDS as CHAT_PLACES, CHAT_FONTS, SOUNDS, THEMES, TYPING, worldOf } from "../chat/theme/list.js";
import { COUNTS } from "../me/us/counts/list.js";
import { CRITTERS, FREE_CRITTERS } from "../me/us/critters.jsx";
import { RING_ITEMS } from "../me/us/rings/list.js";
import { SCENES } from "../me/us/scenes/list.js";

/** In the table: a heart (they have it), nothing, or words. */
const YES = true, NO = false;
const ALL = "no limit";
const gb = (bytes) => `${Math.round(bytes / 1024 ** 3)} GB`;
/** A list with its free ones marked: [what it's called, how many are free, how many there are]. ("no sound" and the like aren't counted: nobody sells those.) */
const of = (what, list, none = []) => {
  const all = list.filter((one) => !none.includes(one.key));
  return [what, all.filter((one) => one.free).length || NO, all.length];
};
const many = (groups) => groups.reduce((n, group) => n + group.items.length, 0);
const stickers = [...LETTER_STICKERS, ...NOTE_STICKERS];

/** The question game: proposed by the round that made it, the owner decides (ROUND-15). Nothing counts cards yet: `shown` only together with that. */
export const PROPOSED = Object.freeze({ shown: true, cardsADay: 10 });

/** What plus adds to, part by part: rows of [what, free, plus]. `proposal`: not decided yet. `soon`: not in the app yet, so never shown. */
export const PARTS = Object.freeze([
  {
    key: "signals",
    name: "signals",
    rows: [
      ["thinking of you, hug, night, eat", YES, YES],
      ["sending the same one back", YES, YES],
      ["love you, kiss, miss you", NO, YES],
      ["signals you design yourselves", NO, `${SIGNAL_LIMITS.paid} each`],
      ["any answer, right from the notification", NO, YES],
    ],
  },
  {
    key: "mail",
    name: "letters and notes",
    rows: [
      ["how many you write", ALL, ALL],
      of("letter papers", PAPERS),
      of("wax seals", SEALS),
      of("handwritings", LETTER_FONTS),
      of("little notes, each its own", NOTE_PAPERS),
      of("handwritings on them", NOTE_FONTS),
      ["stickers to put on", many(stickers.filter((group) => group.free)), many(stickers)],
      ["letters waiting for their day", FREE_LIMITS.lockedLetters, ALL],
      ["“open when” letters", FREE_LIMITS.openWhen, ALL],
      ["notes in your person’s jar", FREE_LIMITS.jarNotes, ALL],
    ],
  },
  {
    key: "shrine",
    name: "the shrine",
    rows: [
      ["things on the board", SHRINE_LIMITS.pins, SHRINE_LIMITS.paidPins],
      of("frames", FRAMES),
      of("places behind it", BACKGROUNDS, ["custom"]),
      ["your own photo or film behind it", NO, YES],
      of("fonts for their name", FONTS),
      of("what the letters are made of", EFFECTS),
      of("colours", COLOURS),
      ["lines under the name", NAME_LINES.length - 1, NAME_LINES.length - 1], // ("no line" isn't one)
      of("what drifts through the air", ANIMATIONS, ["none", "still"]),
      ["songs", SHRINE_LIMITS.songs, "a playlist"],
      ["candles to light", `${SHRINE_LIMITS.candlesPerDay} a day`, ALL],
      of("kinds of candle", CANDLES),
      of("gifts to leave", OFFERINGS),
    ],
  },
  {
    key: "chat",
    name: "how your chat looks",
    rows: [
      of("themes", THEMES),
      ["of them whole worlds", NO, THEMES.filter((one) => worldOf(one.key)).length],
      of("bubbles", BUBBLES),
      of("patterns behind it", CHAT_PLACES, ["plain"]),
      ["your own photo behind it", NO, YES],
      ["colours you mix yourselves", NO, YES],
      of("fonts", CHAT_FONTS),
      of("typing dots", TYPING),
      of("sounds", SOUNDS, ["none"]),
    ],
  },
  {
    key: "us",
    name: "how the two of you look",
    rows: [
      ["little ones to be", FREE_CRITTERS.length, CRITTERS.length],
      of("rings around your photos", RING_ITEMS),
      of("scenes", SCENES),
      of("countdowns", COUNTS),
      of("fonts for your names", FONTS),
      of("what those are made of", EFFECTS),
    ],
  },
  {
    key: "widgets",
    name: "widgets",
    rows: [
      ["all three of them", YES, YES],
      ["the free signals on them", YES, YES],
      ["love you, kiss, miss you, your own", NO, YES],
    ],
  },
  {
    key: "play",
    name: "play",
    rows: [
      ["every game, whole", YES, YES],
      ["games with an extra way to play", NO, Object.keys(GAME_LIMITS.modes).length],
      ["what you played before", `${GAME_LIMITS.historyDays} days`, "all of it"],
      { proposal: true, row: ["question cards: all the decks", YES, YES] },
      { proposal: true, row: ["new question cards", `${PROPOSED.cardsADay} a day`, ALL] },
      { proposal: true, soon: true, row: ["question cards with pictures", NO, YES] },
    ],
  },
  { key: "emoji", name: "emoji you draw", rows: [["your own, for the two of you", EMOJI_FREE, EMOJI_PLUS]] },
  { key: "room", name: "room", rows: [["for your photos and videos, together", gb(STORAGE_LIMITS.free), gb(STORAGE_LIMITS.paid)]] },
]);
/** The rows that are shown, as plain [what, free, plus]. */
export const rowsIn = (part) => part.rows.filter((one) => !one.soon && (PROPOSED.shown || !one.proposal)).map((one) => one.row ?? one);

/** Free for everybody and for good: no second column, because there's nothing to add. */
export const FOR_GOOD = Object.freeze([
  { key: "talk", what: "chat, reactions, photos, videos, view-once, voice notes, GIFs", more: "no limit on messages" },
  { key: "draw", what: "drawing on their lock screen" },
  { key: "road", what: "your road, both clocks, the weather, how far it is, countdown, feelings, streak, your own days" },
  { key: "pet", what: "your pet, all of it: every breed, feeding, playing, coming home", more: "caring for it never costs money" },
  { key: "ask", what: "the daily question, the thumb kiss" },
  { key: "safe", what: "privacy, encryption, block, report, delete", more: "never sold" },
]);

/** Neither free without end nor part of plus. */
export const MENDING = Object.freeze({ what: "mending a broken streak", more: `${FREE_MENDS} free ones for the two of you. after that it’s bought one at a time, with plus too` });

export const PROMISES = Object.freeze(["one of you pays, both of you have it.", "nothing you made disappears when plus ends.", "what your person sends always shows, whole."]);
