// Dress them up (phase 7b): you pick a look for your partner's paper doll in the dress-up game and
// send it. The look (outfit, hair, colours, a note) is a sealed `play` item (part "outfit"); the
// match points to it, and the server sees only that a look waits and when it's opened.
import { openingGame } from "./gift.js";

export default openingGame({ id: "doll-gift", title: "dress them up", part: "outfit", what: "that look" });
