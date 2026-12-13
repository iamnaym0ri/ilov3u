// The games' catalogue (shared/games/catalogue.js, phase 7a): one entry per game on the platform,
// each solo game's report checked field by field within its range (bests only inside it), the
// rewards' rules, §3's tags and "similar games". Pure: no server.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { GAMES, GAME_VALUES, GameResultError, TAGS, checkResult, countFinished, gameEntry, rewardMet, similarGames } from "../shared/games/catalogue.js";
import { DUO_RULES } from "../shared/duo/index.js";
import { GAME_LIMITS, LIMITS_ON, countGame } from "../shared/limits.js";
import { PUZZLES } from "../src/world/play/games/brain/picture-stitch/puzzles.js";
import { SONGS } from "../src/world/play/games/dexterity/rhythm-tap/songs.js";
import { PONDS } from "../shared/duo/paper-boats.js";
import { SIZES as GARDEN_SIZES } from "../shared/duo/_words/garden.js";

const SHELVES = ["artsy", "brain", "dexterity", "luck", "pastime"];
const folders = SHELVES.flatMap((shelf) =>
  readdirSync(new URL(`../src/world/play/games/${shelf}/`, import.meta.url), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("_") && entry.name !== "common")
    .map((entry) => entry.name),
);
const refused = (game, input) => assert.throws(() => checkResult(game, input), GameResultError, `${game} ${JSON.stringify(input)}`);

test("One entry per game on the platform: every solo game's folder and every two-player game; crane flight is gone", () => {
  const solo = GAMES.filter((game) => game.kind === "solo").map((game) => game.id).sort();
  assert.deepEqual(solo, [...folders].sort());
  const duo = GAMES.filter((game) => game.kind === "duo").map((game) => game.id).sort();
  assert.deepEqual(duo, Object.keys(DUO_RULES).filter((id) => !DUO_RULES[id].stub).sort());
  assert.equal(new Set(GAMES.map((game) => game.id)).size, GAMES.length);
  assert.equal(gameEntry("crane-flight"), null, "removed (decision M2)");
  assert.ok(!folders.includes("crane-flight"));
  for (const game of GAMES) {
    assert.ok(game.tags.length > 0, `${game.id} has a tag`);
    for (const tag of game.tags) assert.ok(TAGS.includes(tag), `${game.id}: ${tag}`);
    assert.equal(new Set(game.rewards.map((reward) => reward.id)).size, game.rewards.length, `${game.id}'s rewards have their own ids`);
    if (game.best) assert.ok(Array.isArray(game.result[game.best]), `${game.id}'s best is a number field with a range`);
  }
});

test("Every report field is checked: a number in its range (whole), a value from the game's list, nothing else", () => {
  for (const game of GAMES.filter((entry) => entry.kind === "solo" && !entry.server)) {
    assert.deepEqual(checkResult(game.id, {}), {}, `${game.id}: an empty report is a finished game`);
    assert.deepEqual(checkResult(game.id, null), {});
    for (const [field, spec] of Object.entries(game.result)) {
      if (Array.isArray(spec)) {
        const [min, max] = spec;
        assert.deepEqual(checkResult(game.id, { [field]: min }), { [field]: min });
        assert.deepEqual(checkResult(game.id, { [field]: max }), { [field]: max });
        for (const bad of [min - 1, max + 1, min + 0.5, String(min), null, true, Number.NaN, Infinity]) refused(game.id, { [field]: bad });
      } else if (spec.values) {
        for (const value of spec.values) assert.deepEqual(checkResult(game.id, { [field]: value }), { [field]: value });
        for (const bad of ["not-one-of-them", "https://example.com/x.png", 1, null, spec.values[0].toUpperCase()]) refused(game.id, { [field]: bad });
      }
    }
    refused(game.id, { sticker: "st-cake" });
    refused(game.id, { note: "hello" });
    refused(game.id, []);
    refused(game.id, "5");
  }
  // The games the server referees itself, and two-player games, report nothing here.
  for (const id of ["secret-word", "capsule", "fortune", "lanterns", "four-in-a-row", "doodle-post", "no-such-game"]) refused(id, {});
});

test("A best is kept only from a report in range, and only ever goes up", () => {
  let data = {};
  for (const [level, best] of [[3, 3], [9, 9], [4, 9], [200, 200]]) {
    data = countFinished("herb-sequence", checkResult("herb-sequence", { level }), data).data;
    assert.equal(data.best, best);
  }
  refused("herb-sequence", { level: 201 });
  assert.equal(data.finished, 4);
});

test("Rewards: each once, from the server's own counts and the report", () => {
  let data = {};
  let given = [];
  const finish = (game, result) => {
    const outcome = countFinished(game, checkResult(game, result), data);
    data = outcome.data;
    given = outcome.granted.map((reward) => reward.sticker);
    return given;
  };
  // finished: n
  assert.deepEqual(finish("bouquet", {}), ["st-bouquet"]);
  for (let n = 2; n <= 4; n += 1) assert.deepEqual(finish("bouquet", {}), []);
  assert.deepEqual(finish("bouquet", {}), ["st-vase"]);
  assert.deepEqual(finish("bouquet", {}), []);
  // distinct: every picture, any order, repeats don't count twice
  data = {};
  const pictures = [...GAME_VALUES.colourPictures];
  assert.deepEqual(finish("colour-by-number", { picture: pictures[0] }), ["st-brush"]);
  assert.deepEqual(finish("colour-by-number", { picture: pictures[0] }), []);
  for (const picture of pictures.slice(1, -1)) assert.deepEqual(finish("colour-by-number", { picture }), []);
  assert.deepEqual(finish("colour-by-number", { picture: pictures.at(-1) }), ["st-star"]);
  // atLeast and equals
  data = {};
  assert.deepEqual(finish("cards", { streak: 4 }), []);
  assert.deepEqual(finish("cards", { streak: 10 }), ["st-card", "st-mirror"]);
  data = {};
  assert.deepEqual(finish("lantern-puzzle", { level: 1, size: 5, stars: 2 }), []);
  assert.deepEqual(finish("lantern-puzzle", { level: 3, size: 5, stars: 3 }), ["st-star", "st-lantern"]);
  assert.equal(rewardMet({ equals: { size: 5, stars: 3 } }, { size: 5 }, {}), false, "every key must hold");
  assert.equal(rewardMet({}, {}, {}), true);
  // A two-player game's: the first match finished together.
  assert.deepEqual(countFinished("four-in-a-row", {}, {}).granted.map((reward) => reward.id), ["together"]);
  assert.deepEqual(countFinished("four-in-a-row", {}, { finished: 1, rewards: ["together"] }).granted, []);
});

test("Similar games share a tag, most played first, never the game itself", () => {
  const cards = gameEntry("cards");
  const quiet = similarGames("cards");
  assert.ok(quiet.length > 0 && quiet.length <= 4);
  for (const id of quiet) {
    assert.notEqual(id, "cards");
    assert.ok(gameEntry(id).tags.some((tag) => cards.tags.includes(tag)), id);
  }
  const unrelated = GAMES.find((game) => !game.tags.some((tag) => cards.tags.includes(tag)));
  const played = similarGames("cards", { [unrelated.id]: 1e9, capsule: 50, "boop-the-cats": 10 });
  assert.ok(!played.includes(unrelated.id), "plays never make an unrelated game similar");
  assert.equal(played[0], "capsule", "the most played first");
  assert.deepEqual(similarGames("no-such-game"), []);
  assert.equal(similarGames("cards", {}, { limit: 2 }).length, 2);
});

test("The checked lists are the games' own: stitch pictures, doll sets and rhythm songs", () => {
  assert.deepEqual([...GAME_VALUES.stitchPictures].sort(), PUZZLES.map((puzzle) => puzzle.id).sort());
  assert.deepEqual([...GAME_VALUES.rhythmSongs].sort(), SONGS.map((song) => song.id).sort());
  // wardrobe.jsx draws (JSX): its SETS' ids read from the source.
  const wardrobe = readFileSync(new URL("../src/world/play/games/artsy/paper-doll/wardrobe.jsx", import.meta.url), "utf8");
  const sets = wardrobe.slice(wardrobe.indexOf("export const SETS = ["), wardrobe.indexOf("];", wardrobe.indexOf("export const SETS = [")));
  assert.deepEqual([...GAME_VALUES.dollSets].sort(), [...sets.matchAll(/^\s*\{ id: "([a-z-]+)"/gm)].map((match) => match[1]).sort());
  assert.match(gameEntry("paper-doll").rewards.find((reward) => reward.id === "sets").reason, /saved a look in every themed outfit/);
});

test("Every game is free (M3): extra modes, skins and history past 30 days are counted, never gated", () => {
  assert.equal(LIMITS_ON, false);
  assert.equal(GAME_LIMITS.historyDays, 30);
  // Each counted mode is a real start option of a real game, and its free choice is one of them.
  for (const [game, mode] of Object.entries(GAME_LIMITS.modes)) assert.ok(DUO_RULES[game], game);
  assert.ok(Object.hasOwn(PONDS, GAME_LIMITS.modes["paper-boats"].free));
  assert.ok(GARDEN_SIZES.includes(GAME_LIMITS.modes["letter-garden"].free));
  assert.equal(GAME_LIMITS.modes["one-in-common"].free, "race");

  const now = Date.parse("2031-06-30T12:00:00Z");
  const history = ["2031-06-29T12:00:00Z", "2031-05-31T11:00:00Z", "2031-01-01T00:00:00Z"];
  const free = countGame("paper-boats", { options: { pond: "big" }, history: history.slice(0, 1) }, { now });
  assert.deepEqual(free, { counts: { pastHistory: 0 }, over: { mode: false, skin: false, history: false }, blocked: [] });
  const extra = countGame("letter-garden", { options: { size: 5 }, skin: "gold", history }, { now });
  assert.deepEqual(extra.counts, { pastHistory: 2 });
  assert.deepEqual(extra.over, { mode: true, skin: true, history: true });
  assert.deepEqual(extra.blocked, [], "counted, not gated: the switch is off");
  assert.deepEqual(countGame("one-in-common", { options: { mode: "trial" } }, { now }).over.mode, true);
  assert.deepEqual(countGame("one-in-common", {}, { now }).over.mode, false, "no option chosen is the free default");
  assert.deepEqual(countGame("hush", { options: { anything: 1 } }, { now }).over.mode, false, "a game without modes has none extra");
  // Only with the switch on would anything stop; paid is never over.
  assert.deepEqual(countGame("letter-garden", { options: { size: 5 }, skin: "gold", history }, { now, on: true }).blocked, ["mode", "skin", "history"]);
  assert.deepEqual(countGame("letter-garden", { options: { size: 5 }, skin: "gold", history }, { now, on: true, paid: true }).blocked, []);
  // Every game in the catalogue is playable for free: no entry carries a price or a paid flag.
  for (const entry of GAMES) assert.ok(!("paid" in entry) && !("price" in entry), entry.id);
});

