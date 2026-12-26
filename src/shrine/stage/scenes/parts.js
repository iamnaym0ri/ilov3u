// What a place is made of. `back` and `over`: a layer as wide as the page, standing on its foot or hanging
// from its top (under the clock). `bit`: one small thing that lives, where it stands when it rests.

/** A layer standing on the page's foot, `h` tall (0,0 is its top left corner). */
export const back = (h, ...art) => ({ at: "bottom", x: 0, y: 0, w: 440, h, still: true, art: art.flat(9).join("") });
/** A layer hanging from the top; 0 is just under the clock, so draw up to -90 to run behind it. */
export const over = (h, ...art) => ({ at: "top", x: 0, y: 0, w: 440, h, still: true, art: art.flat(9).join("") });
/**
 * One living thing: `at` "top" or "bottom" (its `y` counts from there), `move` its motions (scene.css sc-*:
 * "sway 6s -2s"), `o` the point it turns round, `v` the motions' numbers (a bare number is in the sheet's
 * units), `rest` its opacity in a still (0: only there while it happens).
 */
export const bit = (at, x, y, w, h, art, move, { o, v, rest } = {}) => ({ at, x, y, w, h, art: [art].flat(9).join(""), move: [move].flat(), o, v, rest });
