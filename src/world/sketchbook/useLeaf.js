// One of the canvas's pages (round 5): the card for their lock screen, a page of our sketchbook, or a little note for the
// chat. Each has a drawing, pencils, a paper and a draft of its own, so going from one to the other changes neither.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { INKS, PAGE, PAPERS as NOTE_PAPERS, SCREEN_TALL } from "../draw/ink.js";
import { PAPERS } from "../studio/drawingTools.js";
import { isForm } from "../studio/forms.js";
import { decodeStroke } from "../../../shared/duo/drawing.js";
import { readDraft, writeDraft } from "./draft.js";
import { createPen } from "./pen.js";
import { BOOK_PAGE, NOTE_PAGE, PENS, WIDE, cardWindow, intoCard, nearestInk, phoneWindow, visible } from "./strokes.js";

const BRUSH = new Set(["ink", "pen", "pencil", "marker", "crayon"]);
const FIRST = { tool: "ink", size: PENS[1], brush: "ink", opacity: 1, mirror: false, fill: true, custom: [], sizes: {} };
const CREAM = INKS[6];

/** A drawing that was sent or kept, back under the pencils: its compact strokes on the plane. */
export function onPlane({ strokes, h, on }, aspect, tall) {
  const k = WIDE / PAGE;
  const down = on ? phoneWindow(aspect, tall).y + ((tall - h) / 2) * k : 0;
  return strokes.map((stroke) => {
    const { ink, size, gap, points } = decodeStroke(stroke);
    return { tool: "ink", color: INKS[ink] ?? INKS[0], size: PENS[size], opacity: 1, points: points.map(([x, y]) => [x * k, y * k + down, 0.5]), t: points.map(([, , cs]) => cs * 10), gap: gap * 10, done: true };
  });
}

/** What was in the hand, as this page can have it: a phone knows the love pen and its seven inks. */
function kitOf(kind, kept, going, begin) {
  const had = { ...FIRST, ...(kept ?? {}) };
  // A page just begun starts with the love pen; one that goes on keeps what was in the hand.
  if (!going) return { ...FIRST, size: PENS[kept && had.size <= 13 && kept.brush ? 0 : 1], custom: had.custom ?? [], sizes: had.sizes ?? {}, color: begin };
  const kit = { tool: had.tool, size: had.size, brush: BRUSH.has(had.brush) ? had.brush : BRUSH.has(had.tool) ? had.tool : "ink", opacity: had.opacity ?? 1, mirror: Boolean(had.mirror), fill: had.fill !== false, custom: had.custom ?? [], sizes: had.sizes ?? {}, color: had.ink ?? begin };
  if (kind === "book" || (["ink", "eraser"].includes(kit.tool) && nearestInk(kit.color).exact)) return kit;
  return { ...kit, tool: kit.tool === "eraser" ? "eraser" : "ink", brush: "ink", opacity: 1, mirror: false, size: PENS[had.size <= 13 ? 0 : 1], color: INKS[nearestInk(kit.color).ink] };
}

/**
 * `kind`: "card", "book" or "note". `slot`: which draft it goes on with and is kept as (draft.js), or null for none.
 * `answer`: the drawing it answers. `again`: { strokes, h, on }, a drawing that's there already, onto the card. `screen`: how tall
 * their screen is, once it's known.
 */
export function useLeaf({ kind, slot = null, answer = null, again = null, screen = null }) {
  const first = useMemo(() => (slot ? readDraft(slot, answer?.id ?? null) : null), []); // eslint-disable-line react-hooks/exhaustive-deps
  const going = first && !first.kept && visible(first.drawing.strokes).length > 0 ? first : null;
  const aspect = going?.aspect ?? (kind === "note" ? NOTE_PAGE : BOOK_PAGE);
  const [touched, setTouched] = useState(false); // the first touch takes the hint away
  // How tall their screen is may come a moment later; under ink it stays what it was.
  const shape = useRef(null);
  if (!shape.current || (!touched && !going && !again)) shape.current = screen ?? going?.tall ?? SCREEN_TALL;
  const tall = shape.current;

  const [paper, setPaper] = useState(() => (kind === "book" ? (PAPERS[going?.paper] ? going.paper : "dots") : ([going?.notePaper, answer?.drawing?.paper].find((key) => NOTE_PAPERS[key]) ?? "cream")));
  const [kit, setKit] = useState(() => kitOf(kind, first, going, kind === "card" || (kind === "note" && answer?.drawing?.paper === "night") ? CREAM : INKS[0]));
  const heard = useRef(null);
  const pen = useMemo(() => {
    const strokes = again ? onPlane(again, aspect, tall) : going?.drawing.strokes;
    const fitted = kind === "card" && strokes?.length ? intoCard(strokes, cardWindow(phoneWindow(aspect, tall), tall)) : strokes;
    return createPen({ strokes: fitted, undone: fitted === strokes ? going?.drawing.undone : [], onChange: (next) => heard.current?.(next) });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [history, setHistory] = useState(() => pen.history());
  useEffect(() => () => pen.gone(), [pen]);

  // ---------- the draft ----------
  const live = useRef({});
  live.current = { kit, paper, tall };
  const wrote = useRef(0);
  const done = useRef(false); // this drawing has gone where it was going: the next page is a fresh one
  const draft = () => {
    const { kit: held, paper: under, tall: high } = live.current;
    return { ...going, drawing: { strokes: pen.strokes, undone: pen.undone }, aspect, place: kind === "card" ? "phone" : "page", on: kind === "card" ? "lock" : undefined, tall: high, [kind === "book" ? "paper" : "notePaper"]: under, ink: held.color, tool: isForm(held.tool) || held.tool === "fill" ? held.brush : held.tool, sizes: held.sizes, size: held.size, brush: held.brush, custom: held.custom, opacity: held.opacity, mirror: held.mirror, fill: held.fill, kept: false, at: Date.now(), ...(answer ? { back: answer.id } : {}) };
  };
  const save = useCallback(
    () => {
      clearTimeout(wrote.current);
      if (!slot) return;
      if (!done.current && visible(pen.strokes).length) return writeDraft(slot, draft());
      const { kit: held } = live.current;
      if (readDraft(slot, answer?.id ?? null)) writeDraft(slot, { ...first, drawing: { strokes: [], undone: [] }, kept: true, custom: held.custom, sizes: held.sizes, size: held.size, aspect });
      return undefined;
    },
    [pen, slot, aspect], // eslint-disable-line react-hooks/exhaustive-deps
  );
  heard.current = (next) => {
    setHistory(next);
    clearTimeout(wrote.current);
    // (Not while a line is being drawn: a full page takes a moment to write down.)
    const soon = () => (wrote.current = setTimeout(() => (pen.busy ? soon() : save()), 1200));
    soon();
  };
  useEffect(() => {
    const hidden = () => document.visibilityState === "hidden" && save();
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", hidden);
      clearTimeout(wrote.current);
    };
  }, [save]);
  /** It's on its way: the draft goes. Answers how to have it back, should it not get there. */
  const gone = () => {
    const kept = draft();
    done.current = true;
    return () => writeDraft(slot === "again" || !slot ? "card" : slot, kept);
  };

  return { kind, aspect, tall, paper, setPaper, kit, setKit, pen, history, touched, touch: () => touched || setTouched(true), save, gone, blank: !touched && !history.count };
}
