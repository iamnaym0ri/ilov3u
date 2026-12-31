// Fingers and the pencil on the canvas (round 11). One finger draws; two on the page pinch and move it; a short tap with two is one
// step back, with three one forward. A line the first finger had just begun is taken back when the second comes. Once an Apple
// Pencil has drawn, a finger or a palm doesn't any more, it only moves the page. Beside the page one finger slides from
// the card to the sketchbook (Easel.jsx). A shape that's still in the hand is moved, pulled and turned here.
//
// No React and no page in here: `now()` says how things are, the other functions do what's asked.
import { boxOf, isForm, isStamp, isWay, ratioOf } from "../studio/forms.js";
import { inkGate } from "../draw/lockFrame.js";
import { pinched } from "./lens.js";

const YOUNG = 260; // ms: a line this young was meant to be a pinch
const SHORT = 12; // px: and one this short too
const TAP = 360; // ms from the first finger down to the last one up
const STILL = 520; // ms at one place: the line becomes what it was meant to be
export const GRIP = 24; // px round a handle

/** The handles of a form on the stage: { ends: [[x, y], …], turn: [x, y] | null, middle }. `to(point)`: from the plane to the stage. */
export function handlesOf(stroke, to) {
  if (isWay(stroke.tool)) return { ends: [to(stroke.points[0]), to(stroke.points.at(-1))], turn: null, middle: null };
  const { x, y, w, h, turn } = boxOf(stroke);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const [mx, my] = to([x + w / 2, y + h / 2]);
  const k = (to([x + w, y])[0] - to([x, y])[0]) / w;
  const place = (px, py) => [mx + px * c - py * s, my + px * s + py * c];
  // A little outside, so a small one can still be taken by its middle.
  const [hw, hh] = [(w * k) / 2 + 12, (h * k) / 2 + 12];
  return { ends: [place(-hw, -hh), place(hw, -hh), place(hw, hh), place(-hw, hh)], turn: place(0, -hh - 32), middle: [mx, my], angle: turn, half: [hw, hh] };
}

/**
 * `now()`: { pen, kit, rich, stage: { left, top }, view, part: { box, win }, air (how far beside the page a touch still counts), gate (the
 * card's: where ink can be), can } or null. `slide`: { down(event), move(event), up(event) }, down answers whether it took it.
 */
export function createHand({ now, slide, onDraw, onDrawn, onView, onRest, onPour, onUndo, onRedo, onClean, guess }) {
  const fingers = new Map();
  const palms = new Set();
  let mode = null; // "draw", "press", "late", "held", "pan", "pinch", "slide", "wait"
  let pencil = false;
  let line = null; // { pen, hand, part, tapped }
  let grab = null;
  let pinch = null;
  let still = null; // { x, y, timer }

  const inStage = (event, { stage }) => [event.clientX - stage.left, event.clientY - stage.top];
  const onto = ({ box, win }, x, y) => [win.x + ((x - box.x) / box.w) * win.w, win.y + ((y - box.y) / box.h) * win.h];
  const scaleOf = ({ box, win }) => box.w / win.w;
  const unit = (event, at) => {
    const [x, y] = inStage(event, at);
    return [...onto(at.part, x, y), event.timeStamp || performance.now(), event.pointerType === "pen" ? Math.max(0.05, event.pressure || 0.5) : 0.5];
  };
  const first = () => fingers.values().next().value;
  const hush = () => {
    clearTimeout(still?.timer);
    still = null;
  };

  // ---------- a line held still ----------
  const wait = (x, y) => {
    if (still && Math.hypot(x - still.x, y - still.y) < 5) return;
    clearTimeout(still?.timer);
    still = { x, y, timer: setTimeout(() => {
      const active = line?.pen.active;
      if (mode !== "draw" || !active || active.clean || active.points.length < 5) return;
      const made = guess()?.(active.points, 34 / scaleOf(line.part));
      if (!made) return;
      line.pen.clean(made.points, made.kind);
      onClean(made.kind);
    }, STILL) };
  };

  /** What was begun a moment ago is undone. */
  const drop = () => {
    hush();
    if (mode === "draw") line.pen.cancel();
    if (mode === "held" && grab) line.pen.adjust(grab.was);
    if (mode === "slide") slide.up(null);
    line = null;
    grab = null;
    mode = null;
  };

  // ---------- a form in the hand ----------
  const toStage = (part) => ([x, y]) => [part.box.x + (x - part.win.x) * scaleOf(part), part.box.y + (y - part.win.y) * scaleOf(part)];
  const gripAt = (held, at, x, y) => {
    const { ends, turn, middle, angle = 0, half } = handlesOf(held, toStage(at.part));
    const near = ([px, py]) => Math.hypot(x - px, y - py);
    if (turn && near(turn) < GRIP) return { kind: "turn", from: Math.atan2(y - middle[1], x - middle[0]) };
    const closest = ends.reduce((best, end, i) => (near(end) < near(ends[best]) ? i : best), 0);
    const inside = middle ? (() => {
      const [dx, dy] = [x - middle[0], y - middle[1]], [c, s] = [Math.cos(-angle), Math.sin(-angle)];
      return Math.abs(dx * c - dy * s) < half[0] + 4 && Math.abs(dx * s + dy * c) < half[1] + 4;
    })() : (() => {
      const [[ax, ay], [bx, by]] = ends, long = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / long));
      return Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t) < GRIP;
    })();
    // (A small one's corners leave its middle free.)
    if (near(ends[closest]) < (inside ? Math.min(GRIP, (half ? Math.min(...half) : 60) * 0.55) : GRIP + 4)) return { kind: "end", which: closest };
    return inside ? { kind: "move" } : null;
  };
  const pull = (x, y) => {
    const { kind, which, was, part, x: x0, y: y0, from } = grab;
    const k = scaleOf(part);
    const [dx, dy] = [(x - x0) / k, (y - y0) / k];
    const by = ([px, py, ...more]) => [px + dx, py + dy, ...more];
    if (kind === "move") return line.pen.adjust({ points: was.points.map(by) });
    if (isWay(was.tool)) return line.pen.adjust({ points: was.points.map((point, i) => ((i ? 1 : 0) === which ? by(point) : point)) });
    const box = boxOf(was);
    if (kind === "turn") {
      const [mx, my] = toStage(part)([box.x + box.w / 2, box.y + box.h / 2]);
      let turn = box.turn + Math.atan2(y - my, x - mx) - from;
      // Upright and level hold it a little.
      const near = Math.round(turn / (Math.PI / 4)) * (Math.PI / 4);
      if (Math.abs(turn - near) < 0.06) turn = near;
      return line.pen.adjust({ turn: Math.atan2(Math.sin(turn), Math.cos(turn)) });
    }
    // A corner: the one across stays where it is, however it's turned.
    const [c, s] = [Math.cos(box.turn), Math.sin(box.turn)];
    const [sx, sy] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][which];
    let [w, h] = [box.w + (dx * c + dy * s) * sx, box.h + (-dx * s + dy * c) * sy];
    const least = 16 / k, ratio = ratioOf(was.tool);
    if (ratio) {
      w = Math.max(least, (w + h / ratio) / 2);
      h = w * ratio;
    } else [w, h] = [Math.max(least, w), Math.max(least, h)];
    const [gx, gy] = [((w - box.w) / 2) * sx, ((h - box.h) / 2) * sy];
    const [cx, cy] = [box.x + box.w / 2 + gx * c - gy * s, box.y + box.h / 2 + gx * s + gy * c];
    return line.pen.adjust({ points: [[cx - w / 2, cy - h / 2, 0.5], [cx + w / 2, cy + h / 2, 0.5]] });
  };

  // ---------- one finger ----------
  const start = (event, at) => {
    const { pen, kit, part, view } = at;
    const [x, y] = inStage(event, at);
    let tapped = true;
    if (pen.held && at.can) {
      const grip = gripAt(pen.held, at, x, y);
      line = { pen, part };
      if (grip) {
        grab = { ...grip, was: pen.held, part, x, y };
        mode = "held";
        return;
      }
      pen.letGo();
      tapped = false; // that tap put it down: it doesn't draw another
    }
    const { box } = part, air = at.air;
    const paper = x >= box.x - air && y >= box.y - air && x <= box.x + box.w + air && y <= box.y + box.h + air;
    if (!at.can) return;
    if (!paper || (event.pointerType === "touch" && pencil)) {
      if (view.z > 1) {
        mode = "pan";
        pinch = { base: view, from: { x, y, d: 1 }, last: view, moved: false, seen: [] };
      } else if (!paper && slide.down(event)) mode = "slide";
      return;
    }
    if (kit.tool === "fill") {
      mode = "press";
      line = { pen, part, x, y };
      return;
    }
    if (!tapped && isStamp(kit.tool)) {
      mode = "late"; // that touch put the last one down; only if it goes on is it another
      return;
    }
    begin(event, at, tapped);
  };
  const begin = (event, at, tapped) => {
    const { pen, kit, part, view, gate } = at;
    const [x, y] = inStage(event, at);
    const held = { ...kit, zoom: view.z, pen: event.pointerType === "pen" && at.rich };
    const point = unit(event, at);
    let hand = pen;
    if (gate && !isForm(kit.tool)) {
      // In the card a line stops at its edge (half a line's width inside it; the rubber may go right up to it).
      const half = kit.tool === "eraser" ? 0 : kit.size / 2;
      hand = inkGate({ x: gate.x + half, y: gate.y + half, w: gate.w - half * 2, h: gate.h - half * 2 }, { begin: (from) => pen.begin(from, from[2], held), move: pen.move, end: pen.end });
      hand.begin(point);
    } else if (pen.begin(point, point[2], held) === false) return;
    mode = "draw";
    line = { pen, hand, part, at, tapped, zoom: view.z };
    if (!["eraser"].includes(kit.tool) && !isForm(kit.tool)) wait(x, y);
    onDraw();
  };

  // ---------- two ----------
  const both = () => {
    const [a, b] = fingers.values();
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) };
  };
  const pinchMove = (time, to) => {
    if (!pinch.moved) {
      if (Math.abs(to.d - pinch.from.d) < 9 && Math.hypot(to.x - pinch.from.x, to.y - pinch.from.y) < 9) return;
      pinch.moved = true;
      pinch.from = to;
      pinch.began = time;
    }
    pinch.last = pinched(pinch.base, pinch.from, to);
    pinch.seen = [...pinch.seen.slice(-9), [time, pinch.last]];
    onView(pinch.last);
  };
  const pinchEnd = (time) => {
    const { last, seen, base, moved, began } = pinch;
    if (!moved) return;
    const [then] = seen.find(([t]) => time - t < 110) ? [seen.find(([t]) => time - t < 110)[1]] : [last];
    // A quick pinch in is "all of it, please"; a push goes on a little way.
    const whole = last.z < base.z * 0.86 && time - began < 420;
    const speed = Math.min(1, 110 / Math.max(30, time - (seen.at(-Math.min(6, seen.length))?.[0] ?? time)));
    const push = mode === "pan" || Math.abs(last.z - then.z) < 0.04 ? { ...last, x: last.x + (last.x - then.x) * speed, y: last.y + (last.y - then.y) * speed } : last;
    onRest(whole ? null : push);
  };

  // ---------- what the screen says ----------
  function down(event) {
    const at = now();
    if (!at || (event.pointerType === "mouse" && event.button !== 0)) return;
    const [x, y] = inStage(event, at);
    const time = event.timeStamp || performance.now();
    const one = { x, y, x0: x, y0: y, type: event.pointerType, time };
    if (event.pointerType === "pen") {
      pencil = true;
      // What lay there first was the hand that holds it.
      if (mode && mode !== "pinch") drop();
      if (mode === "pinch") return;
      for (const id of fingers.keys()) palms.add(id);
      fingers.clear();
      fingers.set(event.pointerId, one);
      start(event, at);
      return;
    }
    if (mode === "draw" && first()?.type === "pen") return void palms.add(event.pointerId);
    fingers.set(event.pointerId, one);
    if (fingers.size === 1) {
      pinch = null;
      start(event, at);
      return;
    }
    if (fingers.size === 2 && mode !== "wait") {
      const before = first();
      if (["draw", "held", "press"].includes(mode) && time - before.time > YOUNG && Math.hypot(before.x - before.x0, before.y - before.y0) > SHORT) return void fingers.delete(event.pointerId);
      drop();
      if (!at.can) return;
      mode = "pinch";
      pinch = { base: now().view, from: both(), last: at.view, moved: false, seen: [], began: time, tap: before.time, many: 2 };
    } else if (mode === "pinch" && !pinch.moved) pinch.many = fingers.size;
  }
  function move(event) {
    const one = fingers.get(event.pointerId);
    if (!one) return;
    const at = mode === "draw" ? line.at : now(); // (while a line is drawn everything stays where it was as it began)
    if (!at) return;
    [one.x, one.y] = inStage(event, at);
    if (mode === "late" && Math.hypot(one.x - one.x0, one.y - one.y0) > SHORT) begin(event, at, true);
    if (mode === "draw") {
      if (event.pointerId !== fingers.keys().next().value) return;
      const from = event.nativeEvent ?? event;
      const seen = from.getCoalescedEvents?.() ?? [], next = from.getPredictedEvents?.() ?? [];
      const on = { ...line.at, stage: at.stage };
      line.hand.move((seen.length ? seen : [from]).map((each) => unit(each, on)), next.slice(0, 2).map((each) => unit(each, on)));
      if (still) wait(one.x, one.y);
    } else if (mode === "held") pull(one.x, one.y);
    else if (mode === "slide") slide.move(event);
    else if (mode === "pan") pinchMove(event.timeStamp, { x: one.x, y: one.y, d: 1 });
    else if (mode === "pinch" && fingers.size >= 2) pinchMove(event.timeStamp, both());
  }
  function up(event) {
    palms.delete(event.pointerId);
    const one = fingers.get(event.pointerId);
    if (!one) return;
    const mine = event.pointerId === fingers.keys().next().value;
    fingers.delete(event.pointerId);
    const time = event.timeStamp || performance.now();
    if (mode === "draw" && mine) {
      hush();
      const { hand, pen, tapped, zoom } = line;
      if (hand === pen) pen.end(time, { zoom, tapped });
      else hand.end(time);
      mode = null;
      line = null;
      onDrawn(pen);
    } else if (mode === "press") {
      mode = null;
      if (Math.hypot(one.x - one.x0, one.y - one.y0) < SHORT) onPour(onto(line.part, line.x, line.y), [line.x, line.y]);
      line = null;
    } else if (mode === "held") {
      mode = null;
      line.pen.settle();
      line = null;
      grab = null;
    } else if (mode === "slide") {
      mode = null;
      slide.up(event);
    } else if (mode === "pan") {
      pinchEnd(time);
      mode = null;
    } else if (mode === "pinch") {
      if (pinch.moved) {
        pinchEnd(time);
        mode = "wait";
      } else if (!fingers.size) {
        if (time - pinch.tap < TAP) (pinch.many > 2 ? onRedo : onUndo)();
        mode = null;
      }
    }
    if (!fingers.size) mode = null;
  }
  function cancel(event) {
    palms.delete(event.pointerId);
    if (!fingers.has(event.pointerId)) return;
    fingers.delete(event.pointerId);
    if (mode === "pinch" || mode === "pan") {
      if (pinch.moved) onRest(pinch.last);
      mode = "wait";
    } else drop();
    if (!fingers.size) mode = null;
  }
  return {
    down, move, up, cancel,
    /** Something is going on that mustn't be disturbed. */
    get busy() {
      return Boolean(mode) && mode !== "wait";
    },
    get pencil() {
      return pencil;
    },
    stop: hush,
  };
}
