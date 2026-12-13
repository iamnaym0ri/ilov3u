import { useLayoutEffect, useRef } from "react";
import { Icon } from "../../shared/WorldPrimitives.jsx";
import { mediaUrl } from "../../lib/media.js";
import { fontFamily, letterLines, openWhenWords } from "../../../shared/letters.js";
import { toneFor } from "./Envelope.jsx";
import { EnvelopeDrawing, Glyph, PressedFlower, WaxSeal } from "./art.jsx";
import { NOTE_KIND, letterDate, letterKind } from "./MailHome.jsx";
import { daysUntil, longDate, writtenOn } from "./format.js";
import { phoneZone } from "../../../shared/timeZone.js";

// The papers that open in the middle of the screen (Reveals.jsx): a jar note, a little note, a
// letter, a sealed letter and a quiet message. Each is drawn the same way every time it's called:
// the reveal draws it once more per panel while it unfolds. Long ones scroll inside their paper.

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

/** A note from the jar, on the jar's cream paper. */
export function JarPaper({ entry }) {
  const note = entry.note;
  const foot = [
    entry.record?.at ? jarDay.format(new Date(entry.record.at)).toLowerCase() : null,
    entry.fresh ? "a brand new one ♡" : entry.revisited ? "a little favourite, revisited" : null,
  ].filter(Boolean);
  return (
    <article className="reveal-paper jar-paper">
      <span className="reveal-paper__tape" aria-hidden="true" />
      <ScrollArea className="jar-paper__scroll">
        <p className="jar-paper__label">{note.label}</p>
        <p className="jar-paper__hey">hey, u.</p>
        <p className="jar-paper__text">{note.text}</p>
        <p className="jar-paper__byline">{note.byline}</p>
        {foot.length > 0 && <p className="jar-paper__foot">{foot.join(" · ")}</p>}
      </ScrollArea>
    </article>
  );
}

/** A little note (or an update, or a surprise), on notepad paper with a strip of tape. */
export function NotePaper({ note, signature }) {
  const kind = NOTE_KIND[note.kind] ?? NOTE_KIND.note;
  const paragraphs = String(note.body ?? "").split(/\n{2,}/);
  return (
    <article className="reveal-paper note-sheet" data-kind={note.kind}>
      <span className="reveal-paper__tape note-sheet__tape" aria-hidden="true" />
      <span className="note-sheet__mark" aria-hidden="true">
        <Icon name={kind.icon} size={17} />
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

/** The longest the reveal takes: after this many lines, the rest come together. */
const REVEAL_LINES = 18;

/** What the writer tucked in: a pressed flower, a photo, a song, a voice note. */
export function LetterAddins({ addins = {} }) {
  if (!addins || !Object.keys(addins).length) return null;
  return (
    <div className="letter-addins">
      {addins.photo && (
        <figure className="letter-polaroid" style={{ margin: 0 }}>
          <img src={mediaUrl(addins.photo)} alt="a photo tucked in the letter" />
        </figure>
      )}
      {addins.song && (
        <a className="letter-song" href={addins.song.url} target="_blank" rel="noreferrer" data-testid="letter-song">
          <span className="vinyl" aria-hidden="true">{addins.song.cover && <img src={addins.song.cover} alt="" />}</span>
          <span>
            {addins.song.title ?? "a song for you"}
            <small>{addins.song.artist ?? "tap to listen"}</small>
          </span>
          <Glyph name="song" size={18} />
        </a>
      )}
      {addins.voice && (
        <div className="letter-voice">
          <span className="addin__icon" aria-hidden="true">
            <Glyph name="voice" />
          </span>
          <span>
            a voice note
            <small>{addins.voice.seconds}s</small>
          </span>
          <audio controls preload="none" src={mediaUrl(addins.voice.media)} aria-label="the voice note in the letter" style={{ gridColumn: "1 / -1", width: "100%" }} />
        </div>
      )}
      {addins.flower && <PressedFlower kind={addins.flower} size={54} />}
    </div>
  );
}

/**
 * A letter on its writing paper, in its writer's hand; a long one scrolls inside it. `reveal`:
 * the first opening, when the words appear line by line (the writer's handwriting, as the
 * intro's second page shows it).
 */
export function LetterPaper({ letter, signature, reveal = false }) {
  const paragraphs = paragraphsOf(letter);
  const mascot = letter.author === "mascot";
  const last = paragraphs.at(-1) ?? "";
  const signedOff = !mascot && last.length < 48 && SIGNOFF.test(last);
  const styled = !mascot;
  let n = 0;
  const next = () => Math.min(REVEAL_LINES, n++);
  const title = letter.kind === "open_when" && (letter.whenKey || letter.openWhen) && !letter.title.toLowerCase().includes(openWhenWords(letter).toLowerCase()) ? `open when ${openWhenWords(letter)}` : null;
  return (
    <article
      className={`reveal-paper letter-sheet${styled ? " letter-paper" : ""}`}
      data-tone={toneFor(letter)}
      data-paper={styled ? (letter.paper ?? "cream") : undefined}
      data-font={styled ? letter.font ?? "hand" : undefined}
      data-reveal={(reveal && styled) || undefined}
      style={styled ? { "--letter-font": `"${fontFamily(letter.font)}", var(--hand)` } : undefined}
    >
      <ScrollArea className="letter-sheet__scroll">
        <span className="letter-sheet__sprig">{mascot ? null : <WaxSeal seal={letter.seal ?? "heart"} size={34} broken />}</span>
        <p className="letter-sheet__meta">{mascot ? "a note from your mascot" : `${letterKind(letter)} · ${writtenOn(letterDate(letter))}`}</p>
        <h2 className="letter-sheet__title">{letter.title}</h2>
        {title && <p className="letter-sheet__when">{title}</p>}
        <div className="letter-sheet__body">
          {paragraphs.map((paragraph, i) => (
            <p key={i}>
              {styled
                ? letterLines(paragraph).map((line, j) => (
                    <span key={j} className="reveal-line" style={{ "--n": next() }}>
                      {line}
                    </span>
                  ))
                : paragraph}
            </p>
          ))}
        </div>
        {styled && <LetterAddins addins={letter.addins} />}
        <footer className="letter-sheet__sign">
          {mascot ? (
            letter.mascot?.signoff && <p className="letter-sheet__name">{letter.mascot.signoff}</p>
          ) : (
            <>
              {!signedOff && <p className="letter-sheet__yours">yours, always —</p>}
              <p className="letter-sheet__name">{signature}</p>
            </>
          )}
        </footer>
      </ScrollArea>
    </article>
  );
}

const sealDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: phoneZone() });

/** A letter that isn't ready yet: its envelope with the date seal, and how long to wait. */
export function SealedPaper({ letter, mine = false, signature }) {
  const days = daysUntil(letter.unlockAt);
  const parts = sealDate.formatToParts(new Date(letter.unlockAt));
  const month = parts.find((part) => part.type === "month")?.value.toUpperCase() ?? "";
  const day = parts.find((part) => part.type === "day")?.value ?? "";
  return (
    <article className="reveal-paper sealed-paper">
      <ScrollArea className="sealed-paper__scroll">
        <div className="sealed-paper__envelope">
          <EnvelopeDrawing locked month={month} day={day} />
        </div>
        <p className="sealed-paper__from">{mine ? `${letterKind(letter)} you wrote` : `${letterKind(letter)} from ${signature.toLowerCase()}`}</p>
        <h2 className="sealed-paper__title">{letter.title}</h2>
        <p className="sealed-paper__when">it opens on {longDate(letter.unlockAt)}</p>
        <p className="sealed-paper__count">{days <= 0 ? "later today ♡" : days === 1 ? "that’s tomorrow ♡" : `just ${days} more days ♡`}</p>
        <p className="sealed-paper__note">{mine ? "they see it waiting, sealed, with its date, until that morning." : "some things are worth the wait. it’ll be right here."}</p>
      </ScrollArea>
    </article>
  );
}

/** A small paper with a few words: a note that isn't there any more, the jar being empty. */
export function MessagePaper({ title, children }) {
  return (
    <article className="reveal-paper message-paper">
      <span className="reveal-paper__tape" aria-hidden="true" />
      <ScrollArea className="message-paper__scroll">
        <h2 className="message-paper__title">{title}</h2>
        {children}
      </ScrollArea>
    </article>
  );
}
