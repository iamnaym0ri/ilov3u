import { addToStickerBook, readStickerBook } from "./stickerBook.js";
import { gameEntry } from "../../shared/games/catalogue.js";
import { giveStickers, readProgress, updateProgress } from "./games.js";
import { stickers as drawerStickers } from "../content/stickers.js";
import {
  CHARMS, CHARM_RARITIES, FORTUNES, FORTUNE_LEVELS, LUCKY_COLOURS, LUCKY_THINGS, LUCK_STICKERS, charmById, fortuneById,
} from "../content/luck.js";

// The luck shelf's per-person state: the capsule machine's
// daily turns and charm book, the daily fortune slip and its keepsakes, and the golden lantern's
// spare capsule coin. One game_progress row per person (game "luck"; phase 7a, it was the kv row
// `games-luck:<user id>`), updated with a revision check so two quick taps, or two devices at once,
// can never double-dip. The cups' and cards' best streaks are those games' own progress rows, kept
// from their finished games inside the catalogue's range (shared/games/catalogue.js).

export const CAPSULE_TURNS_PER_DAY = 3;
export const CAPSULE_STICKER_CHANCE = 0.2; // per turn, and never more than one sticker capsule a day
export const UNOWNED_CHARM_WEIGHT = 3; // charms the person hasn't found yet come out a little more often
export const STREAK_GAMES = ["cups", "cards"];
const KEEP_PULLS = 40;
const KEEP_FORTUNES = 400;
const NO_REPEAT_FORTUNES = 30;

export const CAPSULE_COLOURS = ["lilac", "pink", "mint", "butter"];
export const STICKER_POOL = [
  ...drawerStickers,
  ...LUCK_STICKERS,
];
const stickerById = (id) => STICKER_POOL.find((sticker) => sticker.id === id) ?? null;

/** The luck shelf's own game_progress row (not a game of its own: the shelf's shared state). */
export const LUCK_ROW = "luck";

export function blankLuck() {
  return {
    rev: 0,
    capsule: { day: null, used: 0, bonus: 0, stickerDay: null, pulls: [], charms: {}, stickers: [] },
    fortune: { history: [] },
    lanterns: { coinDay: null, coins: 0 },
  };
}

/** Fills in anything an older saved state lacks, so new fields never break old rows. */
export function normaliseLuck(value) {
  const blank = blankLuck();
  const v = value && typeof value === "object" ? value : {};
  return {
    rev: Number.isInteger(v.rev) ? v.rev : 0,
    capsule: { ...blank.capsule, ...v.capsule },
    fortune: { ...blank.fortune, ...v.fortune },
    lanterns: { ...blank.lanterns, ...v.lanterns },
  };
}

export async function readLuck(db, userId) {
  const row = await readProgress(db, userId, LUCK_ROW);
  return { state: normaliseLuck(row.data), exists: row.exists };
}

/**
 * Applies `change(state)` → `{ state?, result }` with a revision check (lib/games.js), retrying
 * when another request saved first. Returning no `state` means nothing changed (nothing is written).
 */
export async function updateLuck(db, userId, change) {
  return updateProgress(db, userId, LUCK_ROW, async (data) => {
    const { state, result } = await change(normaliseLuck(data));
    return state ? { data: state, result } : { result };
  });
}

/** The cups' and cards' best streaks, from their own progress rows. */
export async function luckBests(db, userId) {
  const [cups, cards] = await Promise.all(STREAK_GAMES.map((game) => readProgress(db, userId, game)));
  return { cups: cups.data.best ?? 0, cards: cards.data.best ?? 0 };
}

/** The capsule counters for `day`: yesterday's turns and spare coins don't carry over. */
export function capsuleToday(capsule, day) {
  const fresh = capsule.day === day;
  const used = fresh ? capsule.used : 0;
  const bonus = fresh ? capsule.bonus : 0;
  return { used, bonus, left: Math.max(0, CAPSULE_TURNS_PER_DAY + bonus - used) };
}

function pickWeighted(items, weightOf, random) {
  const total = items.reduce((sum, item) => sum + weightOf(item), 0);
  let roll = random() * total;
  for (const item of items) {
    roll -= weightOf(item);
    if (roll < 0) return item;
  }
  return items.at(-1);
}

/**
 * What the next capsule holds. At most one sticker capsule a day (stickers the person doesn't have yet
 * first); otherwise a charm, by rarity, with charms the person hasn't found yet a little likelier.
 */
export function choosePrize(state, { day, random = Math.random, ownedStickers = [] }) {
  const capsule = state.capsule;
  if (capsule.stickerDay !== day && random() < CAPSULE_STICKER_CHANCE) {
    const owned = new Set(ownedStickers);
    const unowned = STICKER_POOL.filter((sticker) => !owned.has(sticker.id));
    const pool = unowned.length ? unowned : STICKER_POOL;
    const sticker = pool[Math.floor(random() * pool.length)];
    return { kind: "sticker", id: sticker.id, capsule: "heart", isNew: !owned.has(sticker.id) };
  }
  const rarity = pickWeighted(Object.keys(CHARM_RARITIES), (key) => CHARM_RARITIES[key].weight, random);
  const charms = CHARMS.filter((charm) => charm.rarity === rarity);
  const charm = pickWeighted(charms, (c) => (capsule.charms[c.id] ? 1 : UNOWNED_CHARM_WEIGHT), random);
  const colour = rarity === "sparkle" ? "gold" : rarity === "rare" ? "berry" : CAPSULE_COLOURS[Math.floor(random() * CAPSULE_COLOURS.length)];
  return { kind: "charm", id: charm.id, capsule: colour, isNew: !capsule.charms[charm.id] };
}

/** A pull as the client sees it, with the charm's or sticker's name and line. */
export function describePull(pull) {
  if (!pull) return null;
  const item = pull.kind === "sticker" ? stickerById(pull.id) : charmById(pull.id);
  return {
    id: pull.pullId,
    day: pull.day,
    kind: pull.kind,
    capsule: pull.capsule,
    isNew: Boolean(pull.isNew),
    ...(pull.kind === "sticker"
      ? { sticker: item && { id: item.id, art: item.art, name: item.name, line: item.line } }
      : { charm: item && { id: item.id, name: item.name, line: item.line, rarity: item.rarity } }),
  };
}

export function describeFortune(entry) {
  if (!entry) return null;
  const fortune = fortuneById(entry.id);
  const level = FORTUNE_LEVELS.find((each) => each.id === entry.level) ?? FORTUNE_LEVELS[0];
  return { day: entry.day, id: entry.id, text: fortune?.text ?? "", level, colour: entry.colour, thing: entry.thing };
}

/** Everything the luck games show, for one person on `day`. */
export function luckSummary(state, day, best = { cups: 0, cards: 0 }) {
  const capsule = capsuleToday(state.capsule, day);
  const history = state.fortune.history;
  return {
    day,
    capsule: {
      perDay: CAPSULE_TURNS_PER_DAY,
      ...capsule,
      charms: state.capsule.charms,
      catalogue: CHARMS,
      recent: state.capsule.pulls.slice(-6).reverse().map(describePull),
      stickers: state.capsule.stickers.length,
    },
    fortune: {
      today: history[0]?.day === day ? describeFortune(history[0]) : null,
      history: history.map(describeFortune),
      count: history.length,
    },
    best,
    lanterns: { coinToday: state.lanterns.coinDay === day, coins: state.lanterns.coins },
  };
}

const readStickerCollection = readStickerBook;

/** Saves a capsule sticker into the space's sticker book (lib/stickerBook.js), once per pull. */
export async function saveCapsuleSticker(db, { stickerId, day, pullId }) {
  const reason = `capsule ${pullId}`;
  return addToStickerBook(db, { id: stickerId, day, game: "capsule", reason }, (entry) => entry.game === "capsule" && entry.reason === reason);
}

/**
 * Turns the crank once. `pullId` makes it safe to repeat: the same id returns the same capsule
 * without using another turn (a retry after a dropped connection, or a double tap).
 * A sticker won joins the space's sticker collection.
 */
export async function pullCapsule(db, me, { pullId, day, random = Math.random }) {
  const ownedStickers = (await readStickerCollection(db)).map((entry) => entry.id);
  const outcome = await updateLuck(db, me.userId, (state) => {
    const capsule = state.capsule;
    const earlier = capsule.pulls.find((pull) => pull.pullId === pullId);
    if (earlier) return { result: { pull: earlier, repeat: true } };
    const today = capsuleToday(capsule, day);
    if (today.left <= 0) {
      throw Object.assign(new Error("the machine is napping until tomorrow ♡"), { status: 429, code: "no_turns" });
    }
    const prize = choosePrize(state, { day, random, ownedStickers });
    const pull = { pullId, day, at: new Date().toISOString(), ...prize };
    capsule.day = day;
    capsule.used = today.used + 1;
    capsule.bonus = today.bonus;
    capsule.pulls = [...capsule.pulls, pull].slice(-KEEP_PULLS);
    if (prize.kind === "sticker") {
      capsule.stickerDay = day;
      capsule.stickers = [...capsule.stickers, prize.id];
    } else {
      capsule.charms = { ...capsule.charms, [prize.id]: (capsule.charms[prize.id] ?? 0) + 1 };
    }
    return { state, result: { pull, repeat: false } };
  });
  if (outcome.pull.kind === "sticker") {
    await saveCapsuleSticker(db, { stickerId: outcome.pull.id, day: outcome.pull.day, pullId });
  }
  const { state } = await readLuck(db, me.userId);
  return { pull: describePull(outcome.pull), repeat: outcome.repeat, luck: luckSummary(state, day, await luckBests(db, me.userId)) };
}

/** Today's fortune slip: drawn once a day, never a repeat until the person has read them all. */
export async function drawFortune(db, me, { day, random = Math.random }) {
  const outcome = await updateLuck(db, me.userId, (state) => {
    const history = state.fortune.history;
    if (history[0]?.day === day) return { result: { entry: history[0], isNew: false } };
    const seen = new Set(history.map((entry) => entry.id));
    let candidates = FORTUNES.filter((fortune) => !seen.has(fortune.id));
    if (!candidates.length) {
      const recent = new Set(history.slice(0, NO_REPEAT_FORTUNES).map((entry) => entry.id));
      candidates = FORTUNES.filter((fortune) => !recent.has(fortune.id));
    }
    const pick = (list) => list[Math.floor(random() * list.length)];
    const entry = {
      day,
      id: pick(candidates).id,
      level: pick(FORTUNE_LEVELS).id,
      colour: pick(LUCKY_COLOURS),
      thing: pick(LUCKY_THINGS),
    };
    state.fortune.history = [entry, ...history].slice(0, KEEP_FORTUNES);
    return { state, result: { entry, isNew: true } };
  });
  const { state } = await readLuck(db, me.userId);
  // The fortune slip's stickers are the server's to give: the first slip, and the seventh kept.
  const kept = state.fortune.history.length;
  const by = Object.fromEntries(gameEntry("fortune").rewards.map((reward) => [reward.id, reward]));
  const granted = outcome.isNew ? [...(kept >= 1 ? [by.first] : []), ...(kept >= 7 ? [by.seven] : [])] : [];
  const rewards = granted.length ? await giveStickers(db, me, "fortune", granted) : [];
  return { fortune: describeFortune(outcome.entry), isNew: outcome.isNew, rewards, luck: luckSummary(state, day, await luckBests(db, me.userId)) };
}

/** The golden lantern's spare capsule coin: one a day. */
export async function claimLanternCoin(db, me, { day }) {
  const outcome = await updateLuck(db, me.userId, (state) => {
    if (state.lanterns.coinDay === day) return { result: { granted: false } };
    const today = capsuleToday(state.capsule, day);
    state.capsule = { ...state.capsule, day, used: today.used, bonus: today.bonus + 1 };
    state.lanterns = { coinDay: day, coins: state.lanterns.coins + 1 };
    return { state, result: { granted: true } };
  });
  const { state } = await readLuck(db, me.userId);
  // The first golden lantern's sticker is the server's to give (the phone names none).
  const rewards = outcome.granted && state.lanterns.coins === 1 ? await giveStickers(db, me, "lanterns", gameEntry("lanterns").rewards) : [];
  return { ...outcome, coins: state.lanterns.coins, rewards, luck: luckSummary(state, day, await luckBests(db, me.userId)) };
}
