// A thing that was made, as a picture: it hangs on the thread over the card, and it can be given, kept in the gallery or sent into
// the chat. Every making game ends on this one card.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Card, Go, Quiet } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, spring, squash } from "../../_solo/motion.js";
import { canvasFile, useArtShare, useOpenGallery } from "./share.js";

/**
 * `make()`: the canvas, or a promise of it. `picture`: { file, title, alt, caption }. `gift`: what `useGive` answers, with
 * `body()` for what's given (then giving is the thing to do; without it, keeping is). `drawn`: shown until the picture is made.
 */
export function KeepCard({ open, onClose, title, name, line, make, picture, gift = null, drawn = null, more = null, shape = "tall", onKept, onSent }) {
  const { partner, toChat, toDoodles } = useArtShare();
  const openGallery = useOpenGallery();
  const [preview, setPreview] = useState(null);
  const canvas = useRef(null);
  const print = useRef(null), stamp = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    toChat.reset();
    toDoodles.reset();
    canvas.current = null;
    let url = null, gone = false;
    // (Once the card is up: a big picture takes a moment.)
    const timer = setTimeout(async () => {
      try {
        const made = await make();
        if (gone || !made) return;
        canvas.current = made;
        made.toBlob((blob) => {
          if (!blob || gone) return;
          url = URL.createObjectURL(blob);
          setPreview(url);
        }, "image/png");
      } catch {
        // (The drawing stands there instead.)
      }
    }, 60);
    return () => {
      gone = true;
      clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
      setPreview(null);
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  // It's hung up: it swings a little, and hangs.
  useLayoutEffect(() => {
    if (open && print.current) spring(print.current, { y: -26, rotate: -9, opacity: 0 }, {}, { kind: [90, 5.5], delay: 140 });
  }, [open]);

  const kept = toDoodles.data ?? null;
  const error = gift?.error || toChat.error?.message || toDoodles.error?.message || (toChat.error || toDoodles.error ? "That didn’t go through. Try again?" : null);
  const file = () => canvasFile(canvas.current, picture.file);
  const keep = () => toDoodles.mutate({ make: file, title: picture.title }, {
    onSuccess: () => {
      feel("win");
      squash(print.current, { hard: 0.5 });
      requestAnimationFrame(() => {
        spring(stamp.current, { scale: 2.1, rotate: -22, opacity: 0 }, {}, { kind: "set" });
        const host = print.current?.parentElement;
        if (host) burst(host, host.clientWidth / 2, host.clientHeight * 0.5, { count: 9, kinds: ["heart", "star", "petal"], far: 116 });
      });
      onKept?.();
    },
  });
  const send = () => toChat.mutate({ make: file, alt: picture.alt, caption: picture.caption ?? "" }, { onSuccess: () => (feel("right", 2), onSent?.()) });
  const given = gift?.state === "given";
  return (
    <Card open={open} onClose={onClose} title={kept ? "kept, just for you" : title} className="mk-keep" top={<Thread />}>
      <div className="mk-keep__hang">
        <figure ref={print} className="mk-keep__print" data-shape={shape}>
          <Pin />
          <span className="mk-keep__picture">{preview ? <img src={preview} alt={name ?? title} /> : drawn ?? <i aria-hidden="true" />}</span>
          {name && <figcaption>{name}</figcaption>}
          {kept && (
            <span ref={stamp} className="mk-keep__stamp">
              in your gallery
            </span>
          )}
        </figure>
      </div>
      {line && <p className="solo-end__line">{line}</p>}
      {gift ? (
        <Go disabled={gift.state === "giving" || given} onClick={() => gift.give(gift.body())}>
          {gift.state === "giving" ? "wrapping it…" : given ? `given to ${partner}` : `give it to ${partner}`}
        </Go>
      ) : kept ? (
        <Go onClick={() => openGallery(kept.id)}>see it in my gallery</Go>
      ) : (
        <Go disabled={toDoodles.isPending || !preview} onClick={keep}>
          {toDoodles.isPending ? "keeping…" : "keep it in my gallery"}
        </Go>
      )}
      <div className="solo-row">
        {gift &&
          (kept ? (
            <Quiet onClick={() => openGallery(kept.id)}>see it in my gallery</Quiet>
          ) : (
            <Quiet disabled={toDoodles.isPending || !preview} onClick={keep}>
              {toDoodles.isPending ? "keeping…" : "keep a picture"}
            </Quiet>
          ))}
        <Quiet disabled={toChat.isPending || toChat.isSuccess || !preview} onClick={send}>
          {toChat.isPending ? "sending…" : toChat.isSuccess ? (gift ? "in the chat" : `sent to ${partner}`) : gift ? "picture to the chat" : `send it to ${partner}`}
        </Quiet>
        {more}
      </div>
      {error && (
        <p className="mk-error" role="alert">
          {error}
        </p>
      )}
    </Card>
  );
}

const Thread = () => (
  <svg className="mk-keep__thread" viewBox="0 0 360 30" preserveAspectRatio="none" aria-hidden="true">
    <path d="M-2 3C90 22 270 22 362 3" />
  </svg>
);
export const Pin = ({ className = "" }) => (
  <svg className={`mk-pin ${className}`.trim()} viewBox="0 0 14 30" aria-hidden="true">
    <path d="M3.500 1.500h7A1.500 1.500 0 0 1 12 3l-.8 24a1.500 1.500 0 0 1-1.500 1.500H4.300A1.500 1.500 0 0 1 2.800 27L2 3a1.500 1.500 0 0 1 1.500-1.500Z" />
    <path className="mk-pin__grip" d="M2.500 14h9" />
  </svg>
);
