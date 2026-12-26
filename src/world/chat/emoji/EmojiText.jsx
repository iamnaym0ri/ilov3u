// The couple's own emoji where they're used (request 409): among the letters, big when a message is only one to three of
// them, in a quote, on a reaction. They sit in a line exactly as the iPhone's own do. Until its picture is here one keeps
// its place, so no line ever moves; one that's gone reads as its words, `:name:` (a reaction as a little ✧). A tap on one
// in a message says what it's called and who made it (EmojiCard.jsx).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EMOJI_BIG_MAX, emojiParts, reactionEmojiId } from "../../../../shared/emoji.js";
import { useOurEmoji } from "../../../lib/emoji.js";
import EmojiCard from "./EmojiCard.jsx";
import "./emoji.css";

const NONE = { list: [], byId: new Map(), byName: new Map(), loading: false };
const OursContext = createContext(NONE);
const ShowContext = createContext(null);
const LookContext = createContext({});

// Their pictures, opened once and kept open, so a message that comes into view has them with its letters.
const open = new Map();
function keepOpen(list) {
  for (const { id, url } of list) {
    if (!url || open.has(id)) continue;
    const img = new Image();
    open.set(id, img);
    img.onerror = () => open.delete(id);
    img.src = url;
    img.decode?.().catch(() => {});
  }
}

/** The space's emoji for everything inside the chat (read once, here). */
export function OurEmojiProvider({ children, enabled = true }) {
  const ours = useOurEmoji({ enabled });
  useEffect(() => keepOpen(ours.list), [ours.list]);
  return <OursContext.Provider value={ours}>{children}</OursContext.Provider>;
}
export const useOurs = () => useContext(OursContext);

/** The chat's look (its theme's attributes) for what lies over the chat, and the card a tapped emoji opens. */
export function EmojiStage({ look, locked, children }) {
  const [shown, setShown] = useState(null); // { id, from }
  const ours = useOurs();
  const show = useCallback((id, from) => setShown({ id, from }), []);
  const value = useMemo(() => ({ ...look, ...(locked ? { "data-locked": "" } : {}) }), [look, locked]);
  const emoji = shown && ours.byId.get(shown.id);
  return (
    <LookContext.Provider value={value}>
      <ShowContext.Provider value={show}>
        {children}
        {emoji && (
          <Layer>
            <EmojiCard key={shown.id} emoji={emoji} from={shown.from} onClose={() => setShown(null)} />
          </Layer>
        )}
      </ShowContext.Provider>
    </LookContext.Provider>
  );
}

/** Something over the chat (and the tab bar), in the chat's look. */
export function Layer({ className = "", children }) {
  const look = useContext(LookContext);
  return createPortal(
    <div className={`chat chat--layer ${className}`} {...look}>
      {children}
    </div>,
    document.body,
  );
}

const TRIES = 4;
/** `emoji` null while the space's own are still being read: its place is kept. */
export function EmojiImg({ emoji, name, className = "cemoji", onTap }) {
  const [tried, setTried] = useState(0);
  const again = useRef(0);
  useEffect(() => () => clearTimeout(again.current), []);
  if (!emoji) return <i className={className} aria-label={`:${name}:`} role="img" />;
  if (tried >= TRIES) return `:${name}:`;
  return (
    <img
      key={tried}
      className={className}
      src={emoji.url}
      alt={`:${name}:`}
      draggable="false"
      decoding="sync"
      data-own={onTap ? "" : undefined}
      onClick={onTap}
      // Not on this phone yet: asked again in a moment, its place kept meanwhile.
      onError={(event) => {
        event.currentTarget.style.visibility = "hidden";
        clearTimeout(again.current);
        again.current = setTimeout(() => setTried((n) => n + 1), 900 * (tried + 1));
      }}
    />
  );
}

/** The ids whose place can be kept while the space's emoji are still being read: all a message means. */
const knownNow = (ours, map) => (ours.loading && map ? new Map(Object.values(map).map((id) => [id, null])) : ours.byId);

/** A message's words with the emoji it means drawn in. `tap`: touching one opens its card. */
export function EmojiText({ text, map, tap = false }) {
  const ours = useOurs();
  const show = useContext(ShowContext);
  const parts = emojiParts(text, map, knownNow(ours, map));
  if (parts.length === 1 && typeof parts[0] === "string") return parts[0];
  return parts.map((part, i) => {
    if (typeof part === "string") return part;
    const emoji = ours.byId.get(part.id) ?? null;
    const open =
      tap && emoji && show
        ? (event) => {
            // Under a spoiler's dust the tap is the spoiler's.
            if (event.currentTarget.closest('.spoiler:not([data-phase="shown"])')) return;
            event.stopPropagation();
            show(part.id, event.currentTarget);
          }
        : undefined;
    return <EmojiImg key={i} emoji={emoji} name={part.name} onTap={open} />;
  });
}

const PLAIN = /^(?:\p{Extended_Pictographic}|\p{Emoji_Component}|‍|️|\s)*$/u;
const countOf = (words) => {
  const value = words.replace(/\s/g, "");
  if (!value) return 0;
  if (/[\d#*]/.test(value)) return Infinity; // digits count as emoji parts
  return typeof Intl !== "undefined" && Intl.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(value)].length : [...value].length;
};
/** Whether a message is only one to three emoji, at least one of the space's (they show big, as the iPhone's own do). */
export function useBigEmoji(text, map) {
  const ours = useOurs();
  if (!map || !text) return false;
  let count = 0;
  let own = false;
  for (const part of emojiParts(text, map, knownNow(ours, map))) {
    if (typeof part === "string") {
      if (!PLAIN.test(part)) return false;
      count += countOf(part);
    } else {
      own = true;
      count += 1;
    }
  }
  return own && count <= EMOJI_BIG_MAX;
}

/** A reaction as it shows: one of ours as its picture, any other as it is. */
export function ReactionGlyph({ reaction }) {
  const ours = useOurs();
  const id = reactionEmojiId(reaction);
  if (!id) return reaction;
  const emoji = ours.byId.get(id) ?? null;
  return emoji || ours.loading ? <EmojiImg emoji={emoji} name={emoji?.name ?? "…"} className="cemoji cemoji--reaction" /> : <i className="cemoji-gone">✧</i>;
}

/** A reaction's words, for VoiceOver and the reactions label. */
export function useReactionWords() {
  const ours = useOurs();
  return (reaction) => {
    const id = reactionEmojiId(reaction);
    if (!id) return reaction;
    const emoji = ours.byId.get(id);
    return emoji ? `:${emoji.name}:` : "✧";
  };
}
