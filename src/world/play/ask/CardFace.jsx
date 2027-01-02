// One question card. `Front`: the question and the way to answer it (the two of them, two halves, four pictures, or a few lines to write on).
// `Answers`: its other side, with what both said. Both are only paper and ink: how a card is dealt and turned is Sitting.jsx.
import { useEffect, useId, useRef, useState } from "react";
import { DECKS, HOW, sizeOf, toned } from "./sets.js";
import { verdict } from "./sum.js";
import { Art, By, Dots, Half, Heart, Who } from "./parts.jsx";
import { Four, FourSaid } from "./Four.jsx";
import "./ask.css";
import "./sitting.css";

const MOST = 500;
/** How large the people on a card are: they give way on a small phone. */
const faceOf = () => (typeof window !== "undefined" && window.innerHeight < 720 ? 104 : 124);

/** The deck's drawing, and its name where the question doesn't begin with it anyway. */
const Kick = ({ set, small = false }) => (
  <p className="qa-kick" aria-hidden="true">
    <Art set={set} width={small ? 30 : 46} />
    {!DECKS[set].lead && DECKS[set].name}
  </p>
);

/** The question, as large as its length allows. */
export function Words({ question, small = false, as: Tag = "h2", id }) {
  const { set, words, a, b } = question, lead = DECKS[set].lead;
  if (HOW[set] === "half") {
    return (
      <Tag id={id} className="qa-q" data-size="l" data-half="" data-small={small || undefined}>
        {lead && <span aria-hidden="true">{lead}</span>}
        <span className="sr-only">{lead ? `would you rather ${a}, or ${b}?` : `${a} or ${b}?`}</span>
      </Tag>
    );
  }
  return (
    <Tag id={id} className="qa-q" data-size={sizeOf(words.length + (lead ? 8 : 0))} data-small={small || undefined}>
      {lead && <small>{lead} </small>}
      {words}
      {lead && "?"}
    </Tag>
  );
}

/** Where the two halves lie until they're given to something. */
const Seat = ({ mine, theirs, thinking }) => (
  <span className="qa-seat" data-thinking={thinking || undefined} aria-hidden="true">
    <Half whose="me" on={mine} />
    <Half whose="them" on={theirs} />
  </span>
);

/** The two of them, one to be chosen. */
function Pair({ two, chosen = null, onPick, children }) {
  const size = faceOf();
  return (
    <div className="qa-who" data-chosen={chosen || undefined}>
      {["me", "them"].map((who) => {
        const one = two[who], inside = (
          <>
            <span className="qa-one__pic"><Who one={one} size={size} flip={who === "them"} /></span>
            <b>{who === "me" ? "you" : one.short}</b>
            {chosen === who && <span className="qa-one__halves" data-given="" aria-hidden="true"><Half whose="me" /></span>}
          </>
        );
        return (
          <button key={who} type="button" className="qa-one" data-who={who} aria-pressed={chosen === who} aria-label={who === "me" ? "you, yourself" : one.name} onClick={(event) => onPick(who === "me" ? "i" : "you", event.currentTarget)}>{inside}</button>
        );
      })}
      {children}
    </div>
  );
}

/** One half's words, as large as they and their longest word allow. */
const Side = ({ words }) => <span className="qa-side__words" data-long={words.length > 17 || undefined} data-longer={words.length > 36 || undefined} data-wide={/\S{12}/.test(words) ? 2 : /\S{10}/.test(words) ? 1 : undefined}>{words}</span>;

/** Two halves, one to be chosen (without `onPick`: only to be read out). */
function Halves({ question, chosen = null, onPick, children }) {
  return (
    <div className="qa-two" data-set={question.set} data-chosen={chosen || undefined}>
      {["a", "b"].map((side) => {
        const words = question[side], inside = (
          <>
            <Side words={words} />
            {chosen === side && <span className="qa-one__halves" data-given="" aria-hidden="true"><Half whose="me" /></span>}
          </>
        );
        return onPick ? (
          <button key={side} type="button" className="qa-side" data-side={side} aria-pressed={chosen === side} onClick={(event) => onPick(side, event.currentTarget)}>{inside}</button>
        ) : (
          <div key={side} className="qa-side" data-side={side}>{inside}</div>
        );
      })}
      {children}
    </div>
  );
}

// What was begun and not given yet, for when they look at another card in between or close the cards: on this phone only, and only as long as the app runs.
const begun = new Map();
globalThis.window?.addEventListener?.("ilov3u:locked", () => begun.clear());

/** A few lines to write on, and the button that gives it away. Everything stays where it is when the keyboard comes. */
function Lines({ card, two, onSay, labelled }) {
  const [text, setText] = useState(begun.get(card.key) ?? card.mine?.text ?? "");
  const [bare, setBare] = useState(false);
  const field = useRef(null), id = useId(), full = text.trim();
  const over = card.goneBy === "them"; // (they put it away while this person was writing: the keyboard goes down and it’s said where they look)
  useEffect(() => { if (over) (begun.delete(card.key), field.current?.blur()); }, [over, card.key]);
  const send = (event) => {
    event.preventDefault();
    if (!full) { setBare(true); field.current?.focus(); return; }
    field.current?.blur();
    begun.delete(card.key);
    onSay(full);
  };
  return (
    <form className="qa-write" onSubmit={send}>
      <div className="qa-write__paper">
        <textarea ref={field} id={id} value={text} readOnly={over} maxLength={MOST} rows={3} placeholder="your answer" aria-labelledby={labelled} enterKeyHint="enter" onChange={(event) => (begun.set(card.key, event.target.value), setText(event.target.value), setBare(false))} />
        {!over && text.length > MOST - 80 && <small className="qa-write__left" aria-live="polite">{MOST - text.length} left</small>}
      </div>
      <div className="qa-write__foot" data-over={over || undefined}>
        <p aria-live="polite">{over ? aside(card, two) : bare ? "a word or two first" : card.theirs ? `${two.them.short} has answered. yours turns both over` : `${two.them.short} sees it once they’ve answered`}</p>
        {!over && <button type="submit" className="qa-give">{card.mine ? "change it" : "done"}</button>}
      </div>
    </form>
  );
}

/** They put it away while it lay here. */
const aside = (card, two) => (card.gone === "skip" ? `${two.them.short} has put this one aside` : `${two.them.short} says you’ve talked about it`);
/**
 * What the other one is doing with this card: one quiet line at its foot. `thinking`: they're in the game right now, and it's their turn.
 * `nod`: somebody tapped a card that was put away; the line says it again.
 */
function State({ card, two, thinking, nod }) {
  const name = two.them.short;
  const says = card.goneBy === "them" ? (HOW[card.set] === "words" ? "" : aside(card, two)) : card.theirs ? (card.mine || HOW[card.set] === "words" ? "" : `${name} has chosen`) : thinking ? `${name} is thinking` : card.mine ? `waiting for ${name}` : "";
  return (
    <p className="qa-state" data-on={says ? "" : undefined} role="status">
      {says && <span key={says + nod}>{says}{thinking && !card.theirs && <Dots />}</span>}
    </p>
  );
}

/** The side with the question. `aloud`: only to be read out. `onAnswer({ pick, text }, element)`. */
export function Front({ card, two, aloud = false, thinking = false, nod = 0, onAnswer, as }) {
  const { set, question } = card, how = HOW[set], id = useId();
  const chosen = card.mine?.pick ?? null;
  const seat = <Seat mine={!chosen} theirs={Boolean(card.theirs)} thinking={thinking && !card.theirs} />;
  return (
    <div className="qa-face" data-how={how} data-aloud={aloud || undefined} data-gone={card.goneBy === "them" || undefined} style={toned(set)}>
      <Kick set={set} />
      <div className="qa-face__q"><Words question={question} id={id} as={as} /></div>
      {how === "see" ? (
        <Four key={card.key} question={question} two={two} mine={card.mine} aloud={aloud} thinking={thinking && !card.theirs} theirs={Boolean(card.theirs)} onGive={({ takes, guess }, node) => onAnswer({ text: `${takes}${guess}` }, node)} />
      ) : aloud ? (how === "half" ? <Halves question={question} /> : <span className="qa-face__art" aria-hidden="true"><Art set={set} width={132} /></span>) : how === "who" ? (
        <Pair two={two} chosen={chosen && (chosen === "i" ? "me" : "them")} onPick={(pick, node) => onAnswer({ pick }, node)}>{seat}</Pair>
      ) : how === "half" ? (
        <Halves question={question} chosen={chosen} onPick={(pick, node) => onAnswer({ pick }, node)}>{seat}</Halves>
      ) : (
        <Lines key={card.key} card={card} two={two} labelled={id} onSay={(text) => onAnswer({ text })} />
      )}
      {!aloud && <State card={card} two={two} thinking={thinking} nod={nod} />}
    </div>
  );
}

// ---------------------------------------------------------------- the side with both answers
/** How large the faces are on it, by the phone's height, and a step smaller where the two also wrote a few words. */
const sizeFor = (same, noted) => {
  const room = (typeof window === "undefined" || window.innerHeight >= 720 ? 3 : window.innerHeight >= 600 ? 2 : 1) - (noted ? 1 : 0);
  return (same ? [84, 118, 150, 190] : [72, 100, 122, 146])[room];
};
const Whole = () => <span className="qa-whole" aria-hidden="true"><Half whose="me" /><Half whose="them" /></span>;

/** Whom each of them meant. The same one: one large picture, and the heart is whole. Two: each under the name of the one who said it. */
function Meant({ card, two, noted }) {
  const name = (who) => (who === "me" ? "you" : two.them.short);
  if (card.same) {
    const who = card.mine.who;
    return <div className="qa-meant" data-same=""><span className="qa-meant__pic"><Who one={two[who]} size={sizeFor(true, noted)} flip={who === "them"} /><Whole /></span></div>;
  }
  return (
    <div className="qa-meant">
      {[["me", card.mine], ["them", card.theirs]].map(([who, said]) => (
        <div key={who} className="qa-meant__one" data-who={who}>
          <By who={who} two={two} says=" said" />
          <span className="qa-meant__pic"><Who one={two[said.who]} size={sizeFor(false, noted)} flip={who === "them"} /></span>
          <b>{name(said.who)}</b>
        </div>
      ))}
    </div>
  );
}
/** Which half each of them took: their faces are on it. */
function Took({ card, two }) {
  const { question, mine, theirs } = card;
  return (
    <div className="qa-two" data-set={card.set} data-said={card.same ? "same" : "split"} data-side={card.same ? mine.pick : undefined}>
      {["a", "b"].map((side) => {
        const words = question[side], by = [["me", mine], ["them", theirs]].filter(([, said]) => said.pick === side);
        return (
          <div key={side} className="qa-side" data-side={side} data-by={by.length}>
            <Side words={words} />
            {by.length > 0 && <span className="qa-side__by">{by.map(([who]) => <By key={who} who={who} two={two} />)}</span>}
          </div>
        );
      })}
      {card.same && <Whole />}
    </div>
  );
}

const sized = (text = "") => (text.length < 50 ? "l" : text.length < 130 ? "m" : "s");
/** What one of them wrote, with their face. */
const Paper = ({ who, two, text, hearted, to, folded, onUnfold }) => (
  <div className="qa-paper" data-who={who} data-size={sized(text)} data-folded={folded || undefined}>
    <By who={who} two={two} />
    {to && <small>to “{to}”</small>}
    <p>{text}</p>
    {folded && <button type="button" onClick={onUnfold} aria-label="read all of yours">all of it</button>}
    {hearted && <span className="qa-paper__heart" role="img" aria-label={who === "me" ? `${two.them.short} put a heart on it` : "you put a heart on it"}><Heart size={20} /></span>}
  </div>
);

/** `card`: `mine` and `theirs` with what they said (never before both are in). */
export function Answers({ card, two, as = "h2" }) {
  const { set, question, mine, theirs } = card, how = HOW[set], box = useRef(null);
  // (It opens at its beginning, however long the two are.)
  useEffect(() => void box.current?.scrollTo?.(0, 0), [card.key]);
  const both = [["me", mine], ["them", theirs]];
  // (A long one of this person's own is folded to its first lines: they know it, and what they want to see is the other one's.)
  const long = how === "words" && (mine?.text?.length ?? 0) > 120 && mine.text.length + (theirs?.text?.length ?? 0) > 190;
  const [whole, setWhole] = useState(false);
  const notes = how === "words" ? [] : both.filter(([, said]) => said?.text);
  return (
    <div className="qa-face qa-face--said" data-how={how} data-noted={notes.length > 0 || undefined} style={toned(set)}>
      <Kick set={set} small />
      <div className="qa-face__q"><Words question={question} small as={as} /></div>
      {how === "words" ? (
        <div className="qa-papers" ref={box} tabIndex={0} role="group" aria-label="both answers">
          {both.map(([who, said]) => <Paper key={who} who={who} two={two} text={said?.text} hearted={said?.hearted} to={said?.to} folded={who === "me" && long && !whole} onUnfold={() => setWhole(true)} />)}
        </div>
      ) : (
        <>
          {how === "see" ? <FourSaid card={card} two={two} /> : how === "who" ? <Meant card={card} two={two} noted={notes.length > 0} /> : <Took card={card} two={two} />}
          <p className="qa-verdict">{verdict(card, two.them.short)}</p>
          {notes.length > 0 && <div className="qa-notes" ref={box}>{notes.map(([who, said]) => <p key={who} data-who={who}><Who one={two[who]} size={26} ring={false} /><span><span className="sr-only">{who === "me" ? "you: " : `${two.them.name}: `}</span>{said.text}</span></p>)}</div>}
          {mine?.hearted && <span className="qa-paper__heart" role="img" aria-label={`${two.them.short} put a heart on your answer`}><Heart size={20} /></span>}
        </>
      )}
    </div>
  );
}
