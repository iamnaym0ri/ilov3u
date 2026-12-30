// Every game the app has (phase 7a; MIGRATION-MAP §3), for the server and the phones alike:
// - `tags`: §3's tags; "similar games" share one, ordered by how often each is played (decision 7);
// - `result`: the fields a finished solo game reports (`POST /me/games/:game/finish`), each with the
//   range the server accepts (a number's [min, max], a list of known values, or "bool"). Anything
//   else is refused: no free text and no addresses (pictures in a game's data are bundled assets or
//   sealed media only);
// - `best`: the result field kept as the person's best, per space only (no board across spaces);
// - `rewards`: the stickers the server gives from a finished game or match. The phone never names a
//   sticker: the server checks `when` against the report and its own counts. Each reward is given
//   once per person (it says who earned it in the space's sticker book).
//
// `when` (every key must hold): `finished: n` (finished games, this one included, counted by the
// server), `atLeast: { field: n }`, `equals: { field: value }`, and `distinct: { field, count,
// atLeast? }` (different values of `field` this person has finished, from the game's own list; with
// `atLeast`, only finishes that reached it count, e.g. a song cleared at 70% or better).
//
// Two-player games (`kind: "duo"`) finish on the server; their reward is the first match the two of
// them finish together (not one given up before a move, nor one that expired).

export const TAGS = Object.freeze(["calm", "quick", "words", "drawing", "memory", "logic", "reflex", "luck", "creative", "live", "async"]);

const reward = (id, sticker, reason, when) => Object.freeze({ id, sticker, reason, when: Object.freeze(when) });
const solo = (id, tags, extra = {}) => Object.freeze({ id, kind: "solo", tags: Object.freeze(tags), result: Object.freeze(extra.result ?? {}), best: extra.best ?? null, rewards: Object.freeze(extra.rewards ?? []), ...(extra.server ? { server: true } : {}) });
const duo = (id, tags, sticker) => Object.freeze({ id, kind: "duo", tags: Object.freeze(tags), result: Object.freeze({}), best: null, rewards: Object.freeze([reward("together", sticker, "a first one finished together", { finished: 1 })]) });

/** The pictures, outfits and songs a "every one of them" reward counts (the games' own lists). */
export const GAME_VALUES = Object.freeze({
  colourPictures: Object.freeze(["tea-for-two", "calico-nap", "pointe-shoes", "lilac-moon", "birthday-cake", "potion-shelf"]),
  stitchPictures: Object.freeze(["heart", "star", "mushroom", "kitty", "teacup", "bow", "bunny", "moon", "cat", "strawberry", "lilac", "letter"]),
  dollSets: Object.freeze(["cozy", "gothic", "ballet", "cafe", "picnic"]),
  rhythmSongs: Object.freeze(["teal-morning", "twin-tail-skip", "starlight-soda"]),
});
const values = (list) => Object.freeze({ values: list });

export const GAMES = Object.freeze([
  // artsy
  solo("bouquet", ["creative", "calm"], { rewards: [reward("first", "st-bouquet", "made a first bouquet", { finished: 1 }), reward("five", "st-vase", "five bouquets on the shelf", { finished: 5 })] }),
  solo("colour-by-number", ["calm", "creative"], {
    result: { picture: values(GAME_VALUES.colourPictures) },
    rewards: [reward("first", "st-brush", "finished a picture", { finished: 1 }), reward("all", "st-star", "finished every picture", { distinct: { field: "picture", count: GAME_VALUES.colourPictures.length } })],
  }),
  solo("kaleidoscope", ["creative", "calm"], { rewards: [reward("first", "st-mirror", "kept a first kaleidoscope", { finished: 1 }), reward("five", "st-prism", "five kaleidoscopes kept", { finished: 5 })] }),
  solo("palette-party", ["creative"], { rewards: [reward("palette", "st-brush", "a whole palette mixed", { finished: 1 })] }),
  solo("paper-doll", ["creative"], {
    result: { set: values(GAME_VALUES.dollSets) },
    rewards: [reward("first", "st-bow", "saved a first look", { finished: 1 }), reward("sets", "st-wardrobe", "saved a look in every themed outfit", { distinct: { field: "set", count: GAME_VALUES.dollSets.length } })],
  }),
  // brain
  solo("charm-grid", ["logic"], {
    result: { size: [4, 9], tier: values(["gentle", "cosy", "tricky"]) },
    rewards: [reward("six", "st-charm", "first six-by-six charm grid", { equals: { size: 6 } }), reward("tricky", "st-kitten", "first tricky charm grid", { equals: { tier: "tricky" } })],
  }),
  solo("herb-sequence", ["memory"], { result: { level: [0, 200] }, best: "level", rewards: [reward("three", "st-sprig", "three notes copied", { atLeast: { level: 3 } })] }),
  solo("lantern-puzzle", ["logic"], {
    result: { level: [0, 500], size: [3, 9], stars: [0, 3] },
    best: "level",
    rewards: [reward("three", "st-star", "three corridors lit", { atLeast: { level: 3 } }), reward("par", "st-lantern", "a five-by-five corridor at par", { equals: { size: 5, stars: 3 } })],
  }),
  solo("memory-drawer", ["memory"], { result: { pairs: [0, 30] }, best: "pairs", rewards: [reward("four", "st-bottle", "four pairs found", { atLeast: { pairs: 4 } }), reward("six", "st-mirror", "six pairs found", { atLeast: { pairs: 6 } })] }),
  solo("odd-jar", ["quick", "logic"], { result: { level: [0, 500] }, best: "level", rewards: [reward("five", "st-kitten", "every little mystery solved", { atLeast: { level: 5 } }), reward("twelve", "st-bottle", "twelve shelves sorted", { atLeast: { level: 12 } })] }),
  solo("picture-stitch", ["logic", "calm"], {
    result: { picture: values(GAME_VALUES.stitchPictures) },
    rewards: [reward("first", "st-stitch-heart", "first picture stitched", { finished: 1 }), reward("all", "st-bow", "every picture stitched", { distinct: { field: "picture", count: GAME_VALUES.stitchPictures.length } })],
  }),
  solo("red-thread", ["logic", "calm"], {
    result: { level: [0, 1000], size: [4, 10], pulls: [0, 999] },
    best: "level",
    rewards: [reward("five", "st-red-thread", "red thread: five boards tied", { atLeast: { level: 5 } }), reward("eight", "st-bow", "red thread: a board of eight by eight", { equals: { size: 8 } })],
  }),
  // The secret word is refereed on the server (lib/secretWord.js), which gives its stickers itself.
  solo("secret-word", ["words", "async"], {
    server: true,
    rewards: [reward("first", "st-letter-seal", "first secret word found", {}), reward("two", "st-star", "found in three tries or fewer", {}), reward("week", "st-bow", "seven days in a row", {})],
  }),
  solo("shy-shade", ["quick"], { result: { level: [0, 500] }, best: "level", rewards: [reward("fifteen", "st-swatch", "found the shy shade on level 15", { atLeast: { level: 15 } }), reward("twentyfive", "st-brush", "found the shy shade on level 25", { atLeast: { level: 25 } })] }),
  solo("three-in-a-row", ["quick"], {
    result: { level: values(["sleepy", "thoughtful", "focused"]), outcome: values(["win", "draw", "loss"]) },
    rewards: [reward("thoughtful", "st-herbal-tea", "first win against thoughtful buddy", { equals: { level: "thoughtful", outcome: "win" } }), reward("focused", "st-sprig", "a draw against focused buddy", { equals: { level: "focused", outcome: "draw" } })],
  }),
  // dexterity
  solo("boop-the-cats", ["reflex"], {
    result: { score: [0, 100000], boops: [0, 400], missed: [0, 400], woke: [0, 400] },
    best: "score",
    rewards: [reward("forty", "st-kitten", "40 boops in one round", { atLeast: { boops: 40 } }), reward("clean", "st-paw", "every cat booped, no nappers woken", { atLeast: { boops: 25 }, equals: { missed: 0, woke: 0 } })],
  }),
  solo("mochi-tower", ["reflex"], {
    result: { score: [0, 100000], floors: [0, 500], combo: [0, 500] },
    best: "score",
    rewards: [reward("tall", "st-mochi", "a tower 15 mochi tall", { atLeast: { floors: 15 } }), reward("combo", "st-star", "5 perfect drops in a row", { atLeast: { combo: 5 } })],
  }),
  solo("paper-plane", ["reflex", "quick"], {
    result: { score: [0, 100000], letters: [0, 500] },
    best: "score",
    rewards: [reward("post", "st-paper-plane", "a letter flown all the way to the window", { atLeast: { letters: 1 } }), reward("stamps", "st-stamp", "60 stamps with one paper plane", { atLeast: { score: 60 } })],
  }),
  solo("petal-catch", ["reflex", "calm"], {
    result: { score: [0, 100000], caught: [0, 2000], streak: [0, 2000] },
    best: "score",
    rewards: [reward("sixty", "st-petal", "60 petals in one go", { atLeast: { caught: 60 } }), reward("streak", "st-bow", "a 40-petal streak", { atLeast: { streak: 40 } })],
  }),
  solo("rhythm-tap", ["reflex"], {
    result: { score: [0, 1000000], accuracy: [0, 100], fullCombo: "bool", song: values(GAME_VALUES.rhythmSongs) },
    best: "score",
    rewards: [
      reward("lovely", "st-star", "a lovely run, start to finish", { atLeast: { accuracy: 85 } }),
      reward("combo", "st-penlight", "a full combo", { equals: { fullCombo: true } }),
      reward("all", "st-mirror", "all three songs cleared", { distinct: { field: "song", count: GAME_VALUES.rhythmSongs.length, atLeast: { accuracy: 70 } } }),
    ],
  }),
  // luck (the capsule machine, the fortune slip and the golden lantern are the server's own: lib/gamesLuck.js)
  solo("capsule", ["luck"], { server: true }),
  solo("cards", ["luck", "quick"], { result: { streak: [0, 52] }, best: "streak", rewards: [reward("five", "st-card", "lilac cards: a streak of 5", { atLeast: { streak: 5 } }), reward("ten", "st-mirror", "lilac cards: a streak of 10", { atLeast: { streak: 10 } })] }),
  solo("cups", ["luck"], { result: { round: [0, 200] }, best: "round", rewards: [reward("five", "st-teacup", "teacup shuffle: round 5", { atLeast: { round: 5 } }), reward("ten", "st-star", "teacup shuffle: round 10", { atLeast: { round: 10 } })] }),
  solo("fortune", ["luck", "calm"], { server: true, rewards: [reward("first", "st-fortune", "first fortune slip", {}), reward("seven", "st-clover", "seven fortunes kept", {})] }),
  solo("lanterns", ["luck", "calm"], { server: true, rewards: [reward("golden", "st-lantern", "first golden lantern", {})] }),
  // pastime
  solo("charm-drop", ["reflex"], {
    result: { score: [0, 1000000], lines: [0, 5000], fours: [0, 5000] },
    best: "score",
    rewards: [reward("four", "st-star", "a whole string of four", { atLeast: { fours: 1 } }), reward("twenty", "st-charm-bracelet", "twenty rows in one jar", { atLeast: { lines: 20 } })],
  }),
  solo("charm-merge", ["logic"], { result: { score: [0, 10000000], crowned: "bool" }, best: "score", rewards: [reward("crown", "st-crown", "first crown", { equals: { crowned: true } })] }),
  solo("herb-match", ["calm"], { result: { garden: [1, 10000] }, best: "garden", rewards: [reward("first", "st-sprig", "first garden tended", { finished: 1 }), reward("ten", "st-herb-basket", "ten gardens tended", { atLeast: { garden: 10 } })] }),
  solo("slide-us", ["calm", "creative"], { result: { size: [3, 6] }, rewards: [reward("first", "st-polaroid", "first picture put back together", { finished: 1 }), reward("five", "st-bow", "first five by five", { equals: { size: 5 } })] }),
  solo("spot-difference", ["memory"], { rewards: [reward("first", "st-mirror", "first picture spotted", { finished: 1 }), reward("ten", "st-magnifier", "ten pictures spotted", { finished: 10 })] }),
  // two-player (shared/duo; the server referees, ENCRYPTION.md decision 11)
  duo("four-in-a-row", ["logic", "async"], "st-star"),
  duo("letter-garden", ["words", "quick"], "st-sprig"),
  duo("paper-boats", ["logic", "async"], "st-bottle"),
  duo("one-in-common", ["quick", "live"], "st-mirror"),
  duo("doodle-post", ["drawing", "async"], "st-brush"),
  duo("folded-monsters", ["drawing", "creative", "async"], "st-kitten"),
  duo("somewhere-between", ["words", "async"], "st-pointe"),
  duo("whisper-grid", ["words", "async"], "st-sprig"),
  duo("hush", ["live"], "st-bow"),
  duo("meet-in-the-middle", ["words", "async"], "st-bow"),
  // made for each other (phase 7b, shared/duo/gift.js): one makes, the other opens or plays
  duo("bouquet-gift", ["creative", "calm", "async"], "st-bouquet"),
  duo("doll-gift", ["creative", "async"], "st-wardrobe"),
  duo("colour-club", ["creative", "async"], "st-swatch"),
  duo("us-in-pieces", ["calm", "creative", "async"], "st-polaroid"),
  duo("fortune-send", ["luck", "calm", "async"], "st-fortune"),
  duo("teacup-shuffle", ["luck", "async"], "st-teacup"),
  duo("quizzes", ["words", "async"], "st-letter-seal"),
]);

const BY_ID = new Map(GAMES.map((game) => [game.id, game]));
export const gameEntry = (id) => (typeof id === "string" ? (BY_ID.get(id) ?? null) : null);
export const GAME_IDS = Object.freeze(GAMES.map((game) => game.id));

/** A result field's value as the server keeps it, or `undefined` when it isn't one the game accepts. */
function fieldValue(spec, value) {
  if (spec === "bool") return typeof value === "boolean" ? value : undefined;
  if (Array.isArray(spec)) return Number.isInteger(value) && value >= spec[0] && value <= spec[1] ? value : undefined;
  if (spec?.values) return typeof value === "string" && spec.values.includes(value) ? value : undefined;
  return undefined;
}

/**
 * A finished game's report, checked: only the game's own fields, each inside its range. Throws a
 * `GameResultError` naming the first field that isn't (an unknown one, a number out of range, an
 * address or any other text).
 */
export class GameResultError extends Error {}
export function checkResult(game, input) {
  const entry = gameEntry(game);
  if (!entry || entry.kind !== "solo" || entry.server) throw new GameResultError("that game reports nothing here");
  const raw = input == null ? {} : input;
  if (typeof raw !== "object" || Array.isArray(raw)) throw new GameResultError("a result is a few named numbers");
  const result = {};
  for (const [name, value] of Object.entries(raw)) {
    const spec = Object.hasOwn(entry.result, name) ? entry.result[name] : null;
    const kept = spec ? fieldValue(spec, value) : undefined;
    if (kept === undefined) throw new GameResultError(`${name} isn't something ${game} keeps`);
    result[name] = kept;
  }
  return result;
}

/** Whether a reward's `when` holds for this report and the progress after counting it. */
export function rewardMet(when, result, progress) {
  if (when.finished != null && !((progress.finished ?? 0) >= when.finished)) return false;
  for (const [field, n] of Object.entries(when.atLeast ?? {})) if (!(typeof result[field] === "number" && result[field] >= n)) return false;
  for (const [field, value] of Object.entries(when.equals ?? {})) if (result[field] !== value) return false;
  if (when.distinct && !((progress.seen?.[when.distinct.field]?.length ?? 0) >= when.distinct.count)) return false;
  return true;
}

/**
 * Counts one finished solo game into a person's progress (`data` of their game_progress row) and
 * says which rewards it earns now: { data, granted: [reward] }. Pure; the server stores it.
 */
export function countFinished(game, result, data = {}) {
  const entry = gameEntry(game);
  const next = { ...data, finished: (data.finished ?? 0) + 1, seen: { ...(data.seen ?? {}) }, rewards: [...(data.rewards ?? [])] };
  if (entry.best && typeof result[entry.best] === "number") next.best = Math.max(next.best ?? 0, result[entry.best]);
  for (const reward of entry.rewards) {
    const field = reward.when.distinct?.field;
    const counts = !reward.when.distinct?.atLeast || rewardMet({ atLeast: reward.when.distinct.atLeast }, result, next);
    if (field && counts && result[field] != null && !(next.seen[field] ?? []).includes(result[field])) next.seen[field] = [...(next.seen[field] ?? []), result[field]];
  }
  const granted = entry.rewards.filter((reward) => !next.rewards.includes(reward.id) && Object.keys(reward.when).length && rewardMet(reward.when, result, next));
  next.rewards.push(...granted.map((reward) => reward.id));
  return { data: next, granted };
}

/**
 * "Similar games" (decision 7): the games that share a tag with `id`, most played first (`plays`:
 * { game: count } from GET /me/games/popular), then by how many tags they share, then by name.
 */
export function similarGames(id, plays = {}, { limit = 4 } = {}) {
  const entry = gameEntry(id);
  if (!entry) return [];
  return GAMES.filter((other) => other.id !== id && !other.hidden)
    .map((other) => ({ id: other.id, shared: other.tags.filter((tag) => entry.tags.includes(tag)).length, plays: plays[other.id] ?? 0 }))
    .filter((other) => other.shared > 0)
    .sort((a, b) => b.plays - a.plays || b.shared - a.shared || a.id.localeCompare(b.id))
    .slice(0, limit)
    .map((other) => other.id);
}
