// Every word of the paywall and the welcome. No price, period or trial is ever typed here: they come from the store
// (shared/plus.js planCards, smallPrint, timeline). Loaded only behind PLUS_ON (PlusHost.jsx).
import { BUY } from "../../lib/purchases.js";

export const PAYWALL = Object.freeze({
  name: "ilov3u plus",
  /** The whole page's two lines; the word in the middle of the second is marked. */
  free1: "being together is free.",
  free2: ["making it", "yours", "is plus."],
  both: "one of you pays. you both get plus.",
  /** What the button does, in the store's words: a free week only when the store said this person gets one. */
  join: (card) => (!card ? "ilov3u plus" : card.trialDays > 0 ? `start ${card.trialDays} days free` : `join for ${card.price} a ${card.period}`),
  free: "or continue with free",
  stay: "stay with free",
  all: "free and plus, side by side",
  back: "keep looking around",
  again: "try again",
  loading: "getting the plans…",
});
/** "this little otter is part of plus". */
export const partOf = (name) => `${name} is part of plus`;

export const NOTES = Object.freeze({
  [BUY.pending]: "sent to be approved. plus turns on by itself as soon as it is.",
  [BUY.offline]: "no connection right now. if Apple already said yes, restore purchases brings plus in.",
  [BUY.already]: "this Apple ID already has plus. restore purchases turns it on here.",
  [BUY.failed]: "that didn’t go through. try again?",
  [BUY.blocked]: "this iPhone doesn’t allow purchases right now (Screen Time decides that).",
  [BUY.late]: "Apple has it. plus takes a moment to arrive; if it doesn’t, tap restore purchases.",
  none: "no plus found on this Apple ID.",
  offline: "couldn’t ask Apple just now. check your connection and try again.",
  loading: "the plans didn’t load. check your connection?",
  waiting: "still waiting to be approved. plus turns on by itself as soon as it is.",
});

export const WELCOME = Object.freeze({
  mine: "it’s yours. both of yours.",
  back: "welcome back",
  paired: "plus is on for you both, right now.",
  alone: "plus is on, and for your person the moment you pair.",
  theirs: (name) => `${name} got you both plus`,
  theirsSub: "it’s on, right now. nothing to do.",
  list: "all of this is yours now",
  go: "let’s go",
  /** Straight back to what they tapped, already on. */
  thing: (name) => `${name} is on`,
});
