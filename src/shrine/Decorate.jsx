// Making your partner's shrine: the editor behind the pencil, the designer's only way in (request 445 B1; shrine
// v3). One sheet, and in it the shrine itself, live: its real parts with the changes laid over them
// (editor/LiveShrine.jsx), under a camera that goes to whatever is being changed. Below it the tools of one
// part, and at the bottom the six parts, one tap apart, each with a small red dot once it holds a change.
// Tapping a part of the live shrine goes to its tools too.
//
// The title stands at the start, save at the end (grey until something changed), "undo" beside it puts the
// part in front back as it was (and "redo" brings the change back, to compare). A swipe down closes the
// sheet; with changes it asks once. Changes pile up while they work; save writes them all at once, and the
// shrine shows them at once (lib/shrine.js, optimistic), the partner hearing of them once the session ends.
//
// The keyboard never covers what's written or what it changes: a field stands right above the keyboard's
// place, the tools under it lie in that place, so nothing moves when it comes (editor/parts.jsx useKeyboard).
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { EditSheet } from "../shared/edit/EditPencil.jsx";
import { useNames } from "../lib/account.js";
import { phoneDay, useSpaceValues } from "../lib/days.js";
import { mediaUrl } from "../lib/media.js";
import { musicStatus } from "../lib/music.js";
import { haptic } from "../lib/native.js";
import { paletteVars } from "../lib/palette.js";
import { BackdropTools } from "./editor/BackdropTools.jsx";
import LiveShrine, { frameGifts, partAt, pinAt } from "./editor/LiveShrine.jsx";
import { PhotoTools, usePhotoHands } from "./editor/PhotoTools.jsx";
import SongSearch from "./editor/SongSearch.jsx";
import { PART, SongTools, usePlayer } from "./editor/SongTools.jsx";
import { CaptionTools, NameTools, PinsTools } from "./editor/WordTools.jsx";
import { PARTS, captionLines, minePins, pinsOf, saveDraft, songOf, useDraft } from "./editor/draft.js";
import { Icon, doneTyping, still, useKeyboard } from "./editor/parts.jsx";
import { saySaved } from "./editor/saved.js";
import { hush, songPlayable } from "./editor/songs.js";
import { useDraftPalette } from "./editor/useDraftPalette.js";
import "./editor/editor.css";

export { PIN_KINDS } from "./editor/draft.js";
export const TABS = PARTS.map((part) => [part, part]);
/** The caption's words as one text: its lines, with an older caption's place and date folded in. */
export const captionText = (bio) => captionLines(bio).join("\n");

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const daysSince = (since, today = phoneDay()) => (typeof since === "string" && DAY.test(since) && since <= today ? Math.round((Date.parse(`${today}T12:00:00Z`) - Date.parse(`${since}T12:00:00Z`)) / 86_400_000) + 1 : null);

/** The draft laid over the shrine: what the live one shows. */
function useView({ shrine, draft, partner, part }) {
  const { photo, name, caption, pins, song, backdrop } = draft;
  const hero = useMemo(() => {
    const src = photo.down ? null : photo.src;
    return { src, stored: src && !photo.file && shrine.hero ? { key: shrine.hero.photo, src } : null, frame: photo.frame, crop: photo.crop };
  }, [photo, shrine]);
  const look = useMemo(() => {
    const own = backdrop.key === "custom" && backdrop.src;
    const kept = own && !backdrop.file ? shrine.look.backdrop : null;
    const stored = kept?.kind === "photo" ? { key: kept.media, src: mediaUrl(kept.media, "full") } : null;
    return { background: backdrop.key, font: name.font, colour: name.colour, backdrop: own ? { media: kept?.media ?? backdrop.src, kind: backdrop.kind, src: backdrop.src, stored } : null };
  }, [backdrop, name.font, name.colour, shrine]);
  const board = useMemo(() => pinsOf(shrine, pins, part === "pins"), [shrine, pins, part === "pins"]); // eslint-disable-line react-hooks/exhaustive-deps
  const now = useMemo(() => songOf(shrine, song), [shrine, song]);
  const songs = useMemo(() => (now ? [now] : []), [now]);
  const gifts = useMemo(() => frameGifts(shrine.ledge), [shrine]);
  const line = caption.lines[caption.at]?.trim() || caption.lines.find((l) => l.trim())?.trim() || null;
  return { name: name.name.trim() || partner, hero, look, line, pins: board, wishes: shrine.wishes, songs, song: now, gifts, ledge: shrine.ledge };
}

/** The card the tools stand on glides to its new height when another part's tools come (a transform, no layout). */
function useGlide(card, part) {
  const tall = useRef(0);
  useLayoutEffect(() => {
    const node = card.current;
    if (!node) return;
    const by = node.offsetHeight - tall.current;
    if (tall.current && by && !still()) node.animate?.([{ transform: `translate3d(0, ${by}px, 0)` }, { transform: "none" }], { duration: 340, easing: "cubic-bezier(.3, .9, .3, 1)" });
    tall.current = node.offsetHeight;
  }, [part]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** The editor's inside: the live shrine, one part's tools, the six parts (rendered alone by the tests). */
export function DecoratePanel({ tab, setTab, shrine, name: partner, state }) {
  const own = useDraft(shrine);
  const d = state ?? own;
  const { draft } = d;
  const [part, setPart] = useState(PARTS.includes(tab) ? tab : "photo");
  const [searching, setSearching] = useState(false);
  const [status, setStatus] = useState(null);
  const [touched, setTouched] = useState(false); // they've moved the photo: the hint has done its work
  const view = useView({ shrine: d.shrine, draft, partner, part });
  const { palette, tone } = useDraftPalette(view);
  const names = useNames();
  const days = daysSince(useSpaceValues({ enabled: true }).data?.together?.since);
  const keyboard = useKeyboard();
  const player = usePlayer();
  const glass = useRef(null);
  const tools = useRef(null);
  const card = useRef(null);
  const img = useRef(null);
  const picker = useRef(null);
  const camera = useRef({ x: 0, y: 0, s: 1 });
  useGlide(card, part);

  const songless = !view.song && !draft.song.off;
  useEffect(() => {
    musicStatus().then(setStatus);
    if (part === "song" && songless) setSearching(true);
    return () => hush();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (next) => {
    if (next === part) return;
    doneTyping();
    haptic("selection");
    setPart(next);
    setTab?.(next);
    // No song yet: straight to finding one.
    if (next === "song" && songless) setSearching(true);
  };

  usePhotoHands({
    glass,
    img,
    crop: draft.photo.crop,
    enabled: part === "photo" && Boolean(view.hero.src),
    scale: () => camera.current.s,
    onStart: () => setTouched(true),
    onCrop: (crop) => d.set("photo", { crop }),
  });
  /** A tap on the live shrine: away with the keyboard first, else to the part that was tapped. */
  const onGlass = (event) => {
    if (doneTyping()) return;
    const { clientX: x, clientY: y } = event;
    const at = partAt(glass.current, x, y);
    if (!at) return;
    if (at === "pins") {
      const id = pinAt(glass.current, x, y);
      if (id && id !== draft.pins.on && (minePins(d.shrine).some((p) => p.id === id) || draft.pins.adds.some((a) => a.id === id))) d.set("pins", { on: id, at: 0 });
    }
    if (at === "photo" && part === "photo" && !view.hero.src) picker.current?.click();
    go(at);
  };

  const { song } = view;
  // ("by you" comes with the first thing on it, as on the page.)
  const bare = !view.hero.src && !view.line && !view.pins.some((pin) => !pin.ghost) && !song && !view.ledge.candles.length && !view.ledge.offerings.length;
  const round = part === "song" && player.key === PART && !player.loading ? player.round : null;
  const record = useMemo(() => ({ kind: !song ? null : songPlayable(song) ? "loop" : "link", playing: Boolean(round), muted: false, held: !round, round }), [song, round]);
  const focus = useMemo(() => (part === "pins" ? { id: draft.pins.on, line: draft.pins.at } : null), [part, draft.pins.on, draft.pins.at]);
  const onCamera = useCallback((at) => (camera.current = at), []);
  const set = (change) => d.set(part, change);
  const common = { shrine: d.shrine, name: view.name, partner, typing: keyboard.up, draft: draft[part], set };
  return (
    <div className="studio" data-part={part} data-typing={keyboard.up || undefined} data-pal={palette ? true : undefined} style={{ "--kb-room": `${keyboard.height}px`, ...(palette ? paletteVars(palette) : {}) }}>
      <div ref={glass} className="studio__glass" data-sheet-no-drag={(part === "photo" && Boolean(view.hero.src)) || undefined} onClick={onGlass}>
        <LiveShrine view={view} part={part} days={days} by={bare ? null : (names.myName ?? "you")} tools={tools} imgRef={img} focus={focus} player={record} palette={palette} tone={tone} onCamera={onCamera} />
        {part === "photo" && view.hero.src && (
          <p key={view.hero.src} className="studio__hint" data-gone={touched || undefined} aria-hidden="true">
            drag to place it, pinch to zoom
          </p>
        )}
      </div>
      <div ref={tools} className="studio__tools">
        <div ref={card} className="studio__card">
          <section key={part} className="tool" data-tool={part} aria-label={part}>
            {part === "photo" && <PhotoTools {...common} pickerRef={picker} />}
            {part === "name" && <NameTools {...common} />}
            {part === "caption" && <CaptionTools {...common} />}
            {part === "pins" && <PinsTools {...common} />}
            {part === "song" && <SongTools {...common} song={song} status={status} onSearch={() => setSearching(true)} resting={searching} />}
            {part === "backdrop" && <BackdropTools {...common} />}
          </section>
        </div>
        <div className="studio__parts" role="tablist" aria-label="parts of the shrine">
          {PARTS.map((key) => (
            <button key={key} type="button" role="tab" aria-selected={part === key} aria-label={d.changed[key] ? `${key}, changed` : key} onClick={() => go(key)}>
              <Icon name={key} />
              <span>{key}</span>
              {d.changed[key] && <i className="studio__dot" aria-hidden="true" />}
            </button>
          ))}
        </div>
      </div>
      <SongSearch
        open={searching}
        name={view.name}
        songs={d.shrine.songs.filter((s) => s.mine)}
        current={song}
        status={status}
        setStatus={setStatus}
        onClose={() => setSearching(false)}
        onPick={(picked, older) => {
          setSearching(false);
          // The one that's there already: nothing to change.
          if (older && older.id === d.shrine.songs.find((s) => s.mine)?.id) return d.set("song", { add: null, from: null, clip: null, off: false });
          const { url, title, artist, cover, preview, catalogId, duration } = picked;
          const add = { url, title, artist, cover, preview, ...(catalogId ? { catalogId } : {}), ...(duration ? { duration } : {}) };
          d.set("song", { add, from: older?.id ?? null, clip: older?.clip ?? null, off: false });
        }}
      />
    </div>
  );
}

// What was changed and neither saved nor thrown away (a notification opened another page, say): it's there
// again the next time the pencil is tapped, while the app runs.
let waiting = null;

/** The editor, open at `tab`. `shrine` is the partner's (the one this phone makes). */
export default function Decorate({ tab, setTab, shrine, name: partner, actions, onClose }) {
  const state = useDraft(shrine, waiting);
  const [back] = useState(Boolean(waiting));
  const [open, setOpen] = useState(true);
  const [part, setPart] = useState(PARTS.includes(tab) ? tab : "photo");
  const done = useRef(false);
  const latest = useRef(state);
  latest.current = state;
  useEffect(() => {
    waiting = null;
    return () => {
      if (!done.current && latest.current.dirty) waiting = latest.current.draft;
    };
  }, []);
  const changed = state.changed[part];
  const again = !changed && state.aside[part];
  const leave = () => {
    done.current = true;
    hush();
    setOpen(false);
    // The sheet slides away first, then the page has itself back.
    setTimeout(() => onClose?.(), still() ? 130 : 260);
  };
  return (
    <EditSheet
      open={open}
      title={`${state.draft.name.name.trim() || partner}’s shrine`}
      variant="us"
      titleStart
      fill
      saveLabel="save"
      dirty={state.dirty}
      saveDisabled={!state.dirty}
      onClose={leave}
      onSave={() => {
        doneTyping();
        saveDraft({ shrine: state.shrine, draft: state.draft, changed: state.changed, actions });
        haptic("success");
        saySaved();
        return Promise.resolve();
      }}
      beside={
        changed || again ? (
          <button
            type="button"
            className="studio-undo"
            aria-label={changed ? `Put the ${part} back as it was` : `Bring back the ${part} you changed`}
            onClick={() => {
              haptic("light");
              if (changed) state.back(part);
              else state.again(part);
            }}
          >
            <Icon name={changed ? "undo" : "redo"} />
            {changed ? "undo" : "redo"}
          </button>
        ) : back ? (
          <span className="studio-back" role="status">
            as you left it
          </span>
        ) : null
      }
    >
      <DecoratePanel
        tab={part}
        setTab={(next) => {
          setPart(next);
          setTab?.(next);
        }}
        shrine={shrine}
        name={partner}
        state={state}
      />
    </EditSheet>
  );
}
