// somewhere between: just for fun, one shared score. Each round shows a
// card with two opposite ends ("cosy ↔ chaotic") and hides a target somewhere on the dial between
// them. The clue-giver sees where it is and writes a little clue (something that sits right there);
// the other one drags the dial to where they think it is and locks it in. Closer is more points:
// bullseye 4, near 3, outer 2. Six rounds, taking turns giving the clue; 24 is perfect, 12 or more is
// "in sync". The pairs below are our own, written for this app (not from any card game or its list).
//
// Secrets: the current round's target (`state.secret.target`) shows only to that round's clue-giver;
// the guesser sees it in the round's reveal. The rest of the deck (`state.secret.deck`) never shows.
import { illegal, isSeat, other, randomInt, shuffled } from "./kit.js";

export const ROUNDS = 6;
export const IN_SYNC = 12;
export const CLUE_MAX = 40;
export const SIDE_MAX = 24;
/** Card changes (another card, or one you write) the clue-giver may make each round. */
export const CHANGES = 2;
/** How far from the target (0–100) still scores, closest first. */
export const BANDS = [
  { within: 4, points: 4 },
  { within: 11, points: 3 },
  { within: 18, points: 2 },
];
export const MAX_POINTS = BANDS[0].points * ROUNDS;

export function pointsFor(guess, target) {
  const off = Math.abs(guess - target);
  return BANDS.find((band) => off <= band.within)?.points ?? 0;
}

/** A target that keeps the bullseye on the dial. */
const randomTarget = (rng) => BANDS[0].within + randomInt(rng, 101 - 2 * BANDS[0].within);

/** Two ends of a spectrum: think of something that sits at a point between them. */
export const PAIRS = [
  ["cosy", "chaotic"],
  ["makes me sleepy", "wakes me right up"],
  ["a little cute", "way too cute"],
  ["calm", "zoomies"],
  ["soft", "crunchy"],
  ["sweet", "salty"],
  ["gentle", "dramatic"],
  ["shy", "bold"],
  ["smells lovely", "smells suspicious"],
  ["quiet", "noisy"],
  ["teeny", "enormous"],
  ["simple", "fancy"],
  ["old-timey", "futuristic"],
  ["comforting", "thrilling"],
  ["makes me cry", "makes me giggle"],
  ["a little treat", "a big treat"],
  ["a morning thing", "a midnight thing"],
  ["summery", "wintery"],
  ["cat energy", "dog energy"],
  ["princess", "gremlin"],
  ["easy to share", "hard to share"],
  ["best alone", "best together"],
  ["fine over video call", "has to be in person"],
  ["worth a long flight", "not worth leaving bed"],
  ["first-date food", "hundredth-date food"],
  ["swoony", "not swoony at all"],
  ["tastes like childhood", "tastes grown-up"],
  ["pets would love it", "pets would hate it"],
  ["a snack", "a whole meal"],
  ["breakfast-y", "dessert-y"],
  ["sticky", "slippery"],
  ["fluffy", "spiky"],
  ["pastel", "neon"],
  ["lazy sunday", "busy monday"],
  ["a safe pick", "a total gamble"],
  ["needs a nap after", "gives you energy"],
  ["sounds yummy", "sounds odd to eat"],
  ["would wear it", "would never wear it"],
  ["sidekick energy", "main character energy"],
  ["silly", "serious"],
  ["a gift for a baby", "a gift for a grandma"],
  ["best warm", "best cold"],
  ["a rainy-day thing", "a sunny-day thing"],
  ["city", "countryside"],
  ["beachy", "mountainy"],
  ["a little sweet", "sugar overload"],
  ["melts my heart", "doesn’t move me"],
  ["makes me squeal", "makes me shrug"],
  ["easy to hide", "impossible to hide"],
  ["fits in a pocket", "needs a truck"],
  ["a whisper", "a shout"],
  ["wholesome", "a little feral"],
  ["soup weather", "ice cream weather"],
  ["fun to say", "boring to say"],
  ["ugly-cute", "pretty-cute"],
  ["timeless", "so last year"],
  ["a homebody thing", "an always-out thing"],
  ["no effort", "all the effort"],
  ["over in a blink", "takes forever"],
  ["a forgivable crime", "an unforgivable crime"],
  ["a pet you’d cuddle", "a pet you’d admire"],
  ["a sweet gift", "a funny gift"],
  ["makes you blush", "makes you laugh"],
  ["anyone could do it", "needs lessons"],
  ["a bed snack", "a fancy dinner"],
  ["comfy", "stylish"],
  ["sleepover", "wedding"],
  ["for kids", "for grown-ups"],
  ["best fresh", "best as leftovers"],
  ["a pet’s name", "a person’s name"],
  ["a good-morning text", "a good-night text"],
  ["an inside joke", "everyone gets it"],
  ["cute mascot", "scary monster"],
  ["spa day", "theme park day"],
  ["healing", "exhausting"],
  ["pinky promise", "legally binding"],
  ["a tiny gesture", "a grand gesture"],
  ["needs a hug", "needs some space"],
  ["soft-spoken", "chatterbox"],
  ["yum", "yuck"],
  ["very couple-y", "not couple-y at all"],
  ["cheesy", "cool"],
  ["fridge-magnet art", "museum art"],
  ["kitten", "lion"],
  ["sparkly", "matte"],
  ["cuddly", "prickly"],
  ["a quick fix", "a big project"],
  ["a fun surprise", "a scary surprise"],
  ["easy to draw", "hard to draw"],
  ["smells like home", "smells like adventure"],
  ["one bite", "all-you-can-eat"],
  ["sounds romantic", "sounds unromantic"],
  ["lasts a day", "lasts a lifetime"],
  ["lullaby", "party anthem"],
  ["tidy", "messy"],
  ["cheap and cheerful", "a splurge"],
  ["nostalgic", "brand new"],
  ["bouncy", "floppy"],
  ["slow and cosy", "fast and fun"],
  ["a little nervous", "totally relaxed"],
  ["wise", "silly goose"],
  ["would cuddle it", "would run from it"],
  ["tame", "wild"],
  ["everyone knows it", "nobody’s heard of it"],
  ["good luck", "bad luck"],
  ["elegant", "goofy"],
  ["dreamy", "down to earth"],
  ["perfect for a picnic", "terrible for a picnic"],
  ["smells like flowers", "smells like snacks"],
  ["a little spooky", "very spooky"],
  ["a soothing sound", "an annoying sound"],
  ["better with age", "best when new"],
  ["a lucky find", "a total disaster"],
  ["easy to wrap", "impossible to wrap"],
  ["good in a sandwich", "bad in a sandwich"],
  ["small talk", "deep talk"],
  ["keep it secret", "tell everyone"],
  ["a weekday thing", "a weekend thing"],
  ["cartoon", "real life"],
  ["a perfect nap spot", "a terrible nap spot"],
  ["wins a cuteness contest", "wins a strength contest"],
  ["handmade", "high-tech"],
  ["plain", "extra"],
  ["a small step", "a big leap"],
  ["easy to remember", "easy to forget"],
  ["calm in a scary film", "first to scream"],
  ["a dream roommate", "a chaotic roommate"],
  ["polite", "cheeky"],
  ["a cuddle bug", "a free spirit"],
  ["a cosy hobby", "an extreme sport"],
  ["sounds like a sneeze", "sounds like a song"],
  ["best with friends", "best just us two"],
  ["clean fun", "messy fun"],
  ["jiggly", "solid"],
  ["huggable", "not huggable"],
  ["smells like a bakery", "smells like a gym"],
  ["dainty", "chunky"],
  ["first-crush feeling", "old-married feeling"],
  ["a tiny adventure", "an epic quest"],
  ["never gets old", "old after once"],
  ["a little lazy", "super productive"],
  ["useful", "just pretty"],
  ["worth the wait", "not worth the wait"],
  ["mild weather", "wild weather"],
  ["squishy", "rock hard"],
  ["everyday", "once in a lifetime"],
  ["belongs in a café", "belongs in a castle"],
  ["magical", "ordinary"],
  ["springy", "autumn-y"],
  ["minty", "chocolatey"],
  ["fit for a fairy", "fit for a giant"],
  ["bedtime story", "action movie"],
  ["sleeps in", "early bird"],
  ["would queue for it", "wouldn’t queue for it"],
  ["brave", "scaredy-cat"],
  ["slow dance", "jumping around"],
  ["an instant reply", "a slow, sweet reply"],
  ["a quiet giggle", "a loud laugh"],
  ["date night", "lazy night in"],
  ["made with love", "made in a factory"],
  ["a little bit nerdy", "super nerdy"],
  ["photogenic", "camera shy"],
  ["a sticker", "a statue"],
];

/** Lowercase and plain spaces, for comparing two ends. */
const plain = (text) => String(text ?? "").normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
/** A typed bit of text, trimmed to one line (NFC, so iOS's "…" stays one letter, as it was typed). */
const line = (text) => String(text ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
/** Letters count as characters the way a person would (an emoji is one). */
const length = (text) => [...text].length;

function nextCard(state, rng) {
  const deck = [...state.secret.deck];
  const index = deck.length ? deck.shift() : randomInt(rng, PAIRS.length);
  const [left, right] = PAIRS[index];
  return { card: { left, right }, deck };
}

export default {
  id: "somewhere-between",
  kind: "fun",
  title: "somewhere between",

  setup({ first, starter, rng }) {
    // Enough cards for six rounds and every change; none repeats within a match.
    const deck = shuffled(
      PAIRS.map((_, i) => i),
      rng,
    ).slice(0, ROUNDS * (CHANGES + 1));
    const [index, ...rest] = deck;
    const [left, right] = PAIRS[index];
    return {
      rounds: ROUNDS,
      round: 0,
      first,
      starter: starter ?? first,
      // Moves so far, and the newest one ({ by, what }), so a notification knows what happened.
      moves: 0,
      last: null,
      giver: first,
      phase: "clue",
      card: { left, right },
      changes: 0,
      clue: null,
      history: [],
      score: 0,
      secret: { target: randomTarget(rng), deck: rest },
    };
  },

  turn(state) {
    if (state.phase === "clue") return state.giver;
    if (state.phase === "guess") return other(state.giver);
    return null;
  },

  move(state, { seat, move, rng, now }) {
    if (!isSeat(seat)) illegal("who’s that?");
    const type = move?.type;
    const giving = seat === state.giver;

    if (type === "swap" || type === "card") {
      if (!giving) illegal("they’re choosing the card ♡");
      if (state.phase !== "clue") illegal("the clue is already sent ♡");
      if (state.changes >= CHANGES) illegal("that’s all the new cards this round ♡");
      let card;
      let deck = state.secret.deck;
      if (type === "swap") ({ card, deck } = nextCard(state, rng));
      else {
        if (typeof move.left !== "string" || typeof move.right !== "string") illegal("write both ends ♡");
        const left = line(move.left);
        const right = line(move.right);
        if (!left || !right) illegal("write both ends ♡");
        if (length(left) > SIDE_MAX || length(right) > SIDE_MAX) illegal(`${SIDE_MAX} letters at most for each end ♡`);
        if (plain(left) === plain(right)) illegal("make the two ends different ♡");
        card = { left, right, own: seat };
      }
      return { state: { ...state, card, changes: state.changes + 1, moves: state.moves + 1, last: { by: seat, what: type }, secret: { target: randomTarget(rng), deck } } };
    }

    if (type === "clue") {
      if (state.phase !== "clue") illegal("the clue is already sent ♡");
      if (!giving) illegal("it’s their turn to give the clue ♡");
      const clue = typeof move.text === "string" ? line(move.text) : "";
      if (!clue) illegal("write a little clue ♡");
      if (length(clue) > CLUE_MAX) illegal(`${CLUE_MAX} letters at most ♡`);
      // Numbers alone ("50!", "~50", "50 ♡", "½") would just be the answer; an emoji clue is fine.
      if (/\p{N}/u.test(clue) && !/\p{L}/u.test(clue)) illegal("words, not numbers ♡");
      return { state: { ...state, clue, phase: "guess", clueAt: now, moves: state.moves + 1, last: { by: seat, what: "clue" } } };
    }

    if (type === "guess") {
      if (state.phase !== "guess") illegal(giving ? "write your clue first ♡" : "wait for their clue ♡");
      if (giving) illegal("they’re the one guessing ♡");
      const value = move.value;
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100) illegal("move the dial ♡");
      const guess = Math.round(value);
      const target = state.secret.target;
      const points = pointsFor(guess, target);
      const entry = { round: state.round, giver: state.giver, card: state.card, clue: state.clue, target, guess, points };
      const history = [...state.history, entry];
      const score = state.score + points;
      const round = state.round + 1;
      const counted = { moves: state.moves + 1, last: { by: seat, what: "guess" } };
      if (round >= state.rounds) {
        const finished = { ...state, ...counted, history, score, round, phase: "done", clue: null, secret: { target: null, deck: [] } };
        return { state: finished, done: { won: score >= IN_SYNC, score, of: MAX_POINTS } };
      }
      const { card, deck } = nextCard(state, rng);
      return {
        state: { ...state, ...counted, history, score, round, giver: other(state.giver), phase: "clue", card, changes: 0, clue: null, clueAt: null, secret: { target: randomTarget(rng), deck } },
      };
    }
    illegal("that move isn’t part of somewhere between");
  },

  /** Everything but the deck; the target only for this round's clue-giver (or once it's over). */
  view(state, seat, { done } = {}) {
    const { secret, ...rest } = state;
    const seesTarget = !done && state.phase !== "done" && seat === state.giver;
    return { ...rest, target: seesTarget ? secret.target : null };
  },

  end: (state) => ({ score: state.score, of: MAX_POINTS }),

  /**
   * The words on the other phone's notification; null when this move needn't buzz them. A clue
   * always goes (it's their turn). A new card, or a guess (the guesser writes the next clue at
   * once), stays quiet, except as the opening move, which carries the invite.
   */
  notify({ state, by, to, names, what, done }) {
    const who = names?.[by] ?? "they";
    const invite = `${who} wants to play somewhere between ♡`;
    if (what === "start") return { title: invite, body: state.giver === to ? "you give the first clue ♡" : `${who} is thinking of a clue…` };
    if (what === "done") return { title: "somewhere between", body: done?.won ? `${done.score} of ${MAX_POINTS} together, so in sync ♡` : `${done?.score ?? 0} of ${MAX_POINTS} together ♡ again?` };
    const last = state.last;
    if (!last || last.by !== by) return null;
    const opening = state.moves === 1 && by === state.starter;
    const card = `${state.card.left} ↔ ${state.card.right}`;
    if (last.what === "clue") return opening ? { title: invite, body: `a clue for you: “${state.clue}” · ${card}` } : { title: `a clue from ${who} ♡`, body: `“${state.clue}” · ${card}` };
    // Swapping the card stays quiet: the clue itself is the news.
    return null;
  },
};
