// The slideshow's five pages: one living picture each (Scenes.jsx) and one short line, how that line writes itself
// (journey/words.js) and which mark its key words get. `says` is what VoiceOver hears instead of the picture. `at`: when
// the line starts, in ms from the moment the page turns, and `done`, when its picture is finished (build.css). bun and
// mochi are made up.

export const PAGES = [
  {
    id: "signals",
    title: "one tap, and they [feel it]",
    how: "pop",
    mark: "band",
    says: "You tap the heart in the widget on your home screen, and it lands on mochi’s lock screen: bun is thinking of you. Then a little drawing comes: a cat, a bunny and a heart.",
    at: { words: 210, mark: 960 },
    done: 2900,
  },
  {
    id: "notes",
    title: "letters, sealed [just for you]",
    how: "ink",
    mark: "line",
    says: "A letter from mochi comes out of its envelope, sealed with red wax: you hum when you cook. Please never stop. Beside it stands a jar full of little notes.",
    at: { words: 180, mark: 960 },
    done: 1800,
  },
  {
    id: "chat",
    title: "a chat [only you two] can read",
    how: "type",
    mark: "band",
    says: "Your private chat with mochi: messages, a voice note and a photo, in a world you pick together, with sleepy cats, under the sea or among the stars.",
    at: { words: 200, mark: 1080 },
    done: 1900,
  },
  {
    id: "shrine",
    title: "a shrine to [your person]",
    how: "sticker",
    mark: "band",
    says: "Your shrine to mochi: their picture in a frame of flowers, their name above it, and on the shelf tulips, a note and the candle you lit for them.",
    at: { words: 180, mark: 1010 },
    done: 1900,
  },
  {
    id: "us",
    title: "every day, [side by side]",
    how: "rise",
    mark: "line",
    says: "Your two little creatures, a cat and a bunny, walk along the road of your days, past a signpost that says day 413. Under it hang three of the games you can play together.",
    at: { words: 180, mark: 1000 },
    done: 1700,
  },
];

// The page after the last one is the sign-in, and the dots' heart is its dot.
//
// THE SEAM FOR THE PLAN PAGE (p6, when PLUS is on): it goes between these two. Give it an entry here, a
// scene in Scenes.jsx, a place and a way for the two of them in cast.js (PLACES, WAYS) and a flight in
// flights.js (LOOKS): DOOR moves on by itself, and with it the dots and the swipe. "skip" then stops at
// the plan instead of the door (pager.js, `skip`).
export const DOOR = PAGES.length;
