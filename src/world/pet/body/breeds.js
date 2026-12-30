// Every breed there is: the dogs (dog/breeds.js) and the cats (cat/breeds.js). Each kind has a body of its own: how it's
// drawn, its bones, its poses, steps and small movements lie together in its folder.
import { BREEDS as CATS } from "./cat/breeds.js";
import { BREEDS as DOGS } from "./dog/breeds.js";

export const BREEDS = { ...CATS, ...DOGS };
export const breedOf = (name) => BREEDS[name] ?? BREEDS.tabby;
