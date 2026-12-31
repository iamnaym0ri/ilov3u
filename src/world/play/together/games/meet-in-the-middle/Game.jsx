import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { MAX_ROUNDS, REVEAL_MS, WORD_MAX, tidyWord, wordForms, wordProblem } from "../../../../../../shared/duo/meet-in-the-middle.js";
import { openKey, sealPart, tagsOf } from "../../../../../lib/gameSeal.js";
import { rememberPart, textOf, useSealedParts } from "../../sealedParts.js";
import { feel } from "../../../games/_solo/feel.js";
import { nope, squash } from "../../../games/_solo/motion.js";
import { Go, Quiet } from "../../../games/_solo/Solo.jsx";
import { play } from "../../../games/luck/_kit/sound.js";
import { useDuoSignal } from "../../useDuo.js";
import { Face, Mark, useFaces } from "../../Players.jsx";
import { reducedMotion, useSeen, wait } from "../_tables/seen.js";
import { useFibre } from "../_tables/paper.jsx";
import { useShelf } from "../_tables/parts.jsx";
import { Painted, PaintedIn } from "../../../games/_solo/paint.jsx";
import { PegArt } from "../_tables/wood.jsx";
import { BudArt, EarthArt, PacketArt, PetalArt, PotArt, TwigArt, night } from "./glass-art.jsx";
import "./middle.css";
import { pointOut } from "../../../../../shared/missing/missing.js";

// meet in the middle: both type a word in secret; both show; now each types a word that sits between
// those two, and again, until you say the same word. Two threads hang from the shelf, one a side, and
// run down into one flower pot: the words are pegged to them, the last two in front. The next two wait
// beside the pot as seed packets, go into it, and after a 3-2-1 (timed by the server, so two phones
// count together) they pop out as words. The plant gets a leaf for every step; when you meet, it
// flowers. While you're both here: their dots while they type.

/**
 * Buttons beside a text field don't take the focus when pressed: the field keeps it until the move
 * is in, so the frame's strip (hidden while typing) doesn't pop back and shift the button mid-tap.
 */
const keepFocus = (event) => event.preventDefault();
const LINES = ["ooh, closer ♡", "hmm, interesting…", "getting warmer ♡", "so close!", "almost there ✨", "ooh, nearly ♡", "you two ♡", "warmer… warmer…", "one more ♡"];
const COUNT_MS = 700;
const FREE = { width: null, height: null }; // (middle.css says how large)
/** Names as written (partner A, partner B). */
const nameOf = (name) => name ?? "";
/** The word you both said, the same on both phones (the shorter spelling: "watermelon", not "watermelons"). */
const metWord = (pair) => (pair.a.length <= pair.b.length ? pair.a : pair.b);

/** The way here, pegged to the two threads: my words on mine, theirs on theirs, the newest at the bottom. */
function Chain({ rows, me, them, names, endRef }) {
  return (
    <ol className="mim-chain" aria-label="the words so far">
      {rows.map((pair, i) => (
        <li key={i} className="mim-row" aria-label={`step ${i + 1}: you said ${pair[me]}, ${names[them]} said ${pair[them]}`}>
          <span className="mim-word" data-owner={me} data-long={pair[me].length > 12 || undefined}>
            {pair[me]}
          </span>
          <i className="bo-mm-n" aria-hidden="true">
            {i + 1}
          </i>
          <span className="mim-word" data-owner={them} data-long={pair[them].length > 12 || undefined}>
            {pair[them]}
          </span>
        </li>
      ))}
      <li ref={endRef} className="mim-chain__end" aria-hidden="true" />
    </ol>
  );
}

/** The word you both said, on the flower the two of you grew: a petal of mine, a petal of yours. */
export function Bloom({ word }) {
  return (
    <span className="mim-bloom">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <g key={i} transform={`rotate(${(i < 5 ? i * 72 : i * 72 + 36) % 360} 50 50)`}>
            <g className="mim-bloom__petal" style={{ "--i": i }}>
              <PaintedIn id={`middle:petal:${i < 5 ? "b" : "a"}`} box={[0, 0, 40, 52]} x={30} y={-0.500} scale={2}><PetalArt of={i < 5 ? "b" : "a"} /></PaintedIn>
            </g>
          </g>
        ))}
      </svg>
      <span className="mim-bloom__word" style={{ "--n": Math.max(5, word.length) }}>
        {word}
      </span>
    </span>
  );
}

const LEAVES = [[66, 1], [60, -1], [50, 1], [44, -1], [75, 1], [74, -1]]; // how high up the stem, and to which side
/** The pot in the middle. `steps`: a leaf for each one made. What it says on its label: "?", the count, or a heart. */
function Pot({ steps, says, host, bloomed, still }) {
  const dark = night();
  return (
    <span className="bo-mm-pot" ref={host} data-bloomed={bloomed || undefined} data-still={still || undefined}>
      <svg viewBox="0 0 120 138" aria-hidden="true">
        <g className="bo-mm-plant">
          <path className="bo-mm-stem" d="M60 84C59 70 61 52 60 34" />
          <path className="bo-mm-stem bo-mm-stem--lit" d="M59.300 84C58.300 70 60.300 52 59.300 34" />
          {LEAVES.map(([y, side], i) =>
            i < steps ? (
              <g key={i} className="bo-mm-leaf" style={{ transformOrigin: `60px ${y}px` }}>
                <g transform={`translate(60 ${y}) scale(${side} 1)`}>
                  <PaintedIn id={`middle:twig:${i % 3 === 1}:${dark}`} box={[0, 0, 26, 28]} x={-24} y={-23} scale={1.500}><TwigArt tone={i % 3 === 1 ? 1 : 0} dark={dark} /></PaintedIn>
                </g>
              </g>
            ) : null,
          )}
          <g className="bo-mm-bud">
            <PaintedIn id={`middle:bud:${dark}`} box={[0, 0, 32, 38]} x={44} y={4} scale={1.500}><BudArt dark={dark} /></PaintedIn>
          </g>
        </g>
        <PaintedIn id={`middle:earth:${dark}`} box={[0, 0, 80, 10]} x={20} y={71.500}><EarthArt dark={dark} /></PaintedIn>
        <PaintedIn id={`middle:pot:${dark}`} box={[0, 0, 120, 60]} x={0} y={78} scale={1.500}><PotArt dark={dark} /></PaintedIn>
      </svg>
      <b key={says} className="mim-count" data-ask={says === "?" || undefined} aria-label={/\d/.test(says) ? says : undefined}>
        {says}
      </b>
    </span>
  );
}

/** One of the two sides: the word that person said last, on a card of paper pegged to their thread. */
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
    <i className="bo-mm-peg" aria-hidden="true">
      <Painted now id={`duo:peg:${night()}`} box={[0, 0, 16, 34]} width={16} style={FREE}><PegArt dark={night()} /></Painted>
    </i>
  </span>
);
/** A word put down in secret: a packet of seeds by the pot. */
const Sealed = ({ owner, side }) => (
  <span className="mim-seal" data-owner={owner} data-side={side}>
    <Painted now id={`middle:packet:${owner}`} box={[0, 0, 48, 62]} width={56} className="mim-seal__packet" style={FREE}><PacketArt of={owner} /></Painted>
    <Mark owner={owner} />
  </span>
);
/** The two threads: down from the shelf, through the words, into the pot. */
const Path = () => (
  <svg className="mim-path" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
    <path d="M25 0C25 26 38 20 44.500 40M75 0C75 26 62 20 55.500 40" vectorEffect="non-scaling-stroke" />
    <path className="mim-path__twist" d="M25 0C25 26 38 20 44.500 40M75 0C75 26 62 20 55.500 40" vectorEffect="non-scaling-stroke" />
  </svg>
);

/** The bench between two rounds: the last two words (or, before any, the two of you) and the pot in the middle. */
function Between({ last, me, them, faces, mine, theyPicked, typing, steps }) {
  return (
    <div className="mim-now">
      <Path />
      <Side key={`me-${last?.[me]}`} owner={me} word={last?.[me]}>
        <Face owner={me} picture={faces.mine} />
      </Side>
      <Side key={`them-${last?.[them]}`} owner={them} word={last?.[them]}>
        <Face owner={them} picture={faces.theirs} />
      </Side>
      <div className="mim-spot" data-owner={me} aria-hidden="true">
        <Pot steps={steps} says={mine && theyPicked ? "♡" : "?"} />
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

/** A round showing: the two packets go into the pot, 3-2-1 (in step with the other phone), and the words pop out of it. */
function Reveal({ steps, pair, before, me, them, faces, revealAt, onDone, onShown, onLanded }) {
  const [count, setCount] = useState(() => {
    // Never longer than the server's own pause: a phone clock running behind would stretch it.
    const left = Math.min(REVEAL_MS, (revealAt ?? 0) - Date.now());
    return left > 400 ? Math.min(3, Math.ceil(left / (left > 2100 ? 1000 : COUNT_MS))) : 3;
  });
  const [shown, setShown] = useState(false);
  const [met, setMet] = useState(false);
  const box = useRef(null);
  const pot = useRef(null);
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
          feel("step", 3 - n);
          squash(pot.current, { hard: 0.5 + (3 - n) * 0.25 });
          await wait(step);
        }
      }
      if (!live) return;
      setShown(true);
      onShown();
      play("pop");
      if (!pair.match) feel("set");
      squash(pot.current, { hard: 1.2 });
      if (pair.match) {
        // Both cards say it; a breath to read it twice; then they run into each other.
        await wait(calm ? 0 : 1050);
        if (!live) return;
        setMet(true);
        if (!onLanded) feel("right", 5);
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
      <Path />
      <Side owner={me} word={before?.[me]} leaving={shown}>
        <Face owner={me} picture={faces.mine} />
      </Side>
      <Side owner={them} word={before?.[them]} leaving={shown}>
        <Face owner={them} picture={faces.theirs} />
      </Side>
      {shown && <Side owner={me} word={pair[me]} from="me" back />}
      {shown && <Side owner={them} word={pair[them]} from="them" back />}
      <div className="mim-spot" data-counting={!shown || undefined}>
        <Pot host={pot} steps={steps + (shown ? 1 : 0)} says={shown ? "♡" : String(count)} bloomed={met} />
        {!shown && <Sealed owner={me} side="me" />}
        {!shown && <Sealed owner={them} side="them" />}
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
  const look = { ...useFibre(), ...useShelf() };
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
  const row = useRef(null);
  const end = useRef(null);
  const themName = nameOf(names[them]);
  const mine = view.mine?.word ?? null;
  const theyPicked = Boolean(view.picked?.[them]);
  const last = chain.at(-1);
  const over = duo.done;

  // A round showing (yours, theirs, or one from while this was closed). Before the screen is painted: the words mustn't be seen ahead of the count.
  useLayoutEffect(() => {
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
      feel("tap", 0, { quiet: true });
      play("paper");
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
    if (!word) return void pointOut([{ at: row.current?.querySelector("input"), say: "a word" }], { so: "it’s locked in" });
    if (problem) {
      duo.showError(problem);
      nope(row.current);
      feel("nope");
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
      feel("set", 0, { quiet: true });
      play("paper");
      if (!next.view.picked?.[them] && next.view.chain.length === chain.length) input.current?.blur();
    }
  };
  const takeBack = async () => {
    const next = await duo.move({ type: "unpick", round: view.round });
    if (next) {
      setText(mine ?? "");
      feel("lift");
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
        <Quiet icon="pencil" onClick={takeBack} disabled={duo.pending}>
          change it
        </Quiet>
      </div>
    );
  } else {
    corner = (
      <form className="mim-form" onSubmit={send}>
        <div className="mim-form__row" ref={row}>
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
          <Go type="submit" className="mim-send" onMouseDown={keepFocus} disabled={duo.pending}>
            lock in ♡
          </Go>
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
    <div className="mim" style={look} data-over={over || undefined} data-revealing={pair ? true : undefined}>
      <div className="mim-table">
        <i className="bo-mm-threads" aria-hidden="true" />
        <div className="mim-scroll">
          <Chain rows={rows} me={me} them={them} names={names} endRef={end} />
        </div>
        {pair ? (
          <Reveal
            key={revealing}
            steps={revealing}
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
            <Path />
            <div className="mim-spot" aria-hidden="true">
              <Pot steps={chain.length} says="♡" bloomed still />
            </div>
            <Bloom word={metWord(last)} />
          </div>
        ) : (
          <Between last={last} me={me} them={them} faces={faces} mine={mine} theyPicked={theyPicked} typing={typing} steps={chain.length} />
        )}
        <span className="mim-round">
          step {pair ? revealing + 1 : over ? chain.length : view.round} <i>of {view.max ?? MAX_ROUNDS}</i>
        </span>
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
