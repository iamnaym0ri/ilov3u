// The five shows of the tour's helper: places in the app (index.js says what each field is). `plusWords` are only said behind PLUS_ON.
export const PLACES = {
  shrine: {
    title: "the shrine",
    words: (name) => `a page that is all ${name}, and you make it. frames, backdrops, songs, gifts on the shelf.`,
    todo: () => "drag a gift onto the shelf, or light the candle",
    done: (name) => `${name} would find that on the shelf`,
    plusWords: { yours: "3 frames, 3 backdrops, 4 gifts and a candle every day are yours for good.", more: "plus opens all 29 frames, 35 backdrops and 32 gifts." },
    load: () => import("./Shrine.jsx"),
  },
  pet: {
    title: "your pet",
    words: () => "one little animal for the two of you. it walks over every page and knows you both.",
    todo: () => "stroke it, or tap twice and it comes",
    done: () => "it likes you already",
    plusWords: { yours: "all of it is free: every breed, every meal, every game.", more: "" },
    load: () => import("./Pet.jsx"),
  },
  road: {
    title: "your road",
    words: () => "every day you have together is a step on it, and every big one has its own place.",
    todo: () => "push the road along with your finger",
    done: () => "and yours is already growing",
    plusWords: { yours: "the road, your days and the countdown are yours for good.", more: "plus adds 13 more countdowns and 16 more scenes around your pictures." },
    load: () => import("./Road.jsx"),
  },
  far: {
    title: "near and far",
    words: (name) => `${name}’s sky, their hour and their weather, right beside yours.`,
    todo: (name) => `hold the heart. ${name} holds it too`,
    done: () => "both phones beat at the same time",
    plusWords: { yours: "both skies, the distance and the thumb kiss are yours for good.", more: "" },
    load: () => import("./Far.jsx"),
  },
  memories: {
    title: "memories",
    words: () => "photos, notes and answers you never want to lose, kept in one place for both of you.",
    todo: () => "tap one and it opens",
    done: () => "it stays there for the two of you",
    plusWords: { yours: "1 gb for your photos and videos is yours for good.", more: "plus makes it 20 gb." },
    load: () => import("./Memories.jsx"),
  },
};
