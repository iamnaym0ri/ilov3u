// Where a game's cover lies: public/covers/<id>.svg (320 x 240), or .webp (840 x 630) where the drawing is so fine that a picture of it
// opens faster and weighs less.
const PICTURES = new Set(["bouquet", "bouquet-gift", "colour-by-number", "doll-gift", "herb-match", "herb-sequence", "kaleidoscope", "paper-doll", "petal-catch", "picture-stitch"]);
export const coverOf = (id) => `/covers/${id}.${PICTURES.has(id) ? "webp" : "svg"}`;
