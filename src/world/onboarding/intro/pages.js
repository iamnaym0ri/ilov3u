// The slideshow's pages (round 15): each one of the shows (../../show/index.js) in its window, one short line, and under that what to do in
// it. They build up: one tap, the chat, a letter, their shrine, the sky over both, a game, and at last the one that lives with them.
// How the line writes itself is journey/words.js (`how`, and which `mark` its key words get). `says` is what VoiceOver hears instead of
// the picture. `at`: when the line starts, in ms from the moment the page turns, `done`: when the page is finished. bun and mochi are made up.
const at = { words: 120, mark: 820 };

export const PAGES = [
  {
    id: "widgets",
    title: "one tap, and they [feel it]",
    how: "pop",
    mark: "band",
    says: "Your home screen with three little widgets: signals, a jar of notes, and the latest drawing from mochi. You tap the heart, and it lands on mochi’s lock screen: bun is thinking of you.",
  },
  {
    id: "stickers",
    title: "a chat [only you two] can read",
    how: "type",
    mark: "band",
    says: "Your private chat with mochi. You draw a bunny, cut it out, and drop it in the chat as your own sticker.",
  },
  {
    id: "mail",
    title: "letters, sealed [just for you]",
    how: "ink",
    mark: "line",
    says: "You choose a paper, write a letter and press a wax seal on it. Mochi’s hands hold the envelope, the seal breaks, and the letter comes out.",
  },
  {
    id: "shrine",
    title: "a shrine to [your person]",
    how: "sticker",
    mark: "band",
    says: "Your shrine to mochi: their picture in a frame, their name, a shelf for the gifts you leave, and a candle to light.",
  },
  {
    id: "far",
    title: "near or far, [side by side]",
    how: "rise",
    mark: "line",
    says: "Mochi’s sky, hour and weather right beside yours. You both hold the heart, and both phones beat at the same time.",
  },
  {
    id: "play",
    title: "questions and games, [just for two]",
    how: "pop",
    mark: "band",
    says: "A question you both answer: who’s most likely to open the snacks before the film has started? Then a round of four in a row, and the score of the two of you.",
  },
  {
    id: "pet",
    title: "one little pet, [both of yours]",
    how: "sticker",
    mark: "line",
    says: "One little animal for the two of you. You stroke it, it likes that, and it comes when you call.",
  },
].map((page) => Object.freeze({ at, done: 1300, ...page }));

// The page after the last one is the sign-in, and the dots' heart is its dot. There is no page about money in here: what plus is, is
// shown once they have an account (../../plus/First.jsx says why).
export const DOOR = PAGES.length;
