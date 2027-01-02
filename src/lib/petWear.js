// What the pet wears: a collar put together from a band, a colour, a tag, its metal and a little something beside it. Saved as one
// short text, "ruby.braid.heart.gold.bell" (`wear`), beside `key`, the nearest of the six collars an older app knows, so there
// the pet still wears one of about the right colour. How each looks: world/pet/body/collar.js. Pure; scripts/test-pet-wear.mjs.

/** `band`, `light`, `deep`: the three tones it's drawn with; `two`: the second colour of a pattern; `old`: the older app's nearest. */
export const COLOURS = Object.freeze({
  ruby: { band: "#e0475b", light: "#ff9aa5", deep: "#a92a43", two: "#fff1ec", name: "red", old: "ruby" },
  rose: { band: "#f58cab", light: "#ffd0dc", deep: "#cf5c82", two: "#fff6f2", name: "pink", old: "ruby" },
  peach: { band: "#f79b72", light: "#ffd2b8", deep: "#cf6a45", two: "#fff6e6", name: "peach", old: "honey" },
  honey: { band: "#efa437", light: "#ffdc93", deep: "#b96f17", two: "#fff6dc", name: "honey yellow", old: "honey" },
  leaf: { band: "#4d9a6a", light: "#a5dcb6", deep: "#2e6d49", two: "#f3fbe9", name: "green", old: "leaf" },
  mint: { band: "#6fc7b3", light: "#c2f0e3", deep: "#3d907f", two: "#fbfff7", name: "mint", old: "leaf" },
  sky: { band: "#4f8fd6", light: "#a9d0f7", deep: "#2f63a3", two: "#f2f9ff", name: "blue", old: "sky" },
  night: { band: "#3d4a82", light: "#8f9fdb", deep: "#262d58", two: "#ffe9a8", name: "midnight blue", old: "ink" },
  plum: { band: "#8a5fc0", light: "#cdb2ee", deep: "#5e3a90", two: "#fbf2ff", name: "purple", old: "plum" },
  lilac: { band: "#b9a1ea", light: "#e6dbff", deep: "#8569c2", two: "#fffaff", name: "lavender", old: "plum" },
  cocoa: { band: "#94603f", light: "#d3a27e", deep: "#663b22", two: "#fbe9d2", name: "brown leather", old: "honey" },
  ink: { band: "#4b3b46", light: "#96808e", deep: "#2c2029", two: "#ffd7de", name: "black", old: "ink" },
});
export const BANDS = Object.freeze({
  plain: "a simple collar",
  hearts: "little hearts",
  braid: "a braid of two cords",
  gingham: "a checked ribbon",
  bow: "a satin bow",
  scarf: "a neckerchief",
  knit: "a knitted scarf",
  pearls: "pearls",
  daisies: "a daisy chain",
  studs: "golden studs",
});
export const TAGS = Object.freeze({
  plate: "a name plate",
  bone: "a bone",
  fish: "a fish",
  cloud: "a cloud",
  heart: "a heart",
  star: "a star",
  paw: "a paw",
  flower: "a flower",
});
/** On these the whole name is engraved, on the others its first letter. */
export const LONG_TAGS = Object.freeze(["plate", "bone", "fish", "cloud"]);
export const METALS = Object.freeze({
  gold: { face: "#f7ca75", light: "#fff3cf", deep: "#d99b3c", text: "#673c14", name: "gold" },
  silver: { face: "#d6dbe6", light: "#ffffff", deep: "#a3abbd", text: "#3f4358", name: "silver" },
  rosy: { face: "#f7b9ae", light: "#ffe9e2", deep: "#d98377", text: "#7a2f35", name: "rose gold" },
  enamel: { face: "#fffaf3", light: "#ffffff", deep: "#e6d3cc", text: "#a92a43", name: "white enamel" },
});
export const CHARMS = Object.freeze({ none: "nothing else", bell: "a bell", heart: "a small heart", key: "a tiny key", moon: "a moon" });

const PARTS = [["colour", COLOURS, "ruby"], ["band", BANDS, "plain"], ["tag", TAGS, "plate"], ["metal", METALS, "gold"], ["charm", CHARMS, "none"]];

/** Any text, also an older app's "ruby" or a newer one's: { colour, band, tag, metal, charm }, each one we can draw. */
export function wearOf(text) {
  const said = typeof text === "string" ? text.split(".") : [];
  return Object.fromEntries(PARTS.map(([part, all, first], i) => [part, Object.hasOwn(all, said[i] ?? "") ? said[i] : first]));
}
export const wearText = (wear) => PARTS.map(([part, all, first]) => (Object.hasOwn(all, wear?.[part] ?? "") ? wear[part] : first)).join(".");
/** What an older app shows of it. */
export const oldKeyOf = (text) => COLOURS[wearOf(text).colour].old;
/** For VoiceOver. */
export function wearWords(text) {
  const w = wearOf(text);
  return `${COLOURS[w.colour].name}, ${BANDS[w.band]}, ${TAGS[w.tag]} in ${METALS[w.metal].name}${w.charm === "none" ? "" : `, ${CHARMS[w.charm]}`}`;
}
/** Everything body/collar.js needs to draw it. */
export function collarOf(text) {
  const w = wearOf(text);
  return { ...COLOURS[w.colour], style: w.band, tag: w.tag, metal: METALS[w.metal], charm: w.charm };
}
/** Put together to begin with, one a tap: whole looks. */
export const LOOKS = Object.freeze([
  ["ruby.plain.plate.gold.none", "classic"],
  ["ruby.braid.heart.gold.bell", "our thread"],
  ["rose.bow.heart.rosy.none", "sweetheart"],
  ["leaf.daisies.flower.enamel.none", "meadow"],
  ["sky.gingham.cloud.silver.none", "picnic"],
  ["night.studs.star.gold.moon", "midnight"],
  ["honey.scarf.paw.silver.none", "adventurer"],
  ["lilac.pearls.heart.silver.none", "gala"],
  ["mint.knit.fish.silver.bell", "cosy"],
  ["cocoa.studs.paw.gold.key", "old leather"],
]);

// ---------- its bed ----------
/** What it can lie in, in the order it's offered. Saved as `bed: { key, at }` beside the collar in `pet_care` (pet.js careBody); how each
 * looks: world/pet/home/beds.js. Nothing saved, or something a newer app knows: the basket. Never rename one. */
export const BEDS = Object.freeze({ wicker: "a willow basket", round: "a soft round one", house: "a little house", box: "a cardboard box" });
export const isBed = (key) => typeof key === "string" && Object.hasOwn(BEDS, key);
export const bedOr = (key) => (isBed(key) ? key : "wicker");
/** Either of them may choose it, the newest counts. `cares`: pet.js caresOf (what was saved is in `body`). */
export function bedOf(cares) {
  const all = [cares?.mine, cares?.theirs].map((one) => one?.body?.bed).filter((bed) => isBed(bed?.key));
  all.sort((a, b) => (Number(b.at) || 0) - (Number(a.at) || 0));
  return all[0]?.key ?? "wicker";
}
