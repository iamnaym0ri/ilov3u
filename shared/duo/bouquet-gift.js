// A bouquet for your partner (phase 7b): made in the bouquet maker (the solo game), tied up, and
// given. The arrangement (flowers, wrap, ribbon and the card's words) is a sealed `play` item (part
// "bouquet"); the match points to it, and the server sees only that a gift waits and when it's opened.
import { openingGame } from "./gift.js";

export default openingGame({ id: "bouquet-gift", title: "a bouquet for you", part: "bouquet", what: "your bouquet" });
