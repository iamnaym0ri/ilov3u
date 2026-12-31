// How the drawings lie on the book's pages (round 3): in rows as wide as the page, each row as high as what's in it
// makes it, so big ones and small ones come by themselves and nothing is cut. Pure (scripts/test-sketchbook.mjs).

/** How wide a drawing (`ratio`: wide over high) lies on a page of the open book (bookArt.jsx), in hundredths of the book's width. */
const ROOM = { w: 36.5, h: 42.5 };
export const sheetWide = (ratio) => Math.min(ROOM.w, ROOM.h * ratio);

/** How high a row wants to be, one after the other: that's the scrapbook in it. */
const HIGH = [1, 0.74, 0.88, 0.68];

/**
 * `ratios`: each piece's width for one of height. `width`: the page's; `gap` between two; `tall`: a big row's height.
 * Answers rows of { items: [index], high }: every row but the last fills the page.
 */
export function rowsOf(ratios, { width, gap = 16, tall = 226 }) {
  const rows = [];
  let row = [];
  let sum = 0;
  const wants = () => tall * HIGH[rows.length % HIGH.length];
  const fits = (many, ratio) => (width - gap * (many - 1)) / ratio;
  ratios.forEach((ratio, i) => {
    row.push(i);
    sum += ratio;
    const high = fits(row.length, sum);
    if (high > wants() * 1.12 && !(row.length > 1 && high < tall * 1.04 && ratios.length - i === 2)) return;
    rows.push({ items: row, high: Math.min(high, tall * 1.25) });
    row = [];
    sum = 0;
  });
  if (row.length) {
    // The last few don't have to fill it. One alone gets the room of a big one.
    const want = row.length === 1 ? tall : Math.max(wants(), tall * 0.8);
    rows.push({ items: row, high: Math.min(fits(row.length, sum), want), loose: true });
  }
  return rows;
}

const luckOf = (id) => {
  let n = 7;
  for (const letter of String(id)) n = (n * 31 + letter.charCodeAt(0)) % 997;
  return n;
};
/** What holds it on the page, always the same: a strip of tape, two at its corners, photo corners or a wire clip (holds.css). */
export const holdOf = (id) => (id === "landed" ? "tape" : ["tape", "corners", "two", "tape", "clip", "corners", "two"][(luckOf(id) >> 2) % 7]);
/** A small tilt of its own for each piece, always the same one. */
export function tiltOf(id) {
  const n = luckOf(id);
  return (((n % 37) / 36) * 3.2 - 1.6).toFixed(2);
}
