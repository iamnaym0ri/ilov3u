// The chat. A header with their name and the activity dot (memories and design on the
// right), the conversation, and the composer riding on the keyboard. Messages arrive smoothly:
// what partner A sends rises into place at once (it's sent in the background), what arrives eases in,
// and the rest of the conversation glides up to make room; a deleted message folds away and the
// ones around it close the gap.
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { MessageScroller, useMessageScroller } from "@shadcn/react/message-scroller";
import {
  canRetry,
  chatAvailable,
  flatten,
  newClientId,
  updateMessage,
  useChatLive,
  useChatMessages,
  useDeleteMessage,
  useDiscardMessage,
  useEditMessage,
  useHideMessage,
  useMarkRead,
  useNamedSignals,
  useReact,
  mediaItems,
  useSaveMemory,
  useSavedMessages,
  useSendMessage,
  loadOlder,
  openOnceMessage,
  sendMessageAgain,
} from "../../lib/chat.js";
import { withQuotes } from "../../lib/chatItems.js";
import { SIGNAL_CAP_WORDS, canSignal } from "../../../shared/taps.js";
import { foldLooks, useChatPrefs } from "../../lib/chatLook.js";
import { barsAgain, wearChat } from "../../lib/scheme.js";
import { usePageScheme } from "../../shrine/stage/useScene.js";
import { playChatSound } from "./theme/sounds.js";
import { usePartnerPresence } from "../../lib/presence.js";
import { haptic, isAppShell, isNativeApp } from "../../lib/native.js";
import PageLoader from "../../shared/PageLoader.jsx";
import { cameByLink } from "../../shared/glide.js";
import Guard from "../../shared/guard/Guard.jsx";
import { useNamesById, usePartnerCard } from "../../lib/account.js";
import Composer from "./Composer.jsx";
import ChatLook from "./ChatLook.jsx";
import { HoldMenu } from "./HoldMenu.jsx";
import { useKeyboardLift } from "./keyboard.js";
import { HEART, Message, isHeart } from "./Message.jsx";
import { closeViewer, openViewer, refreshViewer, viewerOpen } from "./viewer.js";
import { nativeViewer } from "./viewerNative.js";
import { aboutMessage, chatActions } from "./pictureActions.js";
import { SHELF, keptWords, said } from "../../lib/said.js";
import { isKept, keptOf } from "../../lib/kept.js";
import { mediaSrc } from "../../lib/chatMedia.js";
import { useChatRoom } from "./lock/useChatRoom.jsx";
import { WALLPAPERS } from "./wallpapers.js";
import { ChatIcon } from "./parts.jsx";
import { ChatHeaderView } from "./header.jsx";
import E2ESheet, { PromiseCard } from "./e2e.jsx";
import { TypingIndicator } from "./theme/Typing.jsx";
import { dayKey, dayLabel } from "./when.js";
import { glide, launch, places } from "./glide.js";
import { canSaveItem, canShareItem, saveSlide, savePhotos, shareSlide } from "./savePhotos.js";
import { withIt } from "../../shared/ask/index.js";
import { roomOf } from "./layout.js";
import { firstEmoji, quickReactions } from "./reactions.js";
import { canPickEmoji, nativePickEmoji } from "../../lib/appChat.js";
import { useStreak } from "../streak/useStreak.js";
import "./Chat.css";
import { EmojiStage, OurEmojiProvider } from "./emoji/EmojiText.jsx";

const GROUP_GAP_MS = 5 * 60 * 1000;
const LEAVE_MS = 240;
const reducedMotion = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
// Slide the chat to the left and every message's time shows beside it (like
// Instagram): it follows the finger up to REVEAL_MAX, a little past it with resistance, and springs
// back when let go. Swiping a single message to the right replies (Message.jsx).
const REVEAL_MAX = 62;
const keyOf = (message) => message.clientId ?? message.id;

/** The row (the list's own child, with its day line) that holds the message `id`. */
function rowOf(content, id) {
  let node = content?.querySelector(`.msg[data-id="${CSS.escape(String(id))}"]`) ?? null;
  while (node && node.parentElement !== content) node = node.parentElement;
  return node;
}

/**
 * Where what's being sent was typed (request 481 B): it lifts out of there into its place. A photo
 * grows from its picture in the tray; words, stickers and GIFs come up from the field.
 */
function launchFrom(message, shell) {
  const composer = shell?.querySelector(".composer");
  if (!composer || message.kind === "tap") return null;
  const photo = message.attachments?.length ? composer.querySelector('.tray__item:not([data-type="sticker"])') : null;
  const box = (photo ?? composer.querySelector(".composer__field"))?.getBoundingClientRect();
  if (!box?.width) return null;
  return photo ? { left: box.left, bottom: box.bottom, width: box.width } : { left: box.left, bottom: box.bottom };
}

/** Whether two messages next to each other read as one go: the same person, close in time, the same day. */
const joins = (a, b) => Boolean(a && b) && a.sender === b.sender && a.kind !== "tap" && b.kind !== "tap" && Math.abs(Date.parse(b.createdAt) - Date.parse(a.createdAt)) <= GROUP_GAP_MS && dayKey(a.createdAt) === dayKey(b.createdAt);

/**
 * The messages themselves, drawn again only when one of them, or something they show, changed
 * (request 470): typing, a scroll or a toast leaves them alone, and in a change each message that says
 * the same keeps its own row as it is (Message is memoized, and its object stays the same one).
 */
const Rows = memo(function Rows({ visible, me, names, readThrough, arriving, designs, actions, flashId, respondId, answered, saved, myLast }) {
  return visible.map((message, i) => {
    const previous = visible[i - 1];
    const newDay = !previous || dayKey(previous.createdAt) !== dayKey(message.createdAt);
    const key = keyOf(message);
    const mine = message.sender === me;
    return (
      <MessageScroller.Item key={key} messageId={message.id}>
        {newDay && (
          <p className="chat__day">
            <span>{dayLabel(message.createdAt)}</span>
          </p>
        )}
        {/* One message may break (from a newer app, say), never the whole chat. */}
        <Guard kind="row" name="message" at={message}>
          <Message
            message={message}
            me={me}
            names={names}
            first={newDay || !joins(previous, message)}
            last={!joins(message, visible[i + 1])}
            room={roomOf(previous, message)}
            showStatus={message.id === myLast}
            readByThem={Boolean(readThrough && readThrough >= message.createdAt)}
            arrive={arriving.current.has(key) ? (mine ? "mine" : "theirs") : null}
            flash={flashId === message.id}
            leaving={Boolean(message.leaving)}
            canRetry={message.failed ? canRetry(message) : false}
            actions={actions}
            design={mine ? designs.mine : designs.theirs}
            quoteDesign={message.replyTo?.sender ? (message.replyTo.sender === me ? designs.mine : designs.theirs) : undefined}
            responding={respondId === message.id}
            answered={message.kind === "tap" && answered.has(message.id)}
            saved={Boolean(saved?.has(message.id))}
          />
        </Guard>
      </MessageScroller.Item>
    );
  });
});

function Thread({ list, me, other, names, reads, typing, typingStyle, designs, hasOlder, loadingOlder, onOlder, actions, flashId, respondId, saved, viewport, jumpRef, launches, host, onWrite }) {
  const { scrollToMessage, scrollToEnd } = useMessageScroller();
  jumpRef.current = scrollToMessage;
  const content = useRef(null);
  // What came from them while partner A was reading further up: the jump button says how much.
  const [unseen, setUnseen] = useState(0);

  // Slide left anywhere in the conversation: the messages move over together (one CSS variable,
  // --reveal, so a frame is one style write) and their times come in from the right edge.
  useEffect(() => {
    const node = content.current;
    if (!node) return undefined;
    let g = null;
    let frame = 0;
    let swallowUntil = 0;
    let returning = 0;
    const set = (px) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => node.style.setProperty("--reveal", px.toFixed(1)));
    };
    const end = (event) => {
      if (!g || (event && g.id !== event.pointerId)) return;
      const was = g.mode;
      g = null;
      if (was !== "times") return;
      swallowUntil = performance.now() + 350;
      // Springs back (Chat.css [data-returning]); at rest the messages carry no translate at all.
      node.dataset.returning = "";
      delete node.dataset.revealing;
      set(0);
      clearTimeout(returning);
      returning = setTimeout(() => delete node.dataset.returning, 600);
    };
    const down = (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (g) end();
      g = { id: event.pointerId, x0: event.clientX, y0: event.clientY, mode: null };
    };
    const move = (event) => {
      if (!g || g.id !== event.pointerId) return;
      const dx = event.clientX - g.x0;
      const dy = event.clientY - g.y0;
      if (!g.mode) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (dx < 0 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          g.mode = "times";
          clearTimeout(returning);
          delete node.dataset.returning;
          node.dataset.revealing = "";
          try {
            node.setPointerCapture(event.pointerId);
          } catch {
            // Capture is a nicety: without it the slide still follows the finger.
          }
        } else {
          g.mode = "other";
          return;
        }
      }
      if (g.mode !== "times") return;
      const pull = Math.max(0, -dx);
      set(pull <= REVEAL_MAX ? pull : REVEAL_MAX + (pull - REVEAL_MAX) * 0.18);
    };
    // A slide never also counts as a tap on whatever it started on.
    const click = (event) => {
      if (performance.now() > swallowUntil) return;
      event.stopPropagation();
      event.preventDefault();
    };
    node.addEventListener("pointerdown", down);
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerup", end);
    node.addEventListener("pointercancel", end);
    node.addEventListener("click", click, true);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(returning);
      node.removeEventListener("pointerdown", down);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerup", end);
      node.removeEventListener("pointercancel", end);
      node.removeEventListener("click", click, true);
    };
  }, []);

  // Messages that just went (deleted here or on the other phone) stay a moment to fold away.
  const [ghosts, setGhosts] = useState(() => new Map());
  const shownBefore = useRef(new Map());
  const pendingGlide = useRef(null);
  const isGone = (m) => m.kind === "deleted" || m.leaving;
  useLayoutEffect(() => {
    const now = new Map(list.map((m) => [m.id, m]));
    const newlyGone = [...shownBefore.current.values()].filter((m) => now.has(m.id) && isGone(now.get(m.id)) && !ghosts.has(m.id));
    shownBefore.current = new Map(list.filter((m) => !isGone(m)).map((m) => [m.id, m]));
    if (!newlyGone.length) return;
    setGhosts((current) => {
      const next = new Map(current);
      newlyGone.forEach((m) => next.set(m.id, m));
      return next;
    });
    setTimeout(() => {
      pendingGlide.current = places(content.current);
      setGhosts((current) => {
        const next = new Map(current);
        newlyGone.forEach((m) => next.delete(m.id));
        return next;
      });
    }, reducedMotion() ? 0 : LEAVE_MS);
  }, [list]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const before = pendingGlide.current;
    if (!before) return;
    pendingGlide.current = null;
    // Measured once the scroller has settled its own position (still before the frame is drawn).
    requestAnimationFrame(() => glide(content.current, before));
  }, [ghosts]);

  const visible = useMemo(() => list.filter((m) => !isGone(m) || ghosts.has(m.id)).map((m) => (isGone(m) ? { ...ghosts.get(m.id), leaving: true } : m)), [list, ghosts]); // eslint-disable-line react-hooks/exhaustive-deps

  // New messages at the end ease in; the conversation glides up to make room (transform only).
  const known = useRef(null);
  const newestAt = useRef("");
  const arriving = useRef(new Set());
  if (known.current === null) {
    known.current = new Set(visible.map(keyOf));
    newestAt.current = visible.at(-1)?.createdAt ?? "";
  } else {
    for (const m of visible) {
      const key = keyOf(m);
      if (!known.current.has(key) && m.createdAt >= newestAt.current) arriving.current.add(key);
    }
  }
  const lastKey = visible.length ? keyOf(visible.at(-1)) : null;
  useLayoutEffect(() => {
    const node = viewport.current;
    const fresh = [...arriving.current].filter((key) => !known.current.has(key));
    for (const m of visible) known.current.add(keyOf(m));
    newestAt.current = visible.reduce((latest, m) => (m.createdAt > latest ? m.createdAt : latest), newestAt.current);
    if (!fresh.length || !node) return;
    const freshMessages = visible.filter((m) => fresh.includes(keyOf(m)));
    const freshIds = new Set(freshMessages.map((m) => m.id));
    const mineSent = freshMessages.some((m) => m.sender === me);
    const theirsCame = freshMessages.filter((m) => m.sender !== me).length;
    // Was partner A reading at the bottom before these arrived? (Their own height doesn't count.)
    let freshHeight = 0;
    content.current?.querySelectorAll(".msg[data-id]").forEach((row) => freshIds.has(row.dataset.id) && (freshHeight += row.parentElement?.offsetHeight ?? row.offsetHeight));
    const wasAtBottom = node.scrollHeight - freshHeight - node.scrollTop - node.clientHeight < 24;
    // Where every row is on the screen now, mid-glide included (glide.js), but the new ones: they
    // arrive on their own. Several in a row each take the others on from where they are.
    const before = places(content.current);
    for (const m of freshMessages) before.delete(rowOf(content.current, m.id));
    const from = new Map();
    for (const m of freshMessages) {
      if (m.sender !== me || !launches.current.has(m.clientId)) continue;
      from.set(m, launches.current.get(m.clientId));
      launches.current.delete(m.clientId);
    }
    // The scroller follows the bottom right after this (before the screen is drawn).
    requestAnimationFrame(() => {
      const away = node.scrollHeight - node.scrollTop - node.clientHeight > 4;
      // Something partner A just sent always comes into view, and so does what arrives while partner A is at the bottom.
      if (away && (mineSent || wasAtBottom)) {
        scrollToEnd({ behavior: reducedMotion() ? "auto" : "smooth" });
        return;
      }
      // Reading further up: a little "new" pill says so, rather than pulling the chat down.
      if (away && theirsCame) setUnseen((n) => n + theirsCame);
      glide(content.current, before);
      // What partner A just sent lifts out of the field it was typed in.
      for (const [m, at] of from) launch(rowOf(content.current, m.id), at, host.current);
    });
    setTimeout(() => fresh.forEach((key) => arriving.current.delete(key)), 600);
  }, [lastKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const myLast = [...visible].reverse().find((m) => m.sender === me && m.kind !== "tap" && !m.leaving)?.id;
  // Signals already answered from this phone's side: each is answered once.
  const answered = useMemo(() => new Set(list.filter((m) => m.kind === "tap" && m.sender === me && m.answering).map((m) => m.answering)), [list, me]);
  // Older pages come as partner A nears the top (not while the list is still settling at the bottom on open).
  const openedAt = useRef(performance.now());
  // Left further up for another section, that's where they are again when they come back. (Out of sight the scroller measures nothing,
  // takes itself for being at the end, and would go there.) A notification brings them to what's new, though.
  const reading = useRef(null); // how far down they are, unless it's the end
  useLayoutEffect(() => {
    const [top, node] = [reading.current, viewport.current];
    if (top === null || !node) return;
    if (cameByLink()) return void queueMicrotask(() => scrollToEnd({ behavior: "auto" }));
    const edge = node.getBoundingClientRect().top - node.scrollTop;
    for (const row of content.current.querySelectorAll(".msg[data-id]")) {
      const box = row.parentElement.getBoundingClientRect();
      if (box.bottom - edge <= top) continue;
      // (After the scroller's own look, and before anything is drawn.)
      queueMicrotask(() => scrollToMessage(row.dataset.id, { align: "start", behavior: "auto", scrollMargin: box.top - edge - top }));
      return;
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const onScroll = (event) => {
    const box = event.currentTarget;
    reading.current = box.scrollHeight - box.scrollTop - box.clientHeight > 24 ? box.scrollTop : null;
    if (unseen && box.scrollHeight - box.scrollTop - box.clientHeight < 24) setUnseen(0);
    if (performance.now() - openedAt.current < 900) return;
    // Read from this phone, well ahead of the thumb.
    if (hasOlder && !loadingOlder && event.currentTarget.scrollTop < Math.max(1400, event.currentTarget.clientHeight * 3)) onOlder();
  };
  return (
    <MessageScroller.Root className="chat__scroller">
      <MessageScroller.Viewport ref={viewport} className="chat__viewport" preserveScrollOnPrepend aria-label="Messages" onScroll={onScroll}>
        {/* Outside the message list itself: the scroller keeps partner A's place when older pages arrive by
            watching the list's first message, so nothing else may sit first in it. */}
        {hasOlder ? (
          <p className="chat__older" role="status">
            {loadingOlder ? "finding older messages…" : ""}
          </p>
        ) : (
          visible.length > 0 && <p className="chat__beginning">the very beginning of your chat ♡</p>
        )}
        <MessageScroller.Content ref={content} className="chat__content">
          {visible.length === 0 && (
            <div className="chat__empty-wrap">
              <PromiseCard name={names[other] || "your person"} />
              <p className="chat__empty">everything you two send stays right here.</p>
              <button type="button" className="fr-sayhi" onClick={onWrite}>
                say hi
              </button>
            </div>
          )}
          <Rows
            visible={visible}
            me={me}
            names={names}
            readThrough={reads?.[other] ?? null}
            arriving={arriving}
            designs={designs}
            actions={actions}
            flashId={flashId}
            respondId={respondId}
            answered={answered}
            saved={saved}
            myLast={myLast}
          />
          {typing && (
            <div className="typing-row">
              <TypingIndicator style={typingStyle} name={names[other]} />
            </div>
          )}
        </MessageScroller.Content>
      </MessageScroller.Viewport>
      <MessageScroller.Button
        className="chat__jump"
        direction="end"
        data-new={unseen || undefined}
        aria-label={unseen ? `${unseen === 1 ? "a new message" : `${unseen} new messages`} from ${names[other] || "your person"}: go to the newest` : "Jump to the newest message"}
      >
        {unseen > 0 && <span className="chat__jump-new">{unseen === 1 ? "new" : `${unseen > 99 ? "99+" : unseen} new`}</span>}
        <ChatIcon name="down" />
      </MessageScroller.Button>
    </MessageScroller.Root>
  );
}

/**
 * The header's data (#270): their name, photo (their profile item), the days-in-a-row streak (the
 * core's stats, on this phone), and their presence; ChatHeaderView draws it (header.jsx).
 */
function ChatHeader({ name, app, onOpenDesign }) {
  const navigate = useNavigate();
  const card = usePartnerCard();
  const streak = useStreak();
  const [e2e, setE2E] = useState(false);
  const state = usePartnerPresence();
  // Their name in their own lettering (round 4), unless this person picked a font for it in the chat's looks: that wins.
  const picked = typeof foldLooks(useChatPrefs().items).mine?.body?.header === "string";
  return (
    <>
      <ChatHeaderView
        name={name}
        picture={card.data?.picture ?? null}
        ring={card.data?.ring ?? null}
        nameLook={picked ? null : (card.data?.nameLook ?? null)}
        streak={streak.days ?? 0}
        broken={streak.broken}
        dot={streak.dot}
        state={state}
        app={app}
        onOpenUs={() => navigate("/world/me")}
        onOpenDesign={onOpenDesign}
        onOpenE2E={() => setE2E(true)}
      />
      {e2e && <E2ESheet name={name} onClose={() => setE2E(false)} />}
    </>
  );
}

/** The chat, with the couple's own emoji (request 409) read once for every message, the picker and the menu. */
export default function ChatPage() {
  return (
    <OurEmojiProvider enabled={chatAvailable()}>
      <ChatRoom />
    </OurEmojiProvider>
  );
}

/** With a look they chose, what's round the chat goes with it: the clock above and the tab bar below (lib/scheme.js). */
function useChatTone(shell, look, ready) {
  // Colours of their own stand on the first theme's light bars: in the dark app the clock and the tabs go with those.
  const custom = usePageScheme() === "dark" && look["data-custom"] !== undefined;
  const theme = custom ? "custom" : look["data-theme"];
  const own = look.style?.["--chat-bg"];
  useLayoutEffect(() => {
    if (theme === "lilac" || !shell.current) return undefined;
    wearChat(getComputedStyle(shell.current).getPropertyValue(custom ? "--chat-bar" : "--chat-bg"));
    return () => wearChat(null);
  }, [shell, theme, custom, own, ready]);
  // After the page before this one gave the clock back.
  useEffect(() => {
    if (theme === "lilac") return undefined;
    barsAgain();
    return () => barsAgain();
  }, [theme, own, ready]);
}

function ChatRoom() {
  const queryClient = useQueryClient();
  const messages = useChatMessages();
  const first = messages.data?.pages?.[0];
  const me = first?.me;
  // The other person's user id (null until they join).
  const other = first?.partner ?? null;
  const names = useNamesById(null, { myId: me, partnerId: other });
  const prefs = useChatPrefs().data;
  const room = useChatRoom(prefs); // chat-room: its look and the Face ID lock (lock/useChatRoom.jsx)
  const list = useMemo(() => withQuotes(flatten(messages.data)), [messages.data]);
  const theirNewest = useMemo(() => list.filter((m) => m.sender !== me && !m.pending).at(-1)?.id ?? null, [list, me]);
  const live = useChatLive({ me, enabled: Boolean(first), theirNewest });
  // A new message from them, while the chat is open, makes this person's chosen sound (phase 5b).
  const heard = useRef(null);
  useEffect(() => {
    if (!theirNewest) return;
    if (heard.current && heard.current !== theirNewest) playChatSound(prefs?.sound ?? "default");
    heard.current = theirNewest;
  }, [theirNewest]); // eslint-disable-line react-hooks/exhaustive-deps
  // Leaving the chat (a tab, a notification's link) closes a photo left open in the viewer: it sits
  // on the document, so it would cover the next page otherwise.
  useEffect(() => () => closeViewer(), []);
  const named = useNamedSignals({ enabled: Boolean(first) }).data;
  const send = useSendMessage(me);
  const edit = useEditMessage();
  const remove = useDeleteMessage();
  const hide = useHideMessage();
  const discard = useDiscardMessage();
  const react = useReact();
  const saveMemory = useSaveMemory();
  const savedIds = useSavedMessages({ enabled: Boolean(first) }).data;
  /** Keeps a message, or some pictures of a bundle, and says so at the top once it's done. Resolves to whether it did. */
  const keep = (message, { on = true, parts = null } = {}) => {
    const items = mediaItems(message);
    const of = items.map((item) => item.part);
    const before = new Set(keptOf(savedIds?.get(message.id), of));
    for (const part of parts ?? of) on ? before.add(part) : before.delete(part);
    const shown = (parts ? items.filter((item) => parts.includes(item.part)) : items).slice(0, 3);
    return saveMemory.mutateAsync(
      { sourceId: message.id, keep: on, ...(parts && of.length > 1 ? { parts, of } : {}) },
      {
        onSuccess: () =>
          said({
            ...keptWords({ keep: on, n: parts?.length ?? of.length, of: Math.max(1, of.length), now: before.size, what: items.every((item) => item.type === "video") ? "video" : items.some((item) => item.type === "video") ? "thing" : "picture" }),
            thumbs: on ? shown.map((item) => mediaSrc(item.type === "video" ? item.poster : { ...item, url: item.thumb ?? item.url })) : [],
            to: on ? SHELF : null,
          }),
        // (Over an open picture the island says it: the chat's own word would be under it.)
        onError: () => (viewerOpen() ? said({ title: "that couldn’t be saved", text: "try it again in a moment", mark: "out" }) : say("that couldn’t be saved")),
      },
    ).then(() => true, () => false);
  };
  const [replyTo, setReplyTo] = useState(null);
  const [editing, setEditing] = useState(null);
  const [held, setHeld] = useState(null);
  const [toast, setToast] = useState("");
  const [flashId, setFlashId] = useState(null);
  // "Reply with…" on a signal's notification opens the chat with that signal's choices open
  // (?respond=<id>), whether the chat was already open or not.
  const location = useLocation();
  const navigate = useNavigate();
  // ?look=<tab> opens the looks sheet on that tab (Us links here; the looks flow photographs it),
  // whether the chat was already open or not.
  const [designOpen, setDesignOpen] = useState(() => new URLSearchParams(location.search).get("look") || false);
  useEffect(() => {
    const look = new URLSearchParams(location.search).get("look");
    if (look) setDesignOpen(look);
  }, [location.search]);
  // …and &at=<key> brings one of its choices into view.
  const lookAt = new URLSearchParams(location.search).get("at");
  const [respondId, setRespondId] = useState(null);
  const respondShown = useRef(false);
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("respond");
    if (!id) return;
    respondShown.current = false;
    setRespondId(id);
  }, [location.search]);
  // "send a signal" on a note's or a letter's notification, where its card can't show them (iOS, Notifications.swift): the signals open here (?signals=1), once.
  const [signalsAsked, setSignalsAsked] = useState(null);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (!params.has("signals")) return;
    setSignalsAsked({});
    params.delete("signals");
    navigate({ pathname: location.pathname, search: params.size ? `?${params}` : "", hash: location.hash }, { replace: true });
  }, [location.search]); // eslint-disable-line react-hooks/exhaustive-deps
  // An answer from the daily question comes along in the way here (us/question/QuestionCard.jsx): it goes into the field, once.
  const [carry, setCarry] = useState(null);
  useEffect(() => {
    if (!location.state?.carry) return;
    setEditing(null);
    setCarry({ text: location.state.carry });
    navigate({ pathname: location.pathname, search: location.search, hash: location.hash }, { replace: true, state: null });
  }, [location.state]); // eslint-disable-line react-hooks/exhaustive-deps
  const shell = useRef(null);
  useChatTone(shell, room.look, Boolean(first));
  // Where each message being sent was typed, until its row is on the screen (Thread, glide.js).
  const launches = useRef(new Map());
  const viewport = useRef(null);
  const field = useRef(null);
  const jumpRef = useRef(null);
  const app = isAppShell();
  const keys = useKeyboardLift({ shell, viewport, enabled: app && !messages.isPending });

  // The website: the chat fills exactly the space under the site's top bar, like an app screen: the
  // page itself never scrolls, only the messages do.
  useLayoutEffect(() => {
    if (app) return undefined;
    const place = () => {
      const bar = document.querySelector(".world-mast")?.getBoundingClientRect().bottom ?? 80;
      shell.current?.style.setProperty("--chat-top", `${Math.max(0, Math.round(bar))}px`);
    };
    place();
    window.addEventListener("resize", place);
    window.visualViewport?.addEventListener("resize", place);
    return () => {
      window.removeEventListener("resize", place);
      window.visualViewport?.removeEventListener("resize", place);
    };
  });
  // The app: a full screen from the status bar down. In Safari (and the Simulator) the keyboard
  // covers the page, so the chat follows what's actually visible; in the app the keyboard plugin
  // leaves the page alone and keyboard.js lifts the composer instead.
  useLayoutEffect(() => {
    const node = shell.current;
    const view = window.visualViewport;
    if (!app || !node) return undefined;
    const place = () => {
      node.style.setProperty("--chat-vv-h", `${Math.round(view ? view.height : window.innerHeight)}px`);
      node.style.setProperty("--chat-vv-top", `${Math.round(view ? Math.max(0, view.offsetTop) : 0)}px`);
    };
    place();
    view?.addEventListener("resize", place);
    view?.addEventListener("scroll", place);
    window.addEventListener("resize", place);
    return () => {
      view?.removeEventListener("resize", place);
      view?.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
    };
  }, [app, messages.isPending]);
  useMarkRead({ data: messages.data, enabled: Boolean(first) });

  useEffect(() => {
    document.title = "messages ♡";
    document.body.dataset.page = "chat";
    return () => {
      delete document.body.dataset.page;
    };
  }, []);
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(timer);
  }, [toast]);
  // A send that was cut off (the app closed mid-send) shows as not sent, with "try again".
  useEffect(() => {
    if (!first) return;
    const inFlight = new Set(
      queryClient
        .getMutationCache()
        .findAll({ status: "pending" })
        .map((mutation) => mutation.state.variables?.clientId)
        .filter(Boolean),
    );
    flatten(messages.data)
      .filter((m) => m.pending && !m.failed && !m.job && !inFlight.has(m.clientId))
      .forEach((m) => updateMessage(queryClient, m.id, (current) => ({ ...current, failed: true, failure: "failed" })));
  }, [Boolean(first)]); // eslint-disable-line react-hooks/exhaustive-deps

  const say = useCallback((words) => setToast(words), []);
  const doSend = useCallback(
    (message) => {
      haptic("light");
      // The source app's 30 signals an hour, counted on this phone (shared/taps.js canSignal).
      if (message.kind === "tap" && !canSignal(latest.current.list, latest.current.me)) return Promise.resolve(say(SIGNAL_CAP_WORDS));
      setReplyTo(null);
      const from = launchFrom(message, shell.current);
      if (launches.current.size > 20) launches.current.clear();
      if (from && message.clientId) launches.current.set(message.clientId, from);
      // Resolves once it's posted (or has failed), so a composer can keep several sends in order.
      return send.mutateAsync(message).catch(() => {});
    },
    [send, say],
  );

  // One stable set of actions for every message (so a message re-renders only when it changes).
  // Opened from a signal's notification ("Reply with…"): bring that signal into view once it's loaded.
  useEffect(() => {
    if (!respondId || respondShown.current || !list.some((m) => m.id === respondId)) return;
    respondShown.current = true;
    requestAnimationFrame(() => jumpRef.current?.(respondId, { align: "center", behavior: "auto" }));
    // Tidy the address (through the router, so a second "Reply with…" is still noticed).
    const params = new URLSearchParams(location.search);
    params.delete("respond");
    navigate({ pathname: location.pathname, search: params.size ? `?${params}` : "", hash: location.hash }, { replace: true });
  }, [respondId, list]); // eslint-disable-line react-hooks/exhaustive-deps
  const latest = useRef({});
  latest.current = { list, me, names, saved: savedIds, keep, send, messages, react, remove, queryClient, named, say };
  // (A heart, or a picture kept, while one is open full screen: what stands round it says so.)
  useEffect(() => refreshViewer(), [list, savedIds, names]);
  /** What the viewer says about a message's pictures and does with them (viewer.js), as the message is right now. */
  const pictures = (opened) => {
    const now = () => latest.current.list.find((m) => m.id === opened.id || (m.clientId && m.clientId === opened.clientId)) ?? opened;
    // (On its way still: nothing to do with it yet.)
    const sent = (m) => !m.pending && !m.failed && !m.locked && !String(m.id).startsWith("pending-");
    const partsOf = (m) => mediaItems(m).map((item) => item.part);
    return {
      about: () => aboutMessage(now(), now().sender === latest.current.me ? "you" : latest.current.names?.[now().sender]),
      actions: (i) => {
        const m = now(), parts = partsOf(m), item = mediaItems(m)[i];
        if (!sent(m) || !item) return null;
        return chatActions({ slide: item, here: parts[i], parts, kept: latest.current.saved?.get(m.id), mine: m.sender === latest.current.me, hearted: isHeart(m.reactions?.[latest.current.me]), can: { heart: true, reply: true, remove: true, save: canSaveItem(item), share: canShareItem(item) } });
      },
      mark: (i) => sent(now()) && isKept(latest.current.saved?.get(now().id), partsOf(now())[i]),
      onAction: (what, i) => {
        const m = now(), parts = partsOf(m), kept = latest.current.saved?.get(m.id), slide = { ...mediaItems(m)[i] };
        if (what === "heart") return void actions.heart(m);
        if (what === "keep") return latest.current.keep(m, { on: !isKept(kept, parts[i]), parts: [parts[i]] });
        if (what === "keep-all") return latest.current.keep(m, { on: keptOf(kept, parts).length < parts.length });
        if (what === "save") return saveSlide(slide, { at: m.createdAt, n: i });
        if (what === "share") return shareSlide(slide, { at: m.createdAt, n: i });
        closeViewer({ smooth: true });
        if (what === "reply") actions.reply(m);
        if (what === "delete") {
          haptic("warning");
          latest.current.remove.mutate(m, { onError: () => say("that couldn’t be deleted just now") });
        }
        return undefined;
      },
    };
  };
  const actions = useMemo(
    () => ({
      hold: (message, element) => {
        document.activeElement?.blur?.();
        setHeld({ message, element });
      },
      reply: (message) => {
        haptic("light");
        setEditing(null);
        setReplyTo(message);
      },
      jump: async (id, behavior = reducedMotion() ? "auto" : "smooth", quiet = false) => {
        let found = latest.current.list.some((m) => m.id === id);
        // The original may be further back than what's loaded: fetch older pages until it's there.
        for (let tries = 0; !found && tries < 8 && latest.current.messages.hasNextPage; tries++) {
          const result = await latest.current.messages.fetchNextPage();
          found = flatten(result.data).some((m) => m.id === id);
        }
        if (!found) return quiet || say("that one is too far back to find ♡");
        requestAnimationFrame(() => {
          jumpRef.current?.(id, { align: "center", behavior });
          if (quiet) return;
          setFlashId(id);
          setTimeout(() => setFlashId((current) => (current === id ? null : current)), 1600);
        });
      },
      // A view-once photo or video sent to me: shown once, full screen, then gone.
      openOnce: (message) => {
        const { queryClient: client } = latest.current;
        if (!message?.id || message.openedAt) return;
        haptic("light");
        const show = (slides, seen) => new Promise((resolve) => openViewer(slides, 0, { once: true, onClose: resolve, onSeen: seen }).then((viewer) => viewer ?? resolve(), resolve));
        openOnceMessage(client, message, show, { inApp: nativeViewer() }).catch(() =>
          say("that couldn’t open just now ♡ try again in a moment"),
        );
      },
      open: (slides, index, message = null) => {
        if (!slides[index]?.src && !slides[index]?.poster) return;
        const there = slides.filter((s) => s.src || s.poster);
        const at = slides.slice(0, index).filter((s) => s.src || s.poster).length;
        openViewer(there, at, message ? pictures(message) : {}).catch(() => say("that couldn’t open just now"));
      },
      // Double-tap a message: a red heart, or taking it back if it's already yours.
      heart: (message) => {
        const { me: mine } = latest.current;
        if (!message?.id) return;
        const on = !isHeart(message.reactions?.[mine]);
        if (on) haptic("light");
        latest.current.react.mutate({ id: message.id, emoji: on ? HEART : null, me: mine });
      },
      // Answering a signal: "send one back ♡" sends the same one ("partner B hugged you back"); "reply
      // with…" another ("partner B responded with a long hug"). `answers` is the key of theirs.
      tapBack: (key, answers = key, answering = null) => {
        setRespondId(null);
        if (!canSignal(latest.current.list, latest.current.me)) return latest.current.say(SIGNAL_CAP_WORDS);
        haptic("success");
        // A signal they named themselves carries its words inside the item.
        const own = latest.current.named?.find((s) => s.id === key);
        latest.current.send.mutate({ clientId: newClientId(), kind: "tap", body: key, answers, ...(answering ? { answering } : {}), ...(own ? { signal: { name: own.name, emoji: own.emoji, sound: own.sound, ...(own.colour ? { colour: own.colour } : {}) } } : {}) });
      },
      closeRespond: () => setRespondId(null),
      retry: (message) =>
        latest.current.send.mutate({
          clientId: message.clientId,
          kind: message.kind,
          body: message.body,
          media: message.media,
          replyTo: message.replyTo,
          ...(message.signal ? { signal: message.signal } : {}),
          ...(message.spoiler ? { spoiler: true } : {}),
          ...(message.spoilerCaption ? { spoilerCaption: true } : {}),
          ...(message.once ? { once: true } : {}),
          ...(message.answers ? { answers: message.answers, answering: message.answering } : {}),
        }),
      discard: (message) => discard(message),
      again: (message) => {
        haptic("light");
        sendMessageAgain(message).catch(() => {});
      },
      drop: (message) => latest.current.remove.mutate(message),
    }),
    [discard, say],
  );

  // The Home Screen widget "latest from them" opens the chat at its photo (?message=<id>), whether the chat was already open or not.
  // (?back=<id>: the page was loaded again while they read here, lib/here.js. The same, without a word or a light.)
  const reading = new URLSearchParams(location.search).get("back");
  const wanted = new URLSearchParams(location.search).get("message") ?? reading;
  useEffect(() => {
    if (!wanted || messages.isPending) return undefined;
    const go = () => {
      const params = new URLSearchParams(location.search);
      params.delete("message");
      params.delete("back");
      navigate({ pathname: location.pathname, search: params.size ? `?${params}` : "", hash: location.hash }, { replace: true });
      actions.jump(wanted, "auto", wanted === reading);
      // The tab may only just be coming back (world/KeptTabs.jsx) and put its old place back: look again until the message is on screen.
      const look = (tries) =>
        setTimeout(() => {
          const row = viewport.current?.querySelector(`.msg[data-id="${CSS.escape(wanted)}"]`)?.getBoundingClientRect();
          const box = viewport.current?.getBoundingClientRect();
          if (row && box && row.bottom > box.top && row.top < box.bottom) return;
          if (row?.height) jumpRef.current?.(wanted, { align: "center", behavior: "auto" });
          if (tries > 1) look(tries - 1);
        }, 250);
      look(4);
    };
    if (list.some((m) => m.id === wanted)) return void go();
    // It's just coming in, or further back than what's loaded.
    const timer = setTimeout(go, 1200);
    return () => clearTimeout(timer);
  }, [wanted, list, messages.isPending]); // eslint-disable-line react-hooks/exhaustive-deps

  /**
   * "+" in the hold menu: Apple's own emoji keyboard, for reacting with any emoji. App build 6 opens
   * it straight away (AppChatPlugin pickEmoji); elsewhere the hold menu's hidden field takes the
   * keyboard (focused in the same tap, as iOS requires) and its emoji key is one tap away.
   */
  const pickEmoji = (field) => {
    if (canPickEmoji()) return nativePickEmoji();
    return new Promise((resolve) => {
      if (!field) return resolve(null);
      let done = false;
      const finish = (emoji) => {
        if (done) return;
        done = true;
        field.removeEventListener("input", onInput);
        field.removeEventListener("blur", onBlur);
        field.value = "";
        field.blur();
        resolve(emoji);
      };
      const onInput = () => {
        const emoji = firstEmoji(field.value);
        if (emoji) finish(emoji);
        else field.value = "";
      };
      const onBlur = () => setTimeout(() => finish(null), 150);
      field.addEventListener("input", onInput);
      field.addEventListener("blur", onBlur);
      field.value = "";
      field.focus({ preventScroll: true });
    });
  };

  if (!chatAvailable())
    return (
      <div className="note-slip" role="status">
        <p>Your messages are sealed on your phones: open them in the ilov3u app ♡</p>
      </div>
    );
  if (messages.isPending) return <PageLoader />;
  if (messages.isError)
    return (
      <div className="note-slip" role="alert">
        <p>Your messages couldn’t load.</p>
        <button className="text-link" onClick={() => messages.refetch()}>
          Try again
        </button>
      </div>
    );

  const background = room.look["data-background"];

  return (
    <EmojiStage look={room.look} locked={Boolean(room.screen)}>
    <div ref={shell} className="chat" data-app={app || undefined} {...room.look} data-locked={room.screen ? "" : undefined}>
      {room.screen}
      <div className="chat__backdrop" aria-hidden="true" />
      <ChatHeader name={names[other]} app={app} onOpenDesign={() => setDesignOpen(true)} />
      <MessageScroller.Provider autoScroll defaultScrollPosition="end">
        <Thread
          list={list}
          me={me}
          other={other}
          names={names}
          reads={first?.reads}
          typing={live.typing}
          typingStyle={room.theirTyping}
          designs={room.designs}
          hasOlder={messages.hasNextPage}
          loadingOlder={messages.isFetchingNextPage}
          onOlder={() => loadOlder(messages)}
          actions={actions}
          flashId={flashId}
          respondId={respondId}
          saved={savedIds}
          viewport={viewport}
          jumpRef={jumpRef}
          launches={launches}
          host={shell}
          onWrite={() => (haptic("light"), field.current?.focus({ preventScroll: true }))}
        />
      </MessageScroller.Provider>
      {WALLPAPERS[background] && <p className="chat__credit">{WALLPAPERS[background].credit}</p>}
      <Composer
        onDraw={isNativeApp() ? () => navigate("/world/draw?to=chat") : undefined}
        names={names}
        me={me}
        fieldRef={field}
        replyTo={replyTo}
        editing={editing}
        carry={carry}
        signals={signalsAsked}
        onCancelReply={() => setReplyTo(null)}
        designs={room.designs}
        onCancelEdit={() => setEditing(null)}
        onSend={doSend}
        onEdit={(message, body, emoji) => {
          setEditing(null);
          haptic("light");
          edit.mutate({ message, body, emoji }, { onError: () => say("that edit didn’t save") });
        }}
        notifyTyping={live.notifyTyping}
        named={named}
        keys={app ? keys : null}
        messages={list}
      />
      {toast && (
        <p className="chat__toast" role="status">
          {toast}
        </p>
      )}
      {held &&
        // On <body>, above the tab bar, in a layer that carries the chat's look (theme, bubbles).
        createPortal(
          <div className="chat chat--layer" {...room.look}>
            <HoldMenu
          held={held}
          me={me}
          reactions={quickReactions(list, me, held.message.reactions?.[me])}
          saved={Boolean(savedIds?.has(held.message.id)) && keptOf(savedIds.get(held.message.id), mediaItems(held.message).map((item) => item.part)).length === mediaItems(held.message).length}
          onPickEmoji={pickEmoji}
          onClose={() => setHeld(null)}
          onReact={(emoji) => {
            haptic("light");
            react.mutate({ id: held.message.id, emoji, me });
          }}
          onReply={() => actions.reply(held.message)}
          onEdit={() => {
            setReplyTo(null);
            setEditing(held.message);
          }}
          onCopy={() =>
            navigator.clipboard
              ?.writeText(held.message.body)
              .then(() => say("copied ♡"))
              .catch(() => {})
          }
          onSavePhotos={() => {
            const message = held.message;
            withIt("photos", () => savePhotos(message), (error) => error?.code === "denied").then(
              (count) => count && said({ title: isNativeApp() ? "saved to your photos" : "saved", text: count > 1 ? `${count} of them` : "on this phone", thumbs: mediaItems(message).slice(0, 3).map((item) => mediaSrc(item.type === "video" ? item.poster : { ...item, url: item.thumb ?? item.url })), mark: "photos" }),
              (error) => (error?.code === "cancelled" ? null : say("that couldn’t be saved just now")),
            );
          }}
          onReport={() => navigate(`/world/me/report?item=${encodeURIComponent(held.message.id)}`)}
          onHide={() => {
            const message = held.message;
            haptic("light");
            hide.mutate(message, { onSuccess: () => say("hidden on your phones ♡"), onError: () => say("that couldn’t be hidden just now") });
          }}
          onSave={() => keep(held.message)}
          onDelete={() => {
            const message = held.message;
            if (message.pending || message.failed || String(message.id).startsWith("pending-")) return discard(message);
            haptic("warning");
            if (editing?.id === message.id) setEditing(null);
            remove.mutate(message, { onError: () => say("that couldn’t be deleted just now") });
          }}
            />
          </div>,
          document.body,
        )}
      {designOpen && (
        <ChatLook
          key={`${designOpen}|${lookAt ?? ""}`}
          prefs={prefs}
          name={names[other]}
          tab={typeof designOpen === "string" ? designOpen : undefined}
          at={lookAt}
          onClose={() => setDesignOpen(false)}
        />
      )}
    </div>
    </EmojiStage>
  );
}
