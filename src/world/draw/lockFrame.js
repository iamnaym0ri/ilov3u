// The card on a lock screen (request 574): for their lock screen one draws in the card itself, so what's drawn is what
// lands. Its place and size are here once, in the page's units (a screen is 1000 wide), measured on an iPhone 11 (2164
// high): from 1446 to 1830. iOS puts it as far from the bottom on every iPhone. Pure, for the tests.
import { inkBounds, PAGE, SCREEN_TALL, SIZES } from "./ink.js";
import { decodeStroke, encodeStroke } from "../../../shared/duo/drawing.js";

/** `below`: from the card to the screen's bottom. `air`: what the card keeps free inside its edge (12 points: LoveNoteActivity.swift), so ink lands at least as large as it was drawn. */
export const LOCK_CARD = Object.freeze({ x: 34, w: 932, h: 384, below: 334, air: 29 });

const inset = (box, by) => ({ x: box.x + by, y: box.y + by, w: box.w - by * 2, h: box.h - by * 2 });
/** The card on a screen `tall` high. */
export const lockFrame = (tall = SCREEN_TALL) => ({ x: LOCK_CARD.x, y: tall - LOCK_CARD.below - LOCK_CARD.h, w: LOCK_CARD.w, h: LOCK_CARD.h });
/** Where ink can be in it. */
export const lockInk = (tall = SCREEN_TALL) => inset(lockFrame(tall), LOCK_CARD.air);

export const isIn = (box, [x, y]) => x >= box.x && y >= box.y && x <= box.x + box.w && y <= box.y + box.h;
const clampTo = (box, [x, y, ...more]) => [Math.min(box.x + box.w, Math.max(box.x, x)), Math.min(box.y + box.h, Math.max(box.y, y)), ...more];

/** Which part of the way from `a` to `b` is inside `box`: [from, to] (0 to 1), or null. */
export function insideOf(box, a, b) {
  let [from, to] = [0, 1];
  for (const [at, way, low, high] of [[a[0], b[0] - a[0], box.x, box.x + box.w], [a[1], b[1] - a[1], box.y, box.y + box.h]]) {
    if (!way) {
      if (at < low || at > high) return null;
      continue;
    }
    const cuts = [(low - at) / way, (high - at) / way];
    from = Math.max(from, Math.min(...cuts));
    to = Math.min(to, Math.max(...cuts));
  }
  return from <= to ? [from, to] : null;
}

/**
 * Between the finger and the pen: only what's inside `box` is ink. A line that leaves it stops at the edge; if the same
 * finger comes back in, the next one begins there. `pen`: { begin(point), move(points, ahead), end(at) }; points are
 * [x, y, ms]. A touch no further than `near` outside begins at the edge.
 */
export function inkGate(box, pen, near = LOCK_CARD.air * 1.5) {
  let last = null;
  let down = false;
  const along = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);
  return {
    begin(point) {
      last = isIn(inset(box, -near), point) ? clampTo(box, point) : point;
      down = isIn(box, last) && pen.begin(last) !== false;
    },
    move(points, ahead = []) {
      let run = [];
      for (const point of points) {
        const part = insideOf(box, last, point);
        if (part && (down || part[1] > part[0])) {
          down ||= pen.begin(along(last, point, part[0])) !== false;
          if (down) run.push(along(last, point, part[1]));
        }
        if (down && !isIn(box, point)) {
          if (run.length) pen.move(run, []);
          run = [];
          pen.end(point[2]);
          down = false;
        }
        last = point;
      }
      if (run.length) pen.move(run, ahead.every((each) => isIn(box, each)) ? ahead : []);
    },
    end(at) {
      if (down) pen.end(at);
      down = false;
    },
  };
}

/** Is this one drawn in the card? */
export function drawnInCard({ on, h, strokes, under = [] }) {
  if (on !== "lock") return false;
  const [ink, frame] = [inkBounds([...under, ...strokes]), lockFrame(h)];
  return Boolean(ink) && isIn(inset(frame, -4), [ink.x, ink.y]) && isIn(inset(frame, -4), [ink.x + ink.w, ink.y + ink.h]);
}

/** A sent drawing's lines as the bottom layer in the card of a screen `tall` high: whole, as it is if it was drawn there, else smaller, in the middle. */
export function underInCard({ strokes, under = [], h = PAGE }, tall = SCREEN_TALL) {
  const all = [...under, ...strokes];
  const ink = inkBounds(all);
  if (!ink) return [];
  const box = lockInk(tall);
  const down = tall - h; // as far from the bottom as it was
  const as = isIn(inset(box, -4), [ink.x, ink.y + down]) && isIn(inset(box, -4), [ink.x + ink.w, ink.y + ink.h + down]);
  if (as && !down) return all;
  const room = inset(box, SIZES[1] / 2);
  const k = as ? 1 : Math.min(1, room.w / ink.w, room.h / ink.h);
  const [dx, dy] = as ? [0, down] : [box.x + box.w / 2 - (ink.x + ink.w / 2) * k, box.y + box.h / 2 - (ink.y + ink.h / 2) * k];
  return all.map((stroke) => {
    const { ink: colour, size, gap, points } = decodeStroke(stroke);
    return encodeStroke({ ink: colour, size: SIZES[size] * k > (SIZES[0] + SIZES[1]) / 2 ? 1 : 0, gapMs: gap * 10, points: points.map(([x, y, cs]) => [Math.round(x * k + dx), Math.round(y * k + dy), cs * 10]) });
  });
}

/** The canvas is their whole lock screen when their phone puts drawings on its wallpaper, whatever the hour; else the card. */
export const isFull = (doors) => Boolean(doors?.wall);

/** A page `tall` high, whole and as large as `room` ({ w, h }) allows; edge to edge on a phone of the same shape. { x, y, w, h, edges }: `edges`: it goes to all of them. */
export function wholePage(room, tall = SCREEN_TALL) {
  const edges = Math.abs((room.h / room.w) * PAGE - tall) < 30;
  const w = edges ? room.w : Math.min(room.w, (room.h * PAGE) / tall);
  const h = (w * tall) / PAGE;
  return { x: (room.w - w) / 2, y: (room.h - h) / 2, w, h, edges };
}

/** A sent drawing's lines on a whole screen `tall` high: where they were drawn, at their own size (one from the card is as far from the bottom). */
export function underOnWhole(drawing, tall = SCREEN_TALL) {
  const { strokes, under = [], h = PAGE } = drawing;
  const all = [...under, ...strokes];
  const down = drawnInCard(drawing) ? tall - h : Math.round((tall - h) / 2);
  if (!down) return all;
  return all.map((stroke) => stroke.map((value, i) => (i === 3 ? value + down : value)));
}

/** How the card shows it, in the page's units: its ink as large as the card's room, from the middle. { x, y, k }: `k` times as big, then moved. */
export function asOnCard({ strokes, under = [], h }) {
  const [ink, box] = [inkBounds([...under, ...strokes]), lockInk(h)];
  const k = Math.min(box.w / ink.w, box.h / ink.h);
  return { k, x: box.x + box.w / 2 - (ink.x + ink.w / 2) * k, y: box.y + box.h / 2 - (ink.y + ink.h / 2) * k };
}
