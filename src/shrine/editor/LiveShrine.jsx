// The shrine being made, live behind the tools (shrine v3, round 2): the page's own parts, at the page's own size,
// lying exactly over the page until the editor opens. Then the camera steps back to whatever is being changed, and
// goes home when it closes. What shows here is what will show there, because it is the same drawing with the
// draft laid over it.
//
// Three layers, as on the page: what's behind (it fills the glass and stands still), the page (the camera moves
// it), what floats in front. For the backdrop's own tools they move as one, as the whole phone, small.
import { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef } from "react";
import { paletteVars } from "../../lib/palette.js";
import { EASE, TIME, drawnAt, still } from "../../shared/edit/motion.js";
import { cropStyle, isHexColour } from "../../../shared/shrine.js";
import { Caption, PortraitFrame, ShrineName } from "../stage/Stage.jsx";
import { Scene, sceneSide } from "../stage/Scene.jsx";
import { Air } from "../stage/Air.jsx";
import { usePageScheme, useScenePulse } from "../stage/useScene.js";
import { FrameGifts } from "../stage/FrameGifts.jsx";
import { Ledge, frameGifts } from "../stage/Ledge.jsx";
import { AboutBoard } from "../stage/AboutBoard.jsx";
import { SongCard } from "../stage/SongCard.jsx";

/** The name's ink, as the stage's root takes it: a named colour by its name, any other as itself. */
export const inkOf = (colour) => (isHexColour(colour) ? { colour: "custom", style: { "--stage-name": colour } } : { colour, style: null });

const Name = memo(ShrineName);
const Words = memo(function Words({ words, name }) {
  return <Caption bio={words ? { lines: words.split("\n") } : null} name={name} canEdit />;
});
const Board = memo(function Board({ pins, wishes, name, focus, onLaid }) {
  return <AboutBoard pins={pins} wishes={wishes} name={name} designer own={false} actions={NO_ACTIONS} editing focus={focus} onLaid={onLaid} />;
});
const Song = memo(SongCard);
const Behind = memo(Scene);
const Before = memo(Air);
const Shelf = memo(function Shelf({ ledge, name }) {
  return <Ledge ledge={ledge} own={false} name={name} partner={name} actions={NO_ACTIONS} />;
});
const Portrait = memo(function Portrait({ src, frame, crop, name, gifts, imgRef, away }) {
  return (
    <PortraitFrame frame={frame} focus="center" away={away} extra={<FrameGifts gifts={gifts} own={false} front={!away} />}>
      <div className="shrine-portrait__window">
        {src ? (
          <img ref={imgRef} src={src} alt="" style={cropStyle(crop)} decoding="sync" draggable={false} />
        ) : (
          <span className="shrine-portrait__empty">
            <span>{`tap to choose a photo of ${name}`}</span>
          </span>
        )}
      </div>
    </PortraitFrame>
  );
});
const NO_ACTIONS = new Proxy({}, { get: () => () => {} });

/** Where a part of the page is, in the page's own measure (no transform counts). */
function boxIn(root, node) {
  let x = 0;
  let y = 0;
  for (let at = node; at && at !== root; at = at.offsetParent) {
    x += at.offsetLeft;
    y += at.offsetTop;
  }
  return { x, y, w: node.offsetWidth, h: node.offsetHeight };
}
/** The name itself with the thread under it, as wide as it's written (its row is as wide as the page). */
function nameBox(root, side) {
  const words = root.querySelector(".shrine-name h1");
  if (!words) return null;
  const box = boxIn(root, words);
  const range = document.createRange();
  const scale = words.getBoundingClientRect().width / Math.max(1, words.offsetWidth) || 1; // (the camera's, mid-motion or not)
  const wideOf = (node) => (range.selectNodeContents(node), Math.max(...[...range.getClientRects()].map((r) => r.width / scale), 0));
  const wide = Math.min(box.w, wideOf(words)) || box.w;
  // The words under it are looked at too while they're the ones being chosen.
  const story = side === "words" ? root.querySelector(".shrine-story") : null;
  if (story) {
    const told = boxIn(root, story);
    const half = Math.max(wide, 200) / 2;
    const [from, to] = [Math.min(box.x + box.w / 2 - half, told.x), Math.max(box.x + box.w / 2 + half, told.x + told.w)];
    return { x: from, y: box.y, w: to - from, h: told.y + told.h - box.y };
  }
  const thread = root.querySelector(".shrine-name :is(.shrine-name__swash, .nl-under)");
  const under = thread ? boxIn(root, thread.closest("svg") ?? thread) : null;
  const low = under?.h ? under.y + under.h : box.y + box.h;
  const w = Math.max(wide, 200);
  return { x: box.x + box.w / 2 - w / 2, y: box.y, w, h: Math.max(box.h, Number.isFinite(low) ? low - box.y : box.h) };
}

const TARGET = { photo: ".shrine-portrait__frame", caption: ".shrine-caption", song: ".shrine-song" };
/** What a tap on the live shrine means, from the top of the page down. */
const PARTS_AT = [["name", ".shrine-name"], ["photo", ".shrine-portrait"], ["caption", ".shrine-caption"], ["song", ".shrine-song"], ["pins", ".shrine-board"]];

const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
const BESIDE = 100; // save's width, its margin and a little air

/**
 * Where the camera stands for a part: `{ x, y, s }`, the page's top left corner on the glass and its scale.
 * `room`: what's free of the glass, `{ w, top, bottom }` (from under the buttons to the tools' edge); `screen`: the
 * phone's own; `page`: all of the page.
 */
export function cameraFor(part, box, { room, screen, page }) {
  const tall = room.bottom - room.top;
  if (part === "backdrop") {
    // The whole phone, between close and save, which stand beside its head.
    const s = Math.min(1, (tall - 12) / screen.h, (room.w - 2 * BESIDE) / screen.w);
    return { x: (room.w - screen.w * s) / 2, y: room.top + (tall - 12 - screen.h * s) / 2, s };
  }
  const middle = (s) => (room.w - page.w * s) / 2;
  if (!box) return { x: middle(1), y: 0, s: 1 };
  /** The page never ends above the tools: no bare ground under its last thing. */
  const kept = (y, s) => Math.max(y, room.bottom - page.h * s);
  if (part === "photo") {
    const s = Math.min(1, (tall - 20) / (box.h + 12)); // (12: the frame's own reach past its box)
    return { x: middle(s), y: room.top + tall / 2 - (box.y + box.h / 2) * s, s };
  }
  if (part === "name") {
    // The name, large: as wide as the glass allows.
    const s = clamp(Math.min((room.w - 56) / box.w, (tall * 0.5) / box.h), 0.8, 1.7);
    return { x: room.w / 2 - (box.x + box.w / 2) * s, y: room.top + tall * 0.4 - (box.y + box.h / 2) * s, s };
  }
  if (part === "caption") {
    const s = clamp(Math.min((room.w - 40) / Math.max(1, box.w), 1.14), 1, 1.14);
    return { x: middle(s), y: kept(room.top + tall * 0.68 - (box.y + box.h / 2) * s, s), s };
  }
  const s = Math.min(1, (tall - 16) / box.h);
  return { x: middle(s), y: kept(room.top + tall / 2 - (box.y + box.h / 2) * s, s), s };
}

const mix = (a, b, t) => Object.fromEntries(Object.keys(a).map((key) => [key, a[key] + (b[key] - a[key]) * t]));
const as = ({ x, y, s }) => `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
const WAYS = {
  go: `transform ${TIME.panel}ms ${EASE.go}, opacity ${TIME.panel}ms ${EASE.go}`,
  far: `transform ${TIME.page}ms ${EASE.go}, opacity ${TIME.page}ms ${EASE.go}`,
  keys: `transform ${TIME.keys}ms ${EASE.keys}, opacity ${TIME.keys}ms ${EASE.keys}`,
};

/**
 * `open`: the camera is at its part; else it's home, where the page is (`home()`: where its name is on the glass).
 * `tools`: the panel over the glass, `lift`: how far that stands up for the keyboard, `topOf()`: where the free
 * glass begins. The ref: `{ root, top, hold(), pull(p), free() }`, for a finger that closes the editor.
 */
export default forwardRef(function LiveShrine({ view, part, open = true, home = null, topOf = null, lift = 0, days, by, tools, imgRef, focus, player, palette, tone, nameSide = null, onCamera }, handle) {
  const glass = useRef(null);
  const stage = useRef(null);
  const page = useRef(null);
  const behind = useRef(null);
  const before = useRef(null);
  const mat = useRef(null);
  const top = useRef(null);
  const last = useRef({ pose: null, open: null, lift: 0 });
  const held = useRef(null);

  /** Puts the three layers somewhere: the page at `x y s`, what's behind and before it at `bx by bs`. */
  const put = useCallback((pose, how) => {
    const way = how && !still() ? WAYS[how] : "none";
    for (const node of [page.current, behind.current, before.current, mat.current]) node.style.transition = way;
    page.current.style.transform = as(pose);
    const scene = as({ x: pose.bx, y: pose.by, s: pose.bs });
    for (const node of [behind.current, before.current, mat.current]) node.style.transform = scene;
    mat.current.style.opacity = pose.m.toFixed(3);
  }, []);

  const poseFor = useCallback(
    (isOpen) => {
      const [g, p] = [glass.current, page.current];
      const screen = { w: g.clientWidth, h: g.clientHeight };
      if (!isOpen) {
        // Its name over the page's name: then everything lies over itself.
        const there = home?.();
        const here = there && boxIn(p, p.querySelector(".shrine-name"));
        return { x: there ? there.x - here.x : 0, y: there ? there.y - here.y : 0, s: 1, bx: 0, by: 0, bs: 1, m: 0 };
      }
      const room = { w: screen.w, top: topOf?.(part) ?? 0, bottom: screen.h - (tools.current?.offsetHeight ?? 0) - lift };
      const pin = part === "pins" && focus?.id ? p.querySelector(`[data-pin="${CSS.escape(focus.id)}"]`) : null;
      const node = part === "backdrop" || part === "name" ? null : part === "pins" ? (pin ?? p.querySelector(".shrine-board__head")) : p.querySelector(TARGET[part]);
      const at = cameraFor(part, part === "name" ? nameBox(p, nameSide) : node && boxIn(p, node), { room, screen, page: { w: p.offsetWidth, h: p.offsetHeight } });
      return part === "backdrop" ? { ...at, bx: at.x, by: at.y, bs: at.s, m: 1 } : { ...at, bx: 0, by: 0, bs: 1, m: 0 };
    },
    [part, focus, nameSide, lift, home, topOf, tools],
  );

  const aim = useCallback(() => {
    if (!glass.current || !page.current || held.current) return;
    // (A glass that has lost its size for a moment, as while a picture is taken of the page: it stays where it is.)
    if (glass.current.clientWidth < 200 || glass.current.clientHeight < 200) return;
    const pose = poseFor(open);
    const was = last.current;
    const same = was.pose && Object.keys(pose).every((key) => Math.abs(pose[key] - was.pose[key]) < (key === "s" || key === "bs" || key === "m" ? 0.001 : 0.4));
    if (same) return;
    const how = was.pose === null ? null : was.open !== open ? "far" : was.lift !== lift ? "keys" : "go";
    put(pose, how);
    last.current = { pose, open, lift };
    onCamera?.(pose);
  }, [open, lift, poseFor, put, onCamera]);

  useLayoutEffect(aim);
  // The board measures its cards and may share them out anew right after it was drawn: the camera hears of it.
  const latest = useRef(aim);
  latest.current = aim;
  const onLaid = useCallback(() => latest.current(), []);
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return undefined;
    const watch = new ResizeObserver(aim);
    watch.observe(glass.current);
    watch.observe(page.current);
    if (tools.current) watch.observe(tools.current);
    return () => watch.disconnect();
  }, [aim, tools]);

  useImperativeHandle(handle, () => ({
    root: stage,
    top,
    /** Stops it where it is, mid-motion or not. */
    hold() {
      const at = drawnAt(page.current);
      const scene = drawnAt(behind.current);
      const now = { x: at.x, y: at.y, s: at.s, bx: scene.x, by: scene.y, bs: scene.s, m: Number(getComputedStyle(mat.current).opacity) };
      held.current = { now, home: poseFor(false), edit: poseFor(true) };
      put(now, null);
    },
    /** `p`: 0 as it was taken hold of, 1 all the way home, below 0 further into the editor. */
    pull(p) {
      if (held.current) put(p >= 0 ? mix(held.current.now, held.current.home, Math.min(1, p)) : mix(held.current.now, held.current.edit, Math.min(1, -p)), null);
    },
    /** Lets go: it goes on to wherever it belongs now. */
    free() {
      held.current = null;
      last.current = { ...last.current, pose: { x: NaN } };
    },
    aim: () => aim(),
  }));

  // The scene answers the song here as it will there.
  useScenePulse(stage, Boolean(player?.playing));

  const { look, hero } = view;
  const ink = inkOf(look.colour);
  const side = sceneSide({ look, scheme: usePageScheme(), tone });
  return (
    <div ref={glass} className="live" data-part={open ? part : "home"} data-nl-side={open && part === "name" ? nameSide : undefined} aria-hidden="true">
      <div
        ref={stage}
        className="app-section app-section--home home shrine shrine--stage live-shrine"
        data-whose="theirs"
        data-bg={look.background}
        data-font={look.font}
        data-colour={ink.colour}
        data-side={side}
        data-own={look.backdrop ? true : undefined}
        data-pal={palette ? true : undefined}
        data-playing={player?.playing ? "true" : "false"}
        style={{ ...(palette ? paletteVars(palette) : {}), ...(ink.style ?? {}) }}
        inert
      >
        <div ref={behind} className="live__layer live__behind">
          <Behind look={look} />
        </div>
        <div ref={page} className="live__page">
          <div className="app-section__body home__body shrine-stage">
            <div ref={top} className="shrine-top" />
            <Name name={view.name} by={by} days={days} look={look} told={part === "name" && nameSide === "words"} />
            <Portrait src={hero.src} frame={hero.frame} crop={hero.crop} name={view.name} gifts={view.gifts} imgRef={imgRef} away={open && (part === "pins" || part === "song")} />
            <Words words={view.words} name={view.name} />
            <Shelf ledge={view.ledge} name={view.name} />
            <Song songs={view.songs} name={view.name} designer player={player} />
            <Board pins={view.pins} wishes={view.wishes} name={view.name} focus={focus} onLaid={onLaid} />
          </div>
        </div>
        <div ref={before} className="live__layer live__before">
          <Before look={look} frame={hero.frame} where="front" />
          <span className="live__clock" />
        </div>
      </div>
      {/* For the backdrop: the phone's round corners, and nothing of the page past its foot. */}
      <div ref={mat} className="live__layer live__mat">
        <i />
        <i />
        <i />
        <i />
        <b />
      </div>
    </div>
  );
});

/** Which part of the live shrine is under a finger (the page is `inert`, so it's looked up by place). */
export function partAt(glass, x, y) {
  for (const [part, sel] of PARTS_AT) {
    const b = glass.querySelector(sel)?.getBoundingClientRect();
    if (b && x >= b.left && x <= b.right && y >= b.top && y <= b.bottom) return part;
  }
  return null;
}
/** Which pin of the live board is under a finger: its id, or null. */
export function pinAt(glass, x, y) {
  for (const node of glass.querySelectorAll("[data-pin]")) {
    const b = node.getBoundingClientRect();
    if (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom) return node.dataset.pin;
  }
  return null;
}
export { frameGifts };
