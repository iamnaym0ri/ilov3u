// Whisper grid's plain helpers: the numbers, and whether a clue is fair.
// The rules (shared/duo/whisper-grid.js) and the screen both import this file; the screen checks a
// clue as it's typed, and the server checks it again (also against the word list, for compounds).

// Phase 7b (the redesign, MIGRATION-MAP decision 2): a 4×6 garden of pairs.
export const ROWS = 4;
export const COLUMNS = 6;
export const CARDS = ROWS * COLUMNS;
/** Pairs on each key; the two keys never share a card. */
export const PAIRS = 3;
export const TOTAL_PAIRS = 2 * PAIRS;
/** Weeds on each key (never a pair card of either key). */
export const WEEDS = 2;
/** The dew: each whisper takes a drop, each weed pulled one more. */
export const DEW = 12;
export const CLUE_MAX = 20;

/** A typed clue as it's stored: lowercase, trimmed, straight apostrophes, accents off (café → cafe). */
export const cleanClue = (raw) =>
  String(raw ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[‘’ʼ`]/g, "'");

/** Why a clue (already cleaned) isn't one word, or null when it is. */
export function clueShape(clue) {
  if (!clue) return "type one word";
  if (/\s/.test(clue)) return "just one word ♡";
  if (clue.length > CLUE_MAX) return "a shorter word?";
  if (!/^[a-z]+(?:['-][a-z]+)*$/.test(clue)) return "letters only ♡";
  if (clue.replace(/['-]/g, "").length < 2) return "a longer word?";
  return null;
}

// Plurals that don't just add an s.
const IRREGULAR = {
  mice: "mouse",
  geese: "goose",
  feet: "foot",
  teeth: "tooth",
  children: "child",
  people: "person",
  oxen: "ox",
  cacti: "cactus",
  octopi: "octopus",
  fungi: "fungus",
  dice: "die",
  leaves: "leaf",
  wolves: "wolf",
  scarves: "scarf",
  shelves: "shelf",
  elves: "elf",
  calves: "calf",
  halves: "half",
  loaves: "loaf",
  hooves: "hoof",
  knives: "knife",
  wives: "wife",
  lives: "life",
  thieves: "thief",
};

/** "kittens" → "kitten", "peaches" → "peach", "puppies" → "puppy", "mice" → "mouse", "snowmen" → "snowman". */
export function stem(word) {
  if (Object.hasOwn(IRREGULAR, word)) return IRREGULAR[word];
  if (word.length > 4 && word.endsWith("men")) return `${word.slice(0, -3)}man`;
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && /(ches|shes|sses|xes|zes|oes)$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

// Endings that only make another form of the same word (rosy, snowy, farmer, duckling, piglet).
const ENDING = /^(?:y|ie|ies|ier|iest|er|ers|est|ed|ing|ings|ish|ly|let|lets|ling|lings|s|es|ful|less|like)$/;
/**
 * Whether `whole` is `part` with one of those endings ("rose" → "rosy", "snow" → "snowy"). Words of
 * three letters or fewer are left to their plurals and nouns.js FORMS: their endings are mostly
 * chance (pop → poppy, lad → lady, see → seed).
 */
function derived(whole, part) {
  if (part.length <= 3 || whole.length < part.length || whole === part) return false;
  if (whole.length > part.length && whole.startsWith(part)) {
    let rest = whole.slice(part.length);
    if (rest.length > 1 && rest[0] === part.at(-1)) rest = rest.slice(1);
    if (ENDING.test(rest)) return true;
  }
  // A silent e dropped before the ending: rose → rosy, dove → doves is the plural rule's.
  if (part.endsWith("e") && whole.startsWith(part.slice(0, -1))) {
    const rest = whole.slice(part.length - 1);
    if (/^[aeiouy]/.test(rest) && ENDING.test(rest)) return true;
  }
  return false;
}

/**
 * Whether `whole` is `part` joined to another everyday word ("goldfish" = gold + fish). The leftover
 * must be an everyday word (everyday.js), so chance spellings stay fair: pig·eon, car·toon, star·ted.
 */
function joined(whole, part, everyday) {
  if (part.length < 3 || whole === part) return false;
  // Short cards join by chance all the time (pig·eon, car·pet, plum·met): ask for a longer leftover.
  if (whole.startsWith(part)) {
    const rest = whole.slice(part.length);
    if (rest.length >= (part.length <= 3 ? 4 : 3) && (everyday(rest) || everyday(stem(rest)))) return true;
  }
  // …and a word ending in a short card is almost never about it (import·ant, ele·phant, pleas·ant).
  if (part.length >= 4 && whole.endsWith(part)) {
    const rest = whole.slice(0, -part.length);
    if (rest.length >= 3 && everyday(rest)) return true;
  }
  return false;
}

/**
 * The card a clue gives away, or null. A clue can't be:
 * - a card, its plural (kittens, mice, snowmen) or another form of it (rosy, snowy; for short cards
 *   only the forms nouns.js FORMS lists: sunny, owlet, piglet);
 * - a part of a compound card, or that part's plural or form (cup or cakes for cupcake), from each
 *   card's own list of parts (nouns.js PARTS: so "den" for garden or "key" for monkey are fine);
 * - with `everyday` (everyday.js), a compound of a card and another everyday word (goldfish for fish).
 * The whisper box checks with the same function (it loads the lists while you type), so the server
 * agrees with what the screen said.
 */
export function clueClash(clue, cards, { everyday = null, parts = {}, forms = {}, fair = null } = {}) {
  const plain = clue.replace(/['-]/g, "");
  const base = stem(plain);
  // Words that only look like a card's form by chance (belly isn't a bell, corner isn't corn).
  if (fair?.has(plain) && !cards.includes(plain)) return null;
  const pieces = clue.includes("-") ? clue.split(/['-]/) : [];
  const same = (word, other) => word === other || stem(word) === stem(other) || derived(word, other) || derived(other, word);
  for (const card of cards) {
    if (same(plain, card) || same(base, card)) return card;
    const listed = forms[card] ?? [];
    if (listed.includes(plain) || listed.includes(base)) return card;
    if (pieces.some((piece) => piece.length >= 2 && (same(piece, card) || listed.includes(piece)))) return card;
    for (const part of parts[card] ?? []) if (same(plain, part) || same(base, part)) return card;
    if (everyday && (joined(plain, card, everyday) || joined(base, card, everyday))) return card;
  }
  return null;
}
