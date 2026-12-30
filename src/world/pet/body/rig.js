// The skeleton at work: a dog's (dog/rig.js) or a cat's (cat/rig.js). `new Rig(breed, pose)` gives the right one.
import { Rig as CatRig } from "./cat/rig.js";
import { Rig as DogRig } from "./dog/rig.js";

export const GROUND = 86;
export const LEGS = ["bf", "ff", "bn", "fn"];
export function Rig(breed, pose = "sit") {
  return new (breed.species === "cat" ? CatRig : DogRig)(breed, pose);
}
