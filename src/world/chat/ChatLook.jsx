import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { previewLook, useChatPrefs, useSaveLook } from "../../lib/chatLook.js";
import { shrinkImage } from "../../lib/uploads.js";
import { sendFile } from "../../lib/media.js";
import { haptic, isNativeApp } from "../../lib/native.js";
import { TypingIndicator } from "./theme/Typing.jsx";
import { WALLPAPERS } from "./wallpapers.js";
import Sheet from "./theme/Sheet.jsx";
import { BackdropThumb, LivePreview, MiniBubbles } from "./theme/Preview.jsx";
import { BACKGROUNDS, BUBBLES, CHAT_FONTS, HEADER_FONTS, PHOTO_DEFAULTS, SOUNDS, TYPING, customColours, isDark, isNew, photoSettings, shelvesOf, worldOf } from "./theme/index.js";
import { playChatSound } from "./theme/sounds.js";
import { PlusMark, plusSaid } from "../plus/gate.jsx";
import { useLookGate } from "../plus/lookGate.jsx";
import { LockSettings } from "./lock/LockSettings.jsx";
import { tabPadding } from "./lookTabs.js";
import "./theme/sheet.css";

export { BUBBLES };

// Each picks their own look (phase 5b: a sealed `look` item of their own). The partner's look
// says only how their own messages and their "typing…" are drawn.
const TABS = [
  ["theme", "theme"],
  ["background", "background"],
  ["bubbles", "bubbles"],
  ["words", "font & sound"],
  ["privacy", "privacy"],
];

/**
 * A card's caption line (#268 fix 4): the name and a small dot beside it for a new look. An optional note goes under
 * it. `mark`: it comes with plus, and the card has the small star on its corner.
 */
function Caption({ label, note = null, mark = false, fresh = false, strong = false }) {
  return (
    <span className="look-cap" data-strong={strong || undefined}>
      <span className="look-cap__name">
        {strong ? <strong>{label}</strong> : label}
        {fresh && (
          <span className="look-new" title="new">
            <span className="sr-only">, new</span>
          </span>
        )}
      </span>
      {mark && <><PlusMark /><span className="sr-only">{plusSaid(mark)}</span></>}
      {note && <small className="look-cap__note">{note}</small>}
    </span>
  );
}

const sendWallpaper = (file) => sendFile(file, { mime: file.type || "image/webp" });
/** Says plainly whose choice this is. */
function Who({ ours, children }) {
  return (
    <p className="look-who" data-who={ours ? "ours" : "yours"}>
      <span className="look-who__tag">{ours ? "♡ ours" : "just yours"}</span>
      <span>{children}</span>
    </p>
  );
}
const labelOf = (list, key) => list.find((item) => item.key === key)?.label ?? key;

/**
 * Saves a change to this person's look at once on this screen (and the chat behind the sheet), and
 * in their look item right away, or a moment later while a slider or a drag is still moving.
 */
function usePrefsSaver(onError) {
  const queryClient = useQueryClient();
  const save = useSaveLook();
  const pending = useRef({});
  const timer = useRef(null);
  const flush = useCallback(() => {
    clearTimeout(timer.current);
    const body = pending.current;
    pending.current = {};
    if (!Object.keys(body).length) return;
    save(body).catch(() => onError("that look couldn’t be saved. try again?"));
  }, [save, onError]);
  useEffect(() => () => flush(), [flush]);
  return useCallback(
    (change, { soon = false } = {}) => {
      previewLook(queryClient, change);
      pending.current = { ...pending.current, ...change };
      clearTimeout(timer.current);
      if (soon) timer.current = setTimeout(flush, 400);
      else flush();
    },
    [queryClient, flush],
  );
}

/** A drawn note (or a crossed-out bell for "quiet") in the sheet's line style. */
function SoundIcon({ quiet }) {
  return (
    <svg className="look-sound-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {quiet ? (
        <>
          <path d="M6 16V11a6 6 0 0 1 9.2-5.1M18 11v5l1.5 2H8" />
          <path d="M10 20.5a2.2 2.2 0 0 0 4 0M4 4l16 16" />
        </>
      ) : (
        <>
          <path d="M9 18V5l11-2v13" />
          <circle cx="6.5" cy="18" r="2.5" />
          <circle cx="17.5" cy="16" r="2.5" />
        </>
      )}
    </svg>
  );
}

function Check() {
  return (
    <span className="look-check" aria-hidden="true">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="m5 12 5 5 9-10" />
      </svg>
    </span>
  );
}

/** A part further down the tab (typing, sounds, their name). What moves in it stands still until it can be seen. */
function Further({ children }) {
  const box = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (typeof IntersectionObserver !== "function") return setSeen(true);
    const watch = new IntersectionObserver((entries) => setSeen(entries.at(-1).isIntersecting));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={box} className="ca-further" data-seen={seen || undefined}>
      {children}
    </div>
  );
}

/**
 * A tab's choices on short titled shelves (round 6; theme/list.js shelvesOf), with a slim row of names on
 * top that stays in reach: a tap shows just that shelf. `dark` adds one more name for everything dark.
 * `more`: the tab's other parts, [key, name, what it draws]. `first` and `last` are a card of the tab's own
 * on its first shelf. The chosen card is brought into view when the tab opens.
 */
function Shelves({ kind, grid, label, card, dark = false, more = [], first = null, last = null }) {
  const box = useRef(null);
  const [shown, setShown] = useState("all");
  const shelves = shelvesOf(kind);
  const night = dark ? { key: "dark", label: "dark", items: shelves.flatMap((shelf) => shelf.items).filter((item) => isDark(kind, item)) } : null;
  const names = [["all", "all"], ...shelves.map((shelf) => [shelf.key, shelf.label]), ...(night?.items.length ? [["dark", "dark"]] : []), ...more.map(([key, name]) => [key, name])];
  const visible = shown === "all" ? shelves : shown === "dark" ? [night] : shelves.filter((shelf) => shelf.key === shown);
  // The chosen one comes into view when the tab opens and when one shelf is picked (not on the way back to
  // "all"). A frame later: on the sheet's first open its dialog isn't laid out yet.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current && shown === "all") return undefined;
    opened.current = true;
    const frame = requestAnimationFrame(() => {
      const on = box.current?.querySelector('.look-card[aria-checked="true"]');
      const body = box.current?.closest(".chat-sheet__body");
      if (!on || !body) return;
      const [a, b] = [on.getBoundingClientRect(), body.getBoundingClientRect()];
      if (a.top < b.top || a.bottom > b.bottom) on.scrollIntoView({ block: "center" });
    });
    return () => cancelAnimationFrame(frame);
  }, [shown]);
  function show(key, chip) {
    haptic("light");
    setShown(key);
    chip.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
    // Further down already: back to where the shelves begin, under the row of names.
    const body = box.current?.closest(".chat-sheet__body");
    const above = body ? body.getBoundingClientRect().top - box.current.getBoundingClientRect().top : 0;
    if (above > 0) body.scrollTop -= above;
  }
  return (
    <div ref={box} className="ca-shelves">
      <div className="ca-chips" role="group" aria-label="Show">
        {names.map(([key, name]) => (
          <button key={key} type="button" className="ca-chip" aria-pressed={shown === key} onClick={(event) => show(key, event.currentTarget)}>
            <span>{name}</span>
          </button>
        ))}
      </div>
      {visible.length > 0 && (
        <div role="radiogroup" aria-label={label}>
          {visible.map((shelf) => (
            <section key={shelf.key} className="ca-shelf">
              {shown === "all" && <h3 className="look-heading">{shelf.label}</h3>}
              <div className={`look-grid look-grid--${grid}`}>
                {shelf.key === shelves[0].key && first}
                {shelf.items.map(card)}
                {shelf.key === shelves[0].key && last}
              </div>
            </section>
          ))}
        </div>
      )}
      {more.map(([key, , part]) => (shown === "all" || shown === key) && <Further key={key}>{part}</Further>)}
    </div>
  );
}

function ThemePicker({ prefs, set, marks }) {
  return (
    <Shelves
      kind="themes"
      grid="themes"
      label="Theme"
      dark
      card={(theme) => {
        const on = (prefs.theme ?? "lilac") === theme.key;
        return (
          <button key={theme.key} type="button" role="radio" aria-checked={on} className="look-card look-card--theme" data-key={theme.key} onClick={() => (haptic("light"), set({ theme: theme.key }))}>
            <MiniBubbles theme={theme.key} bubble="lilac" background="theme" words={["hi ♡", "hiii"]} />
            <Caption strong label={theme.label} note={theme.note} mark={marks("theme", theme.key)} fresh={isNew("themes", theme.key) && !on} />
            {on && <Check />}
          </button>
        );
      }}
      last={
        <button key="custom" type="button" role="radio" aria-checked={prefs.theme === "custom"} className="look-card look-card--theme" data-custom onClick={() => (haptic("light"), set({ theme: "custom", custom: customColours(prefs.custom) }))}>
          <MiniBubbles theme="custom" custom={customColours(prefs.custom)} bubble="lilac" background="theme" words={["hi ♡", "hiii"]} />
          <Caption strong label="your own colours" note="the theme editor" mark={marks("theme", "custom")} />
          {prefs.theme === "custom" && <Check />}
        </button>
      }
    />
  );
}

/**
 * A world's theme was just picked and its background or bubbles aren't on yet: one quiet line at the
 * sheet's foot puts on the rest. The background is for both of them, the bubbles are one's own.
 */
function WearWorld({ world, prefs, set }) {
  const parts = [
    (prefs.background ?? "theme") !== world && `“${labelOf(BACKGROUNDS, world)}” behind you both`,
    (prefs.bubble ?? "lilac") !== world && `“${labelOf(BUBBLES, world)}” for your bubbles`,
  ].filter(Boolean);
  const line = useRef(null);
  // It comes up over the cards: the one just picked moves clear of it.
  useEffect(() => {
    line.current?.parentElement?.querySelector('.look-card--theme[aria-checked="true"]')?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [world]);
  if (!parts.length) return null;
  return (
    <div ref={line} className="ca-wear">
      <p>
        <strong>wear the whole world?</strong>
        <span>{parts.join(", ")}</span>
      </p>
      <button type="button" className="look-pill look-pill--strong" onClick={() => (haptic("success"), set({ theme: world, background: world, bubble: world }))}>
        wear it all
      </button>
    </div>
  );
}

/** The theme editor: the chat's paper, your bubbles and theirs (ink is picked to read on each). */
function ThemeEditor({ prefs, set }) {
  const colours = customColours(prefs.custom);
  const change = (key) => (event) => set({ theme: "custom", custom: { ...colours, [key]: event.target.value } }, { soon: true });
  return (
    <div className="look-editor" aria-label="Your own colours">
      {[
        ["paper", "the chat’s paper"],
        ["mine", "your bubbles"],
        ["theirs", "their bubbles"],
      ].map(([key, label]) => (
        <label key={key} className="look-editor__colour">
          <input type="color" value={colours[key]} onChange={change(key)} aria-label={label} />
          <span>{label}</span>
        </label>
      ))}
    </div>
  );
}

/** The messages' font, their name's font and the sound a message from them makes. */
function WordsPicker({ prefs, set, marks, name }) {
  const names = (
    <>
      <h3 className="look-heading">{name}’s name at the top</h3>
      <div className="look-grid look-grid--headers" role="radiogroup" aria-label="The font of their name at the top">
        {HEADER_FONTS.map((font) => {
          const on = (prefs.header ?? "roundhand") === font.key;
          return (
            <button key={font.key} type="button" role="radio" aria-checked={on} className="look-card look-card--header" data-header={font.key} onClick={() => (haptic("light"), set({ header: font.key }))}>
              <span className="chat__name look-card__name">{name}</span>
              <Caption label={font.label} mark={marks("header", font.key)} />
              {on && <Check />}
            </button>
          );
        })}
      </div>
    </>
  );
  const sounds = (
    <>
      <h3 className="look-heading">when {name} writes, you hear…</h3>
      <div className="look-grid look-grid--sounds" role="radiogroup" aria-label="The sound of their messages">
        {SOUNDS.map((sound) => {
          const on = (prefs.sound ?? "default") === sound.key;
          return (
            <button
              key={sound.key}
              type="button"
              role="radio"
              aria-checked={on}
              className="look-card look-card--sound"
              onClick={() => {
                playChatSound(sound.key);
                set({ sound: sound.key });
              }}
            >
              <Caption label={<><SoundIcon quiet={sound.key === "none"} /> {sound.label}</>} mark={marks("sound", sound.key)} />
              {on && <Check />}
            </button>
          );
        })}
      </div>
    </>
  );
  return (
    <>
      <Who>your messages are in your font on both phones; {name}’s are in theirs ({labelOf(CHAT_FONTS, prefs.theirs?.font ?? "default")}).</Who>
      <Shelves
        kind="font"
        grid="fonts"
        label="Your font"
        more={[["name", "their name", names], ["sound", "sound", sounds]]}
        card={(font) => {
          const on = (prefs.font ?? "default") === font.key;
          return (
            <button key={font.key} type="button" role="radio" aria-checked={on} className="look-card look-card--font chat-themed" data-font={font.key} onClick={() => (haptic("light"), set({ font: font.key }))}>
              <span className="bubble look-card__sample">hi ♡ love u</span>
              <Caption label={font.label} mark={marks("font", font.key)} fresh={font.fresh && !on} />
              {on && <Check />}
            </button>
          );
        }}
      />
    </>
  );
}

function BubblePicker({ prefs, set, marks, name }) {
  const theirs = prefs.theirs ?? {};
  const typings = (
    <>
      <h3 className="look-heading">when you’re typing, {name} sees…</h3>
      <Who>
        you pick how your “typing…” looks to {name}; {name} picks theirs ({labelOf(TYPING, theirs.typing ?? "hearts")}).
      </Who>
      <div className="look-grid look-grid--typing" role="radiogroup" aria-label="How your typing looks">
        {TYPING.map((typing) => {
          const on = (prefs.typing ?? "hearts") === typing.key;
          return (
            <button key={typing.key} type="button" role="radio" aria-checked={on} className="look-card look-card--typing" data-key={typing.key} onClick={() => set({ typing: typing.key })}>
              <TypingIndicator style={typing.key} name="you" />
              <Caption label={typing.label} mark={marks("typing", typing.key)} />
              {on && <Check />}
            </button>
          );
        })}
      </div>
    </>
  );
  return (
    <>
      <Who>
        your messages wear your bubbles on both phones; {name}’s wear {name}’s ({labelOf(BUBBLES, theirs.bubble ?? "lilac")}).
      </Who>
      <Shelves
        kind="bubbles"
        grid="bubbles"
        label="Your bubbles"
        more={[["typing", "typing", typings]]}
        card={(bubble) => {
          const on = (prefs.bubble ?? "lilac") === bubble.key;
          return (
            <button key={bubble.key} type="button" role="radio" aria-checked={on} className="look-card look-card--bubble" data-key={bubble.key} onClick={() => (haptic("light"), set({ bubble: bubble.key }))}>
              <MiniBubbles theme={prefs.theme ?? "lilac"} custom={prefs.custom} bubble={bubble.key} background="plain" />
              <Caption label={bubble.label} mark={marks("bubble", bubble.key)} fresh={isNew("bubbles", bubble.key) && !on} />
              {on && <Check />}
            </button>
          );
        }}
      />
    </>
  );
}

function Slider({ label, value, min, max, step, format, onChange }) {
  return (
    <label className="look-slider">
      <span className="look-slider__label">
        {label}
        <output>{format(value)}</output>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

function PhotoControls({ prefs, set, onChange, onRemove, busy }) {
  const photo = photoSettings(prefs);
  const move = (change) => set({ photo: { ...photo, ...change } }, { soon: true });
  return (
    <div className="look-photo">
      <Slider label="zoom" value={photo.zoom} min={1} max={3} step={0.05} format={(v) => `${v.toFixed(1)}×`} onChange={(zoom) => move({ zoom })} />
      <Slider label="soften" value={photo.dim} min={0} max={0.85} step={0.05} format={(v) => `${Math.round(v * 100)}%`} onChange={(dim) => move({ dim })} />
      <Slider label="blur" value={photo.blur} min={0} max={16} step={1} format={(v) => (v ? `${v}px` : "none")} onChange={(blur) => move({ blur })} />
      <div className="look-photo__actions">
        <button type="button" className="look-pill" onClick={onChange} disabled={busy}>
          change photo
        </button>
        <button type="button" className="look-pill" onClick={() => move({ ...PHOTO_DEFAULTS })}>
          start over
        </button>
        <button type="button" className="look-pill" data-quiet onClick={onRemove}>
          remove
        </button>
      </div>
    </div>
  );
}

function BackgroundPicker({ prefs, set, marks, here = false, onError }) {
  const input = useRef(null);
  const [busy, setBusy] = useState("");
  async function choose(file) {
    setBusy("putting your photo in…");
    try {
      const ready = await shrinkImage(file, 2200);
      // A sealed file of its own (a media item, lib/media.js): the look keeps only its reference
      // (media:<item>), and both phones open it themselves.
      // (`here`: it's only tried on, and stays on this phone until it's kept: plus/lookGate.jsx.)
      if (here) set({ background: "photo", backgroundUrl: URL.createObjectURL(ready), photo: { ...PHOTO_DEFAULTS }, file: ready });
      else set({ background: "photo", backgroundUrl: await sendWallpaper(ready), photo: { ...PHOTO_DEFAULTS } });
      haptic("success");
    } catch (failure) {
      onError(failure?.message ?? "That photo couldn’t be used.");
    } finally {
      setBusy("");
      if (input.current) input.current.value = "";
    }
  }
  const current = prefs.background === "photo" && prefs.backgroundUrl ? "photo" : (prefs.background ?? "theme");
  const wallpaper = WALLPAPERS[current];
  return (
    <>
      <Shelves
        kind="backgrounds"
        grid="backgrounds"
        label="Background"
        dark
        card={(background) => (
          <button key={background.key} type="button" role="radio" aria-checked={current === background.key} className="look-card look-card--backdrop" data-key={background.key} onClick={() => (haptic("light"), set({ background: background.key }))}>
            <BackdropThumb prefs={prefs} background={background.key} />
            <Caption label={background.label} mark={marks("background", background.key)} fresh={isNew("backgrounds", background.key) && current !== background.key} />
            {current === background.key && <Check />}
          </button>
        )}
        first={
          <button key="photo" type="button" role="radio" aria-checked={current === "photo"} className="look-card look-card--backdrop" data-photo onClick={() => (prefs.backgroundUrl && current !== "photo" ? set({ background: "photo" }) : input.current?.click())} aria-busy={Boolean(busy)}>
            {prefs.backgroundUrl ? (
              <BackdropThumb prefs={prefs} background="photo" />
            ) : (
              <span className="look-card__add" aria-hidden="true">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="5" width="18" height="14" rx="3" />
                  <path d="m4 17 5-5 4 4 2-2 5 4" />
                  <circle cx="15.5" cy="9.5" r="1.5" />
                </svg>
              </span>
            )}
            <Caption label={busy ? "adding…" : prefs.backgroundUrl ? "your photo" : "add a photo"} mark={marks("background", "photo")} />
            {current === "photo" && <Check />}
          </button>
        }
      />
      <input ref={input} type="file" accept="image/*" hidden onChange={(event) => event.target.files?.[0] && choose(event.target.files[0])} />
      {busy && (
        <p className="look-note" role="status">
          {busy}
        </p>
      )}
      {current === "photo" && (
        <PhotoControls
          prefs={prefs}
          set={set}
          busy={Boolean(busy)}
          onChange={() => input.current?.click()}
          onRemove={() => set({ background: "theme", backgroundUrl: null })}
        />
      )}
      {wallpaper && <p className="look-credit">{wallpaper.credit}</p>}
    </>
  );
}

/**
 * The sheet's tabs (#268 fix 3): one row that never wraps; when it's wider than the sheet (375 pt,
 * large text) it scrolls sideways, with a soft fade on whichever edge has more behind it. The
 * chosen tab is brought into view.
 */
function LookTabs({ tab, setTab }) {
  const row = useRef(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  const [pad, setPad] = useState(null);
  const measure = useCallback(() => {
    const el = row.current;
    if (!el) return;
    const start = el.scrollLeft > 1;
    const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setEdges((was) => (was.start === start && was.end === end ? was : { start, end }));
  }, []);
  // #281 A7: when the tabs don't all fit, the next one peeks in, so people know there's more.
  const fit = useCallback(() => {
    const el = row.current;
    if (!el) return;
    const labels = [...el.querySelectorAll("button > span")].map((span) => span.getBoundingClientRect().width);
    const next = tabPadding(labels, el.clientWidth);
    setPad((was) => (was === next ? was : next));
  }, []);
  useEffect(() => {
    fit();
    const el = row.current;
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(fit) : null;
    if (el && observer) observer.observe(el);
    document.fonts?.ready?.then(fit, () => {});
    return () => observer?.disconnect();
  }, [fit]);
  useEffect(() => {
    measure();
    const el = row.current;
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    if (el && observer) observer.observe(el);
    return () => observer?.disconnect();
  }, [measure]);
  // A frame later: on the sheet's first open this runs before its dialog is shown (and laid out), so
  // a sheet opened on its last tab (?look=privacy) kept that tab out of sight (#273).
  useEffect(() => {
    const frame = requestAnimationFrame(() => row.current?.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: "nearest", inline: "nearest" }));
    return () => cancelAnimationFrame(frame);
  }, [tab]);
  return (
    <div
      ref={row}
      className="look-tabs"
      role="tablist"
      aria-label="What to change"
      data-fade-start={edges.start || undefined}
      data-fade-end={edges.end || undefined}
      style={pad === null ? undefined : { "--tab-pad": `${pad}px` }}
      onScroll={measure}
    >
      {TABS.map(([key, label]) => (
        <button key={key} type="button" role="tab" id={`look-tab-${key}`} aria-selected={tab === key} aria-controls="look-panel" onClick={() => setTab(key)}>
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * The chat's look and privacy, each person's own (phase 5b): their theme (or their own colours),
 * background (a pattern or their own photo), bubbles, typing indicator, font and sound in their
 * look item, and the lock on this phone.
 */
export default function ChatLook({ prefs: initial, name, onClose, tab: firstTab = "theme", at = null }) {
  const looked = useChatPrefs();
  const kept = looked.data ?? initial ?? {};
  const [tab, setTab] = useState(() => (TABS.some(([key]) => key === firstTab) ? firstTab : "theme"));
  // A link's &at=<key> (ChatPage): that choice's card, brought into view once the sheet has drawn.
  useEffect(() => {
    if (!at || !/^[a-z0-9-]{1,40}$/.test(at)) return undefined;
    const timer = setTimeout(() => document.querySelector(`.look-card[data-key="${at}"]`)?.scrollIntoView({ block: "center" }), 400);
    return () => clearTimeout(timer);
  }, [at]);
  const [error, setError] = useState("");
  const save = usePrefsSaver(setError);
  // What comes with plus is tried on first (limits on only); everything else is saved as it's tapped.
  const look = useLookGate(kept, async (change, { file, ...options } = {}) => {
    const photo = file ? await sendWallpaper(file).catch((failure) => void setError(failure?.message ?? "That photo couldn’t be used.")) : null;
    if (!file || photo) save(photo ? { ...change, backgroundUrl: photo } : change, options);
  });
  const { worn: prefs, set, marks } = look;
  // The world whose theme was picked just now (theme/list.js worldOf); the line about it goes with the tab.
  const [world, setWorld] = useState(null);
  const pickTheme = (change) => (set(change), setWorld(worldOf(change.theme)));
  useEffect(() => setWorld(null), [tab]);
  useEffect(() => {
    if (!error) return undefined;
    const timer = setTimeout(() => setError(""), 3200);
    return () => clearTimeout(timer);
  }, [error]);
  const preview = (
    <div className="look-top">
      <LivePreview prefs={prefs} name={name} onMovePhoto={tab === "background" ? (change, options) => set({ photo: { ...photoSettings(prefs), ...change } }, options) : null} />
      <LookTabs tab={tab} setTab={setTab} />
    </div>
  );
  return (
    <Sheet title="make it yours ♡" onClose={onClose} className="chat-look-sheet" header={preview}>
      <div id="look-panel" role="tabpanel" aria-labelledby={`look-tab-${tab}`} className="look-panel">
        {tab === "theme" && (
          <>
            <Who ours>change it and it changes for {name} too, right away.</Who>
            <ThemePicker prefs={prefs} set={pickTheme} marks={marks} />
            {prefs.theme === "custom" && <ThemeEditor prefs={prefs} set={set} />}
          </>
        )}
        {tab === "bubbles" && <BubblePicker prefs={prefs} set={set} marks={marks} name={name} />}
        {tab === "background" && (
          <>
            <Who ours>one background for both of you: {name} sees what you pick.</Who>
            <BackgroundPicker prefs={prefs} set={set} marks={marks} here={look.here} onError={setError} />
          </>
        )}
        {tab === "words" && <WordsPicker prefs={prefs} set={set} marks={marks} name={name} />}
        {tab === "privacy" && <LockSettings prefs={prefs} set={set} name={name} faceId={isNativeApp()} />}
      </div>
      {look.bar}
      {tab === "theme" && world && !look.trying && prefs.theme === world && <WearWorld world={world} prefs={prefs} set={set} />}
      {error && (
        <p className="look-toast" role="alert">
          {error}
        </p>
      )}
    </Sheet>
  );
}
