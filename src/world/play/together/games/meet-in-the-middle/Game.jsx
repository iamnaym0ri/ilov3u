import { useEffect, useMemo, useRef, useState } from "react";
import { MAX_ROUNDS, REVEAL_MS, WORD_MAX, tidyWord, wordForms, wordProblem } from "../../../../../../shared/duo/meet-in-the-middle.js";
import { openKey, sealPart, tagsOf } from "../../../../../lib/gameSeal.js";
import { rememberPart, textOf, useSealedParts } from "../../sealedParts.js";
import { haptic } from "../../../../../lib/native.js";
import { useDuoSignal } from "../../useDuo.js";
import { Mark } from "../../DuoStage.jsx";
import { reducedMotion, useSeen, wait } from "../_tables/seen.js";
import "./middle.css";

// meet in the middle: both type a word in secret; both show; now each
// types a word that sits between those two, and again, until you say the same word. Each round
// shows with a 3-2-1 (timed by the server, so two phones count together), the words fly in from
// both sides, and the chain grows down the screen as a little path that narrows toward the middle.
// When you meet, the word blooms. While you're both here: "your partner is typing…" (a live signal).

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

/** The chain so far: one row per round, my word on my side, theirs on theirs, narrowing to the middle. */
function Chain({ chain, me, them, names, hide, max, endRef }) {
  return (
    <ol className="mim-chain" aria-label="the words so far">
      {chain.map((pair, i) => {
        if (hide && i === chain.length - 1) return null;
        const squeeze = Math.min(1, i / Math.max(4, max - 2));
        if (pair.match) {
          return (
            <li key={i} className="mim-row mim-row--match" style={{ "--squeeze": squeeze }}>
              <Bloom word={metWord(pair)} />
            </li>
          );
        }
        return (
          <li key={i} className="mim-row" style={{ "--squeeze": squeeze }} data-tight={squeeze > 0.55 || undefined} aria-label={`step ${i + 1}: you said ${pair[me]}, ${names[them]} said ${pair[them]}`}>
            <span className="mim-word" data-owner={me}>
              {pair[me]}
            </span>
            <span className="mim-row__path" aria-hidden="true">
              ♡
            </span>
            <span className="mim-word" data-owner={them}>
              {pair[them]}
            </span>
          </li>
        );
      })}
      <li ref={endRef} className="mim-chain__end" aria-hidden="true" />
    </ol>
  );
}

function Bloom({ word, big }) {
  return (
    <span className="mim-bloom" data-big={big || undefined}>
      <span className="mim-bloom__petals" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => (
          <i key={i} style={{ "--i": i }} />
        ))}
      </span>
      <span className="mim-bloom__word">{word}</span>
    </span>
  );
}

/** A round showing: 3-2-1 (in step with the other phone), then both words fly in. */
function Reveal({ pair, me, them, names, revealAt, onDone, round, onLanded }) {
  const [count, setCount] = useState(() => {
    // Never longer than the server's own pause: a phone clock running behind would stretch it.
    const left = Math.min(REVEAL_MS, (revealAt ?? 0) - Date.now());
    return left > 400 ? Math.min(3, Math.ceil(left / (left > 2100 ? 1000 : COUNT_MS))) : 3;
  });
  const [shown, setShown] = useState(false);
  useEffect(() => {
    let live = true;
    (async () => {
      if (!reducedMotion()) {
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
      // The finish is the frame's moment: it taps the phone and bursts from the bloom.
      if (onLanded) {
        await wait(pair.match ? 700 : 900);
        const bloom = document.querySelector(".mim-met .mim-bloom")?.getBoundingClientRect();
        if (live) onLanded(bloom ? { x: bloom.left + bloom.width / 2, y: bloom.top + bloom.height / 2 } : null);
        await wait(pair.match ? 1900 : 1000);
      } else {
        haptic("medium");
        await wait(1900);
      }
      if (live) onDone();
    })();
    return () => {
      live = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="mim-reveal" data-shown={shown || undefined} data-match={pair.match || undefined} role="status">
      {!shown ? (
        <span key={count} className="mim-count" aria-label={`${count}`}>
          {count}
        </span>
      ) : pair.match ? (
        <div className="mim-met">
          <Bloom word={metWord(pair)} big />
          <strong>you met in the middle ♡</strong>
        </div>
      ) : (
        <div className="mim-pair">
          <span className="mim-fly" data-owner={me} data-side="me">
            <small>
              <Mark owner={me} /> you
            </small>
            {pair[me]}
          </span>
          <span className="mim-fly" data-owner={them} data-side="them">
            <small>
              <Mark owner={them} /> {nameOf(names[them])}
            </small>
            {pair[them]}
          </span>
          <em className="mim-line">{round === 0 ? "two words… now find the middle ♡" : LINES[(round * 7 + pair[me].length) % LINES.length]}</em>
        </div>
      )}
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
  const seen = useSeen("meet-in-the-middle", matchId, "rounds", Math.max(0, chain.length - 1));
  const [revealing, setRevealing] = useState(() => (chain.length > seen.value ? chain.length - 1 : null));
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [said, setSaid] = useState("");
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
      setRevealing(chain.length - 1);
      document.activeElement?.blur?.();
    }
  }, [chain.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Over, and this phone already showed the last 3-2-1: nothing to wait for, the result shows now.
  useEffect(() => {
    if (over && revealing == null && duo.revealed === false) duo.reveal?.(null);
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
  }, [chain.length, revealing, mine]);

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

  const prompt =
    chain.length === 0 ? (
      <>
        <strong>any word at all ♡</strong>
        <span>you both pick one in secret, then find your way to each other</span>
      </>
    ) : (
      <>
        <strong>
          between <b data-owner={me}>{last[me]}</b> and <b data-owner={them}>{last[them]}</b>
        </strong>
        <span>a word that sits in the middle of those two</span>
      </>
    );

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
        <span className="mim-sealed__card" data-owner={me}>
          <small>your word</small>
          {mine}
        </span>
        {typing && !theyPicked && <span className="mim-sealed__wait">{themName} is typing…</span>}
        <button type="button" className="mim-link" onClick={takeBack} disabled={duo.pending}>
          change my word
        </button>
      </div>
    );
  } else {
    corner = (
      <form className="mim-form" onSubmit={send}>
        {/* Live only: their keystrokes (the headline already says when they've picked). */}
        <span className="mim-them" data-on={(typing && !theyPicked) || undefined} data-owner={them}>
          {typing && !theyPicked ? `${themName} is typing…` : ""}
        </span>
        <div className="mim-form__row">
          <input
            ref={input}
            className="mim-field"
            value={text}
            maxLength={WORD_MAX}
            onChange={onType}
            placeholder={chain.length ? "your middle word…" : "your word…"}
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
  return (
    <div className="mim" data-over={over || undefined} data-revealing={pair ? true : undefined}>
      {!over && (
        <header className="mim-head">
          <span className="mim-round">
            step {pair ? revealing + 1 : view.round} <i>of {view.max ?? MAX_ROUNDS}</i>
          </span>
          {/* While a round shows, its words stay a surprise until the 3-2-1 is done. */}
          <p className="mim-prompt">
            {pair ? (
              <>
                <strong>and the words are…</strong>
                <span>&nbsp;</span>
              </>
            ) : (
              prompt
            )}
          </p>
        </header>
      )}
      <div className="mim-scroll">
        {chain.length === 0 && !pair ? (
          <div className="mim-empty" aria-hidden="true">
            <span className="mim-seed" data-owner={me} data-in={mine ? true : undefined}>
              {mine ? <Mark owner={me} /> : "?"}
            </span>
            <span className="mim-empty__path">
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
            <span className="mim-seed" data-owner={them} data-in={theyPicked || undefined}>
              {theyPicked ? <Mark owner={them} /> : "?"}
            </span>
          </div>
        ) : (
          <Chain chain={chain} me={me} them={them} names={names} hide={pair != null} max={view.max ?? MAX_ROUNDS} endRef={end} />
        )}
        {pair && (
          <Reveal
            key={revealing}
            pair={pair}
            me={me}
            them={them}
            names={names}
            revealAt={view.revealAt}
            round={revealing}
            onLanded={over && revealing === chain.length - 1 ? (origin) => duo.reveal?.(origin) : null}
            onDone={() => {
              // VoiceOver hears the words once they're shown, not before the 3-2-1.
              setSaid(`you said ${pair[me]}, ${names[them]} said ${pair[them]}${pair.match ? ". you met in the middle" : ""}`);
              setRevealing(null);
            }}
          />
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
