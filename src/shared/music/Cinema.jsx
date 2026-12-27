// The little cinema a song card opens into when YouTube plays (round 4). It slides out from under the card, its screen
// stands up like a page of a pop-up book, a small car rolls in and parks, and only then the film begins: YouTube asks
// that its player is seen whenever it's heard, with nothing over it. When it's done it all goes back the same way.
//
// One clock for all of it (notes/clockwork.js), so it can be turned round at any moment: play while it folds, or fold
// while it opens. The page makes room at once and what stands below is carried down with it, so nothing but
// transforms ever moves.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { clockwork } from "../../shrine/stage/notes/clockwork.js";
import { EASE, still } from "../edit/motion.js";
import { filmNow, onFilm, player } from "./drivers.js";
import { Car, Land, Leader, Lights, Notes, Posts, Sky, Speaker } from "./driveIn.jsx";
import "./cinema.css";

const ALL = 1300; // the whole way, in ms
const SLIDE = 540; // the drawer, and what stands below it
const BACK = 2; // going back is quicker
// The drawer's own curve: soft at both ends, because it's gone along both ways.
const CURVE = [0.42, 0, 0.16, 1];
const DRAWER = `cubic-bezier(${CURVE.join(", ")})`;
/** How far that curve is at `t` (0 to 1), for what a script has to move along with it. */
function along(t) {
  const [x1, y1, x2, y2] = CURVE;
  const at = (a, b, u) => 3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
  let [low, high] = [0, 1];
  for (let i = 0; i < 18; i += 1) {
    const u = (low + high) / 2;
    if (at(x1, x2, u) < t) low = u;
    else high = u;
  }
  return at(y1, y2, (low + high) / 2);
}
const SETTLE = "cubic-bezier(.3, 1.25, .5, 1)";

/** The page glides to `top`, on the drawer's own curve, unless a finger takes it. */
function glideTo(top, ms) {
  const from = window.scrollY;
  const to = Math.max(0, Math.min(top, document.documentElement.scrollHeight - window.innerHeight));
  if (Math.abs(to - from) < 2) return () => {};
  if (still()) return window.scrollTo(0, to), () => {};
  let frame = 0;
  const t0 = performance.now();
  const stop = () => {
    cancelAnimationFrame(frame);
    for (const name of ["touchstart", "wheel"]) window.removeEventListener(name, stop);
  };
  const step = (now) => {
    const t = Math.min(1, Math.max(0, (now - t0) / ms));
    window.scrollTo(0, from + (to - from) * along(t));
    if (t < 1) frame = requestAnimationFrame(step);
    else stop();
  };
  for (const name of ["touchstart", "wheel"]) window.addEventListener(name, stop, { passive: true, once: true });
  frame = requestAnimationFrame(step);
  return stop;
}

/** Everything's whole way, folded (0) to open (`ALL`). */
function tracksOf(box, below, by) {
  const at = (name) => box.querySelector(`.${name}`);
  const wide = box.offsetWidth;
  const slide = (from) => [{ at: 0, ease: DRAWER, transform: `translate3d(0, ${from}px, 0)` }, { at: SLIDE, transform: "translate3d(0, 0, 0)" }];
  return [
    ...below.map((node) => [node, slide(-by)]),
    [at("cinema__in"), slide(-by)],
    [at("drive__land"), [{ at: 60, ease: EASE.go, transform: "translate3d(0, 34px, 0)" }, { at: 640, transform: "translate3d(0, 0, 0)" }]],
    [at("drive__side"), [{ at: 260, ease: SETTLE, transform: "translate3d(0, 78px, 0)" }, { at: 800, transform: "translate3d(0, 0, 0)" }]],
    [at("cinema__board"), [
      { at: 240, ease: "linear", opacity: 0, transform: "perspective(900px) rotateX(84deg)" },
      { at: 300, ease: "cubic-bezier(.3, .8, .4, 1)", opacity: 1, transform: "perspective(900px) rotateX(80deg)" },
      { at: 680, ease: "ease-in-out", opacity: 1, transform: "perspective(900px) rotateX(-7deg)" },
      { at: 860, ease: "ease-in-out", opacity: 1, transform: "perspective(900px) rotateX(2deg)" },
      { at: 980, opacity: 1, transform: "perspective(900px) rotateX(0deg)" },
    ]],
    [at("drive__car"), [{ at: 460, ease: "cubic-bezier(.16, .7, .3, 1)", transform: `translate3d(${-(wide / 2 + 90)}px, 0, 0)` }, { at: 1160, transform: "translate3d(0, 0, 0)" }]],
    // It leans into the stop, and back.
    [at("drive__body"), [{ at: 700, ease: "ease-in-out", transform: "rotate(-1.6deg)" }, { at: 1040, ease: "ease-in-out", transform: "rotate(1.8deg)" }, { at: 1200, ease: "ease-in-out", transform: "rotate(-.6deg)" }, { at: ALL, transform: "rotate(0deg)" }]],
  ];
}

const WORDS = {
  gone: ["this video is gone", "the one who chose the song can put another link in"],
  refused: ["YouTube only plays this one itself", "whoever made it doesn’t let other apps play it"],
  offline: ["YouTube doesn’t answer", "it may be the connection. try again in a moment"],
};

/**
 * `show`: it's wanted (the song is YouTube's now). `place`: whose card this is. `state`: the player's (`phase`, `why`,
 * `way`). `root`: the card's section, which it's part of; what comes after that is carried along. `onFold`: put it away.
 * `other`: what else could play it, in a few words, or null; `onOther`: does.
 */
export default function Cinema({ show, place, state, root, onFold, other = null, onOther }) {
  const box = useRef(null);
  const host = useRef(null);
  const film = useRef(null); // the clock
  const scroll = useRef(null);
  const [up, setUp] = useState(false); // it has its room on the page
  const [open, setOpen] = useState(false); // it stands
  const last = useRef(state);
  if (show) last.current = state;
  const { phase, why, way } = last.current ?? {};
  const latest = useRef({});
  latest.current = { show };

  useLayoutEffect(() => {
    if (show && !up) return void setUp(true);
    if (!up) return undefined;
    const node = box.current;
    const shut = () => {
      film.current?.end();
      film.current = null;
      setOpen(false);
      setUp(false);
    };
    /** All of it in sight, the card at the top if that's all there's room for. */
    const inSight = () => {
      const card = root.current.getBoundingClientRect();
      const [low, high] = [window.innerHeight - tabBar(), topBar()];
      const over = card.bottom - low + 12;
      scroll.current?.();
      if (over > 0) scroll.current = glideTo(window.scrollY + Math.min(over, card.top - high), SLIDE + 60);
      else if (card.top < high) scroll.current = glideTo(window.scrollY + card.top - high, SLIDE + 60);
    };
    if (still()) {
      if (show) {
        delete node.dataset.gone;
        inSight();
        setOpen(true);
        return undefined;
      }
      node.dataset.gone = "";
      const timer = setTimeout(shut, 170);
      return () => clearTimeout(timer);
    }
    const by = node.offsetHeight + parseFloat(getComputedStyle(node).marginTop);
    if (!film.current) {
      if (show && open) return undefined;
      const below = [];
      for (let at = root.current?.nextElementSibling; at; at = at.nextElementSibling) below.push(at);
      film.current = clockwork(tracksOf(node, below, by), ALL);
      if (!show) film.current.seek(ALL);
    }
    const clock = film.current;
    scroll.current?.();
    if (show) {
      inSight();
      clock.go(1).then((there) => {
        if (!there || !latest.current.show) return;
        // It stands: nothing keeps a transform it doesn't need (the player least of all).
        clock.end();
        if (film.current === clock) film.current = null;
        setOpen(true);
      });
      return undefined;
    }
    setOpen(false);
    // The page ends sooner when this is folded: someone at its very end is carried up with it.
    const end = document.documentElement.scrollHeight - by - window.innerHeight;
    if (root.current.nextElementSibling && window.scrollY > end) scroll.current = glideTo(end, clock.now() / BACK);
    clock.go(-BACK).then((there) => {
      if (!there || latest.current.show) return;
      flushSync(() => {
        setOpen(false);
        setUp(false);
      });
      clock.end();
      if (film.current === clock) film.current = null;
    });
    return undefined;
  }, [show, up, root]); // eslint-disable-line react-hooks/exhaustive-deps

  // The page is left (or its tab put away): nothing of it stays, so nothing can play on unseen.
  useLayoutEffect(
    () => () => {
      scroll.current?.();
      film.current?.end();
      film.current = null;
      setOpen(false);
      setUp(false);
    },
    [],
  );

  // The player itself: put in while the screen stands up, told to begin once it stands.
  const [turn, setTurn] = useState(0);
  useEffect(() => onFilm(() => setTurn((n) => n + 1)), []);
  useEffect(() => {
    const now = filmNow();
    if (!up || !show || now?.place !== place) return;
    now.mount(host.current);
    if (open) now.opened();
  }, [up, open, show, place, turn]);

  // Half of it out of sight: it pauses.
  useEffect(() => {
    if (!open || typeof IntersectionObserver === "undefined") return undefined;
    const watch = new IntersectionObserver((seen) => seen.at(-1).intersectionRatio < 0.5 && player.state().place === place && player.pause("away"), {
      threshold: [0, 0.5, 1],
      // (What's behind the app's own bars isn't in sight.)
      rootMargin: `${-Math.round(topBar() - 8)}px 0px ${-Math.round(tabBar())}px 0px`,
    });
    watch.observe(host.current);
    return () => watch.disconnect();
  }, [open, place]);

  if (!up) return null;
  const words = phase === "no" ? (WORDS[why] ?? WORDS.offline) : null;
  return (
    <div ref={box} className="cinema" data-open={open || undefined} data-phase={show ? phase : "over"}>
      <div className="cinema__in">
        <Sky />
        <Lights />
        <Lights odd />
        <Land />
        <span className="drive__pool" aria-hidden="true" />
        <div className="cinema__board">
          <Posts />
          <div className="cinema__screen">
            <div className="cinema__paper" data-on={!words || undefined}>
              {/* (Its hand only goes round while something is on its way.) */}
              <Leader />
            </div>
            {words && (
              <div className="cinema__no" role="status">
                <strong>{words[0]}</strong>
                <small>{words[1]}</small>
                <span>
                  <a className="shrine-pill" data-main="" href={way?.url} target="_blank" rel="noreferrer">
                    open in YouTube
                  </a>
                  {other && (
                    <button type="button" className="shrine-pill" onClick={onOther}>
                      {other}
                    </button>
                  )}
                </span>
              </div>
            )}
            {/* YouTube's own player goes in here, over the empty screen and under nothing. */}
            <div ref={host} className="cinema__player" />
          </div>
        </div>
        <span className="drive__side" aria-hidden="true">
          <Speaker />
          <Notes />
        </span>
        <span className="drive__car" aria-hidden="true">
          <Car />
        </span>
        <button type="button" className="cinema__fold" onClick={onFold} aria-label="Fold the screen away">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M7 14.4 12 9.6l5 4.8" />
          </svg>
        </button>
      </div>
    </div>
  );
}

/** How much of the screen the app's own bars take, top and bottom. */
const tabBar = () => {
  const top = document.querySelector(".app-tabs")?.getBoundingClientRect().top ?? 0;
  return top > 0 ? Math.max(0, window.innerHeight - top) : 0;
};
const topBar = () => (document.querySelector(".app-topbar")?.offsetHeight || 96) + 8;
