import { useEffect, useMemo, useRef, useState } from "react";
import { MAX_ROUNDS, REVEAL_MS, WORD_MAX, tidyWord, wordForms, wordProblem } from "../../../../../../shared/duo/meet-in-the-middle.js";
import { openKey, sealPart, tagsOf } from "../../../../../lib/gameSeal.js";
import { rememberPart, textOf, useSealedParts } from "../../sealedParts.js";
import { haptic } from "../../../../../lib/native.js";
import { useDuoSignal } from "../../useDuo.js";
import { Face, Mark, useFaces } from "../../Players.jsx";
import { reducedMotion, useSeen, wait } from "../_tables/seen.js";
import "./middle.css";

// meet in the middle: both type a word in secret; both show; now each types a word that sits between
// those two, and again, until you say the same word. The two last words lie on the table as cards, and
// a dotted path runs from each down to the empty spot between them: that's where the next two go, face
// down. A 3-2-1 (timed by the server, so two phones count together), and they fly up, turn over and
// are the new two sides; the ones before climb into the path above, which narrows as you get nearer.
// When you meet, the two cards become one flower. While you're both here: their dots while they type.

/**
 * Buttons beside a text field don't take the focus when pressed: the field keeps it until the move
 * is in, so the frame's strip (hidden while typing) doesn't pop back and shift the button mid-tap.
 */
const keepFocus = (event) => event.preventDefault();
const LINES = ["ooh, closer ♡", "hmm, interesting…", "getting warmer ♡", "so close!", "almost there ✨", "ooh, nearly ♡", "you two ♡", "warmer… warmer…", "one more ♡"];
const COUNT_MS = 700;
/** Names as written (partner A, partner B). */
const nameOf = (name) => name ?? "";
/** The word you both said, the same on both phones (the shorter spelling: "watermelon", not "watermelons"). */
const metWord = (pair) => (pair.a.length <= pair.b.length ? pair.a : pair.b);

/** The way here: a row per earlier step, my word on my side, theirs on theirs, narrowing to the middle. */
function Chain({ rows, me, them, names, max, endRef }) {
  return (
    <ol className="mim-chain" aria-label="the words so far">
      {rows.map((pair, i) => (
        <li key={i} className="mim-row" style={{ "--squeeze": Math.min(1, i / Math.max(4, max - 3)) }} aria-label={`step ${i + 1}: you said ${pair[me]}, ${names[them]} said ${pair[them]}`}>
          <span className="mim-word" data-owner={me}>
            {pair[me]}
          </span>
          <span className="mim-row__path" aria-hidden="true" />
          <span className="mim-word" data-owner={them}>
            {pair[them]}
          </span>
        </li>
      ))}
      <li ref={endRef} className="mim-chain__end" aria-hidden="true" />
    </ol>
  );
}

const PETAL = "M50 50C35 38 33 16 50 3C67 16 65 38 50 50z";
/** The word you both said, on the flower the two of you grew: a petal of mine, a petal of yours. */
export function Bloom({ word }) {
  return (
    <span className="mim-bloom">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 36} 50 50)`}>
            <path className="mim-bloom__petal" data-owner={i % 2 ? "b" : "a"} style={{ "--i": i }} d={PETAL} />
          </g>
        ))}
      </svg>
      <span className="mim-bloom__word" style={{ "--n": word.length }}>
        {word}
      </span>
    </span>
  );
}

/** One of the two sides: the word that person said last, on a card in their colour. */
const Side = ({ owner, word, from, leaving, back, children }) => (
  <span className="mim-side" data-owner={owner} data-from={from} data-leaving={leaving || undefined}>
    {back && (
      <i className="mim-side__back" aria-hidden="true">
        <Mark owner={owner} />
      </i>
    )}
    {word != null ? (
      <b className="mim-side__word" style={{ "--n": Math.max(6, word.length) }}>
        {word}
      </b>
    ) : (
      children
    )}
  </span>
);
/** A word put down in secret. */
const Sealed = ({ owner, side }) => (
  <span className="mim-seal" data-owner={owner} data-side={side}>
    <Mark owner={owner} />
  </span>
);
const Path = () => (
  <svg className="mim-path" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
    <path d="M25 2Q27 30 43 38M75 2Q73 30 57 38" vectorEffect="non-scaling-stroke" />
  </svg>
);

/** The table between two rounds: the last two words (or, before any, the two of you) and the spot between. */
function Between({ last, me, them, faces, mine, theyPicked, typing }) {
  return (
    <div className="mim-now">
      <Side key={`me-${last?.[me]}`} owner={me} word={last?.[me]}>
        <Face owner={me} picture={faces.mine} />
      </Side>
      <Side key={`them-${last?.[them]}`} owner={them} word={last?.[them]}>
        <Face owner={them} picture={faces.theirs} />
      </Side>
      <Path />
      <div className="mim-spot" data-owner={me} data-mine={mine ? true : undefined} data-full={(mine && theyPicked) || undefined} aria-hidden="true">
        {!mine && <span className="mim-spot__ask">?</span>}
        {mine && <Sealed owner={me} side="me" />}
        {theyPicked && <Sealed owner={them} side="them" />}
        {typing && !theyPicked && (
          <span className="mim-dots" data-owner={them}>
            <i /><i /><i />
          </span>
        )}
      </div>
    </div>
  );
}

/** A round showing: 3-2-1 over the two sealed cards (in step with the other phone), then they turn. */
function Reveal({ pair, before, me, them, faces, revealAt, onDone, onShown, onLanded }) {
  const [count, setCount] = useState(() => {
    // Never longer than the server's own pause: a phone clock running behind would stretch it.
    const left = Math.min(REVEAL_MS, (revealAt ?? 0) - Date.now());
    return left > 400 ? Math.min(3, Math.ceil(left / (left > 2100 ? 1000 : COUNT_MS))) : 3;
  });
  const [shown, setShown] = useState(false);
  const [met, setMet] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    let live = true;
    (async () => {
      const calm = reducedMotion();
      if (!calm) {
        // Count down to the server's moment when it's still ahead; otherwise a quick 3-2-1 of our own.
        const left = Math.min(REVEAL_MS, (revealAt ?? 0) - Date.now());
        const step = left > 400 ? left / count : COUNT_MS;
        for (let n = count; n > 0; n -= 1) {
          if (!live) return;
          setCount(n);
          haptic("light");
          await wait(step);
        }
      }
      if (!live) return;
      setShown(true);
      onShown();
      haptic("medium");
      if (pair.match) {
        // Both cards say it; a breath to read it twice; then they run into each other.
        await wait(calm ? 0 : 1050);
        if (!live) return;
        setMet(true);
        await wait(calm ? 0 : 380);
      } else await wait(1100);
      if (!live) return;
      // The finish is the frame's moment: it taps the phone and bursts from the bloom.
      if (onLanded) {
        const at = box.current?.getBoundingClientRect();
        onLanded(at && pair.match ? { x: at.left + at.width / 2, y: at.top + at.height / 2 } : null);
      }
      await wait(pair.match ? 1700 : 900);
      if (live) onDone();
    })();
    return () => {
      live = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="mim-now" ref={box} data-shown={shown || undefined} data-met={met || undefined} role="status">
      <Side owner={me} word={before?.[me]} leaving={shown}>
        <Face owner={me} picture={faces.mine} />
      </Side>
      <Side owner={them} word={before?.[them]} leaving={shown}>
        <Face owner={them} picture={faces.theirs} />
      </Side>
      {shown && <Side owner={me} word={pair[me]} from="me" back />}
      {shown && <Side owner={them} word={pair[them]} from="them" back />}
      <Path />
      <div className="mim-spot" data-full data-counting={!shown || undefined}>
        {!shown && (
          <>
            <Sealed owner={me} side="me" />
            <Sealed owner={them} side="them" />
            <span key={count} className="mim-count" aria-label={`${count}`}>
              {count}
            </span>
          </>
        )}
      </div>
      {met && <Bloom word={metWord(pair)} />}
    </div>
  );
}

/**
 * The board with its sealed words opened (phase 7a): each shown round's two words, and your own
 * pick this round. The server holds only their ids and tags.
 */
function useOpened(duo) {
  const view = duo.view;
  const chain = view?.chain ?? [];
  const body = useSealedParts([view?.mine?.word?.item, ...chain.flatMap((pair) => [pair.a?.item, pair.b?.item])]);
  if (!view) return duo;
  const wordOf = (pick) => (pick?.item ? (textOf(body(pick.item)) ?? "…") : (pick ?? null));
  return {
    ...duo,
    view: {
      ...view,
      chain: chain.map((pair) => ({ ...pair, a: wordOf(pair.a), b: wordOf(pair.b) })),
      mine: view.mine ? { ...view.mine, word: wordOf(view.mine.word) } : view.mine,
    },
  };
}

/** A word as a pick: sealed, with its tags under the match's key (opened from `view.key`). */
async function sealPick(view, word) {
  const key = await openKey(view.key);
  if (!key) return null;
  const forms = wordForms(word);
  const [tag, ...formTags] = await tagsOf(key, [forms.key, ...forms.forms.slice(0, 6)]);
  const item = await sealPart("meet-in-the-middle", "word", { text: word });
  rememberPart(item, { game: "meet-in-the-middle", part: "word", text: word });
  return { item, tag, forms: formTags, plural: forms.plural };
}

export default function Game({ duo: sealed }) {
  const duo = useOpened(sealed);
  const { view, me, them, names } = duo;
  const matchId = duo.match.id;
  const chain = view.chain;
  const faces = useFaces();
  const seen = useSeen("meet-in-the-middle", matchId, "rounds", Math.max(0, chain.length - 1));
  const [revealing, setRevealing] = useState(() => (chain.length > seen.value ? chain.length - 1 : null));
  const [shown, setShown] = useState(false);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [said, setSaid] = useState("");
  const showing = useRef(revealing);
  const input = useRef(null);
  const end = useRef(null);
  const themName = nameOf(names[them]);
  const mine = view.mine?.word ?? null;
  const theyPicked = Boolean(view.picked?.[them]);
  const last = chain.at(-1);
  const over = duo.done;

  // A round showing (yours, theirs, or one from while this was closed).
  useEffect(() => {
    if (chain.length > seen.value) {
      seen.mark(chain.length);
      showing.current = chain.length - 1;
      setRevealing(chain.length - 1);
      setShown(false);
      duo.say?.("and the words are…");
      document.activeElement?.blur?.();
    }
  }, [chain.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Over, and this phone already showed the last 3-2-1: nothing to wait for, the result shows now.
  // (Not while the effect above has only just started that last round: its own end tells the frame.)
  useEffect(() => {
    if (over && showing.current == null && duo.revealed === false) duo.reveal?.(null);
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  // "they've picked": a little pop and a tap, once per round.
  const picked = useRef(theyPicked);
  useEffect(() => {
    if (theyPicked && !picked.current) {
      haptic("light");
      setSaid(`${names[them]} has picked a word`);
      setTyping(false);
    }
    picked.current = theyPicked;
  }, [theyPicked]); // eslint-disable-line react-hooks/exhaustive-deps

  // Live: "your partner is typing…" for a few seconds after their last keystroke.
  useDuoSignal(duo, "typing", (round) => round === view.round && setTyping(true));
  useEffect(() => {
    if (!typing) return undefined;
    const timer = setTimeout(() => setTyping(false), 3500);
    return () => clearTimeout(timer);
  }, [typing]);

  // Keep the newest row in sight.
  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "end", behavior: reducedMotion() ? "auto" : "smooth" });
  }, [chain.length, revealing, shown]);

  const problem = useMemo(() => {
    const word = tidyWord(text);
    return word ? wordProblem(word, chain.flatMap((pair) => [pair.a, pair.b])) : "";
  }, [text, chain]);
  const send = async (event) => {
    event.preventDefault();
    const word = tidyWord(text);
    if (!word) return;
    if (problem) {
      duo.showError(problem);
      haptic("warning");
      return;
    }
    const pick = await sealPick(view, word).catch(() => null);
    if (!pick) {
      duo.showError("that word didn’t go, try again? ♡");
      return;
    }
    const next = await duo.move({ type: "pick", round: view.round, ...pick });
    if (next) {
      setText("");
      haptic("light");
      if (!next.view.picked?.[them] && next.view.chain.length === chain.length) input.current?.blur();
    }
  };
  const takeBack = async () => {
    const next = await duo.move({ type: "unpick", round: view.round });
    if (next) {
      setText(mine ?? "");
      haptic("light");
      requestAnimationFrame(() => input.current?.focus());
    }
  };
  const onType = (event) => {
    setText(event.target.value);
    if (duo.here && event.target.value.trim()) duo.signal("typing", view.round);
  };

  let corner;
  if (over) {
    const won = duo.result?.won;
    corner = (
      <div className="mim-end" data-won={won || undefined}>
        {/* The headline says how many steps and the bloom shows the word; this is just a kind line. */}
        <strong>{won ? (chain.length <= 3 ? "same word, same heart ✨" : "a little path, all your own ♡") : "every step still counts ♡"}</strong>
        {!won && <span>{duo.result?.ended === "stopped" ? "a little path so far" : "try again together?"}</span>}
      </div>
    );
  } else if (mine) {
    corner = (
      <div className="mim-sealed">
        <p className="mim-sealed__word">
          your word: <b>{mine}</b>
        </p>
        <button type="button" className="mim-link" onClick={takeBack} disabled={duo.pending}>
          change it
        </button>
      </div>
    );
  } else {
    corner = (
      <form className="mim-form" onSubmit={send}>
        <div className="mim-form__row">
          <input
            ref={input}
            className="mim-field"
            value={text}
            maxLength={WORD_MAX}
            onChange={onType}
            placeholder={chain.length ? "a word in between…" : "any word at all…"}
            aria-label="your word"
            aria-invalid={Boolean(problem) || undefined}
            autoCapitalize="none"
            autoComplete="off"
            spellCheck
            enterKeyHint="send"
          />
          <button type="submit" className="duo-button mim-send" onMouseDown={keepFocus} disabled={!text.trim() || duo.pending}>
            lock in ♡
          </button>
        </div>
        <span className="mim-problem" aria-live="polite">
          {problem}
        </span>
      </form>
    );
  }

  const pair = revealing != null ? chain[revealing] : null;
  // The two on the cards aren't in the path above yet; a round showing pushes them up there.
  const rows = pair ? chain.slice(0, Math.max(0, revealing - (shown ? 0 : 1))) : chain.slice(0, -1);
  return (
    <div className="mim" data-over={over || undefined} data-revealing={pair ? true : undefined}>
      <div className="mim-table" style={{ "--rows": Math.min(3, rows.length) }}>
        <span className="mim-round">
          step {pair ? revealing + 1 : over ? chain.length : view.round} <i>of {view.max ?? MAX_ROUNDS}</i>
        </span>
        <div className="mim-scroll">
          <Chain rows={rows} me={me} them={them} names={names} max={view.max ?? MAX_ROUNDS} endRef={end} />
        </div>
        {pair ? (
          <Reveal
            key={revealing}
            pair={pair}
            before={chain[revealing - 1]}
            me={me}
            them={them}
            faces={faces}
            revealAt={view.revealAt}
            onShown={() => {
              setShown(true);
              duo.say?.(pair.match ? "the same word!! ♡" : revealing === 0 ? "now find the middle ♡" : LINES[(revealing * 7 + pair[me].length) % LINES.length]);
            }}
            onLanded={
              over && revealing === chain.length - 1
                ? (origin) => {
                    duo.say?.(null);
                    duo.reveal?.(origin);
                  }
                : null
            }
            onDone={() => {
              // VoiceOver hears the words once they're shown, not before the 3-2-1.
              setSaid(`you said ${pair[me]}, ${names[them]} said ${pair[them]}${pair.match ? ". you met in the middle" : ""}`);
              duo.say?.(null);
              showing.current = null;
              setRevealing(null);
              setShown(false);
            }}
          />
        ) : last?.match ? (
          <div className="mim-now" data-met data-rest>
            <Bloom word={metWord(last)} />
          </div>
        ) : (
          <Between last={last} me={me} them={them} faces={faces} mine={mine} theyPicked={theyPicked} typing={typing} />
        )}
      </div>
      <div className="mim-corner" aria-hidden={pair ? true : undefined}>
        {!pair && corner}
      </div>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </div>
  );
}
