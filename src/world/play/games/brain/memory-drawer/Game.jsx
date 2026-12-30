import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Solo, { Choice, EndCard, Hand, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { THING_NAMES, Thing } from "../../_solo/things.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, hop, nope, spring, stillness } from "../../_solo/motion.js";
import { Roll, useShow } from "../../_solo/show.jsx";
import { send } from "../common/air.js";
import { readStore, shuffle, usePageVisible, writeStore } from "../common/hooks.js";
import "./memory-drawer.css";

// Memory drawer: a chest in the hall, and in every drawer one of a pair. Three sizes (4, 6 and 8 pairs), the fewest tries kept for
// each. A drawer slides out and what's in it looks over the edge. A pair meets in the air, goes home and stays open; two that don't
// match close by themselves after a moment, or the instant another drawer is opened. A chest you leave is still there when you're back.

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

/** On the wall and on top of the chest: a picture of a heart, a lamp. */
const Picture = () => (
  <svg className="md-picture" viewBox="0 0 74 62" aria-hidden="true" strokeLinejoin="round">
    <path d="M37 2 24 13M37 2l13 11" fill="none" stroke="var(--md-line)" strokeWidth="1.800" />
    <rect x="4" y="12" width="66" height="47" rx="4" fill="#e9b861" stroke="#80521f" strokeWidth="2.400" />
    <rect x="11" y="19" width="52" height="33" rx="2" fill="#fffaf0" stroke="#80521f" strokeWidth="1.800" />
    <path d="M37 46c-8-5-11.500-9-11.500-13.500 0-6.500 8.500-8 11.500-2 3-6 11.500-4.500 11.500 2C48.500 37 45 41 37 46Z" fill="#e4647c" stroke="#97203f" strokeWidth="2" />
  </svg>
);
const Lamp = () => (
  <svg className="md-lamp" viewBox="0 0 70 88" aria-hidden="true" strokeLinejoin="round">
    <path d="M32 44h6v26h-6z" fill="#e9b861" stroke="#80521f" strokeWidth="2.200" />
    <path d="M35 60c11 0 13 8 13 14 0 5-3 9-5 11H27c-2-2-5-6-5-11 0-6 2-14 13-14Z" fill="#f6efe2" stroke="#8a6a55" strokeWidth="2.400" />
    <path d="M26 72c0-4 1.500-7 5-8" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    <path d="M20 5h30l15 38c-14 6-46 6-60 0Z" fill="#f2a493" stroke="#97443b" strokeWidth="2.600" />
    <path d="M27 8 17 42M43 8l10 34" fill="none" stroke="#d97f70" strokeWidth="2.200" />
  </svg>
);

export default function MemoryDrawer({ onFinish }) {
  const [state, setState] = useState(restore);
  const [taught, setTaught] = useState(() => readStore(HOWTO, false));
  const visible = usePageVisible();
  const [stage, chest, friend] = [useRef(null), useRef(null), useRef(null)];
  const [show, turn] = [useShow(), useShow()];
  const drawer = (i) => chest.current?.querySelectorAll(".md-drawer")[i];
  const thing = (i) => drawer(i)?.querySelector(".thing");
  const closing = useRef(null);
  const [allShut, setClosing] = useState(false);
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
    const timer = setTimeout(() => setShowDone(true), stillness() ? 400 : 2200);
    return () => clearTimeout(timer);
  }, [done]);

  useEffect(() => writeStore(SAVE, { ...state, cabinet: { ...state.cabinet, open: [] } }), [state]);

  // Two that don't match close by themselves after a moment (not while the app is in the background).
  useEffect(() => {
    if (!missed || !visible) return undefined;
    closing.current = setTimeout(() => setState((s) => ({ ...s, cabinet: { ...s.cabinet, open: [] } })), stillness() ? PEEK_MS + 300 : PEEK_MS);
    return () => clearTimeout(closing.current);
  }, [missed, visible]);

  // A chest that's new: somebody has just put everything away, and the drawers go shut one after the other.
  useLayoutEffect(() => {
    if (stillness()) return;
    cards.forEach((_, i) => {
      if (found.includes(i)) return;
      const delay = (i % across) * 40 + Math.floor(i / across) * 55;
      drawer(i)
        ?.querySelectorAll(".md-front, .md-lip, .md-knob")
        .forEach((part, k) => {
          const out = ["translateY(3%) scale(1.02, 0.78)", "translateY(24%)", "translateY(14%)"][k];
          part.animate([{ transform: out, easing: "cubic-bezier(0.4, 0, 0.6, 1)" }, { transform: "none" }], { duration: 210, delay, fill: "backwards" });
        });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards]);

  /** A pair: both come out, meet in the middle, are glad, and go home again. */
  const meet = async (rest, a, b) => {
    await rest(250);
    const [from, to] = [thing(a), thing(b)].map((node) => node.getBoundingClientRect());
    const all = stage.current.getBoundingClientRect();
    const mid = { x: (from.left + from.right + to.left + to.right) / 4, y: (from.top + from.bottom + to.top + to.bottom) / 4 - 6 };
    feel("right");
    [[a, from, to], [b, to, from]].forEach(([i, mine, other]) => {
      const svg = thing(i);
      const side = mine.left === other.left ? (i === a ? -1 : 1) : Math.sign(mine.left - other.left);
      const half = mine.width * 0.42;
      const there = { left: mid.x + side * half - mine.width / 2, top: mid.y - mine.height / 2, width: mine.width, height: mine.height };
      send(stage.current, svg, mine, there, { arc: 14, ms: 250, scale: [1, 1.12] }, async (node) => {
        hop(node.firstChild, { high: 9, lean: side * -9 });
        await new Promise((go) => setTimeout(go, 360));
        node.remove();
        away?.cancel();
        spring(svg, { x: there.left - mine.left, y: there.top - mine.top, scale: 1.12 });
      });
      const away = stillness() ? null : svg.animate({ opacity: [0, 0] }, { duration: 1400 }); // (its copy is out)
    });
    await rest(270);
    burst(stage.current, mid.x - all.left, mid.y - all.top, { count: 6, kinds: ["heart"], far: 50 });
  };

  const flip = (index) => {
    if (done || allShut || found.includes(index) || open.includes(index)) return void (found.includes(index) && hop(thing(index), { high: 8 }));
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
    // Two that don't match are no mistake: they look at each other, no scolding.
    feel("slide");
    if (event === "miss")
      show(async (rest) => {
        await rest(330);
        next.forEach((i) => nope(thing(i), { far: 5 }));
        feel("tap");
      });
    else if (event !== "first")
      show(async (rest) => {
        await meet(rest, ...next);
        await rest(event === "done" ? 700 : 60);
        hop(friend.current, { high: event === "done" ? 20 : 11 });
        if (event !== "done") return;
        feel("win");
        cards.forEach((_, i) => hop(thing(i), { high: 9, lean: i % 2 ? 6 : -6, delay: ((i % across) + Math.floor(i / across)) * 60 }));
        const [f, all] = [friend.current, stage.current].map((node) => node.getBoundingClientRect());
        burst(stage.current, f.left - all.left + f.width / 2, f.top - all.top + 12, { count: 9, kinds: ["star", "heart"], far: 66 });
      });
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
    clearTimeout(closing.current);
    before.current = best[nextSize] ?? null;
    setShowDone(false);
    show(async () => {}); // (what was still being shown ends here)
    // Every drawer goes shut, the chest gets a good shake, and the things lie somewhere else.
    turn(async (rest) => {
      const shut = tries > 0 || open.length > 0;
      if (shut) {
        feel("slide");
        setClosing(true);
        await rest(210);
      }
      feel("gone");
      spring(chest.current, { rotate: -1.600, y: -7 }, {}, { kind: "lively" });
      setClosing(false);
      setState((s) => ({ ...s, cabinet: { ...newCabinet(nextSize), talk: s.cabinet.talk + 1 } }));
    });
  };

  const fresh = tries === 0 && open.length === 0;
  const { event, talk } = cabinet;
  const words = event === "match" ? ["a pair", "those two belong together", "well remembered"][talk % 3] : event === "miss" ? ["remember where they were", "not those two", "now you know both"][talk % 3] : event === "first" ? "where’s its twin?" : "";
  return (
    <Solo
      game={GAME}
      bests={false}
      status={
        <>
          <b>
            <Roll value={found.length / 2} /> of {pairs}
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
      <div ref={stage} className="solo-col md">
        <div className="md-hall" aria-hidden="true" />
        <div className="md-top" aria-hidden="true">
          <Lamp />
          <Picture />
          <span ref={friend} className="md-friend">
            <Little size={78} mood={event === "match" || done ? "happy" : "awake"} sit={event !== "match" && !done} flip />
          </span>
        </div>
        <div ref={chest} className="md-cabinet">
          <div key={`${size}-${cards.join()}`} className="md-drawers" style={{ "--across": across }} role="group" aria-label={`a cabinet of ${cards.length} drawers`}>
            {cards.map((kind, i) => {
              const paired = found.includes(i);
              const isOpen = !allShut && (paired || open.includes(i));
              return (
                <button key={i} type="button" className="md-drawer" data-out={isOpen || undefined} data-pair={paired || undefined} onPointerDown={(event) => event.isPrimary && flip(i)} onClick={(event) => event.detail === 0 && flip(i)} aria-label={isOpen ? `drawer ${i + 1}: ${THING_NAMES[kind]}${paired ? ", paired" : ""}` : `drawer ${i + 1}, closed`}>
                  <span className="md-in">{isOpen || !fresh ? <Thing kind={kind} /> : null}</span>
                  <i className="md-front" />
                  <i className="md-lip" />
                  <i className="md-knob">
                    <svg viewBox="0 0 30 30" aria-hidden="true">
                      <circle cx="15" cy="15" r="11.500" fill="var(--k-gold)" stroke="#7d4c17" strokeWidth="2.400" />
                      <path d="M8.500 13.500a7 7 0 0 1 5-5" fill="none" stroke="#fff6dc" strokeWidth="2.800" strokeLinecap="round" />
                    </svg>
                  </i>
                  {!taught && fresh && i === across && <Hand x="54%" y="56%" />}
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
