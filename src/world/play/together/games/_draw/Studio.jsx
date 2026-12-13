import { useEffect, useMemo, useRef, useState } from "react";
import { inkUsed } from "../../../../../../shared/duo/drawing.js";
import { haptic } from "../../../../../lib/native.js";
import Kit, { InkLevel } from "./Kit.jsx";
import Pad from "./Pad.jsx";
import { dropDraft, loadDraft, saveDraft } from "./draft.js";

/**
 * A drawing turn: the paper (with anything the game puts above it or over it), the kit, and the
 * game's send button. The drawing in progress is kept on this phone (`draftKey`) until `onSend`
 * (given the strokes) resolves truthy. `onStrokes(before, after)` and `onLive` report each change (phase 7a: nothing streams a drawing live).
 * `fullNote` is what the paper says when a stroke doesn't fit any more.
 */
export default function Studio({ draftKey, height, limits, header = null, above = null, overlay = null, sendLabel, sending = false, onSend, onStrokes, onLive, fullNote = "out of ink ♡ undo a little", className = "", label }) {
  const pad = useRef(null);
  const draft = useMemo(() => loadDraft(draftKey, { height, limits }), [draftKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const [ink, setInk] = useState(draft?.ink ?? 0);
  const [size, setSize] = useState(draft?.size ?? 0);
  const [eraser, setEraser] = useState(false);
  const [strokes, setStrokes] = useState(() => draft?.strokes ?? []);
  const latest = useRef(strokes);
  const level = inkUsed(strokes, limits);
  // A stroke the page had no room for: said on the paper itself (a toast would cover the kit).
  const [full, setFull] = useState(0);
  useEffect(() => {
    if (!full) return undefined;
    const timer = setTimeout(() => setFull(0), 2800);
    return () => clearTimeout(timer);
  }, [full]);
  // A drawing brought back from this phone counts as drawn (live ink starts from it).
  useEffect(() => {
    if (latest.current.length) onStrokes?.([], latest.current);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const changed = (next) => {
    const before = latest.current;
    latest.current = next;
    setStrokes(next);
    saveDraft(draftKey, { strokes: next, ink, size });
    onStrokes?.(before, next);
  };
  const send = async () => {
    const all = pad.current?.strokes() ?? [];
    if (!all.length || sending) return;
    const ok = await onSend(all);
    if (ok) dropDraft(draftKey);
  };

  return (
    <div className={`studio ${className}`.trim()}>
      {header}
      <div className="studio__paper">
        <Pad
          above={above}
          ref={pad}
          height={height}
          ink={ink}
          size={size}
          eraser={eraser}
          disabled={sending}
          initial={draft?.strokes ?? null}
          limits={limits}
          onChange={changed}
          onLive={onLive}
          onFull={() => {
            setFull(Date.now());
            haptic("warning");
          }}
          label={label}
        >
          {overlay}
          <InkLevel level={level} alert={full ? fullNote : null} alertKey={full} />
        </Pad>
      </div>
      <Kit
        ink={ink}
        size={size}
        eraser={eraser}
        canUndo={strokes.length > 0}
        disabled={sending}
        onInk={(value) => {
          setInk(value);
          setEraser(false);
          haptic("light");
        }}
        onSize={(value) => {
          setSize(value);
          haptic("light");
        }}
        onEraser={() => {
          setEraser((now) => !now);
          haptic("light");
        }}
        onUndo={() => {
          pad.current?.undo();
          haptic("light");
        }}
        action={
          <button type="button" className="ink-send" disabled={!strokes.length || sending} onClick={send}>
            {sendLabel}
          </button>
        }
      />
    </div>
  );
}
