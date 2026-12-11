// Four in a row: drop a piece into one of seven
// columns; it falls to the lowest free spot. Four of yours in a line (across, down or diagonal)
// wins; a full board is a draw. Classic pen-and-paper rules, written for this app.
import { illegal, other } from "./kit.js";

export const COLS = 7;
export const ROWS = 6;
const LINES = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

/** Where a piece dropped into `col` would land (row 0 is the top), or -1 if the column is full. */
export function landingRow(board, col) {
  for (let row = ROWS - 1; row >= 0; row -= 1) if (!board[row * COLS + col]) return row;
  return -1;
}

/** The four (or more) cells in a line through `at`, if its owner has one there. */
export function lineThrough(board, at) {
  const owner = board[at];
  if (!owner) return null;
  const row0 = Math.floor(at / COLS);
  const col0 = at % COLS;
  for (const [dr, dc] of LINES) {
    const cells = [at];
    for (const sign of [1, -1]) {
      for (let step = 1; ; step += 1) {
        const row = row0 + dr * step * sign;
        const col = col0 + dc * step * sign;
        if (row < 0 || row >= ROWS || col < 0 || col >= COLS || board[row * COLS + col] !== owner) break;
        cells.push(row * COLS + col);
      }
    }
    if (cells.length >= 4) return cells.sort((a, b) => a - b);
  }
  return null;
}

export default {
  id: "four-in-a-row",
  kind: "versus",
  title: "four in a row",
  setup: ({ first }) => ({ board: Array(COLS * ROWS).fill(null), turn: first, first, last: null, line: null }),
  turn: (state) => state.turn,
  // "their partner dropped a star ★, your turn ♡" (the start and the finish keep the engine's words).
  notify: ({ by, names, what }) => (what === "move" ? { title: "four in a row ♡", body: `${names[by]} dropped a ${by === "a" ? "heart ♥" : "star ★"}, your turn ♡` } : undefined),
  move(state, { seat, move }) {
    if (state.turn !== seat) illegal("it’s their turn ♡");
    const col = Number(move?.col);
    if (!Number.isInteger(col) || col < 0 || col >= COLS) illegal("pick a column");
    const row = landingRow(state.board, col);
    if (row < 0) illegal("that column is full");
    const at = row * COLS + col;
    const board = [...state.board];
    board[at] = seat;
    const line = lineThrough(board, at);
    const full = board.every(Boolean);
    const next = { ...state, board, last: at, line, turn: line || full ? null : other(seat) };
    if (line) return { state: next, done: { winner: seat } };
    if (full) return { state: next, done: { winner: "draw" } };
    return { state: next };
  },
};
