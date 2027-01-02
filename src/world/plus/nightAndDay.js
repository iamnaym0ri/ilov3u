// What stands in the picture "night and day" (NightDay.jsx). Everything under `free` is free in the app, and every thing under `plus`
// takes plus (scripts/test-plus-table.mjs looks each one up). The gifts: [which, where on the shelf in hundredths].
export const NIGHT_AND_DAY = Object.freeze({
  free: {
    place: "city",
    frame: "plain",
    name: { font: "flourish", effect: "plain", colour: "plum" },
    candle: "cream",
    gifts: [["tea", 62]],
    letter: { paper: "cream", font: "hand", seal: "heart", words: "come home soon. i made soup." },
    chat: { theme: "dark", bubble: "lilac", background: "theme", words: ["home yet?", "nearly ♡"] },
  },
  plus: {
    place: "meadow",
    frame: "petals",
    name: { font: "flourish", effect: "foil", colour: "rose" },
    candle: "rose",
    gifts: [["bunny", 62], ["tulips", 33]],
    letter: { paper: "petals", font: "hand", seal: "gold", words: "come home soon. i made soup." },
    chat: { theme: "bakery", bubble: "bakery", background: "bakery", words: ["home yet?", "nearly ♡"] },
  },
});
