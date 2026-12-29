// Their own picture and name, made theirs (round 4). "your half" turns to this page: the picture on the sheet comes up
// into the middle and grows, the rest of the sheet goes quiet under it, and what it can wear arrives after. A tap tries
// a ring, a hand or an ink on, always on their own face and their own name; "done" keeps it, "not now" doesn't, and
// both are the same way back, from wherever it is. The page's title is changed the same way (UsTitle.jsx).
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EFFECTS } from "../../../../../shared/shrine.js";
import { FANCY_HINT, hadFancyLetters, plainLetters } from "../../../../../shared/plainLetters.js";
import { PLAIN_NAME, cleanNameLook } from "../../../../../shared/nameLook.js";
import { NAME_MAX, smallPicture } from "../../../../lib/account.js";
import { haptic } from "../../../../lib/native.js";
import { still } from "../../../../shared/edit/motion.js";
import { NameArt } from "../../../../shrine/stage/NameArt.jsx";
import { clockwork } from "../../../../shrine/stage/notes/clockwork.js";
import { usePlusGate } from "../../../plus/gate.jsx";
import { Photo } from "../Photo.jsx";
import { Choices, FONT_GROUPS, INKS, letterParts, sampleOf } from "../UsTitle.jsx";
import NameTag from "./NameTag.jsx";
import { sameTime } from "./Ring.jsx";
import { RING_GROUPS, ringOf } from "./list.js";
import "./dress.css";

const OPEN_MS = 500;
const PARTS = [["ring", "picture"], ["name", "name"], ["ink", "ink"]];
const EASE = "cubic-bezier(.22, 1, .36, 1)";

// The app's own letters first, then all the others as the shrine groups them.
const FIRST = ["rounded", "modern", "bubble"];
const NAME_FONTS = (() => {
  const all = FONT_GROUPS.flatMap((group) => group.items);
  return [{ key: "simple", label: "simple", items: FIRST.map((key) => all.find((font) => font.key === key)) }, ...FONT_GROUPS.map((group) => ({ ...group, items: group.items.filter((font) => !FIRST.includes(font.key)) }))];
})();

// ---------- the rings, each on their own face ----------
// Dressed one a screen refresh, the ones in sight first, and only near the screen: opening the page never holds it up.
const queue = [];
let running = 0;
const next = () => {
  running = 0;
  queue.shift()?.();
  if (queue.length) running = requestAnimationFrame(next);
};
const inTurn = (draw) => {
  queue.push(draw);
  if (!running) running = requestAnimationFrame(next);
  return () => {
    const i = queue.indexOf(draw);
    if (i >= 0) queue.splice(i, 1);
  };
};

const Worn = memo(function Worn({ ring, picture, name, wait }) {
  const box = useRef(null);
  const [near, setNear] = useState(false);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return void setNear(true);
    const watch = new IntersectionObserver((seen) => seen.at(-1).isIntersecting && (setNear(true), watch.disconnect()), { rootMargin: "160px 0px" });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  useEffect(() => (near && !wait && !on ? inTurn(() => setOn(true)) : undefined), [near, wait, on]);
  return (
    <span ref={box} className="rd-worn">
      <Photo picture={picture} name={name} ring={on ? ring : null} size={76} life="soft" />
    </span>
  );
});

/** `theirs`: what the partner wears; the other half of it is marked, for whoever wants to match. */
const Rings = memo(function Rings({ value, marks, onPick, picture, name, wait, theirs, them }) {
  const look = useCallback((item) => <Worn ring={item.key === "plain" ? null : item.key} picture={picture} name={name} wait={wait} />, [picture, name, wait]);
  const groups = useMemo(() => RING_GROUPS.map((group) => (group.key === "two" ? { ...group, label: ringOf(theirs)?.pair ? `for two · ${them === "you" ? "you wear" : `${them} wears`} ${ringOf(theirs).label}` : "for two, one each" } : group)), [theirs, them]);
  return <Choices label="photo ring" className="rd-rings" value={value} groups={groups} onPick={onPick} look={look} marks={marks} />;
});

/**
 * `from`: the picture on the sheet, where this page comes from and goes back to. `start`: { picture, ring, name,
 * nameLook } as they are kept. `onKeep(next)` keeps them; `onGone` once the sheet is itself again. `forThem`: it's the
 * partner's picture and name being dressed: their photo and their name are theirs, only how the two look is chosen.
 */
export default function DressUp({ from, start, partner, them, forThem = false, onKeep, onGone }) {
  const gate = usePlusGate();
  const root = useRef(null);
  const fly = useRef(null);
  const field = useRef(null);
  const file = useRef(null);
  const nameBox = useRef(null);
  const clock = useRef(null);
  const leaving = useRef(false);
  const [panel] = useState(() => from.current.closest(".edit-sheet__panel, .us-psheet"));
  const [draft, setDraft] = useState(() => ({ picture: start.picture, ring: start.ring ?? "plain", name: start.name ?? "", ...PLAIN_NAME, ...start.nameLook }));
  const [part, setPart] = useState("ring");
  const [typing, setTyping] = useState(false);
  const [trouble, setTrouble] = useState(null);
  // lists/71: the name is a design field: fancy letters come out (the hint says where styles live).
  const [fancy, setFancy] = useState(false);
  const [settled, setSettled] = useState(false);
  const low = window.innerHeight < 700;
  const size = low ? 104 : 132;
  const words = draft.name.trim();

  /** From the picture on the sheet to the one in here: how far, and how much smaller. */
  const way = useCallback(() => {
    const was = fly.current.style.transform;
    fly.current.style.transform = "none";
    const a = from.current.querySelector(".us-photo").getBoundingClientRect();
    const b = fly.current.querySelector(".us-photo").getBoundingClientRect();
    const box = fly.current.getBoundingClientRect();
    fly.current.style.transform = was;
    const s = b.width ? a.width / b.width : 1;
    return `translate3d(${(a.left - box.left - s * (b.left - box.left)).toFixed(2)}px, ${(a.top - box.top - s * (b.top - box.top)).toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
  }, [from]);
  /** The whole film, on one clock: the picture first, then the paper, the row at the top, the name, the choices. */
  const film = useCallback(() => {
    const at = (name) => root.current.querySelector(`.rd__${name}`);
    const rise = (name, t0, t1, by) => [at(name), [{ at: t0, ease: EASE, opacity: 0, transform: `translate3d(0, ${by}px, 0)` }, { at: t1, opacity: 1, transform: "translate3d(0, 0, 0)" }]];
    return clockwork(
      [
        [fly.current, [{ at: 0, ease: "cubic-bezier(.4, 0, .1, 1)", transform: way() }, { at: 430, transform: "translate3d(0, 0, 0) scale(1)" }]],
        [at("ground"), [{ at: 0, opacity: 0 }, { at: 180, opacity: 1 }]],
        ...(forThem ? [] : [[at("camera"), [{ at: 300, ease: "cubic-bezier(.34, 1.45, .64, 1)", opacity: 0, transform: "scale(.4)" }, { at: OPEN_MS, opacity: 1, transform: "scale(1)" }]]]),
        rise("bar", 180, 420, -8),
        rise("name", 200, 460, 12),
        rise("tools", 240, OPEN_MS, 22),
      ],
      OPEN_MS,
    );
  }, [way, forThem]);
  const under = useCallback((on) => {
    for (const node of panel.children) if (node !== root.current && !node.classList.contains("rd")) node.inert = on;
  }, [panel]);
  /** Once this page covers the sheet, nothing on the sheet or on the page behind it moves. */
  const rest = useCallback((on) => {
    panel.toggleAttribute("data-dressing", on);
    document.querySelector(".us-home")?.toggleAttribute("data-under", on);
  }, [panel]);
  const arrived = useCallback((there) => {
    if (!there || leaving.current) return;
    rest(true);
    setSettled(true);
  }, [rest]);

  useLayoutEffect(() => {
    const shown = from.current;
    sameTime(shown, fly.current);
    shown.style.visibility = "hidden";
    under(true);
    root.current.focus({ preventScroll: true });
    if (still()) arrived(true);
    else {
      clock.current = film();
      clock.current.go(1).then(arrived);
    }
    return () => {
      clock.current?.end();
      rest(false);
      under(false);
      shown.style.visibility = "";
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /** The same way back. `next`: how the picture on the sheet looks from here on. */
  const leave = (kept) => {
    if (leaving.current) return;
    leaving.current = true;
    haptic("light");
    field.current?.blur();
    rest(false);
    setDraft((was) => ({ ...was, picture: kept.picture, ring: kept.ring ?? "plain" }));
    if (still() || !clock.current) return void onGone();
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (!clock.current) return;
        const now = clock.current.now();
        clock.current.end();
        clock.current = film();
        clock.current.seek(now);
        clock.current.go(-1.2).then((gone) => {
          if (!gone || !leaving.current) return;
          sameTime(fly.current, from.current);
          onGone();
        });
      }),
    );
  };
  /** Touched while it was on its way back: it turns round and stays. */
  const stay = () => {
    if (!leaving.current || !clock.current) return;
    leaving.current = false;
    clock.current.go(1).then(arrived);
  };
  const was = useMemo(() => ({ ring: start.ring ?? "plain", ...PLAIN_NAME, ...start.nameLook }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const ringMarks = useCallback((item) => gate.marks(ringOf(item.key)?.free || item.key === was.ring), [gate.on]); // eslint-disable-line react-hooks/exhaustive-deps
  const done = async () => {
    if (!words) {
      setPart("name");
      return void requestAnimationFrame(() => field.current?.focus());
    }
    // What isn't theirs yet asks here, once (every ring and font can be tried on).
    const more = gate.on ? await gate.parts("ring", [{ part: "ring", ok: ringOf(draft.ring)?.free || draft.ring === was.ring, back: was.ring, name: `the ${ringOf(draft.ring)?.label} ring`, art: <Photo picture={draft.picture} name={words} ring={draft.ring} size={64} />, instead: "keep the one you have" }, ...letterParts(draft, was, words)], { whole: "the way this looks", instead: "keep it as it was" }) : {};
    if (!more) return;
    const next = { ...draft, ...more };
    const kept = { picture: next.picture, ring: next.ring === "plain" ? null : next.ring, name: words, nameLook: cleanNameLook(next) };
    onKeep(kept);
    leave(kept);
  };
  // Escape is this page's while it's open, not the sheet's.
  const away = useRef(null);
  away.current = () => leave(start);
  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      away.current();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  const pick = useCallback((what) => (value) => {
    haptic("selection");
    setDraft((was) => ({ ...was, [what]: value }));
    // Another hand writes it: the letters come up out of the paper again.
    if (!still()) nameBox.current?.firstElementChild?.animate([{ opacity: 0.15, transform: "translateY(5px) scale(.975)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: EASE });
  }, []);
  const picks = useMemo(() => ({ font: pick("font"), colour: pick("colour"), effect: pick("effect") }), [pick]);
  const wear = useCallback((ring) => {
    haptic("selection");
    setDraft((was) => ({ ...was, ring }));
  }, []);
  const choosePicture = async (event) => {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;
    const small = await smallPicture(chosen).catch(() => null);
    setTrouble(small ? null : "that picture didn’t work. try another?");
    if (small) setDraft((was) => ({ ...was, picture: small }));
  };

  const note = trouble ?? (fancy && part === "name" ? FANCY_HINT : null);
  const sample = sampleOf(words || "you");
  const small = [...sample].length < 4 ? 36 : 27;
  const fontLook = useCallback((item) => <NameArt sample text={sample} font={item.key} colour={draft.colour} size={small} width={94} />, [sample, small, draft.colour]);
  const effectLook = useCallback((item) => <NameArt sample text={sample} font={draft.font} effect={item.key} colour={draft.colour} size={small} width={94} />, [sample, small, draft.font, draft.colour]);
  const look = { font: draft.font, colour: draft.colour, effect: draft.effect };

  return createPortal(
    <div ref={root} className="rd" role="dialog" aria-modal="true" aria-label={forThem ? `how ${start.name}’s picture and name look` : "your picture and your name"} tabIndex={-1} data-typing={typing || undefined} onPointerDownCapture={stay}>
      <span className="rd__ground" aria-hidden="true" />
      <form
        className="rd__page"
        onSubmit={(event) => {
          event.preventDefault();
          done();
        }}
      >
        <div className="ut__bar rd__bar">
          <button type="button" className="ut__quiet" onClick={() => leave(start)}>
            not now
          </button>
          <button type="submit" className="ut__done">
            done
          </button>
        </div>
        <div className="rd__stage">
          <span ref={fly} className="rd__fly">
            <Photo picture={draft.picture} name={words || "you"} ring={draft.ring === "plain" ? null : draft.ring} size={size} showy />
          </span>
          {!forThem && <button type="button" className="rd__camera" aria-label="change your photo" onClick={() => file.current?.click()}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3v10H4z" />
              <circle cx="12" cy="13.2" r="3.3" />
            </svg>
          </button>}
          <input ref={file} type="file" accept="image/*" hidden onChange={choosePicture} />
        </div>
        <button type="button" className="rd__name" tabIndex={-1} aria-hidden="true" data-empty={!words || undefined} onClick={() => (haptic("selection"), setPart("name"))}>
          <span ref={nameBox}>
            <NameTag name={words || "your name"} look={look} size={low ? 34 : 42} width={Math.min(window.innerWidth, 560) - 72} />
          </span>
        </button>
        <div className="rd__tools">
          <div className="ut__sides rd__parts" role="tablist" aria-label="what to change" style={{ "--at": PARTS.findIndex(([key]) => key === part) }}>
            <i aria-hidden="true" />
            {PARTS.map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={part === key} onClick={() => (haptic("selection"), setPart(key))}>
                {label}
              </button>
            ))}
          </div>
          {part === "name" && !forThem && (
            <div className="ut__field rd__field">
              <input
                ref={field}
                type="text"
                value={draft.name}
                placeholder="your name"
                maxLength={NAME_MAX}
                enterKeyHint="done"
                autoComplete="nickname"
                aria-label={`your name, as ${them} sees it`}
                onFocus={() => setTyping(true)}
                onBlur={() => setTyping(false)}
                onChange={(event) => {
                  const raw = event.target.value;
                  if (hadFancyLetters(raw)) setFancy(true);
                  setDraft((was) => ({ ...was, name: hadFancyLetters(raw) ? plainLetters(raw) : raw }));
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                  event.preventDefault();
                  event.currentTarget.blur();
                }}
              />
              <small aria-hidden="true">{Math.max(0, NAME_MAX - draft.name.length)}</small>
            </div>
          )}
          {note && (
            <p className="ut__note rd__note" role="status">
              {note}
            </p>
          )}
          <div key={part} className="ut__list rd__list" inert={typing || undefined}>
            {part === "ring" && <Rings value={draft.ring} marks={ringMarks} onPick={wear} picture={draft.picture} name={words || "you"} wait={!settled} theirs={partner?.ring} them={them} />}
            {part === "name" && <Choices label="font" value={draft.font} groups={NAME_FONTS} onPick={picks.font} look={fontLook} marks={(item) => gate.marks(item.free || item.key === was.font)} />}
            {part === "ink" && (
              <div>
                <Choices label="ink" className="ut-choices--inks" value={draft.colour} groups={[{ key: "ink", label: "colour", items: INKS }]} onPick={picks.colour} look={(item) => <i style={{ background: item.hex }} />} />
                <Choices label="what the letters are made of" value={draft.effect} groups={[{ key: "effect", label: "made of", items: EFFECTS }]} onPick={picks.effect} look={effectLook} marks={(item) => gate.marks(item.free || item.key === was.effect)} />
              </div>
            )}
          </div>
        </div>
      </form>
    </div>,
    panel,
  );
}
