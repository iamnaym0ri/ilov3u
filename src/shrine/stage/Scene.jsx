// What is behind the shrine, as one picture: the chosen backdrop (or their own photo or video), the one
// light from above left, the glow behind the person, a few stars that come and go. It fills the screen
// edge to edge, past the clock and under the tab bar, so it has no border at any scroll position.
// Beside it, `useSceneOnBars` lends the scene to the app's bars while a shrine is open.
import { useEffect } from "react";
import { setBarText } from "../../lib/native.js";
import { mediaUrl } from "../../lib/media.js";
import { PALETTE_DEFAULT, paletteVars } from "../../lib/palette.js";
import { Glint } from "./frames.jsx";

/** Backdrops that are night in either scheme. */
const NIGHT = new Set(["stars", "moon"]);
const ownOf = (look) => (look?.background === "custom" && look.backdrop?.media ? look.backdrop : null);

/**
 * The scene's side, "light" or "dark": what its words and the bars take. Dark in the dark scheme, on the
 * two night backdrops, and on a dark photo of their own (`tone`: how light its top is, lib/palette.js).
 */
export function sceneSide({ look, scheme = "light", tone = null }) {
  if (scheme === "dark") return "dark";
  if (NIGHT.has(look?.background)) return "dark";
  return ownOf(look) && tone !== null && tone < 0.56 ? "dark" : "light";
}

/** Where a star comes and goes, off the words and the face: [x %, y %, scale, start]. */
const STARS = [[7, 25, 1, 0], [94, 21, 0.8, -1.4], [4, 57, 0.7, -2.7], [96, 63, 1, -4.1], [88, 8.5, 0.62, -5.2]];

/**
 * The scene. `look` (foldShrine's) says which backdrop; it fills its positioned parent, or the screen.
 * It stands still except for opacity, so it costs one layer and the glow.
 */
export function Scene({ look }) {
  const own = ownOf(look);
  const src = own ? mediaUrl(own.media, "full") : null;
  return (
    <div className="scene" data-own={own ? true : undefined} aria-hidden="true">
      <div className="scene__paper">
        {own ? own.kind === "video" ? <video key={src} className="scene__own" src={src} muted loop autoPlay playsInline /> : <img key={src} className="scene__own" src={src} alt="" decoding="async" /> : <span className="scene__ground" />}
        <span className="scene__light" />
        <span className="scene__tint" />
      </div>
      {!own && <span className="scene__glow" />}
      <span className="scene__wake" />
      <span className="scene__twinkles">
        {STARS.map(([x, y, scale, from]) => (
          <i key={x} style={{ left: `${x}%`, top: `${y}%`, width: 14 * scale, height: 14 * scale, animationDelay: `${from}s` }}>
            <Glint />
          </i>
        ))}
      </span>
    </div>
  );
}
export default Scene;

/** A backdrop, small, in its real proportions (the editor's list). `photo`: their own picture's address. */
export function BackdropThumb({ bg = "lilac", photo = null, size = 56 }) {
  return (
    <span className="backdrop-thumb" style={{ "--thumb": size }} aria-hidden="true">
      {bg === "custom" && photo ? <img src={photo} alt="" decoding="async" /> : <span className="shrine-editor__bg" data-bg={bg} />}
    </span>
  );
}

const PASSED_ON = ["--pal-soft-l", "--pal-soft-d", "--pal-line-l", "--pal-line-d"];
/** While a shrine is open, html knows its scene: the tab bar, the top bar and the edges take its side. */
export function useSceneOnBars({ background, side, palette }) {
  useEffect(() => {
    const root = document.documentElement;
    const vars = paletteVars(palette ?? PALETTE_DEFAULT);
    root.dataset.shrine = "";
    root.dataset.bg = background;
    root.dataset.side = side;
    for (const name of PASSED_ON) root.style.setProperty(name, vars[name]);
    return () => {
      delete root.dataset.shrine;
      delete root.dataset.bg;
      delete root.dataset.side;
      for (const name of PASSED_ON) root.style.removeProperty(name);
    };
  }, [background, side, palette]);
  // The clock and the battery above it: white on a dark scene, dark on a light one, and the page's own
  // again as the shrine is left.
  useEffect(() => {
    setBarText(side);
    return () => setBarText(document.documentElement.dataset.scheme === "dark" ? "dark" : "light");
  }, [side]);
}
