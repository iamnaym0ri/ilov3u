// The shrine's centre stage (lists/69, 71, 72, 74, 75; refs v7 shrine-portrait.png): whose shrine
// it is, the person's name in a big script with a swash and a tiny ruby heart, "by" the partner who
// made it, the portrait in its frame (tilted -2°, a soft halo behind), and the caption with its place
// and date. The source app's centre stage decides the feel: a large framed portrait that is the
// whole point of the page, the caption fading in under it, lines that take turns day by day.
import { useCallback, useRef, useState } from "react";
import { mediaUrl } from "../../lib/media.js";
import { FRAMES, FRAME_SPOTS, OFFERINGS, cropStyle } from "../../../shared/shrine.js";
import { Offering, Pencil, RubyHeart, SatinBow, Swash } from "./art.jsx";
import { Burst, FrameArt, Particles } from "./frames.jsx";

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
export function ShrineName({ name, by, days }) {
  return (
    <header className="shrine-name" data-companion-ok>
      <h1 style={{ "--name-size": `${nameSize(name)}px` }} data-bar-title data-short={name}>
        <span className="shrine-name__text">{name}</span>
      </h1>
      <Swash className="shrine-name__swash" />
      {by && <StoryLine days={days} />}
      {by && <p className="shrine-name__by">{`by ${by}`}</p>}
    </header>
  );
}

/**
 * One line of their story (request 445 B2, lists/144 note 4): "my favourite person for 412 days", the
 * number a little sticker that hops when tapped. Without a "together since" day, just the words.
 */
export function StoryLine({ days }) {
  const [hop, setHop] = useState(0);
  const count = Number.isFinite(days) && days > 0 ? days : null;
  return (
    <p className="shrine-story">
      <span>my favourite person</span>
      {count && (
        <>
          {" for "}
          <button type="button" key={hop} className="shrine-story__days" data-hop={hop > 0 || undefined} onClick={() => setHop((n) => n + 1)} aria-label={`${count} ${count === 1 ? "day" : "days"}`}>
            {count.toLocaleString("en-GB")}
          </button>
          {count === 1 ? " day" : " days"}
        </>
      )}
    </p>
  );
}

const ANIMATED = new Set(FRAMES.filter((f) => f.animated).map((f) => f.key));
/** How many little moving things an animated frame carries (each its own small layer). */
const DECOR_COUNT = { "fairy-lights": 14 };

/** An animated frame's moving parts (CSS draws and moves them: transform and opacity only). */
function FrameDecor({ frame }) {
  if (!ANIMATED.has(frame) || !DECOR_COUNT[frame]) return null;
  return (
    <span className="shrine-portrait__decor" aria-hidden="true">
      {Array.from({ length: DECOR_COUNT[frame] ?? 0 }, (_, i) => (
        <i key={i} style={{ "--i": i }} />
      ))}
    </span>
  );
}

/**
 * A frame around whatever sits in its window: the paper mat, the frame's own jewellery (frames.jsx),
 * the bow (crochet, ribbon, simple), the light behind it and what drifts near it. The editor's samples
 * are this same frame, small (`sample`: no light, nothing drifting). `tilt`: the drag's lean, in degrees.
 */
export function PortraitFrame({ frame = "plain", focus = "center", sample = false, tilt = null, dragging = false, burst = 0, children, extra = null, frameProps = {} }) {
  return (
    <figure className="shrine-portrait" data-frame={frame} data-focus={focus} data-sample={sample || undefined} data-dragging={dragging || undefined}>
      {!sample && <span className="shrine-portrait__light" aria-hidden="true" />}
      {!sample && <span className="shrine-portrait__halo" aria-hidden="true" />}
      {!sample && <Particles frame={frame} />}
      <div className="shrine-portrait__frame" style={tilt ? { "--lean-x": `${tilt.x}deg`, "--lean-y": `${tilt.y}deg` } : undefined} {...frameProps}>
        <span className="shrine-portrait__mat" aria-hidden="true" />
        {children}
        <span className="shrine-portrait__stitch" aria-hidden="true" />
        <FrameArt frame={frame} />
        <SatinBow className="shrine-portrait__bow" />
        <FrameDecor frame={frame} />
        {extra}
      </div>
      {burst > 0 && <Burst id={burst} />}
    </figure>
  );
}

/** Where the gifts by the frame hang: at its edges, clear of the middle of the photo. */
const CHARM_SPOTS = [
  { side: "left", at: 16 },
  { side: "right", at: 22 },
  { side: "left", at: 58 },
  { side: "right", at: 64 },
  { side: "bottom", at: 18 },
  { side: "bottom", at: 80 },
];
const giftLabel = (key) => OFFERINGS.find((o) => o.key === key)?.label ?? "a little something";

/**
 * The gifts left by the frame (request 445 B2): each hangs at an edge and sways; a tap makes it
 * wiggle and shine, and on one's own shrine it says thank you (accepted, a tiny heart).
 */
export function FrameCharms({ charms = [], own = false, onThank }) {
  const [wiggle, setWiggle] = useState({});
  if (!charms.length) return null;
  return (
    <span className="shrine-charms">
      {charms.slice(-FRAME_SPOTS).map((charm, i) => {
        const spot = CHARM_SPOTS[i % CHARM_SPOTS.length];
        const tap = () => {
          setWiggle((w) => ({ ...w, [charm.id]: (w[charm.id] ?? 0) + 1 }));
          if (own && !charm.accepted) onThank?.(charm.id);
        };
        return (
          <button
            key={`${charm.id}:${wiggle[charm.id] ?? 0}`}
            type="button"
            className="shrine-charm"
            data-side={spot.side}
            data-wiggle={wiggle[charm.id] ? true : undefined}
            style={{ "--at": `${spot.at}%`, "--i": i }}
            onClick={tap}
            aria-label={`${giftLabel(charm.offering)}${charm.accepted ? ", accepted" : own ? ". Accept it" : ""}`}
          >
            <Offering offering={charm.offering} />
            {charm.accepted && <RubyHeart className="shrine-charm__heart" />}
          </button>
        );
      })}
    </span>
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

/** The drag's lean: up to 7 degrees each way, from how far the finger has moved across the frame. */
export function leanOf(dx, dy, width, height) {
  const most = 7;
  const x = Math.max(-most, Math.min(most, (dx / Math.max(1, width)) * most * 2.2));
  const y = Math.max(-most, Math.min(most, (-dy / Math.max(1, height)) * most * 2.2));
  return { x: Math.round(x * 10) / 10 || 0, y: Math.round(y * 10) / 10 || 0 };
}

/**
 * The portrait in its frame: a 4:5 photo, sealed media opened on this phone (a soft shimmer while it
 * opens), placed as the designer cropped it; the frame rests tilted -2°. In the light (lists/144 note
 * 3): a spotlight and halo behind it, a gentle lean while it's dragged that springs back, and a tap
 * sends a few hearts up. The editor opens only from the pencil (request 445 B1).
 */
export function Portrait({ hero, name, canEdit, charms, own, onThank }) {
  const src = hero?.photo ? mediaUrl(hero.photo, "full") : null;
  // Which address opened (or failed), not a flag reset after mount: a photo already in the page's
  // memory loads before an effect would run, and the reset would leave it hidden behind the shimmer.
  const [loadedSrc, setLoadedSrc] = useState(null);
  const [failedSrc, setFailedSrc] = useState(null);
  const [tilt, setTilt] = useState(null);
  const [burst, setBurst] = useState(0);
  const drag = useRef(null);
  const loaded = src !== null && loadedSrc === src;
  const failed = src !== null && failedSrc === src;
  const seen = useCallback((img) => {
    if (img?.complete && img.naturalWidth > 0) setLoadedSrc(src);
  }, [src]);
  const still = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const frameProps = {
    onPointerDown: (event) => {
      const box = event.currentTarget.getBoundingClientRect();
      drag.current = { x: event.clientX, y: event.clientY, w: box.width, h: box.height, moved: false };
    },
    onPointerMove: (event) => {
      const d = drag.current;
      if (!d || still()) return;
      const dx = event.clientX - d.x;
      const dy = event.clientY - d.y;
      if (Math.hypot(dx, dy) > 6) d.moved = true;
      if (d.moved) setTilt(leanOf(dx, dy, d.w, d.h));
    },
    onPointerUp: () => {
      const d = drag.current;
      drag.current = null;
      setTilt(null);
      if (d && !d.moved && src && !failed) setBurst((n) => n + 1);
    },
    onPointerCancel: () => {
      drag.current = null;
      setTilt(null);
    },
  };
  return (
    <PortraitFrame
      frame={hero?.frame ?? "plain"}
      focus={hero?.focus ?? "center"}
      tilt={tilt}
      dragging={Boolean(tilt)}
      burst={burst}
      frameProps={frameProps}
      extra={<FrameCharms charms={charms} own={own} onThank={onThank} />}
    >
      <div className="shrine-portrait__window" data-loading={(src && !loaded && !failed) || undefined}>
        {src && !failed ? (
          <img ref={seen} src={src} alt={`${name}`} style={hero?.crop ? cropStyle(hero.crop) : undefined} onLoad={() => setLoadedSrc(src)} onError={() => setFailedSrc(src)} decoding="async" draggable={false} />
        ) : (
          <span className="shrine-portrait__empty shrine-portrait__empty--waiting">
            <span>{canEdit ? `the pencil, top left, puts ${name}’s photo here` : "your portrait goes here"}</span>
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
 * The caption under the portrait, handwritten: one of its lines (they take turns, a new one each day,
 * as the source app's captions do; a tap shows the next). "when" and "where" are folded into it now
 * (request 445 B1); an older caption's place and date still show under it.
 */
export function Caption({ bio, name, canEdit }) {
  const lines = bio?.lines ?? [];
  const [turn, setTurn] = useState(() => dayIndex());
  if (!lines.length) return canEdit ? <p className="shrine-caption shrine-caption--empty">{`a line about ${name} goes here`}</p> : null;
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
