import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CHOICES, CHOICE_MAX, QUESTIONS, QUESTION_MAX, answerMessage } from "../../../../../../shared/duo/quizzes.js";
import { newKey, tagsOf } from "../../../../../lib/gameSeal.js";
import { feel } from "../../../games/_solo/feel.js";
import { burst, deal, spring, squash, stillness } from "../../../games/_solo/motion.js";
import { Swap, useShow } from "../../../games/_solo/show.jsx";
import { Go, Quiet } from "../../../games/_solo/Solo.jsx";
import { play, unlockAudio } from "../../../games/luck/_kit/sound.js";
import { useSealedParts } from "../../sealedParts.js";
import { useKept } from "../_kept/useKept.js";
import { useDraft } from "../_made/draft.js";
import { Loved, Making, OnItsWay, Unwrap, useSays } from "../_made/Gift.jsx";
import QuizGift from "../_made/QuizGift.jsx";
import { sealMade } from "../_made/send.js";
import { IDEAS } from "./ideas.js";
import { usePicture } from "../../../games/_solo/paint.jsx";
import { useFibre } from "../_tables/paper.jsx";
import { DiscArt } from "./cork-art.jsx";
import { Pin } from "./Pin.jsx";
import "../_live/sign.css";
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

/** The two discs the numbers stand on, for quiz.css. */
function useDiscs() {
  const open = usePicture("quiz:disc:open", <DiscArt />, [0, 0, 40, 40], 40), done = usePicture("quiz:disc:done", <DiscArt done />, [0, 0, 40, 40], 40);
  return open && done ? { "--qz-disc": `url("${open}")`, "--qz-disc-done": `url("${done}")` } : null;
}

/** The questions as pins with a red thread from one to the next: where you are, which are done. */
function Beads({ count, at, done, onGo, more }) {
  const all = count + (more ? 1 : 0), discs = useDiscs();
  let line = "M-14 14Q2 26 23 23";
  for (let i = 1; i < all; i++) line += `Q${46 * i} 40 ${23 + 46 * i} 23`;
  line = `${line}Q${46 * all - 2} 26 ${46 * all + 14} 14`;
  return (
    <div className="qz-beads" style={discs} data-drawn={discs ? "" : undefined} role="group" aria-label="the questions">
      <svg className="bo-qz-thread" width={46 * all} height="46" viewBox={`0 0 ${46 * all} 46`} aria-hidden="true">
        <path d={line} />
        <path className="bo-qz-twist" d={line} />
      </svg>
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
/** Which side the next card comes from: the one it lies on. */
function useSide(at) {
  const was = useRef({ at, side: "on" });
  if (was.current.at !== at) was.current = { at, side: at < was.current.at ? "back" : "on" };
  return was.current.side;
}

/** Writing: one card at a time. */
function Composer({ duo }) {
  const paper = useFibre();
  const [draft, setDraft, clearDraft] = useDraft("quizzes", () => ({ questions: [blank()], at: 0, idea: 0 }));
  const { questions, at } = draft;
  const q = questions[at];
  const unfinished = questions.findIndex(missing);
  const them = duo.names?.[duo.them] ?? "them";
  const card = useRef(null);
  const side = useSide(at);
  const go = (to) => {
    if (to === at) return;
    setDraft((old) => ({ ...old, at: to }));
    feel("slide");
    play("paper");
  };
  const edit = (change) => setDraft((old) => ({ ...old, questions: old.questions.map((one, k) => (k === old.at ? { ...one, ...change(one) } : one)) }));
  const canGrow = questions.length < QUESTIONS[1];
  const fresh = isBlank(q) || isIdea(q);
  function add(one = blank()) {
    setDraft((old) => ({ ...old, questions: [...old.questions, one], at: old.questions.length }));
    feel("set");
    play("paper");
  }
  function idea() {
    const used = new Set(questions.map((one) => one.text));
    const order = IDEAS.map((_, i) => IDEAS[(draft.idea + i) % IDEAS.length]);
    const next = order.find((one) => !used.has(one.text));
    if (!next) return;
    const filled = { text: next.text, choices: [...next.choices], pick: null };
    setDraft((old) => ({ ...old, idea: IDEAS.indexOf(next) + 1, ...(fresh ? { questions: old.questions.map((one, k) => (k === old.at ? filled : one)) } : { questions: [...old.questions, filled], at: old.questions.length }) }));
    feel("set");
    play("paper");
    if (!fresh) return;
    // Other words on the same card: it gives a swing on its pin and they come up one line after the other.
    spring(card.current, { rotate: draft.idea % 2 ? 2.2 : -2.2 }, {}, { kind: "lively" });
    requestAnimationFrame(() => deal([...(card.current?.querySelectorAll(".qz-write, .qz-choices li") ?? [])], { from: { y: 9, opacity: 0 }, step: 40 }));
  }
  function takeAway() {
    setDraft((old) => ({ ...old, questions: old.questions.filter((_, k) => k !== old.at), at: Math.max(0, old.at - 1) }));
    feel("gone");
    play("whoosh");
  }
  return (
    <Making
      duo={duo}
      className="bo-qz bo-sign"
      canSend={unfinished < 0}
      why={missing(q) ?? `question ${unfinished + 1} isn’t finished yet`}
      sendLabel={`seal it for ${them}`}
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
      <Swap at={`${at}/${questions.length}`} way={side} className="bo-qz-cards">
      <div className="qz-card" ref={card} style={paper}>
        <Pin />
        <div className="qz-write">
          <span aria-hidden="true">{`${q.text} `}</span>
          <textarea value={q.text} maxLength={QUESTION_MAX} rows={1} placeholder="how well do you know me?" aria-label={`question ${at + 1}`} onChange={(event) => edit(() => ({ text: event.target.value.replace(/\n/g, " ") }))} />
        </div>
        <ul className="qz-choices">
          {q.choices.map((choice, c) => (
            <li key={c} data-mine={q.pick === c || undefined}>
              <button type="button" className="qz-mine" aria-pressed={q.pick === c} aria-label={`my answer is number ${c + 1}`} onClick={(event) => (edit(() => ({ pick: c })), feel("set"), play("tick"), squash(event.currentTarget.parentElement, { hard: 0.25 }))}>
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
          <button type="button" className="qz-more" onClick={() => (edit((old) => ({ choices: [...old.choices, ""] })), feel("tap"))}>
            + an answer
          </button>
        )}
      </div>
      </Swap>
      <div className="qz-tools">
        <Quiet icon="again" disabled={!fresh && !canGrow} onPointerDown={unlockAudio} onClick={idea}>
          {fresh && !isBlank(q) ? "another idea" : "give me an idea"}
        </Quiet>
        {questions.length > QUESTIONS[0] && (
          <Quiet icon="close" onClick={takeAway}>
            take this one out
          </Quiet>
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
  const side = useSide(at);
  const them = duo.names?.[duo.them] ?? "them";
  const ready = picks.every((p) => p != null);
  const q = quiz.questions[at];
  useSays(duo, ready ? "all answered ♡" : `what would ${them} say?`);
  function choose(c, node) {
    const next = picks.map((p, k) => (k === at ? c : p));
    setPicks(next);
    feel("set");
    play("tick");
    squash(node, { hard: 0.4 });
    clearTimeout(timer.current);
    const open = next.findIndex((p) => p == null);
    if (open >= 0) timer.current = setTimeout(() => setAt(open), stillness() ? 160 : 520);
  }
  async function send() {
    setBusy(true);
    feel("tap");
    try {
      const answers = await sealMade("quizzes", "answers", { picks });
      const tags = await tagsOf(quiz.key, picks.map((choice, i) => answerMessage(i, choice)));
      await duo.move({ type: "answer", answers, tags });
    } finally {
      setBusy(false);
    }
  }
  const go = (to) => {
    clearTimeout(timer.current);
    if (to === at) return;
    setAt(to);
    feel("slide");
  };
  return (
    <div className="gift gift--make bo-qz bo-sign" data-open onPointerDownCapture={unlockAudio}>
      <div className="gift__table">
        {total > 1 && <Beads count={total} at={at} done={(i) => picks[i] != null} onGo={go} />}
        <Swap at={at} way={side} className="bo-qz-asks">
          <Ask q={q} pick={picks[at]} onChoose={choose} />
        </Swap>
      </div>
      <div className="gift__foot">
        {ready && (
          <Go disabled={busy || duo.pending} onClick={send}>
            {busy ? "sending…" : "see how i did"}
          </Go>
        )}
      </div>
    </div>
  );
}

/** One question on its card, and under it the answers as strips of paper. */
function Ask({ q, pick, onChoose }) {
  const paper = useFibre();
  const strips = useRef(null);
  useLayoutEffect(() => void deal([...strips.current.children], { from: { y: 26, rotate: 5, opacity: 0 }, step: 55, delay: 130 }), []);
  return (
    <div className="qz-ask" style={paper}>
      <h3>
        <Pin />
        {q.text}
      </h3>
      <div ref={strips} role="radiogroup" aria-label={q.text} data-picked={pick != null || undefined}>
        {q.choices.map((choice, c) => (
          <button key={c} type="button" role="radio" aria-checked={pick === c} className="qz-pick" onClick={(event) => onChoose(c, event.currentTarget)}>
            <Heart />
            <span>{choice}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Both answers to each question, one after the other: a heart between the ones that match. */
function Results({ duo, quiz, mine, theirs }) {
  const paper = useFibre();
  const me = "you"; // the server names both seats "your partner"; only the other one's name is known here
  const them = duo.names?.[duo.them] || "them";
  const matches = duo.view.matches ?? [];
  const first = useRef(!duo.revealed).current;
  const ready = Boolean(mine && theirs);
  const step = stillness() ? 0 : 640;
  const list = useRef(null);
  const show = useShow();
  useSays(duo, duo.revealed ? null : "let’s see…");
  // One card after the other is pinned up; then the two notes on it meet, or the thread between them hangs loose.
  useEffect(() => {
    if (!first || !ready) return;
    show(async (rest) => {
      let right = 0;
      await rest(260);
      for (const [i, match] of matches.entries()) {
        const box = list.current, card = box?.children[i];
        if (!card) return;
        if (box.scrollHeight > box.clientHeight) box.scrollTo({ top: card.offsetTop + card.offsetHeight + 16 - box.clientHeight, behavior: stillness() ? "auto" : "smooth" });
        play("paper");
        await rest(step * 0.62);
        if (match) {
          feel("step", right++);
          const heart = card.querySelector(".qz-both > svg:not(.bo-pin)")?.getBoundingClientRect(), at = card.getBoundingClientRect();
          if (heart && !stillness()) burst(card, heart.left + heart.width / 2 - at.left, heart.top + heart.height / 2 - at.top, { count: 5, kinds: ["heart", "spark"], far: 46, size: 13 });
        } else feel("set", 0, { quiet: true });
        await rest(step * 0.38);
      }
      await rest(stillness() ? 0 : 220);
      duo.reveal?.();
      await rest(500);
      list.current?.scrollTo({ top: 0, behavior: stillness() ? "auto" : "smooth" });
    });
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="gift gift--make bo-qz" data-open>
      <ol ref={list} className="qz-results" data-first={first || undefined} style={{ ...paper, "--step": `${step}ms` }}>
        {quiz.questions.map((q, i) => {
          const ours = q.choices[mine?.picks?.[i]] ?? "…";
          const other = q.choices[theirs?.picks?.[i]] ?? "…";
          return (
            <li key={i} data-match={matches[i] || undefined} style={{ "--i": i }}>
              <Pin tone={matches[i] ? "red" : "gold"} />
              <p>{q.text}</p>
              {matches[i] ? (
                <div className="qz-both">
                  <Pin tone="gold" />
                  <Pin tone="lav" />
                  <Heart />
                  <b>{ours}</b>
                  <small>you both said it</small>
                </div>
              ) : (
                <dl>
                  <svg className="bo-qz-loose" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M0 2C22 17 78 17 100 2" />
                    <path className="bo-qz-twist" d="M0 2C22 17 78 17 100 2" />
                  </svg>
                  <div>
                    <Pin tone="gold" />
                    <dt>{me}</dt>
                    <dd>{ours}</dd>
                  </div>
                  <div>
                    <Pin tone="lav" />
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
        <div className="gift__foot" data-hidden={!duo.revealed || undefined}>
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
  if (!opened && !done) return <Unwrap duo={duo} what="a quiz" draw={draw} tag={TAG} openMs={OPEN_MS} label="open it" onOpen={() => (unlockAudio(), play("paper"))} onOpened={() => setTimeout(() => setOpened(true), 420)} />;
  if (!usable) return <p className="gift__wait">opening it…</p>;
  if (done) return <Results duo={duo} quiz={quiz} mine={body(view.making ? makerAnswers : receiverAnswers)} theirs={body(view.making ? receiverAnswers : makerAnswers)} />;
  return <Answer duo={duo} quiz={quiz} />;
}
