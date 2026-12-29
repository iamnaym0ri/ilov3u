// What can be done with the pictures in the viewer (round 6), at its foot. In the chat: keep this one, or the whole bundle,
// in our memories; save this one to the phone. A bundle shows all its pictures as a strip, with a heart on what's kept. On
// our memories (MemoryGrid.jsx): who it's from, save it, take it out. Hidden by a tap on the picture, like the rest.
import { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import { isNativeApp, haptic } from "../../lib/native.js";
import { isKept, keptOf } from "../../lib/kept.js";
import { said } from "../../lib/said.js";
import { mediaItems } from "../../lib/chat.js";
import { canSaveItem, saveItem } from "./savePhotos.js";
import { openViewer } from "./viewer.js";
import "./viewerBar.css";

/**
 * The viewer with a foot drawn here: [open(slides, index, about, { height }), foot]. `draw({ slides, index, about, pswp })` is
 * the foot of the open one; `foot` goes anywhere in the page.
 */
export function useViewer(draw) {
  const [at, setAt] = useState(null);
  const open = useCallback((slides, index, about, { height, onClose = null }) => {
    let node = null;
    return openViewer(slides, index, {
      onClose: () => {
        setAt((now) => (now?.node === node ? null : now));
        onClose?.();
      },
      bar: {
        height,
        onReady: ({ node: made, pswp }) => {
          node = made;
          const now = () => setAt({ node, pswp, slides, about, index: pswp.currIndex });
          pswp.on("change", now);
          now();
        },
      },
    });
  }, []);
  return [open, at && createPortal(draw(at), at.node)];
}

const HEART = "M12 20S3.500 14.500 3.500 9A4.300 4.300 0 0 1 12 7.400 4.300 4.300 0 0 1 20.500 9C20.500 14.500 12 20 12 20Z";
const Heart = ({ on }) => (
  <svg className="vb__heart" data-on={on || undefined} width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
    <path d={HEART} />
    <path className="vb__fill" d={HEART} fill="currentColor" />
  </svg>
);

/** Saves the one on screen to the phone. */
export function SaveOne({ slide, at = null, n = 0, onTrouble }) {
  const [busy, setBusy] = useState(false);
  if (!canSaveItem(slide?.item)) return null;
  const save = () => {
    haptic("light");
    setBusy(true);
    saveItem(slide.item, { at, n })
      .then(
        () => said({ title: isNativeApp() ? "saved to your photos" : "saved", text: "on this phone", thumbs: [slide.thumb ?? slide.poster], mark: "photos" }),
        (error) => (error?.code === "cancelled" ? null : onTrouble?.(error)),
      )
      .finally(() => setBusy(false));
  };
  return (
    <button type="button" className="vb__round" disabled={busy} data-busy={busy || undefined} aria-label={`save this ${slide.item.type === "video" ? "video" : "photo"} to your phone`} onClick={save}>
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 4v11M7.500 10.500 12 15l4.500-4.500" />
        <path d="M5 19.500h14" />
      </svg>
    </button>
  );
}

/** The chat's foot. `kept`: what of this message is on the shelf (lib/kept.js); `onKeep({ on, parts })`. */
export function KeepBar({ at, kept, onKeep, onTrouble }) {
  const { slides, index, pswp, about: message } = at;
  const of = mediaItems(message).map((item) => item.part);
  const partOf = (slide, i) => slide.item?.part ?? of[i];
  const here = partOf(slides[index], index);
  const many = of.length > 1;
  const on = isKept(kept, here);
  const all = many && keptOf(kept, of).length === of.length;
  const press = (change) => {
    haptic("light");
    onKeep(change);
  };
  return (
    <div className="vb" data-many={many || undefined}>
      {many && (
        <div className="vb__strip" role="group" aria-label="the pictures sent together">
          {slides.map((slide, i) => (
            <button key={i} type="button" aria-current={i === index || undefined} aria-label={`picture ${i + 1} of ${slides.length}${isKept(kept, partOf(slide, i)) ? ", kept" : ""}`} onClick={() => pswp.goTo(i)}>
              {(slide.thumb ?? slide.src) && <img src={slide.thumb ?? slide.src} alt="" draggable="false" />}
              <span className="vb__dot" data-on={isKept(kept, partOf(slide, i)) || undefined} aria-hidden="true">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                  <path d={HEART} />
                </svg>
              </span>
            </button>
          ))}
        </div>
      )}
      <div className="vb__row">
        <button type="button" className="vb__pill" aria-pressed={on} onClick={() => press({ on: !on, parts: [here] })}>
          <Heart on={on} /> {many ? (on ? "kept" : "keep this one") : on ? "in our memories" : "keep in our memories"}
        </button>
        {many && (
          <button type="button" className="vb__pill" aria-pressed={all} onClick={() => press({ on: !all })}>
            <Heart on={all} /> {all ? `all ${of.length} kept` : `keep all ${of.length}`}
          </button>
        )}
        <SaveOne slide={slides[index]} at={message.createdAt} n={index} onTrouble={onTrouble} />
      </div>
    </div>
  );
}
