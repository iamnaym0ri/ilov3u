// A look around: seven chapters (stops.js), each on its real page, with the logo's two as guides. They stand on a small card over the
// tab bar and say one line; "try it" opens a window with the real thing in it (TryOut.jsx), and "go on" is always there beside it.
// After two it offers to stop: the rest waits for another day, and goes on where they were (kept.js, `chapters`).
// Nothing is locked: the page behind works as always, another tab takes the card along, and whatever opens over it (a sheet, the lock,
// a page that's pushed) simply lies over it until it's gone.
import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router";
import { useCard, usePartnerCard } from "../../lib/account.js";
import { tabOf, tabRoot } from "../../lib/appLinks.js";
import { haptic } from "../../lib/native.js";
import { PLUS_ON } from "../../../shared/limits.js";
import { tabDepth } from "../../shared/AppFrame.jsx";
import { still } from "../../shared/edit/motion.js";
import { gliding, goToTab } from "../../shared/glide.js";
import { party } from "../../shared/party.js";
import { askPet } from "../pet/usePet.js";
import { openPaywall } from "../plus/open.js";
import { usePlus } from "../plus/usePlus.js";
import { aheadOf } from "../show/index.js";
import { One } from "./Duo.jsx";
import { keep, keptNow } from "./kept.js";
import { CHAPTERS, IN_ONE_GO, TABS, chapterIn, ending, nextChapter, pauseWords, sawChapter, standAt, walkAt } from "./stops.js";
import { HEART } from "./things.jsx";
import "./card.css";
import "./tour.css";

const loadTryOut = () => import("./TryOut.jsx");
const TryOut = lazy(loadTryOut);
const PlusEnd = PLUS_ON ? lazy(() => import("./PlusEnd.jsx")) : null;

const AWAY_FOR = 90_000; // (gone off to do something else for so long: the tour is over, without a word)
const LEAVE = 260;
const MARGIN = 12; // (tour.css)

/** What `look` names, if it can be seen right now above `floor`: its box on the screen. */
function boxOf(look, floor = window.innerHeight - 40) {
  const node = look ? [...document.querySelectorAll(look)].find((one) => one.offsetParent !== null || one.getClientRects().length) : null;
  const box = node?.getBoundingClientRect();
  return box && box.width > 8 && box.bottom > 30 && box.top + Math.min(box.height, 60) / 2 < floor ? { x: box.x, y: box.y, w: box.width, h: box.bottom > floor + 34 ? floor + 94 - box.y : box.height } : null;
}
/** The same place: what beats or breathes by a few pixels stands all the same. */
const same = (a, b) => a === b || Boolean(a && b && ["x", "y", "w", "h"].every((side) => Math.abs(a[side] - b[side]) < 7));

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

/** "off" while there's no plus at all, else "free" or "paid". */
function usePlusSide() {
  const plus = usePlus({ enabled: PLUS_ON });
  return !PLUS_ON ? "off" : plus.data?.on || plus.unknown ? "paid" : "free";
}

export default function Tour({ name, more, onEnd }) {
  const navigate = useNavigate();
  const location = useLocation();
  const tab = tabOf(location.pathname);
  const atRoot = location.pathname.replace(/\/$/, "") === tabRoot(tab);
  const mine = useCard()?.picture;
  const theirs = usePartnerCard().data?.picture;
  const plus = usePlusSide();
  // (What they've seen: on from there. Everything: the whole round once more.)
  const [seen, setSeen] = useState(() => (nextChapter(keptNow().chapters) === null ? [] : sawChapter(keptNow().chapters, null)));
  const [at, setAt] = useState(() => nextChapter(keptNow().chapters) ?? 0);
  const [going, setGoing] = useState(true); // on the way to `at`
  const [mode, setMode] = useState("chapter"); // or "pause", or "end"
  const [trying, setTrying] = useState(false);
  const [glad, setGlad] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [aside, setAside] = useState(false);
  const [ring, setRing] = useState(null);
  const [wide, setWide] = useState(() => window.innerWidth);
  const [lift, setLift] = useState(0);
  const [rise, setRise] = useState(0);
  const root = useRef(null);
  const duo = useRef(null);
  const begun = useRef(false);
  const toTitle = useRef(true);
  const count = useRef(0); // how many in this sitting
  const chapter = CHAPTERS[at];
  const then = nextChapter(seen, at); // (at the pause: what comes next)
  const said = mode === "end" ? ending(more, plus) : mode === "pause" ? pauseWords(then === null ? "" : CHAPTERS[then].title, more) : { title: chapter.title, words: chapter.words(name) };

  const leave = useCallback((what) => {
    setLeaving(true);
    setTimeout(() => onEnd(what), still() ? 0 : LEAVE);
  }, [onEnd]);

  /** To a chapter: its section's first screen, from wherever that one stands. */
  const go = useCallback((index) => {
    setMode("chapter");
    setAt(index);
    setGoing(true);
    goToTab(CHAPTERS[index].tab).then(() => setTimeout(() => setGoing(false), 60));
  }, []);
  // It begins where they were; out of the settings, those are put away first.
  useEffect(() => {
    if (begun.current) return;
    const depth = tabDepth();
    if (!atRoot && depth > 0) navigate(-depth);
    else if (!atRoot) navigate(tabRoot(tab), { replace: true });
    if (!atRoot) return;
    begun.current = true;
    go(at);
  }, [atRoot]); // eslint-disable-line react-hooks/exhaustive-deps
  // VoiceOver goes to its title as it comes up, again with each "go on", and out of the window (never when they went to another section by themselves).
  useEffect(() => {
    if (!toTitle.current) return;
    toTitle.current = false;
    root.current?.querySelector(".fs-tour__words h2")?.focus({ preventScroll: true });
  }, [at, mode, trying]);
  // (A section that was left with a page open comes back with it: on the way there with us, it shows its first screen.)
  useEffect(() => {
    if (begun.current && going && tab === chapter.tab && !atRoot) navigate(tabRoot(tab), { replace: true });
  }, [going, tab, atRoot]); // eslint-disable-line react-hooks/exhaustive-deps
  // They went to another section by themselves: the card goes along.
  useEffect(() => {
    if (going || !begun.current || tab === chapter.tab || !TABS.includes(tab)) return;
    setMode("chapter");
    setAt(chapterIn(tab, seen));
  }, [tab, going]); // eslint-disable-line react-hooks/exhaustive-deps

  // Something lies over it, or they're writing, or on a page that was pushed: it steps back, and after a while it's over.
  useEffect(() => {
    if (trying) return undefined;
    let since = 0;
    const look = () => {
      const box = root.current?.querySelector(".fs-tour__card")?.getBoundingClientRect();
      const top = box && document.elementFromPoint(box.x + box.width / 2, box.y + box.height - 8);
      const over = Boolean(box && top && !root.current.contains(top) && !document.hidden && !aside);
      const writing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? "") || document.activeElement?.isContentEditable;
      const away = (!atRoot && begun.current && !going) || writing || document.documentElement.classList.contains("edit-sheet-open");
      setAside(Boolean(away));
      since = away || over ? since || performance.now() : 0;
      if (since && performance.now() - since > AWAY_FOR) leave();
    };
    const first = setTimeout(look, 60); // (the window just shut may still be letting go of the page)
    const timer = setInterval(look, 300);
    return () => (clearTimeout(first), clearInterval(timer));
  }, [atRoot, going, aside, leave, trying]);

  // Three chapters lie on one page: it's moved along to the thing they speak of, slowly, and only when they go on.
  const floor = () => (root.current?.querySelector(".fs-tour__card")?.getBoundingClientRect().top ?? window.innerHeight) - 54;
  useEffect(() => {
    if (going || mode !== "chapter" || chapter.tab !== "me") return undefined;
    let sent = window.scrollY;
    let tries = 0;
    let timer = 0;
    // (What lies on the page comes in bit by bit: for a few seconds it's looked for again. A finger on the page has the last word.)
    const bring = () => {
      const node = chapter.bring && document.querySelector(chapter.look);
      const box = node?.getBoundingClientRect();
      const head = 64 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--app-safe-top")) || 20);
      const space = floor() - head;
      const to = Math.max(0, box ? window.scrollY + box.top - head - Math.max(14, (space - box.height) / 2) : 0);
      if ((box || !chapter.bring) && Math.abs(to - sent) > 24) window.scrollTo({ top: (sent = to), behavior: still() ? "auto" : "smooth" });
      if (chapter.bring && (tries += 1) < 12) timer = setTimeout(bring, 300);
    };
    timer = setTimeout(bring, 40);
    const stop = (event) => !root.current?.contains(event.target) && clearTimeout(timer);
    window.addEventListener("touchstart", stop, { passive: true });
    return () => (clearTimeout(timer), window.removeEventListener("touchstart", stop));
  }, [at, going, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  // The ring goes around its thing once that stands still. The card moves up where it would lie on that thing.
  useEffect(() => {
    setRing(null);
    if (mode !== "chapter" || aside || going || trying) return undefined;
    let last = null;
    let shown = null;
    const look = () => {
      const box = boxOf(chapter.look, chapter.key === "chat" ? undefined : floor());
      const stands = same(box, last);
      last = box;
      if (same(box, shown)) return;
      if (!stands) return void (shown && ((shown = null), setRing(null))); // (it moves: gone until it stands again)
      shown = box;
      setRing(box);
    };
    const first = setTimeout(look, still() ? 0 : 160);
    const timer = setInterval(look, 140);
    return () => (clearTimeout(first), clearInterval(timer));
  }, [chapter, mode, aside, going, trying]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const size = () => setWide(window.innerWidth);
    window.addEventListener("resize", size);
    return () => window.removeEventListener("resize", size);
  }, []);
  // (Only the chat's writing row lies so low that the card has to make room.)
  useEffect(() => {
    if (chapter.key !== "chat" || mode === "end" || trying) return setLift(0);
    if (going) return undefined;
    const row = boxOf(".composer");
    const foot = root.current ? window.innerHeight - parseFloat(getComputedStyle(root.current).bottom) : 0;
    if (row) setLift(Math.max(0, Math.round(foot - row.y + 10)));
    return undefined;
  }, [chapter, mode, going, ring, trying]);

  // What can be tried is fetched while they read, never while a section changes: then the window opens at once.
  useEffect(() => {
    if (going || mode !== "chapter") return undefined;
    const timer = setInterval(() => {
      if (gliding() || document.hidden) return;
      clearInterval(timer);
      loadTryOut().catch(() => {});
      chapter.shows.forEach(aheadOf);
    }, 700);
    return () => clearInterval(timer);
  }, [chapter, going, mode]);

  // The two stand on the card itself, at its top, and walk along the dots there from one chapter to the next: nothing of the page is
  // under them. The card's little tip points at the section.
  const card = wide - 2 * MARGIN;
  const tip = standAt(TABS.indexOf(chapter.tab), { wide, card });
  const stand = mode === "chapter" ? walkAt(at, card) : mode === "pause" ? walkAt(at + 0.5, card) : walkAt(CHAPTERS.length - 1, card);
  const stood = useRef(stand);
  useLayoutEffect(() => {
    hop(duo.current, stand - stood.current);
    stood.current = stand;
  }, [stand]);

  const end = () => {
    setMode("end");
    haptic("success");
    setTimeout(() => {
      party({ from: duo.current, size: "big" });
      askPet("cheer", { x: window.innerWidth / 2 });
    }, 320);
  };
  /** On: this one is seen. The next one, or the question whether to stop here, or the end. */
  const next = () => {
    haptic("light");
    setTrying(false);
    setGlad(false);
    toTitle.current = true;
    if (mode === "end" && said.even) return openPaywall("settings"), leave(null);
    if (mode === "end") return leave(more ? "list" : null);
    if (mode === "pause") return go(then);
    const list = sawChapter(seen, chapter.key);
    setSeen(list);
    keep({ chapters: sawChapter(keptNow().chapters ?? [], chapter.key) });
    count.current += 1;
    const to = nextChapter(list, at);
    if (to === null) return end();
    if (count.current === IN_ONE_GO && CHAPTERS.length - list.length > 1) return setMode("pause");
    return go(to);
  };
  const tried = () => {
    setGlad(true);
    hop(duo.current, 1);
    if (chapter.key === "pet") askPet("cheer", { x: window.innerWidth / 2 });
  };

  // Where they look: at the thing with the ring, down into the window, at you at the end.
  const eyes = trying ? "down" : mode !== "chapter" || !ring ? "you" : ring.y + ring.h / 2 > window.innerHeight * 0.7 ? "down" : "up";
  const look = glad || mode === "end" ? "happy" : "open";
  return createPortal(
    <>
      {ring && !aside && !leaving && (
        <span className="fs-ring" key={chapter.key} style={{ left: ring.x - 5, top: ring.y - 7, width: ring.w + 10, height: ring.h + 14 }} aria-hidden="true">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
            {/* (Around a whole card it follows the edge, so it never runs through the words in it.) */}
            <path d={ring.w > 220 ? "M9 2.500C36 .5 68 1 93 2.500c5 .4 6 5 6 47 0 41-1 47.500-6 48.500-26 1.500-60 1.500-86 0C2 97 1 91 1 50 1 9 2 3.500 8 2 26 .2 48 1.500 64 .8" : "M22 9C44 1 78 2 91 19c13 19 8 57-10 70-19 13-55 12-70-3C-3 71 0 32 15 15 24 5 47 1 66 5"} vectorEffect="non-scaling-stroke" />
          </svg>
        </span>
      )}
      <section ref={root} className="fs-tour" role="dialog" aria-label="a look around" data-aside={aside || undefined} data-leaving={leaving || undefined} data-trying={trying || undefined} data-mode={mode} inert={aside ? true : undefined} style={{ "--fs-lift": `${-lift}px` }}>
        {trying && (
          <Suspense fallback={null}>
            <TryOut chapter={chapter} name={name} me={{ name: "you", picture: mine }} them={{ name, picture: theirs }} plus={plus} last={nextChapter(sawChapter(seen, chapter.key), at) === null} onTall={(tall) => setRise(Math.max(0, tall - (root.current?.offsetHeight ?? 0)))} onTried={tried} onNext={next} onShut={() => ((toTitle.current = true), setTrying(false), setGlad(false))} />
          </Suspense>
        )}
        <span ref={duo} className="fs-tour__duo" data-eyes={eyes} data-kiss={mode === "end" ? "kiss" : undefined} style={{ transform: trying ? `translate3d(${card - 82}px, ${-rise}px, 0) scale(.92)` : `translate3d(${stand}px, 0, 0)` }} aria-hidden="true">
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
        <div className="fs-tour__card" inert={trying ? true : undefined}>
          <span className="tr-dots" role="img" aria-label={mode === "end" ? "the end" : `chapter ${at + 1} of ${CHAPTERS.length}`}>
            {CHAPTERS.map((one, i) => <i key={one.key} data-on={(i === at && mode === "chapter") || undefined} data-seen={seen.includes(one.key) || undefined} />)}
          </span>
          <div className="fs-tour__words" key={mode === "chapter" ? chapter.key : mode}>
            <h2 tabIndex={-1}>{said.title}</h2>
            <p>{said.words}</p>
            {mode === "end" && PlusEnd && plus !== "off" && (
              <Suspense fallback={null}>
                <PlusEnd plus={plus} name={name} />
              </Suspense>
            )}
          </div>
          <div className="tr-row" data-even={said.even || undefined}>
            <button type="button" className="fs-tour__skip" onClick={() => leave(said.even && more ? "list" : undefined)}>
              {mode === "chapter" ? "skip" : said.later}
            </button>
            {mode === "chapter" && (
              <button type="button" className="tr-row__on" onClick={next}>
                go on
              </button>
            )}
            <button type="button" className="fs-tour__next" onClick={mode === "chapter" ? () => (haptic("light"), setRise(0), setTrying(true)) : next}>
              {mode === "chapter" ? "try it" : said.go}
            </button>
          </div>
        </div>
        <svg className="fs-tour__tip" viewBox="0 0 24 11" style={{ transform: `translate3d(${tip - 12}px, 0, 0)` }} data-off={lift > 0 || trying || mode === "end" || undefined} aria-hidden="true" focusable="false">
          <path d="M0 0h24c-5 .5-7.500 3-9.700 7-1.200 2.200-3.400 2.200-4.600 0C7.500 3 5 .5 0 0Z" />
        </svg>
      </section>
    </>,
    document.body,
  );
}
