// All our answers (round 7): a book of the days they answered, a month to a page, the newest day first. Each day has its question
// and both answers whole; a day only one of them answered is the folded card again, and can still be opened, any time. The days
// nobody answered are folded away at the end of the month: there to be used, never counted.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { haptic } from "../../../../lib/native.js";
import { useModal } from "../../../../shared/edit/modal.js";
import { still } from "../../../../shared/edit/motion.js";
import { leftOf, monthOf, monthsOf, pagesOf, questionWords, seeDays } from "../../../../lib/dayQuestion.js";
import { Go, Heart, Reply } from "./art.jsx";
import KeepDay from "./KeepDay.jsx";
import Pair from "./Pair.jsx";
import { dayWords, monthWords } from "./words.js";
import { rest } from "../../../../shared/rest.js";

const Close = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>;

/** One day of it. */
function Day({ it, today, fresh, people, onWrite, onHeart, onReply }) {
  const { me, partner, name } = people;
  return (
    <li className="dq-day" data-day={it.day}>
      <div className="dq-day__top">
        <small>{dayWords(it.day, today)}</small>
        {it.open && (
          <span className="dq-day__does">
            <button type="button" aria-pressed={it.theirs.hearted} aria-label={`heart ${name}’s answer from ${dayWords(it.day, today)}`} onClick={() => (haptic("light"), onHeart(it, !it.theirs.hearted))}>
              <Heart size={19} />
            </button>
            <KeepDay it={it} when={dayWords(it.day, today)} />
            <button type="button" aria-label={`reply in the chat to ${name}’s answer from ${dayWords(it.day, today)}`} onClick={() => (haptic("light"), onReply(it))}>
              <Reply />
            </button>
          </span>
        )}
      </div>
      <h3>{questionWords(it.question)}</h3>
      <Pair it={it} name={name} me={me} partner={partner} quiet={!fresh} plain onWrite={() => onWrite(it.day)} />
    </li>
  );
}

/** `start`: the day it opens at. */
export default function AnswersBook({ book, start, today, me, partner, name, onWrite, onHeart, onReply, onClose }) {
  const root = useRef(null);
  const scroll = useRef(null);
  const [leaving, setLeaving] = useState(false);
  const months = useMemo(() => monthsOf(book, today), [book, today]);
  const [month, setMonth] = useState(() => monthOf(start));
  const [way, setWay] = useState(null); // the page last turned: "back" or "on"
  const at = Math.max(0, months.indexOf(month));
  const days = pagesOf(book, month, today);
  const left = leftOf(book, month, today);
  const [more, setMore] = useState(false);
  const close = useCallback(() => setLeaving(true), []);
  useModal(root, true, close);
  useEffect(() => {
    if (!leaving) return undefined;
    // (The timer, not the animation's end: under Reduce Motion there is none.)
    const timer = setTimeout(onClose, still() ? 0 : 240);
    return () => clearTimeout(timer);
  }, [leaving, onClose]);
  // The page under it rests while nobody can see it.
  useEffect(() => {
    const page = document.querySelector(".us-home");
    rest(page, true);
    // What opened before is no news any more once the book was in their hands. (The one it opens at is seen as it opens.)
    seeDays(Object.keys(book.days).filter((day) => day < today && day !== start && book.days[day].open));
    return () => rest(page, false);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const day = start < today && scroll.current.querySelector(`[data-day="${start}"]`);
    if (day) scroll.current.scrollTop = Math.max(0, day.offsetTop - 120);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const turn = (by) => {
    haptic("light");
    setWay(by > 0 ? "back" : "on");
    setMore(false);
    setMonth(months[at + by]);
    scroll.current.scrollTop = 0;
  };
  const people = { me, partner, name };
  const first = at === months.length - 1;
  return createPortal(
    <div ref={root} className="dq-book" role="dialog" aria-modal="true" aria-label="all our answers" tabIndex={-1} data-leaving={leaving || undefined}>
      <header className="dq-book__bar">
        <button type="button" onClick={close} aria-label="close">
          <Close />
        </button>
        <h2>all our answers</h2>
        <span />
      </header>
      <div ref={scroll} className="dq-book__scroll">
        <div className="dq-book__month">
          <button type="button" aria-label={months[at + 1] ? monthWords(months[at + 1]) : "no earlier month"} disabled={!months[at + 1]} onClick={() => turn(1)}>
            <Go back />
          </button>
          <h3 aria-live="polite">{monthWords(month)}</h3>
          <button type="button" aria-label={months[at - 1] ? monthWords(months[at - 1]) : "no later month"} disabled={!at} onClick={() => turn(-1)}>
            <Go />
          </button>
        </div>
        <div key={month} className="dq-book__page" data-way={way ?? undefined}>
          {days.length ? (
            <ol>
              {days.map((it) => (
                <Day key={it.day} it={it} today={today} fresh={it.day === start && start < today} people={people} onWrite={onWrite} onHeart={onHeart} onReply={onReply} />
              ))}
            </ol>
          ) : (
            <p className="dq-book__none">nothing from {monthWords(month, true)} yet.</p>
          )}
          {left.length > 0 && (
            <div className="dq-left">
              <button type="button" className="dq-left__more" aria-expanded={more} onClick={() => (haptic("light"), setMore(!more))}>
                {monthWords(month, true)}’s other questions
                <span data-on={more || undefined}>
                  <Go />
                </span>
              </button>
              {more && (
                <ul>
                  {left.map((it) => (
                    <li key={it.day}>
                      <button type="button" onClick={() => (haptic("light"), onWrite(it.day))}>
                        <small>{dayWords(it.day, today)}</small>
                        <span>{questionWords(it.question)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {first && days.length > 0 && <p className="dq-book__none">and this is where it began.</p>}
        </div>
      </div>
    </div>,
    document.body,
  );
}
