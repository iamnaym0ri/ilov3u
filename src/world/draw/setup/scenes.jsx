// What happens on the little phone in the setup film (Setup.jsx), one scene a step: the card that lands on the lock screen,
// "lock it once and tap allow", our shortcut, the four taps in Apple's Shortcuts app. Everything goes by the phone's own
// width (cqw). Apple's own screens are only hinted at: a few rows in our own drawing, with the words they'll see there.
import { useEffect, useMemo, useState } from "react";
import { prefersLessMotion } from "../../../shared/effects.js";
import { HeartArt } from "../../sketchbook/marks.jsx";
import InkCanvas from "../../sketchbook/InkCanvas.jsx";
import { moveInk } from "../../sketchbook/strokes.js";
import { inkBounds } from "../ink.js";
import "./scenes.css";

/** One that comes and goes softly and can be turned round on the way. It's only there while it's seen; what moves in it stands still as it leaves. */
export function Scene({ here, side = null, className = "", children, ...more }) {
  const [there, setThere] = useState(here);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (here) {
      setThere(true);
      let frame = requestAnimationFrame(() => (frame = requestAnimationFrame(() => setShown(true))));
      return () => cancelAnimationFrame(frame);
    }
    setShown(false);
    const timer = setTimeout(() => setThere(false), 420);
    return () => clearTimeout(timer);
  }, [here]);
  if (!here && !there) return null;
  return (
    <div className={`setup-scene ${className}`} data-here={shown && here ? "" : undefined} data-side={side ?? undefined} inert={!here} {...more}>
      {children}
    </div>
  );
}

const CARD = { w: 1000, h: 400 };
/** A drawing made to fit the card, and the pens for it: thinner, the smaller it had to be. */
function onCard(strokes) {
  const box = inkBounds(strokes);
  const k = Math.min(1, (CARD.w - 120) / box.w, (CARD.h - 60) / box.h);
  const thin = Math.min(1, Math.max(0.45, k * 2));
  return { ink: moveInk(strokes, { k, dx: CARD.w / 2 - (box.x + box.w / 2) * k, dy: CARD.h / 2 - (box.y + box.h / 2) * k }), pens: [2.4 * thin, 1.3 * thin] };
}

/** The card a drawing comes on: glass, and the ink on it. */
export function LockCard({ strokes, name, play = 0, onPlayed, className = "" }) {
  const { ink, pens } = useMemo(() => onCard(strokes), [strokes]);
  return (
    <span className={`lock-card ${className}`} aria-hidden="true">
      <span className="lock-card__who">{name}</span>
      <InkCanvas strokes={ink} h={CARD.h} play={play} most={1900} onPlayed={onPlayed} bold={pens} edge />
    </span>
  );
}

/** "let": the card comes up by itself, and draws itself. Once, then it rests a good while. */
export function Lands({ strokes, name }) {
  const [turn, setTurn] = useState(1);
  const calm = prefersLessMotion();
  useEffect(() => {
    if (calm) return undefined;
    const timer = setInterval(() => setTurn((n) => n + 1), 9000);
    return () => clearInterval(timer);
  }, [calm]);
  const [play, setPlay] = useState(calm ? 0 : -1);
  useEffect(() => {
    if (calm) return undefined;
    setPlay(-1);
    const timer = setTimeout(() => setPlay(turn), 760);
    return () => clearTimeout(timer);
  }, [turn, calm]);
  return <LockCard key={turn} strokes={strokes} name={name} play={play} className="lock-card--comes" />;
}

/** "allow": the side button, the dark glass, the lock screen lights up with the card and iOS's question under it, and a fingertip says yes. `yes`: it was said. */
export function Allow({ strokes, name, yes = false }) {
  return (
    <span className="allow" data-yes={yes ? "" : undefined} aria-hidden="true">
      <span className="allow__stack">
        <LockCard strokes={strokes} name={name} className="allow__card" />
        <span className="allow__ask">
          <span>Allow Live Activities from “ilov3u”?</span>
          <span className="allow__two"><i>Don’t Allow</i><i>Allow</i></span>
          <span className="tip allow__tip" />
        </span>
      </span>
      <span className="allow__heart"><HeartArt /></span>
      <span className="allow__off" />
    </span>
  );
}

/** Our own icon, small: what they look for in Apple's lists. */
const Ours = () => (
  <svg className="short__tile" viewBox="0 0 40 40" aria-hidden="true">
    <rect width="40" height="40" rx="10" fill="#fff6f4" />
    <path d="M17 12 9 20l8 8" fill="none" stroke="#b08ade" strokeWidth="4.400" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M22.500 12h8l-5 6.500c4 0 6 2.200 6 5 0 3.200-2.600 5-5.500 5-2 0-3.500-.6-4.500-1.800" fill="none" stroke="#db2f51" strokeWidth="4.400" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Tip = ({ x, y, late }) => <span className="tip short__tip" style={{ left: `${x}%`, top: `${y}%`, animationDelay: late ? "1.5s" : undefined }} />;

/** "add": our shortcut as Apple shows it: two things, one after the other. */
export const Shortcut = () => (
  <span className="short" aria-hidden="true">
    <span className="short__sheet">
      <Ours />
      <b>ilov3u on my wallpaper</b>
      <span className="short__block">our newest drawing</span>
      <i className="short__thread" />
      <span className="short__block">my wallpaper</span>
      <span className="short__add">Add Shortcut</span>
      <Tip x={50} y={89} />
    </span>
  </span>
);

/** "start": the four taps, one picture each. `old`: with iOS 26, where only opening an app can start it. */
export const taps = (old) => [
  { words: <>tap <b>Automation</b>, then <b>+</b></>, said: "tap Automation, then the add button" },
  old ? { words: <>choose <b>App</b>, then <b>ilov3u</b>, “Is Opened”</>, said: "choose App, then ilov3u, Is Opened" } : { words: <>choose <b>Notification</b>, then <b>ilov3u</b></>, said: "choose Notification, then ilov3u" },
  { words: <>tick <b>Run Immediately</b>, then <b>Next</b></>, said: "tick Run Immediately, then Next" },
  { words: <>pick <b>ilov3u on my wallpaper</b></>, said: "pick ilov3u on my wallpaper" },
];
const Line = ({ children, on = false, tile = false, tick = false, w = 46 }) => (
  <span className="short__line" data-on={on ? "" : undefined}>
    {tile && <Ours />}
    {children ? <b>{children}</b> : <i style={{ width: `${w}%` }} />}
    {tick && <svg viewBox="0 0 24 24"><path d="M5 12.500 10 17.500 19.500 7" /></svg>}
  </span>
);
export function Taps({ at, old }) {
  return (
    <span className="short" aria-hidden="true">
      <Scene here={at === 0} className="short__page">
        <span className="short__bar"><b>Automation</b><em>+</em></span>
        <Line w={52} /><Line w={38} />
        <span className="short__tabs"><i /><b>Automation</b><i /></span>
        <Tip x={50} y={93} /><Tip x={87} y={12} late />
      </Scene>
      <Scene here={at === 1} className="short__page">
        <span className="short__bar"><b>New Automation</b></span>
        <Line w={44} /><Line on>{old ? "App" : "Notification"}</Line><Line w={56} />
        <span className="short__gap" />
        <Line tile tick on>ilov3u</Line>
        {old && <Line tick>Is Opened</Line>}
        <Tip x={40} y={34} /><Tip x={36} y={old ? 65 : 65} late />
      </Scene>
      <Scene here={at === 2} className="short__page">
        <span className="short__bar"><b>When</b><u>Next</u></span>
        <Line tile>ilov3u</Line>
        <span className="short__gap" />
        <Line w={64} /><Line on tick>Run Immediately</Line>
        <Tip x={46} y={56} /><Tip x={84} y={12} late />
      </Scene>
      <Scene here={at === 3} className="short__page">
        <span className="short__bar"><b>My Shortcuts</b></span>
        <span className="short__two"><span className="short__one"><i /></span><span className="short__one" data-on=""><Ours /><b>ilov3u on my wallpaper</b></span><span className="short__one"><i /></span><span className="short__one"><i /></span></span>
        <Tip x={74} y={34} />
      </Scene>
    </span>
  );
}
