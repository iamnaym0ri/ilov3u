import { useEffect, useMemo, useRef, useState } from "react";
import { useAppBack } from "../../shared/AppFrame.jsx";
import { haptic } from "../../lib/native.js";
import { anniversaries, anniversaryLine, boardOrder, fontFamily, letterbox, moveTo, openWhenWords, searchLetters, stampOf } from "../../../shared/letters.js";
import { EmptyState, Glyph, Pin, Stamp, WaxSeal } from "./art.jsx";
import { StickyNote, Ticket } from "./MailHome.jsx";
import { when, writtenOn } from "./format.js";
import { rectOf } from "./Reveal.jsx";

// The pushed screens of notes & letters (2l): the keepsake letterbox (every letter, by year and
// month, each month with its stamp; searched on this phone, never on the server), the sticky
// board (every little note, pinned; a long press picks one up to move it, and the order stays on
// this phone), and the tickets (the notes this person scheduled, counting down; a tap changes one
// until it goes). They open with navigate(url), so the iPhone's edge swipe goes back.

function ScreenHead({ title, subtitle, actions }) {
  const back = useAppBack("/world/mail");
  return (
    <header className="app-section__head">
      <button type="button" className="app-screen__back" onClick={back}>
        notes &amp; letters
      </button>
      <h1 className="app-section__title">{title}</h1>
      {actions && <div className="app-section__actions">{actions}</div>}
      {subtitle && <p className="app-section__subtitle">{subtitle}</p>}
    </header>
  );
}

const Screen = ({ name, children }) => <div className={`app-screen mail-screen mail-screen2 mail2 mail-screen--${name}`}>{children}</div>;

// ---------- the letterbox ----------

function BoxEnvelope({ letter, from, onOpen }) {
  const opened = letter.from === "me" ? Boolean(letter.openedAt) : true;
  return (
    <li>
      <button
        type="button"
        className="box-envelope"
        style={{ "--letter-font": `"${fontFamily(letter.font)}", var(--hand)` }}
        onClick={(event) => onOpen(letter, rectOf(event.currentTarget.querySelector(".wax-seal") ?? event.currentTarget))}
        data-testid={`box-${letter.id}`}
      >
        <svg className="letter-card__flap" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
          <path d="M1 1 L50 37 L99 1" />
        </svg>
        <Stamp kind={stampOf(letter.createdAt)} size={26} />
        <span className="box-envelope__seal">
          <WaxSeal seal={letter.seal ?? "heart"} size={26} broken={opened} />
        </span>
        <span className="box-envelope__who">{letter.from === "me" ? "from you" : `from ${from}`}</span>
        <span className="box-envelope__title">{letter.kind === "open_when" ? `open when ${openWhenWords(letter)}` : letter.title}</span>
        <span className="box-envelope__date">{writtenOn(letter.createdAt)}</span>
      </button>
    </li>
  );
}

export function LetterboxScreen({ letters, written, signature, onOpen, onWrite }) {
  const from = signature.toLowerCase();
  const [query, setQuery] = useState("");
  const [who, setWho] = useState("all");
  useEffect(() => {
    document.title = "the letterbox ♡";
  }, []);
  const all = useMemo(() => [...letters, ...written].filter((letter) => letter.author !== "mascot"), [letters, written]);
  const shown = who === "all" ? all : all.filter((letter) => letter.from === who);
  const years = useMemo(() => letterbox(shown), [shown]);
  const found = query.trim() ? searchLetters(shown, query, { names: { partner: from, me: "you" } }) : null;
  const memory = anniversaries(all)[0] ?? null;
  const total = years.reduce((n, year) => n + year.months.reduce((m, month) => m + month.letters.length, 0), 0);

  return (
    <Screen name="box">
      <ScreenHead title="the letterbox" subtitle={all.length ? `${all.length} ${all.length === 1 ? "letter" : "letters"} kept, just for you two` : "every letter you two write lands here"} />
      <div className="app-section__body">
        {all.length === 0 ? (
          <div className="mail-white">
            <EmptyState kind="box" line="your letterbox is empty for now. every letter you two write is kept here ♡" action="write the first one" onAction={onWrite} />
          </div>
        ) : (
          <>
            <label className="mail-search">
              <Glyph name="search" size={18} />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="search your letters" aria-label="search your letters" enterKeyHint="search" data-testid="box-search" />
              {query && (
                <button type="button" className="mail-link" onClick={() => setQuery("")} aria-label="clear the search">
                  <Glyph name="close" size={16} />
                </button>
              )}
            </label>
            <div className="mail-filter" role="group" aria-label="whose letters">
              {[
                ["all", "all"],
                ["partner", `from ${from}`],
                ["me", "from you"],
              ].map(([key, label]) => (
                <button key={key} type="button" aria-pressed={who === key} onClick={() => setWho(key)}>
                  {label}
                </button>
              ))}
            </div>
            {memory && !found && (
              <button type="button" className="box-card__memory" onClick={(event) => onOpen(memory.letter, rectOf(event.currentTarget))} style={{ border: 0, textAlign: "left", cursor: "pointer" }}>
                <Stamp kind={stampOf(memory.letter.createdAt)} size={26} />
                {anniversaryLine(memory, { partner: from })} “{memory.letter.title}”
              </button>
            )}
            {found ? (
              found.length ? (
                <section aria-label="what the search found" className="box-month">
                  <p className="box-month__head">
                    {found.length === 1 ? "one letter" : `${found.length} letters`} with those words
                  </p>
                  <ul className="box-grid">
                    {found.map((letter) => (
                      <BoxEnvelope key={letter.id} letter={letter} from={from} onOpen={onOpen} />
                    ))}
                  </ul>
                </section>
              ) : (
                <div className="mail-white">
                  <EmptyState kind="search" line="nothing with those words. try fewer, or another way of saying it ♡" action="clear the search" onAction={() => setQuery("")} />
                </div>
              )
            ) : total === 0 ? (
              <div className="mail-white">
                <EmptyState kind="box" line={who === "me" ? "the letters you write land here too ♡" : `when ${from}’s letters open, they’re kept here ♡`} action="see them all" onAction={() => setWho("all")} />
              </div>
            ) : (
              years.map((year) => (
                <section key={year.year} aria-label={year.year} style={{ display: "grid", gap: 12 }}>
                  <h2 className="box-year">{year.year}</h2>
                  {year.months.map((month) => (
                    <section key={month.key} className="box-month" aria-label={`${month.name} ${year.year}`}>
                      <p className="box-month__head">
                        <Stamp kind={month.stamp} size={22} />
                        {month.name}
                        <span style={{ marginLeft: "auto", fontWeight: 600, color: "var(--text-faint)" }}>{month.letters.length === 1 ? "one letter" : `${month.letters.length} letters`}</span>
                      </p>
                      <ul className="box-grid">
                        {month.letters.map((letter) => (
                          <BoxEnvelope key={letter.id} letter={letter} from={from} onOpen={onOpen} />
                        ))}
                      </ul>
                    </section>
                  ))}
                </section>
              ))
            )}
          </>
        )}
      </div>
    </Screen>
  );
}

// ---------- the sticky board ----------

const BOARD_KEY = (whose) => `ilov3u.board.${whose}`;
const readOrder = (whose) => {
  try {
    const saved = JSON.parse(localStorage.getItem(BOARD_KEY(whose)) ?? "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

/**
 * Every little note, pinned on a board. A long press picks a note up; dragging it over another
 * puts it in that place, and the order stays on this phone (it's only how they like their board).
 */
export function BoardScreen({ notes, signature, whose = "theirs", onOpen, onWrite }) {
  const from = signature.toLowerCase();
  const [saved, setSaved] = useState(() => readOrder(whose));
  const order = boardOrder(notes, saved);
  const byId = new Map(notes.map((note) => [note.id, note]));
  const [drag, setDrag] = useState(null); // { id, target, dx, dy }
  const press = useRef(null);
  const dropped = useRef(0);
  const grid = useRef(null);
  useEffect(() => {
    document.title = whose === "mine" ? "notes you sent ♡" : "the board ♡";
  }, [whose]);
  // Once a note is picked up, the finger moves it rather than scrolling the page.
  useEffect(() => {
    const el = grid.current;
    if (!el) return undefined;
    const hold = (event) => press.current?.lifted && event.cancelable && event.preventDefault();
    el.addEventListener("touchmove", hold, { passive: false });
    return () => el.removeEventListener("touchmove", hold);
  }, [notes.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = (next) => {
    setSaved(next);
    try {
      localStorage.setItem(BOARD_KEY(whose), JSON.stringify(next));
    } catch {
      // private mode: the order lasts until they leave
    }
  };
  const slotAt = (x, y) => {
    const el = document.elementFromPoint(x, y)?.closest?.("[data-slot]");
    return el && grid.current?.contains(el) ? el.dataset.slot : null;
  };
  const down = (id) => (event) => {
    if (event.button > 0) return;
    const start = { x: event.clientX, y: event.clientY };
    clearTimeout(press.current?.timer);
    press.current = {
      id,
      start,
      moved: false,
      timer: setTimeout(() => {
        haptic("medium");
        setDrag({ id, target: id, dx: 0, dy: 0 });
        press.current.lifted = true;
      }, 280),
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const move = (event) => {
    const p = press.current;
    if (!p) return;
    const dx = event.clientX - p.start.x;
    const dy = event.clientY - p.start.y;
    if (!p.lifted) {
      if (Math.hypot(dx, dy) > 8) {
        clearTimeout(p.timer);
        press.current = null; // a scroll, not a pick-up
      }
      return;
    }
    p.moved = true;
    const target = slotAt(event.clientX, event.clientY) ?? drag?.target ?? p.id;
    setDrag({ id: p.id, target, dx, dy });
  };
  const up = () => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    clearTimeout(p.timer);
    if (p.lifted) {
      dropped.current = Date.now();
      if (drag && drag.target && drag.target !== p.id) {
        save(moveTo(order, p.id, order.indexOf(drag.target)));
        haptic("light");
      }
      setDrag(null);
    }
  };
  const open = (note, origin) => {
    if (press.current?.lifted || drag || Date.now() - dropped.current < 450) return;
    onOpen(note, origin);
  };

  return (
    <Screen name="board">
      <ScreenHead
        title={whose === "mine" ? "notes you sent" : "the board"}
        subtitle={notes.length ? (whose === "mine" ? `${notes.length} little ${notes.length === 1 ? "note" : "notes"} on ${from}’s board` : `${notes.length} little ${notes.length === 1 ? "note" : "notes"} from ${from}`) : null}
        actions={
          <button type="button" className="mail-pill mail-pill--small" onClick={onWrite}>
            <Glyph name="plus" size={14} /> a note
          </button>
        }
      />
      <div className="app-section__body">
        {notes.length === 0 ? (
          <div className="mail-white">
            <EmptyState kind="sticky" line={whose === "mine" ? `the notes you stick on ${from}’s board show here too ♡` : `no little notes yet. the ones ${from} sends stick right here ♡`} action={`stick one on ${from}’s board`} onAction={onWrite} />
          </div>
        ) : (
          <div className="board">
            <ul className="board__grid" ref={grid} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
              {order.map((id) => {
                const note = byId.get(id);
                const dragging = drag?.id === id;
                return (
                  <li key={id} className="board__slot" data-slot={id} data-dragging={dragging || undefined} data-target={drag && drag.target === id && !dragging ? true : undefined} style={dragging ? { transform: `translate(${drag.dx}px, ${drag.dy}px)`, zIndex: 3 } : undefined}>
                    <Pin />
                    <StickyNote
                      note={note}
                      wash={false}
                      unread={whose === "theirs" && !note.openedAt}
                      meta={whose === "mine" ? (note.openedAt ? "read ♡" : "not opened yet") : when(note.at)}
                      onOpen={open}
                      onPointerDown={down(id)}
                      onContextMenu={(event) => event.preventDefault()}
                    />
                  </li>
                );
              })}
            </ul>
            <p className="board__hint">hold a note to pick it up, then move it where you like</p>
          </div>
        )}
      </div>
    </Screen>
  );
}

// ---------- tickets ----------

export function TicketsScreen({ upcoming, signature, onOpen, onWrite }) {
  const from = signature.toLowerCase();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    document.title = "tickets ♡";
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return (
    <Screen name="tickets">
      <ScreenHead
        title="tickets"
        subtitle={upcoming.length ? `${upcoming.length === 1 ? "one note" : `${upcoming.length} notes`} on the way to ${from}. tap one to change it` : null}
        actions={
          <button type="button" className="mail-pill mail-pill--small" onClick={onWrite}>
            <Glyph name="plus" size={14} /> a ticket
          </button>
        }
      />
      <div className="app-section__body">
        {upcoming.length === 0 ? (
          <div className="mail-white">
            <EmptyState kind="ticket" line={`nothing on its way. a ticket waits for its time, then finds ${from} ♡`} action="schedule a note" onAction={onWrite} />
          </div>
        ) : (
          <ul className="ticket-list">
            {upcoming.map((note) => (
              <li key={note.id}>
                <Ticket note={note} to={from} wide onOpen={onOpen} now={now} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Screen>
  );
}
