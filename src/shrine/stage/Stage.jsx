// The shrine's centre stage (lists/69, 71, 72, 74, 75; refs v7 shrine-portrait.png): whose shrine
// it is, the person's name in a big script with a swash and a tiny ruby heart, "by" the partner who
// made it, the portrait in its frame (tilted -2°, a soft halo behind), and the caption with its place
// and date. The source app's centre stage decides the feel: a large framed portrait that is the
// whole point of the page, the caption fading in under it, lines that take turns day by day.
import { useCallback, useState } from "react";
import { mediaUrl } from "../../lib/media.js";
import { FRAMES } from "../../../shared/shrine.js";
import { Pencil, SatinBow, Swash } from "./art.jsx";

/** "mochi · you": whose shrine is showing. The partner's (the one you make) comes first. */
export function WhoseSwitch({ whose, partner, onChange }) {
  return (
    <div className="shrine-switch" role="tablist" aria-label="Whose shrine">
      <button type="button" role="tab" aria-selected={whose === "theirs"} onClick={() => onChange("theirs")}>
        {partner}
      </button>
      <button type="button" role="tab" aria-selected={whose === "mine"} onClick={() => onChange("mine")}>
        you
      </button>
    </div>
  );
}

export function EditButton({ name, onClick }) {
  return (
    <button type="button" className="shrine-edit" onClick={onClick} aria-label={`Decorate ${name}’s shrine`}>
      <Pencil />
    </button>
  );
}

/**
 * The name's size: as big as the page allows (52 pt at most, lists/71), shrunk to one line. A script
 * runs about half an em a letter; anything else (another script's letters) a little wider.
 */
export function nameSize(name, width = 330) {
  const letters = [...String(name ?? "")].length || 1;
  const latin = /^[\p{Script=Latin}\p{Zs}\p{P}\p{S}\p{N}]*$/u.test(name ?? "");
  const per = latin ? 0.5 : 0.95;
  return Math.max(26, Math.min(52, Math.floor(width / (letters * per))));
}

/**
 * The person's name, big, with its swash and heart, and who made the shrine: "by {name}" only once
 * they've decorated something (lists/101 B9). Once it scrolls under the clock, the compact bar
 * carries the name (data-bar-title, AppTopBar).
 */
export function ShrineName({ name, by }) {
  return (
    <header className="shrine-name" data-companion-ok>
      <h1 style={{ "--name-size": `${nameSize(name)}px` }} data-bar-title data-short={name}>
        <span className="shrine-name__text">{name}</span>
      </h1>
      <Swash className="shrine-name__swash" />
      {by && <p className="shrine-name__by">{`by ${by}`}</p>}
    </header>
  );
}

const ANIMATED = new Set(FRAMES.filter((f) => f.animated).map((f) => f.key));
/** How many little moving things an animated frame carries (each its own small layer). */
const DECOR_COUNT = { "fairy-lights": 14, petals: 7, "candle-lace": 4, hearts: 6, "gold-foil": 1, vine: 6, starry: 9, flutter: 2 };

/** An animated frame's moving parts (CSS draws and moves them: transform and opacity only). */
function FrameDecor({ frame }) {
  if (!ANIMATED.has(frame)) return null;
  return (
    <span className="shrine-portrait__decor" aria-hidden="true">
      {Array.from({ length: DECOR_COUNT[frame] ?? 0 }, (_, i) => (
        <i key={i} style={{ "--i": i }} />
      ))}
    </span>
  );
}

/**
 * A frame around whatever sits in its window: the paper mat, the stitched line, the bow and an
 * animated frame's moving parts. The editor's samples are this same frame, small (`sample`: no halo).
 */
export function PortraitFrame({ frame = "plain", focus = "center", sample = false, children }) {
  return (
    <figure className="shrine-portrait" data-frame={frame} data-focus={focus} data-sample={sample || undefined}>
      {!sample && <span className="shrine-portrait__halo" aria-hidden="true" />}
      <div className="shrine-portrait__frame">
        <span className="shrine-portrait__mat" aria-hidden="true" />
        {children}
        <span className="shrine-portrait__stitch" aria-hidden="true" />
        <SatinBow className="shrine-portrait__bow" />
        <FrameDecor frame={frame} />
      </div>
    </figure>
  );
}

/** A frame, small, for the editor's strip (the real frame, scaled down, its window empty). */
export function FrameSample({ frame }) {
  return (
    <span className="shrine-editor__frame" aria-hidden="true">
      <PortraitFrame frame={frame} sample>
        <span className="shrine-portrait__window" />
      </PortraitFrame>
    </span>
  );
}

/**
 * The portrait in its frame: a 4:5 photo, sealed media opened on this phone (a soft shimmer while it
 * opens), at 85% of the width; the frame rests tilted -2°, the halo stays straight behind it.
 */
export function Portrait({ hero, name, canEdit, onEdit }) {
  const src = hero?.photo ? mediaUrl(hero.photo, "full") : null;
  // Which address opened (or failed), not a flag reset after mount: a photo already in the page's
  // memory loads before an effect would run, and the reset would leave it hidden behind the shimmer.
  const [loadedSrc, setLoadedSrc] = useState(null);
  const [failedSrc, setFailedSrc] = useState(null);
  const loaded = src !== null && loadedSrc === src;
  const failed = src !== null && failedSrc === src;
  const seen = useCallback((img) => {
    if (img?.complete && img.naturalWidth > 0) setLoadedSrc(src);
  }, [src]);
  return (
    <PortraitFrame frame={hero?.frame ?? "plain"} focus={hero?.focus ?? "center"}>
      <div className="shrine-portrait__window" data-loading={(src && !loaded && !failed) || undefined}>
        {src && !failed ? (
          <img ref={seen} src={src} alt={`${name}`} onLoad={() => setLoadedSrc(src)} onError={() => setFailedSrc(src)} decoding="async" />
        ) : canEdit ? (
          <button type="button" className="shrine-portrait__empty" onClick={onEdit}>
            <span>{`choose a photo of ${name}`}</span>
          </button>
        ) : (
          <span className="shrine-portrait__empty shrine-portrait__empty--waiting">
            <span>your portrait goes here</span>
          </span>
        )}
      </div>
    </PortraitFrame>
  );
}

const dayIndex = (now = Date.now()) => Math.floor(now / 86_400_000);
const dateLine = (date) => {
  if (!date) return null;
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d))).toLowerCase();
};
/** The place and the date under the caption: "the little bakery · 14 june 2025". */
export function placeLine(bio) {
  return [bio?.place?.toLowerCase(), dateLine(bio?.date)].filter(Boolean).join(" · ") || null;
}

/**
 * The caption under the portrait: one of its lines (they take turns, a new one each day, as the
 * source app's captions do; a tap shows the next), then its place and date.
 */
export function Caption({ bio, name, canEdit, onEdit }) {
  const lines = bio?.lines ?? [];
  const [turn, setTurn] = useState(() => dayIndex());
  if (!lines.length)
    return canEdit ? (
      <button type="button" className="shrine-caption shrine-caption--empty" onClick={onEdit}>
        {`write a line under ${name}’s portrait`}
      </button>
    ) : null;
  const line = lines[turn % lines.length];
  const where = placeLine(bio);
  const words = (
    <>
      <span key={turn} className="shrine-caption__line">
        {line}
      </span>
      {where && <span className="shrine-caption__place">{where}</span>}
    </>
  );
  return lines.length > 1 ? (
    <button type="button" className="shrine-caption" onClick={() => setTurn((t) => t + 1)} aria-label={`${line}${where ? `, ${where}` : ""}. Show the next line`}>
      {words}
    </button>
  ) : (
    <p className="shrine-caption">{words}</p>
  );
}
