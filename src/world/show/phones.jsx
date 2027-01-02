// What the shows with phones in them share (Widgets, Signals): a phone, their lock screen with what lands on it, and the little star on
// what belongs to plus (only behind PLUS_ON). Everything is drawn; nothing here knows who somebody is beyond a name and a picture.
import { memo, useEffect, useRef, useState } from "react";
import { smallLtSvg, smallThreeSvg } from "../../shared/logo/art.js";
import { tapWords } from "../../../shared/taps.js";
import { SignalGlyph, colourOf } from "../chat/signalArt.jsx";
import { Clock } from "../draw/PhoneScreen.jsx";
import { useAwake, Face } from "./stage.jsx";
import "../plus/mark.css";
import "./phones.css";

const LOGO = { __html: smallLtSvg() }, THREE = { __html: smallThreeSvg() };
/** The app's icon, tiny. */
export const AppIcon = () => (
  <span className="in-icon" aria-hidden="true">
    <i dangerouslySetInnerHTML={LOGO} />
    <i dangerouslySetInnerHTML={THREE} />
  </span>
);

/** The mark of a plus thing (plus/gate.jsx `PlusMark`, without its questions). */
export const Star = ({ on }) =>
  on ? (
    <span className="pl-mark in-star" aria-hidden="true">
      <svg viewBox="0 0 16 16">
        <path d="M8 1.4C8.7 5.6 10.4 7.3 14.6 8 10.4 8.7 8.7 10.4 8 14.6 7.3 10.4 5.6 8.7 1.4 8 5.6 7.3 7.3 5.6 8 1.4Z" />
      </svg>
    </span>
  ) : null;
/** The signals that are free for good (owner/FREE-AND-PLUS.md; shared/limits.js says the same). */
export const FREE_SIGNALS = ["thinking", "hug", "night", "eat"];

/** A phone: its edge, and the screen in it. */
export const Phone = ({ className = "", children }) => (
  <div className={`in-phone ${className}`.trim()}>
    <span className="in-phone__glass">{children}</span>
    <i className="in-phone__island" />
  </div>
);

/** An evening where they are: hills, a house with a light on, a few stars. */
const Evening = memo(() => (
  <svg className="in-evening" viewBox="0 0 220 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="in-eve" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a3b70" /><stop offset=".42" stopColor="#7c6a9f" /><stop offset=".72" stopColor="#e0a19c" /></linearGradient>
    </defs>
    <path d="M0 0H220V300H0Z" fill="url(#in-eve)" />
    <g fill="#fff4d6"><circle cx="24" cy="30" r="1.1" /><circle cx="58" cy="14" r=".8" /><circle cx="171" cy="22" r="1" /><circle cx="203" cy="49" r="1.2" /><circle cx="36" cy="78" r=".8" /><circle cx="188" cy="92" r=".8" /></g>
    <path d="M0 176Q52 142 104 168T220 150V300H0Z" fill="#6b5a8e" />
    <path d="M0 214Q70 176 132 206T220 200V300H0Z" fill="#493f70" />
  </svg>
));

/**
 * Their lock screen. `news`: what's on it, the newest first: { id, tap, from }, a signal as shared/taps.js has it. It's asleep until
 * something lands, and falls asleep again after a while. `to`: a ref to where a flying one lands.
 */
export function LockScreen({ me, news, to, slim = false }) {
  const awake = useAwake();
  const [lit, setLit] = useState(false);
  const last = news[0]?.id;
  useEffect(() => {
    if (!last || !awake) return undefined;
    setLit(true);
    const sleeps = setTimeout(() => setLit(false), 5200);
    return () => clearTimeout(sleeps);
  }, [last, awake]);
  return (
    <span className="in-lock" data-lit={lit || undefined} data-slim={slim || undefined}>
      <Evening />
      <Clock />
      <span ref={to} className="in-lock__lands" />
      <span className="in-lock__news">
        {news.slice(0, 2).map(({ id, tap }, n) => (
          <Banner key={id} tap={tap} me={me} under={n} />
        ))}
      </span>
      <i className="in-lock__dark" />
    </span>
  );
}

/** A notification, in the words the phone really uses. */
export function Banner({ tap, me, under = 0 }) {
  const { title, note } = tapWords(tap, me.name);
  // (The signal's own picture stands for the emoji the iPhone writes.)
  const words = title.replace(tap.emoji, "").trim();
  return (
    <span className="in-ban" data-under={under || undefined} style={{ "--sig": colourOf(tap) }}>
      <span className="in-ban__who">
        <Face who={me} />
        <AppIcon />
      </span>
      <span className="in-ban__words">
        <b>
          <i>{words}</i>
          <span className="in-ban__sign"><SignalGlyph tap={tap} size={15} /></span>
        </b>
        <small>{note}</small>
      </span>
      <em>now</em>
    </span>
  );
}

/**
 * Something small goes from one place of the show to another in a soft arc, and bursts where it lands. `send(node, from, to)`: `from` and
 * `to` are elements; resolves when it's there. Everything by the Web Animations API on transform and opacity, and gone again after.
 */
export function useFlight(root) {
  const layer = useRef(null);
  const send = (draw, from, to, { ms = 620, high = 34 } = {}) => {
    const box = root.current?.getBoundingClientRect(), a = from?.getBoundingClientRect(), b = to?.getBoundingClientRect();
    if (!box || !a || !b || !layer.current) return Promise.resolve();
    const k = box.width / root.current.offsetWidth || 1; // (the intro draws the whole show smaller on a small phone)
    const at = (r) => [(r.left + r.width / 2 - box.left) / k, (r.top + r.height / 2 - box.top) / k];
    const [x0, y0] = at(a), [x1, y1] = at(b);
    const across = document.createElement("i"), up = document.createElement("i");
    across.className = "in-flies";
    up.append(draw.cloneNode(true));
    across.append(up);
    layer.current.append(across);
    const way = { duration: ms, fill: "both" };
    up.animate([{ transform: "scale(.7)", easing: "cubic-bezier(.3, 0, .4, 1)" }, { transform: `translateY(${-high}px) scale(1.5)`, offset: 0.45, easing: "cubic-bezier(.5, 0, .7, .6)" }, { transform: "scale(1)" }], way);
    return across.animate([{ transform: `translate(${x0}px, ${y0}px)` }, { transform: `translate(${x1}px, ${y1}px)` }], { ...way, easing: "cubic-bezier(.5, .05, .45, 1)" }).finished
      .then(() => {
        for (let i = 0; i < 7; i++) {
          const bit = document.createElement("i"), turn = (i / 7) * 360 + 12;
          bit.className = "in-flies in-flies--bit";
          bit.append(draw.cloneNode(true));
          layer.current?.append(bit);
          bit.animate([{ opacity: 1, transform: `translate(${x1}px, ${y1}px) rotate(${turn}deg) translateY(-6px) rotate(${-turn}deg) scale(.25)` }, { opacity: 0, transform: `translate(${x1}px, ${y1}px) rotate(${turn}deg) translateY(-${30 + (i % 3) * 7}px) rotate(${-turn}deg) scale(.62)` }], { duration: 620, easing: "cubic-bezier(.2, .7, .3, 1)", fill: "both" }).finished.then(() => bit.remove(), () => bit.remove());
        }
        across.remove();
      })
      .catch(() => across.remove());
  };
  return [<span key="flies" ref={layer} className="in-flight" aria-hidden="true" />, send];
}
