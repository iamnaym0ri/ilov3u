import { BACK, FACE, HAND, HEAD, NECKWEAR } from "./extras.jsx";
import { SHOES, SOCKS } from "./shoes.jsx";

// Shoes, socks and everything else she can wear or hold: 50 things. `shoes.jsx` has what's on her feet, `extras.jsx` the rest.
export const ACCESSORIES = [...SOCKS, ...SHOES, ...HEAD, ...FACE, ...NECKWEAR, ...HAND, ...BACK];
