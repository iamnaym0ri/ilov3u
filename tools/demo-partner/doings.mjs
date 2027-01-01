// mochi's hands: how each doing the brain plans (brain.mjs) is carried out. Everything here is an ordinary item in the form
// the app itself sends, through ilov3u's own core. Every word is a ready-made one, and says so where it could be mistaken.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { NAME, askAnswerFor, dayAnswerFor, line } from "./brain.mjs";
import { comfortSignal } from "../../shared/feelings.js";
import { letterBody } from "../../shared/letters.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const assetPath = (name) => path.join(HERE, "assets", name);
/** mochi's own three drawings and its love note, as strokes (make-drawings.mjs). */
export const DRAWINGS = JSON.parse(readFileSync(path.join(HERE, "drawings.json"), "utf8"));
export const CARDS = Object.freeze(Object.keys(DRAWINGS.cards));

const HUM_SECONDS = 2.4;
/** A made-up spot in the mountains, never anyone's, and made-up weather over it. */
const SPOT = Object.freeze({ lat: 46.55, lon: 7.98 });
const SKY = Object.freeze({ sky: "snow", wind: 1, temp: -2 });
const seconds = (ms) => Math.floor(ms / 1000);
export const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);

/** Two signals of mochi's own; the reviewer finds them in the picker too. */
export const OWN_SIGNALS = Object.freeze([
  Object.freeze({ name: "beep boop", emoji: "🤖", sound: "thinking", colour: "#4fa3ea" }),
  Object.freeze({ name: "tiny wave", emoji: "👋", sound: "morning", colour: "#f0649a" }),
]);

const sticker = (key, x, y, size, turn) => ({ key, x, y, size, turn });
/** Letters and notes on the newer papers (`look: 2`: laid out the same on every phone), each a different one. */
export const LETTERS = Object.freeze([
  { title: "a letter back", text: "thank you for your letter.\n\ni'm a script, so this answer was written before yours. but the paper is real enough, and so is the seal you just broke.\n\nwrite another one if you like: a different one comes back.", paper: "meadow", seal: "clover", font: "storybook", stickers: [sticker("daisy", 0.84, 0.16, 0.2, 12)] },
  { title: "ready-made, with care", text: "this is letter number two of four.\n\nletters travel sealed: not even the server that carries them can read them. only the two of you can. well, today: you and a small script.", paper: "airmail", seal: "birds", font: "letterpen", stickers: [sticker("postmark", 0.8, 0.14, 0.24, -8)] },
  { title: "from under the stars", text: "if you look closely, this paper has a night sky on it.\n\ntry one yourself: pick a paper, a seal and a pressed flower, and choose the day it opens.", paper: "starry", seal: "star", font: "poem", stickers: [sticker("gold-stars", 0.82, 0.18, 0.2, 0)] },
  { title: "the short one", text: "four letters is all this script knows, and this is the last of them.\n\nafter this one they start again. thank you for reading them all.", paper: "fern", seal: "bee", font: "garden", stickers: [sticker("ginkgo", 0.84, 0.16, 0.18, 18)] },
]);
export const NOTES = Object.freeze([
  { title: "a little note", text: "ready-made, but only for you ♡", paper: "cat", colour: "cream", font: "doodle", stickers: [sticker("cat-loaf", 0.78, 0.74, 0.24, -6)] },
  { title: "beep boop", text: "that's script for hello ♡", paper: "pixel", colour: "butter", font: "arcade", stickers: [sticker("sparkles", 0.8, 0.2, 0.2, 10)] },
  { title: "one snack", text: "a strawberry, drawn. it's the only kind i have ♡", paper: "picnic", colour: "cream", font: "marker", stickers: [sticker("strawberry", 0.76, 0.72, 0.26, 8)] },
  { title: "for your pocket", text: "keep this one: you make things softer ♡", paper: "cloud", colour: "paper", font: "bubbly", stickers: [sticker("rainbow", 0.78, 0.22, 0.22, 0)] },
]);
export const JAR_NOTES = Object.freeze(["one more for your jar: a ready-made good thought ♡", "a script put this here for a slow day: go and look at the sky ♡", "for your jar: today counts, also the small parts of it ♡", "one from the list: something nice is closer than you think ♡"]);

/** What the reviewer finds in their space from the start. */
export const WELCOME_WORDS = Object.freeze({
  jar: Object.freeze(["ready-made note one: drink some water and stretch a little ♡", "ready-made note two: remember the last time you laughed really hard? more of that ♡", "ready-made note three: be as kind to yourself as you are to others ♡"]),
  letter: Object.freeze({ title: "hello from mochi", text: "hi, i'm a little script made for app review. every line of mine was written beforehand, this letter too.\n\ntry anything: a message, a photo, a signal, a drawing, a letter, a game. something comes back each time.\n\nhave fun ♡", paper: "petals", seal: "whole", font: "storybook", stickers: [sticker("clover", 0.84, 0.15, 0.18, 10)] }),
  tomorrow: Object.freeze({ title: "for tomorrow", text: "this letter was sealed until today, and even its writer couldn't open it sooner. that's how letters for later work ♡\n\nmay today be gentle with you.", paper: "snow", seal: "moon", font: "poem", stickers: [] }),
  caption: "for you, from mochi",
  reasons: Object.freeze(["you try everything", "you hold messages down to see what happens", "you read the small print"]),
  favourites: Object.freeze(["flower: daisies, i can draw those", "snack: mochi, obviously", "place: this little space"]),
  coupons: Object.freeze(["one ready-made hug", "one drawing: say “draw” in the chat", "one game, you choose"]),
  day: "mochi was switched on",
});
/** Every fixed word above, for the test that no line pretends to be a person's. */
export const allWords = () => [
  ...[...LETTERS, ...NOTES, WELCOME_WORDS.letter, WELCOME_WORDS.tomorrow].flatMap((x) => [x.title, x.text]),
  ...JAR_NOTES,
  ...WELCOME_WORDS.jar,
  WELCOME_WORDS.caption,
  ...WELCOME_WORDS.reasons,
  ...WELCOME_WORDS.favourites,
  ...WELCOME_WORDS.coupons,
  WELCOME_WORDS.day,
  ...OWN_SIGNALS.map((s) => s.name),
];
export const letterFor = (words, extra = {}) => ({ ...letterBody({ kind: "note", ...words, look: 2, signature: NAME }), ...extra });
export const noteFor = ({ title, text, paper, colour, font, stickers }) => ({ kind: "note", title, text, colour, paper, font, look: 2, ...(stickers?.length ? { stickers } : {}) });

const between = (lo, hi) => lo + Math.random() * (hi - lo);
const next = (hands, key, list) => {
  const n = hands.a.counters[key] ?? 0;
  hands.a.counters[key] = n + 1;
  return list[n % list.length];
};

/** The files of a drawing's picture: as big as the app sends it, and the small one its card and bubbles use. */
async function pictures(hands, name, { width, height, small }) {
  const mime = "image/png";
  return [
    await hands.upload(assetPath(`${name}.png`), { role: "full", mime, part: 0, width, height }),
    await hands.upload(assetPath(`${name}-small.png`), { role: "thumb", mime, part: 0, width: small[0], height: small[1] }),
  ];
}
/** A drawing in the form the app sends one (src/world/draw/useSendDrawing.js, src/lib/chat.js). */
async function sendDrawing(hands, name, drawing, small) {
  const files = await pictures(hands, name, { width: drawing.w, height: drawing.h, small });
  return hands.send("chat", { type: "image", clientId: randomUUID(), drawing, album: [{ type: "image", part: 0, width: drawing.w, height: drawing.h, mime: "image/png" }] }, { media: { files } });
}
/** A candle or a flower on the shrine mochi keeps for them; `quiet`: without its own notification. */
export async function leave(hands, what, { quiet = false } = {}) {
  const setAt = hands.now();
  const body = what === "candle" ? { type: "note", ledge: "candle", candle: "cream", board: false, setAt } : { type: "note", ledge: "offering", offering: "flower", board: false, setAt };
  const id = await hands.send("pin", body);
  if (!quiet) await hands.send("shrine_notice", { part: "pin", action: what === "candle" ? "lit" : "left", ref: id, type: what === "candle" ? "candle" : "offering", setAt });
  return id;
}
async function ownSignalKinds(hands) {
  const ids = (hands.a.mine.signals ??= []);
  while (ids.length < OWN_SIGNALS.length) ids.push(await hands.send("signal_kind", { ...OWN_SIGNALS[ids.length], setAt: hands.now() }));
  return ids;
}
const mark = (hands, op, args) => hands.op(op, args).catch((error) => (error.core ? null : Promise.reject(error)));

/**
 * Every doing. `hands` (house.mjs) is one space's: { a (what's kept of it), now(), pause(ms), post(path, body), op(name, args)
 * (the core, then its requests), send(kind, body, { media, visibleAt }) → id, setOwn(name, kind, body), upload(file, extras) }.
 */
const DO = {
  async typing(h) {
    await h.post("/space/typing", {});
    await h.pause(between(1200, 2400));
  },
  chat: (h, d) => h.send("chat", { type: "text", text: d.text ?? line(d.line, h.a.counters), clientId: randomUUID(), ...(d.emoji ? { emoji: d.emoji } : {}) }),
  react: (h, d) => mark(h, "react", { parent: d.parent, reaction: d.reaction }),
  read: (h, d) => mark(h, "read", { through: d.through }),
  opened: (h, d) => mark(h, "opened", { parent: d.parent }),
  viewed: (h, d) => mark(h, "viewed", { item: d.item }),
  signal: (h, d) => h.send("signal", { signal: d.key, ...Object.fromEntries(["name", "emoji", "sound", "colour", "answers", "answering"].filter((field) => d[field]).map((field) => [field, d[field]])), clientId: randomUUID() }),
  async own(h) {
    const ids = await ownSignalKinds(h);
    const which = next(h, "own", [0, 1]);
    await h.send("signal", { signal: ids[which], ...OWN_SIGNALS[which], clientId: randomUUID() });
  },
  ownSignals: ownSignalKinds,
  comfort: (h, d) => h.send("signal", { ...comfortSignal({ key: d.comfort }), clientId: randomUUID() }),
  async voice(h) {
    const file = await h.upload(assetPath("hum.m4a"), { role: "full", mime: "audio/mp4", part: 0, duration: HUM_SECONDS });
    // 32 bars, each a share of the loudest (0 to 1, two places), as the app's own recorder writes them.
    const peaks = Array.from({ length: 32 }, (_, i) => Math.round((0.3 + 0.7 * Math.sin((i / 31) * Math.PI)) * 100) / 100);
    await h.send("chat", { type: "voice", voice: { part: 0, duration: HUM_SECONDS, peaks, mime: "audio/mp4" }, clientId: randomUUID() }, { media: { files: [file] } });
  },
  letter: (h) => h.send("letter", letterFor(next(h, "letters", LETTERS))),
  note: (h) => h.send("note", noteFor(next(h, "notes", NOTES))),
  jar: (h) => h.send("jar", { jar: h.a.partnerId, text: next(h, "jarNotes", JAR_NOTES), feelings: [] }),
  candle: (h) => leave(h, "candle"),
  flower: (h) => leave(h, "flower"),
  /** One of mochi's three drawings, onto their lock screen: a chat item that never shows in the chat. */
  card: (h) => {
    const name = next(h, "cards", CARDS);
    return sendDrawing(h, `drawing-${name}`, DRAWINGS.cards[name], [331, 720]);
  },
  loveNote: (h) => sendDrawing(h, "love-note", DRAWINGS.note, [720, 720]),
  async page(h) {
    h.a.memo.paged = true;
    const file = await h.upload(assetPath("page.png"), { role: "full", mime: "image/png", part: 0, width: 800, height: 1000 });
    const photo = await h.send("media", {}, { media: { files: [file] } });
    await h.send("pin", { type: "drawing", photo: `media:${photo}`, prompt: "two flowers and a mochi", width: 800, height: 1000, board: false, setAt: h.now() });
  },
  comment: (h, d) => h.send("comment", { parent: d.parent, text: d.text }),
  async day(h) {
    h.a.memo.day = true;
    await h.send("milestone", { title: WELCOME_WORDS.day, date: dayOf(h.a.pairedAt ?? h.now()), charm: "star", setAt: seconds(h.now()) });
  },
  async keep(h, d) {
    h.a.memo.kept = true;
    await mark(h, "send", { kind: "memory", body: { parent: d.parent } });
  },
  async distance(h) {
    const at = seconds(h.now());
    await h.setOwn("distance", "distance", { on: true, setAt: at, weather: { ...SKY, at } });
    h.a.distanceAt = h.now();
    if (h.now() - (h.a.sharedAt ?? 0) > 6 * 3_600_000 || !h.a.sharedAt) {
      await h.op("shareLocation", { body: { ...SPOT, at } });
      h.a.sharedAt = h.now();
    }
  },
  async distanceOff(h) {
    h.a.distanceAt = null;
    h.a.sharedAt = null;
    if (h.a.mine.distance) await h.setOwn("distance", "distance", { on: false, setAt: seconds(h.now()) });
  },
  bubbles: (h, d) => h.setOwn("look", "look", { bubble: d.bubble, setAt: h.now() }),
  async wallpaper(h) {
    const files = await pictures(h, "wallpaper", { width: 786, height: 1709, small: [443, 963] });
    await h.send("screen", { which: "lock", width: 786, height: 1709, wall: true, tone: "light", setAt: h.now() }, { media: { files } });
  },
  /** One act of care for the pet the two of them have: a time on mochi's own care item, edited forward. */
  care(h, d) {
    if (!d.pet) return null;
    const acts = ((h.a.memo.cared ??= {})[d.pet] ??= {});
    acts[d.act] = seconds(h.now());
    return h.setOwn(`care:${d.pet}`, "pet_care", { pet: d.pet, ...acts, setAt: seconds(h.now()) });
  },
  async dayAnswer(h, d) {
    h.a.memo.answered = d.day;
    await h.send("day_answer", { day: d.day, question: d.question, text: dayAnswerFor(d.question, d.day), setAt: seconds(h.now()) });
  },
  askAnswer: (h, d) => h.send("ask", { question: d.question, ...askAnswerFor(d.question), setAt: seconds(h.now()) }),
};
export const KNOWN = Object.freeze(Object.keys(DO));

/** Carries out one doing. One it doesn't know is a mistake in the brain, and says so. */
export async function carryOut(hands, doing) {
  if (!Object.hasOwn(DO, doing.do)) throw new Error(`no such doing: ${doing.do}`);
  return DO[doing.do](hands, doing);
}
