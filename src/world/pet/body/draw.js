// One picture of the pet at one moment: a dog's (dog/draw.js) or a cat's (cat/draw.js).
import { drawPet as drawCat } from "./cat/draw.js";
import { drawPet as drawDog } from "./dog/draw.js";

export const INK = "#46152a";
export const MIDDLE = 47; // what it turns round
export const drawPet = (ctx, breed, bones, look) => (breed.species === "cat" ? drawCat : drawDog)(ctx, breed, bones, look);
