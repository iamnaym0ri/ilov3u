// The tile a picture in the viewer belongs to: where it is on the page, and that it's empty while its picture is up there.

/** A tile's place on the screen and how round it is: { x, y, w, h, r }; null when it can't be seen. */
export function tileOf(element) {
  if (!element?.isConnected) return null;
  const box = element.getBoundingClientRect();
  if (box.width < 8 || box.height < 8 || box.bottom < 20 || box.top > innerHeight - 20 || box.right < 8 || box.left > innerWidth - 8) return null;
  // (Its own corners, or those of what cuts it: an album's.)
  let radius = 0;
  for (let node = element, n = 0; node && n < 4 && !radius; node = node.parentElement, n += 1) if (node === element || Math.abs(node.getBoundingClientRect().width - box.width) < 3) radius = parseFloat(getComputedStyle(node).borderTopLeftRadius) || 0;
  return { x: box.left, y: box.top, w: box.width, h: box.height, r: Math.min(radius, box.width / 2, box.height / 2) };
}

/** Keeps one tile empty at a time: `away(element)`, `away(null)` gives the last one its picture back. */
export function makeAway() {
  let now = null;
  return (element) => {
    if (now === element) return;
    now?.removeAttribute("data-pv-away");
    now = element ?? null;
    now?.setAttribute("data-pv-away", "");
  };
}

/** Somebody has turned to one whose tile is further along: the page behind goes there, so it has a place to go back to. */
export function bringNear(element) {
  if (element?.isConnected && !tileOf(element)) element.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
}
