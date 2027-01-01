// The tour's stops: the five sections, left to right, each with what it's for, its one best secret, and the one thing to look at (`look`:
// where that is on the real page; a ring of red pencil goes around it, and without it the words are enough). Pure.
export const STOPS = Object.freeze([
  { key: "home", title: "the shrine", words: (name) => `this page is ${name}’s, and you make it lovely for them. yours is right beside it, made by ${name}.`, look: ".shrine-switch" },
  { key: "mail", title: "notes & letters", words: (name) => `a jar of little notes for a grey day. ${name} slips some in for you, and you fill theirs.`, look: ".mail-jar__jar" },
  { key: "chat", title: "your chat", words: (name) => `only your two phones can open what you say here. the little heart sends a kiss, and ${name}’s phone feels it.`, look: ".composer__signal", kiss: true },
  { key: "play", title: "play", words: (name) => `games for two, a box full of questions, and a sketchbook with a page for you and one for ${name}.`, look: ".sketch .book" },
  { key: "me", title: "us", words: (name) => `your days side by side, however far. hold the heart when ${name} holds it too, and you both feel it beat.`, look: ".tk-heart-at" },
]);

/** The last words: with the list still open they lead to it. */
export const ending = (more) =>
  more
    ? { title: "make yourself at home", words: "your first things together are still in their boxes. shall we?", go: "let’s unpack", later: "later" }
    : { title: "make yourself at home", words: "that’s all of it. if you want to look around again, ask in the settings.", go: "lovely", later: null };

/** Where the two stand on the card, above the section's own place in the tab bar: in px from the card's left edge. */
export const standAt = (stop, { wide, card, half = 34 }) => {
  const over = ((stop + 0.5) / STOPS.length) * wide - (wide - card) / 2;
  return Math.round(Math.min(card - half - 14, Math.max(half + 14, over)));
};
