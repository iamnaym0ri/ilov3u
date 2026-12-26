import { useLayoutEffect, useRef } from "react";
import { lookOf } from "./Envelope.jsx";
import { NOTE_KIND, letterDate, letterKind } from "./kinds.js";
import { NoteArt, TopicIcon, WaxSeal, handOf, stockOf } from "./stationery.jsx";
import { daysUntil, longDate, writtenOn } from "./format.js";
import { phoneZone } from "../../../shared/timeZone.js";
import { openWhenWords } from "../../../shared/letters.js";
import { LetterPage, NotePage, PageScroll } from "./papers/Page.jsx";
import { NOTE, noteCut } from "./papers/notePapers.jsx";
import { useTall } from "./papers/Page.jsx";

// The papers that open in the middle of the screen (Reveals.jsx): a jar note, a little note, a
// letter, a sealed letter and a quiet message. Each is drawn the same way every time it's called (a folded
// one draws its face once more while it opens). Long ones scroll inside their paper. Letters and notes since round 3
// (`look: 2`) are the very page they were written on (papers/Page.jsx); the ones before open as they always did.

/**
 * The scrolling part of a paper. Marks whether there's more above or below, so the edge softly
 * fades (and says so to VoiceOver as a scroll area).
 */
export function ScrollArea({ className = "", children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const mark = () => {
      const more = node.scrollHeight - node.clientHeight > 2;
      node.dataset.below = more && node.scrollTop + node.clientHeight < node.scrollHeight - 2 ? "1" : "";
      node.dataset.above = more && node.scrollTop > 2 ? "1" : "";
      node.tabIndex = more ? 0 : -1;
    };
    mark();
    node.addEventListener("scroll", mark, { passive: true });
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(mark) : null;
    observer?.observe(node);
    return () => {
      node.removeEventListener("scroll", mark);
      observer?.disconnect();
    };
  }, []);
  return (
    <div ref={ref} className={`reveal-scroll ${className}`.trim()}>
      {children}
    </div>
  );
}

const jarDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: phoneZone() });

/** The jar's papers (Jar.jsx), one steady for each note. */
const JAR_PAPERS = ["white", "butter", "lilac", "sky", "cream", "mint", "kraft", "rose"];
export const jarPaperOf = (id) => {
  let h = 7;
  for (const ch of String(id ?? "")) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return JAR_PAPERS[h % JAR_PAPERS.length];
};

/** A note from the jar, on one of the jar's little papers. */
export function JarPaper({ entry }) {
  const note = entry.note;
  const foot = [
    entry.record?.at ? jarDay.format(new Date(entry.record.at)).toLowerCase() : null,
    entry.fresh ? "a brand new one ♡" : entry.revisited ? "a little favourite, revisited" : null,
  ].filter(Boolean);
  return (
    <article className="reveal-paper jar-paper" data-jar={jarPaperOf(note.id)}>
      <ScrollArea className="jar-paper__scroll">
        <p className="jar-paper__label">{note.label}</p>
        <p className="jar-paper__hey">hey, you.</p>
        <p className="jar-paper__text">{note.text}</p>
        <p className="jar-paper__byline">{note.byline}</p>
        {foot.length > 0 && <p className="jar-paper__foot">{foot.join(" · ")}</p>}
      </ScrollArea>
    </article>
  );
}

export const NOTE_DATA = { butter: "butter", cream: "cream", paper: "white", kraft: "kraft" };
/** The back of a note, folded down over its words: its own outline, seen from behind. */
export function NoteBack({ note }) {
  const box = useRef(null);
  const tall = useTall(box, NOTE, 300);
  return (
    <span ref={box} className="note-back note-cut" data-note={note.paper}>
      <svg viewBox={`0 0 ${NOTE} ${tall}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d={noteCut(note.paper, NOTE, tall)} fill="var(--n2)" stroke="var(--nl)" strokeWidth="1.8" strokeLinejoin="round" />
        <path d={`M0 ${tall / 2}H${NOTE}`} stroke="var(--nl)" strokeWidth="1.6" opacity=".6" />
      </svg>
    </span>
  );
}
/** A little note (or an update, or a surprise), on its own sticky-note paper with one corner turned up. */
export function NotePaper({ note, signature }) {
  if (note.look === 2)
    return (
      <article className="reveal-paper reveal-page">
        <PageScroll>
          <NotePage note={note} signature={signature} />
        </PageScroll>
      </article>
    );
  return <OldNotePaper note={note} signature={signature} />;
}
function OldNotePaper({ note, signature }) {
  const kind = NOTE_KIND[note.kind] ?? NOTE_KIND.note;
  const paragraphs = String(note.body ?? "").split(/\n{2,}/);
  return (
    <article className="reveal-paper note-sheet note-art" data-note={NOTE_DATA[note.colour] ?? "butter"} data-kind={note.kind}>
      <span className="note-sheet__corner" aria-hidden="true">
        <svg viewBox="0 0 39 39">
          <path d="M0 38.2V10A9 9 0 0 1 9 1H38.2Z" fill="var(--n2)" stroke="var(--nl)" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      </span>
      <ScrollArea className="note-sheet__scroll">
        <p className="note-sheet__meta">
          {kind.label} · {writtenOn(note.at)}
        </p>
        <h2 className="note-sheet__title">{note.title}</h2>
        <div className="note-sheet__body">
          {paragraphs.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
        <p className="note-sheet__sign">— {signature.toLowerCase()} ♡</p>
      </ScrollArea>
    </article>
  );
}

const SIGNOFF = /(yours|love|always|xo|forever|♡|❤)/i;

function paragraphsOf(letter) {
  if (Array.isArray(letter.mascot?.body)) return letter.mascot.body;
  return String(letter.body ?? "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** A sheet torn by hand, all the way round: a polygon a couple of pixels off its straight edges. */
const TORN = (() => {
  const off = (i) => (Math.sin(i * 2.3) * 1.6 + Math.sin(i * 4.9) * 1.1).toFixed(1);
  const points = [];
  const n = 26;
  const m = 40;
  for (let i = 0; i <= n; i += 1) points.push(`${((i / n) * 100).toFixed(1)}% calc(3px + ${off(i)}px)`);
  for (let i = 1; i <= m; i += 1) points.push(`calc(100% - 3px + ${off(i + 40)}px) ${((i / m) * 100).toFixed(1)}%`);
  for (let i = 1; i <= n; i += 1) points.push(`${(100 - (i / n) * 100).toFixed(1)}% calc(100% - 3px + ${off(i + 90)}px)`);
  for (let i = 1; i < m; i += 1) points.push(`calc(3px + ${off(i + 130)}px) ${(100 - (i / m) * 100).toFixed(1)}%`);
  return `polygon(${points.join(",")})`;
})();

/** What a letter is written on: its paper's edge and print, behind the words. */
export function SheetGround({ stock }) {
  return (
    <span className="letter-sheet__ground" aria-hidden="true">
      {stock === "deckle" && (
        <>
          <i style={{ clipPath: TORN, background: "var(--pl)" }} />
          <i style={{ clipPath: TORN, background: "var(--p2)", inset: "1.5px" }} />
        </>
      )}
      {stock === "petals" && (
        <>
          <svg className="letter-sheet__sprig" viewBox="0 0 110 110">
            <path d="M112 12C92 18 78 32 72 54M94 21c-4-8-12-10-20-8 4 8 12 11 20 8ZM82 34c4-1 13 1 16 9-8 2-14-1-16-9ZM75 48c-6-7-14-7-21-3 5 7 13 9 21 3Z" fill="var(--pb)" stroke="var(--pb)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fillOpacity=".9" />
            <path d="M112 12C92 18 78 32 72 54" fill="none" stroke="var(--pb)" strokeWidth="2.2" strokeLinecap="round" />
            {[[70, 62, 1.5], [99, 52, 1.1]].map(([x, y, k]) => (
              <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
                {[0, 72, 144, 216, 288].map((r) => (
                  <ellipse key={r} cy="-6" rx="3.6" ry="4.8" transform={`rotate(${r})`} fill="var(--pc)" />
                ))}
                <circle r="2.5" fill="var(--pa)" />
              </g>
            ))}
            <path d="M44 26c-6-3-8-9-5-15 7 2 9 9 5 15ZM101 84c5-5 11-5 16-1-4 6-11 6-16 1Z" fill="var(--pa)" />
          </svg>
          <svg className="letter-sheet__sprig letter-sheet__sprig--low" viewBox="0 0 110 40">
            <path d="M18 24c-7-2-10-8-8-14 8 1 11 7 8 14ZM92 30c-2-7 2-12 9-13 1 7-3 12-9 13Z" fill="var(--pa)" />
            <path d="M46 34c4-8 11-11 19-9-3 8-11 12-19 9ZM46 34c-3-6-9-8-15-6 3 6 9 9 15 6Z" fill="var(--pb)" />
          </svg>
        </>
      )}
    </span>
  );
}

/** A letter on its writing paper; a long one scrolls inside it. `data-settle`: what comes to rest line by line. */
export function LetterPaper({ letter, signature, pair = null }) {
  if (letter.look === 2)
    return (
      <article className="reveal-paper reveal-page">
        <PageScroll>
          <LetterPage letter={letter} signature={signature} pair={pair} />
        </PageScroll>
      </article>
    );
  return <OldLetterPaper letter={letter} signature={signature} />;
}
function OldLetterPaper({ letter, signature }) {
  const paragraphs = paragraphsOf(letter);
  const mascot = letter.author === "mascot";
  const last = paragraphs.at(-1) ?? "";
  const signedOff = !mascot && last.length < 48 && SIGNOFF.test(last);
  const stock = stockOf(letter);
  const look = lookOf(letter, signature);
  const when = letter.kind === "open_when" ? openWhenWords(letter) : "";
  return (
    <article className="reveal-paper letter-sheet stationery" data-paper={stock} data-font={letter.font ?? "hand"} style={{ "--letter-font": handOf(letter.font) }}>
      <SheetGround stock={stock} />
      <ScrollArea className="letter-sheet__scroll">
        <p className="letter-sheet__meta" data-settle="">
          {look.topic && look.topic !== "birthday" && <TopicIcon topic={look.topic} size={20} />}
          {mascot ? "a note from your mascot" : `${letterKind(letter)} · ${writtenOn(letterDate(letter))}`}
        </p>
        <h2 className="letter-sheet__title" data-settle="">{letter.title}</h2>
        {when && !letter.title.toLowerCase().includes(when.toLowerCase()) && (
          <p className="letter-sheet__when" data-settle="">open when {when}</p>
        )}
        <div className="letter-sheet__body">
          {paragraphs.map((paragraph, i) => (
            <p key={i} data-settle="">{paragraph}</p>
          ))}
        </div>
        <footer className="letter-sheet__sign" data-settle="">
          {!mascot && <WaxSeal seal={look.seal} initial={look.initial} size={46} className="letter-sheet__seal" />}
          <span className="letter-sheet__names">
            {mascot ? (
              letter.mascot?.signoff && <span className="letter-sheet__name">{letter.mascot.signoff}</span>
            ) : (
              <>
                {!signedOff && <span className="letter-sheet__yours">yours, always —</span>}
                <span className="letter-sheet__name">{signature}</span>
              </>
            )}
          </span>
        </footer>
      </ScrollArea>
    </article>
  );
}

/** What stands under a letter that isn't ready yet: whose it is, its day, and how long to wait. */
export function SealedWords({ letter, mine = false, signature }) {
  const days = daysUntil(letter.unlockAt);
  const when = letter.kind === "open_when" ? openWhenWords(letter) : "";
  return (
    <>
      <p className="sealed__from">{mine ? `${letterKind(letter)} you wrote` : `${letterKind(letter)} from ${signature.toLowerCase()}`}</p>
      <h2 className="sealed__title">{letter.title}</h2>
      <p className="sealed__when">it opens on {longDate(letter.unlockAt)}</p>
      <p className="sealed__count">{days <= 0 ? "later today ♡" : days === 1 ? "that’s tomorrow ♡" : `just ${days} more days ♡`}</p>
      {when && <p className="sealed__note">open when {when}</p>}
      <p className="sealed__note">{mine ? "your partner sees it waiting, sealed, until that morning." : "some things are worth the wait. it’ll be right here."}</p>
    </>
  );
}

/** A small paper with a few words: a note that isn't there any more, the jar being empty. */
export function MessagePaper({ title, children }) {
  return (
    <article className="reveal-paper message-paper">
      <ScrollArea className="message-paper__scroll">
        <NoteArt colour="cream" size={48} />
        <h2 className="message-paper__title">{title}</h2>
        {children}
      </ScrollArea>
    </article>
  );
}
