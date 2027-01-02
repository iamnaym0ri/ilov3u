// A breed's own colours, for whatever it leaves behind: hairs in its bed.
import { breedOf } from "../body/breeds.js";

export function breedColours(breed) {
  const c = breedOf(breed).colors;
  return { hair: c.coat ?? c.skin, light: c.light ?? "#fff8ee", sock: c.sock ?? c.coat ?? c.skin, ink: c.ink ?? "#46152a" };
}
