// Today's question on the Us page (round 7): what they're asked, the folded card with their two answers (Pair.jsx), and the way
// to all the others (AnswersBook.jsx). "/world/me?question=1", where its notification leads, brings the card into view: with the
// line to write on open, or, when both have answered, just in time to see it open.
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { dismiss, useIncoming } from "../../../../lib/incoming.js";
import { haptic } from "../../../../lib/native.js";
import { still } from "../../../../shared/edit/motion.js";
import { useResting } from "../../../../shared/resting.js";
import { aheadOf, dayOf, freshOf, questionWords, seeDays, seenDays, useAnswers, useHeartAnswer, useOther, useToday } from "../../../../lib/dayQuestion.js";
import { Go, Turn } from "./art.jsx";
import AnswerSheet from "./AnswerSheet.jsx";
import AnswersBook from "./AnswersBook.jsx";
import Pair from "./Pair.jsx";
import { carried, dayWords, weekday, whoseDay } from "./words.js";
import "./question.css";

export default memo(function QuestionCard({ paired, me, partner }) {
  const book = useAnswers({ enabled: paired }).data ?? null;
  return paired && book && book.began != null ? <Card book={book} me={me} partner={partner} /> : null;
});

function Card({ book, me, partner }) {
  const today = useToday();
  const card = useRef(null);
  const [writing, setWriting] = useState(null); // the day whose answer is being written
  const name = partner?.name ?? "your partner";
  const [reading, setReading] = useState(null); // the day the book opens at
  const [other, turn] = useOther(today);
  const it = dayOf(book, today, other);
  const navigate = useNavigate();
  const heart = useHeartAnswer();
  const onHeart = (day, on) => heart.mutate({ day: day.day, id: day.theirs.id, on });
  // (Only written into the chat's field: sending it, or not, is theirs.)
  const onReply = (day) => navigate("/world/chat", { state: { carry: carried(day.theirs.text) } });
  // What opened before this phone ever kept count is no news.
  const [seen, setSeen] = useState(() => {
    if (!seenDays()) seeDays(Object.keys(book.days).filter((day) => day < today && book.days[day].open));
    return seenDays() ?? [];
  });
  const fresh = freshOf(book, today, seen);
  const ahead = aheadOf(book, today);
  const older = Object.keys(book.days).some((day) => day < today);
  const read = useCallback(() => (haptic("light"), setReading(today)), [today]);
  const shut = useCallback(() => (setReading(null), setSeen(seenDays() ?? [])), []);
  useResting(card);

  // Their answer comes while this card is being looked at: the card itself says so, no notice over it.
  const news = useIncoming();
  useEffect(() => {
    if (news?.kind !== "day_answer" || news.count > 1) return;
    const box = card.current?.getBoundingClientRect();
    if (box?.height && box.top > -box.height / 3 && box.bottom < window.innerHeight + box.height / 3) dismiss(news.id);
  }, [news]);

  // From the notification: here it is.
  const [params, setParams] = useSearchParams();
  const asked = params.get("question");
  useEffect(() => {
    if (!asked) return undefined;
    const timer = setTimeout(() => {
      // (At once when there's something to write: the sheet that comes up would stop a slow way there.)
      card.current?.scrollIntoView({ block: "center", behavior: still() || !it?.mine ? "auto" : "smooth" });
      if (!it?.mine) setWriting(today);
      // (Out of the address, so the next one is noticed again; `over`: the page stays where it is, AppFrame.jsx.)
      setParams((had) => (had.delete("question"), had), { replace: true, state: { over: true } });
    }, 260);
    return () => clearTimeout(timer);
  }, [asked]); // eslint-disable-line react-hooks/exhaustive-deps

  // The card's own ground is in three pieces, so it can grow by moving: its top stays, the middle stretches, the bottom goes down.
  const ground = useRef(null);
  const below = useCallback((more) => {
    if (!card.current) return null; // (the page was left as the card opened, and is back: it stands open, nothing moves)
    const [, middle, bottom] = ground.current.children;
    const out = [[middle, `scaleY(${(middle.offsetHeight - more) / middle.offsetHeight})`], [bottom, `translate3d(0, ${-more}px, 0)`]];
    for (let next = card.current.nextElementSibling; next; next = next.nextElementSibling) out.push([next, `translate3d(0, ${-more}px, 0)`]);
    return out;
  }, []);
  if (!it) return null;
  return (
    <section ref={card} className="profile-card dq-card" aria-label="today’s question">
      <div ref={ground} className="dq-ground" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="dq-top">
        <small>today’s question</small>
        <h2 key={it.question}>{questionWords(it.question)}</h2>
      </div>
      <Pair key={today} it={it} name={name} me={me} partner={partner} below={below} onRead={read} onWrite={() => (haptic("light"), setWriting(today))} onHeart={onHeart} onReply={onReply}>
        <div className="dq-foot">
          {ahead && !fresh && <p className="dq-soft">it’s already {weekday(ahead)} where {name} is, and tomorrow’s answer is waiting.</p>}
          {fresh && (
            <button type="button" className="dq-fresh" onClick={() => (haptic("light"), setReading(fresh))}>
              {whoseDay(fresh, today)} are open
              <Go />
            </button>
          )}
          {it.free && (
            <button type="button" className="dq-other" onClick={() => (haptic("light"), turn())}>
              <Turn />
              {other ? "the first one again" : "ask us another"}
            </button>
          )}
          {(older || it.open) && (
            <button type="button" className={`dq-more${older ? "" : " dq-more--first"}`} aria-haspopup="dialog" onClick={read}>
              all our answers
              <Go />
            </button>
          )}
        </div>
      </Pair>
      {reading && <AnswersBook book={book} start={reading} today={today} me={me} partner={partner} name={name} onWrite={setWriting} onHeart={onHeart} onReply={(day) => (setReading(null), onReply(day))} onClose={shut} />}
      <AnswerSheet it={writing ? dayOf(book, writing, writing === today && other) : null} name={name} title={writing && writing !== today ? dayWords(writing, today) : undefined} onClose={() => setWriting(null)} />
    </section>
  );
}
