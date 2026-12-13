// A fortune for them (phase 7b): "send this one to your partner" from the fortune slips, or one in
// your own words. The slip is a sealed `play` item (part "fortune"); they crack the cookie to read it.
// The server sees only that a cookie waits and when it's cracked.
import { openingGame } from "./gift.js";

export default openingGame({ id: "fortune-send", title: "a fortune for you", part: "fortune", what: "that fortune" });
