import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { letterDate, letterKind, NOTE_KIND } from "../kinds.js";
import { writtenOn } from "../format.js";
import { TopicIcon, WaxSeal, handOf, noteHandOf, useArtId } from "../stationery.jsx";
import { Stuck } from "../stickers/Sticker.jsx";
import { LetterGround, SHEET, padOf } from "./letterPapers.jsx";
import { NOTE, NoteGround, noteLay } from "./notePapers.jsx";
import { askTogether, firstLook } from "../../../shared/askTogether.js";
import { openWhenWords } from "../../../../shared/letters.js";
import "./page.css";

// A letter or a little note as one page (since round 3): the same page is written on, sent, and read. It is always laid
// out as if it were 382 (a letter) or 364 (a note) wide and scaled whole to the phone, words, margins and all, so a
// line breaks where the writer saw it break and a sticker lies on the word it was put on. `edit`: it's being
// written: { title, body, when } fields and `layer`, the stickers in the writer's hands.

/** How tall the page is, in its own units. */
export function useTall(ref, wide, least) {
  const [tall, setTall] = useState(least);
  const known = useRef(false);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const ask = () => {
      const [w, h] = [node.offsetWidth, node.offsetHeight];
      return w ? () => setTall(Math.max(1, Math.round((h / w) * wide * 2) / 2)) : null;
    };
    const read = firstLook(ask);
    // (Back from another section it's known already. The watcher looks once more before anything is seen, when the whole page is laid
    // out: asked here, one page after the other, each asking laid it all out again.)
    const off = !known.current || typeof ResizeObserver === "undefined" ? askTogether(node, ask) : null;
    known.current = true;
    if (typeof ResizeObserver === "undefined") return off ?? undefined;
    const watch = new ResizeObserver(read);
    watch.observe(node);
    return () => (off?.(), watch.disconnect());
  }, [ref, wide]);
  return tall;
}
const units = (n) => `calc(${n} * var(--u))`;
/** Room under the lowest sticker, so none ever hangs below the page. */
const lowest = (stickers = [], wide) => Math.max(0, ...stickers.map((s) => (s.y + s.size * 0.42) * wide));

/** While it's written: the paper it was on until just now, lying under the new one as that comes up. */
function useBefore(paper, on) {
  const last = useRef(paper);
  const [before, setBefore] = useState(null);
  if (last.current !== paper) {
    if (on && before !== last.current) setBefore(last.current);
    last.current = paper;
  }
  useEffect(() => {
    if (!before) return undefined;
    const timer = setTimeout(() => setBefore(null), 260);
    return () => clearTimeout(timer);
  }, [before, paper]);
  return before === paper ? null : before;
}
const Ground = ({ wide, tall, fresh, fading, children, ...kind }) => (
  <svg className={`page__ground${kind["data-paper"] ? " stationery" : kind["data-note"] ? " note-cut" : ""}`} data-fresh={fresh || undefined} data-fading={fading || undefined} viewBox={`0 0 ${wide} ${tall}`} preserveAspectRatio="none" aria-hidden="true" focusable="false" {...kind}>
    {children}
  </svg>
);

/** A field that is exactly as tall as its words, because the same words lie under it. */
export function Grow({ className = "", value, refer, ...rest }) {
  return (
    <span className={`grow ${className}`.trim()}>
      <textarea ref={refer} rows={1} value={value} {...rest} />
      <span className="grow__words" aria-hidden="true">
        {value || rest.placeholder}
        {"​"}
      </span>
    </span>
  );
}
/** Words as they were typed, a line at a time (they come to rest one by one when a letter opens). */
const Lines = ({ text }) =>
  String(text ?? "")
    .split("\n")
    .map((line, i) => (
      <p key={i} data-settle="">
        {line || "​"}
      </p>
    ));

const SIGNOFF = /(yours|love|always|xo|forever|♡|❤)/i;
/** Whether the last line of a letter already says goodbye. */
const signedOff = (text) => {
  const last = String(text ?? "").trim().split(/\n+/).at(-1) ?? "";
  return last.length < 48 && SIGNOFF.test(last);
};

export function LetterPage({ letter, signature, pair, edit = null }) {
  const id = useArtId();
  const page = useRef(null);
  const tall = useTall(page, SHEET, 440);
  const before = useBefore(letter.paper, Boolean(edit));
  const [top, right, bottom, left] = padOf(letter.paper);
  const when = letter.kind === "open_when" ? openWhenWords(letter) : "";
  const topic = letter.kind === "open_when" ? (letter.whenKey ?? "any") : null;
  const said = edit ? false : when && letter.title.toLowerCase().includes(when.toLowerCase());
  return (
    <div className="page stationery" data-kind="letter" data-paper={letter.paper} data-font={letter.font} style={{ "--hand": handOf(letter.font) }}>
      <div ref={page} className="page__sheet" style={{ padding: [top, right, bottom, left].map(units).join(" "), minHeight: units(Math.max(440, lowest(letter.stickers, SHEET))) }}>
        {before && (
          <Ground wide={SHEET} tall={tall} data-paper={before}>
            <LetterGround paper={before} h={tall} id={`${id}b`} pair={pair} />
          </Ground>
        )}
        <Ground key={letter.paper} wide={SHEET} tall={tall} fresh={Boolean(before)}>
          <LetterGround paper={letter.paper} h={tall} id={id} pair={pair} />
        </Ground>
        <p className="page__meta" data-settle="">
          {topic && <TopicIcon topic={topic} size={20} />}
          <span>{`${letterKind(letter)} · ${writtenOn(letterDate(letter)) || "today"}`}</span>
        </p>
        {edit ? <Grow className="page__title" {...edit.title} /> : <h2 className="page__title" data-settle="">{letter.title}</h2>}
        {when && !said && !edit?.when && <p className="page__when" data-settle="">open when {when}</p>}
        {edit?.when && (
          <label className="page__when page__when--own">
            <span>open when</span>
            <input {...edit.when} />
          </label>
        )}
        {edit ? <Grow className="page__body" {...edit.body} /> : <div className="page__body"><Lines text={letter.body} /></div>}
        <footer className="page__sign" data-settle="">
          <WaxSeal key={edit ? letter.seal : "seal"} seal={letter.seal} initial={pair?.[0]} pair={pair} size={48} className="page__seal" />
          <span className="page__names">
            {!signedOff(letter.body) && <span className="page__yours">yours, always —</span>}
            <span className="page__name">{signature}</span>
          </span>
        </footer>
        {edit ? edit.layer : <Stuck stickers={letter.stickers} />}
      </div>
    </div>
  );
}

export function NotePage({ note, signature, edit = null }) {
  const id = useArtId();
  const page = useRef(null);
  const lay = noteLay(note.paper);
  const tall = useTall(page, NOTE, lay.tall);
  const before = useBefore(note.paper, Boolean(edit));
  const kind = NOTE_KIND[note.kind] ?? NOTE_KIND.note;
  return (
    <div className="page note-cut" data-kind="note" data-note={note.paper} data-font={note.font} data-centre={lay.centre || undefined} data-ruled={lay.ruled || undefined} style={{ "--hand": noteHandOf(note.font) }}>
      <div ref={page} className="page__sheet" style={{ padding: lay.pad.map(units).join(" "), minHeight: units(Math.max(lay.tall, lowest(note.stickers, NOTE))) }}>
        {before && (
          <Ground wide={NOTE} tall={tall} data-note={before} fading>
            <NoteGround paper={before} h={tall} id={`${id}b`} />
          </Ground>
        )}
        <Ground key={note.paper} wide={NOTE} tall={tall} fresh={Boolean(before)}>
          <NoteGround paper={note.paper} h={tall} id={id} />
        </Ground>
        {edit ? <Grow className="page__title" {...edit.title} /> : note.title && <h2 className="page__title">{note.title}</h2>}
        {edit ? <Grow className="page__body" {...edit.body} /> : <div className="page__body"><Lines text={note.body} /></div>}
        <footer className="page__sign">
          <span className="page__meta">{`${note.kind === "note" ? "" : `${kind.label} · `}${writtenOn(note.at) || "today"}`}</span>
          <span className="page__name">— {signature.toLowerCase()} ♡</span>
        </footer>
        {edit ? edit.layer : <Stuck stickers={note.stickers} />}
      </div>
    </div>
  );
}

/**
 * Where a page is read: long ones scroll in their place, short ones just lie there (and a sticker may hang over the
 * edge). It says so to VoiceOver, and the edge softly fades where there's more. `still`: it only lies in the list.
 */
export function PageScroll({ still = false, children }) {
  const ref = useRef(null);
  const known = useRef(false);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const ask = () => {
      const [inside, room, at] = [node.firstElementChild?.offsetHeight ?? 0, node.clientHeight, node.scrollTop];
      const more = inside > room + 2;
      const now = { more: more ? "1" : "", below: more && at + room < inside - 2 ? "1" : "", above: more && at > 2 ? "1" : "" };
      return () => {
        for (const key in now) if (node.dataset[key] !== now[key]) node.dataset[key] = now[key];
        if (!still && node.tabIndex !== (more ? 0 : -1)) node.tabIndex = more ? 0 : -1;
      };
    };
    const mark = () => ask()();
    const watch = typeof ResizeObserver === "function" ? new ResizeObserver(mark) : null;
    const off = !known.current || !watch ? askTogether(node, ask) : null; // (back again it's known: useTall)
    known.current = true;
    if (!still) {
      node.addEventListener("scroll", mark, { passive: true });
      watch?.observe(node);
    }
    if (node.firstElementChild) watch?.observe(node.firstElementChild);
    return () => {
      off?.();
      node.removeEventListener("scroll", mark);
      watch?.disconnect();
    };
  }, [still]);
  return (
    <div ref={ref} className="reveal-scroll page-scroll">
      {children}
    </div>
  );
}
