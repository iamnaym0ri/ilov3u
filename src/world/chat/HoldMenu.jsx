// Holding a message: the chat blurs away, the message lifts out of it, quick reactions
// sit above it and its menu below: reply, edit (your own words and captions), copy, save a photo or
// video to your phone, keep in our memories, delete (yours; asks once more) or hide for me (theirs:
// gone from this person's phones only). Tap anywhere else to put it back.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChatIcon } from "./parts.jsx";
import { canSave, saveLabel } from "./savePhotos.js";
import { phoneZone } from "../../../shared/timeZone.js";
import { clockFormat } from "../../../shared/phoneUnits.js";
import { useOurs } from "./emoji/EmojiText.jsx";
import { inOrder, useKept } from "./emoji/keep.js";
import { emojiReaction, reactionEmojiId } from "../../../shared/emoji.js";

// The quick reactions come from the chat (reactions.js: 💔 😭 🤭 🥺 ✨ 😍 💀, learning partner A's favourites),
// then "+" for any emoji from Apple's emoji keyboard (ChatPage pickEmoji).
const time = (iso) =>
  clockFormat({ weekday: "short", timeZone: phoneZone() }).format(new Date(iso)).toLowerCase();

export function HoldMenu({ held, me, reactions = [], saved = false, onPickEmoji, onClose, onReact, onReply, onEdit, onCopy, onSavePhotos, onSave, onDelete, onHide, onReport }) {
  const { message, element } = held;
  const mine = message.sender === me;
  // Reactions are for the other person's messages only.
  const canReact = !mine && message.kind !== "deleted" && !message.pending;
  const emojiField = useRef(null);
  // A view-once photo or video can't be edited, saved or kept in our memories.
  const once = Boolean(message.once);
  const editable = mine && !once && (message.kind === "text" || message.kind === "image") && !message.locked;
  const copyable = message.kind === "text" && !message.locked && Boolean(message.body);
  const [confirming, setConfirming] = useState(false);
  const [closing, setClosing] = useState(false);
  const stage = useRef(null);
  const lifted = useRef(null);
  const above = useRef(null);
  const below = useRef(null);
  const [place, setPlace] = useState(null);
  const current = message.reactions?.[me];
  // The couple's own emoji (request 409), as a second row of reactions: the one given now, then what they love, then
  // the rest as the list has them.
  const kept = useKept();
  const own = useOurs();
  const currentOurs = reactionEmojiId(current);
  const ours = [...new Set([currentOurs, ...kept.loved, ...inOrder(own.list, kept.order).map((emoji) => emoji.id)])].map((id) => own.byId.get(id)).filter(Boolean);

  // Copy the held message (exactly as it looks) into the overlay at the same spot, then work out
  // where it has to move so its reactions and menu both fit on screen.
  useLayoutEffect(() => {
    const host = lifted.current;
    if (!host || !element) return;
    // Its own size, not the pressed one's (.msg[data-pressed] is at 97 %): a copy that much narrower breaks
    // its words over one line more, and the menu covers them.
    const seen = element.getBoundingClientRect();
    const [w, h] = [element.offsetWidth || seen.width, element.offsetHeight || seen.height];
    const rect = { left: seen.left + (seen.width - w) / 2, top: seen.top + (seen.height - h) / 2, width: w, height: h };
    const copy = element.cloneNode(true);
    copy.style.transform = "";
    copy.style.transition = "";
    copy.removeAttribute("id");
    copy.querySelectorAll("video").forEach((video) => video.removeAttribute("autoplay"));
    host.replaceChildren(copy);
    const row = element.closest(".msg");
    for (const name of ["data-mine", "data-kind", "data-first", "data-last", "data-reacted", "data-design"]) {
      if (row?.hasAttribute(name)) host.setAttribute(name, row.getAttribute(name));
    }
    // The overlay's own padding is the phone's safe area (CSS env()), already in pixels here.
    const insets = getComputedStyle(stage.current);
    const view = window.visualViewport;
    const top = (view?.offsetTop ?? 0) + 12 + (parseFloat(insets.paddingTop) || 0);
    const bottom = (view ? view.offsetTop + view.height : window.innerHeight) - 12 - (parseFloat(insets.paddingBottom) || 0);
    const aboveH = above.current?.offsetHeight ?? 0;
    const belowH = below.current?.offsetHeight ?? 0;
    const room = bottom - top - aboveH - belowH - 20;
    const height = Math.min(rect.height, Math.max(80, room));
    let y = rect.top;
    if (y - aboveH - 10 < top) y = top + aboveH + 10;
    if (y + height + belowH + 10 > bottom) y = bottom - belowH - 10 - height;
    setPlace({ left: rect.left, width: rect.width, from: rect.top, top: y, height, clipped: height < rect.height });
    // The original steps out while its copy is lifted (like iMessage).
    row?.setAttribute("data-held", "");
    return () => row?.removeAttribute("data-held");
  }, [element]);

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function close(then) {
    if (closing) return;
    setClosing(true);
    setTimeout(() => {
      onClose();
      then?.();
    }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 170);
  }

  const side = mine ? "end" : "start";
  return (
    <div ref={stage} className="hold" data-closing={closing || undefined} data-side={side} onClick={() => close()} role="dialog" aria-modal="true" aria-label="Message options">
      <div className="hold__veil" aria-hidden="true" />
      <div
        className="hold__stack"
        style={
          place
            ? { "--hold-left": `${place.left}px`, "--hold-width": `${place.width}px`, "--hold-top": `${place.top}px`, "--hold-from": `${place.from - place.top}px`, "--hold-height": `${place.height}px` }
            : { visibility: "hidden" }
        }
      >
        {canReact && (
          <div ref={above} className="hold__reactions" data-ours={ours.length > 0 || undefined} role="group" aria-label="React" onClick={(event) => event.stopPropagation()}>
            {reactions.map((emoji) => (
              <button key={emoji} type="button" aria-pressed={current === emoji} onClick={() => close(() => onReact(current === emoji ? null : emoji))}>
                {emoji}
              </button>
            ))}
            <button
              type="button"
              className="hold__more"
              aria-label="React with another emoji"
              onClick={() =>
                onPickEmoji?.(emojiField.current).then((emoji) => {
                  if (emoji) close(() => onReact(emoji));
                })
              }
            >
              <ChatIcon name="plus" size={20} />
            </button>
            {ours.length > 0 && (
              <div className="hold__ours" role="group" aria-label="react with one of yours">
                {ours.map((emoji) => (
                  <button key={emoji.id} type="button" aria-label={`:${emoji.name}:`} aria-pressed={currentOurs === emoji.id} onClick={() => close(() => onReact(currentOurs === emoji.id ? null : emojiReaction(emoji.id)))}>
                    <img src={emoji.url} alt="" draggable="false" decoding="async" />
                  </button>
                ))}
              </div>
            )}
            {/* Where Apple's emoji keyboard types on the website and older app builds (ChatPage pickEmoji). */}
            <input ref={emojiField} className="hold__emoji-field" type="text" aria-hidden="true" tabIndex={-1} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" />
          </div>
        )}
        <div ref={lifted} className="hold__message msg" data-clipped={place?.clipped || undefined} aria-hidden="true" />
        <div ref={below} className="hold__menu" onClick={(event) => event.stopPropagation()}>
          <p className="hold__when">{time(message.createdAt)}</p>
          <button type="button" onClick={() => close(onReply)}>
            reply <ChatIcon name="reply" size={20} />
          </button>
          {editable && (
            <button type="button" onClick={() => close(onEdit)}>
              {message.kind === "image" && !message.body ? "add a caption" : message.kind === "image" ? "edit caption" : "edit"} <ChatIcon name="edit" size={20} />
            </button>
          )}
          {copyable && (
            <button type="button" onClick={() => close(onCopy)}>
              copy <ChatIcon name="copy" size={20} />
            </button>
          )}
          {!once && canSave(message) && (
            <button type="button" onClick={() => close(onSavePhotos)}>
              {saveLabel(message)} <ChatIcon name="download" size={20} />
            </button>
          )}
          {!message.locked && !once && (
            <button type="button" disabled={saved} onClick={() => close(onSave)}>
              {saved ? "in our memories" : message.kind === "image" && (message.media?.items?.length ?? 1) > 1 ? `keep all ${message.media.items.length} in our memories` : "keep in our memories"} <ChatIcon name="memories" size={20} />
            </button>
          )}
          {!mine && onHide && !message.pending && message.kind !== "deleted" && (
            <button type="button" onClick={() => close(onHide)}>
              hide for me <ChatIcon name="close" size={20} />
            </button>
          )}
          {/* lists/100 A6 (the legal audit's gap 4): report this one, already picked on the report screen. */}
          {!mine && onReport && !message.pending && message.kind !== "deleted" && (
            <button type="button" onClick={() => close(onReport)}>
              report <ChatIcon name="flag" size={20} />
            </button>
          )}
          {mine &&
            (confirming ? (
              <button type="button" data-danger data-confirm onClick={() => close(onDelete)}>
                delete for both of us? <ChatIcon name="trash" size={20} />
              </button>
            ) : (
              <button type="button" data-danger onClick={() => setConfirming(true)}>
                delete <ChatIcon name="trash" size={20} />
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}
