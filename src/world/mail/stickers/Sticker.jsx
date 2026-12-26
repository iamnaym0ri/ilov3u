import { memo } from "react";
import { useArtId } from "../stationery.jsx";
import { LETTER_ART } from "./letterStickers.jsx";
import { NOTE_ART } from "./noteStickers.jsx";
import "./stickers.css";

// One sticker, and all of them as they lie on a paper (letters and little notes; shared/letters.js cleanStickers).

const artOf = (key) => LETTER_ART[key] ?? NOTE_ART[key] ?? null;
/** Whether this phone can draw it (a newer one's may be unknown here). */
export const knownSticker = (key) => Boolean(artOf(key));
/** What VoiceOver calls it. */
export const stickerName = (key) => String(key).replace(/-/g, " ");

/** The drawing alone, round 0,0 in 64 units, for another SVG. */
export function StickerMark({ name, id }) {
  const Art = artOf(name);
  return Art ? <Art id={id} /> : null;
}

/** A sticker as a picture of its own. It may hang a little out of its square. */
export const Sticker = memo(function Sticker({ name, className = "", style }) {
  const id = useArtId();
  if (!knownSticker(name)) return null;
  return (
    <svg className={`sticker ${className}`.trim()} viewBox="-32 -32 64 64" style={style} aria-hidden="true" focusable="false">
      <StickerMark name={name} id={id} />
    </svg>
  );
});

/** Where one lies, in the paper's own widths (papers.css `--w`: a hundredth of it). */
export const stuckAt = ({ x, y, size, turn }) => ({ left: `calc(${(x - size / 2) * 100} * var(--w))`, top: `calc(${(y - size / 2) * 100} * var(--w))`, width: `calc(${size * 100} * var(--w))`, height: `calc(${size * 100} * var(--w))`, transform: `rotate(${turn}deg)` });

/** Everything stuck on a paper, for reading. */
export function Stuck({ stickers = [] }) {
  if (!stickers.length) return null;
  return (
    <span className="stuck" aria-hidden="true">
      {stickers.map((s, i) => (
        <span key={i} className="stuck__one" style={stuckAt(s)}>
          <Sticker name={s.key} />
        </span>
      ))}
    </span>
  );
}

/** The same inside an SVG where the paper's width is `width` units, from its top left corner. */
export const StuckMarks = ({ stickers = [], width, id, only = () => true }) =>
  stickers.filter((s) => knownSticker(s.key) && only(s)).map((s, i) => (
    <g key={i} transform={`translate(${(s.x * width).toFixed(2)} ${(s.y * width).toFixed(2)}) rotate(${s.turn}) scale(${((s.size * width) / 64).toFixed(4)})`}>
      <StickerMark name={s.key} id={`${id}-k${i}`} />
    </g>
  ));
