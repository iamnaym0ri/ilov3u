// How far each breed reaches from where it stands (dog/reach.js and cat/reach.js: measured, and what the words mean).
import { BREEDS } from "./breeds.js";
import { REACH as CATS } from "./cat/reach.js";
import { REACH as DOGS } from "./dog/reach.js";

export const BAND = 22;
export const REACH = { ...CATS, ...DOGS };
/** (A breed nobody has measured yet: as wide as the widest.) */
export const reachOf = (breed) => REACH[Object.keys(BREEDS).find((key) => BREEDS[key] === breed)] ?? REACH[breed.species === "cat" ? "longhair" : "dachshund"];
