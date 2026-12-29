// Making your partner's shrine: the editor behind the pencil, the designer's only way in (request 445 B1; shrine
// v3; round 2). The shrine itself steps back and stays alive behind the tools: its real parts with the changes laid
// over them (editor/LiveShrine.jsx), under a camera that goes to whatever is being changed. The tools of one part
// stand on the bottom, exactly as tall as they need to be, and under them the six parts, one tap apart, each with a
// small red dot once it holds a change. Tapping a part of the shrine goes to its tools too.
//
// Where the page has its pencil, its names and its speaker, the editor has close, "undo" and save (red once
// something changed). "Undo" puts the part in front back as it was, and "redo" brings the change back, to compare.
// A pull down closes it; with changes it asks once. Changes pile up while they work; save writes them all at once,
// and the shrine shows them at once (lib/shrine.js, optimistic), the partner hearing of them once the session ends.
//
// The keyboard never covers what's written: the tools stand up with it, on its own curve, until the field is right
// above it, and the shrine makes room above them (editor/parts.jsx useKeyboard).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TIME, useGlide } from "../shared/edit/motion.js";
import { useNames } from "../lib/account.js";
import { phoneDay, useSpaceValues } from "../lib/days.js";
import { mediaUrl } from "../lib/media.js";
import { musicStatus } from "../lib/music.js";
import { haptic } from "../lib/native.js";
import { paletteVars } from "../lib/palette.js";
import { BackdropTools } from "./editor/BackdropTools.jsx";
import LiveShrine, { frameGifts, partAt, pinAt } from "./editor/LiveShrine.jsx";
import { PhotoTools, usePhotoHands } from "./editor/PhotoTools.jsx";
import { SongFinder, SongLinker, SongTools } from "./editor/SongTools.jsx";
import Studio from "./editor/Studio.jsx";
import { CaptionTools, NameTools, PinsTools } from "./editor/WordTools.jsx";
import { PARTS, captionLines, minePins, pinsOf, saveDraft, songOf, useDraft } from "./editor/draft.js";
import { GlideContext, Icon, doneTyping, still, useKeyboard } from "./editor/parts.jsx";
import { useMarks, useSaveGate } from "./editor/gate.jsx";
import { saySaved } from "./editor/saved.js";
import { hush, songPlayable } from "./editor/songs.js";
import { PART, usePlayer } from "./editor/usePlayer.js";
import { useDraftPalette } from "./editor/useDraftPalette.js";
import { usePartnerListens } from "../shared/music/listen.js";
import { waysOf } from "../shared/music/ways.js";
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
    return { background: backdrop.key, font: name.font, colour: name.colour, effect: name.effect, nameLine: name.nameLine, story: name.story, storyText: name.storyText, animation: backdrop.air, backdrop: own ? { media: kept?.media ?? backdrop.src, kind: backdrop.kind, src: backdrop.src, stored } : null };
  }, [backdrop, name.font, name.colour, name.effect, name.nameLine, name.story, name.storyText, shrine]);
  const board = useMemo(() => pinsOf(shrine, pins, part === "pins"), [shrine, pins, part === "pins"]); // eslint-disable-line react-hooks/exhaustive-deps
  const now = useMemo(() => songOf(shrine, song), [shrine, song]);
  const songs = useMemo(() => (now ? [now] : []), [now]);
  const gifts = useMemo(() => frameGifts(shrine.ledge), [shrine]);
  // (On a new, still empty line the one before it stays.)
  const line = [...caption.lines.slice(0, caption.at + 1).reverse(), ...caption.lines].find((l) => l.trim())?.trim() ?? null;
  // Anywhere but at the caption it shows the one the page shows today.
  const words = part === "caption" ? line : caption.lines.filter((l) => l.trim()).map((l) => l.trim()).join("\n") || null;
  return { name: name.name.trim() || partner, hero, look, words, pins: board, wishes: shrine.wishes, songs, song: now, gifts, ledge: shrine.ledge };
}

const NONE = Object.freeze({ open: true });
const OUT_MS = 150; // the old tools are gone by then

/** Which tools are leaving under the ones in front, for a moment. */
function useLeaving(now) {
  const [seen, setSeen] = useState({ now, was: null });
  if (seen.now !== now) setSeen({ now, was: still() ? null : seen.now });
  useEffect(() => {
    if (!seen.was) return undefined;
    const timer = setTimeout(() => setSeen((s) => ({ ...s, was: null })), OUT_MS);
    return () => clearTimeout(timer);
  }, [seen]);
  return seen.now === now ? seen.was : seen.now;
}

/** The editor's inside: the live shrine, one part's tools, the six parts (rendered alone by the tests). */
export function DecoratePanel({ tab, setTab, shrine, name: partner, state, shell = NONE }) {
  const own = useDraft(shrine);
  const d = state ?? own;
  const { draft } = d;
  const [part, setPart] = useState(PARTS.includes(tab) ? tab : "photo");
  const [searching, setSearching] = useState(false);
  const [linking, setLinking] = useState(false);
  // The tools in front: a part's, or, for the song, finding one, or its links in the other services.
  const front = part !== "song" ? part : searching ? "find" : linking ? "links" : part;
  const was = useLeaving(front);
  // (The first ones come up on their card, whole; only later ones arrive piece by piece.)
  const [opened] = useState(front);
  const turned = useRef(false);
  turned.current ||= front !== opened;
  const [status, setStatus] = useState(null);
  const view = useView({ shrine: d.shrine, draft, partner, part });
  const { palette, tone } = useDraftPalette(view);
  const names = useNames();
  const days = daysSince(useSpaceValues({ enabled: true }).data?.together?.since);
  const player = usePlayer();
  const glass = useRef(null);
  const ownTools = useRef(null);
  const ownLive = useRef(null);
  const tools = shell.tools ?? ownTools;
  const live = shell.live ?? ownLive;
  const [nameSide, setNameSide] = useState("font"); // which of the name's looks is being chosen
  const card = useRef(null);
  const img = useRef(null);
  const picker = useRef(null);
  const camera = useRef({ x: 0, y: 0, s: 1 });
  const keyboard = useKeyboard(tools, `${front}:${draft.caption.at}:${draft.pins.at}:${draft.pins.on}`);
  const typed = useRef(false); // from the first time the keyboard came: the tools move on its curve
  typed.current ||= keyboard.up;
  const glide = useGlide(card, { rows: ".kit:not([data-leaving]) > *" });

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
    setLinking(false);
    // No song yet: straight to finding one.
    setSearching(next === "song" && songless);
  };

  usePhotoHands({
    glass,
    img,
    crop: draft.photo.crop,
    enabled: part === "photo" && Boolean(view.hero.src),
    scale: () => camera.current.s,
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
  const bare = !view.hero.src && !view.words && !view.pins.some((pin) => !pin.ghost) && !song && !view.ledge.candles.length && !view.ledge.offerings.length;
  const round = part === "song" && player.key === PART && !player.loading ? player.round : null;
  // (The card says how the one it's for will hear it.)
  const listens = usePartnerListens();
  const record = useMemo(() => ({ kind: !song ? null : songPlayable(song) ? "loop" : "link", playing: Boolean(round), muted: false, held: !round, round, ways: waysOf(song, { listens }) }), [song, round, listens]);
  const focus = useMemo(() => (part === "pins" ? { id: draft.pins.on, line: draft.pins.at } : null), [part, draft.pins.on, draft.pins.at]);
  const onCamera = useCallback((at) => (camera.current = at), []);
  const marks = useMarks(d.start);
  const tool = (key) => {
    const common = { marks, shrine: d.shrine, name: view.name, partner, typing: keyboard.up && front === key, draft: draft[key], set: (change, looking) => d.set(key, change, looking) };
    if (key === "photo") return <PhotoTools {...common} pickerRef={picker} />;
    if (key === "name") return <NameTools {...common} side={nameSide} setSide={setNameSide} days={days} />;
    if (key === "caption") return <CaptionTools {...common} />;
    if (key === "pins") return <PinsTools {...common} />;
    if (key === "backdrop") return <BackdropTools {...common} />;
    if (key === "song") return <SongTools {...common} song={song} status={status} onSearch={() => setSearching(true)} onLinks={() => setLinking(true)} resting={front !== key} />;
    if (key === "links") return <SongLinker {...common} draft={draft.song} song={song} set={(change) => d.set("song", change)} onClose={() => setLinking(false)} />;
    return <SongFinder {...common} song={song} status={status} setStatus={setStatus} set={(change) => d.set("song", change)} onClose={() => setSearching(false)} onChosen={() => setLinking(true)} />;
  };
  return (
    <div className="shrine-studio" data-part={part} data-front={front} data-typing={keyboard.up || undefined} data-keys={typed.current || undefined} data-pal={palette ? true : undefined} style={{ "--lift": `${keyboard.lift}px`, ...(palette ? paletteVars(palette) : {}) }}>
      <div ref={glass} className="studio__glass" data-sheet-no-drag={(part === "photo" && Boolean(view.hero.src)) || undefined} onClick={onGlass}>
        <LiveShrine ref={live} view={view} part={part} open={shell.open} home={shell.home} topOf={shell.topOf} lift={keyboard.lift} days={days} by={bare ? null : (names.myName ?? "you")} tools={tools} imgRef={img} nameSide={nameSide} focus={focus} player={record} palette={palette} tone={tone} onCamera={onCamera} />
      </div>
      <div ref={tools} className="studio__tools" data-rides-keyboard>
        <div ref={card} className="studio__card">
          <div className="studio__grab" aria-hidden="true" />
          <GlideContext.Provider value={glide}>
            {[front, was].filter(Boolean).map((key) => (
              <section key={key} className="kit" data-tool={key} data-leaving={key !== front || undefined} data-first={!turned.current || undefined} inert={key !== front} aria-label={{ find: "find a song", links: "the song in other services" }[key] ?? key}>
                {tool(key)}
              </section>
            ))}
          </GlideContext.Provider>
        </div>
        <div className="studio__parts" role="tablist" aria-label="parts of the shrine">
          <i className="studio__here" style={{ transform: `translate3d(${PARTS.indexOf(part) * 100}%, 0, 0)` }} aria-hidden="true" />
          {PARTS.map((key) => (
            <button key={key} type="button" role="tab" aria-selected={part === key} aria-label={d.changed[key] ? `${key}, changed` : key} onClick={() => go(key)}>
              <span className="studio__mark">
                <Icon name={key} />
                <i className="studio__dot" data-on={d.changed[key] || undefined} aria-hidden="true" />
              </span>
              <span>{key}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// What was changed and neither saved nor thrown away (a notification opened another page, say): it's there
// again the next time the pencil is tapped, while the app runs.
let waiting = null;

/** "undo", "redo" or nothing: what leaves stays a moment, for its way out. */
function Middle({ show, children }) {
  const [kept, setKept] = useState(null);
  const last = useRef(null);
  if (show) last.current = children;
  useEffect(() => {
    if (show) return void setKept(null);
    if (!last.current) return undefined;
    setKept(last.current);
    last.current = null;
    const timer = setTimeout(() => setKept(null), TIME.out);
    return () => clearTimeout(timer);
  }, [show]);
  return show ? children : kept && <div className="studio__middle-out" inert>{kept}</div>;
}

/** The editor, open at `tab`. `shrine` is the partner's (the one this phone makes). */
export default function Decorate({ tab, setTab, shrine, name: partner, actions, onClose }) {
  const state = useDraft(shrine, waiting);
  const [back] = useState(Boolean(waiting));
  const [part, setPart] = useState(PARTS.includes(tab) ? tab : "photo");
  const done = useRef(false);
  const latest = useRef(state);
  latest.current = state;
  const before = useSaveGate(state, state.draft.name.name.trim() || partner);
  useEffect(() => {
    waiting = null;
    return () => {
      if (!done.current && latest.current.dirty) waiting = latest.current.draft;
    };
  }, []);
  const changed = state.changed[part];
  const again = !changed && Boolean(state.aside[part]);
  const hint = !back && part === "photo" && Boolean(state.draft.photo.src) && !state.draft.photo.down;
  return (
    <Studio
      title={`${state.draft.name.name.trim() || partner}’s shrine`}
      dirty={state.dirty}
      before={before}
      onClose={() => {
        done.current = true;
        hush();
      }}
      onGone={onClose}
      onSave={() => {
        saveDraft({ shrine: state.shrine, draft: state.draft, changed: state.changed, actions });
        saySaved();
        return changed ? part : null;
      }}
      middle={
        <Middle show={changed || again || back || hint}>
          {changed || again ? (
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
          ) : hint ? (
            <p key={state.draft.photo.src} className="studio__hint" aria-hidden="true">
              drag and pinch to place it
            </p>
          ) : (
            <span className="studio-back" role="status">
              as you left it
            </span>
          )}
        </Middle>
      }
    >
      {(shell) => (
        <DecoratePanel
          tab={part}
          setTab={(next) => {
            setPart(next);
            setTab?.(next);
          }}
          shrine={shrine}
          name={partner}
          state={state}
          shell={shell}
        />
      )}
    </Studio>
  );
}
