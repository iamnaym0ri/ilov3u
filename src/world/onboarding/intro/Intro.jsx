// The slideshow: seven pages the first time the app opens, before the sign-in (shared/opening/AppEntry.jsx decides when, introSeen.js).
// Each is a window with something of the app in it that really works (../../show): it plays by itself, and from the first touch on it's
// theirs. One may just as well leaf past: nothing waits for anything, nothing is asked.
//
// Here is only the markup and who's awake. The words are in pages.js; everything that moves with the finger is in pager.js, and "<" and
// "3" in cast.js. The first page's show is fetched with this file; the others come one by one while nothing moves, the next ones first.
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { haptic } from "../../../lib/native.js";
import Show from "../../show/Show.jsx";
import { PRETEND, SHOWS, aheadOf } from "../../show/index.js";
import { Back, Go, Heart, InviteCorner, Words } from "../journey/ui.jsx";
import { RubyHeart } from "./glyphs.jsx";
import { DOOR, PAGES } from "./pages.js";
import { holds, makePager } from "./pager.js";
import "./intro.css";

const { me, them } = PRETEND;
const first = aheadOf(PAGES[0].id);
/** (A phone that can't get it in this time starts without: the window waits softly until it's there.) */
const PATIENCE = 1600;
/** How long nothing must have moved before the next picture is put up. */
const CALM = 260;

/** A page's window. `up`: its picture may be there; `here`: it's the page one is on; `mine`: they've touched it. */
const Window = memo(function Window({ n, up, here, mine, onTake, onTried }) {
  const box = useRef(null);
  const { id } = PAGES[n];
  // The first touch makes it theirs and does at once what it's for: this runs before the show's own click. (Never on touchstart: when
  // anything appears between that and the click, iOS lets the click go.) A finger that draws, pulls or holds: as soon as it's clear
  // that it does, and the show gets that press once more, now that it listens.
  useEffect(() => {
    if (mine) return undefined;
    const node = box.current;
    const take = () => flushSync(() => onTake(n));
    let press = null, timer = 0;
    const again = () => {
      const { target, pointerId, pointerType, clientX, clientY } = press;
      press = null;
      clearTimeout(timer);
      take();
      const on = target.isConnected ? target : (document.elementFromPoint(clientX, clientY) ?? node);
      on.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, isPrimary: true, pointerId, pointerType, clientX, clientY }));
    };
    const over = () => ((press = null), clearTimeout(timer));
    const on = {
      click: take,
      pointerdown: (event) => {
        if (!event.isTrusted || !holds(event.target)) return;
        press = event;
        timer = setTimeout(() => press && again(), 160);
      },
      pointermove: (event) => press && Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) > 4 && again(),
      pointerup: over,
      pointercancel: over,
    };
    for (const name in on) node.addEventListener(name, on[name], true);
    return () => {
      clearTimeout(timer);
      for (const name in on) node.removeEventListener(name, on[name], true);
    };
  }, [mine, n, onTake]);
  return (
    <div ref={box} className="in-win" data-mine={mine || undefined}>
      {up && <Show of={id} me={me} them={them} plus="off" live={mine} rest={!here} onTried={() => onTried(n)} />}
    </div>
  );
});

/** What to do in it, and, once they have, what that was. Always one line high. */
const Try = memo(function Try({ id, did }) {
  const show = SHOWS[id];
  return (
    <p className="in-try" data-did={did || undefined}>
      <span key={did ? "did" : "try"}>{did ? show.done(them.name) : show.todo(them.name)}</span>
    </p>
  );
});

/**
 * `pages`: a ref to the engine, for whoever is outside (back from the sign-in; an invite that comes).
 * `onReady`: the sign-in may be put behind the pages now. `onSeen`: they've reached it, or skipped to it.
 * `onDone`: it isn't needed after all.
 */
export default function Intro({ pages, onReady, onSeen, onDone }) {
  const root = useRef(null);
  const pager = useRef(null);
  const [at, setAt] = useState(0);
  const [here, setHere] = useState(-1); // the page that stands, and is awake
  const [word, setWord] = useState("next"); // on the button; it keeps it on its way out
  const [step, setStep] = useState(0); // 1: the first picture is up, 2: the sign-in is behind it, 3: started
  const [up, setUp] = useState(() => new Set()); // the pages whose picture is up
  const [mine, setMine] = useState({});
  const [did, setDid] = useState({});
  useLayoutEffect(() => {
    const onTurn = (n) => {
      setAt(n);
      if (n < DOOR) setWord(n < DOOR - 1 ? "next" : "continue");
    };
    pager.current ??= makePager(root.current, { onTurn, onRest: setHere, onSeen, onDone });
    pages.current = pager.current;
    pager.current.wake();
    return () => {
      pages.current = null;
      pager.current.sleep();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Under the opening: the first picture, the sign-in behind it, and only then it starts.
  useEffect(() => {
    let over = false;
    if (step === 3) return undefined;
    if (step === 2) return void (pager.current.start(), setStep(3));
    if (step === 1) onReady();
    const more = () => !over && (step || setUp(new Set([0])), setStep(step + 1));
    let timer, frame;
    if (step === 0) {
      first.then(more);
      timer = setTimeout(more, PATIENCE);
    } else {
      frame = requestAnimationFrame(() => (timer = setTimeout(more)));
      timer = setTimeout(more, 120); // (no frames come while the app is in the background)
    }
    return () => {
      over = true;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  // Then the others, one at a time: fetched ahead and put up while nothing moves, the one they're on and the next ones first. (Turned
  // to sooner, a window shows its soft shape.)
  const missing = [at, at + 1, at + 2, at - 1, ...PAGES.keys()].find((n) => PAGES[n] && !up.has(n));
  useEffect(() => {
    if (step < 3 || missing === undefined) return undefined;
    let over = false, timer = 0;
    const look = () => {
      if (over) return;
      if (pager.current.quiet(CALM)) setUp((was) => new Set(was).add(missing));
      else timer = setTimeout(look, 90);
    };
    aheadOf(PAGES[missing].id).then(() => !over && (timer = setTimeout(look, up.size === 1 && missing === 1 ? 500 : 120)));
    return () => {
      over = true;
      clearTimeout(timer);
    };
  }, [step, missing]); // eslint-disable-line react-hooks/exhaustive-deps

  const take = useCallback((n) => setMine((was) => (was[n] ? was : { ...was, [n]: true })), []);
  const tried = useCallback((n) => {
    setDid((was) => (was[n] ? was : { ...was, [n]: true }));
    haptic("success");
    pager.current.cheer();
  }, []);
  return (
    <div ref={root} className="intro" data-opening-ready="true" data-opening-wait={step > 1 ? undefined : "true"}>
      <div className="jy-top intro-top">
        <InviteCorner />
        <button type="button" className="jy-skip" disabled={at === DOOR} onClick={() => pager.current.skip()}>
          skip
        </button>
      </div>
      <div className="intro-pages">
        {PAGES.map(({ id, title, how, mark, says }, n) => (
          <section key={id} className="intro-page" data-page={id}>
            <div className="intro-page__picture" aria-hidden="true">
              <div className="intro-scene">
                <Window n={n} up={up.has(n)} here={here === n} mine={Boolean(mine[n])} onTake={take} onTried={tried} />
                <span className="in-heart" data-share={n ? `${n - 1} ${n}` : "0"}>
                  <RubyHeart />
                </span>
              </div>
            </div>
            <div className="intro-page__words">
              <div className="intro-copy">
                <Words title={title} how={how} mark={mark} />
                <p className="sr-only">{says}</p>
                <Try id={id} did={Boolean(did[n])} />
              </div>
            </div>
          </section>
        ))}
      </div>
      <div className="jy-nav intro-nav">
        <Back data-off={at === 0} disabled={at === 0} onClick={() => pager.current.back()} />
        <div className="jy-dots intro-dots" style={{ "--dots": PAGES.length }} role="img" aria-label={at < DOOR ? `page ${at + 1} of ${DOOR}` : "the last page: sign in"}>
          {PAGES.map(({ id }) => (
            <i key={id} />
          ))}
          <i className="jy-dots__pill" />
          <Heart className="intro-dots__heart" />
          <Heart className="intro-dots__full" />
          {PAGES.map(({ id }, n) => (
            <b key={id} data-dot={n} style={{ left: `${n * 16 + (n ? 1 : -5)}px` }} />
          ))}
        </div>
      </div>
      <div className="intro-foot">
        <Go onClick={() => pager.current.next()}>
          <span key={word} className={at ? "intro-go is-new" : "intro-go"}>
            {word}
          </span>
        </Go>
      </div>
      <div className="intro-cast" aria-hidden="true" />
      <div className="intro-flights" aria-hidden="true" />
    </div>
  );
}
