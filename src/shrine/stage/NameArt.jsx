// The big name's lettering: any of the shrine's fonts, any ink, and what the letters are made of (two inks,
// gold foil, neon ...). It is real text in one piece, so joined scripts stay joined; the effects are still
// copies of it laid over each other, and what moves is a window sliding over a copy (`transform`), or a
// copy's `opacity`. Readable first: the plain ink is the default, and an ink that would vanish on the scene
// is brought close enough to be read (`inkFor`).
//
//   <NameArt text font colour effect size={52} width={330} />   sizes itself: `size` at most, one line, `width` wide
//   <NameArt sample ... size={26} width={120} />                still, for the pickers
//
// Every font stands on the same line, whatever its own metrics (nameArt.css: the strut and the faces' numbers).
import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { COLOUR_HEX, isHexColour } from "../../../shared/shrine.js";
import { contrast, hexOf, oklab } from "../../lib/palette.js";
import { useTwin } from "./useTwin.js";
import "./nameArt.css";

const PAPER = "#ffeee5";
const NIGHT = "#363a6a";
/** A picked ink on a light and on a dark scene: itself where it can be read, else the nearest shade that can. */
export function inkFor(hex) {
  const [L, a, b] = oklab(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
  const C = Math.hypot(a, b);
  const h = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  const until = (step, ground, wanted) => {
    let ink = hex;
    for (let l = L; contrast(ink, ground) < wanted && l > 0.2 && l < 0.98; ) ink = hexOf((l += step), C, h);
    return ink;
  };
  return { light: until(-0.02, PAPER, 2.6), dark: until(0.02, NIGHT, 4) };
}

const Copy = ({ text, part }) => (
  <span className="na" data-part={part} aria-hidden="true">
    <span className="na__t">{text}</span>
  </span>
);
/** A copy seen through a window that slides over it: the window goes one way, the copy the other, so the letters stay put. */
const Window = ({ text, part }) => (
  <span className="na na--window" data-part={part} aria-hidden="true">
    <span className="na__window">
      <span className="na__inside">
        <span className="na__t">{text}</span>
      </span>
    </span>
  </span>
);

/** What each effect lays under and over the real letters. */
const UNDER = { foil: ["edge"], neon: ["halo", "glow"], press: ["cast"], sticker: ["peel", "rim"], starlight: ["rim"], print: ["left", "right"], stitch: ["hem"], outline: ["line"] };
const OVER = {
  duo: (text) => <Copy text={text} part="turn" />,
  outline: (text) => <Window text={text} part="colour" />,
  foil: (text) => (
    <>
      <Window text={text} part="glint" />
      <i className="na__spark" aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          <path d="M12 0c.5 8.6 3.4 11.5 12 12-8.6.5-11.5 3.4-12 12-.5-8.6-3.4-11.5-12-12 8.6-.5 11.5-3.4 12-12Z" />
        </svg>
      </i>
    </>
  ),
  sticker: (text) => <Window text={text} part="glint" />,
  starlight: (text) => (
    <>
      <Copy text={text} part="stars" />
      <Copy text={text} part="stars2" />
    </>
  ),
  tide: (text) => <Window text={text} part="water" />,
  stitch: () => (
    <i className="na__needle" aria-hidden="true">
      <svg viewBox="0 0 64 16">
        <path className="na__thread" d="M2 11C10 2 18 15 27 8.4" />
        <path className="na__steel" d="M25 7.4Q42 5.6 62 8Q42 10.6 25 9.4Q23.4 8.4 25 7.4Z" />
        <path className="na__eye" d="M27.5 8.4H32" />
      </svg>
    </i>
  ),
};

const naturals = new Map(); // how long a line is by itself, once its font is there: coming back, nothing has to be measured before the page stands

export const NameArt = memo(function NameArt({ text, font = "flourish", colour = "plum", effect = "plain", size = 52, width = 330, sample = false }) {
  const root = useRef(null);
  const stack = useRef(null);
  const letters = String(text ?? "");
  // One line, always: measured before it is painted, and again when its font arrives.
  useLayoutEffect(() => {
    const [box, line] = [root.current, stack.current];
    if (!box || !line) return undefined;
    const key = [font, effect, size, letters].join(" ");
    const fitOf = (natural) => (natural > width ? Math.max(0.3, Math.floor((width / natural) * 1000) / 1000) : 1);
    const known = naturals.get(key);
    let fit = known ? fitOf(known) : 1;
    box.style.setProperty("--fit", fit);
    let natural = 0;
    const measure = () => {
      natural = line.offsetWidth / fit || natural;
      if (!natural) return;
      const next = fitOf(natural);
      if (Math.abs(next - fit) > 0.004) box.style.setProperty("--fit", (fit = next));
      if (document.fonts?.status === "loaded") naturals.set(key, natural);
    };
    // (Known: the watch below looks again once the page is laid out, for nothing extra.)
    if (!known || typeof ResizeObserver === "undefined") measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const watch = new ResizeObserver(measure);
    watch.observe(line);
    return () => {
      watch.disconnect();
      // (As it was last, with every font there. Some other font is nearly always still on its way while it's measured.)
      if (natural && document.fonts?.status === "loaded") naturals.set(key, natural);
    };
  }, [letters, font, effect, size, width]);
  // Another effect chosen while it shows: it makes its entrance. (The page's own opening does it by itself.)
  const first = useRef(effect);
  const [fresh, setFresh] = useState(null);
  useEffect(() => {
    if (first.current === effect) return undefined;
    first.current = effect;
    setFresh(effect);
    const timer = setTimeout(() => setFresh(null), 1500);
    return () => clearTimeout(timer);
  }, [effect]);
  const twin = sample ? null : `name ${effect}`;
  useTwin(root, twin);
  const inks = isHexColour(colour) ? inkFor(colour.toLowerCase()) : null;
  return (
    <span
      ref={root}
      className="name-art"
      data-font={font}
      data-effect={effect}
      data-ink={inks ? "custom" : colour in COLOUR_HEX ? colour : "plum"}
      data-twin={twin}
      data-sample={sample || undefined}
      data-fresh={(!sample && fresh === effect) || undefined}
      style={{ "--size": `${size}px`, ...(inks ? { "--ink-l": inks.light, "--ink-d": inks.dark } : {}) }}
    >
      <span ref={stack} className="name-art__stack">
        {(UNDER[effect] ?? []).map((part) => (
          <Copy key={part} text={letters} part={part} />
        ))}
        <span className="na" data-part="main">
          <span className="na__t">{letters}</span>
        </span>
        {OVER[effect]?.(letters)}
      </span>
    </span>
  );
});
export default NameArt;
