// What's on the page under it: everything somebody may want to read, touch or look at, as boxes, and every edge it can sit on. All
// of it in one walk, when the page has come to rest, never while it moves. And what lies under a finger that taps it.

/** Never looked into: itself, and the bar it stands on. */
const SKIP = "[data-sx-old], [data-sx-away], [data-companion-stage], .app-tabs, script, style, noscript, .cursor-sparkles";
/** Covered as a whole or not at all: faces, photos (also while they're still loading), drawings, and what a page says must stay clear. */
const WHOLE = "img, video, .mm-tile, .mm-film, .msg__media, input, textarea, select, .cr, .ink-canvas, .us-photo, .mail-tabs, [class*=\"avatar\"], [class*=\"__face\"], [data-companion-avoid], [data-companion-never]";
const BUTTON = "a[href], button, [role=button], [role=link], [role=tab], [role=switch], label, summary";
/** Cards and shelves: paper, not something to press, and one that's only a drawing carries somebody too. */
const LEDGES = '#world-main [class*="card"], #world-main article, #world-main .strip, #world-main .dq-flap, #world-main .sketch, #world-main .score, #world-main .game-shelf, #world-main .paper, #world-main .shrine-pin, #world-main .ledge-pill, #world-main .ledge__shelf, #world-main .envelope-art, #world-main [data-pet-ledge]';

/** Nothing of it is seen but what's written or drawn on it. */
const bare = (css) => css.backgroundImage === "none" && css.borderTopWidth === "0px" && /^(transparent|rgba\(.*, 0\))$/.test(css.backgroundColor);
/**
 * It looks like something to press, or like somebody: a painted pill on a button (however wide it is, and also when the button is the
 * whole card and the pill only a word on it), a circle with a letter in it (who has no picture yet). Paper to write on isn't.
 */
const painted = (el, r, css) =>
  r.height >= 20 && r.height <= 64 && r.width >= 20 && parseFloat(css.borderTopLeftRadius) >= 8 && !bare(css) &&
  (el.closest(BUTTON) ? !el.matches(LEDGES) : Math.abs(r.width - r.height) < 3) && Boolean(el.textContent.trim());

/** How much of a colour is there: 0 to 1. */
const thick = (colour) => (colour === "transparent" ? 0 : Number(colour.match(/^rgba\(.*,\s*([\d.]+)\)$|\/\s*([\d.]+)\)$/)?.slice(1).find(Boolean) ?? 1));
/** You see where it begins: a picture, a line, a shadow, or paper of another colour than what it lies on. */
const sharp = (el, css) => {
  if (el.matches("img, video, canvas") || (el.tagName === "svg" && el.matches(LEDGES)) || (css.borderTopWidth !== "0px" && thick(css.borderTopColor) > 0.05) || css.boxShadow !== "none" || (/^(linear|url)/.test(css.backgroundImage) && css.borderTopLeftRadius !== "0px")) return true;
  const colour = css.backgroundColor;
  if (thick(colour) <= 0.25) return false;
  for (let on = el.parentElement; on; on = on.parentElement) {
    const paper = getComputedStyle(on).backgroundColor;
    if (thick(paper) > 0.25) return paper !== colour;
  }
  return true;
};

let range = null;
/**
 * Every box between `top` and `bottom` (px on the screen): [left, top, right, bottom], and true when it's only a place to touch.
 * `edges` (with `from` and `to`, how high and how low): it puts every edge of the page into it, too: the top of a card, a row, a
 * picture, a pill, big words. { el, y, x0, x1, off }, `off`: how far below the top of `el`.
 */
export function busyBoxes(top, bottom, root = document.body, edges = null) {
  const out = [];
  const edge = (el, r, clip, y, rim, sure) => {
    if (y < edges.from || y > edges.to || y < clip[1] - 1) return false;
    const [l, e] = [Math.max(r.left, clip[0], 0), Math.min(r.right, clip[2], innerWidth)];
    if (e - l < 56 || edges.list.some((one) => Math.abs(one.y - y) < 9 && one.l < e && one.r > l)) return false;
    const mid = (l + e) / 2;
    const over = sure ? null : document.elementFromPoint(mid, y + 5);
    // (Something lies in front of it, and doesn't begin where it does: nobody sees that edge.)
    if (over && !el.contains(over) && !over.contains(el) && !over.closest("[data-companion-stage]") && Math.abs(over.getBoundingClientRect().top - y) > 3) return false;
    const x0 = Math.min(mid, Math.max(28, l + rim));
    edges.list.push({ el, y, x0, x1: Math.max(mid, Math.min(innerWidth - 28, e - rim)), off: y - el.getBoundingClientRect().top, l, r: e });
    return true;
  };
  const wide = innerWidth;
  // (A number may be a little wider in a second.)
  const digits = /\d/;
  range ??= document.createRange();
  const add = (r, clip, more = 0, empty = false) => {
    const box = [Math.max(r.left - more, clip[0]), Math.max(r.top, clip[1]), Math.min(r.right + more, clip[2]), Math.min(r.bottom, clip[3])];
    if (box[2] - box[0] > 1 && box[3] - box[1] > 0.5) out.push(empty ? [...box, true] : box);
  };
  const look = (el, clip, main, still) => {
    if (el.matches(SKIP)) return;
    const r = el.getBoundingClientRect();
    if (r.width && r.height && (r.bottom < top - 500 || r.top > bottom + 500)) return;
    const css = getComputedStyle(el);
    // (What a page hasn't faded in yet will be there in a moment. Over the pages, a layer nobody sees is nothing.)
    main ||= el.id === "world-main" || el.matches(".chat");
    if (css.display === "none" || (!main && Number(css.opacity) < 0.05)) return;
    if (css.overflowX !== "visible" || css.overflowY !== "visible") {
      // (A rolling number is a long strip behind a small window: only the window counts, so it stays the same box every second.)
      clip = [Math.max(clip[0], r.left), Math.max(clip[1], r.top), Math.min(clip[2], r.right), Math.min(clip[3], r.bottom)];
      if (clip[2] <= clip[0] || clip[3] <= clip[1]) return;
    }
    const seen = css.visibility !== "hidden";
    let carries = 0;
    if (edges && main) {
      // (What doesn't scroll with the page carries nobody. The chat is all of its page.)
      still ||= css.position === "sticky" || (css.position === "fixed" && !el.matches(".chat"));
      if (seen && !still && r.height >= 28 && r.width >= 56 && r.top > edges.from - 20 && r.top < edges.to && !el.matches("input, textarea, select") && Number(css.opacity) > 0.5 && sharp(el, css)) {
        // (Paper that lies there a little askew: the middle of its edge, no more than that.)
        const [w, h] = [el.offsetWidth ?? r.width, el.offsetHeight ?? r.height];
        const [a, b] = [(r.height - h) / w, (r.width - w) / h];
        const askew = a > 0.012 && Math.abs(a - b) < 0.03;
        const bend = (parseFloat(css.borderTopLeftRadius) || 0) * (css.borderTopLeftRadius.includes("%") ? w / 100 : 1);
        const small = askew ? 24 : bend > 34 && bend > h * 0.4 ? 6 : 0; // (on something round: only on top)
        // (A drawing begins where something is drawn.)
        const from = el.tagName === "svg" ? Math.max(0, el.getBBox().y * el.getScreenCTM().d + el.getScreenCTM().f - r.top) : 0;
        if (from) carries = edge(el, r, clip, r.top + from, 26, true) && from + 3;
        else if (a < 0.13) carries = 3 * edge(el, r, clip, askew ? r.top + (r.height - h) / 2 : r.top, small ? r.width / 2 - small : Math.min(26, Math.max(18, bend)));
      }
    }
    // A drawn landscape that fills its card: there it stands on the ground, among the trees.
    if (edges && main && seen && !still && /^(svg|canvas)$/i.test(el.tagName) && r.height > 100 && r.height < 420) {
      const [l, e] = [clip[0], clip[2]];
      if (e - l > wide * 0.7 && e - l < wide - 8 && r.left < l + 2 && r.right > e - 2) edge(el, r, clip, Math.min(r.bottom, clip[3]) - 5, 30, true);
    }
    // (On top of a picture, or of a tile, it covers nothing of it. Close over a small button is too close.)
    const own = carries && r.height > 64 ? { left: r.left, right: r.right, bottom: r.bottom, top: r.top + carries } : r;
    if (seen && el.matches(WHOLE)) return void add(own, clip);
    if (el.tagName === "svg") {
      // (One on a button says what it does, also on a button as big as a card.)
      if (seen && r.width < wide * 0.55 && el.closest(BUTTON)) add(own, clip);
      if (seen) for (const one of el.querySelectorAll("text")) add(one.getBoundingClientRect(), clip);
      return;
    }
    // (The empty rim of one that only just comes up over the ground is nothing yet, and of a big one you only see what's in it:
    // a finger goes through to it, `thingAt`.)
    if (seen && painted(el, r, css)) add(r, clip);
    else if (seen && el.matches(BUTTON) && r.width < wide * 0.55 && clip[3] - r.top > 12 && !(r.height > 64 && bare(css))) add(own, clip, 0, bare(css));
    for (let node = el.firstChild; node; node = node.nextSibling) {
      if (node.nodeType === 1) look(node, clip, main, still);
      else if (seen && node.nodeType === 3 && node.data.trim()) {
        range.selectNodeContents(node);
        const lines = range.getClientRects();
        for (const line of lines) add(line, clip, digits.test(node.data) ? 3 : 0);
        // (Big words: on top of the letters, not on the air over them.)
        if (edges && main && !still && lines[0]?.width > 70 && lines[0].height > 22 && parseFloat(css.fontSize) > 18) edge(el, lines[0], clip, lines[0].top + lines[0].height * 0.17, 14);
      }
    }
  };
  look(root, [0, top, wide, bottom], root.id === "world-main" || Boolean(root.closest("#world-main")), false);
  return out;
}

/** Where the cards on the screen are, in a word: as long as that changes, the page is still on its way. */
export const lie = () => [...document.querySelectorAll(LEDGES)].filter((el) => !el.closest("[data-sx-old], [data-sx-away]")).map((el) => Math.round(el.getBoundingClientRect().top)).filter((y) => y > 0 && y < innerHeight).join();

/** A finger that has gone up at `x`, `y`: was it a tap (it may tremble), or did it stroke or hold? */
export const isTap = (t, x, y, now) => !t.held && (!t.moved || (Math.hypot(x - t.at.x, y - t.at.y) < 10 && now - t.since < 280));

const PRESS = `${BUTTON}, input, textarea, select, [contenteditable="true"], [contenteditable=""]`;
/** (Higher than this it's a card that is a button as a whole.) */
const CARD = 110;
/**
 * What a finger at `x`, `y` would press if the pet weren't there: { el, target, box }, or null. On a card that's a button as a whole
 * only its words, its pill and its picture count: on the empty paper a finger on the pet means the pet.
 */
export function thingAt(x, y) {
  const target = document.elementsFromPoint(x, y).find((el) => !el.closest("[data-companion-stage]"));
  const el = target?.closest(PRESS);
  if (!el || el.disabled) return null;
  const r = el.getBoundingClientRect();
  if (r.height > CARD && r.width >= innerWidth * 0.55 && !busyBoxes(0, innerHeight, el).some(([a, b, c, d]) => x > a - 5 && x < c + 5 && y > b - 5 && y < d + 5)) return null;
  return { el, target, box: [r.left, r.top, r.right, r.bottom] };
}
/** And presses it, as if the finger had met it. */
export function press({ el, target }, x, y) {
  if (el.matches("input, textarea, select, [contenteditable]")) el.focus();
  target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, composed: true, view: window, detail: 1, clientX: x, clientY: y }));
}
