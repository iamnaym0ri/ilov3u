// The page's title (round 3). A tap lifts it off the page: the very same letters come up into the middle and grow, the
// page goes quiet under them, and what they can be changed with arrives after: a field, the fonts, the inks and what the
// letters are made of. Everything is seen on the title itself. "done" and "not now" are the same way back, from
// wherever it is; it can be turned round at any moment (clockwork.js). It belongs to both of them (lib/pageTitle.js).
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { COLOURS, COLOUR_HEX, EFFECTS, FONTS } from "../../../../shared/shrine.js";
import { FANCY_HINT, hadFancyLetters, plainLetters } from "../../../../shared/plainLetters.js";
import { localStore } from "../../../lib/deviceUser.js";
import { haptic } from "../../../lib/native.js";
import { PLAIN_TITLE, TITLE_MOST, sameTitle, titleOf, titleWords, usePageTitle, useSavePageTitle } from "../../../lib/pageTitle.js";
import { useModal } from "../../../shared/edit/modal.js";
import { still, useTravel } from "../../../shared/edit/motion.js";
import { grouped } from "../../../shrine/editor/groups.js";
import { NameArt } from "../../../shrine/stage/NameArt.jsx";
import { clockwork } from "../../../shrine/stage/notes/clockwork.js";
import { PlusMark, plusSaid, usePlusGate } from "../../plus/gate.jsx";
import { Scene, SceneSample } from "./scenes/Scene.jsx";
import { SCENE_GROUPS, isFreeScene, sceneOf } from "./scenes/list.js";
import "./usTitle.css";
import { rest } from "../../../shared/rest.js";

/** While nothing under it can be seen, nothing under it is drawn, and it rests. */
const cover = (page, on) => {
  const home = page?.closest(".us-home");
  home?.toggleAttribute("data-covered", on);
  rest(home?.querySelector(".us-page"), on);
};

const SIZE = 36; // on the page
const OPEN_MS = 500;
const SEEN = "us-title-hint";
export const FONT_GROUPS = grouped("font", FONTS);
export const INKS = [...COLOURS.map((c) => ({ ...c, hex: c.key === "plum" ? "var(--text)" : COLOUR_HEX[c.key] })), { key: "#b3213f", label: "love red", hex: "#b3213f" }, { key: "#7a5ab2", label: "lavender", hex: "#7a5ab2" }, { key: "#b5562a", label: "terracotta", hex: "#b5562a" }];

/** As much of the title as a small sample can show. */
export const sampleOf = (text) => {
  const some = [...text.trim().split(/\s+/)[0]];
  return some.length > 9 ? some.slice(0, 8).join("") : some.join("");
};

const Choice = memo(function Choice({ item, on, mark, onPick, children }) {
  return (
    <button type="button" role="radio" className="ut-choice" aria-checked={on} aria-label={`${item.label}${plusSaid(mark)}`} data-on={on || undefined} onClick={() => onPick(item.key)}>
      <span className="ut-choice__plate">{children}</span>
      <span className="ut-choice__name" aria-hidden="true">
        {item.label}
      </span>
      {mark && <PlusMark />}
    </button>
  );
});

/** All there is of one sort, in a list that scrolls, and one ring that travels to the chosen one. `marks(item)`: it wears the small star. */
export function Choices({ label, value, groups, onPick, look, marks = null, className = "" }) {
  const box = useRef(null);
  const ring = useTravel(box, "[data-on] .ut-choice__plate", [value], { stretch: false });
  // The chosen one is in sight as the list opens.
  useLayoutEffect(() => {
    const on = box.current?.querySelector("[data-on]");
    const list = box.current?.parentElement;
    if (on && on.offsetTop + on.offsetHeight > list.clientHeight) list.scrollTop = on.offsetTop - (list.clientHeight - on.offsetHeight) / 2;
  }, []);
  return (
    <div ref={box} className={`ut-choices ${className}`.trim()} role="radiogroup" aria-label={label}>
      <span ref={ring} className="ut-choices__ring" aria-hidden="true" />
      {groups.map((group) => (
        <div key={group.key} className="ut-choices__group" data-group={group.key}>
          {group.label && <p aria-hidden="true">{group.label}</p>}
          <div>
            {group.items.map((item) => (
              <Choice key={item.key} item={item} on={item.key === value} mark={marks?.(item) || undefined} onPick={onPick}>
                {look(item)}
              </Choice>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

const SIDES = [["scene", "scene"], ["font", "title"], ["ink", "ink"]];
const sceneLook = (item) => <SceneSample scene={item.key} />;

const entryOf = (list, key) => list.find((one) => one.key === key);
/** How letters look, for the gate: the font and what they're made of (an ink is always free). `was`: how they were. */
export const letterParts = (look, was, text) => [
  { part: "font", ok: entryOf(FONTS, look.font)?.free || look.font === was.font, back: was.font, name: `the ${entryOf(FONTS, look.font)?.label} font`, instead: "keep the one you have" },
  { part: "effect", ok: entryOf(EFFECTS, look.effect)?.free || look.effect === was.effect, back: was.effect, name: `${entryOf(EFFECTS, look.effect)?.label} letters`, instead: "keep plain ink" },
].map((one) => ({ ...one, art: <NameArt text={sampleOf(text)} font={look.font} colour={look.colour} effect={look.effect} size={44} width={128} /> }));
const titleParts = (draft, kept, words) => [
  { part: "scene", ok: isFreeScene(draft.scene) || sceneOf(draft.scene) === sceneOf(kept.scene), back: kept.scene, name: `“${SCENE_GROUPS.flatMap((group) => group.items).find((one) => one.key === draft.scene)?.label ?? "this scene"}”`, art: <span className="pl-scene"><SceneSample scene={draft.scene} /></span>, instead: "keep the one you have" },
  ...letterParts(draft, kept, words),
];

/** `page`: the title on the page, which these letters come from and go back to. `at`: what it opens at. */
function Editor({ page, kept, at = "font", onDone, onGone }) {
  const root = useRef(null);
  const fly = useRef(null);
  const field = useRef(null);
  const clock = useRef(null);
  const leaving = useRef(false);
  const [draft, setDraft] = useState(kept);
  const [side, setSide] = useState(at);
  const gate = usePlusGate();
  const [typing, setTyping] = useState(false);
  const [fancy, setFancy] = useState(false);
  const wide = Math.min(window.innerWidth, 560) - 48;
  const size = window.innerHeight < 700 ? 64 : 88;
  const words = titleWords(titleOf(draft));

  /** From the letters on the page to the letters in here: how far, and how much smaller. */
  const way = useCallback(() => {
    const from = page.current.querySelector(".name-art__stack").getBoundingClientRect();
    const was = fly.current.style.transform;
    fly.current.style.transform = "none";
    const box = fly.current.getBoundingClientRect();
    const to = fly.current.querySelector(".name-art__stack").getBoundingClientRect();
    fly.current.style.transform = was;
    const s = to.width ? from.width / to.width : 1;
    return `translate3d(${(from.left - box.left - s * (to.left - box.left)).toFixed(2)}px, ${(from.top - box.top - s * (to.top - box.top)).toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
  }, [page]);
  /** The whole film, on one clock: the letters first, then the paper, the row at the top, the field, the choices. */
  const film = useCallback(() => {
    const part = (name) => root.current.querySelector(`.ut__${name}`);
    const rise = (name, from, to, by) => [part(name), [{ at: from, ease: "cubic-bezier(.22, 1, .36, 1)", opacity: 0, transform: `translate3d(0, ${by}px, 0)` }, { at: to, opacity: 1, transform: "translate3d(0, 0, 0)" }]];
    return clockwork(
      [
        [fly.current, [{ at: 0, ease: "cubic-bezier(.4, 0, .1, 1)", transform: way() }, { at: 430, transform: "translate3d(0, 0, 0) scale(1)" }]],
        [part("ground"), [{ at: 0, opacity: 0 }, { at: 180, opacity: 1 }]],
        rise("bar", 180, 420, -8),
        rise("field", 200, 460, 14),
        rise("tools", 240, OPEN_MS, 22),
      ],
      OPEN_MS,
    );
  }, [way]);

  useLayoutEffect(() => {
    page.current.style.opacity = "0";
    if (!still()) {
      clock.current = film();
      // (While nothing under it can be seen, nothing under it is drawn.)
      clock.current.go(1).then((there) => there && !leaving.current && cover(page.current, true));
    }
    const shown = page.current;
    return () => {
      clock.current?.end();
      cover(shown, false);
      if (shown) shown.style.opacity = "";
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /** The same way back. `title`: how it's called from here on. */
  const leave = (title) => {
    if (leaving.current) return;
    leaving.current = true;
    haptic("light");
    field.current?.blur();
    cover(page.current, false);
    const changed = !sameTitle(title, titleOf(draft));
    setDraft(title);
    if (still() || !clock.current) return void onGone();
    // Drawn as it will be on the page (both of them), then on its way there.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const at = clock.current.now();
        clock.current.end();
        clock.current = film();
        clock.current.seek(at);
        if (changed) fly.current.firstElementChild.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 160, easing: "ease-out" });
        clock.current.go(-1.2).then(onGone);
      }),
    );
  };
  const done = async () => {
    // What isn't theirs yet asks here, once (everything can be tried on).
    const more = gate.on ? await gate.parts("name:title", titleParts(draft, kept, words), { whole: "the way this page looks", instead: "keep it as it was" }) : {};
    if (!more) return;
    const now = { ...draft, ...more };
    const next = { ...titleOf(now), scene: sceneOf(now.scene) };
    if (!sameTitle(next, kept) || next.scene !== sceneOf(kept.scene)) onDone(next);
    leave({ ...kept, ...next });
  };
  useModal(root, true, () => leave(kept));

  const pick = useCallback((what) => (value) => {
    haptic("selection");
    setDraft((was) => ({ ...was, [what]: value }));
    // Another hand writes it: the letters come up out of the paper again.
    if (!still()) fly.current?.firstElementChild?.animate([{ opacity: 0.15, transform: "translateY(5px) scale(.975)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.22, 1, .36, 1)" });
  }, []);
  const wear = useCallback((scene) => {
    haptic("selection");
    setDraft((was) => ({ ...was, scene: sceneOf(scene) }));
  }, []);
  const picks = useMemo(() => ({ font: pick("font"), colour: pick("colour"), effect: pick("effect") }), [pick]);
  const sample = sampleOf(words);
  const small = [...sample].length < 4 ? 36 : 27;
  const fontLook = useCallback((item) => <NameArt sample text={sample} font={item.key} colour={draft.colour} size={small} width={94} />, [sample, small, draft.colour]);
  const effectLook = useCallback((item) => <NameArt sample text={sample} font={draft.font} effect={item.key} colour={draft.colour} size={small} width={94} />, [sample, small, draft.font, draft.colour]);

  return createPortal(
    <div ref={root} className="ut" role="dialog" aria-modal="true" aria-label="how this page looks, for both of you" tabIndex={-1} data-typing={typing || undefined}>
      <span className="ut__ground" aria-hidden="true">
        <Scene scene={draft.scene} />
      </span>
      <form
        className="ut__sheet"
        onSubmit={(event) => {
          event.preventDefault();
          done();
        }}
      >
        <div className="ut__bar">
          <button type="button" className="ut__quiet" onClick={() => leave(kept)}>
            not now
          </button>
          <button type="submit" className="ut__done">
            done
          </button>
        </div>
        <button type="button" className="ut__name" tabIndex={-1} aria-hidden="true" onClick={() => field.current?.focus()}>
          <span ref={fly} className="ut__fly">
            <span className="ut__art">
              <NameArt text={words} font={draft.font} colour={draft.colour} effect={draft.effect} size={size} width={wide} />
            </span>
          </span>
        </button>
        <div className="ut__field">
          <input
            ref={field}
            type="text"
            value={draft.text}
            placeholder="us"
            maxLength={TITLE_MOST}
            enterKeyHint="done"
            autoComplete="off"
            autoCapitalize="none"
            aria-label="the title, for both of you. empty: us"
            onFocus={() => setTyping(true)}
            onBlur={() => setTyping(false)}
            onChange={(event) => {
              const raw = event.target.value;
              if (hadFancyLetters(raw)) setFancy(true);
              setDraft((was) => ({ ...was, text: [...(hadFancyLetters(raw) ? plainLetters(raw) : raw)].slice(0, TITLE_MOST).join("") }));
            }}
            onKeyDown={(event) => {
              // The keyboard's own "done" puts the keyboard away; the fonts are under it.
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              event.preventDefault();
              event.currentTarget.blur();
            }}
          />
          <small aria-hidden="true">{TITLE_MOST - [...draft.text].length}</small>
          <p className="ut__note">{fancy ? FANCY_HINT : "for both of you: either one can change it"}</p>
        </div>
        <div className="ut__tools" inert={typing || undefined}>
          <div className="ut__sides" role="tablist" aria-label="what to change" style={{ "--at": SIDES.findIndex(([key]) => key === side) }}>
            <i aria-hidden="true" />
            {SIDES.map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={side === key}
                onClick={() => {
                  haptic("selection");
                  setSide(key);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div key={side} className="ut__list">
            {side === "scene" ? (
              <Choices label="behind you two" className="ut-choices--scenes" value={draft.scene ?? "plain"} groups={SCENE_GROUPS} onPick={wear} look={sceneLook} marks={(item) => gate.marks(isFreeScene(item.key) || item.key === kept.scene)} />
            ) : side === "font" ? (
              <Choices label="font" value={draft.font} groups={FONT_GROUPS} onPick={picks.font} look={fontLook} marks={(item) => gate.marks(item.free || item.key === kept.font)} />
            ) : (
              <>
                <Choices label="ink" className="ut-choices--inks" value={draft.colour} groups={[{ key: "ink", label: "colour", items: INKS }]} onPick={picks.colour} look={(item) => <i style={{ background: item.hex }} />} />
                <Choices label="what the letters are made of" value={draft.effect} groups={[{ key: "effect", label: "made of", items: EFFECTS }]} onPick={picks.effect} look={effectLook} marks={(item) => gate.marks(item.free || item.key === kept.effect)} />
              </>
            )}
          </div>
        </div>
      </form>
    </div>,
    document.body,
  );
}

/** The title where it stands on the page. The first three times, while it still says "us", it shows that it can be tapped. */
/** `looks`: the page's look is asked for from its button (at the scenes); `onLooks(false)` as it closes. */
export default function UsTitle({ width = 200, looks = false, onLooks }) {
  const title = usePageTitle().data ?? PLAIN_TITLE;
  const save = useSavePageTitle();
  const art = useRef(null);
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState(() => Number(localStore.getItem(SEEN) ?? 0) < 3);
  useEffect(() => {
    if (hint) localStore.setItem(SEEN, String(Number(localStore.getItem(SEEN) ?? 0) + 1));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const words = titleWords(title);
  return (
    <h1 className="us-title" data-bar-title="" data-short={words}>
      <button
        type="button"
        aria-label={`${words}. what this page is called: tap to change it`}
        aria-haspopup="dialog"
        onClick={() => {
          haptic("light");
          localStore.setItem(SEEN, "3");
          setHint(false);
          setOpen(true);
        }}
      >
        <span ref={art} className="us-title__art">
          <NameArt text={words} font={title.font} colour={title.colour} effect={title.effect} size={SIZE} width={width} />
        </span>
        <span className="us-title__hint" data-on={(hint && !title.text) || undefined} aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.5 5.5l4 4L9 19H5v-4zM12.5 7.5l4 4" />
          </svg>
        </span>
      </button>
      {(open || looks) && <Editor page={art} kept={title} at={looks ? "scene" : "font"} onDone={(next) => save.mutate(next)} onGone={() => (setOpen(false), onLooks?.(false))} />}
    </h1>
  );
}
