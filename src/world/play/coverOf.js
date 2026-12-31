// Where a game's cover lies: public/covers/<id>.webp, 840 x 630. (They were drawings, .svg, until round 11: a phone paints such a
// drawing at the moment it scrolls into sight, a dozen at once, and the play page stood still for more than half a second. A
// picture is unpacked beside the page. design: tools/coverpics.mjs.)
export const coverOf = (id) => `/covers/${id}.webp`;
