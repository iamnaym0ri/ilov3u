// "moving in": the first things worth doing for two who just came together. What they are, when each is done and by whom, and when
// the card with them shows. Pure (scripts/test-firsts.mjs): what has happened comes in as `facts` (facts.js), what this phone
// remembers of it as `kept` (kept.js). Nothing here is ever ticked by hand.

const DAY = 86_400_000;

/** The three boxes they unpack, in this order. */
export const GROUPS = Object.freeze([
  { key: "hello", title: "say hello" },
  { key: "home", title: "settle in" },
  { key: "both", title: "the two of you" },
]);

const both = (mine, theirs) => (mine && theirs ? "both" : mine ? "me" : theirs ? "them" : null);
const own = (done) => (done ? "me" : null);

/**
 * Every step: its box, what it says, what it's good for, where a tap leads, and who did it ("me" | "them" | "both" | null).
 * `own`: each of the two has it for themselves (what the other did doesn't count). `needs`: only there if the phone's core
 * knows that thing (core.knows). `told`: one line once it's done, never about what somebody hasn't done.
 */
export const STEPS = Object.freeze([
  {
    key: "name", group: "hello", own: true,
    label: () => "your name and picture", why: ({ name }) => `this is how ${name} sees you`, go: "/world/me?open=mine",
    who: (f) => own(f.named), told: (_, f) => (f.myName ? `hello, ${f.myName}` : "that’s you"),
  },
  {
    key: "words", group: "hello",
    label: () => "the first words", why: () => "say hello in your chat", go: "/world/chat",
    who: (f) => both(f.words?.mine, f.words?.theirs), told: ({ who, name }) => ({ me: "you said hello first", them: `${name} said hello first`, both: "you’re talking" })[who],
  },
  {
    key: "kiss", group: "hello",
    label: () => "the first kiss", why: ({ name }) => `${name}’s phone feels it, wherever they are`, go: "/world/chat?signals=1",
    who: (f) => both(f.kiss?.mine, f.kiss?.theirs), told: ({ who, name }) => ({ me: "you kissed first", them: `${name} kissed you first`, both: "kissed, and kissed back" })[who],
  },
  {
    key: "feel", group: "hello", own: true,
    label: () => "how you feel today", why: ({ name }) => `${name} sees it at a glance`, go: "/world/me?open=mine",
    who: (f) => own(f.felt), told: ({ name }) => `${name} can see how you are`,
  },
  {
    key: "note", group: "hello",
    label: () => "a little note", why: ({ name }) => `${name} gets to unfold it`, go: "/world/mail?compose=note",
    who: (f) => both(f.note?.mine, f.note?.theirs), told: ({ who, name }) => ({ me: "you wrote the first one", them: `${name} wrote you one`, both: "one from each of you" })[who],
  },
  {
    key: "key", group: "home", own: true,
    label: () => "your spare key", why: () => "it opens everything again on a new phone", go: "/world/me/recovery",
    who: (f) => own(f.spareKey), told: () => "kept somewhere safe",
  },
  {
    key: "began", group: "home",
    label: () => "the day it began", why: () => "your days together start counting", go: "/world/me?open=story",
    who: (f) => (f.began ? f.began.by ?? "both" : null), told: ({ who, name }, f) => (who === "them" ? `${name} wrote it down: ${f.began.words}` : f.began.words),
  },
  {
    key: "photo", group: "home", own: true,
    label: ({ name }) => `a photo for ${name}’s shrine`, why: () => "you decorate theirs, they decorate yours", go: "/world?edit=photo",
    who: (f) => own(f.photo), told: ({ name }) => `it hangs in ${name}’s shrine`,
  },
  {
    key: "song", group: "home", own: true,
    label: ({ name }) => `a song for ${name}`, why: () => "it plays when they open their shrine", go: "/world?edit=song",
    who: (f) => own(f.song), told: (_, f) => (f.song?.title ? `${f.song.title} is playing` : "it’s playing"),
  },
  {
    key: "pet", group: "both", needs: "pet",
    label: () => "a pet together", why: () => "choose who moves in with you", go: "/world/me", then: "pet",
    who: (f) => (f.pet ? f.pet.by ?? "both" : null), told: ({ who, name }, f) => `${who === "them" ? name : "you"} brought ${f.pet.name} home`,
  },
  {
    key: "question", group: "both", own: true, needs: "day-answer",
    label: () => "today’s question", why: () => "both of you answer, then both open", go: "/world/me?question=1",
    who: (f) => own(f.answered), told: () => "a new one comes every day",
  },
  {
    key: "draw", group: "both",
    label: () => "a drawing", why: ({ name }) => `${name} gets it right away`, go: "/world/play?sketchbook=1",
    who: (f) => both(f.drawn?.mine, f.drawn?.theirs), told: ({ who, name }) => ({ me: "you drew the first one", them: `${name} drew the first one`, both: "one from each of you" })[who],
  },
  {
    key: "ask", group: "both", own: true, needs: "ask",
    label: () => "a round of questions", why: () => "how well do you know each other?", go: "/world/play?ask=1",
    who: (f) => own(f.asked), told: () => "there are many more",
  },
]);

/** The steps this phone's app can offer. `knows`: the names its core knows. */
export const stepsFor = (knows = []) => STEPS.filter((step) => !step.needs || knows.includes(step.needs));

/** What's done, in order: [{ key, group, label, why, go, then, own, done, who, told }]. `name`: the other one's. */
export function listOf(facts, { knows = [], name = "your person" } = {}) {
  return stepsFor(knows).map(({ key, group, go, then, own: mine = false, needs, ...step }) => {
    const who = step.who(facts) ?? null;
    return {
      key, group, go, then, own: mine, done: Boolean(who), who,
      label: step.label({ name }),
      why: step.why({ name }),
      told: who ? step.told({ who, name }, facts) : null,
    };
  });
}

// ---------- when it shows ----------

/** They came into the space longer ago than this, and this phone never had the list: they know their way around. */
export const NEW_FOR = 21 * DAY;
/** So few left when it's first looked at: nobody needs a list for that. */
export const NEARLY = 2;
/** "not now" on the card: it rests so long, the second time longer, and the third time it's put away. */
export const RESTS = Object.freeze([3 * DAY, 10 * DAY]);
/** Nothing new for so long: it steps aside by itself. */
export const STILL_FOR = 21 * DAY;
/** The last one done, and nobody came to look: the card goes. */
export const PARTY_FOR = 4 * DAY;
/** The one thing that matters (the spare key, the name) asks again so long after it was put away. */
export const ASK_AGAIN = 30 * DAY;
/** The tour starts by itself only for somebody who came in this recently. */
export const TOUR_FOR = 3 * DAY;

/**
 * What this phone should remember and show now.
 * `kept`: { at, told: [key], seen: [key], last, over } or null (never looked): `told` is what the card already said, `seen` what
 * already stands in the room, `rest` ({ until, times }) a "not now"; `gone`: put away or finished for good (on any of their phones); `cameAt`: when this person came into
 * the space (ms, null: not known yet).
 * Answers { show: "list" | "party" | null, kept, news: [key], land: [key] }: `kept` is a new object only if something is to be remembered.
 */
export function look(list, kept, { now, cameAt = null, gone = false } = {}) {
  const done = list.filter((step) => step.done).map((step) => step.key);
  const left = list.length - done.length;
  const nothing = (what) => ({ show: null, kept: what, news: [], land: [] });
  const first = { at: now, told: done, seen: done, last: now };
  if (kept?.over) return nothing(kept);
  if (gone) return nothing({ ...(kept ?? first), over: "away" });
  if (!kept) {
    if (cameAt === null) return nothing(null);
    // (What was there before is simply there: nobody is congratulated on last year's first kiss.)
    if (now - cameAt > NEW_FOR || left <= NEARLY) return nothing({ ...first, over: "known" });
    return { show: "list", kept: first, news: [], land: [] };
  }
  // Something new happened: the clock for stepping aside starts again (`noted`: how many were done when it last did).
  const next = done.length > (kept.noted ?? kept.seen.length) ? { ...kept, noted: done.length, last: now } : kept;
  const news = done.filter((key) => !kept.told.includes(key));
  const land = done.filter((key) => !kept.seen.includes(key));
  if (now - next.last > (left ? STILL_FOR : PARTY_FOR)) return nothing({ ...next, over: left ? "still" : "done" });
  // (The party doesn't wait for a rest to be over.)
  return { show: left ? (now < (next.rest?.until ?? 0) ? null : "list") : "party", kept: next, news, land };
}

/** "not now": rests, or, asked often enough, is put away. */
export const notNow = (kept, now) => {
  const times = kept.rest?.times ?? 0;
  return times < RESTS.length ? { ...kept, rest: { until: now + RESTS[times], times: times + 1 } } : { ...kept, over: "away" };
};

/** The card said these. */
export const toldThem = (kept, keys) => (keys.every((key) => kept.told.includes(key)) ? kept : { ...kept, told: [...new Set([...kept.told, ...keys])] });
/** These stand in the room now (and nobody needs to be told of them again). */
export const sawThem = (kept, keys) => (keys.every((key) => kept.seen.includes(key)) ? kept : { ...toldThem(kept, keys), seen: [...new Set([...kept.seen, ...keys])] });

/** The next one to do: the first left, in order. */
export const nextOf = (list) => list.find((step) => !step.done) ?? null;

/**
 * Once there's no list any more, two things are still worth a word: the spare key (without it a lost phone is the end of
 * everything) and the name. `asked`: when that was last put away.
 */
export function needOf(list, { now, asked = null } = {}) {
  if (asked !== null && now - asked < ASK_AGAIN) return null;
  return list.find((step) => step.key === "key" && !step.done) ?? list.find((step) => step.key === "name" && !step.done) ?? null;
}

/** Whether the tour begins by itself: once, for somebody who just came in. */
export const tourDue = ({ now, cameAt = null, seen = false, gone = false }) => !seen && !gone && cameAt !== null && now - cameAt < TOUR_FOR;
