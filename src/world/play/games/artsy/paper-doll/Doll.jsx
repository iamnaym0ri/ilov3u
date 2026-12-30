import { memo } from "react";
import { Painted } from "../../_solo/paint.jsx";
import { DollArms, DollBody, DollFace, DollGrip, DollIris, DollLashes, DollLids, DollSlip, browOf, skinTones } from "./body.jsx";
import { HAIR_COLOURS, hairById, hairTones, tieFor } from "./hair.jsx";
import { TILT } from "./swing.js";
import { Backdrop, EYE_COLOURS, SKINS, itemById } from "./wardrobe.jsx";

// The doll wearing a look, as a list of pieces from the back to the front. Everything is a plain drawing that _solo/paint.jsx paints
// into a picture: `DollPicture` is the whole of her as one; the dressing room (Live.jsx) moves the pieces one by one.
//
// A piece of clothing can bring up to four drawings, each gets { c, a, skin, hair } (its two colours, her skin, her hair's colour):
//   draw     where it's worn
//   sleeves  over her arms
//   behind   the back of a skirt or a cloak: behind her body, in front of her hair's back. (Of a hat, or of what she holds:
//            behind everything, her hair too: the far side of a brim, a parasol behind her head.)
//   over     a collar, a scarf, fur: over her chin and neck, under the front of her hair
// An `outer` with `covers` hides the sleeves of what's under it.
const CLOTHES = ["socks", "shoes", "bottom", "top", "dress", "outer", "neck"];
const PARTS = ["behind", "draw", "sleeves", "over"];
const NECK = [120, 134];

const inColours = (item, part, c, a, skin, colour, covered) => { const Draw = item[part]; return Draw ? <Draw key={part} c={c} a={a} skin={skin} hair={colour} covered={covered} /> : null; };
/** One thing on its own, as it lies in its drawer: all its parts. */
export function itemArt(item, n = 0, skin = SKINS[0], hair = HAIR_COLOURS[0]) {
  const [c, a] = item.colors[n] ?? item.colors[0];
  return () => PARTS.map((part) => inColours(item, part, c, a, skin, hair)).filter(Boolean);
}

/** `live`: her slip is always among them, `covered` while something's over it (Live.jsx shows it when that is in the air).
 * Everything to be seen, back to front: { id (what can be seen: the same id, the same picture), key, moves, slot, part, node }. */
export function dollPieces(look, { backdrop, live = false } = {}) {
  const s = SKINS[look.skin] ? look.skin : 0, skin = SKINS[s], t = skinTones(skin);
  const e = EYE_COLOURS[look.eyes] ? look.eyes : 0, eyeStyle = look.eyeStyle ?? "round", mouth = look.mouth ?? "smile";
  const h = HAIR_COLOURS[look.hair?.c] ? look.hair.c : 0, hair = hairById(look.hair?.id), colour = HAIR_COLOURS[h], strands = hairTones(colour), tie = tieFor(colour);
  const outfit = look.outfit ?? {}, pieces = [];
  const add = (key, id, moves, node, more) => void (node && pieces.push({ key, id, moves, node, ...more }));
  const covers = outfit.outer && itemById(outfit.outer.id)?.covers;
  const worn = (slot, part, moves) => {
    const item = outfit[slot] && itemById(outfit[slot].id);
    if (!item?.[part] || (part === "sleeves" && covers && slot !== "outer")) return;
    const n = item.colors[outfit[slot].c] ? outfit[slot].c : 0, [c, a] = item.colors[n];
    const covered = Boolean(covers && item.wide && slot !== "outer"); // (a robe's wide sleeves stay inside a jacket)
    add(`${slot}.${part}`, `${item.id}.${part}:${n}${item.skinny ? `:${s}` : ""}${covered ? ":under" : ""}`, moves, inColours(item, part, c, a, skin, colour, covered), { slot, part, item: item.id });
  };
  const tails = (front) => (hair.tails ?? []).forEach((tail, i) => Boolean(tail.front) === front && add(`tail${i}`, `${hair.id}.tail${i}:${h}`, `tail${i}`, tail.draw(strands, tie), { part: "hair", at: tail.at }));
  const locks = (part, moves) => hair[part] && add(`hair.${part}`, `${hair.id}.${part}:${h}`, moves, hair[part](strands, tie), { part: "hair" });
  const holds = Boolean(outfit.hand), top = !outfit.dress && !outfit.top, bottom = !outfit.dress && !outfit.bottom;
  if (backdrop) add("scene", `scene:${backdrop}`, "scene", <Backdrop id={backdrop} />);
  worn("hand", "behind", "hand");
  worn("head", "behind", "head");
  worn("back", "behind", "back");
  worn("back", "draw", "back");
  tails(false);
  locks("back", "hairback");
  for (const slot of CLOTHES) worn(slot, "behind", slot);
  add("body", `body:${s}`, "body", <DollBody skin={skin} />);
  if (top || live) add("slip.top", "slip:top", "body", <DollSlip top bottom={false} />, { covered: !top, under: ["top", "dress"] });
  if (bottom || live) add("slip.bottom", "slip:bottom", "body", <DollSlip top={false} bottom />, { covered: !bottom, under: ["bottom", "dress"] });
  const late = outfit.socks && itemById(outfit.socks.id)?.late; // (leg warmers go over the shoes)
  for (const slot of late ? ["shoes", "socks", ...CLOTHES.slice(2)] : CLOTHES) worn(slot, "draw", slot);
  add("arms", `arms:${s}:${holds}`, "arms", <DollArms skin={skin} holds={holds} />);
  for (const slot of CLOTHES) worn(slot, "sleeves", "arms");
  add("face", `face:${s}:${mouth}:${eyeStyle}:${h}`, "head", <DollFace t={t} mouth={mouth} eyeStyle={eyeStyle} brow={browOf(colour)} />);
  if (eyeStyle !== "happy") add("iris", `iris:${e}:${eyeStyle}`, "iris", <DollIris eyes={EYE_COLOURS[e]} eyeStyle={eyeStyle} />);
  add("lashes", `lashes:${s}:${eyeStyle}`, "head", <DollLashes t={t} eyeStyle={eyeStyle} />);
  if (eyeStyle !== "happy") add("lids", `lids:${s}:${eyeStyle}`, "head", <DollLids t={t} eyeStyle={eyeStyle} />, { shut: true });
  worn("face", "draw", "head");
  for (const slot of [...CLOTHES.slice(0, -1), "back", "neck"]) worn(slot, "over", "body"); // (a scarf lies on a backpack's straps)
  locks("locks", "locks");
  tails(true);
  locks("front", "head");
  worn("head", "draw", "head");
  worn("hand", "draw", "hand");
  if (holds) add("grip", `grip:${s}`, "arms", <DollGrip skin={skin} />);
  return pieces;
}
const HEADS = new Set(["head", "iris", "hairback", "locks", "tail0", "tail1"]);
const TILTED = `rotate(${TILT} ${NECK.join(" ")})`;
/** The pieces as drawings, her head at its lean: for `whole`, and for one picture of her. */
export const dollDrawn = (look, options) => dollPieces(look, options).filter((one) => !one.shut).map((one) => (HEADS.has(one.moves) || (one.slot === "head" && one.part === "behind") ? <g transform={TILTED}>{one.node}</g> : one.node));
export const lookKey = (look, backdrop = "") => `doll:${JSON.stringify([look.skin, look.eyes, look.eyeStyle, look.mouth, look.hair, Object.entries(look.outfit ?? {}).sort(([a], [b]) => (a < b ? -1 : 1)), backdrop])}`;

/** All of her as one picture, `width` px wide. `box`: which part of her space (240 x 400; x from -30 to 270 is what a kept picture shows). */
export const WHOLE = [-30, 0, 300, 400];
export const DollPicture = memo(function DollPicture({ look, backdrop, width, box = WHOLE, label = "", ...rest }) {
  return <Painted id={`${lookKey(look, backdrop)}@${box.join(",")}`} box={box} width={width} label={label} {...rest}>{() => dollDrawn(look, { backdrop })}</Painted>;
}, (a, b) => lookKey(a.look, a.backdrop) === lookKey(b.look, b.backdrop) && a.width === b.width && String(a.box) === String(b.box) && a.className === b.className);
