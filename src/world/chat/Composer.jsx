// Where they write. Left to right: the plus (photos and videos, a love note), the secret switch (an eye: open,
// the words go as they are; closed, they go as a spoiler), the field with the quick-signal heart inside
// it on the left ("♥ say something…") and the GIFs on its right, and the voice note button, which becomes send
// while there are words or pictures. The field grows line by line, and a long message can have the whole page
// (bigField.js). Emoji, stickers and Genmoji come from the iPhone's own
// keyboard: in the app the field is a plain-text contenteditable (RichField.jsx), so the keyboard
// offers stickers and Genmoji; each one is lifted out of the words into the tray and goes as its own
// sticker message. Pasted pictures join the tray too (a copied sticker as a sticker). The couple's own emoji and the GIFs
// open in the keyboard's place (emoji/Dock.jsx).
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ALBUM_MAX, newClientId } from "../../lib/chat.js";
import { firstWords, keepFirstWords } from "../../lib/firstWords.js";
import { keepWords, keptWords } from "../../lib/here.js";
import { useBigField, usePull } from "./bigField.js";
import { partsOf } from "./longText.js";
import { lonelySongLink } from "../../../shared/songLinks.js";
import { haptic, isAppShell, tapFeedback } from "../../lib/native.js";
import { isFilm, release, takeFiles, whyNot } from "./attachments.js";
import { onPick as onPicked, pickPhotos, sendsByItself } from "../../lib/sendJobs.js";
import { createDust } from "./dust.js";
import { clock } from "./media.jsx";
import { snippetOf } from "./Message.jsx";
import GifPicker from "./GifPicker.jsx";
import Dock from "./emoji/Dock.jsx";
import MakeEmoji from "./emoji/MakeEmoji.jsx";
import OursSheet from "./emoji/OursSheet.jsx";
import { EmojiText, Layer, useOurs } from "./emoji/EmojiText.jsx";
import { putEmoji, takeBack, takeUp, wordsBefore } from "./emoji/field.js";
import { usedLately } from "./emoji/keep.js";
import { completeEmoji, emojiMapFor, emojiParts, suggestEmoji, typedQuery } from "../../../shared/emoji.js";
import { RichField, looksLikeSticker, setText as setFieldText, stickerPng } from "./RichField.jsx";
import PlusMenu from "./PlusMenu.jsx";
import Recorder from "./Recorder.jsx";
import { Ring } from "./Going.jsx";
import { ChatIcon } from "./parts.jsx";
import { grow } from "./glide.js";
import SignalPicker from "./SignalPicker.jsx";
import { RedHeart } from "./signals.jsx";
import { usePaid } from "../plus/usePlus.js";
import { useRoom } from "../plus/room.jsx";
import { EyeShut } from "./spoiler.jsx";
import { usePeople } from "../../lib/session.js";
import { localStore } from "../../lib/deviceUser.js";
import { mediaUrl } from "../../lib/media.js";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api.js";
import { withIt } from "../../shared/ask/index.js";
import { openMicrophone } from "../../lib/shrineAudio.js";

const MAX_VOICE_SECONDS = 120;
const CAPTION_MAX = 500;
const TEXT_MAX = 4000;
const finePointer = () => window.matchMedia?.("(pointer: fine)").matches;
const STICKERS_MAX = 10;

/** The rich field (stickers and Genmoji from the keyboard) is the app's; `ilov3u:plain-field` = "1" turns it off. */
function richFieldWanted() {
  if (!isAppShell()) return false;
  try {
    return localStore.getItem("ilov3u:plain-field") !== "1";
  } catch {
    return true;
  }
}

/** 32 bars from a recording, for the little waveform. */
async function peaksOf(blob) {
  try {
    const context = new (window.AudioContext || window.webkitAudioContext)();
    const audio = await context.decodeAudioData(await blob.arrayBuffer());
    const data = audio.getChannelData(0);
    const size = Math.floor(data.length / 32) || 1;
    const bars = Array.from({ length: 32 }, (_, i) => {
      let max = 0;
      for (let j = i * size; j < Math.min(data.length, (i + 1) * size); j += 16) max = Math.max(max, Math.abs(data[j]));
      return max;
    });
    context.close?.();
    const top = Math.max(...bars) || 1;
    return bars.map((bar) => Math.round((bar / top) * 100) / 100);
  } catch {
    return undefined;
  }
}

/** A dashed ring with a 1 in it: view once. */
function OnceGlyph({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9.6" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3.1 2.3" />
      <path d="M10.2 9.3 12.7 7.6v8.9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Picked photos and videos, waiting above the field until they're sent, with two switches:
 * "spoiler" (the photos blurred under dust until tapped) and "view once" (they can open
 * it once, then it's gone), never both. The caption has its own switch: the field's eye. The
 * thumbnails show what's on: blurred, and a ① on each.
 */
/** Its small picture the moment there is one; a thin ring on it for as long as it's being got ready. */
function TrayPicture({ attachment: a }) {
  const src = a.type === "video" ? (a.poster?.previewUrl ?? a.previewUrl) : a.previewUrl;
  if (a.type === "sticker") return <img src={src} alt="" draggable="false" />;
  return (
    <>
      {src && <img key="picture" className="snd-came" src={src} alt="" draggable="false" />}
      <span className="snd-ready" data-bare={!src || undefined} data-done={!a.getting || undefined} role={a.getting ? "img" : undefined} aria-label={a.getting ? "getting it ready" : undefined}>
        <Ring value={a.getting ? (a.progress ?? 0) : 100} size={30} width={2} />
      </span>
    </>
  );
}

function Tray({ attachments, onRemove, spoiler, once, onToggle }) {
  const photos = attachments.some((a) => a.type !== "sticker");
  return (
    <div className="tray-wrap">
      {photos && (
        <div className="tray__options" role="group" aria-label="How they're sent">
          <button type="button" className="tray__option" data-option="spoiler" aria-pressed={spoiler} onClick={() => onToggle("spoiler")}>
            <EyeShut size={17} /> spoiler
          </button>
          <button type="button" className="tray__option" data-option="once" aria-pressed={once} onClick={() => onToggle("once")}>
            <OnceGlyph /> view once
          </button>
        </div>
      )}
      <div className="tray" role="list" aria-label={`${attachments.length} of ${ALBUM_MAX} attached`} data-spoiler={spoiler || undefined} data-once={once || undefined}>
        {attachments.map((a) => (
          <span key={a.id} className="tray__item" role="listitem" data-type={a.type} aria-label={a.type === "sticker" ? "a sticker" : undefined}>
            <TrayPicture attachment={a} />
            {a.type === "video" && a.duration > 0 && (
              <span className="tray__duration" aria-hidden="true">
                <ChatIcon name="play" size={10} stroke={2.4} /> {clock(a.duration)}
              </span>
            )}
            {once && a.type !== "sticker" && (
              <span className="tray__once" aria-hidden="true">
                <OnceGlyph size={13} />
              </span>
            )}
            <button type="button" className="tray__remove" aria-label="Remove" onClick={() => onRemove(a.id)}>
              <ChatIcon name="close" size={12} stroke={2.6} />
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * The field's hint, always on one line: at the field's own size
 * when it fits, smaller when it doesn't (down to 11 px), and only then cut short with "…".
 */
function Hint({ text }) {
  const node = useRef(null);
  useLayoutEffect(() => {
    const hint = node.current;
    if (!hint) return undefined;
    const fit = () => {
      hint.style.fontSize = "";
      const style = getComputedStyle(hint);
      const pad = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      const room = hint.clientWidth - pad;
      const need = hint.scrollWidth - pad;
      if (room > 0 && need > room) hint.style.fontSize = `${Math.max(11, Math.floor((parseFloat(style.fontSize) * room * 2) / need) / 2)}px`;
    };
    fit();
    if (typeof ResizeObserver === "undefined") return undefined;
    const watch = new ResizeObserver(fit);
    watch.observe(hint);
    return () => watch.disconnect();
  }, [text]);
  return (
    <span ref={node} className="composer__placeholder" aria-hidden="true">
      {text}
    </span>
  );
}

/** `shown` stays true for `ms` after `on` turns false. */
function useLeaving(on, ms) {
  const [shown, setShown] = useState(on);
  useEffect(() => {
    if (on) {
      setShown(true);
      return undefined;
    }
    const gone = setTimeout(() => setShown(false), ms);
    return () => clearTimeout(gone);
  }, [on, ms]);
  return { shown: on || shown };
}

/** GIFs, their own emoji, or, while either is open, the way back to the keyboard: one gives way to the other. */
const GifIcon = ({ gif, open }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-show={open ? "keys" : gif ? "gif" : "face"}>
    <g data-is="gif">
      <rect x="3.2" y="5.5" width="17.6" height="13" rx="4" />
      <path d="M10 10.3c-1.6-1.3-4-.5-4 1.7s2.5 3 4 1.7V12H8.7M12.5 9.8v4.4M15 14.2V9.8h3M15 12.1h2.4" strokeWidth="1.5" />
    </g>
    <g data-is="face">
      <path d="M20.3 12.5A8.3 8.3 0 1 0 12.5 20.3c.5-4.4 3.4-7.3 7.8-7.8ZM12.5 20.3l7.8-7.8" />
      <path d="M8.3 13.5c.6 1.3 1.7 2 3 2.1M8.9 9.7h.01M14.5 9.7h.01" strokeWidth="2" />
    </g>
    <g data-is="keys">
      <rect x="3" y="6" width="18" height="12.4" rx="3.4" />
      <path d="M7 10h.01M10.4 10h.01M13.7 10h.01M17 10h.01" strokeWidth="2" />
      <path d="M8.5 14.4h7" />
    </g>
  </svg>
);
/** An eye that closes: the lids are the same lines, moved. */
const EyeIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <g className="eye__open">
      <path d="M3 12s3.3-6 9-6 9 6 9 6-3.3 6-9 6-9-6-9-6Z" />
      <circle cx="12" cy="12" r="2.8" />
    </g>
    <g className="eye__shut">
      <path d="M3.4 10.5c2.2 3 5.2 4.7 8.6 4.7s6.4-1.7 8.6-4.7M6 13.6l-1.8 2.1M9.7 15.1l-.7 2.7M14.3 15.1l.7 2.7M18 13.6l1.8 2.1" />
    </g>
  </svg>
);

/** The keyboard's backspace, while the list is in its place: once a tap, on and on while it's held. */
function TakeBack({ off, onTake }) {
  const timer = useRef(0);
  const stop = () => {
    clearTimeout(timer.current);
    clearInterval(timer.current);
  };
  useEffect(() => stop, []);
  useEffect(() => {
    if (off) stop();
  }, [off]);
  return (
    <button
      type="button"
      className="dock__back"
      aria-label="delete"
      data-off={off || undefined}
      tabIndex={off ? -1 : 0}
      onPointerDown={(event) => {
        event.preventDefault();
        haptic("light");
        onTake();
        stop();
        timer.current = setTimeout(() => (timer.current = setInterval(onTake, 90)), 420);
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => event.key === "Enter" && onTake()}
    >
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 5.5h9.5a2.5 2.5 0 0 1 2.5 2.5v8a2.5 2.5 0 0 1-2.5 2.5H9L2.8 12 9 5.5ZM11.5 9.5l5 5M16.5 9.5l-5 5" />
      </svg>
    </button>
  );
}

/** What a pull needs on its element; `pulled` is for the click after it. */
const handleOf = ({ pulled, ...events }) => events;

/** While the eye is shut, a faint drift of spoiler dust behind the words partner A is writing. */
function FieldDust() {
  const canvas = useRef(null);
  useEffect(() => {
    if (!canvas.current) return undefined;
    const dust = createDust(canvas.current, {
      density: 0.035,
      stillDensity: 0.06,
      max: 1400,
      speed: [5, 12],
      alpha: 0,
      color: () => getComputedStyle(canvas.current).color,
    });
    dust.fadeTo(1, 300);
    return () => dust.destroy();
  }, []);
  return <canvas ref={canvas} className="composer__dust" aria-hidden="true" />;
}

const TAB = "chat-picker"; // which of the two was open last, on this phone
const lastTab = () => {
  try {
    return localStore.getItem(TAB) === "ours" ? "ours" : "gif";
  } catch {
    return "gif";
  }
};

export default function Composer({ names, me, replyTo, editing, onCancelReply, onCancelEdit, onSend, onEdit, notifyTyping, fieldRef, designs, named = [], onDraw, keys, messages = [], carry, signals }) {
  // What they wrote while they waited for their person (lib/firstWords.js) stands here once, until the first message goes.
  // (So does what stood here unsent when the page had to be loaded again: lib/here.js.)
  const [early0] = useState(firstWords);
  const [first] = useState(() => early0 || keptWords());
  const [text, setText] = useState(first);
  const [attachments, setAttachments] = useState([]);
  const [panel, setPanel] = useState(null); // signals | gif
  // The picker's tab: the one that was open last; the couple's own emoji when there are no GIFs.
  const [pickTab, setPickTab] = useState(lastTab);
  const [making, setMaking] = useState(null); // { paper, first, into: "list" | "field" }
  const [coming, setComing] = useState(null); // a new one still on its way to the list
  const [used, setUsed] = useState([]);
  const [before, setBefore] = useState(""); // the words up to the caret
  const ours = useOurs();
  const paid = usePaid();
  // Their room for photos and films is full: a new one waits (plus/room.jsx). Off, there's always room.
  const photoRoom = useRoom();
  const [busy, setBusy] = useState("");
  const [hint, setHint] = useState("");
  const [recording, setRecording] = useState(null); // { recorder, started, mic }
  const [opening, setOpening] = useState(false); // the microphone was asked for
  // Spoilers: the tray's switch hides the photos; the eye hides the words (a text,
  // or a caption). View once is the tray's other switch (never with spoiler). All three are off
  // again after each send.
  const [hidePhotos, setHidePhotos] = useState(false);
  const [hideWords, setHideWords] = useState(false);
  const [once, setOnce] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const ownField = useRef(null);
  const [rich] = useState(richFieldWanted);
  const [focused, setFocused] = useState(false);
  const field = fieldRef ?? ownField;
  const root = useRef(null);
  const picker = useRef(null);
  const chunks = useRef([]);
  const draft = useRef(first);
  // The other person's user id (null until they join).
  const other = usePeople().partner?.id ?? null;

  useEffect(() => {
    if (!hint) return undefined;
    const timer = setTimeout(() => setHint(""), 4200);
    return () => clearTimeout(timer);
  }, [hint]);
  useEffect(() => {
    if (replyTo) field.current?.focus({ preventScroll: true });
  }, [replyTo, field]);
  // An answer from the daily question carried here (ChatPage `carry`): quoted in the field, before what already stood there.
  useEffect(() => {
    if (!carry) return;
    const words = carry.text + (draft.current ?? text);
    if (draft.current !== null) draft.current = words;
    setText(words);
    setPanel(null);
    requestAnimationFrame(() => {
      const node = field.current;
      node?.focus({ preventScroll: true });
      if (rich) setFieldText(node, words, { emoji: ours.byName });
      else node?.setSelectionRange?.(carry.text.length, carry.text.length);
    });
  }, [carry]); // eslint-disable-line react-hooks/exhaustive-deps
  // Editing puts the message's words in the field (and puts partner A's draft back afterwards).
  useEffect(() => {
    setBefore("");
    if (editing) {
      draft.current = text;
      setText(asNow(editing));
      if (rich) setFieldText(field.current, asNow(editing), { emoji: ours.byName });
      setPanel(null);
      requestAnimationFrame(() => {
        const node = field.current;
        node?.focus({ preventScroll: true });
        if (rich) setFieldText(node, asNow(editing), { emoji: ours.byName });
        else node?.setSelectionRange?.(node.value.length, node.value.length);
      });
    } else if (draft.current !== null) {
      setText(draft.current ?? "");
      if (rich) setFieldText(field.current, draft.current ?? "", { emoji: ours.byName });
      draft.current = null;
    }
  }, [editing]); // eslint-disable-line react-hooks/exhaustive-deps
  const early = useRef(Boolean(early0));
  useEffect(() => {
    if (!early.current || editing) return;
    keepFirstWords(text);
    early.current = Boolean(text);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const timer = setTimeout(() => keepWords(editing ? draft.current : text), 300);
    return () => clearTimeout(timer);
  }, [text, editing]);
  // Local development only: ?focus=1 raises the keyboard, so the Simulator can test the composer.
  useEffect(() => {
    if (import.meta.env.DEV && new URLSearchParams(window.location.search).has("focus")) setTimeout(() => field.current?.focus(), 600);
  }, [field]);
  const { long, page, setPage } = useBigField({ root, field, text });
  const pull = usePull(() => setPage(true), () => setPage(false));
  const turn = () => {
    if (pull.pulled()) return;
    haptic("light");
    setPage(!page);
  };
  useEffect(() => {
    if (!recording) return undefined;
    const timer = setInterval(() => {
      const seconds = (Date.now() - recording.started) / 1000;
      setElapsed(seconds);
      if (seconds >= MAX_VOICE_SECONDS) stopRecording(true);
    }, 250);
    return () => {
      clearInterval(timer);
      // Off to another tab in the middle of one: the microphone never stays open behind their back.
      if (recording.recorder.state !== "recording") return;
      recording.recorder.stop();
      recording.mic.release();
      setRecording(null);
    };
  }, [recording]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => attachments.forEach(release), []); // eslint-disable-line react-hooks/exhaustive-deps


  const toggle = (name) => {
    setPanel((current) => (current === name ? null : name));
    field.current?.blur();
    tapFeedback();
  };
  /** The words of a message being edited, each emoji by the name it has today. */
  function asNow(message) {
    const words = message.body ?? "";
    if (!message.emoji) return words;
    return emojiParts(words, message.emoji, ours.byId)
      .map((part) => (typeof part === "string" ? part : `:${ours.byId.get(part.id).name}:`))
      .join("");
  }
  // The list and the keyboard trade places: the same button goes there and back.
  const pickerOpen = panel === "gif";
  const togglePicker = () => {
    haptic("light");
    if (pickerOpen) return void takeUp(field.current);
    setUsed(usedLately(messages, me));
    setPanel("gif");
    field.current?.blur();
  };
  // Asked for from outside (ChatPage `?signals=1`): the signals are open.
  useEffect(() => {
    if (signals) setPanel("signals");
  }, [signals]);
  // A tap on the messages puts it away, as it does the keyboard.
  useEffect(() => {
    if (!pickerOpen) return undefined;
    const chat = root.current?.closest(".chat");
    const tap = (event) => event.target.closest?.(".chat__scroller, .chat__head") && !event.target.closest("button, a, .cemoji, .tile") && setPanel(null);
    chat?.addEventListener("click", tap);
    return () => chat?.removeEventListener("click", tap);
  }, [pickerOpen]);
  // Another tab of the app came to the front: nothing of this one stays open over it.
  useEffect(
    () => () => {
      setPanel(null);
      setMaking(null);
    },
    [],
  );

  /** A sticker or Genmoji from the keyboard (or a pasted sticker): a chip in the tray, sent as its own message. */
  function addSticker(picture) {
    if (attachments.filter((a) => a.type === "sticker").length >= STICKERS_MAX) return setHint("that’s a lot of stickers at once ♡ send these first.");
    haptic("light");
    setAttachments((current) => [...current, { id: `s${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, type: "sticker", file: picture.file, width: picture.width, height: picture.height, alt: picture.alt, mime: "image/png", previewUrl: URL.createObjectURL(picture.file) }]);
  }

  /** Pasted or dropped pictures: a copied sticker (small, see-through) as a sticker, the rest as photos. */
  async function addPasted(files) {
    const photos = [];
    for (const file of files) {
      if (await looksLikeSticker(file)) {
        const png = await stickerPng(file).catch(() => null);
        if (png) {
          addSticker(png);
          continue;
        }
      }
      photos.push(file);
    }
    if (photos.length) addFiles(photos);
  }

  const inTray = useRef(attachments); // (there at once, also before it's drawn)
  inTray.current = attachments;
  const add = (more) => {
    if (!more.length) return;
    inTray.current = [...inTray.current, ...more];
    setAttachments((current) => [...current, ...more]);
  };
  const sent = useRef(new Set()); // the ones that left with a message: theirs now
  const roomLeft = () => ALBUM_MAX - inTray.current.filter((a) => a.type !== "sticker").length;
  /** More is known of one in the tray: its picture, its length, that it's ready, or why it can't come. */
  const known = (id, next) => {
    const why = next.failed ? whyNot(next.failed) : next.error;
    if (!inTray.current.some((a) => a.id === id)) {
      if (sent.current.has(id)) return;
      if (next.failed) setHint(why);
      else if (!why && !next.native) release(next);
      return;
    }
    if (why) setHint(why);
    setAttachments((current) => (why ? current.filter((a) => a.id !== id) : current.map((a) => (a.id === id ? next : a))));
  };
  const knownNow = useRef(known);
  knownNow.current = known;
  useEffect(() => onPicked((pick) => knownNow.current(pick.id, pick)), []);

  /** iOS's own picker in the app (the photos are in the tray as it closes), the browser's elsewhere. */
  async function choose() {
    if (!sendsByItself()) return picker.current?.click();
    const room = roomLeft();
    if (room <= 0) return setHint(`up to ${ALBUM_MAX} at a time ♡`);
    const chosen = await pickPhotos(room).catch(() => setHint("your photos didn’t open. try again in a moment?") ?? []);
    return add(chosen);
  }

  async function addFiles(files) {
    const list = [...files].filter((file) => file.type.startsWith("image/") || isFilm(file) || /\.(heic|jpe?g|png|webp|gif)$/i.test(file.name ?? ""));
    if (!list.length) return;
    const room = roomLeft();
    if (room <= 0) return setHint(`up to ${ALBUM_MAX} at a time ♡`);
    if (list.length > room) setHint(`up to ${ALBUM_MAX} at a time ♡ the first ${room} are in.`);
    setPanel(null);
    const taken = takeFiles(list.slice(0, room), (id, next) => knownNow.current(id, next));
    add(Array.isArray(taken) ? taken : await taken);
  }

  function remove(id) {
    release(inTray.current.find((a) => a.id === id));
    setAttachments((current) => current.filter((a) => a.id !== id));
  }

  function clearAfterSend() {
    // Words alone are with them in a moment, and end "typing…" there; photos take longer to go up.
    notifyTyping("", { sent: !attachments.length });
    setText("");
    if (rich) setFieldText(field.current, "");
    if (page) setPage(false);
    setAttachments([]);
    setHidePhotos(false);
    setHideWords(false);
    setOnce(false);
  }

  function send({ sure = false } = {}) {
    // The tray's switches only count while there are photos in it; the eye counts for any words.
    const hasPhotos = attachments.some((a) => a.type !== "sticker");
    const asOnce = once && hasPhotos;
    const body = text.trim();
    if (editing) {
      if (editing.kind === "text" && body.length > TEXT_MAX) return setHint(`a message holds ${TEXT_MAX.toLocaleString("en-GB")} characters, and this one has ${body.length.toLocaleString("en-GB")}.`);
      if (editing.kind === "text" && !body) return setHint("a message can’t be empty ♡ delete it instead?");
      if (body !== asNow(editing).trim()) {
        const words = editing.kind === "text" ? body : body.slice(0, CAPTION_MAX);
        onEdit(editing, words, emojiMapFor(words, ours.list));
      }
      else onCancelEdit();
      notifyTyping("");
      return;
    }
    // (Still being got ready is no reason to wait: that goes on behind the message.)
    // (They stay in the tray, and go by themselves once there's room.)
    if (hasPhotos && !sure && !photoRoom.may({ kept: () => send({ sure: true }), say: setHint })) return;
    // Stickers go first, each as its own little message; then the photos (with the words as their
    // caption) or the words. A reply quotes only the first thing sent.
    const stickers = attachments.filter((a) => a.type === "sticker");
    const photos = attachments.filter((a) => a.type !== "sticker");
    photos.forEach((a) => sent.current.add(a.id));
    let quote = replyTo;
    const next = () => {
      const value = quote;
      quote = null;
      return value;
    };
    // Each one shows at once; each is posted only after the one before it (`after`), so the order holds.
    let after = null;
    const go = (message) => {
      // The couple-made emoji its words mean (request 409): `:name:` stays in the words.
      const emoji = message.body ? emojiMapFor(message.body, ours.list) : null;
      const sent = onSend({ ...message, ...(emoji ? { emoji } : {}), ...(after ? { after } : {}) });
      after = Promise.resolve(sent);
    };
    for (const sticker of stickers) go({ clientId: newClientId(), kind: "sticker", body: "", sticker, replyTo: next() });
    if (photos.length) {
      // A view-once goes without a caption (its words follow as their own message).
      const caption = body.length <= CAPTION_MAX && !asOnce ? body : "";
      go({
        clientId: newClientId(),
        kind: "image",
        body: caption,
        attachments: photos,
        replyTo: next(),
        ...(hidePhotos && !asOnce ? { spoiler: true } : {}),
        ...(hideWords && caption ? { spoilerCaption: true } : {}),
        ...(asOnce ? { once: true } : {}),
      });
      if (body && !caption) for (const part of partsOf(body, TEXT_MAX)) go({ clientId: newClientId(), kind: "text", body: part, replyTo: null, behindPhotos: true, ...(hideWords ? { spoiler: true } : {}) });
    } else if (body && !hideWords && lonelySongLink(body)) {
      // One music link and nothing else: a song card. It holds the link only; each phone fetches
      // the title, cover and preview itself (lib/songCard.js), so the server never learns the song.
      go({ clientId: newClientId(), kind: "song", body: "", media: { url: lonelySongLink(body).url }, replyTo: next() });
    } else if (body) for (const part of partsOf(body, TEXT_MAX)) go({ clientId: newClientId(), kind: "text", body: part, replyTo: next(), ...(hideWords ? { spoiler: true } : {}) });
    if (!stickers.length && !photos.length && !body) return;
    clearAfterSend();
    tapFeedback();
  }

  async function startRecording() {
    setHint("");
    setPanel(null);
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return setHint("voice notes aren’t supported on this device.");
    if (opening) return;
    setElapsed(0);
    setOpening(true); // the field answers the finger at once, not when the microphone is ready
    try {
      // iOS's own question comes at once; refused before, the small sheet does, and it records when they're back.
      const mic = await withIt("microphone", () => openMicrophone(), (error) => error?.name === "NotAllowedError");
      if (!mic) return;
      const { stream } = mic;
      const type = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find((t) => MediaRecorder.isTypeSupported(t));
      let recorder;
      try {
        recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
        chunks.current = [];
        recorder.ondataavailable = (event) => event.data.size && chunks.current.push(event.data);
        recorder.start(250);
      } catch (error) {
        mic.release();
        throw error;
      }
      haptic("medium");
      setRecording({ recorder, mic, started: Date.now() });
    } catch (error) {
      console.warn("[voice note]", error?.name, error?.message);
      setHint("the microphone didn’t start. is a call or another recording on? try again in a moment.");
    } finally {
      setOpening(false);
    }
  }

  function stopRecording(sendIt) {
    const current = recording;
    if (!current) return;
    setRecording(null);
    const seconds = (Date.now() - current.started) / 1000;
    current.recorder.onstop = async () => {
      current.mic.release();
      if (!sendIt) return;
      if (seconds < 0.8) return setHint("hold on a little longer to record ♡");
      const mime = (current.recorder.mimeType || "audio/mp4").split(";")[0];
      const blob = new Blob(chunks.current, { type: mime });
      setBusy("sending your voice note…");
      try {
        const file = new File([blob], `voice.${mime.includes("webm") ? "webm" : "m4a"}`, { type: mime });
        const peaks = await peaksOf(blob);
        // It shows at once (this phone's own copy) and is sealed and uploaded as it sends (lib/chat.js).
        onSend({
          clientId: newClientId(),
          kind: "voice",
          body: "",
          voice: { file, mime, previewUrl: URL.createObjectURL(blob), duration: Math.min(MAX_VOICE_SECONDS, Math.max(0.8, seconds)), ...(peaks ? { peaks } : {}) },
          replyTo,
        });
      } catch (error) {
        setHint(error?.message ?? "that voice note couldn’t be sent.");
      } finally {
        setBusy("");
      }
    };
    current.recorder.stop();
  }

  // The recorder leaves the field a moment after it stops, so it can fold away.
  const recorder = useLeaving(Boolean(recording) || opening, 220);
  const ready = attachments.length > 0;
  const photosReady = attachments.some((a) => a.type !== "sticker");
  const hasText = text.trim().length > 0;
  const typingNow = focused || hasText;
  const canSend = hasText || ready || Boolean(editing);
  const keepFocus = (event) => event.preventDefault();
  /** Puts words in the field (an emoji's `:name:`), as if typed. */
  const putText = (value) => {
    setText(value);
    if (rich) setFieldText(field.current, value);
    if (!editing) notifyTyping(value);
  };
  // Typing `:na` (request 409): the couple's own emoji that match, over the field's edge; none, and it can be made.
  const typed = !editing || editing.kind === "text" || editing.kind === "image" ? typedQuery((rich ? (text ? before : "") : text).toLowerCase()) : null;
  const suggestions = typed ? suggestEmoji(typed.query, ours.list) : [];
  const makeable = typed && !suggestions.length && typed.query.length > 2 && !/^(.)\1+$/.test(typed.query) && /[a-z]/.test(typed.query) ? typed.query : "";
  /** One of theirs at the caret, over the `typed` letters it was found by. */
  const putOne = (emoji, letters = 0) => {
    if (rich) return putEmoji(field.current, emoji, { typed: letters });
    putText(letters ? completeEmoji(text, text.length - letters, emoji.name) : `${text && !/\s$/.test(text) ? `${text} ` : text}:${emoji.name}: `);
    return null;
  };
  const startMaking = (paper, first, into) => {
    if (into === "field") keys?.dock(keys.tall()); // the composer stays where the keyboard had it
    setMaking({ paper, first, into, typed: typed ? typed.query.length + 1 : 0 });
  };
  /** Where the new one goes: its tile in the list, or the words it was made for. */
  const made = async (id, name) => {
    const emoji = { id, name, url: mediaUrl(`media:${id}`, "full") };
    if (making.into === "field") {
      const node = putOne(emoji, making.typed);
      node?.classList.remove("cemoji--fresh");
      if (node) node.style.opacity = 0;
      takeUp(field.current);
      await node?.decode?.().catch(() => {});
      return { node, keyboard: true, landed: () => node && (node.style.opacity = "") };
    }
    setComing(id);
    const tile = await new Promise((resolve) => {
      const look = (left) => {
        const found = document.querySelector(`.otile[data-spot="mine:${id}"] img`);
        if (found || !left) resolve(found);
        else requestAnimationFrame(() => look(left - 1));
      };
      look(40);
    });
    await tile?.decode?.().catch(() => {});
    return {
      node: tile,
      landed: () => {
        setComing(null);
        tile?.animate?.([{ transform: "scale(1)" }, { transform: "scale(1.16)", offset: 0.4 }, { transform: "none" }], { duration: 300, easing: "ease-out" });
      },
    };
  };
  // request 445 A6: without KLIPY's key (GET /me/klipy answers 503) there's no GIF tab at all; it comes
  // back by itself once the key is set (the same question GifPicker asks, asked again every 10 minutes).
  const gifConfig = useQuery({ queryKey: ["me", "chat", "klipy"], queryFn: () => api("/me/klipy"), staleTime: 10 * 60_000, retry: false, meta: { persist: false } });
  const gifsOn = Boolean(gifConfig.data?.key || gifConfig.data?.fixture);
  const tab = gifsOn ? pickTab : "ours";
  const pickFrom = (key) => {
    haptic("light");
    setPickTab(key);
    try {
      localStore.setItem(TAB, key);
    } catch {
      // Not kept: GIFs first again next time.
    }
  };
  const canTakeBack = text.length > 0;
  const replyName = replyTo ? (replyTo.sender === me ? "your message" : names?.[other]) : "";
  // The reply bar and the photo tray open from nothing (glide.js grow), rather than popping in.
  const hasContext = Boolean(replyTo || editing);
  const hasTray = ready && !editing;
  useLayoutEffect(() => {
    if (hasContext) grow(root.current?.querySelector(".composer__context"), 0);
  }, [hasContext]);
  useLayoutEffect(() => {
    if (hasTray) grow(root.current?.querySelector(".tray-wrap"), 0);
  }, [hasTray]);
  // Over the limit, the words go as several messages, in order (longText.js).
  const many = !editing && text.length > TEXT_MAX ? partsOf(text.trim(), TEXT_MAX).length : 1;
  const placeholder = editing?.kind === "image" ? "add a caption" : hideWords && !editing ? "secret ? (>ᴗ•)" : photosReady ? "add a caption…" : "say something…";

  // What the plus holds, in the order it's used.
  const closePlus = useCallback(() => setPanel((now) => (now === "plus" ? null : now)), []);
  const extras = [
    { key: "photos", label: "photos & videos", disabled: attachments.length >= ALBUM_MAX, onPick: () => photoRoom.may({ kept: choose, say: setHint }) && choose() },
    ...(onDraw ? [{ key: "draw", label: "draw a love note", onPick: onDraw }] : []),
  ];

  return (
    <div
      ref={root}
      className="composer"
      data-panel={panel || undefined}
      data-typing={typingNow || undefined}
      data-page={page || undefined}
      onDragOver={(event) => event.dataTransfer?.types?.includes("Files") && event.preventDefault()}
      onDrop={(event) => {
        if (!event.dataTransfer?.files?.length) return;
        event.preventDefault();
        addPasted([...event.dataTransfer.files]);
      }}
    >
      {panel === "signals" && (
        <SignalPicker
          named={named}
          paid={paid}
          onClose={() => setPanel((now) => (now === "signals" ? null : now))}
          onPick={(tap) => onSend({ clientId: newClientId(), kind: "tap", body: tap.key, ...(tap.named ? { signal: { name: tap.named.name, emoji: tap.named.emoji, sound: tap.named.sound, ...(tap.named.colour ? { colour: tap.named.colour } : {}) } } : {}) })}
        />
      )}
      {keys && (
        <Dock open={pickerOpen} big={tab === "gif"} toKeys={() => document.activeElement === field.current} keys={keys} label={gifsOn ? "GIFs and emoji" : "our emoji"}>
          {({ searching }) => (
            <>
              {tab === "ours" ? (
                <OursSheet
                  used={used}
                  coming={coming}
                  searching={searching}
                  dockTop={() => document.querySelector(".dock")?.getBoundingClientRect().top ?? window.innerHeight}
                  onMake={(paper, first) => startMaking(paper, first, "list")}
                  onPick={(emoji) => {
                    putOne(emoji);
                    haptic("light");
                  }}
                />
              ) : (
                <GifPicker
                  onClose={() => setPanel(null)}
                  onPick={(media) => {
                    // The picked GIF's slug and KLIPY address (lib/gifs.js gifMedia); in private mode, marked
                    // to be fetched and sealed before it goes (lib/chat.js sendChat).
                    onSend({ clientId: newClientId(), kind: "gif", body: "", media, replyTo });
                    tapFeedback();
                    setPanel(null);
                  }}
                />
              )}
              <div className="dock__foot">
                {gifsOn && (
                  <div className="dock__tabs" role="tablist" aria-label="pick" data-at={tab}>
                    <i aria-hidden="true" />
                    {[["gif", "GIFs"], ["ours", "ours ♡"]].map(([key, label]) => (
                      <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => pickFrom(key)}>
                        {label}
                      </button>
                    ))}
                  </div>
                )}
                {rich && tab === "ours" && <TakeBack off={!canTakeBack} onTake={() => takeBack(field.current)} />}
              </div>
            </>
          )}
        </Dock>
      )}
      {making && (
        <Layer>
          <MakeEmoji
            origin={() => making.paper}
            first={making.first}
            taken={ours.list.map((emoji) => emoji.name)}
            keys={keys}
            onMade={made}
            onClose={() => {
              if (making.into === "field") {
                takeUp(field.current);
                setTimeout(() => keys?.dock(0), 340);
              }
              setMaking(null);
            }}
          />
        </Layer>
      )}
      {(suggestions.length > 0 || makeable) && !panel && !making && (
        <div className="emoji-suggest" role="listbox" aria-label="your emoji">
          {suggestions.map((emoji) => (
            <button key={emoji.id} type="button" role="option" aria-selected="false" onPointerDown={keepFocus} onMouseDown={keepFocus} onClick={() => (haptic("light"), putOne(emoji, typed.query.length + 1))}>
              <img src={emoji.url} alt="" draggable="false" />
              {emoji.name}
            </button>
          ))}
          {makeable && rich && (
            <button type="button" className="emoji-suggest__make" onPointerDown={keepFocus} onMouseDown={keepFocus} onClick={(event) => (haptic("light"), startMaking(event.currentTarget.firstElementChild, makeable, "field"))}>
              <span className="olist__paper" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </span>
              make :{makeable}:
            </button>
          )}
        </div>
      )}
      {(replyTo || editing) && (
        <div className="composer__context" data-kind={editing ? "edit" : "reply"}>
          <ChatIcon name={editing ? "edit" : "reply"} size={16} />
          <span>
            {editing ? (
              <>
                <strong>editing</strong> {editing.kind === "image" ? "the caption" : "your message"}
              </>
            ) : (
              <>
                replying to <strong>{replyName}</strong>{" "}
                {/* The message being answered, in its sender's own bubble (theme/bubbles.css keys on this row). */}
                <span className="msg msg--chip" data-design={replyTo.sender === me ? designs?.mine : designs?.theirs} data-mine={replyTo.sender === me || undefined} data-kind="text" data-first="" data-last="">
                  <span className="bubble">
                    <EmojiText text={snippetOf(replyTo)} map={replyTo.emoji} />
                  </span>
                </span>
              </>
            )}
          </span>
          <button type="button" aria-label={editing ? "Stop editing" : "Cancel reply"} onClick={editing ? onCancelEdit : onCancelReply}>
            <ChatIcon name="close" size={14} stroke={2.4} />
          </button>
        </div>
      )}
      {ready && !editing && (
        <Tray
          attachments={attachments}
          onRemove={remove}
          spoiler={hidePhotos && photosReady}
          once={once && photosReady}
          // Spoiler or view once, never both: turning one on turns the other off.
          onToggle={(name) => {
            haptic("light");
            if (name === "spoiler") {
              setHidePhotos(!hidePhotos);
              if (!hidePhotos) setOnce(false);
            } else {
              setOnce(!once);
              if (!once) setHidePhotos(false);
            }
          }}
        />
      )}
      <PlusMenu open={panel === "plus" && !editing && !recording} items={extras} onClose={closePlus} />
      <span className="composer__ground" aria-hidden="true" />
      <div className="composer__row" data-recording={recording ? "" : undefined}>
        {!editing && (
          <button
            type="button"
            className="composer__plus"
            data-recording={recording ? "" : undefined}
            aria-label={recording ? "throw the recording away" : panel === "plus" ? "close the menu" : "photos, videos, a love note"}
            aria-haspopup={recording ? undefined : "menu"}
            aria-expanded={recording ? undefined : panel === "plus"}
            onPointerDown={keepFocus}
            onMouseDown={keepFocus}
            onClick={() => {
              haptic("light");
              if (recording) return void stopRecording(false);
              setPanel((now) => (now === "plus" ? null : "plus"));
            }}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
              <path className="composer__cross" d="M12 5.2v13.6M5.2 12h13.6" />
              <path className="composer__bin" d="M5 7.5h14M9.5 7.2V5h5v2.2M7 7.5l.8 11.5h8.4L17 7.5M10.3 11v5M13.7 11v5" strokeWidth="1.8" strokeLinejoin="round" />
            </svg>
          </button>
        )}
        {!editing && (
          <button
            type="button"
            className="composer__eye"
            aria-label="send the words as a secret"
            aria-pressed={hideWords}
            disabled={Boolean(recording)}
            onPointerDown={keepFocus}
            onMouseDown={keepFocus}
            onClick={() => {
              haptic("light");
              setHideWords((on) => !on);
            }}
          >
            <EyeIcon />
          </button>
        )}
            <div className="composer__field" data-spoiler={(hideWords && !editing) || undefined} data-recording={recording || opening ? "" : undefined}>
              {hideWords && !editing && <FieldDust />}
              {/* The page's top: who it's for. A pull down puts the page away. */}
              <div className="composer__top" {...handleOf(pull)}>
                <span>
                  {editing ? "editing your message" : <>to <b>{names?.[other] || "your person"}</b>{hideWords ? ", as a secret" : ""} ♡</>}
                </span>
                {many > 1 && <em>goes as {many} messages</em>}
              </div>
              {!editing && (
                <button type="button" className="composer__signal" aria-label="Send a signal" aria-pressed={panel === "signals"} onPointerDown={keepFocus} onClick={() => toggle("signals")}>
                  <RedHeart size={21} className="composer__heart" />
                </button>
              )}
              {/* The field and its hint share one cell (the hint shrinks to fit one line). */}
              <div className="composer__input" onClick={(event) => event.target === event.currentTarget && field.current?.focus()}>
              {rich ? (
                <RichField
                  ref={field}
                  label="Message"
                  placeholder=""
                  empty={!text}
                  emoji={ours.byName}
                  onFocus={() => {
                    setPanel(null);
                    setFocused(true);
                  }}
                  onBlur={() => {
                    setFocused(false);
                    notifyTyping("");
                  }}
                  onText={(value) => {
                    setText(value);
                    setBefore(value.includes(":") ? wordsBefore(field.current) : "");
                    if (!editing) notifyTyping(value);
                  }}
                  onGlyph={(picture) => (editing ? setHint("stickers go in their own message ♡ finish the edit first.") : addSticker(picture))}
                  onFiles={(files) => !editing && addPasted(files)}
                  onSubmit={send}
                  onEscape={() => (page ? setPage(false) : editing && onCancelEdit())}
                />
              ) : (
              <textarea
                ref={field}
                rows={1}
                value={text}
                maxLength={editing?.kind === "image" || ready ? undefined : TEXT_MAX}
                aria-label="Message"
                enterKeyHint="send"
                onFocus={() => {
                  setPanel(null);
                  setFocused(true);
                }}
                onBlur={() => {
                  setFocused(false);
                  notifyTyping("");
                }}
                onChange={(event) => {
                  setText(event.target.value);
                  if (!editing) notifyTyping(event.target.value);
                }}
                onPaste={(event) => {
                  const files = [...(event.clipboardData?.files ?? [])].filter((file) => file.type.startsWith("image/") || file.type.startsWith("video/"));
                  if (!files.length || editing) return;
                  event.preventDefault();
                  addPasted(files);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey && finePointer()) {
                    event.preventDefault();
                    send();
                  }
                  if (event.key === "Escape" && page) setPage(false);
                  else if (event.key === "Escape" && editing) onCancelEdit();
                }}
              />
              )}
              {!text && <Hint text={placeholder} />}
              </div>
              {!editing && (
                <span className="composer__inside">
                  <button type="button" className="composer__in composer__gif" aria-label={pickerOpen ? "back to the keyboard" : gifsOn ? "GIFs and emoji" : "emoji"} aria-expanded={pickerOpen} onPointerDown={keepFocus} onMouseDown={keepFocus} onClick={togglePicker}>
                    <GifIcon gif={gifsOn && pickTab === "gif"} open={pickerOpen} />
                  </button>
                </span>
              )}
              {(long || page) && !recording && (
                <button type="button" className="composer__turn" aria-label={page ? "back to the small field" : "a whole page to write on"} aria-expanded={page} {...handleOf(pull)} onClick={turn}>
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path className="turn__a" d="M13.6 5H19v5.4M19 5l-5.6 5.6" />
                    <path className="turn__b" d="M10.4 19H5v-5.4M5 19l5.6-5.6" />
                  </svg>
                </button>
              )}
              {recorder.shown && <Recorder recording={recording} elapsed={elapsed} leaving={!recording && !opening} />}
            </div>
        {canSend || recording ? (
          <button
            type="button"
            className="composer__send"
            data-recording={recording ? true : undefined}
            aria-label={recording ? "Send voice note" : editing ? "Save the edit" : hideWords ? "Send as a spoiler" : "Send"}
            // Keeps the keyboard up after sending, like any messaging app.
            onPointerDown={keepFocus}
            onMouseDown={keepFocus}
            onClick={() => (recording ? stopRecording(true) : send())}
          >
            <ChatIcon name={editing ? "check" : "up"} stroke={2.2} />
          </button>
        ) : (
          <button type="button" className="composer__send composer__send--voice" aria-label="Record a voice note" onClick={startRecording} disabled={Boolean(busy)}>
            <ChatIcon name="mic" />
          </button>
        )}
      </div>
      <input
        ref={picker}
        type="file"
        accept="image/*,video/*"
        multiple
        hidden
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = "";
          addFiles(files);
        }}
      />
      {(busy || hint) && (
        <p className="composer__hint" role="status">
          {busy || hint}
        </p>
      )}
    </div>
  );
}

