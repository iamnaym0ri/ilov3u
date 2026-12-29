// The shrine's centre stage (lists/69, 71, 72, 74, 75; refs v7 shrine-portrait.png): whose shrine it is, the
// person's name with the red thread under it, "by" the partner who made it, the portrait in its frame, and
// the caption with its place and date. The lettering of the name is NameArt's, the frame is frames.jsx's.
import { useCallback, useEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { mediaUrl } from "../../lib/media.js";
import { cropStyle, storyOf } from "../../../shared/shrine.js";
import { NameArt } from "./NameArt.jsx";
import { Pencil } from "./art.jsx";
import { NameLine } from "./NameLine.jsx";
import { Burst, PortraitFrame, useTapAnswer } from "./frames.jsx";
import { Item } from "./items/gifts.jsx";
import { live } from "./items/stories.js";

export { PortraitFrame };
// The editor's name for what is behind the page.
export { Scene as ShrineBackdrop } from "./Scene.jsx";

/**
 * "mochi · you": whose shrine is showing. The partner's (the one you make) comes first. The soft red shape
 * under the names moves with the finger that turns the page (pager.js moves it, and lights the names).
 */
export function WhoseSwitch({ whose, partner, onChange }) {
  const both = [["theirs", partner], ["mine", "you"]];
  return (
    <div className="shrine-switch" role="tablist" aria-label="Whose shrine">
      <i className="shrine-switch__thumb" aria-hidden="true" />
      {both.map(([which, label]) => (
        <button key={which} type="button" role="tab" aria-selected={whose === which} onClick={() => onChange(which)}>
          <span className="shrine-switch__name">{label}</span>
          <span className="shrine-switch__on" aria-hidden="true">
            {label}
          </span>
        </button>
      ))}
    </div>
  );
}

/** The pencil. It gives a hop when somebody taps a part that is still empty (`shrine:pencil`): this is the way. */
export function EditButton({ name, onClick, ...rest }) {
  const ref = useRef(null);
  useEffect(() => {
    const here = () => {
      const node = ref.current;
      const icon = node?.firstElementChild;
      if (!icon?.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      node.animate([{ transform: "none" }, { transform: "scale(1.16)", offset: 0.3 }, { transform: "scale(.97)", offset: 0.62 }, { transform: "none" }], { duration: 620, easing: "ease-in-out" });
      icon.animate([0, -16, 12, -9, 5, 0].map((deg) => ({ transform: `rotate(${deg}deg)` })), { duration: 760, easing: "ease-in-out", delay: 60 });
    };
    window.addEventListener("shrine:pencil", here);
    return () => window.removeEventListener("shrine:pencil", here);
  }, []);
  return (
    <button ref={ref} type="button" className="shrine-edit" onClick={onClick} aria-label={`Decorate ${name}’s shrine`} {...rest}>
      <Pencil />
    </button>
  );
}
/** An empty part was tapped: the page goes up to the pencil, and the pencil waves. */
export function showPencil() {
  haptic("light");
  const quiet = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const far = window.scrollY > 8;
  if (far) window.scrollTo({ top: 0, behavior: quiet ? "auto" : "smooth" });
  setTimeout(() => window.dispatchEvent(new CustomEvent("shrine:pencil")), far && !quiet ? 420 : 0);
}

/**
 * The person's name, big (NameArt: its face, size, ink and entrance), the red thread with its heart (or the line
 * chosen in its place: NameLine.jsx), the words under it, and who made the shrine: "by {name}" only once they've decorated something (lists/101 B9). Once it scrolls under the
 * clock, the compact bar carries the name (data-bar-title, AppTopBar): `front`, the one in front only. `told`: the words show on a
 * bare shrine too (the editor, while they're being chosen).
 */
export function ShrineName({ name, by, days, look, front = true, told = false }) {
  return (
    <header className="shrine-name" data-companion-ok>
      <h1 data-bar-title={front ? "" : undefined} data-short={name}>
        <NameArt text={name} font={look?.font} colour={look?.colour} effect={look?.effect} />
      </h1>
      <NameLine key={look?.nameLine ?? "thread"} line={look?.nameLine} />
      {(by || told) && <StoryLine days={days} look={look} />}
      {by && <p className="shrine-name__by">{`by ${by}`}</p>}
    </header>
  );
}

/**
 * One line of their story (request 445 B2, lists/144 note 4): "my favourite person for 412 days", the
 * number a little sticker that hops when tapped. Without a "together since" day, just the words. Which words is a
 * choice (shared/shrine.js STORIES): the first ones, others, their own, or none.
 */
export function StoryLine({ days, look }) {
  const number = useRef(null);
  const story = storyOf(look, days);
  if (!story) return null;
  const { lead, count, tail } = story;
  const first = (look?.story ?? "favourite") === "favourite"; // (its words and its "for" stand apart, as they always did)
  const hop = () => {
    haptic("light");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    number.current?.animate([{ transform: "none" }, { transform: "translateY(1px) scale(1.06, .9)", offset: 0.14 }, { transform: "translateY(-8px) rotate(5deg) scale(.98, 1.04)", offset: 0.42 }, { transform: "translateY(0) scale(1.05, .92)", offset: 0.66 }, { transform: "none" }], { duration: 620, easing: "ease-in-out" });
  };
  return (
    <p className="shrine-story" data-nl={first ? undefined : look.story}>
      <span>{first ? lead.replace(/ for $/, "") : lead}</span>
      {count && (
        <>
          {first && " for "}
          <button ref={number} type="button" className="shrine-story__days" onClick={hop} aria-label={`${count} ${count === 1 ? "day" : "days"}`}>
            {count.toLocaleString("en-GB")}
          </button>
          {tail}
        </>
      )}
    </p>
  );
}

/** The name's size on one line of `width`, 52 pt at most (NameArt measures it exactly; this is the guess before). */
export function nameSize(name, width = 330) {
  const letters = [...String(name ?? "")].length || 1;
  const latin = /^[\p{Script=Latin}\p{Zs}\p{P}\p{S}\p{N}]*$/u.test(name ?? "");
  return Math.max(26, Math.min(52, Math.floor(width / (letters * (latin ? 0.5 : 0.95)))));
}

/** The drag's lean: up to 7 degrees each way, from how far the finger has moved across the frame. */
export function leanOf(dx, dy, width, height) {
  const most = 7;
  const x = Math.max(-most, Math.min(most, (dx / Math.max(1, width)) * most * 2.2));
  const y = Math.max(-most, Math.min(most, (-dy / Math.max(1, height)) * most * 2.2));
  return { x: Math.round(x * 10) / 10 || 0, y: Math.round(y * 10) / 10 || 0 };
}

/** A finger that rests this long on the portrait holds it; one that moves sooner turns the page or scrolls it. */
const HOLD_MS = 240;

/**
 * The portrait in its frame: a 4:5 photo, sealed media opened on this phone (a soft shimmer while it
 * opens), placed as the designer cropped it; the frame rests tilted -2°. Held for a moment it comes with the
 * finger, a gentle lean that springs back; a tap makes the frame give a little and lets a few of its own small
 * things fly. Scrolled out of sight, it stands still. The editor opens only from the pencil (request 445 B1).
 */
export function Portrait({ hero, name, canEdit, gifts = null }) {
  const src = hero?.photo ? mediaUrl(hero.photo, "full") : null;
  // Which address opened (or failed), not a flag reset after mount: a photo already in the page's
  // memory loads before an effect would run, and the reset would leave it hidden behind the shimmer.
  const [loadedSrc, setLoadedSrc] = useState(null);
  const [failedSrc, setFailedSrc] = useState(null);
  const [tilt, setTilt] = useState(null);
  const frame = useRef(null);
  const [burst, answer] = useTapAnswer(frame);
  const drag = useRef(null);
  const place = useRef(null);
  const [away, setAway] = useState(false);
  useEffect(() => {
    if (!place.current || typeof IntersectionObserver === "undefined") return undefined;
    // (The last report counts: "gone" and "back" can come in one batch, when the screen changes size, say.)
    const seen = new IntersectionObserver((reports) => setAway(!reports.at(-1).isIntersecting));
    seen.observe(place.current);
    return () => seen.disconnect();
  }, []);
  const loaded = src !== null && loadedSrc === src;
  const failed = src !== null && failedSrc === src;
  const seen = useCallback((img) => {
    if (img?.complete && img.naturalWidth > 0) setLoadedSrc(src);
  }, [src]);
  const still = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const letGo = () => {
    clearTimeout(drag.current?.timer);
    drag.current = null;
    if (place.current) delete place.current.dataset.held;
    setTilt(null);
  };
  useEffect(() => {
    const node = place.current;
    if (!node) return undefined;
    // While it's held, the page under it stays where it is.
    const hold = (event) => drag.current?.held && event.cancelable && event.preventDefault();
    node.addEventListener("touchmove", hold, { passive: false });
    return () => {
      node.removeEventListener("touchmove", hold);
      clearTimeout(drag.current?.timer);
    };
  }, []);
  const frameProps = {
    onPointerDown: (event) => {
      const box = event.currentTarget.getBoundingClientRect();
      const d = { x: event.clientX, y: event.clientY, w: box.width, h: box.height, moved: false, held: false };
      d.timer = setTimeout(() => {
        if (drag.current !== d || d.moved || still()) return;
        d.held = true;
        place.current.dataset.held = "";
        haptic("light");
        setTilt({ x: 0, y: 1.6 });
      }, HOLD_MS);
      drag.current = d;
    },
    onPointerMove: (event) => {
      const d = drag.current;
      if (!d) return;
      const dx = event.clientX - d.x;
      const dy = event.clientY - d.y;
      if (Math.hypot(dx, dy) > 8) d.moved = true;
      if (d.held) setTilt(leanOf(dx, dy, d.w, d.h));
    },
    onPointerUp: () => {
      const d = drag.current;
      letGo();
      if (d && !d.moved) answer();
    },
    onPointerCancel: letGo,
    onContextMenu: (event) => event.preventDefault(),
  };
  return (
    <div ref={place} className="shrine-place">
      <PortraitFrame
        ref={frame}
        frame={hero?.frame ?? "plain"}
        focus={hero?.focus ?? "center"}
        tilt={tilt}
        dragging={Boolean(tilt)}
        away={away}
        frameProps={frameProps}
        extra={
          <>
            {burst > 0 && <Burst key={burst} frame={hero?.frame} />}
            {gifts}
          </>
        }
      >
        <div className="shrine-portrait__window" data-loading={(src && !loaded && !failed) || undefined}>
          {src && !failed ? (
            <img ref={seen} src={src} alt={`${name}`} style={hero?.crop ? cropStyle(hero.crop) : undefined} onLoad={() => setLoadedSrc(src)} onError={() => setFailedSrc(src)} decoding="async" draggable={false} />
          ) : (
            <Waiting name={name} canEdit={canEdit} broken={failed} />
          )}
        </div>
      </PortraitFrame>
    </div>
  );
}

/** No photo yet: two birds keep the place warm. On the shrine you make, a tap shows where the pencil is. */
function Waiting({ name, canEdit, broken }) {
  const birds = useRef(null);
  useEffect(() => live(() => (birds.current?.closest("[data-off]") ? [] : [{ node: birds.current, n: 0 }]), { first: 1400, every: [3400, 6000] }), []);
  const words = broken ? "the photo is still on its way" : canEdit ? `${name}’s photo goes here` : "your portrait goes here";
  const inside = (
    <>
      <span ref={birds} className="shrine-waiting__birds">
        <Item gift="birds" />
      </span>
      <span className="shrine-waiting__words">{words}</span>
      {canEdit && !broken && <span className="shrine-waiting__how">the pencil, top left, puts it there</span>}
    </>
  );
  return (
    <span className="shrine-portrait__empty shrine-waiting">
      {canEdit && !broken ? (
        <button type="button" className="shrine-waiting__tap" onClick={showPencil} aria-label={`${words}. The pencil, top left, puts it there`}>
          {inside}
        </button>
      ) : (
        <span className="shrine-waiting__tap">{inside}</span>
      )}
    </span>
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
  const words = useRef(null);
  if (!lines.length)
    return canEdit ? (
      <button type="button" className="shrine-caption shrine-caption--empty" onClick={showPencil}>{`a line about ${name} goes here`}</button>
    ) : null;
  const line = lines[turn % lines.length];
  const where = placeLine(bio);
  const inside = (
    <>
      <span ref={words} className="shrine-caption__line">
        {line}
      </span>
      {where && <span className="shrine-caption__place">{where}</span>}
    </>
  );
  // One line leaves, the next comes in its place: the words change while nobody can see them.
  const next = () => {
    haptic("light");
    const node = words.current;
    if (!node?.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return setTurn((t) => t + 1);
    node.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-6px)" }], { duration: 150, easing: "ease-in", fill: "forwards" }).finished.then((out) => {
      setTurn((t) => t + 1);
      requestAnimationFrame(() => {
        node.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: "cubic-bezier(.22, 1, .36, 1)" });
        out.cancel();
      });
    });
  };
  return lines.length > 1 ? (
    <button type="button" className="shrine-caption" onClick={next} aria-label={`${line}${where ? `, ${where}` : ""}. Show the next line`}>
      {inside}
    </button>
  ) : (
    <p className="shrine-caption">{inside}</p>
  );
}
