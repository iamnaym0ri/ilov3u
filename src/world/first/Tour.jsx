// A look around: five stops on the real pages, one after the other, with the logo's two as guides. They stand on a small card over the
// tab bar and walk along it, always above the section they're in. Nothing is locked: the page behind works as always, another tab
// takes the card along, and whatever opens over it (a sheet, the lock, a page that's pushed) simply lies over it until it's gone.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router";
import { tabOf, tabRoot } from "../../lib/appLinks.js";
import { haptic } from "../../lib/native.js";
import { tabDepth } from "../../shared/AppFrame.jsx";
import { still } from "../../shared/edit/motion.js";
import { goToTab } from "../../shared/glide.js";
import { One } from "./Duo.jsx";
import { STOPS, ending, standAt } from "./stops.js";
import { HEART } from "./things.jsx";
import "./card.css";
import "./tour.css";

const AWAY_FOR = 90_000; // (gone off to do something else for so long: the tour is over, without a word)
const LEAVE = 260;
const MARGIN = 12; // (tour.css)

/** What `look` names, if it can be seen right now: its box on the screen. */
function boxOf(look) {
  const node = look ? [...document.querySelectorAll(look)].find((one) => one.offsetParent !== null || one.getClientRects().length) : null;
  const box = node?.getBoundingClientRect();
  return box && box.width > 8 && box.bottom > 30 && box.top < window.innerHeight - 40 ? { x: box.x, y: box.y, w: box.width, h: box.height } : null;
}

/** They hop over to where they stand next: as many little jumps as it's far. */
function hop(duo, far) {
  if (!duo || still() || !far) return;
  const jumps = Math.min(4, Math.max(1, Math.round(Math.abs(far) / 78)));
  const each = 190;
  duo.querySelectorAll(".fs-one__act").forEach((one, i) => {
    const frames = [];
    for (let n = 0; n < jumps; n += 1) {
      const at = (p) => (n + p) / jumps;
      frames.push(
        { offset: at(0), transform: "scale(1.08, .9)", easing: "ease-out" },
        { offset: at(0.45), transform: `translate3d(0, -.15em, 0) rotate(${Math.sign(far) * 7}deg) scale(.96, 1.05)`, easing: "ease-in" },
      );
    }
    one.animate([...frames, { offset: 1, transform: "none" }], { duration: jumps * each + 60, delay: i * 70, easing: "ease-in-out" });
  });
}

/** Hold here to kiss: the two lean in and kiss, and the phone beats as it does when the real one comes. Nothing is sent. */
function useKiss() {
  const [kiss, setKiss] = useState(null); // null, "lean", "kiss"
  const timers = useRef([]);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  const clear = () => (timers.current.forEach(clearTimeout), (timers.current = []));
  useEffect(() => clear, []);
  const held = useRef(false);
  const beat = useCallback(() => {
    haptic("medium");
    later(() => haptic("light"), 150);
    later(() => (held.current ? beat() : setKiss(null)), 900);
  }, []);
  const start = () => {
    if (kiss) return;
    clear();
    setKiss("lean");
    later(() => (setKiss("kiss"), beat()), 420);
  };
  return {
    kiss,
    reset: useCallback(() => (clear(), (held.current = false), setKiss(null)), []),
    hands: {
      onPointerDown: () => ((held.current = true), start()),
      onPointerUp: () => (held.current = false),
      onPointerCancel: () => (held.current = false),
      onPointerLeave: () => (held.current = false),
      onClick: () => start(), // (VoiceOver and a quick tap: the whole kiss all the same)
    },
  };
}

export default function Tour({ name, more, onEnd }) {
  const navigate = useNavigate();
  const location = useLocation();
  const key = tabOf(location.pathname);
  const atRoot = location.pathname.replace(/\/$/, "") === tabRoot(key);
  const here = STOPS.findIndex((stop) => stop.key === key);
  const [going, setGoing] = useState(0); // (the stop we're on the way to; null: wherever they are)
  const [ended, setEnded] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [aside, setAside] = useState(false);
  const [ring, setRing] = useState(null);
  const [wide, setWide] = useState(() => window.innerWidth);
  const [lift, setLift] = useState(0);
  const card = useRef(null);
  const duo = useRef(null);
  const begun = useRef(false);
  const { kiss, reset, hands } = useKiss();
  const at = going ?? here;
  const stop = STOPS[at] ?? STOPS[0];
  const said = ended ? ending(more) : { title: stop.title, words: stop.words(name) };

  const leave = useCallback((then) => {
    setLeaving(true);
    setTimeout(() => onEnd(then), still() ? 0 : LEAVE);
  }, [onEnd]);

  /** To a section's first screen, from wherever its own stack stands. */
  const go = useCallback((index) => {
    setGoing(index);
    goToTab(STOPS[index].key).then(() => setTimeout(() => setGoing((now) => (now === index ? null : now)), 60));
  }, []);
  // It begins at the shrine; out of the settings, those are put away first.
  useEffect(() => {
    if (begun.current) return;
    const depth = tabDepth();
    if (!atRoot && depth > 0) navigate(-depth);
    else if (!atRoot) navigate(tabRoot(key), { replace: true });
    if (!atRoot) return;
    begun.current = true;
    go(0);
  }, [atRoot]); // eslint-disable-line react-hooks/exhaustive-deps
  // VoiceOver goes to it once, as it comes up; from then on each stop is read out by itself (aria-live).
  useEffect(() => card.current?.querySelector("h2")?.focus({ preventScroll: true }), []);
  // (A section that was left with a page open comes back with it: on the way there with us, it shows its first screen.)
  useEffect(() => {
    if (begun.current && going !== null && here === going && !atRoot) navigate(tabRoot(key), { replace: true });
  }, [going, here, atRoot]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (going === null && here !== STOPS.length - 1) setEnded(false); // (they went on by themselves: it goes along)
  }, [here, going]);
  useEffect(() => reset, [at, ended, reset]);

  // Something lies over it, or they're writing, or on a page that was pushed: it steps back, and after a while it's over.
  useEffect(() => {
    let since = 0;
    const look = () => {
      const box = card.current?.querySelector(".fs-tour__card")?.getBoundingClientRect();
      const top = box && document.elementFromPoint(box.x + box.width / 2, box.y + box.height - 8);
      const over = Boolean(box && top && !card.current.contains(top) && !document.hidden && !aside);
      const writing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? "") || document.activeElement?.isContentEditable;
      const away = (!atRoot && begun.current && going === null) || writing || document.documentElement.classList.contains("edit-sheet-open");
      setAside(Boolean(away));
      since = away || over ? since || performance.now() : 0;
      if (since && performance.now() - since > AWAY_FOR) leave();
    };
    look();
    const timer = setInterval(look, 300);
    return () => clearInterval(timer);
  }, [atRoot, going, aside, leave]);

  // The ring goes around its thing, and along with it when the page scrolls. The card moves up where it would lie on that thing.
  useEffect(() => {
    setRing(null);
    if (ended || aside || going !== null) return undefined;
    let last = "";
    const look = () => {
      const box = boxOf(stop.look);
      const tell = JSON.stringify(box);
      if (tell === last) return;
      last = tell;
      setRing(box);
    };
    const first = setTimeout(look, still() ? 0 : 260);
    const timer = setInterval(look, 300);
    window.addEventListener("scroll", look, { passive: true });
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      window.removeEventListener("scroll", look);
    };
  }, [stop, ended, aside, going]);
  useLayoutEffect(() => {
    const size = () => setWide(window.innerWidth);
    window.addEventListener("resize", size);
    return () => window.removeEventListener("resize", size);
  }, []);
  // (Only the chat's writing row lies so low that the card has to make room.)
  useEffect(() => {
    if (going !== null && !STOPS[going].kiss) return setLift(0);
    if (!stop.kiss || ended) return setLift(0);
    const row = boxOf(".composer");
    const foot = card.current ? window.innerHeight - parseFloat(getComputedStyle(card.current).bottom) : 0;
    if (row) setLift(Math.max(0, Math.round(foot - row.y + 10)));
  }, [stop, ended, going, ring]);

  const stand = standAt(at, { wide, card: wide - 2 * MARGIN });
  const stood = useRef(stand);
  useLayoutEffect(() => {
    hop(duo.current, stand - stood.current);
    stood.current = stand;
  }, [stand]);

  const next = () => {
    haptic("light");
    if (ended) return leave(more ? "list" : null);
    if (at >= STOPS.length - 1) return setEnded(true);
    return go(at + 1);
  };
  // Where they look: at the thing with the ring, at each other for a kiss, at you at the end.
  const eyes = kiss ? "kiss" : ended || !ring ? "you" : ring.y + ring.h / 2 > window.innerHeight * 0.7 ? "down" : "up";
  const look = kiss === "kiss" ? "happy" : ended ? "happy" : "open";
  return createPortal(
    <>
      {ring && !aside && !leaving && (
        <span className="fs-ring" key={`${stop.key}`} style={{ left: ring.x - 9, top: ring.y - 8, width: ring.w + 18, height: ring.h + 16 }} aria-hidden="true">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
            <path d="M22 9C44 1 78 2 91 19c13 19 8 57-10 70-19 13-55 12-70-3C-3 71 0 32 15 15 24 5 47 1 66 5" vectorEffect="non-scaling-stroke" />
          </svg>
        </span>
      )}
      <section ref={card} className="fs-tour" role="dialog" aria-label="a look around" data-aside={aside || undefined} data-leaving={leaving || undefined} inert={aside ? true : undefined} style={{ "--fs-lift": `${-lift}px` }}>
        <span ref={duo} className="fs-tour__duo" data-eyes={eyes} data-kiss={kiss || undefined} style={{ transform: `translate3d(${stand}px, 0, 0)` }} aria-hidden="true">
          <One who="lt" look={look} />
          <One who="three" look={look} />
          <svg className="fs-tour__hearts" viewBox="-40 -60 80 60" focusable="false">
            {[[-16, -18, 1.1], [2, -30, 1.5], [19, -20, 1.1]].map(([x, y, s], i) => (
              <g key={i} style={{ "--fs-i": i }}>
                <path d={HEART} transform={`translate(${x} ${y}) scale(${s})`} />
              </g>
            ))}
          </svg>
        </span>
        <div className="fs-tour__card">
          <div className="fs-tour__words" key={ended ? "end" : stop.key} aria-live="polite">
            <h2 tabIndex={-1}>{said.title}</h2>
            <p>{said.words}</p>
          </div>
          {stop.kiss && !ended && (
            <button type="button" className="fs-tour__kiss" data-kiss={kiss || undefined} onContextMenu={(event) => event.preventDefault()} {...hands}>
              <span>{kiss === "kiss" ? "just like that" : "hold here to kiss"}</span>
            </button>
          )}
          <div className="fs-tour__row">
            <button type="button" className="fs-tour__skip" onClick={() => leave()}>
              {ended ? said.later : "skip"}
            </button>
            <span className="fs-tour__dots" role="img" aria-label={ended ? "the end" : `${at + 1} of ${STOPS.length}`}>
              {!ended && STOPS.map((one, i) => <i key={one.key} data-on={i === at || undefined} />)}
            </span>
            <button type="button" className="fs-tour__next" onClick={next}>
              {ended ? said.go : "next"}
            </button>
          </div>
        </div>
        <svg className="fs-tour__tip" viewBox="0 0 24 11" style={{ transform: `translate3d(${stand - 12}px, 0, 0)` }} data-off={lift > 0 || undefined} aria-hidden="true" focusable="false">
          <path d="M0 0h24c-5 .5-7.500 3-9.700 7-1.200 2.200-3.400 2.200-4.600 0C7.500 3 5 .5 0 0Z" />
        </svg>
      </section>
    </>,
    document.body,
  );
}
