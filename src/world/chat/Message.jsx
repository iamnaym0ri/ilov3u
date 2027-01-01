// One message in the chat: its bubble, photos, GIF or voice note, the Discord-like quote
// above a reply, reactions, "edited", and how it's sent and seen. Hold it for the menu; swipe it to
// the right to reply (it follows the finger, ticks once at the point where letting go replies, and
// springs back); double-tap it for a red heart, again to take it back (like
// Instagram). Its time waits just off the right edge for when the chat is slid left (ChatPage.jsx).
import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { haptic } from "../../lib/native.js";
import { mediaItems } from "../../lib/chat.js";
import { snippetOf, tapOf } from "./snippet.js";
import { Going, isGoing } from "./Going.jsx";
import { Album, GifMedia, QuoteThumb, StickerMedia } from "./media.jsx";
import { SpoilerWords, useSpoiler } from "./spoiler.jsx";
import { ChatIcon, VoiceNote } from "./parts.jsx";
import { SongCard } from "./SongCard.jsx";
import SignalCard from "./SignalCard.jsx";
import { timeOf } from "./when.js";
import { EmojiText, ReactionGlyph, useBigEmoji, useReactionWords } from "./emoji/EmojiText.jsx";

const HOLD_MS = 420;
// iOS starts its back gesture this close to the left edge; a swipe that begins here is left to it.
const EDGE_PX = 28;
const SWIPE_MAX = 96;
const SWIPE_REPLY = 58;
const time = timeOf;
// Two taps this close together (time and place) are a double-tap; a single tap on a photo waits
// this long before it opens, so a double-tap on a photo hearts it instead.
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_PX = 32;
const SINGLE_TAP_WAIT_MS = 260;
const DOUBLE_GUARD_MS = 700;
const BURST_MS = 820;
const reduceMotion = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
// The same heart as the hold menu's first reaction (HoldMenu.jsx), drawn bright red wherever it shows.
export const HEART = "♥";
export const isHeart = (emoji) => emoji === HEART || emoji === "❤️";
export { snippetOf, tapOf };

/** The bright red heart: in the reaction under a message, and the one that pops on a double-tap. */
function Heart({ className, size = 16 }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21.2S2.6 15.3 2.6 8.8A5 5 0 0 1 12 6.6a5 5 0 0 1 9.4 2.2c0 6.5-9.4 12.4-9.4 12.4Z" fill="currentColor" />
      <path d="M7 7.6a2.6 2.6 0 0 0-2.2 2.3" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

const ONLY_EMOJI = /^(?:\p{Extended_Pictographic}|\p{Emoji_Component}|‍|️|\s){1,12}$/u;
const isBigEmoji = (text) => ONLY_EMOJI.test(text) && [...text.replace(/\s/g, "")].length <= 8 && !/^[\d#*\s]+$/.test(text);


/**
 * The message a reply answers, just above it (like Instagram and iMessage): "you
 * replied to partner A", then a smaller, softer copy of that message in its own sender's bubble
 * design: the words, a miniature of the photo, or a miniature of the voice note. It is a row of its
 * own (a sibling of the reply's row, not inside it), so the design rules keyed on each row
 * (theme/bubbles.css) give it its sender's look and never the reply's; the reply row draws the
 * curved line between them in the replier's colours. Tap it to jump to the original.
 */
function QuoteRow({ quote, message, me, names, design, mine, arrive, onJump, swipeRef }) {
  const missing = quote.kind === "deleted";
  const quoteMine = quote.sender === me;
  const who = (role) => (role === me ? "you" : (names[role] ?? ""));
  const label =
    quote.sender === message.sender ? `${who(message.sender)} replied to ${message.sender === me ? "yourself" : "an earlier message"}` : `${who(message.sender)} replied to ${who(quote.sender)}`;
  // A spoiler's or a view-once's quote never shows it: just "✦ a spoiler" or "① view once".
  const visual = !missing && !quote.spoiler && !quote.once && ["image", "gif", "sticker"].includes(quote.kind);
  const items = quote.kind === "image" ? (quote.media?.items ?? (quote.media ? [quote.media] : [])) : [];
  const count = quote.media?.count ?? items.length;
  return (
    <div
      className="msg msg--quote"
      data-design={missing ? undefined : design}
      data-mine={quoteMine || undefined}
      data-side={mine ? "mine" : "theirs"}
      data-kind={missing ? "deleted" : quote.kind}
      data-first=""
      data-last=""
      data-arrive={arrive || undefined}
      data-missing={missing || undefined}
    >
      <span className="quote__label">
        <ChatIcon name="reply" size={12} /> {label}
      </span>
      <button ref={swipeRef} type="button" className="msg__swipe quote__swipe" disabled={missing} onClick={(event) => (event.stopPropagation(), onJump(quote.id))}>
        {visual ? (
          <span className="quote__mini" data-kind={quote.kind}>
            <QuoteThumb media={quote.media} kind={quote.kind} className="quote__mini-img" />
            {items[0]?.type === "video" && (
              <span className="quote__mini-play" aria-hidden="true">
                <ChatIcon name="play" size={14} />
              </span>
            )}
            {count > 1 && <span className="quote__mini-count">+{count - 1}</span>}
          </span>
        ) : quote.kind === "voice" ? (
          <span className="bubble quote__bubble quote__voice">
            <ChatIcon name="play" size={13} />
            <span className="quote__bars" aria-hidden="true">
              {miniPeaks(quote.media?.peaks).map((peak, i) => (
                <i key={i} style={{ "--h": peak }} />
              ))}
            </span>
            <span className="quote__duration">{clockOf(quote.media?.duration)}</span>
          </span>
        ) : (
          <span className="bubble quote__bubble">
            <span className="quote__text">{missing ? "original message was deleted" : <EmojiText text={snippetOf(quote)} map={quote.emoji} />}</span>
          </span>
        )}
      </button>
    </div>
  );
}

/** A voice note's waveform, squeezed to 18 bars for the miniature (a gentle made-up one when it has none). */
function miniPeaks(peaks) {
  const source = Array.isArray(peaks) && peaks.length ? peaks : Array.from({ length: 28 }, (_, i) => 0.3 + 0.5 * Math.abs(Math.sin(i * 1.7)));
  return Array.from({ length: 18 }, (_, i) => Math.max(0.15, Math.min(1, Number(source[Math.floor((i * source.length) / 18)]) || 0.3)));
}
const clockOf = (seconds) => {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

function Edited({ message }) {
  return message.editedAt ? <span className="msg__edited">{message.saving ? " · saving…" : " edited"}</span> : null;
}

/** A hidden part's bubble takes the tap (anywhere on it) that shows the spoiler. */
function spoilerTap(spoiler) {
  if (spoiler.shown) return {};
  const show = (event) => {
    event.stopPropagation();
    spoiler.reveal();
  };
  return {
    role: "button",
    tabIndex: 0,
    "aria-label": "a spoiler, tap to see it",
    onClick: show,
    onKeyDown: (event) => (event.key === "Enter" || event.key === " ") && (event.preventDefault(), show(event)),
  };
}

/** A dashed ring with a 1 in it: view once (filled in once it's been opened). */
function OnceIcon({ opened }) {
  return (
    <svg className="once__icon" width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeDasharray={opened ? undefined : "3.1 2.3"} />
      <path d="M10.2 9.3 12.7 7.6v8.9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * A view-once photo or video. Only the one it was sent to can open it, once: "①
 * photo · tap to view"; the sender sees "① photo · view once", then both see "opened".
 */
function OnceMedia({ message, mine, onOpen, onStop }) {
  const items = mediaItems(message);
  const opened = Boolean(message.openedAt);
  const what = items.length > 1 ? `${items.length} ${whatOf(message)}` : whatOf(message);
  const canOpen = !mine && !opened && !message.pending && Boolean(message.id) && items.length > 0;
  const sub = opened ? "opened" : mine ? (message.pending ? "sending…" : "view once") : "tap to view";
  return (
    <span
      className="bubble once"
      data-opened={opened || undefined}
      data-ready={canOpen || undefined}
      role={canOpen ? "button" : undefined}
      tabIndex={canOpen ? 0 : undefined}
      aria-label={canOpen ? `a view-once ${what}, tap to view` : `a view-once ${what}, ${sub}`}
      onClick={canOpen ? (event) => (event.stopPropagation(), onOpen(message)) : undefined}
      onKeyDown={canOpen ? (event) => (event.key === "Enter" || event.key === " ") && (event.preventDefault(), onOpen(message)) : undefined}
    >
      {message.pending && items.some(isGoing) ? <Going small items={items} onStop={onStop} waits={Boolean(message.waits)} /> : <OnceIcon opened={opened} />}
      <span className="once__words">
        <strong>{opened ? (items.length ? what : "view once") : what}</strong>
        <small>{sub}</small>
      </span>
    </span>
  );
}

/** A love note drawn by hand (request 491): its picture on a little taped card; a tap replays it. */
function LoveNote({ message, mine }) {
  const navigate = useNavigate();
  const picture = mediaItems(message)[0];
  const ready = message.id && !message.pending && !String(message.id).startsWith("pending-");
  return (
    <button
      type="button"
      className="msg__lovenote"
      aria-label={mine ? "your love note, tap to watch it again" : "a love note for you, tap to watch it"}
      onClick={() => ready && navigate(`/world/draw?item=${encodeURIComponent(message.id)}`)}
    >
      <span className="msg__lovenote-card">{picture?.url ? <img src={picture.url} alt="" draggable="false" /> : null}</span>
      <span className="msg__lovenote-tape" aria-hidden="true" />
      <span className="msg__lovenote-words" aria-hidden="true">{message.failed ? "didn’t go yet ♡" : ready ? "tap to watch ♡" : "sending…"}</span>
    </button>
  );
}

function Content({ message, mine, onOpenMedia, onOpenOnce, onStop, spoiler }) {
  // Only one to three of the couple's own emoji (request 409): big, as plain emoji are.
  const oursBig = useBigEmoji(message.kind === "text" && !spoiler.words ? message.body : "", message.emoji);
  if (message.locked) return <div className="bubble msg__locked">this one is still unlocking ♡</div>;
  if (message.kind === "image" && message.once) return <OnceMedia message={message} mine={mine} onOpen={onOpenOnce} onStop={() => onStop(message)} />;
  if (message.kind === "image" && message.drawing) return <LoveNote message={message} mine={mine} />;
  switch (message.kind) {
    case "image": {
      const items = mediaItems(message);
      return (
        <>
          <div className="msg__media">
            <Album items={items} onOpen={(slides, index) => onOpenMedia(slides, index, message)} spoiler={spoiler.media ? spoiler : null} onReveal={spoiler.reveal} mine={mine} onStop={() => onStop(message)} waits={Boolean(message.waits)} />
          </div>
          {message.body && (
            <div className={spoiler.words ? "bubble bubble--caption bubble--spoiler" : "bubble bubble--caption"} {...(spoiler.words ? spoilerTap(spoiler) : {})}>
              {spoiler.words ? <SpoilerWords spoiler={spoiler}><EmojiText text={message.body} map={message.emoji} tap /></SpoilerWords> : <EmojiText text={message.body} map={message.emoji} tap />}
              <Edited message={message} />
            </div>
          )}
        </>
      );
    }
    case "gif":
      return (
        <div className="msg__media">
          <GifMedia media={message.media ?? {}} />
        </div>
      );
    case "sticker":
      return <StickerMedia media={message.media ?? {}} />;
    case "voice":
      return (
        <div className="bubble bubble--voice">
          <VoiceNote media={message.media ?? {}} />
        </div>
      );
    case "song":
      return <SongCard media={message.media} />;
    default:
      if (spoiler.words)
        return (
          <div className="bubble bubble--spoiler" {...spoilerTap(spoiler)}>
            <SpoilerWords spoiler={spoiler}>
              <EmojiText text={message.body} map={message.emoji} tap />
            </SpoilerWords>
            <Edited message={message} />
          </div>
        );
      if (oursBig && !message.editedAt)
        return (
          <div className="msg__big msg__big--ours">
            <EmojiText text={message.body.trim()} map={message.emoji} tap />
          </div>
        );
      return isBigEmoji(message.body) && !message.editedAt ? (
        <div className="msg__big">{message.body}</div>
      ) : (
        <div className="bubble">
          <EmojiText text={message.body} map={message.emoji} tap />
          <Edited message={message} />
        </div>
      );
  }
}

/** What a message on its way carries, in a word. */
function whatOf(message) {
  const going = mediaItems(message);
  const films = going.filter((item) => item.type === "video").length;
  return !films ? (going.length > 1 ? "photos" : "photo") : films === going.length ? (films > 1 ? "videos" : "video") : "photos and videos";
}

/** Why it didn't go, said kindly. */
function whyNot(message) {
  const some = mediaItems(message).length;
  const what = whatOf(message);
  switch (message.failure) {
    case "locked":
      return "the chat is still unlocking on this phone";
    case "too_big":
      return some ? `that ${what} is too big to send` : "that was too big to send";
    case "long":
      return "videos can be up to 5 minutes ♡";
    case "unread":
      return some > 1 ? "one of them couldn’t be opened" : `that ${what} couldn’t be opened`;
    case "lost":
      return "it was closed too early. choose it again?";
    case "disk":
      return "your phone is full just now";
    case "no_room":
      return "there’s no room for it yet";
    default:
      return some ? `your ${what} didn’t go yet` : "didn’t send";
  }
}

function Status({ message, readByThem, actions, canRetry }) {
  if (message.failed) {
    return (
      <div className="msg__status" data-failed role="alert">
        {whyNot(message)}
        {canRetry && message.failure !== "too_big" && (
          <>
            {" · "}
            <button type="button" onClick={(event) => (event.stopPropagation(), actions.retry(message))}>
              try again
            </button>
          </>
        )}
        {" · "}
        <button type="button" onClick={(event) => (event.stopPropagation(), actions.discard(message))}>
          {mediaItems(message).length ? "take it back" : "remove"}
        </button>
      </div>
    );
  }
  // It's in this phone's store and didn't get through (no connection): it goes by itself later.
  if (message.way === "failed")
    return (
      <div className="msg__status" data-failed role="status">
        {"not sent yet · "}
        <button type="button" onClick={(event) => (event.stopPropagation(), actions.again(message))}>
          try again
        </button>
        {" · "}
        <button type="button" onClick={(event) => (event.stopPropagation(), actions.drop(message))}>
          remove
        </button>
      </div>
    );
  const uploading = mediaItems(message).some(isGoing);
  // "sending…" comes in only when it takes longer than a moment (Chat.css [data-way]).
  if (message.pending || message.way === "sending")
    return (
      <div className="msg__status" data-way="sending">
        {message.waits === "offline" ? "no connection just now. it goes by itself ♡" : uploading ? `sending your ${whatOf(message)}…` : "sending…"}
      </div>
    );
  return <div className="msg__status">{readByThem ? "read ♡" : "sent <3"}</div>;
}

/** In our memories: the save mark with its star, on the message's top right corner. */
function SavedMark() {
  return (
    <span className="msg__saved" role="img" aria-label="in our memories">
      <ChatIcon name="memories" size={13} />
    </span>
  );
}

/** The time it was sent, waiting off the right edge until the chat is slid left. */
function SentAt({ message }) {
  if (!message.createdAt || message.pending) return null;
  return (
    <time className="msg__time" dateTime={message.createdAt} aria-hidden="true">
      {time(message.createdAt)}
    </time>
  );
}

/**
 * One message. `actions` is one stable object: { hold(message, element), reply(message),
 * jump(id), open(slides, index), heart(message), tapBack(key, answers), closeRespond(), retry(message),
 * discard(message), again(message), drop(message) }: the last two for one in this phone's store that
 * didn't get through (`way` "failed").
 */
export const Message = memo(function Message({ message, me, names, first, last, room, showStatus, readByThem, arrive, flash, leaving, canRetry, actions, design, quoteDesign, responding, answered, saved }) {
  const mine = message.sender === me;
  const row = useRef(null);
  const swipe = useRef(null);
  const quoteSwipe = useRef(null);
  const gesture = useRef(null);
  const swallowClick = useRef(false);
  const lastTap = useRef(null);
  const doubledAt = useRef(-Infinity);
  const waitingTap = useRef(null);
  const replaying = useRef(false);
  const [burst, setBurst] = useState(0);
  const burstTimer = useRef(0);
  const interactive = !message.pending && !message.failed && !leaving;
  // A spoiler's state lives with its row: every hidden part of the message shows (and hides) together.
  const spoiler = useSpoiler(message);
  // Only the other person's messages take a heart.
  const heartable = interactive && !mine && Boolean(message.id) && !message.locked && message.kind !== "deleted" && message.kind !== "tap";
  const quotedKey = message.replyTo && !message.locked ? `${message.replyTo.id}:${message.replyTo.kind}` : "";

  // How far up the quote's middle is from this row's top, for the curved line (layout only, so a
  // swipe or an arrival animation in progress doesn't skew it).
  useLayoutEffect(() => {
    const node = row.current;
    const quote = quoteSwipe.current;
    if (!quotedKey || !node || !quote) return undefined;
    const quoteRow = quote.closest(".msg--quote");
    const measure = () => {
      if (!quoteRow) return;
      const up = node.offsetTop - (quoteRow.offsetTop + quote.offsetTop + quote.offsetHeight / 2);
      node.style.setProperty("--thread-up", `${Math.max(10, up).toFixed(1)}px`);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const watch = new ResizeObserver(measure);
    watch.observe(quote);
    watch.observe(node);
    return () => watch.disconnect();
  }, [quotedKey]);

  /** A second tap close enough to the first: heart it (or take the heart back). */
  function doubleTap() {
    doubledAt.current = performance.now();
    clearTimeout(waitingTap.current);
    waitingTap.current = null;
    lastTap.current = null;
    swallowClick.current = true;
    // The big heart pops only when one is given (and not with Reduce Motion); the reaction shows either way.
    if (!isHeart(message.reactions?.[me]) && !reduceMotion()) {
      setBurst((n) => n + 1);
      clearTimeout(burstTimer.current);
      burstTimer.current = setTimeout(() => setBurst(0), BURST_MS);
    }
    actions.heart(message);
  }

  function release(reply) {
    const g = gesture.current;
    gesture.current = null;
    clearTimeout(g?.timer);
    const node = swipe.current;
    if (row.current) delete row.current.dataset.pressed;
    if (!node || g?.mode !== "swipe") return;
    for (const part of [node, quoteSwipe.current]) {
      if (!part) continue;
      part.style.transition = "";
      part.style.transform = "";
    }
    row.current?.removeAttribute("data-swiping");
    row.current?.removeAttribute("data-armed");
    if (reply) actions.reply(message);
  }

  const handlers = {
    onPointerDown(event) {
      swallowClick.current = false;
      if (!interactive || (event.pointerType === "mouse" && event.button !== 0)) return;
      if (event.target.closest("button, a, video[controls], .tile__expand")) return;
      // A swipe from the screen's left edge is iOS going back a page: never a reply.
      const g = { id: event.pointerId, x0: event.clientX, y0: event.clientY, mode: null, armed: false, edge: event.pointerType !== "mouse" && event.clientX <= EDGE_PX };
      g.timer = setTimeout(() => {
        if (gesture.current !== g || g.mode) return;
        g.mode = "held";
        swallowClick.current = true;
        if (row.current) delete row.current.dataset.pressed;
        haptic("medium");
        actions.hold(message, row.current?.querySelector(".msg__swipe") ?? row.current);
      }, HOLD_MS);
      gesture.current = g;
      if (row.current) row.current.dataset.pressed = "";
    },
    onPointerMove(event) {
      const g = gesture.current;
      if (!g || g.id !== event.pointerId) return;
      const dx = event.clientX - g.x0;
      const dy = event.clientY - g.y0;
      if (!g.mode) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        clearTimeout(g.timer);
        if (row.current) delete row.current.dataset.pressed;
        if (!g.edge && dx > 0 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          g.mode = "swipe";
          row.current?.setAttribute("data-swiping", "");
          try {
            row.current?.setPointerCapture(event.pointerId);
          } catch {
            // Capture is a nicety: without it the swipe still follows the finger.
          }
        } else {
          // Sliding left shows every message's time (the conversation handles it, ChatPage.jsx).
          g.mode = "scroll";
          return;
        }
      }
      if (g.mode !== "swipe") return;
      const pull = Math.max(0, dx);
      const offset = SWIPE_MAX * (1 - Math.exp(-pull / SWIPE_MAX));
      // The quoted message above moves with the reply.
      for (const part of [swipe.current, quoteSwipe.current]) {
        if (!part) continue;
        part.style.transition = "none";
        part.style.transform = `translate3d(${offset}px, 0, 0)`;
      }
      const armed = pull >= SWIPE_REPLY;
      if (armed !== g.armed) {
        g.armed = armed;
        if (armed) {
          haptic("light");
          row.current?.setAttribute("data-armed", "");
        } else row.current?.removeAttribute("data-armed");
      }
    },
    onPointerUp(event) {
      const g = gesture.current;
      if (!g || g.id !== event.pointerId) return;
      if (g.mode === "swipe") swallowClick.current = true;
      // A plain tap (no slide, no hold): the second of two quick ones hearts the message.
      if (!g.mode && heartable) {
        const now = performance.now();
        const prev = lastTap.current;
        if (prev && now - prev.at < DOUBLE_TAP_MS && Math.hypot(event.clientX - prev.x, event.clientY - prev.y) < DOUBLE_TAP_PX) doubleTap();
        else lastTap.current = { at: now, x: event.clientX, y: event.clientY };
      }
      release(g.mode === "swipe" && g.armed);
    },
    onPointerCancel() {
      release(false);
    },
    onClickCapture(event) {
      if (replaying.current) return;
      if (swallowClick.current) {
        swallowClick.current = false;
        event.stopPropagation();
        event.preventDefault();
        return;
      }
      // A tap on a photo, a video or one of their emoji waits a moment: if a second tap comes, it was a double-tap.
      const tile = heartable ? event.target.closest(".tile, .cemoji[data-own]") : null;
      if (!tile || event.target.closest(".tile__expand")) return;
      event.stopPropagation();
      event.preventDefault();
      clearTimeout(waitingTap.current);
      const target = event.target;
      waitingTap.current = setTimeout(() => {
        waitingTap.current = null;
        replaying.current = true;
        try {
          target.click();
        } finally {
          replaying.current = false;
        }
      }, SINGLE_TAP_WAIT_MS);
    },
    // WebKit's own double-tap (it times the two taps itself), for when the pointer pair above
    // misses it: the same heart, and never twice for one double-tap.
    onDoubleClick(event) {
      if (!heartable || event.target.closest("button, a, video[controls], .tile__expand")) return;
      if (performance.now() - doubledAt.current < DOUBLE_GUARD_MS) return;
      doubleTap();
    },
    onContextMenu(event) {
      event.preventDefault();
      if (!interactive || gesture.current?.mode === "held") return;
      release(false);
      actions.hold(message, row.current?.querySelector(".msg__swipe") ?? row.current);
    },
  };

  const reactionWords = useReactionWords();
  if (message.kind === "tap")
    return (
      <div ref={row} className="msg msg--signal" data-kind="tap" data-mine={mine || undefined} data-arrive={arrive || undefined} data-flash={flash || undefined} data-leaving={leaving || undefined} data-id={message.id} {...handlers}>
        <div ref={swipe} className="msg__swipe">
          <SignalCard message={message} mine={mine} names={names} arrive={arrive} onTapBack={actions.tapBack} onCloseRespond={actions.closeRespond} responding={responding} answered={answered} />
          {saved && <SavedMark />}
        </div>
        <span className="msg__reply-hint" aria-hidden="true">
          <ChatIcon name="reply" size={18} />
        </span>
        <SentAt message={message} />
      </div>
    );

  const reactions = Object.values(message.reactions ?? {});
  const quoted = message.replyTo && !message.locked ? message.replyTo : null;
  return (
    <>
    {quoted && <QuoteRow quote={quoted} message={message} me={me} names={names} design={quoteDesign} mine={mine} arrive={arrive} onJump={actions.jump} swipeRef={quoteSwipe} />}
    <div
      ref={row}
      className="msg"
      data-quoted={quoted ? "" : undefined}
      data-kind={message.kind}
      data-once={(message.once && message.kind === "image") || undefined}
      data-spoiler={spoiler.media || spoiler.words || undefined}
      data-design={design}
      data-mine={mine || undefined}
      data-first={first || undefined}
      data-last={last || undefined}
      data-room={room}
      data-pending={message.pending || undefined}
      data-failed={message.failed || undefined}
      data-arrive={arrive || undefined}
      data-flash={flash || undefined}
      data-leaving={leaving || undefined}
      data-reacted={reactions.length > 0 || undefined}
      data-id={message.id}
      {...handlers}
    >
      {/* The curved line up to the message it answers, in the replier's colours (iMessage-like). */}
      {quoted && <span className="msg__thread" aria-hidden="true" />}
      <div ref={swipe} className="msg__swipe" onPointerDownCapture={spoiler.media || spoiler.words ? spoiler.touch : undefined}>
        <Content message={message} mine={mine} onOpenMedia={actions.open} onOpenOnce={actions.openOnce} onStop={actions.discard} spoiler={spoiler} />
        {reactions.length > 0 && (
          <div className="msg__reactions" aria-label={`reactions: ${reactions.map(reactionWords).join(" ")}`}>
            {reactions.map((emoji, i) => (
              <span key={`${i}${emoji}`} data-heart={isHeart(emoji) || undefined}>
                {isHeart(emoji) ? <Heart className="msg__heart" size={15} /> : <ReactionGlyph reaction={emoji} />}
              </span>
            ))}
          </div>
        )}
        {saved && <SavedMark />}
        {burst > 0 && (
          <span key={burst} className="msg__burst" aria-hidden="true">
            <Heart size={64} />
          </span>
        )}
      </div>
      <span className="msg__reply-hint" aria-hidden="true">
        <ChatIcon name="reply" size={18} />
      </span>
      <SentAt message={message} />
      {mine && (showStatus || message.failed || message.pending || message.way === "failed") && <Status message={message} readByThem={readByThem} actions={actions} canRetry={canRetry} />}
    </div>
    </>
  );
});
