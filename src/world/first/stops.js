// The tour's chapters: seven places in the app, in the order they lie (the tab bar from the left, then down the us page). Each has the
// one line that goes with it, the thing to look at on the real page (`look`: a ring of red pencil goes around it; not to be seen, the
// words are enough), and what can be tried (`shows`: src/world/show). Pure: how far somebody is, and what comes next, is worked out here.
export const CHAPTERS = Object.freeze([
  { key: "shrine", tab: "home", title: "the shrine", words: (name) => `this page is ${name}’s, and you make it lovely for them. yours is right beside it, made by ${name}.`, look: ".shrine-switch", shows: ["shrine"] },
  { key: "mail", tab: "mail", title: "notes & letters", words: (name) => `little notes in a jar for a grey day, and letters that stay shut until the day you pick. ${name} gets them, you get theirs.`, look: ".mail-jar__jar", shows: ["mail"] },
  { key: "chat", tab: "chat", title: "your chat", words: (name) => `only your two phones can read it. and a kiss from here is one ${name} really feels.`, look: ".composer__signal", shows: ["signals", "stickers"] },
  { key: "play", tab: "play", title: "play", words: () => "games for two, a box full of questions, a sketchbook. what you win, draw and answer is kept.", look: ".sketch .book", shows: ["play"] },
  { key: "far", tab: "me", title: "near and far", words: (name) => `your sky and ${name}’s, side by side, with the time and the weather. and one heart for both your thumbs.`, look: ".tk-heart-at", shows: ["far", "widgets"] },
  { key: "road", tab: "me", title: "your road", words: () => "every day together is a step further. photos, notes and answers you want to keep wait along the way.", look: ".profile-card.days", bring: true, shows: ["road", "memories"] },
  { key: "pet", tab: "me", title: "your pet", words: () => "a dog or a cat for the two of you. it walks along on every page, and you both look after it.", look: ".ph-card, .pt-card", bring: true, shows: ["pet"] },
]);
/** The sections, as they lie in the tab bar. */
export const TABS = Object.freeze(["home", "mail", "chat", "play", "me"]);
/** So many in one go, then it asks whether the rest may wait for another day. */
export const IN_ONE_GO = 2;

const known = (seen) => (Array.isArray(seen) ? CHAPTERS.filter((one) => seen.includes(one.key)).map((one) => one.key) : []);
/** With `key` seen too: always in their order, each once, nothing that isn't a chapter (any more). */
export const sawChapter = (seen, key) => known([...known(seen), key]);
/** The first one they haven't seen, looking on from `after` and then from the beginning; null: seen them all. */
export function nextChapter(seen, after = -1) {
  const left = CHAPTERS.map((one, i) => i).filter((i) => !known(seen).includes(CHAPTERS[i].key));
  return left.find((i) => i > after) ?? left[0] ?? null;
}
/** How far the look around is, for the list (MovingIn) and the floating button: `{ done, of, over, next }`, `next` the title of what comes. */
export function howFar(seen) {
  const done = known(seen).length;
  const next = nextChapter(seen);
  return { done, of: CHAPTERS.length, over: next === null, next: next === null ? null : CHAPTERS[next].title };
}
/** They went to another section by themselves: which chapter goes with it (one they haven't seen first). */
export const chapterIn = (tab, seen) => {
  const there = CHAPTERS.map((one, i) => i).filter((i) => CHAPTERS[i].tab === tab);
  return there.find((i) => !known(seen).includes(CHAPTERS[i].key)) ?? there[0] ?? 0;
};

/** After two: nobody has to take it all in at once. `next`: what comes then. */
export const pauseWords = (next, more = true) => ({ title: "shall we stop here?", words: `there’s more: next would be ${next}. it waits ${more ? "behind the little button" : "in the settings"}, for today, tomorrow or whenever.`, go: "go on", later: "another day" });

/** (What names plus in here is only ever said behind PLUS_ON: Tour.jsx.) The last words: with the list still open they lead to it. `plus`: "off" while there's no plus at all, else "free" or "paid" (PlusEnd.jsx). */
export const ending = (more, plus = "off") =>
  plus === "free"
    ? { title: "make yourself at home", words: "that was all of it, and most of it is yours for good.", go: "see plus", later: "stay with free", even: true }
    : plus === "paid"
    ? { title: "all of it is yours", words: "every bit of it, for you both. an ordinary tuesday, say:", go: more ? "let’s unpack" : "lovely", later: more ? "later" : null }
    : more
    ? { title: "make yourself at home", words: "that was all of it. your first things together are still in their boxes. shall we?", go: "let’s unpack", later: "later" }
    : { title: "make yourself at home", words: "that was all of it. if you want to look around again, ask in the settings.", go: "lovely", later: null };

/** Where the two stand on the card, over the dot of their chapter: in px from the card's left edge (tour.css, .tr-dots). */
export const walkAt = (chapter, card) => Math.round(card - 46 - (CHAPTERS.length - 1 - Math.min(chapter, CHAPTERS.length - 1)) * 13);
/** Where the card's tip points, to its section's place in the tab bar: in px from the card's left edge. */
export const standAt = (tab, { wide, card, half = 34 }) => {
  const over = ((tab + 0.5) / TABS.length) * wide - (wide - card) / 2;
  return Math.round(Math.min(card - half - 14, Math.max(half + 14, over)));
};
