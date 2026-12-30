// Every sticker's picture by name, and the file it's drawn in. (No drawing here: this list is there at once, the drawings come when one is shown.)
const FILES = {
  little: ["kitten", "sprig", "pointe", "bow", "brush", "star", "bottle", "mirror", "cake"],
  luck: ["capsule", "fortune", "lantern", "clover", "card", "teacup"],
  artsy: ["bouquet", "vase", "prism", "wardrobe"],
  brain: ["charm", "stitch-heart", "red-thread", "letter-seal", "swatch", "herbal-tea"],
  dexterity: ["paw", "mochi", "crane", "paper-plane", "stamp", "petal", "penlight"],
  pastime: ["charm-bracelet", "crown", "herb-basket", "polaroid", "magnifier"],
};
export const FILE_OF = Object.fromEntries(Object.entries(FILES).flatMap(([file, names]) => names.map((name) => [name, file])));
export const STICKER_ARTS = Object.keys(FILE_OF);
