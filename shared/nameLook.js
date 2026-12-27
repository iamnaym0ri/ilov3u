// How someone writes their own name (round 4): `nameLook` in their card, { font, colour, effect } of the shrine's
// fonts, inks and effects. Each is kept only when it isn't the plain one.
import { COLOURS, EFFECTS, FONTS, isHexColour } from "./shrine.js";

/** How a name looks when nobody chose anything: the app's own letters. */
export const PLAIN_NAME = Object.freeze({ font: "rounded", colour: "plum", effect: "plain" });

/** A name's look made safe: null when it's all plain; what this phone doesn't know is left out. */
export function cleanNameLook(look) {
  if (!look || typeof look !== "object") return null;
  const known = (list, value, plain) => (value !== plain && list.some((one) => one.key === value) ? value : null);
  const font = known(FONTS, look.font, PLAIN_NAME.font);
  const colour = isHexColour(look.colour) ? look.colour.toLowerCase() : known(COLOURS, look.colour, PLAIN_NAME.colour);
  const effect = known(EFFECTS, look.effect, PLAIN_NAME.effect);
  return font || colour || effect ? { ...(font ? { font } : {}), ...(colour ? { colour } : {}), ...(effect ? { effect } : {}) } : null;
}
