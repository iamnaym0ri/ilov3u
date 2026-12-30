// Play together's games: every `games/<game-id>/index.js`
// default-exports its card. Cards load eagerly (they're tiny); a game's screen loads when it opens.
// Its rules live in shared/duo/<game-id>.js (the server is the referee) under the same id.
const modules = import.meta.glob("./games/*/index.js", { eager: true });

export const KINDS = [
  // Phase 7b: one makes something, the other opens or plays it (shared/duo/gift.js).
  { id: "made", title: "made for each other", blurb: "make something, send it ♡", mark: "❀\uFE0E" },
  // A solid crown in the row's colour ("\uFE0E": a text symbol, never emoji).
  { id: "versus", title: "head to head", blurb: "who’s better? we’ll see", mark: "♛\uFE0E" },
  { id: "fun", title: "just for fun", blurb: "silly, sweet, made together", mark: "✿" },
  { id: "team", title: "team us", blurb: "win or lose together", mark: "♥\uFE0E" },
];
const KIND_ORDER = new Map(KINDS.map((kind, index) => [kind.id, index]));

export const DUO_GAMES = Object.values(modules)
  .map((module) => module.default)
  .filter((game) => game?.id && KIND_ORDER.has(game.kind) && typeof game.load === "function" && (import.meta.env.DEV || !game.devOnly))
  .sort((a, b) => (a.order ?? 50) - (b.order ?? 50) || String(a.title).localeCompare(String(b.title)));

export const duoGameById = (id) => DUO_GAMES.find((game) => game.id === id) ?? null;
