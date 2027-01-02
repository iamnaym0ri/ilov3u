// The five shows of the intro's helper: things to do (index.js says what each field is). `plusWords` are only said behind PLUS_ON.
export const THINGS = {
  signals: {
    title: "signals",
    words: (name) => `one tap, and ${name}’s phone tells them. and you can make signals only you two know.`,
    todo: () => "send one, or make your own",
    done: (name) => `that’s how it lands on ${name}’s phone`,
    plusWords: { yours: "thinking of you, hug, night and eat are yours for good.", more: "plus adds love you, kiss, miss you and seven signals of your own." },
    load: () => import("./Signals.jsx"),
  },
  stickers: {
    title: "your own stickers",
    words: () => "any photo or drawing becomes a sticker only you two have.",
    todo: () => "make one and drop it in the chat",
    done: () => "only the two of you have it",
    plusWords: { yours: "6 of your own are yours for good.", more: "plus makes it 50." },
    load: () => import("./Stickers.jsx"),
  },
  mail: {
    title: "notes & letters",
    words: (name) => `choose the paper, write, press the seal. ${name} breaks it open.`,
    todo: () => "choose a paper and seal it",
    done: (name) => `and ${name} opens it with both hands`,
    plusWords: { yours: "as many letters and notes as you like, 5 note designs, 3 papers and 3 seals are yours for good.", more: "plus opens all 20 papers, 20 note designs and 18 seals." },
    load: () => import("./Mail.jsx"),
  },
  play: {
    title: "play",
    words: () => "games for two, a box full of questions, and who won what, kept.",
    todo: () => "answer one",
    done: () => "now you know something new",
    plusWords: { yours: "every game is yours for good.", more: "plus adds extra modes and all of your history." },
    load: () => import("./Play.jsx"),
  },
  widgets: {
    title: "widgets",
    words: (name) => `on your home screen, for love in one tap. ${name}’s phone lights up.`,
    todo: () => "tap the heart",
    done: (name) => `${name} saw it without opening anything`,
    plusWords: { yours: "all three widgets are yours for good.", more: "plus puts love you, kiss, miss you and your own signals on them." },
    load: () => import("./Widgets.jsx"),
  },
};
