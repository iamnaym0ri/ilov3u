// What is behind the shrine: a place (scenes/index.js: its sky, two to four flat layers, the few things in it
// that live) or their own photo or video, a glow behind the person that swells with their song, and the air
// that belongs to the place (Air.jsx). It fills the screen edge to edge, past the clock and under the tab
// bar, so it has no border at any scroll position. Choosing another place fades it in over the one before.
// Beside it, `useSceneOnBars` lends the scene to the app's bars while a shrine is open.
import { createPortal } from "react-dom";
import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { setBarText } from "../../lib/native.js";
import { useOwnFilm } from "../../lib/ownFilm.js";
import { mediaUrl } from "../../lib/media.js";
import { PALETTE_DEFAULT, paletteVars } from "../../lib/palette.js";
import { AirBehind } from "./Air.jsx";
import { isNight, placeOf, skyCss } from "./scenes/index.js";
import { usePageScheme } from "./useScene.js";
import { useTwin } from "./useTwin.js";

const ownOf = (look) => (look?.background === "custom" && look.backdrop?.media ? look.backdrop : null);

/**
 * The scene's side, "light" or "dark": what its words and the bars take. Dark in the dark scheme, in the
 * places where it is night, and on a dark photo of their own (`tone`: how light its top is, lib/palette.js).
 */
export function sceneSide({ look, scheme = "light", tone = null }) {
  if (scheme === "dark") return "dark";
  if (isNight(look?.background)) return "dark";
  return ownOf(look) && tone !== null && tone < 0.56 ? "dark" : "light";
}

/** A bare number is in the sheet's units (440 to the width of the screen). */
const unit = (v) => (typeof v === "number" ? `calc(${v} * var(--u))` : v);
const EASE = { cross: "linear", turn: "linear", pass: "linear", rise: "linear", tick: "steps(60)", slide: "cubic-bezier(.5, 0, .7, 1)" };
/** "sway 6s -2s" as an animation of its own keyframes (scene.css sc-sway). */
const motion = (move) => {
  const [name, ...rest] = move.split(" ");
  return `sc-${name} ${rest.join(" ")} ${EASE[name] ?? "ease-in-out"} infinite`;
};

function Item({ item }) {
  const { at, x, y, w, h, art, move, o, v, rest, still } = item;
  const art_ = { __html: `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">${art}</svg>` };
  const style = { [at]: at === "top" ? `calc(${y} * var(--u) + var(--app-safe-top, 0px))` : unit(y), left: unit(x), width: unit(w), height: unit(h) };
  if (still) return <span className="sc" style={style} dangerouslySetInnerHTML={art_} />;
  for (const [name, value] of Object.entries(v ?? {})) style[`--${name}`] = unit(value);
  return <i className="sc sc--bit" style={{ ...style, opacity: rest, transformOrigin: o, animation: move.map(motion).join(", ") }} dangerouslySetInnerHTML={art_} />;
}

/** One place, whole. `top`: only what the strip behind the clock needs, standing still. */
export const Place = memo(function Place({ bg, dark, top = false }) {
  const place = placeOf(bg, dark);
  const node = useRef(null);
  const twin = top ? null : `place ${place.key} ${dark}`;
  useTwin(node, twin);
  return (
    <div ref={node} className="scene__place" data-twin={twin} style={{ "--ground": skyCss(place.sky), "--from-top": place.top, "--to-low": place.low }}>
      <span className="scene__ground" />
      {place.items.map((item) => (!top || (item.still && item.at === "top")) && <Item key={item.id} item={item} />)}
    </div>
  );
});

/** The place now and, while the new one fades in over it, the one before. */
function Places({ bg, dark, top }) {
  const id = `${bg} ${dark}`;
  const [shown, setShown] = useState([{ id, bg, dark }]);
  const last = shown.at(-1);
  if (last.id !== id) setShown([{ ...last }, { id, bg, dark, fresh: true }]);
  useEffect(() => {
    if (shown.length < 2) return undefined;
    const timer = setTimeout(() => setShown((list) => list.slice(-1)), 520);
    return () => clearTimeout(timer);
  }, [shown]);
  return shown.map((one) => (
    <div key={one.id} className="scene__fade" data-fresh={one.fresh || undefined}>
      <Place bg={one.bg} dark={one.dark} top={top} />
    </div>
  ));
}

/** Their own photo or video, with a breath of ground at the top, where the name sits. (A video just chosen: its picture first.) */
function Own({ own, src }) {
  const { film, still } = useOwnFilm(src, own.kind === "video");
  return (
    <div className="scene__paper">
      {still && <img className="scene__own" src={still} alt="" decoding="async" />}
      {own.kind === "video" ? film && <video key={film} className="scene__own" src={film} muted loop autoPlay playsInline /> : <img key={src} className="scene__own" src={src} alt="" decoding="async" />}
      <span className="scene__tint" />
    </div>
  );
}

/**
 * The scene's own top edge, once more above the page: the same picture at the same place, fading out
 * just under the clock. What scrolls up dissolves into the scene there, with no band and no edge. (Over
 * a video of their own there is no second copy to keep in step: a breath of its ground instead.)
 */
export function SceneTop({ look }) {
  const own = ownOf(look);
  const dark = usePageScheme() === "dark";
  const video = own?.kind === "video";
  return createPortal(
    <div className="scene-top" data-video={video || undefined} aria-hidden="true">
      {!video && (
        <div className="scene" data-own={own ? true : undefined}>
          {own ? <Own own={own} src={mediaUrl(own.media, "full")} /> : <Places bg={look?.background} dark={dark} top />}
        </div>
      )}
    </div>,
    document.body,
  );
}

/** The scene. `look` (foldShrine's) says which place; it fills its positioned parent, or the screen. */
export const Scene = memo(function Scene({ look }) {
  const own = ownOf(look);
  const dark = usePageScheme() === "dark";
  return (
    <div className="scene" data-own={own ? true : undefined} aria-hidden="true">
      {own ? <Own own={own} src={mediaUrl(own.media, "full")} /> : <Places bg={look?.background} dark={dark} />}
      {!own && <span className="scene__glow" />}
      <span className="scene__wake" />
      <AirBehind look={look} dark={dark} />
    </div>
  );
});
export default Scene;

/** A backdrop, small and still: the same picture as the page. `size`: its width in px, `ratio`: height to width, `photo`: their own picture's address. */
export function BackdropThumb({ bg = "lilac", photo = null, size = 56, ratio = 1 }) {
  return (
    <span className="backdrop-thumb" style={{ "--thumb": size, "--tall": ratio }} aria-hidden="true">
      {bg === "custom" && photo ? <img src={photo} alt="" decoding="async" /> : <span className="shrine-editor__bg" data-bg={bg} />}
    </span>
  );
}

const PASSED_ON = ["--pal-soft-l", "--pal-soft-d", "--pal-line-l", "--pal-line-d"];
/**
 * While a shrine is open (`data-shrine`), html knows its scene: the tab bar, the top bar and the edges take its side. The scene's own
 * colours stay written there as it's left (`data-sx-scene`): they're handed down to the whole page, so taking them off and putting
 * them on again would make the browser go through everything, twice, in the middle of a change of section. Nobody else reads them
 * (scene.css takes them off the other pages).
 */
export function useSceneOnBars({ background, side, palette }) {
  // (before it's painted: with the page, and with the picture a glide takes of it)
  useLayoutEffect(() => {
    const root = document.documentElement;
    const vars = paletteVars(palette ?? PALETTE_DEFAULT);
    const say = (name, value) => root.dataset[name] === value || (root.dataset[name] = value);
    say("shrine", "");
    say("sxScene", "");
    say("bg", background);
    say("side", side);
    for (const name of PASSED_ON) if (root.style.getPropertyValue(name) !== vars[name]) root.style.setProperty(name, vars[name]);
    return () => void delete root.dataset.shrine;
  }, [background, side, palette]);
  // The clock and the battery above it: white on a dark scene, dark on a light one, and the page's own
  // again as the shrine is left.
  useEffect(() => {
    setBarText(side);
    return () => setBarText(document.documentElement.dataset.scheme === "dark" ? "dark" : "light");
  }, [side]);
}
