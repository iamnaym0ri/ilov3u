// Quizzes (phase 7b; the plain /me/quizzes are gone): one of you writes a round of one to five
// questions, each with two to four choices, and answers them; the other answers too, and you both see
// where you matched. Every word is sealed:
// - the questions and choices (and any photo, as `media:<id>`) are one `play` item (part "quiz"),
//   with the round's own key;
// - each person's answers are a `play` item of their own (part "answers");
// - beside each answer the phone sends a tag, HMAC-SHA-256 of "q<n>:<choice>" under the round's key
//   (src/lib/gameSeal.js tagsOf). The server compares tags: it learns which answers matched and
//   never which choice anyone picked or what it said.
// The maker's answers item shows to the receiver only at the end.
import { illegal } from "./kit.js";
import { isTag, sealedPart } from "./sealed.js";
import { madeItem, madeView, receiverOnly, roles } from "./gift.js";

export const QUESTIONS = [1, 5];
export const CHOICES = [2, 4];
export const QUESTION_MAX = 160;
export const CHOICE_MAX = 40;

/** The text a phone tags for question `index`'s choice `choice` (0-based). */
export const answerMessage = (index, choice) => `q${index}:${choice}`;

function cleanTags(tags, count) {
  if (!Array.isArray(tags) || tags.length !== count || !tags.every(isTag)) illegal("those answers didn’t come through sealed, try again? ♡");
  return [...tags];
}

export default {
  id: "quizzes",
  kind: "fun",
  made: true,
  title: "quizzes",
  best: "high",
  part: "quiz",
  setup({ starter, options }) {
    const choices = options?.choices;
    if (!Array.isArray(choices) || choices.length < QUESTIONS[0] || choices.length > QUESTIONS[1] || choices.some((n) => !Number.isInteger(n) || n < CHOICES[0] || n > CHOICES[1]))
      illegal(`a round is ${QUESTIONS[0]} to ${QUESTIONS[1]} questions of ${CHOICES[0]} to ${CHOICES[1]} choices ♡`);
    return {
      ...roles(starter),
      item: madeItem(options, "your questions"),
      phase: "sent",
      count: choices.length,
      choices: [...choices],
      answered: null,
      matches: null,
      private: { answers: sealedPart(options?.answers, "your answers"), tags: cleanTags(options?.tags, choices.length) },
    };
  },
  sealedOptions: (options) => [options?.item, options?.answers].filter(Boolean),
  sealed: (move) => (move?.type === "answer" && move.answers ? [move.answers] : []),
  turn: (state) => (state.phase === "sent" ? state.receiver : null),
  move(state, { seat, move }) {
    receiverOnly(state, seat);
    if (move?.type !== "answer") illegal("that isn’t a quiz move");
    const answers = sealedPart(move.answers, "your answers");
    const tags = cleanTags(move.tags, state.count);
    const matches = tags.map((tag, i) => tag === state.private.tags[i]);
    const score = matches.filter(Boolean).length;
    // The tags stay with the match only as matched or not; the receiver's answers item shows to both.
    return {
      state: { ...state, phase: "done", answered: answers, matches, private: { answers: state.private.answers } },
      done: { score, total: state.count, won: score * 2 >= state.count },
    };
  },
  view: madeView,
};
