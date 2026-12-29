import { useEffect, useRef, useState } from "react";
import { CHOICES, CHOICE_MAX, QUESTIONS, QUESTION_MAX, answerMessage } from "../../../../../../shared/duo/quizzes.js";
import { newKey, tagsOf } from "../../../../../lib/gameSeal.js";
import { haptic } from "../../../../../lib/native.js";
import { prefersLessMotion } from "../../../../../shared/effects.js";
import { useSealedParts } from "../../sealedParts.js";
import { useKept } from "../_kept/useKept.js";
import { useDraft } from "../_made/draft.js";
import { Loved, Making, OnItsWay, Unwrap, useSays } from "../_made/Gift.jsx";
import QuizGift from "../_made/QuizGift.jsx";
import { sealMade } from "../_made/send.js";
import { IDEAS } from "./ideas.js";
import "./quiz.css";

// Quizzes (phase 7b; they were plain on the server before): one writes a round and answers it, the
// other answers too, then both see where they matched. The questions and choices, with the round's
// key, are one sealed `play` item (part "quiz"); each person's picks are a sealed item of their own
// (part "answers"); beside them go HMAC tags of "q<n>:<choice>" under the round's key, which the
// server compares without learning any choice. No word here is kept in web
// storage (the receiver's picks so far are, as numbers).

const TAG = [54, 74];
const OPEN_MS = 1250;
const clean = (text, max) => text.replace(/\s+/g, " ").trim().slice(0, max);
const blank = () => ({ text: "", choices: ["", ""], pick: null });
const isBlank = (q) => !q.text.trim() && q.choices.every((c) => !c.trim());
const isIdea = (q) => IDEAS.some((idea) => idea.text === q.text && idea.choices.join("|") === q.choices.join("|"));

/** What a question still needs, or null when it can go. */
function missing(q) {
  if (!clean(q.text, QUESTION_MAX)) return "ask them something about you";
  if (!q.choices.every((c) => clean(c, CHOICE_MAX))) return q.choices.length > CHOICES[0] ? "one answer is still empty" : "now two answers to choose from";
  if (q.pick == null) return "tap the heart by your own answer";
  return null;
}

function Heart() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 20.3C5.6 16 2.8 12.7 2.8 9.1 2.8 6.4 4.9 4.4 7.4 4.4c1.9 0 3.6 1 4.6 2.7 1-1.7 2.7-2.7 4.6-2.7 2.5 0 4.6 2 4.6 4.7 0 3.6-2.8 6.9-9.2 11.2Z" />
    </svg>
  );
}

/** The questions as beads on a thread: where you are, which are done. */
function Beads({ count, at, done, onGo, more }) {
  return (
    <div className="qz-beads" role="group" aria-label="the questions">
      {Array.from({ length: count }, (_, i) => (
        <button key={i} type="button" className="qz-bead" data-done={done(i) || undefined} aria-current={i === at || undefined} aria-label={`question ${i + 1}`} onClick={() => onGo(i)}>
          <span>{i + 1}</span>
        </button>
      ))}
      {more && (
        <button type="button" className="qz-bead qz-bead--more" onClick={more} aria-label="one more question">
          <span>+</span>
        </button>
      )}
    </div>
  );
}

/** Writing: one card at a time. */
function Composer({ duo }) {
  const [draft, setDraft, clearDraft] = useDraft("quizzes", () => ({ questions: [blank()], at: 0, idea: 0 }));
  const { questions, at } = draft;
  const q = questions[at];
  const unfinished = questions.findIndex(missing);
  const them = duo.names?.[duo.them] ?? "them";
  const go = (to) => {
    setDraft((old) => ({ ...old, at: to }));
    haptic("light");
  };
  const edit = (change) => setDraft((old) => ({ ...old, questions: old.questions.map((one, k) => (k === old.at ? { ...one, ...change(one) } : one)) }));
  const canGrow = questions.length < QUESTIONS[1];
  const fresh = isBlank(q) || isIdea(q);
  function add(card = blank()) {
    setDraft((old) => ({ ...old, questions: [...old.questions, card], at: old.questions.length }));
    haptic("light");
  }
  function idea() {
    const used = new Set(questions.map((one) => one.text));
    const order = IDEAS.map((_, i) => IDEAS[(draft.idea + i) % IDEAS.length]);
    const next = order.find((one) => !used.has(one.text));
    if (!next) return;
    const card = { text: next.text, choices: [...next.choices], pick: null };
    setDraft((old) => ({ ...old, idea: IDEAS.indexOf(next) + 1, ...(fresh ? { questions: old.questions.map((one, k) => (k === old.at ? card : one)) } : { questions: [...old.questions, card], at: old.questions.length }) }));
    haptic("light");
  }
  function takeAway() {
    setDraft((old) => ({ ...old, questions: old.questions.filter((_, k) => k !== old.at), at: Math.max(0, old.at - 1) }));
    haptic("light");
  }
  return (
    <Making
      duo={duo}
      canSend={unfinished < 0}
      why={missing(q) ?? `question ${unfinished + 1} isn’t finished yet`}
      sendLabel={`seal it for ${them} ♡`}
      onSend={async () => {
        const round = questions.map((one) => ({ text: clean(one.text, QUESTION_MAX), choices: one.choices.map((c) => clean(c, CHOICE_MAX)) }));
        const picks = questions.map((one) => one.pick);
        const key = newKey();
        const item = await sealMade("quizzes", "quiz", { questions: round, key });
        const answers = await sealMade("quizzes", "answers", { picks });
        const tags = await tagsOf(key, picks.map((choice, i) => answerMessage(i, choice)));
        const match = await duo.start({ item, answers, choices: round.map((one) => one.choices.length), tags });
        if (match) clearDraft();
        return match;
      }}
    >
      <Beads count={questions.length} at={at} done={(i) => !missing(questions[i])} onGo={go} more={canGrow && !missing(q) ? () => add() : null} />
      <div className="qz-card" key={at}>
        <div className="qz-write">
          <span aria-hidden="true">{`${q.text} `}</span>
          <textarea value={q.text} maxLength={QUESTION_MAX} rows={1} placeholder="how well do you know me?" aria-label={`question ${at + 1}`} onChange={(event) => edit(() => ({ text: event.target.value.replace(/\n/g, " ") }))} />
        </div>
        <ul className="qz-choices">
          {q.choices.map((choice, c) => (
            <li key={c} data-mine={q.pick === c || undefined}>
              <button type="button" className="qz-mine" aria-pressed={q.pick === c} aria-label={`my answer is number ${c + 1}`} onClick={() => (edit(() => ({ pick: c })), haptic("light"))}>
                <Heart />
              </button>
              <input value={choice} maxLength={CHOICE_MAX} placeholder={c === 0 ? "one answer" : c === 1 ? "another" : "and another"} aria-label={`answer ${c + 1}`} enterKeyHint="next" onChange={(event) => edit((old) => ({ choices: old.choices.map((x, k) => (k === c ? event.target.value : x)) }))} />
              {q.choices.length > CHOICES[0] && (
                <button type="button" className="qz-drop" aria-label={`take away answer ${c + 1}`} onClick={() => edit((old) => ({ choices: old.choices.filter((_, k) => k !== c), pick: old.pick === c ? null : old.pick != null && old.pick > c ? old.pick - 1 : old.pick }))}>
                  <svg viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M6 6l8 8M14 6l-8 8" />
                  </svg>
                </button>
              )}
            </li>
          ))}
        </ul>
        {q.choices.length < CHOICES[1] && (
          <button type="button" className="qz-more" onClick={() => edit((old) => ({ choices: [...old.choices, ""] }))}>
            + an answer
          </button>
        )}
      </div>
      <div className="qz-tools">
        <button type="button" className="gift__idea" disabled={!fresh && !canGrow} onClick={idea}>
          {fresh && !isBlank(q) ? "another idea" : "give me an idea"}
        </button>
        {questions.length > QUESTIONS[0] && (
          <button type="button" className="gift__idea" onClick={takeAway}>
            take this one out
          </button>
        )}
      </div>
    </Making>
  );
}

/** Answering: one question on the screen, big answers, and on to the next by itself. */
function Answer({ duo, quiz }) {
  const total = quiz.questions.length;
  const [picks, setPicks] = useKept("quizzes", duo.match.id, "picks", () => quiz.questions.map(() => null), (kept) => kept.length === total);
  const [at, setAt] = useState(() => Math.max(0, picks.findIndex((p) => p == null)));
  const [busy, setBusy] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const them = duo.names?.[duo.them] ?? "them";
  const ready = picks.every((p) => p != null);
  const q = quiz.questions[at];
  useSays(duo, ready ? "all answered ♡" : `what would ${them} say?`);
  function choose(c) {
    const next = picks.map((p, k) => (k === at ? c : p));
    setPicks(next);
    haptic("light");
    clearTimeout(timer.current);
    const open = next.findIndex((p) => p == null);
    if (open >= 0) timer.current = setTimeout(() => setAt(open), prefersLessMotion() ? 160 : 460);
  }
  async function send() {
    setBusy(true);
    haptic("medium");
    try {
      const answers = await sealMade("quizzes", "answers", { picks });
      const tags = await tagsOf(quiz.key, picks.map((choice, i) => answerMessage(i, choice)));
      await duo.move({ type: "answer", answers, tags });
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="gift gift--make" data-open>
      <div className="gift__table">
        {total > 1 && <Beads count={total} at={at} done={(i) => picks[i] != null} onGo={(i) => (clearTimeout(timer.current), setAt(i))} />}
        <div className="qz-ask" key={at}>
          <h3>{q.text}</h3>
          <div role="radiogroup" aria-label={q.text}>
            {q.choices.map((choice, c) => (
              <button key={c} type="button" role="radio" aria-checked={picks[at] === c} className="qz-pick" onClick={() => choose(c)}>
                <Heart />
                <span>{choice}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="gift__foot">
        {ready && (
          <button type="button" className="duo-button duo-button--big" disabled={busy || duo.pending} onClick={send}>
            {busy ? "sending…" : "see how i did ♡"}
          </button>
        )}
      </div>
    </div>
  );
}

/** Both answers to each question, one after the other: a heart between the ones that match. */
function Results({ duo, quiz, mine, theirs }) {
  const me = "you"; // the server names both seats "your partner"; only the other one's name is known here
  const them = duo.names?.[duo.them] || "them";
  const matches = duo.view.matches ?? [];
  const first = useRef(!duo.revealed).current;
  const ready = Boolean(mine && theirs);
  const step = prefersLessMotion() ? 0 : 420;
  useEffect(() => {
    if (!first || !ready) return undefined;
    const timers = matches.map((match, i) => setTimeout(() => haptic(match ? "medium" : "light"), 300 + i * step));
    timers.push(setTimeout(() => duo.reveal?.(), 300 + matches.length * step));
    return () => timers.forEach(clearTimeout);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="gift gift--make" data-open>
      <ol className="qz-results" data-first={first || undefined} style={{ "--step": `${step}ms` }}>
        {quiz.questions.map((q, i) => {
          const ours = q.choices[mine?.picks?.[i]] ?? "…";
          const other = q.choices[theirs?.picks?.[i]] ?? "…";
          return (
            <li key={i} data-match={matches[i] || undefined} style={{ "--i": i }}>
              <p>{q.text}</p>
              {matches[i] ? (
                <div className="qz-both">
                  <Heart />
                  <b>{ours}</b>
                  <small>you both said it</small>
                </div>
              ) : (
                <dl>
                  <div>
                    <dt>{me}</dt>
                    <dd>{ours}</dd>
                  </div>
                  <div>
                    <dt>{them}</dt>
                    <dd>{other}</dd>
                  </div>
                </dl>
              )}
            </li>
          );
        })}
      </ol>
      {!duo.view.making && (
        <div className="gift__foot">
          <Loved id={duo.match?.id} words={matches.filter(Boolean).length * 2 >= matches.length ? "i know you so well ♡" : "tell me more about you ♡"} />
        </div>
      )}
    </div>
  );
}

export default function Game({ duo }) {
  const { view, done } = duo;
  const makerAnswers = view?.revealed?.answers ?? null;
  const receiverAnswers = view?.answered ?? null;
  const body = useSealedParts([view?.item, makerAnswers, receiverAnswers]);
  const [opened, setOpened] = useKept("quizzes", duo.match?.id ?? "first", "opened", false);
  if (duo.making) return <Composer duo={duo} />;
  if (!view) return null;
  const quiz = view.item ? body(view.item) : null;
  const usable = quiz && Array.isArray(quiz.questions) && typeof quiz.key === "string";
  const draw = (open) => <QuizGift count={view.count} open={open} />;
  if (view.making && !done) return <OnItsWay duo={duo} what="the quiz" draw={draw} tag={TAG} openMs={OPEN_MS} />;
  if (!opened && !done) return <Unwrap duo={duo} what="a quiz" draw={draw} tag={TAG} openMs={OPEN_MS} onOpened={() => setTimeout(() => setOpened(true), 420)} />;
  if (!usable) return <p className="gift__wait">opening it…</p>;
  if (done) return <Results duo={duo} quiz={quiz} mine={body(view.making ? makerAnswers : receiverAnswers)} theirs={body(view.making ? receiverAnswers : makerAnswers)} />;
  return <Answer duo={duo} quiz={quiz} />;
}
