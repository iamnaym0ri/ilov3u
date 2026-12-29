// The scenes that live behind the two of them on the Us page (round 5): one for both, either of them picks it
// (lib/pageTitle.js `scene`). The keys are what's saved; a phone that doesn't know one shows the plain page.
// `group`: where it stands in the picker (SCENE_GROUPS).
export const SCENES = Object.freeze([
  { key: "plain", label: "quiet", group: "none", free: true },
  { key: "snow", label: "falling snow", group: "air", free: true },
  { key: "hearts", label: "little hearts", group: "air", free: true },
  { key: "petals", label: "blossom", group: "air" },
  { key: "leaves", label: "autumn leaves", group: "air" },
  { key: "dandelion", label: "make a wish", group: "air" },
  { key: "bubbles", label: "soap bubbles", group: "air" },
  { key: "planes", label: "paper planes", group: "air" },
  { key: "lanterns", label: "sky lanterns", group: "air" },
  { key: "rain", label: "soft rain", group: "air" },
  { key: "birds", label: "two birds", group: "visitors" },
  { key: "butterflies", label: "butterflies", group: "visitors" },
  { key: "paws", label: "cat prints", group: "visitors" },
  { key: "koi", label: "koi pond", group: "visitors" },
  { key: "jellyfish", label: "jellyfish", group: "visitors" },
  { key: "ghosts", label: "little ghosts", group: "visitors" },
  { key: "stars", label: "night sky", group: "night" },
  { key: "fireflies", label: "fireflies", group: "night" },
  { key: "planets", label: "small planets", group: "night" },
]);
/** As the picker shows them, each group in rows of three. */
export const SCENE_GROUPS = Object.freeze([["none", ""], ["air", "in the air"], ["visitors", "little visitors"], ["night", "after dark"]].map(([key, label]) => Object.freeze({ key, label, items: SCENES.filter((scene) => scene.group === key) })));
const KEYS = new Set(SCENES.map((scene) => scene.key));
/** A known scene that isn't the quiet one, else null. */
export const sceneOf = (key) => (KEYS.has(key) && key !== "plain" ? key : null);
export const isFreeScene = (key) => Boolean(SCENES.find((scene) => scene.key === key)?.free);
