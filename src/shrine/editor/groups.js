// The small categories over a long strip of choices. A choice may bring its own (`group` on its entry in
// shared/shrine.js); the ones below are for those that don't. Anything unknown lands in "more", at the end.
const WHAT = {
  frame: [["simple", "simple"], ["nature", "nature"], ["creatures", "creatures"], ["cosy", "cosy"], ["night", "night"], ["more", "more"]],
  backdrop: [["simple", "simple"], ["home", "indoors"], ["out", "outdoors"], ["sky", "sky"], ["more", "more"]],
  font: [["script", "flowing"], ["hand", "by hand"], ["book", "bookish"], ["play", "playful"], ["more", "more"]],
  line: [["simple", "simple"], ["sewn", "sewn"], ["little", "little things"], ["sky", "sky"], ["more", "more"]],
  story: [["sweet", "sweet"], ["play", "playful"], ["own", "short, or yours"], ["more", "more"]],
};
const OF = {
  frame: {
    simple: "plain ribbon crochet candle-lace pearls gold-foil hearts",
    nature: "vine petals tomatoes first-snow two-boats campsite",
    creatures: "two-birds two-foxes cat-nap koi",
    cosy: "morning-tea mixtape theatre airmail diner stained-glass player-two",
    night: "sun-moon star-chart starry fairy-lights night-train",
  },
  backdrop: {
    simple: "lilac peach mint dots hearts confetti",
    home: "cream library rain kitchen train nap diner bubbles candy",
    out: "gingham city harbour cabin meadow snow camp waves peaks lanterns desert reef petals",
    sky: "clouds sunset aurora stars moon orbit",
  },
  font: {
    script: "flourish script roundhand elegant diploma pen",
    hand: "handwritten notebook chalk felt marker blackboard",
    book: "storybook novel typewriter magazine modern engraved",
    play: "rounded bubble pixel blackletter poster party",
  },
  line: {
    simple: "thread heartbeat brush none",
    sewn: "ribbon pearls lace stitches",
    little: "vine cat garland waves stave",
    sky: "stars moons constellation plane",
  },
  story: {
    sweet: "favourite loved home best again butterflies safe lucky",
    play: "crush hoodies crime blanket jokes bite dishes",
    own: "own days none",
  },
};
const byKey = Object.fromEntries(Object.entries(OF).map(([what, groups]) => [what, Object.fromEntries(Object.entries(groups).flatMap(([group, keys]) => keys.split(" ").map((key) => [key, group])))]));

/** `items` in their groups, in the groups' order: `[{ key, label, items }]`, empty ones left out. */
export function grouped(what, items) {
  const known = WHAT[what];
  const place = (item) => (known.some(([key]) => key === item.group) ? item.group : (byKey[what][item.key] ?? "more"));
  return known.map(([key, label]) => ({ key, label, items: items.filter((item) => place(item) === key) })).filter((group) => group.items.length);
}
