// doodle post: one of you draws a word, the other watches it replay
// stroke by stroke and guesses it from a bank of letters. Right: you both get the word's points and
// swap. "I give up" ends the run; the score is the run's points (harder words are worth more).
// The words, the rules and the drawings are this app's own.
import { illegal, other, randomInt, shuffled } from "./kit.js";
import { checkDrawing } from "./drawing.js";

/** The page is square: 1000 × 1000 units. */
export const SIDE = 1000;
/** One drawing's most: a full, happy doodle is ~2–8 KB; these only stop something odd. */
export const LIMITS = { chars: 32_000, strokes: 400, points: 6_000 };
/** Older doodles in the run keep their drawings while they fit in this much (then just the word). */
const KEEP_CHARS = 56_000;
const KEEP_ROUNDS = 40;
const TRIES_KEPT = 24;
const LONGEST_DRAW_MS = 60 * 60_000;

export const TIERS = [
  { id: "easy", points: 1, a: "an easy" },
  { id: "medium", points: 2, a: "a medium" },
  { id: "hard", points: 3, a: "a hard" },
];

// Our own list, written for the two of them: things you can draw in a minute, cute where possible.
// Letters a–z and single spaces only, at most ten letters (the letter bank has room for 14 tiles).
const list = (text) => text.trim().split(/\s*,\s*/);
export const WORDS = {
  easy: list(`
    apple, banana, cherry, lemon, pear, grapes, carrot, egg, cookie, donut, cupcake, cake, candy,
    lollipop, ice cream, pizza, cheese, bread, toast, strawberry, watermelon, orange, peach, corn,
    pumpkin, milk, cat, dog, bunny, duck, fish, frog, bee, snail, bird, pig, mouse, owl, bear, chick,
    worm, snake, kitten, sun, moon, star, cloud, rainbow, flower, tree, leaf, heart, mushroom,
    cactus, tulip, snowflake, raindrop, shell, house, car, boat, ball, balloon, kite, hat, sock,
    shoe, cup, key, book, bed, chair, door, clock, lamp, phone, gift, bow, ring, crown, bell, candle,
    spoon, umbrella, glasses, smile, eye, hand, foot, nose, tooth, bone, drum, tent, flag, pencil,
    envelope, mitten, scarf, dress, shirt, crayon, lightbulb, pillow, ladder, window, table, broom,
    basket, button, bubble, sandwich, fork, teacup, lips, bowl
  `),
  medium: list(`
    snowman, penguin, octopus, turtle, giraffe, elephant, whale, dolphin, jellyfish, butterfly,
    ladybug, hedgehog, koala, panda, unicorn, sloth, fox, raccoon, hamster, puppy, squirrel, lion,
    zebra, monkey, flamingo, swan, crab, shark, seahorse, starfish, mermaid, dragon, sushi, ramen,
    dumpling, bubble tea, popcorn, pancakes, waffle, burger, fries, hot dog, taco, rice ball,
    macaron, croissant, pretzel, pineapple, avocado, noodles, spaghetti, candy cane, teapot,
    rocket, guitar, piano, camera, headphones, backpack, suitcase, lighthouse, castle, bicycle,
    train, airplane, robot, ghost, snow globe, mailbox, teddy bear, bathtub, toothbrush,
    sandcastle, volcano, island, igloo, firework, lantern, anchor, paintbrush, scissors, magnet,
    swing, carousel, parachute, submarine, scooter, treehouse, windmill, campfire, picnic, hammock,
    telescope, trophy, magic wand, beehive, bird nest, acorn, bouquet, hourglass, snowball,
    sunglasses, rubber duck, toaster, frying pan, alien, fairy, pirate ship, rain boots, alarm clock
  `),
  hard: list(`
    jet lag, video call, homesick, sleepover, stargazing, daydream, first date, slow dance,
    heartbeat, sunrise, sunset, snow day, tickle, sneeze, hiccups, yawn, wink, blush, giggle, cuddle,
    hug, kiss, nap, dream, secret, surprise, moonlight, wishbone, love letter, time zone, airport,
    passport, postcard, good night, crush, sleepwalk, high five, promise, pillow fort, game night,
    movie night, road trip, rainy day, wish, shadow, reflection, jealous, grumpy, nervous, dizzy,
    shy, lost, music, birthday, weekend, snore, bubble bath, breakfast, photo booth, karaoke,
    selfie, piggyback, lullaby, missing you, far away, together, forever, sweet tooth, thunder,
    pajamas, bedtime, echo, gravity, sleepyhead, pen pal, spring, autumn, winter, summer,
    tiny house, best friend, peekaboo
  `),
};

const DECOYS = "aaabcdeeeefghiiijklmnnooopqrrssstttuuvwy";
const letters = (word) => word.replace(/[^a-z]/g, "");
export const patternOf = (word) => word.split(" ").map((part) => part.length);

/** The letter bank: the word's letters plus a few others, shuffled (12 tiles, or 14 for a long word). */
export function bankFor(word, rng) {
  const own = [...letters(word)];
  const size = own.length <= 8 ? 12 : 14;
  const extra = Array.from({ length: Math.max(0, size - own.length) }, () => DECOYS[randomInt(rng, DECOYS.length)]);
  return shuffled([...own, ...extra], rng);
}

/** Three words to choose from (one per tier), none used yet in this run. */
function deal(rng, used) {
  return TIERS.map(({ id }) => {
    const fresh = WORDS[id].filter((word) => !used.includes(word));
    const from = fresh.length ? fresh : WORDS[id];
    return from[randomInt(rng, from.length)];
  });
}

/** Can `guess` (letters only) be spelled from the bank's tiles? */
function fromBank(guess, bank) {
  const left = [...bank];
  for (const letter of guess) {
    const at = left.indexOf(letter);
    if (at < 0) return false;
    left.splice(at, 1);
  }
  return true;
}

/** Keeps the finished doodles of a run within KEEP_CHARS: the oldest give up their drawings first. */
function keep(rounds) {
  const out = rounds.slice(-KEEP_ROUNDS).map((round) => ({ ...round }));
  let total = out.reduce((sum, round) => sum + (round.drawing ? JSON.stringify(round.drawing).length : 0), 0);
  for (const round of out) {
    if (total <= KEEP_CHARS) break;
    if (!round.drawing) continue;
    total -= JSON.stringify(round.drawing).length;
    round.drawing = null;
  }
  return out;
}

const guesserOf = (state) => other(state.drawer);
const tierOf = (id) => TIERS.find((tier) => tier.id === id) ?? TIERS[0];

function step(state, { seat, move, rng }) {
  const type = move?.type;
  const drawer = state.drawer;
  const guesser = guesserOf(state);
  if (type === "pick" || type === "reroll" || type === "draw") {
    if (seat !== drawer) illegal(state.phase === "guess" ? "it’s your turn to guess ♡" : "they’re drawing this one ♡");
  } else if (type === "guess" || type === "pass") {
    if (seat !== guesser) illegal(state.phase === "guess" ? "they’re guessing your doodle ♡" : "it’s your turn to draw ♡");
    if (state.phase !== "guess") illegal("the doodle isn’t here yet ♡");
  } else illegal("that isn’t a doodle post move");

  if (type === "reroll") {
    if (state.phase !== "pick") illegal("you’ve already picked ♡");
    if (state.rerolled) illegal("one new set of words per turn ♡");
    const used = [...state.secret.used, ...state.secret.choices];
    return { state: { ...state, rerolled: true, secret: { ...state.secret, choices: deal(rng, used) } } };
  }

  if (type === "pick") {
    if (state.phase !== "pick") illegal("you’ve already picked ♡");
    const choice = move.choice;
    if (!Number.isInteger(choice) || choice < 0 || choice >= TIERS.length) illegal("pick one of the three words");
    const word = state.secret.choices[choice];
    return {
      state: {
        ...state,
        phase: "draw",
        tier: TIERS[choice].id,
        secret: { ...state.secret, word, choices: null, bank: bankFor(word, rng) },
      },
    };
  }

  if (type === "draw") {
    if (state.phase === "pick") illegal("pick a word first ♡");
    if (state.phase !== "draw") illegal("this doodle is already posted ♡");
    const drawing = checkDrawing(move.strokes, { height: SIDE, limits: LIMITS });
    const ms = Number.isFinite(move.ms) ? Math.round(Math.min(LONGEST_DRAW_MS, Math.max(0, move.ms))) : 0;
    const { bank, ...secret } = state.secret;
    // The doodle is posted: now the guesser gets the blanks and the letters.
    return { state: { ...state, phase: "guess", drawing, drawnMs: ms, pattern: patternOf(state.secret.word), bank, tries: [], triesCount: 0, secret } };
  }

  const word = state.secret.word;
  if (type === "pass") {
    const lost = { word, by: drawer, tier: state.tier, points: 0, guessed: false, tries: state.triesCount, drawing: state.drawing };
    const rounds = keep([...state.rounds, lost]);
    const done = { won: state.points > 0, score: state.points, rounds: state.round - 1, word, ended: "passed" };
    // The doodle lives on in the run's gallery (`rounds`), not twice.
    return { state: { ...state, phase: "over", drawing: null, rounds, last: { word, by: drawer, guessedBy: null, points: 0, tries: state.triesCount }, secret: { ...state.secret, choices: null } }, done };
  }

  // A guess.
  const guess = typeof move.guess === "string" ? letters(move.guess.toLowerCase()) : "";
  const want = letters(word);
  if (guess.length !== want.length) illegal("fill in every blank ♡");
  if (!fromBank(guess, state.bank)) illegal("use the letters below ♡");
  if (guess !== want) {
    // Not it: noted, so the drawer can see the funny guesses. Guess as often as you like.
    let at = 0;
    const shown = patternOf(word)
      .map((length) => guess.slice(at, (at += length)))
      .join(" ");
    return { state: { ...state, tries: [...state.tries, shown].slice(-TRIES_KEPT), triesCount: state.triesCount + 1 } };
  }
  const tier = tierOf(state.tier);
  const finished = { word, by: drawer, tier: tier.id, points: tier.points, guessed: true, tries: state.triesCount + 1, drawing: state.drawing };
  const used = [...state.secret.used, word];
  return {
    state: {
      ...state,
      drawer: guesser,
      phase: "pick",
      round: state.round + 1,
      points: state.points + tier.points,
      rerolled: false,
      tier: null,
      pattern: null,
      bank: null,
      drawing: null,
      drawnMs: 0,
      tries: [],
      triesCount: 0,
      last: { word, by: drawer, guessedBy: seat, points: tier.points, tries: state.triesCount + 1 },
      rounds: keep([...state.rounds, finished]),
      secret: { choices: deal(rng, used), word: null, used },
    },
  };
}

export default {
  id: "doodle-post",
  kind: "fun",
  title: "doodle post",
  best: "high",
  setup({ first, starter = first, rng }) {
    return {
      starter,
      moves: 0,
      drawer: first,
      phase: "pick",
      round: 1,
      points: 0,
      rerolled: false,
      tier: null,
      pattern: null,
      bank: null,
      drawing: null,
      drawnMs: 0,
      tries: [],
      triesCount: 0,
      last: null,
      rounds: [],
      secret: { choices: deal(rng, []), word: null, used: [] },
    };
  },
  turn: (state) => (state.phase === "guess" ? guesserOf(state) : state.phase === "over" ? null : state.drawer),
  // The next run starts with whoever didn't draw last (a give-up hands the pencil over; a run
  // stopped while picking starts with the one who was about to draw). The engine passes it as `first`.
  nextFirst(state, row) {
    const last = state.phase === "pick" ? state.rounds?.at(-1)?.by : state.drawer;
    if (last === "a" || last === "b") return other(last);
    return row?.first ?? state.drawer;
  },
  move(state, context) {
    const outcome = step(state, context);
    // Counted so the very first move (which carries the "wants to play" invite) can be told apart.
    return { ...outcome, state: { ...outcome.state, moves: (state.moves ?? 0) + 1 } };
  },
  view(state, seat, { done }) {
    const { secret, ...all } = state;
    if (done) return { ...all, word: secret.word, choices: null };
    // The run's gallery is for the end; until then each finished doodle travels as its word alone.
    const open = { ...all, rounds: state.rounds.map((round) => (round.drawing ? { ...round, drawing: null } : round)) };
    if (seat === state.drawer) {
      const word = secret.word;
      return { ...open, word, choices: state.phase === "pick" ? secret.choices : null, pattern: word ? patternOf(word) : null, bank: state.bank ?? secret.bank ?? null };
    }
    return { ...open, word: null, choices: null };
  },
  // Stopped from the ⋯ menu: a run with points still counts; an empty one neither counts nor breaks a streak.
  end: (state) => ({ score: state.points, won: state.points > 0 ? true : null, rounds: state.round - 1 }),
  // The engine sends whatever this returns (undefined: only its own "your turn" when the turn passes
  // to them). Never the word before the end.
  notify({ state, by, to, names, what, done }) {
    const from = names[by] ?? "they";
    if (what === "start") {
      return {
        title: `${from} wants to play doodle post ♡`,
        body: to === state.drawer ? "you draw first: pick a word ✎" : `${from} draws first, a doodle is on its way ✎`,
      };
    }
    if (what === "done") {
      if (done?.ended !== "passed") return undefined;
      const run = state.points ? ` · ${state.points} point${state.points === 1 ? "" : "s"} together` : "";
      return { title: "doodle post", body: `${from} couldn’t guess it this time, it was “${done.word}” ♡${run}` };
    }
    // Picking a word or asking for new ones stays quiet: the posted doodle is the news (one push, not two).
    if (by === state.drawer && state.phase !== "guess") return null;
    // Just posted (not a wrong guess, not a new round): the one push that matters.
    if (state.phase === "guess" && by === state.drawer && to === guesserOf(state) && state.triesCount === 0) {
      const tier = tierOf(state.tier);
      return { title: `${from} sent you a doodle ✉︎`, body: `${tier.a} one (${tier.points} ♡), can you guess it?` };
    }
    return undefined;
  },
};
