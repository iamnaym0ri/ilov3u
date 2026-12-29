import { useEffect, useRef, useState } from "react";
import Solo, { Choice, EndCard, Hand, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { THING_NAMES, Thing } from "../../_solo/things.jsx";
import { feel } from "../common/feel.js";
import { readStore, shuffle, usePageVisible, useReducedMotion, writeStore } from "../common/hooks.js";
import "./memory-drawer.css";

// Memory drawer: a wooden cabinet, and in every drawer one of a pair. Three sizes (4, 6 and 8 pairs),
// the fewest tries kept for each. A pair stays open; two that don't match close by themselves after a
// moment, or the instant another drawer is opened. A cabinet you leave is still there when you're back.

const GAME = "memory-drawer";
const SAVE = "ilov3u:brain:memory-drawer";
const HOWTO = "ilov3u:brain:memory-drawer:howto";
const SIZES = { cosy: { pairs: 4, across: 2 }, gentle: { pairs: 6, across: 3 }, tricky: { pairs: 8, across: 4 } };
const OPTIONS = Object.entries(SIZES).map(([id, { pairs }]) => [id, `${pairs} pairs`]);
const KINDS = ["leaf", "flower", "bottle", "mushroom", "scroll", "cup", "mortar", "lantern"];
const PEEK_MS = 850;

function newCabinet(size) {
  const kinds = shuffle(KINDS).slice(0, SIZES[size].pairs);
  return { size, cards: shuffle([...kinds, ...kinds]), open: [], found: [], tries: 0, event: "welcome", talk: 0, last: null };
}

function restore() {
  const saved = readStore(SAVE, null);
  const size = SIZES[saved?.cabinet?.size] ? saved.cabinet.size : "cosy";
  const cabinet = saved?.cabinet?.cards?.length === SIZES[size].pairs * 2 ? { ...saved.cabinet, open: [] } : newCabinet(size);
  return { cabinet, best: saved?.best ?? {} };
}

export default function MemoryDrawer({ onFinish }) {
  const [state, setState] = useState(restore);
  const [taught, setTaught] = useState(() => readStore(HOWTO, false));
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const closing = useRef(null);
  const { cabinet, best } = state;
  const { size, cards, open, found, tries } = cabinet;
  const { pairs, across } = SIZES[size];
  const done = found.length === cards.length;
  const missed = open.length === 2 && cards[open[0]] !== cards[open[1]];
  const before = useRef(best[size] ?? null);
  // The card waits for the last pair to be seen (a finished cabinet found on coming back shows it at once).
  const [showDone, setShowDone] = useState(done);
  useEffect(() => {
    if (!done) return setShowDone(false);
    const timer = setTimeout(() => setShowDone(true), reduced ? 300 : 900);
    return () => clearTimeout(timer);
  }, [done, reduced]);

  useEffect(() => writeStore(SAVE, { ...state, cabinet: { ...state.cabinet, open: [] } }), [state]);

  // Two that don't match close by themselves after a moment (not while the app is in the background).
  useEffect(() => {
    if (!missed || !visible) return undefined;
    closing.current = setTimeout(() => setState((s) => ({ ...s, cabinet: { ...s.cabinet, open: [] } })), reduced ? PEEK_MS + 300 : PEEK_MS);
    return () => clearTimeout(closing.current);
  }, [missed, visible, reduced]);

  const flip = (index) => {
    if (done || found.includes(index) || open.includes(index)) return;
    if (!taught) {
      writeStore(HOWTO, true);
      setTaught(true);
    }
    // Opening a third drawer closes the two that don't match at once: quick fingers never wait.
    const already = missed ? [] : open;
    const next = already.length === 2 ? [index] : [...already, index];
    let { found: nextFound, tries: nextTries } = cabinet;
    let event = "first";
    if (next.length === 2) {
      nextTries += 1;
      if (cards[next[0]] === cards[next[1]]) {
        nextFound = [...nextFound, ...next];
        event = nextFound.length === cards.length ? "done" : "match";
      } else event = "miss";
    }
    // Two that don't match are no mistake: a soft tap, no scolding.
    feel(event === "done" ? "win" : event === "match" ? "good" : event === "miss" ? "place" : "tap");
    const nextOpen = event === "match" || event === "done" ? [] : next;
    setState((s) => {
      const previous = s.best[size];
      return {
        ...s,
        best: event === "done" ? { ...s.best, [size]: previous ? Math.min(previous, nextTries) : nextTries } : s.best,
        cabinet: { ...s.cabinet, open: nextOpen, found: nextFound, tries: nextTries, event, last: cards[index], talk: s.cabinet.talk + 1 },
      };
    });
    if (event === "done") onFinish?.({ pairs });
  };

  const restart = (nextSize = size) => {
    feel("tap");
    clearTimeout(closing.current);
    before.current = best[nextSize] ?? null;
    setState((s) => ({ ...s, cabinet: { ...newCabinet(nextSize), talk: s.cabinet.talk + 1 } }));
  };

  const fresh = tries === 0 && open.length === 0;
  const { event, talk } = cabinet;
  const words = event === "match" ? ["a pair", "those two belong together", "well remembered"][talk % 3] : event === "miss" ? ["remember where they were", "not those two", "now you know both"][talk % 3] : event === "first" ? "where’s its twin?" : "";
  return (
    <Solo
      game={GAME}
      ground="kraft"
      bests={false}
      status={
        <>
          <b>
            {found.length / 2} of {pairs}
          </b>
          <small>
            {tries} {tries === 1 ? "try" : "tries"}
            {best[size] ? `, best ${best[size]}` : ""}
          </small>
        </>
      }
      rules={
        <ul>
          <li>
            every drawer has <b>a twin</b>. open two at a time to find the pairs.
          </li>
          <li>a pair stays open. two that don’t match close again, so remember what was where.</li>
        </ul>
      }
    >
      <div className="solo-col md">
        <span className="solo-light" aria-hidden="true" />
        <div className="md-top" aria-hidden="true">
          <Thing kind="cup" />
          <Little size={78} mood={event === "match" || done ? "happy" : "awake"} sit={event !== "match" && !done} flip />
        </div>
        <div className="md-cabinet">
          <div key={`${size}-${cards.join()}`} className="md-drawers" style={{ "--across": across }} role="group" aria-label={`a cabinet of ${cards.length} drawers`}>
            {cards.map((kind, i) => {
              const paired = found.includes(i);
              const isOpen = paired || open.includes(i);
              return (
                <button key={i} type="button" className="md-drawer" data-open={isOpen || undefined} data-found={paired || undefined} data-missed={(missed && open.includes(i)) || undefined} style={{ "--i": i }} onPointerDown={(event) => event.isPrimary && flip(i)} onClick={(event) => event.detail === 0 && flip(i)} aria-label={isOpen ? `drawer ${i + 1}: ${THING_NAMES[kind]}${paired ? ", paired" : ""}` : `drawer ${i + 1}, closed`}>
                  <span className="md-in">{isOpen || !fresh ? <Thing kind={kind} /> : null}</span>
                  <span className="md-front">
                    <svg viewBox="0 0 40 18" aria-hidden="true">
                      <path d="M4 4.500C4 13 11 16.500 20 16.500S36 13 36 4.500Z" fill="var(--k-gold)" stroke="var(--k-wood-line)" strokeWidth="2" strokeLinejoin="round" />
                      <path d="M2 4.500h36" stroke="var(--k-wood-line)" strokeWidth="2.600" strokeLinecap="round" />
                      <path d="M9 7.500c1 3 3 4.600 6 5.400" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.800" strokeLinecap="round" />
                    </svg>
                  </span>
                  {!taught && fresh && i === across && <Hand x="50%" y="58%" />}
                </button>
              );
            })}
          </div>
        </div>
        <div className="md-foot">
          {fresh || done ? (
            <Choice label="how many pairs" value={size} options={OPTIONS} onChange={restart} />
          ) : (
            <>
              <Say at={talk}>{words}</Say>
              <Quiet icon="again" onClick={() => restart()} aria-label="start over, with the drawers mixed">
                mix
              </Quiet>
            </>
          )}
        </div>
        <EndCard
          open={showDone}
          title="every pair found"
          line={`${tries} ${tries === 1 ? "try" : "tries"}${before.current && before.current < tries ? `. your best is ${before.current}` : ""}`}
          best={done && (before.current === null ? false : tries < before.current)}
          onAgain={() => restart()}
          again="mix the drawers"
        >
          <Choice label="how many pairs" value={size} options={OPTIONS} onChange={restart} />
        </EndCard>
      </div>
    </Solo>
  );
}
