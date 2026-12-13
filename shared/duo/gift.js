// Made for each other (phase 7b; docs/phase-7.md "7b"): one of you makes something, the other
// receives it and opens or plays it, then you both see how it went. The start carries what was made
// (`options`): the made thing itself is a sealed `play` item (a bouquet, an outfit, a colour's name,
// a photo and its caption, a fortune, a quiz), and the match only points to it. The server keeps what
// it needs to referee and to grant the reward (a colour's drops, a shuffle, a quiz's answer tags),
// and nothing typed, drawn or photographed.
//
// The rules here are shared by every made game:
// - the starter is the maker, the other one the receiver; the receiver moves next (and is told
//   "something new ♡", the only words a made thing's push says: server/lib/duo.js MADE_PUSH);
// - a made game is `made: true` and `kind: "fun"`; it finishes when the receiver has opened or
//   played it. lists/66 U3: it never expires: it waits for them until it's opened (the day-3 nudge
//   still goes), and its maker can take it back while it's unopened (server/lib/duo.js endDuo);
// - `state.private` holds what the receiver mustn't see before the end; `view` shows it at the end.
import { illegal, other } from "./kit.js";
import { sealedPart } from "./sealed.js";

/** The maker and receiver of a made thing, from the starter. */
export const roles = (starter) => ({ maker: starter, receiver: other(starter) });

/** The sealed item a start names for what was made (refused unless it's an item id). */
export const madeItem = (options, what) => sealedPart(options?.item, what);

/** Only the receiver moves, and only while it's open. */
export function receiverOnly(state, seat) {
  if (state.phase === "done") illegal("this one’s finished ♡", 409);
  if (seat !== state.receiver) illegal("it’s theirs to open ♡");
}

/** A whole number in [min, max], or the move is refused with `message`. */
export function wholeIn(value, min, max, message) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) illegal(message);
  return value;
}

/** The view of a made game: everything but `private`, which shows once it's finished. */
export function madeView(state, seat, { done } = {}) {
  const { private: hidden, ...rest } = state;
  return { ...rest, me: seat, making: seat === state.maker, ...(done || state.phase === "done" ? { revealed: hidden ?? {} } : {}) };
}

/**
 * The simplest made game: something to open (a bouquet, an outfit, a fortune). The receiver's one
 * move, `{ type: "open" }`, finishes it; both see it after.
 */
export function openingGame({ id, title, part, what }) {
  return {
    id,
    kind: "fun",
    made: true,
    title,
    best: null,
    part,
    setup({ starter, options }) {
      return { ...roles(starter), item: madeItem(options, what), phase: "sent", openedAt: null };
    },
    sealedOptions: (options) => (options?.item ? [options.item] : []),
    turn: (state) => (state.phase === "sent" ? state.receiver : null),
    move(state, { seat, move, now }) {
      receiverOnly(state, seat);
      if (move?.type !== "open") illegal(`that isn’t a ${title} move`);
      return { state: { ...state, phase: "done", openedAt: now }, done: { opened: true, won: true } };
    },
    view: madeView,
  };
}

/** The made games' ids (light, for screens that mustn't load every game's rules: the home card). */
export const MADE_GAMES = Object.freeze(["bouquet-gift", "doll-gift", "colour-club", "us-in-pieces", "fortune-send", "teacup-shuffle", "quizzes"]);
