// Pure layout rules for the chat's photos (kept apart from the React parts so they can be tested).

/**
 * Discord's multi-image arrangement: one, two side by side, a big one beside two stacked, a 2 × 2
 * grid, then rows of three with whatever doesn't fit a row of three on top (one wide, or two).
 * Returns rows as tile counts; "feature" is the 3-photo layout.
 */
export function mosaic(count) {
  switch (count) {
    case 0:
      return [];
    case 1:
      return [1];
    case 2:
      return [2];
    case 3:
      return "feature";
    case 4:
      return [2, 2];
    default: {
      const top = count % 3;
      return [...(top ? [top] : []), ...Array.from({ length: Math.floor(count / 3) }, () => 3)];
    }
  }
}

/**
 * In a row of three a photo is about a hundred points wide: the phone's own small copy (360 px, core: thumbnailEdge) is sharp
 * there and takes a thirtieth of the memory of the whole one. Long ones aren't (a screenshot's small copy is too narrow), nor is
 * one that was just sent from here: what it has on stays on.
 */
export const smallEnough = (item) => item.type === "image" && Boolean(item.thumb) && !item.localUrl && !item.under && Math.min(item.width, item.height) / Math.max(item.width, item.height) >= 0.7;

/** A solo photo's shape in the bubble: its own aspect ratio, with panoramas and very tall shots gently capped. */
export const soloRatio = (width, height) => (width && height ? Math.min(3, Math.max(0.42, width / height)) : 1);

/**
 * How much room there is over a message in one person's run (Chat.css .msg[data-room]): words follow words closely; before
 * and after anything that's looked at (pictures, a song, a card, a sticker), and under little reactions, there's "some".
 */
export const roomOf = (previous, message) =>
  previous && previous.kind === "text" && message.kind === "text" && !message.replyTo && !Object.values(previous.reactions ?? {}).some(Boolean) ? undefined : "some";

/** The numbers Chat.css draws an album with (the source's, unchanged: #269). */
export const ALBUM_GAP = 3;
export const MEDIA_MAX_H = 440;
/** --bubble-max: min(78vw, 360px). */
export const bubbleMax = (viewport) => Math.min(viewport * 0.78, 360);
const ROW_RATIO = { 1: 2, 2: 2, 3: 3 };
const FEATURE_RATIO = 3 / 2;

/**
 * Where each tile of an album sits, as Chat.css lays it out (the .album, .album__row and
 * .album--feature rules), for the tests and the render check: `items` are { width, height } (the
 * sizes sealed inside the item, so the space is right before anything is opened), `width` is
 * --bubble-max. Returns the album's box and each tile's { x, y, w, h } in the album, in order.
 */
export function albumBoxes(items, width) {
  const count = items.length;
  if (!count) return { width: 0, height: 0, tiles: [] };
  if (count === 1) {
    const ratio = soloRatio(items[0].width, items[0].height);
    const w = Math.min(width, MEDIA_MAX_H * ratio);
    const h = w / ratio;
    return { width: w, height: h, tiles: [{ x: 0, y: 0, w, h }] };
  }
  const layout = mosaic(count);
  if (layout === "feature") {
    const height = width / FEATURE_RATIO;
    const big = ((width - ALBUM_GAP) * 2) / 3;
    const small = (width - ALBUM_GAP) / 3;
    const half = (height - ALBUM_GAP) / 2;
    return {
      width,
      height,
      tiles: [
        { x: 0, y: 0, w: big, h: height },
        { x: big + ALBUM_GAP, y: 0, w: small, h: half },
        { x: big + ALBUM_GAP, y: half + ALBUM_GAP, w: small, h: half },
      ],
    };
  }
  const tiles = [];
  let y = 0;
  layout.forEach((inRow, row) => {
    const h = width / ROW_RATIO[inRow];
    const w = (width - ALBUM_GAP * (inRow - 1)) / inRow;
    for (let i = 0; i < inRow; i++) tiles.push({ x: i * (w + ALBUM_GAP), y, w, h });
    y += h + (row < layout.length - 1 ? ALBUM_GAP : 0);
  });
  return { width, height: y, tiles };
}
