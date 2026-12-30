import { BOTTOMS } from "./bottoms.jsx";
import { DRESSES } from "./dresses.jsx";
import { OUTER } from "./outer.jsx";
import { TOPS } from "./tops.jsx";

// Her clothes: 42 pieces, each drawn in its own file by kind. `sew.jsx` has the cloths, laces and ribbons, `cut.jsx` cuts them to her
// measurements, `cloth.js` lays them in folds. Saved looks and gifts point to the ids and to a colour's place in its list: neither moves.
export const CLOTHES = [...TOPS, ...BOTTOMS, ...DRESSES, ...OUTER];
