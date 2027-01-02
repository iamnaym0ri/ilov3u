// How it is with a pet, told on five small cards: on each its own animal plays a little picture (films.js), and one line says it. Seen
// when it moves in (AdoptSheet.jsx, HelloSheet.jsx), and any time later in its sheet.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { still } from "../../../shared/edit/motion.js";
import PetStage from "../PetStage.jsx";
import { FILMS, FILM_KEYS, strokes } from "./films.js";
import { BedPicture } from "./Nook.jsx";
import "./home.css";

/** What they say. Only what the app really does. */
export const HOW_WORDS = Object.freeze({
  one: (name) => `it’s one pet, for both of you. there’s only one ${name}`,
  loves: (name) => `${name} loves whoever looks after it most, and stays near them`,
  comes: (name) => `double tap anywhere and ${name} comes, as fast as it feels`,
  melts: (name) => `stroke ${name}, and ${name} melts`,
  leaves: (name) => `forgotten for days, ${name} gets sad and weak, and goes looking for you. it always comes home when you both call`,
});

const INK = "#46152a", SLEEVE = { mine: ["#e0475b", "#a92a43", "#ff9aa5"], theirs: ["#b9a1ea", "#8569c2", "#e6dbff"] };
/** A hand with a finger out, the finger's tip at 20 5. Whose it is, its sleeve says. */
const Hand = ({ who }) => {
  const [c, deep, light] = SLEEVE[who];
  return (
    <svg viewBox="0 0 56 82" width="56" height="82" aria-hidden="true" focusable="false">
      <path d="M14.500 35V10a5.500 5.500 0 0 1 11 0v15.500c.6-3.500 8.300-3.600 8.800.3.9-2.800 7.600-2.400 8 1.200 1-1.900 6.300-1.300 6.300 2.700V41c0 7.500-4 11.500-6.100 14v8H20.500v-7.500C15.500 50 9.500 44 5.800 37.200 3.900 33 8.400 30.400 11.200 33.300Z" fill="#fff6ea" stroke={INK} strokeWidth="2.400" strokeLinejoin="round" />
      <path d="M25.500 26v9M34.300 27v8M42.300 29v6.500" fill="none" stroke={INK} strokeWidth="1.800" strokeLinecap="round" opacity=".8" />
      <path d="M17.600 11.500a2.700 2.700 0 0 1 4.600-1.900" fill="none" stroke="#f3cdbd" strokeWidth="1.800" strokeLinecap="round" />
      <path d="M22 56.500c6 1.600 13 1.600 19 0" fill="none" stroke="#f3cdbd" strokeWidth="2" strokeLinecap="round" />
      <path d="M17 60.500h29.500c1.500 0 2.500 1 2.500 2.500V150H14.500V63c0-1.500 1-2.500 2.500-2.500Z" fill={c} stroke={INK} strokeWidth="2.400" strokeLinejoin="round" />
      <path d="M15.800 68.500h32M21 72v76M28 72v76M35 72v76M42 72v76" fill="none" stroke={deep} strokeWidth="1.700" strokeLinecap="round" />
      <path d="M18.500 64.300h19" fill="none" stroke={light} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};
const HEART = `<svg viewBox="0 0 24 23" width="18" height="17"><path d="M12 20.500S3 14.700 3 8.600A4.900 4.900 0 0 1 12 6.200a4.900 4.900 0 0 1 9 2.400c0 6.100-9 11.900-9 11.900Z" stroke="${INK}" stroke-width="1.700"/></svg>`;

/** Two phones side by side, seen from the front: their screens, 112 by 138. */
const screen = (x) => `M${x + 15} 7h82a15 15 0 0 1 15 15V130a15 15 0 0 1-15 15H${x + 15}a15 15 0 0 1-15-15V22a15 15 0 0 1 15-15Z`;
const SCREENS = [24, 164].map(screen).join("");
const Phone = ({ x, says }) => (
  <g>
    <path d={screen(x)} fill="none" stroke={INK} strokeWidth="9.500" />
    <path d={screen(x)} fill="none" stroke="#7c4560" strokeWidth="5" />
    <path d={`M${x + 20} 5.600h40`} stroke="#fff" strokeWidth="1.300" strokeLinecap="round" opacity=".4" />
    <rect x={x + 44} y="13" width="24" height="6.500" rx="3.200" fill={INK} />
    <text x={x + 56} y="38" textAnchor="middle" className="ph-film__who">{says}</text>
  </g>
);
const Page = () => (
  <svg className="ph-film__page" viewBox="0 0 300 150" width="300" height="150" aria-hidden="true" focusable="false">
    <rect x="34" y="12" width="118" height="26" rx="13" fill="var(--ph-wall-two)" />
    <rect x="150" y="46" width="116" height="26" rx="13" fill="var(--ph-dots)" />
    <path d="M48 25h70M166 59h62" stroke="var(--ph-seam)" strokeWidth="4.500" strokeLinecap="round" opacity=".5" />
  </svg>
);

/** One of them: 300 by 150. */
function Film({ which, breed, name, collar, bed, partner }) {
  const box = useRef(null), props = useRef(null), life = useRef(null);
  const ends = useRef([]);
  // What a picture moves, besides its animal.
  const moves = useMemo(() => {
    const node = (key) => box.current?.querySelector(`[data-ph="${key}"]`);
    const self = {
      hand(who, x, y, ms) {
        const el = node(who);
        if (!el) return;
        el.style.transition = ms ? `transform ${ms}ms cubic-bezier(.3, .8, .3, 1), opacity 160ms linear` : "none";
        el.style.transform = `translate3d(${(x - 20).toFixed(1)}px, ${(y - 5).toFixed(1)}px, 0)`;
        el.style.opacity = 1;
      },
      away(who) {
        const el = node(who);
        if (!el) return;
        el.style.transition = "transform 420ms cubic-bezier(.5, 0, .75, 0), opacity 160ms 240ms linear";
        el.style.transform = `translate3d(${who === "mine" ? 20 : 226}px, ${which === "melts" ? -70 : 160}px, 0)`;
        el.style.opacity = 0;
      },
      tap(who) {
        const el = node(who);
        if (!el || still()) return;
        el.firstElementChild.animate([{ transform: "none" }, { transform: "translate3d(0, 4px, 0) scale(.93)" }, { transform: "none" }], { duration: 190, easing: "ease-out" });
        const ring = document.createElement("i");
        ring.className = "ph-ring";
        ring.addEventListener("animationend", () => ring.remove());
        el.prepend(ring);
      },
      heart(x, y) {
        if (still() || !box.current) return;
        const one = document.createElement("i");
        one.className = "pt-heart ph-heart";
        one.innerHTML = HEART;
        one.style.cssText = `left:${x - 9}px;top:${y - 8}px`;
        one.addEventListener("animationend", () => one.remove());
        box.current.append(one);
      },
      show(key, on) {
        const el = node(key);
        if (el) el.style.opacity = on ? 1 : 0;
      },
      strokes: () => ends.current.push(strokes(life.current.life(), self)),
    };
    return self;
  }, [which]);
  props.current = moves;
  useEffect(() => () => ends.current.forEach((end) => end()), []);
  const scale = which === "one" ? 0.74 : 0.8;
  return (
    <div ref={box} className="ph-film" data-film={which} aria-hidden="true">
      <i className="ph-paper" />
      <i className="ph-floor" />
      <i className="ph-board" />
      {which === "leaves" && <BedPicture bed={bed} name={name} half={null} warm={false} mess scale={0.78} className="ph-film__bed" />}
      {which === "comes" && <Page />}
      {which === "leaves" && <i className="ph-dim" data-ph="dim" style={{ opacity: 0 }} />}
      {which === "leaves" && (
        <span className="ph-film__note" data-ph="note" style={{ opacity: 0 }}>
          gone to look for you two.
        </span>
      )}
      <span className="ph-film__stage" style={which === "one" ? { clipPath: `path("${SCREENS}")` } : undefined}>
        <PetStage ref={life} quiet film={FILMS[which]} props={props} breed={breed} name={name} collar={collar} tall={150} scale={scale} foot={15} />
      </span>
      {which === "one" && (
        <svg className="ph-film__phones" viewBox="0 0 300 150" width="300" height="150" focusable="false">
          <path d={`M0 0h300v150H0Z${SCREENS}`} fill="var(--ph-table)" fillRule="evenodd" />
          <Phone x={24} says="you" />
          <Phone x={164} says={partner} />
        </svg>
      )}
      {["mine", "theirs"].map((who) => (
        <span key={who} className="ph-hand" data-ph={who} style={{ transform: `translate3d(${which === "melts" ? 130 : who === "mine" ? 20 : 226}px, ${which === "melts" ? -70 : 160}px, 0)`, opacity: 0 }}>
          <Hand who={who} />
        </span>
      ))}
    </div>
  );
}

/** All of them, one beside the other. `at` and `onAt`: which one is in front (for whoever has a button that goes on). */
export default function HowCards({ breed, name, collar, bed = "wicker", partner, at, onAt }) {
  const row = useRef(null), [own, setOwn] = useState(0);
  const now = at ?? own, here = useRef(now);
  useLayoutEffect(() => void (here.current && (row.current.scrollLeft = here.current * row.current.clientWidth)), []);
  useEffect(() => {
    if (here.current === now) return;
    here.current = now;
    const el = row.current;
    el?.scrollTo({ left: now * el.clientWidth, behavior: still() ? "instant" : "smooth" });
  }, [now]);
  const moved = () => {
    const el = row.current, next = Math.round(el.scrollLeft / el.clientWidth);
    if (next === here.current || Math.abs(el.scrollLeft - next * el.clientWidth) > el.clientWidth * 0.2) return;
    here.current = next;
    (onAt ?? setOwn)(next);
  };
  return (
    <section className="ph-how" aria-label={`how it is with ${name}`}>
      <div className="ph-how__row" ref={row} onScroll={moved} data-sheet-no-drag="">
        {FILM_KEYS.map((which, i) => (
          <article key={which} className="ph-how__card" aria-label={`${i + 1} of ${FILM_KEYS.length}`}>
            {Math.abs(i - now) <= 1 ? <Film which={which} breed={breed} name={name} collar={collar} bed={bed} partner={partner} /> : <div className="ph-film" />}
            <p>{HOW_WORDS[which](name)}</p>
          </article>
        ))}
      </div>
      <span className="ph-how__dots" aria-hidden="true">
        {FILM_KEYS.map((key, i) => (
          <i key={key} data-on={i === now || undefined} />
        ))}
      </span>
    </section>
  );
}
