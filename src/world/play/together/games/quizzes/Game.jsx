import { useState } from "react";
import { CHOICES, CHOICE_MAX, QUESTIONS, QUESTION_MAX, answerMessage } from "../../../../../../shared/duo/quizzes.js";
import { newKey, tagsOf } from "../../../../../lib/gameSeal.js";
import { useSealedParts } from "../../sealedParts.js";
import { useKept } from "../_kept/useKept.js";
import { MakerFrame, Sent, Wrapped } from "../_made/Made.jsx";
import { sealMade } from "../_made/send.js";
import "./quiz.css";

// Quizzes (phase 7b; they were plain on the server before): one writes a round and answers it, the
// other answers too, then both see where they matched. The questions and choices, with the round's
// key, are one sealed `play` item (part "quiz"); each person's picks are a sealed item of their own
// (part "answers"); beside them go HMAC tags of "q<n>:<choice>" under the round's key, which the
// server compares without learning any choice. No word here is kept in web
// storage (the receiver's picks so far are, as numbers).

const IDEAS = [
  { text: "what would I order first?", choices: ["something sweet", "something salty", "whatever you’re having"] },
  { text: "my perfect lazy day is…", choices: ["blanket and a film", "a long walk", "a nap, then another nap"] },
  { text: "which do I miss most when you’re away?", choices: ["your voice", "your hugs", "your cooking", "your laugh"] },
  { text: "where would I go tomorrow if I could?", choices: ["the sea", "the mountains", "a city I’ve never seen"] },
  { text: "what’s my secret talent?", choices: ["remembering everything", "falling asleep anywhere", "finding the best snacks"] },
];

const clean = (text, max) => text.replace(/\s+/g, " ").trim().slice(0, max);
const blank = () => ({ text: "", choices: ["", ""], pick: null });

function Composer({ duo }) {
  const [questions, setQuestions] = useState([blank()]);
  const ready = questions.every((q) => clean(q.text, QUESTION_MAX) && q.choices.every((c) => clean(c, CHOICE_MAX)) && q.pick != null);
  const edit = (i, change) => setQuestions((list) => list.map((q, k) => (k === i ? { ...q, ...change(q) } : q)));
  return (
    <MakerFrame
      duo={duo}
      title="write them a quiz ♡"
      hint="pick your own answers too: they stay sealed until they’ve answered"
      canSend={ready}
      onSend={async () => {
        const round = questions.map((q) => ({ text: clean(q.text, QUESTION_MAX), choices: q.choices.map((c) => clean(c, CHOICE_MAX)) }));
        const picks = questions.map((q) => q.pick);
        const key = newKey();
        const item = await sealMade("quizzes", "quiz", { questions: round, key });
        const answers = await sealMade("quizzes", "answers", { picks });
        const tags = await tagsOf(key, picks.map((choice, i) => answerMessage(i, choice)));
        await duo.start({ item, answers, choices: round.map((q) => q.choices.length), tags });
      }}
    >
      {questions.map((q, i) => (
        <fieldset key={i} className="quiz-q">
          <legend>question {i + 1}</legend>
          <input className="quiz-q__text" value={q.text} maxLength={QUESTION_MAX} placeholder="ask them something about you" onChange={(event) => edit(i, () => ({ text: event.target.value }))} aria-label={`question ${i + 1}`} />
          {q.choices.map((choice, c) => (
            <div key={c} className="quiz-choice">
              <button
                type="button"
                className="quiz-choice__mine"
                role="radio"
                aria-checked={q.pick === c}
                aria-label={`my answer is choice ${c + 1}`}
                onClick={() => edit(i, () => ({ pick: c }))}
              >
                {q.pick === c ? "♡" : ""}
              </button>
              <input value={choice} maxLength={CHOICE_MAX} placeholder={`answer ${c + 1}`} aria-label={`question ${i + 1}, answer ${c + 1}`} onChange={(event) => edit(i, (old) => ({ choices: old.choices.map((x, k) => (k === c ? event.target.value : x)) }))} />
              {q.choices.length > CHOICES[0] && (
                <button
                  type="button"
                  className="quiz-choice__drop"
                  aria-label={`take away answer ${c + 1}`}
                  onClick={() => edit(i, (old) => ({ choices: old.choices.filter((_, k) => k !== c), pick: old.pick === c ? null : old.pick != null && old.pick > c ? old.pick - 1 : old.pick }))}
                >
                  ×
                </button>
              )}
            </div>
          ))}
          <div className="made-chips">
            {q.choices.length < CHOICES[1] && (
              <button type="button" className="made-chip" onClick={() => edit(i, (old) => ({ choices: [...old.choices, ""] }))}>
                + an answer
              </button>
            )}
            {questions.length > QUESTIONS[0] && (
              <button type="button" className="made-chip" onClick={() => setQuestions((list) => list.filter((_, k) => k !== i))}>
                take this one away
              </button>
            )}
          </div>
        </fieldset>
      ))}
      <div className="made-chips">
        {questions.length < QUESTIONS[1] && (
          <button type="button" className="made-chip" onClick={() => setQuestions((list) => [...list, blank()])}>
            + a question
          </button>
        )}
        <button
          type="button"
          className="made-chip"
          onClick={() => {
            const used = new Set(questions.map((q) => q.text));
            const idea = IDEAS.find((x) => !used.has(x.text));
            if (!idea) return;
            const empty = questions.findIndex((q) => !q.text.trim());
            if (empty >= 0) edit(empty, () => ({ text: idea.text, choices: [...idea.choices], pick: null }));
            else if (questions.length < QUESTIONS[1]) setQuestions((list) => [...list, { text: idea.text, choices: [...idea.choices], pick: null }]);
          }}
        >
          inspire me
        </button>
      </div>
    </MakerFrame>
  );
}

function Answer({ duo, quiz }) {
  const [picks, setPicks] = useKept("quizzes", duo.match.id, "picks", () => quiz.questions.map(() => null), (kept) => kept.length === quiz.questions.length);
  const [busy, setBusy] = useState(false);
  const ready = picks.every((p) => p != null);
  return (
    <div className="made-sent quiz-answer">
      {quiz.questions.map((q, i) => (
        <fieldset key={i} className="quiz-q">
          <legend>{q.text}</legend>
          <div role="radiogroup" aria-label={q.text} className="quiz-picks">
            {q.choices.map((choice, c) => (
              <button key={c} type="button" role="radio" aria-checked={picks[i] === c} className="quiz-pick" onClick={() => setPicks((list) => list.map((p, k) => (k === i ? c : p)))}>
                {choice}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      <button
        type="button"
        className="duo-button duo-button--big"
        disabled={!ready || busy || duo.pending}
        onClick={async () => {
          setBusy(true);
          try {
            const answers = await sealMade("quizzes", "answers", { picks });
            const tags = await tagsOf(quiz.key, picks.map((choice, i) => answerMessage(i, choice)));
            await duo.move({ type: "answer", answers, tags });
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "sending…" : "send my answers ♡"}
      </button>
    </div>
  );
}

function Results({ duo, quiz, mine, theirs }) {
  // You are "you"; the server's names are placeholders ("your partner"), and the phone fills in only theirs.
  const me = "you";
  const them = duo.names?.[duo.them] || "them";
  return (
    <ol className="quiz-results">
      {quiz.questions.map((q, i) => {
        const ours = mine?.picks?.[i];
        const other = theirs?.picks?.[i];
        const matched = duo.view.matches?.[i];
        return (
          <li key={i} className="quiz-result" data-matched={matched || undefined}>
            <p className="quiz-result__q">
              {q.text} {matched ? "♡" : ""}
            </p>
            <p className="quiz-result__a">
              {me}: {ours != null ? q.choices[ours] : "…"}
            </p>
            <p className="quiz-result__a">
              {them}: {other != null ? q.choices[other] : "…"}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

export default function Game({ duo }) {
  const { view, done } = duo;
  const makerAnswers = view?.revealed?.answers ?? null;
  const receiverAnswers = view?.answered ?? null;
  const body = useSealedParts([view?.item, makerAnswers, receiverAnswers]);
  const [opened, setOpened] = useState(false);
  if (duo.making) return <Composer duo={duo} />;
  if (!view) return null;
  const quiz = view.item ? body(view.item) : null;
  const usable = quiz && Array.isArray(quiz.questions) && typeof quiz.key === "string";
  if (done) {
    const mine = body(view.making ? makerAnswers : receiverAnswers);
    const theirs = body(view.making ? receiverAnswers : makerAnswers);
    const score = duo.result?.score ?? view.matches?.filter(Boolean).length ?? 0;
    return (
      <Sent duo={duo} line={`${score} of ${view.count} matched ♡`}>
        {usable ? <Results duo={duo} quiz={quiz} mine={mine} theirs={theirs} /> : <p className="made-sent__line">opening…</p>}
      </Sent>
    );
  }
  if (view.making)
    return (
      <Sent duo={duo}>
        {usable && (
          <ol className="quiz-results">
            {quiz.questions.map((q, i) => (
              <li key={i} className="quiz-result">
                <p className="quiz-result__q">{q.text}</p>
              </li>
            ))}
          </ol>
        )}
      </Sent>
    );
  if (!opened) return <Wrapped duo={duo} what={`a quiz of ${view.count}`} label="open the quiz ♡" onOpen={async () => setOpened(true)} />;
  if (!usable) return <p className="made-sent__line">opening…</p>;
  return <Answer duo={duo} quiz={quiz} />;
}
