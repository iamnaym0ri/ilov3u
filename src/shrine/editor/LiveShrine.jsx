// The shrine being made, live above the tools (shrine v3): the page's own parts, laid out at the phone's own
// width, under a camera that moves to whatever is being changed. What shows here is what will show there,
// because it is the same drawing with the draft laid over it.
import { memo, useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { paletteVars } from "../../lib/palette.js";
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
const Words = memo(function Words({ line, name }) {
  return <Caption bio={line ? { lines: [line] } : null} name={name} canEdit />;
});
const Board = memo(function Board({ pins, wishes, name, focus }) {
  return <AboutBoard pins={pins} wishes={wishes} name={name} designer own={false} actions={NO_ACTIONS} editing focus={focus} />;
});
const Song = memo(SongCard);
const Behind = memo(function Behind({ look, frame }) {
  return (
    <>
      <Scene look={look} />
      <Air frame={frame} where="behind" />
    </>
  );
});
const Before = memo(Air);
const Shelf = memo(function Shelf({ ledge, name }) {
  return <Ledge ledge={ledge} own={false} name={name} partner={name} actions={NO_ACTIONS} />;
});
const Portrait = memo(function Portrait({ src, frame, crop, name, gifts, imgRef }) {
  return (
    <PortraitFrame frame={frame} focus="center" extra={<FrameGifts gifts={gifts} own={false} />}>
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

const TARGET = { photo: ".shrine-portrait__frame", name: ".shrine-name", caption: ".shrine-caption", song: ".shrine-song" };
/** What a tap on the live shrine means, from the top of the page down. */
const PARTS_AT = [["name", ".shrine-name"], ["photo", ".shrine-portrait"], ["caption", ".shrine-caption"], ["pins", ".shrine-board"], ["song", ".shrine-song"]];

/**
 * Where the camera stands for a part: `{ x, y, s }`, the page's top left corner on the glass and its scale.
 * `room`: the glass above the tools, `screen`: the phone's own.
 */
export function cameraFor(part, box, { room, screen, page }) {
  if (part === "backdrop") {
    const s = (room.h - 26) / screen.h;
    return { x: (room.w - screen.w * s) / 2, y: 10, s };
  }
  const middle = (s) => (room.w - page.w * s) / 2;
  if (!box) return { x: middle(1), y: 0, s: 1 };
  if (part === "photo") {
    const s = Math.min(1, (room.h - 34) / box.h); // (34: the frame's tilt and a little air)
    return { x: middle(s), y: room.h / 2 - (box.y + box.h / 2) * s, s };
  }
  if (part === "name") return { x: 0, y: Math.max(16, Math.min(room.h * 0.16, 64)) - box.y, s: 1 };
  if (part === "caption") return { x: 0, y: room.h - Math.max(34, room.h * 0.16) - (box.y + box.h), s: 1 };
  const s = Math.min(1, (room.h - 28) / box.h);
  return { x: middle(s), y: room.h / 2 - (box.y + box.h / 2) * s, s };
}

export default function LiveShrine({ view, part, days, by, tools, imgRef, focus, player, palette, tone, onCamera }) {
  const glass = useRef(null);
  const camera = useRef(null);
  const page = useRef(null);
  const behind = useRef(null);
  const before = useRef(null);
  const settled = useRef(false);

  const aim = useCallback(() => {
    const [g, c, p] = [glass.current, camera.current, page.current];
    if (!g || !p) return;
    const screen = { w: window.innerWidth, h: window.innerHeight };
    const room = { w: g.clientWidth, h: g.clientHeight - (tools.current?.offsetHeight ?? 0) + 18 }; // (the tools' rounded top lies over it)
    const pin = part === "pins" && focus?.id ? p.querySelector(`[data-pin="${CSS.escape(focus.id)}"]`) : null;
    const node = part === "backdrop" ? null : part === "pins" ? (pin ?? p.querySelector(".shrine-board__head")) : p.querySelector(TARGET[part]);
    const at = cameraFor(part, node && boxIn(p, node), { room: { ...room, h: room.h - 18 }, screen, page: { w: p.offsetWidth } });
    c.style.transitionDuration = settled.current ? "" : "0s";
    c.style.transform = `translate3d(${at.x.toFixed(2)}px, ${at.y.toFixed(2)}px, 0) scale(${at.s.toFixed(4)})`;
    g.style.setProperty("--phone-h", `${screen.h}px`);
    g.style.setProperty("--cut", `${Math.max(0, p.offsetHeight - screen.h)}px`);
    // The backdrop, its glow and the air stay where the page is looked at, as they stay on the glass there.
    const stays = part === "backdrop" ? { x: 0, y: 0, s: 1 } : { x: -at.x / at.s, y: -at.y / at.s, s: 1 / at.s };
    for (const layer of [behind.current, before.current]) {
      layer.style.transitionDuration = c.style.transitionDuration;
      layer.style.transform = `translate3d(${stays.x.toFixed(2)}px, ${stays.y.toFixed(2)}px, 0) scale(${stays.s.toFixed(4)})`;
    }
    onCamera?.(at);
    settled.current = true;
  }, [part, focus]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(aim);
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return undefined;
    const watch = new ResizeObserver(aim);
    watch.observe(glass.current);
    watch.observe(page.current);
    if (tools.current) watch.observe(tools.current);
    return () => watch.disconnect();
  }, [aim, tools]);

  // The scene answers the song here as it will there.
  useScenePulse(page, Boolean(player?.playing));

  const { look, hero } = view;
  const ink = inkOf(look.colour);
  const side = sceneSide({ look, scheme: usePageScheme(), tone });
  return (
    <div ref={glass} className="live" data-part={part} aria-hidden="true">
      <div ref={camera} className="live__camera">
        <div
          ref={page}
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
          <div ref={behind} className="live__behind">
            <Behind look={look} frame={hero.frame} />
          </div>
          <div className="app-section__body home__body shrine-stage">
            <div className="shrine-top" />
            <Name name={view.name} by={by} days={days} />
            <Portrait src={hero.src} frame={hero.frame} crop={hero.crop} name={view.name} gifts={view.gifts} imgRef={imgRef} />
            <Words line={view.line} name={view.name} />
            <Shelf ledge={view.ledge} name={view.name} />
            <Board pins={view.pins} wishes={view.wishes} name={view.name} focus={focus} />
            <Song songs={view.songs} name={view.name} designer player={player} />
          </div>
          <div ref={before} className="live__behind live__before">
            <Before frame={hero.frame} where="front" />
          </div>
        </div>
      </div>
    </div>
  );
}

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
