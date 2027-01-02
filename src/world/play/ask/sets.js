// The seven decks and the mix (the question game, round 14): what they're called, what a hand finds in them, and their colours.
// A deck's tone is in everything of it: its back, its ribbon, the frame of its cards, the table it's played on. Pure.

/** How a card of it is answered: "who" (one of the two), "half" (one of two things), "see" (one of four pictures, and a guess), "words". */
export const HOW = Object.freeze({ ml: "who", tt: "half", wr: "half", fn: "words", us: "words", dp: "words", cl: "words", pc: "see", day: "words" });

/** `name`: on its deck. `lead`: over a card's question, where the name alone wouldn't go on into it. `says`: what it is, in a few words. */
export const DECKS = Object.freeze({
  mix: { name: "a bit of everything", says: "ten cards from all of them" },
  ml: { name: "most likely to", lead: "who’s most likely to", says: "you or them? be honest" },
  tt: { name: "this or that", says: "don’t think, just pick" },
  wr: { name: "would you rather", lead: "would you rather", says: "hard choices, little ones" },
  fn: { name: "just for fun", says: "silly ones" },
  us: { name: "the two of us", says: "our story, our someday" },
  dp: { name: "deep", says: "take your time with these" },
  cl: { name: "a little closer", says: "sweet, and a bit flirty" },
  pc: { name: "know my taste", says: "pick yours, then guess theirs" },
  day: { name: "a day’s question", says: "" }, // (no deck: the daily question, only ever among our memories)
});
/** The seven that stand in the box; and the one with pictures, for whoever has it already (ask.js SETS). */
export const SET_KEYS = Object.freeze(["ml", "tt", "wr", "fn", "us", "dp", "cl"]);
export const ALL_KEYS = Object.freeze([...SET_KEYS, "pc"]);

/**
 * `back`: the card's back; `deep`: its shade, `lit`: its light; `soft`: the disc its drawing stands on; `ink`: words in its colour on
 * the card's own paper (at least 4.5 to 1).
 */
export const TONES = Object.freeze({
  mix: { back: "#c2374f", deep: "#8f1d38", lit: "#e77b88", soft: "#fde3df", ink: "#a11f3d" },
  ml: { back: "#dd9f35", deep: "#a96b17", lit: "#f6cf7e", soft: "#fdebc4", ink: "#85520c" },
  tt: { back: "#5f9ccb", deep: "#37699a", lit: "#a8d2ee", soft: "#d9ecf9", ink: "#2b5f8e" },
  wr: { back: "#63a07b", deep: "#3b7154", lit: "#a9d3b4", soft: "#d9efdf", ink: "#2c6a4a" },
  fn: { back: "#ea8a5c", deep: "#b85731", lit: "#fabd98", soft: "#ffe2d0", ink: "#a0451c" },
  us: { back: "#9c80ce", deep: "#6b4f9f", lit: "#cfbdf0", soft: "#e9e0fa", ink: "#6a4b9e" },
  dp: { back: "#3a4f86", deep: "#22315c", lit: "#7f95cb", soft: "#cfd8f1", ink: "#31467c" },
  cl: { back: "#b8375f", deep: "#7e1d42", lit: "#e37f9f", soft: "#fbd7e0", ink: "#9a2450" },
  pc: { back: "#3f9a9c", deep: "#1f6669", lit: "#9bd6d3", soft: "#d3efec", ink: "#1c6467" },
  day: { back: "#d98a94", deep: "#9c4257", lit: "#f6c5c6", soft: "#fde3e0", ink: "#a11f3d" },
});
/** As style: the tone's colours for everything inside. */
export const toned = (set) => {
  const t = TONES[set] ?? TONES.mix;
  return { "--qa-back": t.back, "--qa-deep": t.deep, "--qa-lit": t.lit, "--qa-soft": t.soft, "--qa-ink": t.ink };
};

/** One question as one sentence, for VoiceOver, the shelf and wherever there's only a line. */
export function asked(question) {
  if (!question) return "";
  const { set, words, a, b } = question;
  if (set === "ml") return `who’s most likely to ${words}?`;
  if (set === "tt") return `${a} or ${b}?`;
  if (set === "wr") return `would you rather ${a}, or ${b}?`;
  return words;
}
/** Letters in the longest thing that stands on it: how large it can be written. */
export const sizeOf = (length) => (length < 26 ? "xl" : length < 48 ? "l" : length < 78 ? "m" : "s");

