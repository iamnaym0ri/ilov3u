// What a move looks like on this phone before the server has answered (request 481 A): the same view
// the server sends, with the move played on it. Only what this phone may know: a move whose outcome
// hangs on something hidden (a pebble on their pond, a guess, two planted cards, the words that
// match) has no preview; it's kept and sent like the others, and the board waits for the referee.
// Nothing here is the truth: the server's answer replaces it (useDuo.js shows truth + queued moves).
import { COLS, landingRow, lineThrough } from "../../../../shared/duo/four-in-a-row.js";
import { PERFECT, TRIES, closeness, mixDrops } from "../../../../shared/duo/colour-club.js";
import { charmAfter } from "../../../../shared/duo/teacup-shuffle.js";

const other = (seat) => (seat === "a" ? "b" : "a");
const turnOf = (seats) => (seats.length === 2 ? "both" : (seats[0] ?? null));
const open = (view, { move, now }) =>
  view.making || move?.type !== "open" ? null : { view: { ...view, phase: "done", openedAt: now, revealed: {} }, done: { opened: true, won: true } };

/**
 * game → (view, { seat, move, now }) → { view, turn } or { view, done } or null (it doesn't fit, or it
 * isn't ours to know). `any`: both may move at once there, so the move also fits a newer board.
 */
const GAMES = {
  "four-in-a-row": (view, { seat, move }) => {
    if (view.turn !== seat || !Number.isInteger(move?.col)) return null;
    const row = landingRow(view.board, move.col);
    if (row < 0) return null;
    const at = row * COLS + move.col;
    const board = [...view.board];
    board[at] = seat;
    const line = lineThrough(board, at);
    const full = board.every(Boolean);
    const turn = line || full ? null : other(seat);
    const next = { ...view, board, last: at, line, turn };
    return line || full ? { view: next, done: { winner: line ? seat : "draw" } } : { view: next, turn };
  },

  "paper-boats": Object.assign(
    (view, { seat, move }) => {
      if (move?.type !== "ready" || view.phase !== "place" || view.ready?.[seat]) return null;
      const ready = { ...view.ready, [seat]: true };
      const both = ready.a && ready.b;
      const turn = both ? view.first : other(seat);
      return { view: { ...view, ready, phase: both ? "shoot" : "place", turn: both ? view.first : null, mine: { boats: move.boats }, last: { by: seat, what: "ready" } }, turn };
    },
    { any: true },
  ),

  "somewhere-between": (view, { seat, move, now }) =>
    move?.type !== "clue" || view.phase !== "clue" || view.giver !== seat
      ? null
      : { view: { ...view, clue: move.item, phase: "guess", clueAt: now, moves: view.moves + 1, last: { by: seat, what: "clue" } }, turn: other(seat) },

  "meet-in-the-middle": Object.assign(
    (view, { seat, move }) => {
      if (move?.round !== view.round || view.chain?.at(-1)?.match) return null;
      const mineIn = Boolean(view.picked?.[seat]);
      if (move.type === "unpick" ? !mineIn : move.type !== "pick" || mineIn) return null;
      const picked = { ...view.picked, [seat]: move.type === "pick" };
      const mine = move.type === "pick" ? { item: move.item, tag: move.tag, forms: move.forms ?? [], plural: move.plural !== false } : null;
      return { view: { ...view, picked, mine, last: { by: seat, what: move.type } }, turn: turnOf(["a", "b"].filter((who) => !picked[who])) };
    },
    { any: true },
  ),

  "whisper-grid": (view, { seat, move }) =>
    move?.type !== "clue" || view.phase !== "clue" || view.giver !== seat
      ? null
      : { view: { ...view, phase: "plant", clue: { item: move.item }, turns: [...view.turns, { giver: seat, item: move.item, at: null, bloom: false, halves: null, weeds: 0 }] }, turn: other(seat) },

  "doodle-post": (view, { seat, move }) => {
    if (view.drawer !== seat) return null;
    const moves = (view.moves ?? 0) + 1;
    if (move?.type === "pick" && view.phase === "pick") {
      const word = view.choices?.[move.choice];
      if (!word) return null;
      return { view: { ...view, moves, phase: "draw", tier: ["easy", "medium", "hard"][move.choice] ?? "easy", word, choices: null, pattern: word.split(" ").map((part) => part.length) }, turn: seat };
    }
    if (move?.type === "draw" && view.phase === "draw") return { view: { ...view, moves, phase: "guess", drawing: move.item, drawnMs: move.ms ?? 0, tries: [], triesCount: 0 }, turn: other(seat) };
    return null;
  },

  "folded-monsters": Object.assign(
    (view, { seat, move }) => {
      const moves = (view.moves ?? 0) + 1;
      if (move?.type === "draw") {
        // The last part unfolds the whole monster: that moment is the server's to give.
        if (view.phase !== "draw" || move.part !== view.part || view.order?.[view.part] !== seat || view.part + 1 >= view.order.length) return null;
        return { view: { ...view, moves, part: view.part + 1, strip: move.strip ?? null }, turn: view.order[view.part + 1] };
      }
      // Their name shows only once both are in, so a name that finishes the monster waits for the answer.
      if (move?.type === "name" && view.phase === "name" && !view.named?.[seat] && !view.named?.[other(seat)]) return { view: { ...view, moves, named: { ...view.named, [seat]: true }, myName: move.item }, turn: other(seat) };
      return null;
    },
    { any: true },
  ),

  "us-in-pieces": (view, { move }) =>
    view.making || move?.type !== "solve" ? null : { view: { ...view, phase: "done", slides: move.slides.length, revealed: {} }, done: { won: true, moves: move.slides.length, size: view.n } },

  "colour-club": (view, { seat, move }) => {
    if (view.making || move?.type !== "mix" || !view.target) return null;
    const colour = mixDrops(move.drops);
    const score = closeness(colour, view.target);
    const tries = [...(view.tries ?? []), { drops: move.drops, colour, score }];
    // The last try shows what it was made of: the answer brings that.
    if (score >= PERFECT || tries.length >= TRIES) return null;
    return { view: { ...view, tries }, turn: seat };
  },

  "teacup-shuffle": (view, { move }) => {
    if (view.making || move?.type !== "pick" || !view.watched || !view.shuffle) return null;
    const found = charmAfter(view.shuffle.cup, view.shuffle.swaps) === move.cup;
    return { view: { ...view, pick: move.cup, phase: "done", revealed: view.shuffle }, done: { won: found, found } };
  },

  "bouquet-gift": open,
  "doll-gift": open,
  "fortune-send": open,
};

/** `match` with one queued `entry` ({ version, move, at }) played on it by `seat`, or null. */
export function previewMove(match, entry, seat, { version = match?.version } = {}) {
  const play = Object.hasOwn(GAMES, match?.game) ? GAMES[match.game] : null;
  if (!play || match.status !== "active" || !match.view) return null;
  // Made against an older board: the server has moved on (this very move may be what moved it).
  if (entry.version !== version && !play.any) return null;
  let next = null;
  try {
    next = play(match.view, { seat, move: entry.move, now: entry.at });
  } catch {
    return null; // An odd board: the server's answer will say.
  }
  if (!next) return null;
  const turn = next.done ? null : next.turn;
  return {
    ...match,
    view: next.view,
    turn,
    yourTurn: turn === seat || turn === "both",
    ...(next.done ? { status: "done", result: { ...next.done, coop: match.game !== "four-in-a-row" }, finishedAt: new Date(entry.at).toISOString(), nextFirst: other(match.first) } : {}),
  };
}

/**
 * The board to show: what the server last said, with this phone's own unsent moves played on it.
 * `waiting`: the queued move only the server can play (a pebble, a guess): the board waits for it.
 */
export function withQueued(match, entries, seat) {
  if (!match || match.status !== "active" || !seat) return { match: match ?? null, waiting: null };
  let shown = match;
  for (const entry of entries) {
    if (entry.kind !== "move" || entry.match !== match.id) continue;
    const next = previewMove(shown, entry, seat, { version: match.version });
    if (next) shown = next;
    // Made against this very board, and not ours to play out: the server's next. (Against an older
    // one, the board already shows it: only its answer is still on the way.)
    else if (entry.version === match.version) return { match: shown, waiting: entry };
  }
  return { match: shown, waiting: null };
}
