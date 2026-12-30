import { EYE_COLOURS, EYE_STYLES, MOUTHS, SKINS } from "./body.jsx";
import { HAIR, HAIR_COLOURS, hairById } from "./hair.jsx";
import { CLOTHES } from "./clothes.jsx";
import { ACCESSORIES } from "./accessories.jsx";

// Everything she can wear, the themed sets, and the scenes behind her. All drawn for this game
// (doll space 240 × 400, see body.jsx); original designs in the site's soft lilac style.
export { EYE_COLOURS, EYE_STYLES, HAIR, HAIR_COLOURS, MOUTHS, SKINS, hairById };
export const EYES = EYE_COLOURS; // older saves call them this

export const ITEMS = [...CLOTHES, ...ACCESSORIES];
export const itemById = (id) => ITEMS.find((item) => item.id === id) ?? null;

/** The wardrobe's drawers, in the order the tabs show them. */
export const DRAWERS = [
  { id: "top", name: "tops" },
  { id: "bottom", name: "skirts & pants" },
  { id: "dress", name: "dresses" },
  { id: "outer", name: "jackets" },
  { id: "shoes", name: "shoes" },
  { id: "socks", name: "socks" },
  { id: "head", name: "hats & bows" },
  { id: "face", name: "glasses" },
  { id: "neck", name: "necklaces" },
  { id: "hand", name: "to hold" },
  { id: "back", name: "wings" },
];

// ---------------------------------------------------------------- themed sets
const piece = (id, c = 0) => ({ id, c });
export const SETS = [
  { id: "cozy", name: "cozy night in", backdrop: "night", look: { hair: piece("buns", 2), eyeStyle: "happy", mouth: "cat", outfit: { top: piece("pjtop", 0), bottom: piece("pjpants", 0), outer: piece("cardigan", 0), shoes: piece("slippers", 0), hand: piece("mug", 0) } } },
  { id: "gothic", name: "gothic lolita", backdrop: "night", look: { hair: piece("drills", 0), eyeStyle: "round", mouth: "o", outfit: { dress: piece("gothic", 0), socks: piece("striped", 0), shoes: piece("platforms", 0), head: piece("headdress", 1), hand: piece("parasol", 1), back: piece("batwings", 0) } } },
  { id: "ballet", name: "ballet recital", backdrop: "stage", look: { hair: piece("topbun", 3), eyeStyle: "sparkle", mouth: "smile", outfit: { dress: piece("tutu", 0), shoes: piece("pointes", 0), head: piece("tiara", 1), neck: piece("pearls", 0) } } },
  { id: "cafe", name: "cake shop shift", backdrop: "cafe", look: { hair: piece("braids", 2), eyeStyle: "round", mouth: "open", outfit: { dress: piece("apron", 1), socks: piece("frillsocks", 0), shoes: piece("maryjanes", 0), head: piece("headdress", 0), hand: piece("mug", 1) } } },
  { id: "picnic", name: "spring picnic", backdrop: "garden", look: { hair: piece("halfup", 3), eyeStyle: "happy", mouth: "smile", outfit: { dress: piece("sundress", 0), shoes: piece("sandals", 0), head: piece("sunhat", 0) } } },
];

// ---------------------------------------------------------------- scenes behind her
export const BACKDROPS = [
  { id: "room", name: "dressing room" },
  { id: "garden", name: "garden" },
  { id: "sakura", name: "sakura" },
  { id: "stage", name: "stage" },
  { id: "night", name: "starry night" },
  { id: "cafe", name: "cake shop" },
];
export { Backdrop } from "./scenes.jsx";
