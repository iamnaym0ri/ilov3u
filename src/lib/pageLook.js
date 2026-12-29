// The name of the page the two of them share (round 3; "us" until they call it something else): one small sealed
// item, `us_title` { text, font, colour, effect, setAt }, kept like "together since" (days.js): either of them sets it,
// each edits their own item, the newest `setAt` shows on both phones. A phone that doesn't know the kind never asks
// for it and goes on saying "us"; the server learns nothing of it.
//
// Round 5: the same item holds the page's whole look, because either of them may change all of it: `scene` (what lives
// behind them: us/scenes/list.js) and `wear`, how one of them dressed a picture: { me, you }, each { ring, nameLook },
// `me` being whoever wrote the item. Every change carries the whole set on. Someone who dresses their own picture
// afterwards (rings/DressUp.jsx) takes the other's choice for it off again. The photo and the name itself are never here:
// those are only their owner's. An older phone reads the title and leaves the rest. Round 6: `count`, how the countdown to
// their next meeting is drawn (us/counts/list.js); it's here and not with the date, so a new date keeps it. And `road`, which of the days everybody has are on their road
// (us/occasions.js).
import { cleanNameLook } from "../../shared/nameLook.js";
import { plainLetters } from "../../shared/plainLetters.js";
import { COLOURS, EFFECTS, FONTS, isHexColour } from "../../shared/shrine.js";
import { clearedBody } from "../world/me/widgetValues.js";
import { countOf } from "../world/me/us/counts/list.js";
import { roadOf } from "../world/me/us/occasions.js";
import { ringOf } from "../world/me/us/rings/list.js";
import { sceneOf } from "../world/me/us/scenes/list.js";

export const PAGE_TITLE = "us_title";
export const TITLE_MOST = 24;
export const PLAIN_TITLE = Object.freeze({ text: "", font: "handwritten", colour: "plum", effect: "plain" });
/** What it says when they haven't called it anything. */
export const titleWords = (title) => title.text || "us";

const known = (list, value, plain) => (list.some((one) => one.key === value) ? value : plain);
const words = (text) => [...plainLetters(text).replace(/\s+/g, " ").trimStart()].slice(0, TITLE_MOST).join("");

/** What a kept title says and wears; anything this phone doesn't know falls back to the plain one. */
export function titleOf(body) {
  if (!body || typeof body !== "object") return PLAIN_TITLE;
  return {
    text: words(body.text).trim(),
    font: known(FONTS, body.font, PLAIN_TITLE.font),
    colour: isHexColour(body.colour) ? body.colour.toLowerCase() : known(COLOURS, body.colour, PLAIN_TITLE.colour),
    effect: known(EFFECTS, body.effect, PLAIN_TITLE.effect),
  };
}
export const sameTitle = (a, b) => ["text", "font", "colour", "effect"].every((field) => a[field] === b[field]);

/** How one of them is dressed by the other: { ring, nameLook }, or null when nobody did. */
function wornOf(worn) {
  if (!worn || typeof worn !== "object") return null;
  const ring = ringOf(worn.ring) && worn.ring !== "plain" ? worn.ring : null;
  return { ring, nameLook: worn.nameLook ? cleanNameLook(worn.nameLook) : null };
}
export const PLAIN_PAGE = Object.freeze({ ...PLAIN_TITLE, scene: null, count: null, road: null, wear: Object.freeze({ mine: null, theirs: null }) });
/** The whole look an item holds, seen from this phone (`mine`: this person wrote it). */
export function pageOf(body, mine = true) {
  if (!body || typeof body !== "object" || body.cleared === true) return PLAIN_PAGE;
  const [me, you] = [wornOf(body.wear?.me), wornOf(body.wear?.you)];
  return { ...titleOf(body), scene: sceneOf(body.scene), count: countOf(body.count), road: roadOf(body.road), wear: mine ? { mine: me, theirs: you } : { mine: you, theirs: me } };
}

/** What is kept: the page's look, or (all of it plain again) that it was taken away. */
export function titleBody(page, now = Date.now()) {
  const title = titleOf(page);
  const scene = sceneOf(page.scene), count = countOf(page.count), road = roadOf(page.road);
  const [me, you] = [wornOf(page.wear?.mine), wornOf(page.wear?.theirs)];
  if (sameTitle(title, PLAIN_TITLE) && !scene && !count && !road && !me && !you) return clearedBody({ now });
  return { ...title, ...(scene ? { scene } : {}), ...(count ? { count } : {}), ...(road ? { road } : {}), ...(me || you ? { wear: { ...(me ? { me } : {}), ...(you ? { you } : {}) } } : {}), setAt: Math.floor(now / 1000) };
}

/** A card with what the other one put on it (`side`: whose card, "mine" or "theirs"). */
export function dressed(card, page, side) {
  const worn = page?.wear?.[side];
  if (!card || !worn) return card;
  const { ring: _ring, nameLook: _look, ...rest } = card;
  return { ...rest, ...(worn.ring ? { ring: worn.ring } : {}), ...(worn.nameLook ? { nameLook: worn.nameLook } : {}) };
}

/** The look with a part of it changed. */
export const changed = (page, next) => ({ ...page, ...next, wear: { ...page.wear, ...next.wear } });
