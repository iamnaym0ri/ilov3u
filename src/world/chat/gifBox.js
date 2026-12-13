// The GIF box's grid and search (the source app's GIF box UI, ported as it is; lists/68). Plain functions,
// so tests can read them (scripts/test-chat-port.mjs); GifPicker.jsx draws the sheet.

/** The search's ideas, shown while the field is empty (trending fills the grid meanwhile). */
export const IDEAS = Object.freeze(["hug", "love", "cute", "miss you", "sleepy", "happy", "kiss", "cat"]);
/** The search waits this long after the last letter. */
export const SEARCH_DELAY_MS = 300;
/** The next page loads when the grid is this close to its end. */
export const MORE_WITHIN_PX = 400;

/** Three columns, each GIF going to the shortest one, so the grid stays even. */
export function columns(gifs, count = 3) {
  const cols = Array.from({ length: count }, () => ({ height: 0, items: [] }));
  for (const gif of gifs) {
    const ratio = gif.preview?.width && gif.preview?.height ? gif.preview.height / gif.preview.width : 0.75;
    const col = cols.reduce((low, c) => (c.height < low.height ? c : low), cols[0]);
    col.items.push({ gif, ratio });
    col.height += ratio;
  }
  return cols;
}

/** Each GIF once, in the order the pages brought them (a later page can repeat one). */
export function uniqueGifs(list) {
  const seen = new Set();
  return list.filter((gif) => !seen.has(gif.id) && seen.add(gif.id));
}

/** Whether a scrolled grid is near enough its end to ask for more. */
export const nearEnd = (node) => node.scrollHeight - node.scrollTop - node.clientHeight < MORE_WITHIN_PX;
