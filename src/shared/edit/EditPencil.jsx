import { cloneElement, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useModal } from "./modal.js";
import { clearMissing, left, pointOut } from "../missing/missing.js";
import { TIME, drawnAt, still, useGlide } from "./motion.js";
import "./EditPencil.css";

// Changing things in place: the home's words, pins and songs, letters, the jar, the secret words.
// Both people have every pencil (each decorates and writes for the other). These pieces are shared
// by every section so the edit controls look and behave the same everywhere.

/** The little hand-drawn pencil every edit control uses. */
export function PencilIcon({ size = 16 }) {
  return (
    <svg className="edit-pencil__icon" width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d="M13.6 3.3c.8-.8 2-.7 2.8.1.8.8.8 2 .1 2.8L7.4 15.3l-3.7 1 1-3.7z" />
      <path d="M12.2 4.8l3 3M4.7 12.6l2.7 2.7" />
    </svg>
  );
}

/**
 * A small pencil beside anything either of them can change. `compact` shows the pencil alone (the
 * label still names it for VoiceOver); the tap target is 44 pt either way.
 */
export function EditPencil({ label, onClick, className = "", compact = false }) {
  return (
    <button
      type="button"
      className={`edit-pencil${compact ? " edit-pencil--compact" : ""} ${className}`.trim()}
      onClick={onClick}
      aria-label={`Edit ${label}`}
    >
      <PencilIcon />
      {!compact && <span className="edit-pencil__label">{label}</span>}
    </button>
  );
}

/**
 * A labelled field for an EditSheet, so every sheet's form looks the same. Pass one input,
 * textarea or select as the child: it gets the label, and the hint as its description.
 */
export function EditField({ label, hint, children, className = "" }) {
  const id = useId();
  const single = isValidElement(children) && typeof children.type === "string";
  if (!single)
    return (
      <label className={`edit-field ${className}`.trim()}>
        <span className="edit-field__label">{label}</span>
        {children}
        {hint && <small className="edit-field__hint">{hint}</small>}
      </label>
    );
  const fieldId = children.props.id ?? `${id}-field`;
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={`edit-field ${className}`.trim()}>
      <label className="edit-field__label" htmlFor={fieldId}>
        {label}
      </label>
      {cloneElement(children, { id: fieldId, "aria-describedby": [children.props["aria-describedby"], hintId].filter(Boolean).join(" ") || undefined })}
      {hint && (
        <small className="edit-field__hint" id={hintId}>
          {hint}
        </small>
      )}
    </div>
  );
}

const EXIT_MS = 240;

/**
 * Pins the sheet to what's actually visible: in Safari the keyboard covers the page without
 * resizing it, so the sheet rides up on top of the keyboard (the app's web view resizes by itself,
 * and this measures nothing there).
 */
function useVisibleViewport(ref, active) {
  useLayoutEffect(() => {
    const node = ref.current;
    const vv = window.visualViewport;
    if (!active || !node || !vv) return undefined;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const covered = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
        node.style.setProperty("--sheet-top", `${Math.round(vv.offsetTop)}px`);
        node.style.setProperty("--sheet-height", `${Math.round(vv.height)}px`);
        node.classList.toggle("edit-sheet--keyboard", covered > 80);
        // Keep the field being typed in above the keyboard once it has settled.
        const focused = document.activeElement;
        if (covered > 80 && focused && node.contains(focused) && focused.matches("input, textarea, select, [contenteditable]"))
          focused.scrollIntoView({ block: "nearest" });
      });
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      cancelAnimationFrame(frame);
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, [ref, active]);
}

/**
 * Drag the sheet down to dismiss it, like any iPhone sheet: from the grabber and title bar always,
 * and from the content once it's scrolled to the top. Touch drives it on the phone (so a scroll
 * that starts at the top can turn into a dismiss), the mouse on a computer. A sheet still on its way up is
 * caught where it is.
 */
function useDragToDismiss({ sheet, panel, body, enabled, held, onDismiss }) {
  useEffect(() => {
    const panelNode = panel.current;
    const sheetNode = sheet.current;
    if (!enabled || !panelNode || !sheetNode) return undefined;
    let drag = null;

    const fromHandle = (target) => Boolean(target.closest?.(".edit-sheet__grab-zone"));
    const typing = (target) => Boolean(target.closest?.("input, textarea, select, [contenteditable='true'], [data-sheet-no-drag]"));

    function begin(y, target) {
      if (target.closest?.(".edit-sheet__ask")) return;
      if (!fromHandle(target) && (typing(target) || !body.current?.contains(target))) return;
      drag = { y0: y, last: y, lastT: performance.now(), velocity: 0, dy: 0, base: 0, moving: false, handle: fromHandle(target) };
    }
    function move(y, event) {
      if (!drag) return;
      const dy = y - drag.y0;
      if (!drag.moving) {
        // Content that can still scroll up keeps the gesture; so does an upward swipe.
        if (!drag.handle && (body.current.scrollTop > 0 || dy <= 0)) {
          if (Math.abs(dy) > 8) drag = null;
          return;
        }
        if (Math.abs(dy) < 6) return;
        drag.moving = true;
        drag.base = drawnAt(panelNode).y;
        drag.y0 = y;
        held.current = true;
        // (A glide under way stops there too: from here on the finger has it.)
        panelNode.getAnimations?.().forEach((motion) => !(globalThis.CSSTransition && motion instanceof CSSTransition) && motion.cancel());
        panelNode.classList.add("is-dragging");
        sheetNode.classList.add("is-held");
      }
      event?.cancelable && event.preventDefault();
      const now = performance.now();
      const raw = drag.base + y - drag.y0;
      // Pulling up past the top stretches a little and no further.
      drag.dy = raw < 0 ? -Math.min(24, Math.sqrt(-raw) * 2.4) : raw;
      drag.velocity = (y - drag.last) / Math.max(1, now - drag.lastT);
      drag.last = y;
      drag.lastT = now;
      panelNode.style.transform = `translate3d(0, ${drag.dy}px, 0)`;
      const height = panelNode.offsetHeight || 1;
      sheetNode.style.setProperty("--sheet-shade", String(Math.max(0, Math.min(1, 1 - drag.dy / height))));
    }
    function end() {
      if (!drag) return;
      const { moving, dy } = drag;
      // A finger that stopped before lifting isn't flinging.
      const velocity = performance.now() - drag.lastT > 90 ? 0 : drag.velocity;
      drag = null;
      if (!moving) return;
      held.current = false;
      panelNode.classList.remove("is-dragging");
      sheetNode.classList.remove("is-held");
      const height = panelNode.offsetHeight || 1;
      if (dy > Math.min(160, height * 0.3) || (velocity > 0.55 && dy > 24)) {
        onDismiss();
      } else {
        panelNode.style.transform = "";
        sheetNode.style.removeProperty("--sheet-shade");
      }
    }

    const onTouchStart = (event) => event.touches.length === 1 && begin(event.touches[0].clientY, event.target);
    const onTouchMove = (event) => drag && move(event.touches[0].clientY, event);
    const onTouchEnd = () => end();
    const onPointerDown = (event) => {
      if (event.pointerType !== "mouse" || event.button !== 0 || !fromHandle(event.target)) return;
      begin(event.clientY, event.target);
      const onMove = (e) => move(e.clientY, e);
      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        end();
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    };
    panelNode.addEventListener("touchstart", onTouchStart, { passive: true });
    panelNode.addEventListener("touchmove", onTouchMove, { passive: false });
    panelNode.addEventListener("touchend", onTouchEnd);
    panelNode.addEventListener("touchcancel", onTouchEnd);
    panelNode.addEventListener("pointerdown", onPointerDown);
    return () => {
      panelNode.removeEventListener("touchstart", onTouchStart);
      panelNode.removeEventListener("touchmove", onTouchMove);
      panelNode.removeEventListener("touchend", onTouchEnd);
      panelNode.removeEventListener("touchcancel", onTouchEnd);
      panelNode.removeEventListener("pointerdown", onPointerDown);
    };
  }, [sheet, panel, body, enabled, held, onDismiss]);
}

/**
 * A question at the foot of a sheet, two answers side by side. It comes up over what's there and goes the same
 * way (it stays a moment after `show` is off, for that).
 */
export function AskCard({ show, label, words, keep, go, onKeep, onGo }) {
  const [here, setHere] = useState(show);
  const last = useRef({});
  if (show) last.current = { label, words, keep, go };
  useEffect(() => {
    if (show) return void setHere(true);
    if (!here) return undefined;
    const timer = setTimeout(() => setHere(false), TIME.out);
    return () => clearTimeout(timer);
  }, [show]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!show && !here) return null;
  const said = last.current;
  return (
    <div className="edit-sheet__asking" data-leaving={!show || undefined} inert={!show}>
      <span className="edit-sheet__asking-shade" onClick={onKeep} aria-hidden="true" />
      <div className="edit-sheet__ask" role="alertdialog" aria-label={said.label}>
        <p>{said.words}</p>
        <div>
          <button type="button" className="edit-sheet__ask-keep" onClick={onKeep} autoFocus>
            {said.keep}
          </button>
          <button type="button" className="edit-sheet__ask-go" onClick={onGo}>
            {said.go}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * A bottom sheet for an edit (or any short form).
 *
 * - `open`, `onClose`: controlled by the caller. Cancel, Escape, a tap on the dimmed page and a
 *   swipe down all call `onClose`; the sheet plays its own exit.
 * - `onSave`: shows the Save button. It may return a promise: the sheet shows it's saving until it
 *   settles, closes itself when it resolves (resolve to `false` to stay open), and stays open with
 *   the error's message if it rejects. Or drive it yourself with `saving` and `error`.
 * - `error`: a string or an Error, shown at the bottom of the sheet.
 * - `needs`: what must be there before it can be saved, as long as it isn't: [!title && { at: () => node, say: "a title" }, …]
 *   (shared/missing). The button doesn't go grey for it: a tap leads to what's missing. `so`: what happens then ("it can go").
 * - Optional: `saveDisabled` (only for what no hand can fill in: still loading, nothing changed), `dirty` (a swipe or tap outside then asks before throwing the
 *   changes away), `onDelete` + `deleteLabel` (a red action at the end of the sheet; it asks once
 *   before calling, in `deleteWarning`'s words), `subtitle`.
 *
 * It's exactly as tall as what's in it. When that changes (a line more, an error, a longer answer) it glides
 * there and what's in it keeps its place (motion.js useGlide).
 */
export function EditSheet({
  open,
  title,
  subtitle,
  children,
  onClose,
  onSave,
  saveLabel = "Save",
  saving = false,
  error = null,
  saveDisabled = false,
  needs = null,
  so = "it’s saved",
  dirty = false,
  onDelete,
  deleteLabel = "Delete",
  deleteWarning = "are you sure? this can’t be undone.",
  // "us": the Us tab's own bar (us-profile v2 B1). Every sheet has that bar since round 2; the name
  // stays for what a page styles by it.
  variant = null,
  // A sheet only for reading (lists/100 B: the legal pages): "Done" alone, no "Cancel" beside it.
  doneOnly = false,
  // request 354: a question only its own buttons answer: no "Cancel" or "Done", no swipe, no tap outside.
  fixed = false,
  // request 445 B1: the title at the start, no "Cancel" (a swipe down closes it, asking first if something
  // changed), and save on the right, greyed until something changes.
  titleStart = false,
  // shrine v3: `fill`: the sheet stands at its full height and its contents lay themselves out in it (no
  // padding, no scrolling of its own); `beside`: something small to the left of save.
  fill = false,
  beside = null,
}) {
  const titleId = useId();
  const sheet = useRef(null);
  const panel = useRef(null);
  const body = useRef(null);
  const [mounted, setMounted] = useState(open);
  const [here, setHere] = useState(false); // it's on its way up, or up
  const [leaving, setLeaving] = useState(false);
  const [pending, setPending] = useState(false);
  const [finished, setFinished] = useState(false); // it saved: the little heart says so while the sheet goes
  const [ownError, setOwnError] = useState(null);
  const [asking, setAsking] = useState(null); // "discard" | "delete" | null
  const [scrolled, setScrolled] = useState(false);
  const dismissed = useRef(false);
  const held = useRef(false);

  // Mount on open; on close, play the exit before unmounting.
  useEffect(() => {
    if (open) {
      dismissed.current = false;
      setMounted(true);
      setLeaving(false);
      setFinished(false);
      setOwnError(null);
      setAsking(null);
      return undefined;
    }
    if (!mounted) return undefined;
    setLeaving(true);
    const timer = setTimeout(
      () => {
        setMounted(false);
        setHere(false);
        setLeaving(false);
      },
      dismissed.current || still() ? 200 : EXIT_MS,
    );
    return () => clearTimeout(timer);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  // Laid out below the screen first, then let go: a transition, so a finger or a quick close takes it over.
  useLayoutEffect(() => {
    if (!mounted || !panel.current) return;
    void panel.current.offsetHeight;
    setHere(true);
  }, [mounted]);

  const close = useCallback(() => onClose?.(), [onClose]);
  const busy = saving || pending;

  // A swipe or a tap outside: if there are unsaved changes, ask first.
  const requestClose = useCallback(() => {
    if (busy || fixed) return false;
    if (dirty) {
      setAsking("discard");
      return false;
    }
    close();
    return true;
  }, [busy, dirty, fixed, close]);

  const dragDismiss = useCallback(() => {
    if (busy || dirty) {
      panel.current.style.transform = "";
      sheet.current?.style.removeProperty("--sheet-shade");
      if (dirty && !busy) setAsking("discard");
      return;
    }
    dismissed.current = true;
    panel.current.classList.add("is-flung");
    panel.current.style.transform = "translate3d(0, 105%, 0)";
    sheet.current?.style.setProperty("--sheet-shade", "0");
    close();
  }, [busy, dirty, close]);

  useVisibleViewport(sheet, mounted);
  useDragToDismiss({ sheet, panel, body, enabled: mounted && !leaving && !fixed, held, onDismiss: dragDismiss });
  useModal(panel, mounted && !leaving, () => (asking ? setAsking(null) : requestClose()));

  // What was pointed out and is there now: on to the next thing, or the button says "now".
  const missing = left(needs).map((need) => need.say ?? need.tell).join("|");
  const pointed = useRef(false);
  const [nod, setNod] = useState(false);
  useEffect(() => {
    if (!pointed.current) return undefined;
    if (missing) return void pointOut(needs, { so, on: true });
    pointed.current = false;
    clearMissing();
    setNod(true);
    const timer = setTimeout(() => setNod(false), 700);
    return () => clearTimeout(timer);
  }, [missing]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (open) return;
    if (pointed.current) clearMissing();
    pointed.current = false;
  }, [open]);

  async function save() {
    if (!onSave || busy) return;
    if (missing) {
      pointed.current = true;
      pointOut(needs, { so });
      return;
    }
    setOwnError(null);
    let result;
    try {
      result = onSave();
    } catch (err) {
      setOwnError(err?.message || "That didn’t save. Try again?");
      return;
    }
    if (!result || typeof result.then !== "function") return;
    setPending(true);
    try {
      const value = await result;
      setPending(false);
      if (value !== false) {
        setFinished(true);
        close();
      }
    } catch (err) {
      setPending(false);
      setOwnError(err?.message || "That didn’t save. Try again?");
    }
  }

  async function confirmDelete() {
    setAsking(null);
    setOwnError(null);
    setPending(true);
    try {
      const value = await onDelete();
      setPending(false);
      if (value !== false) close();
    } catch (err) {
      setPending(false);
      setOwnError(err?.message || "That didn’t work. Try again?");
    }
  }

  if (!mounted) return null;
  const message = ownError || (typeof error === "string" ? error : error?.message) || null;
  const deleting = asking === "delete";

  return createPortal(
    <div
      ref={sheet}
      className={`edit-sheet${here ? " is-here" : ""}${leaving ? " is-leaving" : ""}${dismissed.current ? " is-dismissed" : ""}`}
      role="presentation"
      onClick={(event) => event.target === event.currentTarget && requestClose()}
    >
      <div ref={panel} className={`edit-sheet__panel${variant ? ` edit-sheet--${variant}` : ""}${fill ? " edit-sheet--fill" : ""}${scrolled ? " is-scrolled" : ""}`} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <div className="edit-sheet__grab-zone">
          <div className="edit-sheet__grabber" aria-hidden="true" />
          <header className={`edit-sheet__head${fixed ? " edit-sheet__head--fixed" : ""}${titleStart ? " edit-sheet__head--start" : ""}${titleStart && beside ? " edit-sheet__head--beside" : ""}`}>
            {fixed || titleStart ? null : doneOnly ? (
              <span className="edit-sheet__cancel" aria-hidden="true" />
            ) : (
              <button type="button" className="edit-sheet__cancel" onClick={() => (dirty && !busy ? setAsking("discard") : close())} disabled={busy}>
                Cancel
              </button>
            )}
            <div className="edit-sheet__titles">
              <h2 id={titleId}>{title}</h2>
              {subtitle && <p>{subtitle}</p>}
            </div>
            {beside && <div className="edit-sheet__beside">{beside}</div>}
            {fixed ? null : onSave ? (
              <button type="button" className="edit-sheet__save" onClick={save} disabled={busy || saveDisabled} data-busy={busy || undefined} data-done={finished || undefined} data-nod={nod || undefined}>
                {/* (The words keep their room while the ring or the heart stands in it, so the title never shifts.) */}
                <span className="edit-sheet__save-words">{busy ? <span className="edit-sheet__saving">Saving…</span> : saveLabel}</span>
                <span className="edit-sheet__ring" aria-hidden="true" />
                <svg className="edit-sheet__tied" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M12 19.4C6.6 15.6 4 12.8 4 9.6a4 4 0 0 1 8-1.2 4 4 0 0 1 8 1.2c0 3.2-2.6 6-8 9.8Z" />
                </svg>
              </button>
            ) : (
              <button type="button" className="edit-sheet__save edit-sheet__save--done" onClick={close}>
                Done
              </button>
            )}
          </header>
        </div>
        <div ref={body} className="edit-sheet__body" onScroll={(event) => setScrolled(event.currentTarget.scrollTop > 2)}>
          {children}
          {onDelete && (
            <button type="button" className="edit-sheet__delete" onClick={() => setAsking("delete")} disabled={busy}>
              {deleteLabel}
            </button>
          )}
        </div>
        {message && (
          <p className="edit-sheet__error" role="alert">
            {message}
          </p>
        )}
        <AskCard
          show={Boolean(asking)}
          label={deleting ? deleteLabel : "Discard changes?"}
          words={deleting ? deleteWarning : "throw away what you changed?"}
          keep={deleting ? "keep it" : "keep editing"}
          go={deleting ? deleteLabel.toLowerCase() : "discard"}
          onKeep={() => setAsking(null)}
          onGo={() => {
            if (deleting) return confirmDelete();
            setAsking(null);
            close();
          }}
        />
      </div>
      <Glide panel={panel} held={held} />
    </div>,
    document.body,
  );
}

/** The sheet's glide, for as long as the sheet is there (rendered after the panel, so the panel exists by then). */
function Glide({ panel, held }) {
  useGlide(panel, { rows: ".edit-sheet__grab-zone, .edit-sheet__body > *, .edit-sheet__error", rest: () => held.current });
  return null;
}
