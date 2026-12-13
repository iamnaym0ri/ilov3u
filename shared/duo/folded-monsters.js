// folded monsters: a tall paper folded in three. The starter draws a
// head; the partner draws the body seeing only the head's bottom edge (the strip that peeks past the
// fold); the starter draws the legs the same way. Then it unfolds, each of you names the creature
// (both names show together), and it goes into the monster book. The classic folded-paper drawing
// game, written for this app.
//
// Phase 7a (ENCRYPTION.md decision 11): each part is a sealed `play` item (part "drawing"), and the
// strip that peeks past the fold is another (part "strip"), both made on the drawer's phone
// (`foldStrip` cuts it, checkDrawing checks the part); a name is a sealed item too (part "name",
// `cleanName` on the phone). The server keeps the turns and the ids, never a line or a name.
import { illegal, other } from "./kit.js";
import { clipBand, fitBand } from "./drawing.js";
import { sealedPart } from "./sealed.js";

export const PARTS = ["head", "body", "legs"];
/** Each part's page: 1000 wide × 750 tall units; the whole creature is three of them stacked. */
export const PANEL = 750;
/** The bottom 12% of a part peeks through the fold for the next drawer. */
export const STRIP = 90;
export const NAME_MAX = 24;
/**
 * One part's most (a happy part is ~1–4 KB). While drawing, the state holds at most two parts and
 * the latest strip (≤ STRIP_CHARS); once unfolded, the three parts alone: either way well under the
 * state's ~100 KB.
 */
export const LIMITS = { chars: 24_000, strokes: 300, points: 4_500 };
/** The strip past the fold is a hint of the lines, kept small (zig-zags across the fold add up). */
export const STRIP_CHARS = 8_000;

const LONE_SURROGATE = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g;
const VISIBLE = /[\p{L}\p{N}\p{P}\p{S}]/u;
/** Letters that draw nothing (Hangul fillers, the braille blank): treated as spaces. */
const BLANKS = /[\u115f\u1160\u3164\uffa0\u2800]/g;

/**
 * A name as kept: well-formed text (a lone surrogate can't go in the database), no invisible
 * characters (zero-width spaces, direction overrides, soft hyphens, Hangul fillers, the braille blank;
 * a joiner inside an emoji stays),
 * spaces tidied, at most NAME_MAX characters (emoji count as one). "" if nothing visible is left.
 */
export function cleanName(value) {
  if (typeof value !== "string") return "";
  const whole = (typeof value.toWellFormed === "function" ? value.toWellFormed() : value.replace(LONE_SURROGATE, "\ufffd")).replace(/\ufffd/g, "");
  const shown = whole
    .replace(BLANKS, " ")
    .replace(/\p{Cc}/gu, " ")
    .replace(/\p{Cf}/gu, (ch, at, text) => (ch === "\u200d" && /\p{Extended_Pictographic}\ufe0f?$/u.test(text.slice(0, at)) && /^\p{Extended_Pictographic}/u.test(text.slice(at + 1)) ? ch : ""))
    .replace(/\s+/g, " ")
    .trim();
  const name = [...shown].slice(0, NAME_MAX).join("").trim();
  return VISIBLE.test(name) ? name : "";
}

/** What peeks through the fold for the next drawer, from a part's strokes (made on the drawer's phone). */
export const foldStrip = (strokes) => fitBand(clipBand(strokes, PANEL - STRIP, PANEL), STRIP, STRIP_CHARS);

const naming = (state) => state.phase === "name";

function step(state, { seat, move }) {
  const type = move?.type;
  if (type === "draw") {
    if (naming(state)) illegal("the monster is finished ♡ give it a name");
    if (move.part !== state.part) illegal("that part is already drawn ♡ have a look");
    if (state.order[state.part] !== seat) illegal(`they’re drawing the ${PARTS[state.part]} ♡`);
    const drawing = sealedPart(move.item, "your drawing");
    const parts = [...state.secret.parts, drawing];
    const part = state.part + 1;
    // What peeks through the fold for the next drawer: only the latest part's, and none once it unfolds.
    const strip = part < PARTS.length ? sealedPart(move.strip, "the fold") : null;
    return { state: { ...state, part, phase: part < PARTS.length ? "draw" : "name", strip, secret: { ...state.secret, parts } } };
  }
  if (type === "name") {
    if (!naming(state)) illegal("finish the monster first ♡");
    const name = sealedPart(move.item, "your name for it");
    const names = { ...state.secret.names, [seat]: name };
    const named = { ...state.named, [seat]: true };
    const next = { ...state, named, secret: { ...state.secret, names } };
    if (named.a && named.b) return { state: { ...next, phase: "done" }, done: { won: true, names } };
    return { state: next };
  }
  illegal("that isn’t a folded monsters move");
}

export default {
  id: "folded-monsters",
  kind: "fun",
  title: "folded monsters",
  // Naming happens at the same time on both phones; every move says which part it's for, so a move
  // made against an old paper is still checked properly.
  concurrent: true,
  sealed: (move) => (move?.type === "draw" ? [move.item, move.strip].filter(Boolean) : move?.type === "name" && move.item ? [move.item] : []),
  setup: ({ first, starter = first }) => ({
    starter,
    moves: 0,
    order: [first, other(first), first],
    part: 0,
    phase: "draw",
    strip: null,
    named: { a: false, b: false },
    secret: { parts: [], names: { a: null, b: null } },
  }),
  turn(state) {
    if (naming(state)) return Object.keys(state.named).filter((seat) => !state.named[seat]);
    return state.phase === "draw" ? state.order[state.part] : null;
  },
  move(state, context) {
    const outcome = step(state, context);
    // Counted so the very first move (which carries the "wants to play" invite) can be told apart.
    return { ...outcome, state: { ...outcome.state, moves: (state.moves ?? 0) + 1 } };
  },
  view(state, seat, { done }) {
    const { secret, ...open } = state;
    // The parts stay folded away until all three are drawn; the names until both are given.
    const unfolded = done || naming(state) || state.phase === "done";
    return {
      ...open,
      parts: unfolded ? secret.parts : null,
      names: done ? secret.names : null,
      myName: secret.names[seat] ?? null,
    };
  },
  // Stopped from the ⋯ menu: a finished creature still goes in the book, with any names it has; a
  // half-drawn one neither counts nor breaks a streak.
  end: (state) => (naming(state) ? { won: true, names: state.secret.names } : {}),
};
