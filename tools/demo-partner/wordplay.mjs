// mochi in the games made of words and drawings: meet in the middle, somewhere between, whisper grid, folded monsters and
// letter garden. A script has no ideas, so each has a small list and a plain rule for what to say; what it types is sealed
// as a `play` item like anybody's, checked first with the same check the app makes (shared/duo/).
// Each `move(ctx, view, me, seen)` answers the move to send, or null when there's nothing to do.
import { createHmac } from "node:crypto";
import { encodeStroke } from "../../shared/duo/drawing.js";
import { PANEL, cleanName, foldStrip } from "../../shared/duo/folded-monsters.js";
import { sameWord, wordForms, wordProblem } from "../../shared/duo/meet-in-the-middle.js";
import { clueProblem } from "../../shared/duo/somewhere-between.js";
import { whisperProblem } from "../../shared/duo/whisper-grid.js";
import { solve } from "../../shared/duo/_words/garden.js";
import { everydayIn } from "../../shared/duo/_words/everyday.js";
import { lexicon } from "../../shared/duo/_words/lexicon.js";

const rnd = (n) => Math.floor(Math.random() * n);
const oneOf = (list) => list[rnd(list.length)];
const bodyOf = async (ctx, id) => (id ? ((await ctx.item(id))?.body ?? null) : null);

// ---------- meet in the middle ----------

/** Words that go together: from the newest two, mochi takes one that lies near either. */
const NEAR = Object.freeze({
  summer: ["sun", "beach", "holiday", "ice cream", "sea", "picnic", "hot", "warm"],
  winter: ["snow", "cold", "ice", "christmas", "scarf", "cocoa", "blanket"],
  food: ["pizza", "cake", "soup", "bread", "apple", "cookie", "dinner", "breakfast", "snack", "cheese", "strawberry", "mochi"],
  water: ["sea", "rain", "river", "lake", "fish", "boat", "beach", "ice", "ocean", "tea"],
  home: ["house", "bed", "sofa", "kitchen", "door", "family", "window", "cosy", "blanket", "lamp"],
  animal: ["cat", "dog", "bird", "fish", "horse", "bear", "rabbit", "bunny", "mouse", "pet"],
  nature: ["tree", "flower", "forest", "mountain", "leaf", "garden", "grass", "bee", "bird"],
  night: ["moon", "star", "sleep", "dream", "dark", "bed", "party", "owl"],
  sky: ["cloud", "sun", "moon", "star", "bird", "plane", "rain", "blue"],
  love: ["heart", "kiss", "hug", "you", "us", "family", "flower", "wedding", "date", "together"],
  music: ["song", "dance", "guitar", "piano", "party", "radio", "sing"],
  travel: ["plane", "train", "car", "map", "holiday", "beach", "mountain", "city"],
});
const FIRST_WORDS = Object.freeze(["strawberry", "moon", "blanket", "beach", "cat", "picnic", "snow", "guitar", "garden", "cookie"]);
/** Words so wide that two people often end on them. */
const WIDE = Object.freeze(["love", "home", "food", "nature", "life", "summer", "happy", "together", "world", "day", "water", "night"]);

/** mochi's next word, from every word said so far (the newest pair last). */
export function middleWord(said) {
  const free = (word) => !wordProblem(word, said);
  if (!said.length) return oneOf(FIRST_WORDS);
  const near = (word) => Object.keys(NEAR).filter((wide) => sameWord(wide, word) || NEAR[wide].some((each) => sameWord(each, word)));
  const [a, b] = said.slice(-2).map(near);
  const both = (a ?? []).filter((wide) => b?.includes(wide));
  return [...both, ...(b ?? []), ...(a ?? []), ...WIDE, ...FIRST_WORDS].find(free) ?? null;
}
async function middleMove(ctx, view, me) {
  if (view.picked?.[me]) return null;
  const said = [];
  for (const pair of view.chain ?? []) for (const pick of [pair.a, pair.b]) said.push((await bodyOf(ctx, pick?.item))?.text ?? "");
  const key = (await bodyOf(ctx, view.key))?.key;
  const word = middleWord(said.filter(Boolean));
  if (!key || !word) return null;
  const tag = (text) => createHmac("sha256", Buffer.from(key, "base64url")).update(text).digest("base64url");
  const forms = wordForms(word);
  const item = await ctx.send("play", { game: "meet-in-the-middle", part: "word", text: word });
  return { type: "pick", round: view.round, item, tag: tag(forms.key), forms: forms.forms.slice(0, 6).map(tag), plural: forms.plural };
}

// ---------- somewhere between ----------

/** A clue that says plainly where on the dial it is, from the card's own two ends. */
export function dialClue({ left, right }, target) {
  const words = target < 15 ? `very “${left}”` : target < 42 ? `a bit “${left}”` : target <= 58 ? "right in the middle" : target <= 85 ? `a bit “${right}”` : `very “${right}”`;
  return clueProblem(words) ? (target < 42 ? "over on the left" : target > 58 ? "over on the right" : "right in the middle") : words;
}
/** Where a clue points: at the end it names, else somewhere around the middle. */
export function dialGuess({ left, right }, clue) {
  const words = String(clue ?? "").toLowerCase();
  const names = (end) => String(end ?? "").toLowerCase().split(/[^\p{L}]+/u).filter((word) => word.length > 3).some((word) => words.includes(word));
  const far = /\b(?:very|so|super|really|extremely|totally)\b/.test(words) ? 8 : 24;
  if (names(left) !== names(right)) return names(left) ? far : 100 - far;
  if (/\bleft\b/.test(words)) return far;
  if (/\bright\b(?! in)/.test(words)) return 100 - far;
  return 40 + rnd(21);
}
async function dialMove(ctx, view, me) {
  const card = view.card?.item ? await bodyOf(ctx, view.card.item) : view.card;
  if (view.phase === "clue" && view.giver === me) {
    const item = await ctx.send("play", { game: "somewhere-between", part: "clue", text: dialClue(card ?? {}, view.target ?? 50) });
    return { type: "clue", item };
  }
  if (view.phase === "guess" && view.giver !== me) return { type: "guess", value: dialGuess(card ?? {}, (await bodyOf(ctx, view.clue))?.text) };
  return null;
}

// ---------- whisper grid ----------

/** What the cards are, in one word each: mochi whispers the word both cards share, or one that fits the first. */
const KINDS = Object.freeze({
  swims: "beaver crab coral dolphin duck fish goldfish hippo jellyfish mermaid octopus otter oyster penguin puffin seahorse seal shrimp squid starfish swan tadpole turtle walrus whale",
  flies: "angel balloon bat bee butterfly dove dragon fairy firefly goose kite ladybug moth owl parrot peacock plane puffin robin rocket sparrow swan",
  furry: "alpaca bear beaver bunny camel cat chipmunk cow deer dog fawn fox goat hamster hedgehog horse kangaroo kitten koala lamb lion llama mole monkey moose mouse otter panda pig piglet pony puppy raccoon seal sheep sloth squirrel tiger wolf zebra",
  grows: "acorn bamboo blossom cactus clover daisy fern flower forest garden ivy lavender leaf lily lotus maple meadow moss mushroom palm petal pinecone poppy rose seed sprout sunflower tree tulip vine willow",
  sweet: "cake candy cocoa cookie cupcake donut honey honeycomb jam jelly lollipop macaron marble muffin pancake pie popsicle pudding sprinkle sundae waffle",
  fruity: "apple banana cherry coconut grape kiwi lemon mango melon peach pear plum",
  savoury: "bagel biscuit bread bun butter carrot cheese corn dumpling egg noodle pea peanut pickle pizza popcorn potato pretzel pumpkin radish ramen rice soup sushi toast",
  sips: "boba bowl coffee cup kettle milk mug spoon tea teacup teapot",
  wearable: "apron beanie boot bow bracelet cape crown glasses glove hat helmet hoodie jacket locket mask mitten necklace pajamas perfume purse raincoat ribbon ring scarf shell slipper sock sweater tiara towel",
  bedtime: "bed blanket cradle cushion lamp moon owl pajamas pillow plushie quilt sheep slipper star teddy",
  weather: "cloud frost icicle iceberg puddle rain rainbow snow snowflake snowman sun thunder tornado umbrella wave",
  building: "bakery barn bridge cabin castle cottage farm gate house igloo library palace tent tower treehouse windmill zoo",
  travels: "anchor backpack bike boat bus car compass globe island map passport plane postcard rocket scooter skates sled suitcase ticket tractor train wagon",
  musical: "bell drum flute guitar harp piano radio trumpet violin whistle",
  playful: "ball bubble carousel circus clown confetti dice doll domino hammock kite marble pinwheel puzzle robot sandbox seesaw skates slide swing yoyo yarn",
  magical: "crystal fairy genie ghost mermaid ninja pirate prince princess treasure unicorn wand wishbone witch wizard",
  outdoors: "beach campfire cave desert fountain lake meadow mountain oasis ocean park pebble pond river sand stone volcano waterfall",
  writes: "book comet crayon diary envelope eraser letter mailbox notebook pencil postcard stamp sticker",
});
const kindsOf = (card) => Object.keys(KINDS).filter((kind) => KINDS[kind].split(" ").includes(card));
/** One word for the two cards, as the app would let it through; null when none of mochi's fits. */
export function whisperFor([one, two], cards) {
  const shared = kindsOf(one).filter((kind) => kindsOf(two).includes(kind));
  return [...shared, ...kindsOf(one), ...kindsOf(two), "together", "cute", "favourite", "lovely"].find((word) => !whisperProblem(word, cards)) ?? null;
}
async function whisperMove(ctx, view, me) {
  const free = view.cards.map((_, at) => at).filter((at) => !view.bloomed[at] && !view.pulled[at]);
  if (view.phase === "clue" && view.giver === me) {
    const pairs = ["1", "2", "3"].map((mark) => free.filter((at) => view.mine[at] === mark)).filter((pair) => pair.length === 2);
    const words = pairs.map((pair) => pair.map((at) => view.cards[at]));
    // The pair whose cards have the most in common goes first.
    const best = words.sort((x, y) => Number(kindsOf(y[0]).some((k) => kindsOf(y[1]).includes(k))) - Number(kindsOf(x[0]).some((k) => kindsOf(x[1]).includes(k))))[0];
    const text = best && whisperFor(best, view.cards);
    if (!text) return null;
    return { type: "clue", item: await ctx.send("play", { game: "whisper-grid", part: "word", text }) };
  }
  if (view.phase === "plant" && view.giver !== me) {
    const heard = String((await bodyOf(ctx, view.clue?.item))?.text ?? "").toLowerCase();
    // Never the two it planted for nothing before; those the word might mean first.
    const tried = new Set((view.turns ?? []).filter((turn) => turn.at && turn.giver === view.giver && !turn.bloom).map((turn) => [...turn.at].sort((a, b) => a - b).join()));
    const fits = (at) => Number(kindsOf(view.cards[at]).some((kind) => kind === heard || KINDS[kind].split(" ").includes(heard)));
    const order = [...free].sort((a, b) => fits(b) - fits(a) || Math.random() - 0.5);
    for (let i = 0; i < order.length; i += 1) for (let j = i + 1; j < order.length; j += 1) if (!tried.has([order[i], order[j]].sort((a, b) => a - b).join())) return { type: "plant", at: [order[i], order[j]] };
    return free.length > 1 ? { type: "plant", at: free.slice(0, 2) } : null;
  }
  return null;
}

// ---------- folded monsters ----------

const TAU = Math.PI * 2;
const round = (cx, cy, rx, ry, from = 0, to = 1, n = 26) => Array.from({ length: n + 1 }, (_, i) => [cx + rx * Math.cos((from + ((to - from) * i) / n) * TAU), cy + ry * Math.sin((from + ((to - from) * i) / n) * TAU)]);
const straight = (x0, y0, x1, y1, n = 6) => Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n]);
const strokes = (lines) =>
  lines.map(([ink, size, points], n) => {
    let ms = 0;
    const timed = points.map(([x, y], i) => {
      if (i) ms += Math.min(240, Math.max(8, Math.hypot(x - points[i - 1][0], y - points[i - 1][1]) / 0.9));
      return [Math.round(x), Math.round(y), Math.round(ms)];
    });
    return encodeStroke({ ink, size, gapMs: n ? 200 : 0, points: timed });
  });
/** Where the last part's lines leave the fold (the strip's lowest points), so the next one goes on from there. */
export function foldEnds(strip) {
  const xs = [];
  for (const [, , x0, y0, ...rest] of strip ?? []) {
    let [x, y] = [x0, y0];
    if (y > 70) xs.push(x);
    for (let i = 0; i < rest.length; i += 3) {
      x += rest[i];
      y += rest[i + 1];
      if (y > 70) xs.push(x);
    }
  }
  const [left, right] = [Math.max(120, Math.min(...xs)), Math.min(880, Math.max(...xs))];
  return xs.length && right - left > 60 ? [left, right] : [400, 600];
}
/** mochi's part of a creature: a head with a leaf, a round body with a bow, or striped legs. */
export function monsterPart(part, [left, right] = [400, 600]) {
  if (part === 0)
    return strokes([
      [0, 1, round(500, 380, 270, 230, 0.35, 1.15, 40)],
      [0, 1, straight(415, 600, 410, PANEL)],
      [0, 1, straight(585, 600, 590, PANEL)],
      [3, 1, [...straight(500, 150, 520, 80), ...round(560, 70, 44, 26, 0.5, 1.5, 14)]],
      [0, 1, round(410, 370, 26, 26, 0.5, 1, 10)],
      [0, 1, round(590, 370, 26, 26, 0.5, 1, 10)],
      [1, 1, round(500, 440, 46, 34, 0, 0.5, 12)],
    ]);
  if (part === 1)
    return strokes([
      [0, 1, [...straight(left, 0, left - 10, 70), ...round(500, 360, 300, 260, 0.6, 0.32, 22)]],
      [0, 1, [...straight(right, 0, right + 10, 70), ...round(500, 360, 300, 260, 0.9, 1.18, 22)]],
      [1, 1, [...round(450, 200, 50, 34, 0, 1, 14), ...round(550, 200, 50, 34, 0.5, 1.5, 14)]],
      [4, 1, round(500, 380, 90, 90)],
      [0, 1, straight(400, 600, 400, PANEL)],
      [0, 1, straight(600, 600, 600, PANEL)],
    ]);
  return strokes([
    [0, 1, [...straight(left, 0, left - 20, 520), ...straight(left - 20, 520, left - 130, 560)]],
    [0, 1, [...straight(right, 0, right + 20, 520), ...straight(right + 20, 520, right + 130, 560)]],
    ...[120, 240, 360].flatMap((y) => [[2, 0, straight(left - 40, y, left + 40, y + 14)], [2, 0, straight(right - 40, y, right + 40, y + 14)]]),
    [1, 1, round(left - 90, 590, 60, 26)],
    [1, 1, round(right + 90, 590, 60, 26)],
  ]);
}
const MONSTERS = Object.freeze(["sir wobble", "professor snack", "leafy the third", "captain noodle", "lady threeparts"]);
async function monsterMove(ctx, view, me) {
  if (view.phase === "name") {
    if (view.named?.[me]) return null;
    return { type: "name", item: await ctx.send("play", { game: "folded-monsters", part: "name", text: cleanName(oneOf(MONSTERS)) }) };
  }
  if (view.phase !== "draw" || view.order?.[view.part] !== me) return null;
  const drawn = monsterPart(view.part, foldEnds((await bodyOf(ctx, view.strip))?.strokes));
  const item = await ctx.send("play", { game: "folded-monsters", part: "drawing", strokes: drawn });
  const strip = view.part < 2 ? await ctx.send("play", { game: "folded-monsters", part: "strip", strokes: foldStrip(drawn) }) : null;
  return { type: "draw", part: view.part, item, ...(strip ? { strip } : {}) };
}

// ---------- doodle post ----------

/** Capital letters as lines on a grid of 5 × 7 (x and y of each point, strokes apart by a bar). */
const LETTERS = Object.freeze({ a: "06 20 46|14 34", b: "06 00 30 41 42 33 03|33 44 45 36 06", c: "41 30 10 01 05 16 36 45", d: "06 00 20 42 44 26 06", e: "40 00 06 46|03 33", f: "40 00 06|03 33", g: "41 30 10 01 05 16 36 45 43 23", h: "00 06|40 46|03 43", i: "20 26", j: "40 45 36 16 05", k: "00 06|40 03 46", l: "00 06 46", m: "06 00 23 40 46", n: "06 00 46 40", o: "20 02 04 26 44 42 20", p: "06 00 30 41 42 33 03", q: "20 02 04 26 44 42 20|34 46", r: "06 00 30 41 42 33 03|23 46", s: "41 30 10 01 02 13 33 44 45 36 16 05", t: "00 40|20 26", u: "00 05 16 36 45 40", v: "00 26 40", w: "00 16 22 36 40", x: "00 46|40 06", y: "00 23 40|23 26", z: "00 40 06 46" });
/** A script can't draw a word it was just given, but it can write the first half of it: something to go by. */
export function wordHint(word) {
  const chars = [...String(word ?? "").toLowerCase()].slice(0, 16);
  const cell = Math.min(200, 880 / Math.max(1, chars.length));
  const [left, top, k] = [500 - (cell * chars.length) / 2, 420, (cell * 0.66) / 4];
  const shown = Math.ceil(chars.length / 2);
  return strokes(
    chars.flatMap((char, i) => {
      const x = left + i * cell + cell * 0.17;
      if (!LETTERS[char]) return [];
      if (i >= shown) return [[0, 1, straight(x, top + 6 * k, x + 4 * k, top + 6 * k)]];
      return LETTERS[char].split("|").map((line) => {
        const points = line.split(" ").map(([px, py]) => [x + Number(px) * k, top + Number(py) * k]);
        return [1, 1, points.flatMap((p, n) => (n ? straight(...points[n - 1], ...p).slice(1) : [p]))];
      });
    }),
  );
}

// ---------- letter garden ----------

/** A handful of short, everyday words, so there's something to beat. */
export function gardenWords(grid, size, most = 7) {
  const list = lexicon();
  const everyday = everydayIn(list);
  return solve(grid, size, list, { max: 5 })
    .filter(everyday)
    .sort((a, b) => a.length - b.length || Math.random() - 0.5)
    .slice(0, most);
}
function gardenMove(ctx, view, me) {
  const mine = view.rounds?.[me];
  if (!mine || mine.ended != null) return null;
  if (mine.began == null) return { type: "begin" };
  if (!mine.words?.length && view.grid) {
    const words = gardenWords(view.grid, view.size);
    if (words.length) return { type: "words", words };
  }
  return { type: "done" };
}

export const WORDPLAY = Object.freeze({
  "meet-in-the-middle": middleMove,
  "somewhere-between": dialMove,
  "whisper-grid": whisperMove,
  "folded-monsters": monsterMove,
  "letter-garden": gardenMove,
});
