// The game library: every
// `games/<shelf>/<game-id>/index.js` default-exports its game's card. The cards are tiny and load
// eagerly; each game's own code loads only when partner A opens it (`load()`).
const modules = import.meta.glob("./*/*/index.js", { eager: true });
// The stickers a game can give (`stickers.js` beside its index, or one per shelf): names and lines only, the drawings come when one is shown.
const stickerModules = import.meta.glob(["./*/*/stickers.{js,jsx}", "./*/stickers.{js,jsx}"], { eager: true });

export const SHELVES = [
  { id: "pastime", title: "pastime", blurb: "cosy, no rush", mark: "✿" },
  { id: "brain", title: "brain power", blurb: "a little puzzle", mark: "✎" },
  { id: "luck", title: "luck", blurb: "feeling lucky?", mark: "☘" },
  { id: "artsy", title: "artsy", blurb: "make something pretty", mark: "✧" },
  { id: "dexterity", title: "dexterity", blurb: "quick fingers", mark: "♪" },
];
const SHELF_ORDER = new Map(SHELVES.map((shelf, index) => [shelf.id, index]));

export const GAMES = Object.values(modules)
  .map((module) => module.default)
  .filter((game) => game?.id && SHELF_ORDER.has(game.shelf) && typeof game.load === "function" && (import.meta.env.DEV || !game.devOnly))
  // Stable order inside a shelf: an explicit `order` first, then by title.
  .sort((a, b) => (a.order ?? 50) - (b.order ?? 50) || String(a.title).localeCompare(String(b.title)));

export const gamesOnShelf = (shelf) => GAMES.filter((game) => game.shelf === shelf);
export const gameById = (id) => GAMES.find((game) => game.id === id) ?? null;

/** The games' stickers by id: { id, art, name, line }. `art` is the picture's name (shared/stickers/names.js). */
export const GAME_STICKERS = new Map(
  Object.values(stickerModules)
    .flatMap((module) => {
      const list = module.default ?? module.stickers ?? module.STICKERS;
      return Array.isArray(list) ? list : [];
    })
    .filter((sticker) => sticker?.id)
    .map((sticker) => [sticker.id, sticker]),
);
