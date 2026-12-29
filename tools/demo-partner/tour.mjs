// The guided tour, not a chat: mochi's first message says what it is and gives five things to try. After each one it says
// "that worked" and names the next that hasn't been done, in whatever order they come. Never pushy: it only ever speaks after
// something the person did, one message at a time, and never when that is more than three minutes ago. What is best seen on a
// locked phone is announced and comes ten seconds later. Pure; where it stands is kept with the space (`memo.tour`).
import { FIRST_LINE } from "./lines.mjs";

export const SILENCE_MS = 3 * 60_000;
/** How long a thing waits that wants a locked phone. */
export const LOCK_MS = 10_000;
/** A drawing for the lock screen: a chat item that never shows in the chat. */
export const isCard = (item) => item?.kind === "chat" && typeof item.body?.drawing?.on === "string";

const written = new Set(["letter", "note", "jar"]);
/** `first`: its line in the first message; `next`: how it's named afterwards; `lock`: what's said before `later` comes. */
export const STEPS = Object.freeze([
  { key: "hi", first: "say hi here in the chat", next: "say hi here in the chat", is: (item) => item.kind === "chat" && (item.body?.type ?? "text") === "text" },
  {
    key: "signal",
    first: "send a signal: the heart beside the message field",
    next: "send me a signal: the heart beside the message field",
    is: (item) => item.kind === "signal",
    lock: "lock your phone now: one comes back in ten seconds. hold it down to answer",
    later: { do: "own", after: LOCK_MS },
  },
  {
    key: "card",
    first: "draw me a card for my lock screen: play, our sketchbook",
    next: "draw me a card for my lock screen: play, our sketchbook",
    is: isCard,
    lock: "lock your phone now: a drawing lands on it in ten seconds",
    later: { do: "card", after: LOCK_MS },
  },
  { key: "write", first: "write a letter or a little note: notes", next: "write me a letter or a little note: notes", is: (item) => written.has(item.kind), lock: "there's one back for you, in notes" },
  { key: "play", first: "play four in a row with me: play", next: "start four in a row: play", is: () => false },
]);

export const WORKED = "that worked ♡";
export const ALL_DONE = "that was all five. there's more if you like: a feeling on us, a candle on the shrine, a new chat look. say “help” any time";

/** The one message after pairing: what mochi is, and the five things. */
export const openingMessage = () => `${FIRST_LINE}\n\nfive things to try, in any order:\n${STEPS.map((step, i) => `${i + 1}. ${step.first}`).join("\n")}`;

/** What's said once `key` is done, with `done` (the keys before it): one message. */
export function tourText(key, done = []) {
  const step = STEPS.find((each) => each.key === key);
  const after = STEPS.find((each) => each.key !== key && !done.includes(each.key));
  const words = [WORKED, step.lock, after ? `${step.lock ? "after that" : "next"} you could ${after.next}` : ALL_DONE].filter(Boolean);
  return `${words[0]} ${words.slice(1).join(". ")}`;
}

function stepFor(key, memo) {
  const done = (memo.tour ??= { done: [] }).done;
  if (done.includes(key)) return null;
  return { key, text: tourText(key, done), later: STEPS.find((each) => each.key === key).later ?? null, take: () => done.push(key) };
}

const msOf = (at) => (at > 1e12 ? at : at * 1000);
/** Is it too long ago to be spoken to about it? */
export const silent = (at, now = Date.now()) => now - at > SILENCE_MS;

/** The step this action completes ({ key, text, later, take() }), or null. A step counts once `take` was called. */
export function tourStep(action, { memo = {}, now = Date.now(), mineIds } = {}) {
  const { item } = action;
  if (!memo.tour || action.edited || action.unsent || action.woke || item.state === "deleted") return null;
  if (silent(msOf(item.updatedAt ?? item.createdAt ?? 0), now)) return null;
  // An answer to mochi's own signal is no new signal of theirs.
  if (item.kind === "signal" && [item.body?.answering, item.body?.answers].some((id) => id && mineIds?.has(id))) return null;
  const step = STEPS.find((each) => each.is(item));
  return step ? stepFor(step.key, memo) : null;
}

/** They started or moved in four in a row: the last of the five, or null when it was said. */
export const tourPlayed = (memo) => (memo.tour ? stepFor("play", memo) : null);
