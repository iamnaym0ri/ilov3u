// The scenes that live behind the two of them on the Us page (round 5): one for both, either of them picks it
// (lib/pageTitle.js `scene`). The keys are what's saved; a phone that doesn't know one shows the plain page.
export const SCENES = Object.freeze([
  { key: "plain", label: "quiet", free: true },
  { key: "snow", label: "falling snow", free: true },
  { key: "hearts", label: "little hearts", free: true },
  { key: "petals", label: "blossom" },
  { key: "leaves", label: "autumn leaves" },
  { key: "butterflies", label: "butterflies" },
  { key: "fireflies", label: "fireflies" },
  { key: "stars", label: "night sky" },
  { key: "bubbles", label: "soap bubbles" },
]);
const KEYS = new Set(SCENES.map((scene) => scene.key));
/** A known scene that isn't the quiet one, else null. */
export const sceneOf = (key) => (KEYS.has(key) && key !== "plain" ? key : null);
export const isFreeScene = (key) => Boolean(SCENES.find((scene) => scene.key === key)?.free);
