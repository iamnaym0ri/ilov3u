// "little adventures": the second box, for the weeks after the first things are unpacked. Ten, and then it's empty: nobody is sent
// round and round. Each is done by itself when it has happened, as with the first ones (steps.js, whose list, room and clock these use);
// a box that isn't wanted stays shut. Pure: scripts/test-adventures.mjs; what has happened is read in found.js.

/** So many different days the pet was looked after. */
export const PET_DAYS = 7;
const DAY = 86_400_000;
/** These take their time: only after so long with nothing new the button steps aside by itself. */
export const MORE_STILL = 60 * DAY;

const both = (mine, theirs) => (mine && theirs ? "both" : mine ? "me" : theirs ? "them" : null);
const sides = (of) => both(of?.mine, of?.theirs);
const own = (done) => (done ? "me" : null);

export const MORE = Object.freeze([
  {
    key: "signal", group: "more", label: () => "a signal of your own", why: () => "one that means something to only you two", go: "/world/chat?signals=1",
    who: (f) => sides(f.signal), told: ({ who, name }) => (who === "them" ? `${name} made one` : "nobody else has it"),
    act: "make one", takes: "a minute", win: ({ who, name }) => (who === "them" ? `${name} made a signal for you two` : "a signal of your own"),
  },
  {
    key: "dated", group: "more", own: true, label: () => "a letter for later", why: ({ name }) => `${name} can open it on the day you pick`, go: "/world/mail?compose=letter",
    who: (f) => own(f.dated), told: () => "sealed until its day",
    act: "write it", takes: "ten minutes", win: () => "a letter is on its way to its day",
  },
  {
    key: "jar", group: "more", own: true, label: ({ name }) => `a note for ${name}’s jar`, why: () => "for a grey day you can’t know of yet", go: "/world/mail?compose=jar",
    who: (f) => own(f.jar), told: () => "it waits for its moment",
    act: "write one", takes: "a minute", win: ({ name }) => `a note in ${name}’s jar`,
  },
  {
    key: "emoji", group: "more", label: () => "an emoji of your own", why: () => "cut one out of a photo, or draw it", go: "/world/chat",
    who: (f) => sides(f.emoji), told: ({ who, name }) => (who === "them" ? `${name} made the first one` : "only you two have it"),
    act: "make one", takes: "two minutes", win: ({ who, name }) => (who === "them" ? `${name} made an emoji for you two` : "an emoji of your own"),
  },
  {
    key: "voice", group: "more", label: () => "hear each other", why: ({ name }) => `a voice message, just to say hi to ${name}`, go: "/world/chat",
    who: (f) => sides(f.voice), told: ({ who, name }) => ({ me: "you spoke first", them: `${name} spoke first`, both: "one from each of you" })[who],
    act: "say hi", takes: "half a minute", win: ({ who, name }) => (who === "them" ? `${name} sent you their voice` : "your voice is on its way"),
  },
  {
    key: "meet", group: "more", label: () => "when you see each other", why: () => "the days until then count themselves", go: "/world/me?open=meet",
    who: (f) => f.meet?.by ?? null, told: ({ who, name }) => (who === "them" ? `${name} set the day` : "you set the day"),
    act: "pick the day", takes: "half a minute", win: ({ who, name }) => (who === "them" ? `${name} set the day you meet` : "now the days count down"),
  },
  {
    key: "day", group: "more", label: () => "a day of your own", why: () => "a first trip, a first home: it stands on your road", go: "/world/me?open=thread",
    who: (f) => sides(f.day), told: ({ who, name }) => (who === "them" ? `${name} put it on your road` : "it stands on your road"),
    act: "add it", takes: "a minute", win: ({ who, name }) => (who === "them" ? `${name} put a day on your road` : "a day of your own on your road"),
  },
  {
    key: "keep", group: "more", label: () => "something to keep", why: () => "hold a message, a photo or an answer", go: "/world/chat",
    who: (f) => sides(f.keep), told: () => "it’s in your memories",
    act: "go and look", takes: "one tap", win: ({ who, name }) => (who === "them" ? `${name} kept something of yours` : "your first memory is kept"),
  },
  {
    key: "wins", group: "more", label: () => "a game won by each of you", why: ({ name }, f) => (f.wins?.mine && !f.wins?.theirs ? `${name} still needs one` : f.wins?.theirs && !f.wins?.mine ? "it’s your turn to win" : "any game for two counts"), go: "/world/play",
    who: (f) => (f.wins?.mine && f.wins?.theirs ? "both" : null), told: () => "fair is fair",
    act: "play", takes: "a few rounds", win: () => "you’ve both won one now",
  },
  {
    key: "days", group: "more", needs: "pet", label: (_, f) => `seven days with ${f?.pet?.name ?? "a pet"}`, why: (_, f) => (f.petDays ? `${f.petDays} of ${PET_DAYS} days looked after` : "feed it, play, say good night"), go: "/world/me",
    who: (f) => ((f.petDays ?? 0) >= PET_DAYS ? "both" : null), told: (_, f) => `${f.pet?.name ?? "it"} feels at home`,
    act: "say hello", takes: "a little every day", win: (_, f) => `${f.pet?.name ?? "your pet"} had seven good days`,
  },
]);

/** The days their pet was looked after, as this phone saw them: with what's known today. `cares`: both their last times (lib/pet.js), `dayOf(ms)`: which day that was. */
export function petDays(had = [], cares, dayOf) {
  const times = [cares?.mine, cares?.theirs].filter(Boolean).flatMap((c) => [c.fed, c.water, c.stroked, c.played]).filter(Boolean);
  const all = [...new Set([...had, ...times.map((t) => dayOf(t * 1000))])].sort();
  return all.length === had.length ? had : all.slice(-PET_DAYS);
}
