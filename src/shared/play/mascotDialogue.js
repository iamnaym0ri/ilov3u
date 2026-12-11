// The mascot's little lines. Placeholder wording until the companion work in phase 7.
// `{name}` is filled in at render time (addressRemark) and falls back to "friend".
const line = (expression, text) => ({ expression, text });

export const MASCOT_REMARKS = {
  tap: [
    line("smile", "Hi there."),
    line("happy", "Oh, hello!"),
    line("surprised", "Oh! You found me."),
    line("smug", "I was hoping you'd tap."),
    line("sparkle", "Today looks like a good one."),
    line("smile", "Nice to see you."),
  ],
  greet: [
    line("happy", "Welcome back, {name}."),
    line("smile", "Hello, {name}."),
    line("sparkle", "There you are, {name}."),
    line("smile", "Good to see you, {name}."),
    line("happy", "Hi again, {name}."),
  ],
  idle: [
    line("sleepy", "Just resting here."),
    line("smile", "Take your time."),
    line("deadpan", "Still here."),
    line("smile", "No rush at all."),
    line("sleepy", "A quiet moment."),
  ],
  pester: [
    line("ew", "Okay, okay!"),
    line("deadpan", "That tickles."),
    line("surprised", "So many taps!"),
    line("smug", "Persistent, aren't you?"),
    line("ew", "One at a time, please."),
  ],
  music: [
    line("happy", "Good song."),
    line("sparkle", "I like this one."),
    line("smile", "Turn it up a little?"),
    line("happy", "This one's catchy."),
    line("smile", "Nice choice."),
  ],
  celebrate: [
    line("sparkle", "Happy special day!"),
    line("happy", "Cake later?"),
    line("sparkle", "Today is all yours."),
    line("happy", "Hooray!"),
    line("smile", "Here's to you."),
  ],
};

/** A picker that uses every line of a category before repeating, and never repeats across a reshuffle. */
export function createRemarkPicker(random = Math.random) {
  const decks = new Map();
  const last = new Map();
  return (category) => {
    const lines = MASCOT_REMARKS[category] ?? MASCOT_REMARKS.tap;
    let deck = decks.get(category);
    if (!deck?.length) {
      deck = [...lines];
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      const end = deck.length - 1;
      if (end > 0 && deck[end] === last.get(category)) [deck[0], deck[end]] = [deck[end], deck[0]];
      decks.set(category, deck);
    }
    const next = deck.pop();
    last.set(category, next);
    return next;
  };
}

/** Which category to speak from: rapid taps tease, a special day or music sometimes take over. */
export function remarkTopic({ mode = "tap", count = 0, rapid = false, music = false, birthday = false, random = Math.random } = {}) {
  if (mode === "tap") {
    if (rapid) return "pester";
    if (birthday && count % 7 === 0) return "celebrate";
    if (music && count % 6 === 0) return "music";
    return count % 3 === 0 ? "greet" : "tap";
  }
  const roll = random();
  if (music && roll < 0.3) return "music";
  return roll < 0.6 ? "idle" : "tap";
}

export const addressRemark = (text, name) => text.replaceAll("{name}", name || "friend");
