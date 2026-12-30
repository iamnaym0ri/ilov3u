// What there is in the shop: ids, names, colours in their order and where a stem begins never change (saved bouquets point to them).
// The drawings: blooms.jsx, little.jsx, greens.jsx.
import { Carnation, Cosmos, Hydrangea, Lily, Peony, Ranunculus, Rose, Sunflower, Tulip } from "./blooms.jsx";
import { BabysBreath, CherryBlossom, Daisy, ForgetMeNot, Lavender, LilacSprig, SweetPea } from "./little.jsx";
import { Butterfly, Eucalyptus, Fern, HeartPick, Leaves, PearlSpray, StarPick } from "./greens.jsx";

// `base`: where its stem begins, in the drawing's own units; `box`: how much room the drawing takes; `Draw({ c, look })`.
const BLOOM = { base: [0, 14], box: [-38, -38, 76, 76] };
const SPRIG = { base: [0, 24], box: [-32, -52, 64, 80] };
export const FLOWERS = [
  { id: "rose", name: "rose", many: "roses", role: "bloom", Draw: Rose, ...BLOOM, colors: ["#f59ab9", "#e8577f", "#fff1e6", "#c9b1ee", "#ffcf8a", "#b7334f"] },
  { id: "peony", name: "peony", many: "peonies", role: "bloom", Draw: Peony, ...BLOOM, colors: ["#ffc2d6", "#f6a9c7", "#fff4ee", "#e590b8", "#d9c4f5"] },
  { id: "ranunculus", name: "ranunculus", many: "ranunculus", role: "bloom", Draw: Ranunculus, ...BLOOM, colors: ["#ffb9a3", "#ffe1a6", "#f6a9c7", "#fff6f0", "#e98aa6"] },
  { id: "tulip", name: "tulip", many: "tulips", role: "bloom", Draw: Tulip, ...BLOOM, colors: ["#f37a9b", "#ffd36b", "#c9a8f0", "#fff3f6", "#ff9e7a"] },
  { id: "lily", name: "lily", many: "lilies", role: "bloom", Draw: Lily, ...BLOOM, colors: ["#fff6f8", "#ffc8dc", "#ffd7a8", "#efe0ff"] },
  { id: "hydrangea", name: "hydrangea", many: "hydrangeas", role: "bloom", Draw: Hydrangea, ...BLOOM, colors: ["#b9c6f5", "#d9b8f0", "#f6c1d8", "#c8e9e0", "#f2f0fb"] },
  { id: "carnation", name: "carnation", many: "carnations", role: "bloom", Draw: Carnation, ...BLOOM, colors: ["#f7a1bd", "#ff6f86", "#fff0f4", "#e7c5ff", "#ffcfa3"] },
  { id: "cosmos", name: "cosmos", many: "cosmos", role: "bloom", Draw: Cosmos, ...BLOOM, colors: ["#f7b3d2", "#ffffff", "#e77fb0", "#c8a5ec"] },
  { id: "sunflower", name: "sunflower", many: "sunflowers", role: "bloom", Draw: Sunflower, ...BLOOM, colors: ["#ffd04d", "#ffb84a", "#fff0a8"] },
  { id: "daisy", name: "daisy", many: "daisies", role: "little", Draw: Daisy, base: [0, 6], box: [-32, -28, 60, 56], colors: ["#ffffff", "#ffd6e6", "#e6dcff", "#fff1b8"] },
  { id: "forget", name: "forget-me-nots", many: "forget-me-nots", role: "little", Draw: ForgetMeNot, base: [0, 14], box: [-24, -30, 48, 56], colors: ["#9cc0f2", "#f2b6d4", "#c8b4f2", "#ffffff"] },
  { id: "lavender", name: "lavender", many: "lavender", role: "little", Draw: Lavender, ...SPRIG, colors: ["#a98ad9", "#c7b0ef", "#8f73c9", "#f0b8d6"] },
  { id: "lilac", name: "lilac", many: "lilac", role: "little", Draw: LilacSprig, ...SPRIG, colors: ["#c9a8ec", "#e2cff7", "#f6f0ff", "#b38ad9"] },
  { id: "babys-breath", name: "baby’s breath", many: "baby’s breath", role: "little", Draw: BabysBreath, base: [0, 24], box: [-50, -46, 100, 74], colors: ["#ffffff", "#ffe3ef", "#efe6ff"] },
  { id: "sweet-pea", name: "sweet pea", many: "sweet peas", role: "little", Draw: SweetPea, base: [0, 20], box: [-32, -38, 64, 66], colors: ["#f2a0c9", "#c8a8f2", "#fff0f6", "#ff9db0", "#b38ad9"] },
  { id: "cherry", name: "cherry blossom", many: "cherry blossoms", role: "little", Draw: CherryBlossom, base: [-12, 24], box: [-32, -48, 64, 78], mirrored: true, colors: ["#ffc9da", "#fff0f5", "#f59ab9"] },
  { id: "eucalyptus", name: "eucalyptus", many: "eucalyptus", role: "green", quiet: true, Draw: Eucalyptus, ...SPRIG, colors: ["#a8c7b3", "#9fb9c4", "#bfd6a8"] },
  { id: "fern", name: "fern", many: "ferns", role: "green", quiet: true, Draw: Fern, ...SPRIG, colors: ["#8cc47e", "#6fae76", "#a9d18e"] },
  { id: "leaves", name: "leaves", many: "leaves", role: "green", quiet: true, Draw: Leaves, base: [0, 22], box: [-34, -50, 68, 80], colors: ["#86bd7c", "#a7cf96", "#6fa58a"] },
  { id: "heart-pick", name: "heart pick", many: "heart picks", role: "extra", quiet: true, Draw: HeartPick, base: [0, 26], box: [-22, -26, 44, 58], colors: ["#ff7fa6", "#c9a8f0", "#ffd6e6", "#e8577f"] },
  { id: "pearls", name: "pearl spray", many: "pearl sprays", role: "extra", quiet: true, Draw: PearlSpray, base: [0, 22], box: [-26, -48, 52, 76], colors: ["#fffaf2", "#ffe3ef", "#efe2ff"] },
  { id: "butterfly", name: "butterfly", many: "butterflies", role: "extra", quiet: true, Draw: Butterfly, base: [0, 28], box: [-28, -30, 56, 62], colors: ["#c9a8f0", "#f6a9c7", "#a9dcc8", "#ffd36b"] },
  { id: "star-pick", name: "star pick", many: "star picks", role: "extra", quiet: true, Draw: StarPick, base: [0, 26], box: [-22, -28, 44, 60], colors: ["#ffd86b", "#f6a9c7", "#c9b1ee"] },
];
for (const flower of FLOWERS) flower.looks = flower.role === "bloom" ? 3 : 2; // (how many drawings of it there are)
export const flowerById = (id) => FLOWERS.find((flower) => flower.id === id) ?? null;
/** Heads and leaves are shown this much larger than their own units: a few already fill the paper. */
export const GROW = 1.3;
/** Where this flower's stem begins, seen from the middle of its head. */
export const footOf = (flower, look) => [flower.base[0] * GROW * (flower.mirrored && look % flower.looks ? -1 : 1), flower.base[1] * GROW];
export const roleOf = (kind) => flowerById(kind)?.role ?? "bloom";
export const nameOf = (kind) => {
  const flower = flowerById(kind);
  return flower ? { one: flower.name, many: flower.many, quiet: Boolean(flower.quiet) } : null;
};
