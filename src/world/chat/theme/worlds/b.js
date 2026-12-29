// Worlds for the chat (round 6), part b: whole themes, backgrounds and bubbles that belong together. Drawn in ./b.css.
// Each world is one key in all three lists: its colours, its place (public/chat/<key>.svg) and its bubble. A phone
// that doesn't know a key falls back to the first look (list.js `known`).
export const THEMES_B = [
  { key: "magic", label: "midnight magic", note: "a candle & moon phases", swatch: ["#1a1d47", "#f0c566", "#2b3066"], fresh: true },
  { key: "forest", label: "fairy forest", note: "a door in a tree", swatch: ["#1f4138", "#a8402f", "#2e5a4b"], fresh: true },
  { key: "ghosts", label: "shy ghosts", note: "spooky, but sweet", swatch: ["#2a1b48", "#f0984a", "#40306a"], fresh: true },
  { key: "bakery", label: "little bakery", note: "butter & blue check", swatch: ["#fff3dc", "#ffd77a", "#3f5c9c"], fresh: true },
  { key: "berries", label: "strawberry garden", note: "a bee, a picket fence", swatch: ["#eaf6e6", "#2f7440", "#c22d3f"], fresh: true },
  { key: "aurora", label: "northern lights", note: "one window lit", swatch: ["#112c40", "#8ff0cd", "#214559"], fresh: true },
];
export const BUBBLES_B = [
  { key: "magic", label: "little potions", fresh: true },
  { key: "forest", label: "toadstools", fresh: true },
  { key: "ghosts", label: "peekaboo", fresh: true },
  { key: "bakery", label: "dripping icing", fresh: true },
  { key: "berries", label: "strawberries", fresh: true },
  { key: "aurora", label: "first snow", fresh: true },
];
export const BACKGROUNDS_B = [
  { key: "magic", label: "potion shelf", fresh: true },
  { key: "forest", label: "fairy forest", fresh: true },
  { key: "ghosts", label: "shy ghosts", fresh: true },
  { key: "bakery", label: "little bakery", fresh: true },
  { key: "berries", label: "berry garden", fresh: true },
  { key: "aurora", label: "northern lights", fresh: true },
];
