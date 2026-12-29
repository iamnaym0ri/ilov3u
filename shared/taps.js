// One-tap signals ("thinking of you", a hug, a kiss...), sent from the chat, the Home Screen widget,
// the icon's quick actions or a notification, without typing anything. `{from}` is the sender's name,
// `{to}` the other partner's. `kaomoji` and `note` make the notification's second line (the widget shows
// the same kaomoji); each signal plays its own sound on the phone (SignalsWidget-<sound>.caf).
//
// A signal sent in answer carries which one it answers, sealed in its item (src/lib/chatItems.js `answers`): the
// same signal is sent *back* ("your partner kissed you back"), a different one *responds* ("your partner
// responded with a long hug"). Each signal has its chat card lines for both phones (`line`, `back`,
// `respond`: `theirs` on the phone it came to, `mine` on the sender's) and its notification title
// (`push`, `back.push`; responding is "{from} responded with <respond.with> <emoji>").
// The words are the same whoever sends a signal. Wording is placeholder
// until the copy pass.
export const TAPS = Object.freeze([
  {
    key: "thinking", emoji: "♡", kaomoji: "(˘︶˘)♡", label: "thinking of you", push: "{from} is thinking of you ♡", note: "right now",
    line: { theirs: "{from} is thinking of you", mine: "You're thinking about {to}" },
    back: { push: "{from} is thinking of you too ♡", note: "right back at you", theirs: "{from} is thinking of you too", mine: "You're thinking about {to} too" },
    respond: { with: "a heart" },
  },
  {
    key: "love", emoji: "🩷", kaomoji: "(˘ε˘)♡", label: "I love you", push: "{from} loves you 🩷", note: "always", sound: "morning",
    line: { theirs: "{from} says I love you", mine: "You said I love you to {to}" },
    back: { push: "{from} loves you too 🩷", note: "right back at you", theirs: "{from} loves you too", mine: "You love {to} too" },
    respond: { with: "an \"I love you\"" },
  },
  {
    key: "hug", emoji: "🤗", kaomoji: "(っ´▽`)っ", label: "a big hug", push: "{from} sent you a big hug 🤗", note: "a warm hug",
    line: { theirs: "{from} sent you a big hug", mine: "You sent {to} a big hug" },
    back: { push: "{from} hugged you back 🤗", note: "right back at you", theirs: "{from} hugged you back", mine: "You hugged {to} back" },
    respond: { with: "a long hug" },
  },
  {
    key: "kiss", emoji: "😘", kaomoji: "(˘ ³˘)♥", label: "a kiss", push: "{from} sent you a kiss 😘", note: "just for you",
    line: { theirs: "{from} sent you a kiss", mine: "You sent {to} a kiss" },
    back: { push: "{from} kissed you back 😘", note: "right back at you", theirs: "{from} kissed you back", mine: "You kissed {to} back" },
    respond: { with: "a kiss" },
  },
  {
    key: "miss", emoji: "🥺", kaomoji: "(｡•︿•｡)", label: "miss you", push: "{from} misses you 🥺", note: "wish you were here",
    line: { theirs: "{from} misses you", mine: "You miss {to}" },
    back: { push: "{from} misses you too 🥺", note: "right back at you", theirs: "{from} misses you too", mine: "You miss {to} too" },
    respond: { with: "an \"I miss you\"" },
  },
  {
    key: "night", emoji: "🌙", kaomoji: "(－ω－)zZ", label: "goodnight", push: "goodnight from {from} 🌙", note: "sleep well",
    line: { theirs: "{from} said goodnight", mine: "You said goodnight to {to}" },
    back: { push: "{from} said goodnight back 🌙", note: "sleep well too", theirs: "{from} said goodnight back", mine: "You said goodnight back to {to}" },
    respond: { with: "a goodnight" },
  },
  {
    key: "eat", emoji: "🍙", kaomoji: "(˘ω˘)っ🍙", label: "eat something", push: "{from} says: eat something 🍙", note: "time for a snack", sound: "water",
    line: { theirs: "{from} says eat something", mine: "You reminded {to} to eat something" },
    back: { push: "{from} is eating something too 🍙", note: "enjoy", theirs: "{from} is eating something too", mine: "You're eating something too" },
    respond: { with: "a reminder to eat something" },
  },
]);
/** The signals offered, in order (a `retired` one would only read old signals). */
export const SIGNALS = Object.freeze(TAPS.filter((tap) => !tap.retired));

export const tapByKey = Object.fromEntries(TAPS.map((tap) => [tap.key, tap]));
/** The sound a signal plays (ios/App/App/Sounds/SignalsWidget-<sound>.caf): its own, or one it borrows. */
export const tapSound = (key) => `SignalsWidget-${tapByKey[key]?.sound ?? key}.caf`;

/**
 * A signal the two of them named themselves (phase 5a, M5: a `signal_kind` item, its words inside
 * the sealed `signal` item too), shaped like the seven so every screen draws it the same way. It
 * has no "back" or "respond" words: answered, it's simply sent again. `sound` is one of the seven
 * signal sounds (SignalsWidget-<sound>.caf).
 */
export function namedTap(id, { name = "", emoji = "", sound = "thinking", colour = null } = {}) {
  const label = String(name).trim().slice(0, 40) || "a little signal";
  const glyph = String(emoji).trim().slice(0, 16) || "♡";
  return {
    key: id,
    emoji: glyph,
    kaomoji: glyph,
    label,
    named: true,
    sound,
    ...(colour ? { colour } : {}),
    push: `{from} sent you ${label} ${glyph}`,
    note: "just for you",
    line: { theirs: `{from} sent you ${label}`, mine: `You sent {to} ${label}` },
  };
}

/** How a signal answers another: "back" (the same one), "respond" (a different one), or null. */
export const answerMode = (key, answers) => (!answers || !tapByKey[answers] ? null : answers === key ? "back" : "respond");

/**
 * A signal's notification: { title, note }, `{from}` filled in. `answers`: the key of the signal it
 * answers ("your partner kissed you back 😘", "your partner responded with a long hug 🤗").
 */
export function tapWords(tap, from = "", { answers = null } = {}) {
  const mode = answerMode(tap?.key, answers);
  if (mode === "back" && tap.back) return { title: tap.back.push.replace("{from}", from), note: tap.back.note };
  if (mode === "respond" && tap.respond) return { title: `${from} responded with ${tap.respond.with} ${tap.emoji}`, note: tap.note };
  return { title: tap.push.replace("{from}", from), note: tap.note };
}

/**
 * The chat card's line: on the phone it came to ("your partner is thinking of you", "your partner kissed you back",
 * "your partner responded with a long hug") and on the sender's ("You're thinking about your partner", "You kissed
 * your partner back", "You responded with a long hug").
 */
export function tapLine(tap, { mine, answers = null, from = "", to = "" }) {
  const mode = answerMode(tap?.key, answers);
  const fill = (text) => text.replace("{from}", from).replace("{to}", to);
  if (mode === "back") return fill(mine ? tap.back.mine : tap.back.theirs);
  if (mode === "respond") return mine ? `You responded with ${tap.respond.with}` : `${from} responded with ${tap.respond.with}`;
  return fill(mine ? tap.line.mine : tap.line.theirs);
}

/**
 * The notification category (its buttons) for a signal: ♡ has just "Send one back", every other
 * signal also offers itself straight back.
 */
export function tapCategory(key) {
  if (key === "thinking") return "TAP";
  return `TAP_${String(key).toUpperCase()}`;
}

/**
 * Every signal's words as one flat table: { key: { kaomoji, push, note, sound,
 * "back.push", "back.note", "respond.push", "respond.with" } }. The iPhone's
 * notification extension words sealed signals from it (phase 0b brings the iOS side back), and the
 * app refreshes its App Group copy ("signalWords") each time it opens.
 */
export function signalWordsTable() {
  const table = {};
  for (const tap of TAPS) {
    const entry = { kaomoji: tap.kaomoji, push: tap.push, note: tap.note, sound: tap.sound ?? tap.key };
    if (tap.back) {
      entry["back.push"] = tap.back.push;
      entry["back.note"] = tap.back.note;
    }
    if (tap.respond) {
      entry["respond.push"] = `{from} responded with ${tap.respond.with} ${tap.emoji}`;
      entry["respond.with"] = tap.respond.with;
    }
    table[tap.key] = entry;
  }
  return table;
}

// ---------- The hourly cap (the source app's, ported; lists/68) ----------
// The source app's server counted a person's signals in the last hour. ilov3u's server can't (a signal is
// sealed like every other message), so the sending phone counts its own from the loaded chat.
export const SIGNALS_PER_HOUR = 30;
export const SIGNAL_CAP_WORDS = "that’s a lot of love for one hour ♡ try again in a bit.";
const HOUR = 60 * 60 * 1000;
/** How many signals `me` sent in the hour before `now` (failed ones never went, so they don't count). */
export function signalsThisHour(messages = [], me, now = Date.now()) {
  return messages.filter((m) => m.kind === "tap" && m.sender === me && !m.failed && now - Date.parse(m.createdAt) < HOUR).length;
}
/** Whether one more signal from `me` fits in the hour. */
export const canSignal = (messages, me, now = Date.now()) => signalsThisHour(messages, me, now) < SIGNALS_PER_HOUR;
