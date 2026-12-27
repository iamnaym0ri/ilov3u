// The photo rings people choose from, in their groups. The keys are what's saved (lib/account.js RINGS); the first
// four are the ones from before. `pair`: the other half, for whoever they share this with. `faces`: on the right of
// the two of them it's seen in a mirror, so it turns to the middle.
export const RING_GROUPS = Object.freeze([
  {
    key: "simple",
    label: "simple",
    items: [
      { key: "plain", label: "plain" },
      { key: "knot", label: "two lines, one knot" },
      { key: "steel", label: "brushed steel" },
      { key: "gold", label: "gold foil" },
      { key: "satin", label: "satin" },
      { key: "crochet", label: "crochet" },
    ],
  },
  {
    key: "two",
    label: "for two",
    items: [
      { key: "sun", label: "sun", pair: "moon", faces: true },
      { key: "moon", label: "moon", pair: "sun", faces: true },
      { key: "key", label: "the key", pair: "lock", faces: true },
      { key: "lock", label: "its lock", pair: "key", faces: true },
      { key: "koi", label: "red koi", pair: "carp", faces: true },
      { key: "carp", label: "ink koi", pair: "koi", faces: true },
    ],
  },
  {
    key: "company",
    label: "company",
    items: [
      { key: "cat", label: "cat nap" },
      { key: "fox", label: "sleeping fox" },
      { key: "octopus", label: "octopus" },
      { key: "dragon", label: "small dragon" },
      { key: "ghost", label: "shy ghost" },
      { key: "blossom", label: "bird in blossom" },
    ],
  },
  {
    key: "out",
    label: "garden, sky and sea",
    items: [
      { key: "ivy", label: "ivy" },
      { key: "meadow", label: "meadow crown" },
      { key: "raincloud", label: "rain, then sun" },
      { key: "comet", label: "comet" },
      { key: "tide", label: "paper boat" },
      { key: "pearls", label: "sea pearls" },
    ],
  },
  {
    key: "fun",
    label: "kitchen and playroom",
    items: [
      { key: "doughnut", label: "doughnut" },
      { key: "noodles", label: "noodles" },
      { key: "headphones", label: "headphones" },
      { key: "snake", label: "snake" },
      { key: "crown", label: "paper crown" },
      { key: "snow", label: "snowed in" },
    ],
  },
]);
export const RING_ITEMS = Object.freeze(RING_GROUPS.flatMap((group) => group.items));
const byKey = new Map(RING_ITEMS.map((item) => [item.key, item]));
export const ringOf = (key) => byKey.get(key) ?? null;
/** The ones that are drawings (rings/art/), not a coloured edge in us.css. */
export const DRAWN = new Set(RING_ITEMS.map((item) => item.key).filter((key) => !["plain", "crochet", "satin", "gold"].includes(key)));
