// The message island (round 2): something from the partner arrives while this person is anywhere in
// the app but the chat. Their photo drops in at the top, a slip of paper unrolls from behind it with
// their words, and a tap goes there. It folds up again by itself, or is flicked away. What arrives,
// and when it may show, is src/lib/incoming.js; this only draws it.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { dismiss, useIncoming } from "../lib/incoming.js";
import { useChatPrefs } from "../lib/chatLook.js";
import { haptic } from "../lib/native.js";
import { useOurEmoji } from "../lib/emoji.js";
import { useCard, usePartnerCard } from "../lib/account.js";
import { RingAround, openRing } from "../world/me/us/rings/Ring.jsx";
import NameTag from "../world/me/us/rings/NameTag.jsx";
import { emojiParts } from "../../shared/emoji.js";
import { playChatSound } from "../world/chat/theme/sounds.js";
import "./MessageIsland.css";

const STAYS_MS = 5200;
const OUT_MS = 320;

// What it is, on the photo's corner: small marks in one line weight.
const MARKS = {
  heart: <path className="island__fill" d="M8 13S2.5 9.6 2.5 6.1A2.8 2.8 0 0 1 8 5a2.8 2.8 0 0 1 5.5 1.1C13.5 9.6 8 13 8 13Z" />,
  drawing: <path d="m3.5 12.5.6-2.7 6-6a1.4 1.4 0 0 1 2.1 2.1l-6 6-2.7.6Z" />,
  mail: <path d="M2.8 4.6h10.4v7H2.8zM3 5l5 3.8L13 5" />,
  shrine: <path d="M4.2 12.6V7.4a3.8 3.8 0 0 1 7.6 0v5.2M3 12.6h10" />,
  play: <path d="M6 4.2v7.6l6-3.8z" />,
};
const markOf = (kind) => (kind === "drawing" ? "drawing" : ["note", "letter", "jar", "opened"].includes(kind) ? "mail" : /^shrine/.test(kind ?? "") ? "shrine" : kind === "duo" ? "play" : "heart");

/** The first letter of a name, for a partner without a photo. */
const initialOf = (name) => Array.from(String(name ?? "").trim())[0]?.toLocaleLowerCase() ?? "♡";

/** The line, with the couple's own emoji drawn where it names them (it comes as the notification's words: `:nap:`). */
function Words({ text }) {
  const { list, byId } = useOurEmoji({ enabled: String(text).includes(":") });
  const parts = emojiParts(text, Object.fromEntries(list.map((emoji) => [emoji.name, emoji.id])), byId);
  return parts.map((part, i) => (typeof part === "string" ? part : <img key={i} className="island__emoji" src={byId.get(part.id).url} alt={`:${part.name}:`} draggable="false" decoding="sync" />));
}

export default function MessageIsland({ hidden = false }) {
  const item = useIncoming();
  const navigate = useNavigate();
  const sound = useChatPrefs().data?.sound ?? "default";
  const card = usePartnerCard().data ?? null;
  // (This is on every page from the start: the two rings are fetched here, so every page opens with them on.)
  const own = useCard()?.ring;
  useEffect(() => void [card?.ring, own].forEach(openRing), [card?.ring, own]);
  const [shown, setShown] = useState(null);
  const [leaving, setLeaving] = useState(null); // "up" (flicked, timed out) | "go" (tapped)
  const root = useRef(null);
  const timer = useRef(0);
  const drag = useRef(null);
  const held = useRef(false);

  const leave = useCallback(
    (how = "up") => {
      clearTimeout(timer.current);
      setLeaving((now) => now ?? how);
    },
    [],
  );
  const wait = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => !held.current && leave(), STAYS_MS);
  }, [leave]);

  // Something new: shown at once, also over one that's still there (its words change places).
  useEffect(() => {
    if (!item) return;
    if (hidden) {
      dismiss(item.id);
      return;
    }
    setShown(item);
    setLeaving(null);
    haptic("light");
    playChatSound(sound);
    wait();
  }, [item?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (hidden) leave();
  }, [hidden, leave]);
  useEffect(() => {
    if (!leaving) return undefined;
    const gone = setTimeout(() => {
      setShown((now) => {
        if (now) dismiss(now.id);
        return null;
      });
      setLeaving(null);
    }, OUT_MS);
    return () => clearTimeout(gone);
  }, [leaving]);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Where the photo starts: the middle of the island, whatever its width.
  const there = Boolean(shown);
  useLayoutEffect(() => {
    const node = root.current;
    if (node) node.style.setProperty("--half", `${Math.round(node.offsetWidth / 2 - 34)}px`);
  }, [there]);

  if (!shown) return null;
  const mark = markOf(shown.kind);
  // Locked notifications: whose it is and what it says stay hidden here too.
  const name = shown.name ?? shown.title ?? "ilov3u";

  // Whose it is, as they wear it: only when it does say who (not on a locked phone).
  const theirs = shown.name && shown.name === card?.name ? card : null;

  const pull = (y) => root.current?.style.setProperty("--pull", `${y}px`);
  const down = (event) => {
    held.current = true;
    drag.current = { y: event.clientY, at: event.timeStamp, moved: 0, speed: 0 };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    root.current?.setAttribute("data-held", "");
  };
  const move = (event) => {
    const from = drag.current;
    if (!from) return;
    const y = event.clientY - from.y;
    from.speed = (y - from.moved) / Math.max(1, event.timeStamp - from.at);
    from.at = event.timeStamp;
    from.moved = y;
    pull(y < 0 ? y : Math.sqrt(y) * 1.6); // down it only stretches a little
  };
  const up = () => {
    const from = drag.current;
    held.current = false;
    drag.current = null;
    root.current?.removeAttribute("data-held");
    if (!from) return;
    if (from.moved < -26 || (from.moved < -6 && from.speed < -0.35)) return leave();
    pull(0);
    wait();
  };
  const go = () => {
    if (leaving) return;
    haptic("light");
    leave("go");
    navigate(shown.navigate ?? "/world/chat");
  };

  return (
    <div ref={root} className="island" data-leaving={leaving ?? undefined} data-mark={mark}>
      <button
        type="button"
        className="island__button"
        aria-label={`${name}: ${shown.text}. open it`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClick={go}
      >
        <span className="island__paper" aria-hidden="true" />
        <span className="island__photo" aria-hidden="true">
          <RingAround ring={theirs?.ring} size={48}>
            {shown.picture ? <img src={shown.picture} alt="" draggable="false" /> : <span className="island__initial">{initialOf(shown.name)}</span>}
          </RingAround>
          <span className="island__mark">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              {MARKS[mark]}
            </svg>
          </span>
        </span>
        {/* Keyed by what arrived: the new words rise as the old ones have gone. */}
        <span className="island__words" key={shown.id}>
          <span className="island__name">
            <b>{theirs?.nameLook ? <NameTag name={name} look={theirs.nameLook} size={20} width={190} quiet /> : name}</b>
            {shown.count > 1 && <i className="island__count">{shown.count > 9 ? "9+" : shown.count} new</i>}
          </span>
          <span className="island__text">
            <Words text={shown.text} />
          </span>
        </span>
        {shown.thumb && <img className="island__thumb" key={shown.thumb} src={shown.thumb} alt="" draggable="false" />}
      </button>
    </div>
  );
}
