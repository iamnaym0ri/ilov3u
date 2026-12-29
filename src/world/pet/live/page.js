// What's on the page under it: everything somebody may want to read, touch or look at, as boxes, and the upper edges it can sit on.
// Looked at when the page has come to rest, never while it moves.

/** Never looked into: itself, the bar it stands on, and what's marked as fine to cover. */
const SKIP = "[data-companion-stage], .app-tabs, [data-companion-ok], script, style, noscript, .cursor-sparkles";
/** Covered as a whole or not at all: faces, photos (also while they're still loading), drawings, and what a page says must stay clear. */
const WHOLE = "img, video, .mm-tile, .mm-film, .msg__media, input, textarea, select, .cr, .ink-canvas, [class*=\"avatar\"], [class*=\"__face\"], [data-companion-avoid], [data-companion-never]";
const BUTTON = "a[href], button, [role=button], [role=link], [role=tab], [role=switch], label, summary";
/** Cards and shelves whose upper edge can carry somebody (not in the chat: its messages move by themselves). */
const LEDGES = '#world-main [class*="card"], #world-main article, #world-main .strip, #world-main .dq-flap, #world-main .sketch, #world-main .score, #world-main .game-shelf, #world-main .paper, #world-main .shrine-pin, #world-main .ledge-pill, #world-main .ledge__shelf, #world-main [data-pet-ledge]';

let range = null;
/** Every box between `top` and `bottom` (px on the screen): [left, top, right, bottom]. */
export function busyBoxes(top, bottom, root = document.body) {
  const out = [];
  const wide = innerWidth;
  // (A number may be a little wider in a second.)
  const digits = /\d/;
  range ??= document.createRange();
  const add = (r, clip, more = 0) => {
    const box = [Math.max(r.left - more, clip[0]), Math.max(r.top, clip[1]), Math.min(r.right + more, clip[2]), Math.min(r.bottom, clip[3])];
    if (box[2] - box[0] > 1 && box[3] - box[1] > 0.5) out.push(box);
  };
  const look = (el, clip, main) => {
    if (el.matches(SKIP)) return;
    const r = el.getBoundingClientRect();
    if (r.width && r.height && (r.bottom < top - 500 || r.top > bottom + 500)) return;
    const css = getComputedStyle(el);
    // (What a page hasn't faded in yet will be there in a moment. Over the pages, a layer nobody sees is nothing.)
    main ||= el.id === "world-main";
    if (css.display === "none" || (!main && Number(css.opacity) < 0.05)) return;
    if (css.overflowX !== "visible" || css.overflowY !== "visible") {
      // (A rolling number is a long strip behind a small window: only the window counts, so it stays the same box every second.)
      clip = [Math.max(clip[0], r.left), Math.max(clip[1], r.top), Math.min(clip[2], r.right), Math.min(clip[3], r.bottom)];
      if (clip[2] <= clip[0] || clip[3] <= clip[1]) return;
    }
    const seen = css.visibility !== "hidden";
    if (seen && el.matches(WHOLE)) return void add(r, clip);
    if (el.tagName === "svg") {
      // (A small one on a button says what it does, also on a button as big as a card.)
      if (seen && r.width <= 44 && el.closest(BUTTON)) add(r, clip);
      if (seen) for (const one of el.querySelectorAll("text")) add(one.getBoundingClientRect(), clip);
      return;
    }
    if (seen && el.matches(BUTTON) && r.width < wide * 0.55) add(r, clip);
    for (let node = el.firstChild; node; node = node.nextSibling) {
      if (node.nodeType === 1) look(node, clip, main);
      else if (seen && node.nodeType === 3 && node.data.trim()) {
        range.selectNodeContents(node);
        for (const line of range.getClientRects()) add(line, clip, digits.test(node.data) ? 3 : 0);
      }
    }
  };
  look(root, [0, top, wide, bottom], false);
  return out;
}

/** The edges on the screen between `top` and `bottom`: { el, y, x0, x1 }, the lowest first. */
export function ledgesOn(top, bottom) {
  const out = [];
  for (const el of document.querySelectorAll(LEDGES)) {
    const r = el.getBoundingClientRect();
    if (r.width < 110 || r.height < 36 || r.top < top || r.top > bottom || r.right < 60 || r.left > innerWidth - 60) continue;
    if (el.closest("[hidden], [inert], .chat") || out.some((one) => Math.abs(one.y - r.top) < 3 && one.x0 <= r.left + 30 && one.x1 >= r.right - 30)) continue;
    const css = getComputedStyle(el);
    if (css.position === "fixed" || css.visibility === "hidden") continue;
    // (Something you see an edge of: paper, not only a box.)
    if (el.tagName !== "svg" && css.backgroundImage === "none" && css.borderTopWidth === "0px" && css.boxShadow === "none" && /^(transparent|rgba\(.*, 0\))$/.test(css.backgroundColor)) continue;
    out.push({ el, y: r.top, x0: Math.max(28, r.left + 26), x1: Math.min(innerWidth - 28, r.right - 26) });
  }
  return out.sort((a, b) => b.y - a.y);
}
