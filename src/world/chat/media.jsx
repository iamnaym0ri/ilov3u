// Photos, videos and GIFs inside messages. Every picture is shown through useMediaUrl
// (src/lib/chatMedia.js: sealed files at the app's own address), and every tile reserves its space from the
// stored width and height, so nothing jumps while it loads.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { mediaSrc, useMediaUrl } from "../../lib/chatMedia.js";
import { useFilmBytes } from "../../lib/filmBytes.js";
import { sensitivity } from "../../lib/sensitive.js";
import { ChatIcon } from "./parts.jsx";
import { mosaic, soloRatio } from "./layout.js";
import { SpoilerPill, pointIn, useDust } from "./spoiler.jsx";

export { mosaic };

export const clock = (seconds = 0) => {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/**
 * A finished picture fades in over its reserved space (and over this phone's own preview). It keeps
 * which address loaded, not a flag reset after mount: a picture already in WebKit's memory loads
 * before an effect runs, and that reset left it hidden behind its placeholder. `seen` (the img's
 * ref) catches one that was complete before React attached `onLoad`.
 */
function useLoaded(src) {
  const [loadedSrc, setLoadedSrc] = useState(null);
  const onLoad = useCallback(() => setLoadedSrc(src), [src]);
  const seen = useCallback((img) => {
    if (img?.complete && img.naturalWidth > 0) setLoadedSrc(src);
  }, [src]);
  return [Boolean(src) && loadedSrc === src, onLoad, seen];
}

/** Whether the picture failed to open (its space stays, and VoiceOver says so), by address too. */
function useFailed(src) {
  const [failedSrc, setFailedSrc] = useState(null);
  const onFailed = useCallback(() => setFailedSrc(src), [src]);
  return [Boolean(src) && failedSrc === src, onFailed];
}

function Progress({ value }) {
  const r = 15;
  const c = 2 * Math.PI * r;
  return (
    <span className="tile__progress" aria-label={`uploading, ${Math.round(value)}%`}>
      <svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true">
        <circle cx="18" cy="18" r={r} />
        <circle cx="18" cy="18" r={r} strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0.04, value / 100))} />
      </svg>
    </span>
  );
}

/**
 * One photo or video in a message. `onOpen(index, element, urls)` opens the viewer. A spoiler's
 * (`spoiler`: { shown, point }) is blurred under white dust until tapped; then it comes into focus
 * in a ring from the finger: a sharp copy over the blurred one, its round mask growing (Telegram-like).
 */
function Tile({ item, index, solo, onOpen, register, spoiler = null, onReveal, veil = null, onUnveil = null }) {
  const isVideo = item.type === "video";
  const src = useMediaUrl(item);
  const posterEntry = useMemo(() => (isVideo && item.poster ? item.poster : null), [isVideo, item.poster]);
  const poster = useMediaUrl(posterEntry);
  const shown = isVideo ? poster : src;
  const [loaded, onLoad, seen] = useLoaded(shown);
  const [failed, onFailed] = useFailed(shown);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const film = useFilmBytes(src, isVideo && playing);
  const box = useRef(null);
  const video = useRef(null);
  // (It's read when it's tapped, and plays the moment it's here.)
  useEffect(() => {
    if (film) video.current?.play?.()?.catch?.(() => setPlaying(false));
  }, [film]);
  const local = isVideo ? item.poster?.localUrl : item.localUrl;
  const uploading = typeof item.progress === "number" && item.progress < 100;
  const canvas = useRef(null);
  const phase = useDust({
    shown: !spoiler || spoiler.shown,
    canvas,
    point: spoiler?.point,
    options: () => ({ density: 0.03, stillDensity: 0.08, max: 2600, size: [1.2, 1.9], speed: [8, 20], color: "#fff", ringMs: 500 }),
    onStart: (at) => {
      const node = box.current;
      const where = pointIn(at, node) ?? { x: (node?.clientWidth ?? 0) / 2, y: (node?.clientHeight ?? 0) / 2 };
      node?.style.setProperty("--sx", `${where.x.toFixed(1)}px`);
      node?.style.setProperty("--sy", `${where.y.toFixed(1)}px`);
      node?.style.setProperty("--sr", "0px");
    },
    onRing: (radius) => box.current?.style.setProperty("--sr", `${radius.toFixed(1)}px`),
  });
  const hidden = phase !== "shown";

  useEffect(() => {
    register?.(index, { src, poster, element: box.current });
  }, [register, index, src, poster]);

  // A solo video plays right in the bubble; one in a grid opens full screen.
  function tap(event) {
    if (uploading) return;
    // A spoiler: the first tap only shows it (every hidden part of the message at once).
    if (hidden) {
      event.stopPropagation();
      if (phase === "hidden" || phase === "covering") onReveal?.();
      return;
    }
    // Under Sensitive Content Warnings (phase 6b): the first tap only shows the message's photos.
    if (onUnveil) {
      event.stopPropagation();
      onUnveil();
      return;
    }
    if (isVideo && solo && src) {
      event.stopPropagation();
      if (!playing) setPlaying(true);
      else if (video.current?.paused) video.current.play().catch(() => {});
      else video.current?.pause();
      return;
    }
    onOpen?.(index, box.current);
  }

  return (
    <span
      ref={box}
      className="tile"
      data-type={item.type}
      data-loaded={loaded || undefined}
      data-playing={playing || undefined}
      data-spoiler={hidden ? phase : undefined}
      data-veil={veil ?? undefined}
      role="button"
      tabIndex={0}
      aria-label={hidden ? `a spoiler ${isVideo ? "video" : "photo"}, tap to see it` : veil ? `a ${isVideo ? "video" : "photo"} that may be sensitive, blurred, tap to view` : isVideo ? `a video, ${clock(item.duration)}` : `${item.alt ?? "a photo"}${failed ? ", didn't open" : loaded ? "" : ", opening"}`}
      onClick={tap}
      onKeyDown={(event) => (event.key === "Enter" || event.key === " ") && tap(event)}
    >
      {local && !loaded && <img className="tile__local" src={local} alt="" aria-hidden="true" draggable="false" />}
      {shown && <img ref={seen} className="tile__img" src={shown} alt="" draggable="false" decoding="async" loading="lazy" onLoad={onLoad} onError={() => (onFailed(), onLoad())} />}
      {phase === "revealing" && shown && <img className="tile__sharp" src={shown} alt="" aria-hidden="true" draggable="false" />}
      {isVideo && playing && film && (
        <video
          ref={video}
          className="tile__video"
          src={film}
          playsInline
          preload="auto"
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onEnded={() => {
            setPlaying(false);
            setTime(0);
          }}
        />
      )}
      {hidden && <canvas ref={canvas} className="tile__dust" aria-hidden="true" />}
      {veil && !hidden && (
        <span className="tile__veil" aria-hidden="true">
          <ChatIcon name="eyeClosed" size={solo ? 24 : 18} />
          {veil === "blur" && <span>{solo ? "may be sensitive · tap to view" : "tap to view"}</span>}
        </span>
      )}
      {isVideo && !hidden && !veil && (
        <>
          {!playing && (
            <span className="tile__play" aria-hidden="true">
              <ChatIcon name="play" size={solo ? 26 : 20} />
            </span>
          )}
          <span className="tile__duration" aria-hidden="true">
            {playing ? `${clock(time)} / ${clock(item.duration)}` : clock(item.duration)}
          </span>
          {solo && playing && (
            <button
              type="button"
              className="tile__expand"
              aria-label="Watch full screen"
              onClick={(event) => {
                event.stopPropagation();
                video.current?.pause();
                setPlaying(false);
                onOpen?.(index, box.current);
              }}
            >
              <ChatIcon name="expand" size={18} />
            </button>
          )}
        </>
      )}
      {uploading && <Progress value={item.progress} />}
    </span>
  );
}

/**
 * Each file's verdict under the person's Sensitive Content Warnings (phase 6b, lib/sensitive.js):
 * "show", "blur", or "pending" while the phone checks (blurred too). This person's own always show.
 */
export function useVeils(links, mine) {
  const guard = sensitivity();
  const key = links.join("\n");
  const [, bump] = useState(0);
  useEffect(() => {
    let live = true;
    for (const link of links) if (guard.known(link, { mine }) === "pending") guard.check(link, { mine }).then(() => live && bump((n) => n + 1));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, mine]);
  return links.map((link) => guard.known(link, { mine }));
}

/**
 * The photos and videos of one message: a single one at the bubble's full width and its own shape
 * (very tall or very wide ones are gently capped), several in Discord's mosaic. Under Sensitive
 * Content Warnings, the partner's that may be sensitive are blurred until a tap shows them all.
 */
export function Album({ items, onOpen, spoiler = null, onReveal, mine = false }) {
  const verdicts = useVeils(
    items.map((item) => mediaSrc(item) ?? ""),
    mine,
  );
  const [unveiled, setUnveiled] = useState(false);
  const veils = verdicts.map((verdict) => (!unveiled && verdict !== "show" ? verdict : null));
  const onUnveil = veils.some(Boolean) ? () => setUnveiled(true) : null;
  const urls = useRef([]);
  const register = useMemo(() => (index, value) => (urls.current[index] = value), []);
  const open = (index) =>
    onOpen?.(
      items.map((item, i) => ({
        type: item.type,
        src: urls.current[i]?.src ?? null,
        poster: urls.current[i]?.poster ?? null,
        thumb: item.type === "video" ? urls.current[i]?.poster : urls.current[i]?.src,
        width: item.width,
        height: item.height,
        alt: item.alt,
        element: urls.current[i]?.element,
        item,
      })),
      index,
    );
  const layout = mosaic(items.length);
  if (items.length === 1) {
    const [item] = items;
    const ratio = soloRatio(item.width, item.height);
    return (
      <div className="album album--solo" style={{ "--ar": ratio }}>
        <Tile item={item} index={0} solo onOpen={open} register={register} spoiler={spoiler} onReveal={onReveal} veil={veils[0]} onUnveil={onUnveil} />
        {spoiler && <SpoilerPill shown={spoiler.shown} />}
      </div>
    );
  }
  if (layout === "feature")
    return (
      <div className="album album--feature">
        {items.map((item, i) => (
          <Tile key={i} item={item} index={i} onOpen={open} register={register} spoiler={spoiler} onReveal={onReveal} veil={veils[i]} onUnveil={onUnveil} />
        ))}
        {spoiler && <SpoilerPill shown={spoiler.shown} />}
      </div>
    );
  let at = 0;
  return (
    <div className="album">
      {layout.map((count, row) => {
        const start = at;
        at += count;
        return (
          <div key={row} className="album__row" data-count={count}>
            {items.slice(start, start + count).map((item, i) => (
              <Tile key={start + i} item={item} index={start + i} onOpen={open} register={register} spoiler={spoiler} onReveal={onReveal} veil={veils[start + i]} onUnveil={onUnveil} />
            ))}
          </div>
        );
      })}
      {spoiler && <SpoilerPill shown={spoiler.shown} />}
    </div>
  );
}

/** Plays only while on screen, so a long history of GIFs and videos costs nothing off screen. */
function useOnScreen(ref) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver((reports) => setVisible(reports.at(-1).isIntersecting), { rootMargin: "120px 0px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref]);
  return visible;
}

/**
 * A GIF: from KLIPY's media host (phase 6c, direct mode: the message holds its KLIPY address, checked
 * in lib/chatItems.js, and this phone loads it there, sending no referrer), or in private mode its
 * own sealed file. An MP4 plays as a muted, looping video with its still as the poster; otherwise
 * an animated image. A message that names any other address shows an empty GIF box. When iOS won't
 * start a video by itself (Low Power Mode refuses autoplay, even muted), and with Reduce Motion on,
 * it shows the still instead.
 */
export function GifMedia({ media }) {
  const box = useRef(null);
  const onScreen = useOnScreen(box);
  const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mp4Entry = useMemo(() => (media.mp4 ? { url: media.mp4 } : null), [media.mp4]);
  const stillEntry = useMemo(() => (media.still ? { url: media.still } : null), [media.still]);
  const mp4 = useMediaUrl(mp4Entry);
  const still = useMediaUrl(stillEntry);
  const image = useMediaUrl(media);
  const [failed, setFailed] = useState(false);
  const video = useRef(null);
  // A refused play() (NotAllowedError) means no autoplay here: swap to the animated image. Pausing
  // while it starts (scrolled away) rejects with AbortError, which changes nothing.
  const start = (node) => node?.play?.()?.catch?.((error) => error?.name === "NotAllowedError" && setFailed(true));
  const ratio = media.width && media.height ? Math.min(2.4, Math.max(0.5, media.width / media.height)) : 4 / 3;
  useEffect(() => {
    const node = video.current;
    if (!node) return;
    if (onScreen) start(node);
    else node.pause?.();
  }, [onScreen, mp4]);
  return (
    <div ref={box} className="gif" style={{ "--ar": ratio }}>
      {mp4 && !failed && !reduced ? (
        <video
          ref={video}
          src={onScreen || video.current ? mp4 : undefined}
          poster={still ?? undefined}
          muted
          loop
          playsInline
          autoPlay
          preload="metadata"
          aria-label={media.alt ?? "a GIF"}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          onCanPlay={(event) => onScreen && start(event.currentTarget)}
        />
      ) : (
        (image || still) && <img src={image ?? still} alt={media.alt ?? "a GIF"} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
      )}
      <span className="gif__badge" aria-hidden="true">
        GIF
      </span>
    </div>
  );
}

/**
 * A sticker: the iPhone's own stickers and Genmoji (a see-through PNG, sealed like a photo), and the
 * old built-in and uploaded ones. No bubble, no box: just the sticker. What partner A just sent shows from
 * the phone's own copy until the stored one has loaded.
 */
export function StickerMedia({ media }) {
  const src = useMediaUrl(media.missing ? null : media);
  const [loaded, setLoaded] = useState(false);
  // A "built-in" sticker that isn't one of the app's own (QC6 F3): nothing is loaded, an empty box shows.
  if (media.missing) return <div className="msg__sticker msg__sticker--missing" role="img" aria-label="a sticker that can’t be shown" />;
  return (
    <div className="msg__sticker" data-loaded={loaded || undefined}>
      {media.localUrl && !loaded && <img className="msg__sticker-local" src={media.localUrl} alt="" aria-hidden="true" draggable="false" />}
      {src && <img src={src} alt={media.alt || "a sticker"} loading="lazy" decoding="async" draggable="false" onLoad={() => setLoaded(true)} />}
    </div>
  );
}

/** The tiny picture beside a quoted reply (its first photo, the video's poster or the GIF's still). */
export function QuoteThumb({ media, kind, className = "quote__thumb" }) {
  const entry = useMemo(() => {
    if (!media) return null;
    if (kind === "image") {
      const first = media.items?.[0] ?? media;
      return first?.type === "video" ? (first.poster ?? null) : first;
    }
    if (kind === "gif") return media.still ? { url: media.still } : media;
    if (kind === "sticker") return media;
    return null;
  }, [media, kind]);
  const src = useMediaUrl(entry);
  if (!src) return null;
  return <img className={className} src={src} alt="" aria-hidden="true" loading="lazy" decoding="async" />;
}
