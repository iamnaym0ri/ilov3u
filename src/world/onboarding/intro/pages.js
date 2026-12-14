// The slideshow's five pages, as the owner approved them (design/intro, 12 Dec): the words, how each
// big line writes itself (journey/words.js) and which mark its key words get. `says` is what VoiceOver
// hears instead of the picture. `at`: when each part starts, in ms from the moment the page turns, and
// `done`, when its picture is finished (Scenes.jsx, scenes.css). bun and mochi are made up.

export const PAGES = [
  {
    id: "signals",
    eyebrow: ["think", "signals"],
    title: "one tap, and they [feel it]",
    how: "pop",
    mark: "band",
    chips: [["widget", "home & lock screen widgets"], ["bell", "answer from the notification"], ["spark", "no app to open"]],
    says: "You tap the heart in your home screen widget, and it lands on mochi’s lock screen: bun is thinking of you. Mochi answers right there.",
    at: { eyebrow: 150, words: 210, mark: 960, chips: 1050 },
    done: 1960,
  },
  {
    id: "notes",
    eyebrow: ["envelope", "notes & letters"],
    title: "letters that [unfold] on their lock screen",
    how: "ink",
    mark: "line",
    chips: [["jar", "a jar full of little notes"], ["lock", "time-locked letters"], ["reply", "open it right there"]],
    says: "A letter from mochi arrives on your lock screen, sealed with red wax. It opens right there: you hum when you cook. Please never stop.",
    at: { eyebrow: 120, words: 180, mark: 960, chips: 1080 },
    done: 1760,
  },
  {
    id: "chat",
    eyebrow: ["chat", "private chat"],
    title: "a chat [only you two] can read",
    how: "type",
    mark: "band",
    chips: [["lock", "end-to-end encrypted"], ["palette", "your colours, bubbles, fonts"], ["once", "voice, photos, view-once"]],
    says: "Your private chat with mochi: messages, a voice note and a photo, in the theme you picked.",
    at: { eyebrow: 120, words: 200, mark: 1080, chips: 1140 },
    done: 1800,
  },
  {
    id: "shrine",
    eyebrow: ["candle", "the shrine"],
    title: "a shrine to [your person]",
    how: "sticker",
    mark: "band",
    chips: [["frame", "their portrait, framed by you"], ["candle", "light a candle for them"], ["spark", "they make one for you"]],
    says: "Your shrine to mochi: their portrait in a frame you chose, their name above it, and a candle you lit for them.",
    at: { eyebrow: 120, words: 180, mark: 1010, chips: 1120 },
    done: 1800,
  },
  {
    id: "us",
    eyebrow: ["heart", "us & play"],
    title: "all about [you two], at a glance",
    how: "rise",
    mark: "line",
    chips: [["flame", "days together & streaks"], ["plane", "moods, social battery, distance"], ["game", "games for two, all free"]],
    says: "The two of you on one page: how you each feel today, 412 days together, 1,300 kilometres apart, and your little numbers.",
    at: { eyebrow: 120, words: 180, mark: 1000, chips: 1100 },
    done: 1740,
  },
];

// The page after the last one is the sign-in, and the dots' heart is its dot.
//
// THE SEAM FOR THE PLAN PAGE (p6, when PLUS is on): it goes between these two. Give it an entry here, a
// scene in Scenes.jsx, a place and a way for the two of them in cast.js (PLACES, WAYS) and a flight in
// flights.js (LOOKS): DOOR moves on by itself, and with it the dots and the swipe. "skip" then stops at
// the plan instead of the door (pager.js, `skip`).
export const DOOR = PAGES.length;
