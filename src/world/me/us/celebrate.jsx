// What happens on the days that count (round 6). `Party`: the day itself, in the scene of the two of them on the card and on
// the whole road: bunting and paper hats all day, confetti once, and for a year fireworks; a small one is a sparkle. `Tap`: a
// place behind them plays its own small moment when it's touched: the bell rings, the balloon goes up, petals fly.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { localStore } from "../../../lib/deviceUser.js";
import { haptic } from "../../../lib/native.js";
import { still } from "../../../shared/edit/motion.js";
import { momentOf } from "./landmarks.jsx";
import { moodOf, partyOf } from "./occasions.js";
import { r } from "./road.jsx";
import { heartAt } from "./stopParts.jsx";
import { Hung, measure } from "./wear.jsx";

const INK = "#46152a";
const STAR = "M10 0 12.400 7.600 20 10 12.400 12.400 10 20 7.600 12.400 0 10 7.600 7.600Z";

// ---------- what flies ----------
/** Each in a 20 x 20 box: [its shapes, its colours]. */
const BITS = {
  petals: [["M10 2C16 5 17 13 10 18 3 13 4 5 10 2Z"], ["#f4738b", "#ffd3da", "#e0405e"]],
  hearts: [[heartAt(10, 10, 1.5)], ["#e0405e", "#f4a5b4", "#c32344"]],
  stars: [[STAR], ["#f7ca75", "#fff1cf", "#f4a5b4"]],
  sparks: [[STAR], ["#f7ca75", "#fff8ee"]],
  drops: [["M10 2C14 8 16 11 16 13.500A6 6 0 0 1 4 13.500C4 11 6 8 10 2Z"], ["#8ccbe6", "#d8f0fa"]],
  notes: [["M7 3 17 1V13.500A3 2.600 0 1 1 14.500 11V5.500L9.500 6.500V16A3 2.600 0 1 1 7 13.500Z"], ["#8f78c9", "#c32344"]],
  bats: [["M10 13C8 10 5 8 1 8 2 5 4 4 6 4 7 6 8 6 8.500 4L10 6 11.500 4C12 6 13 6 14 4 16 4 18 5 19 8 15 8 12 10 10 13Z"], ["#5a4a6b", "#8f78c9"]],
  snow: [["M10 2V18M3 6 17 14M17 6 3 14"], ["#ffffff", "#d6e9f7"]],
  confetti: [["M5 3H15V17H5Z", "M10 3A7 7 0 1 1 9.990 3Z"], ["#d6304f", "#f7ca75", "#cbbcf0", "#7fb37a"]],
};
/** A handful of them out of the middle of its box, once. (`n`: a new number, and they fly again.) */
export function Burst({ kind = "sparks", n, many = 9, wide = 1 }) {
  const [shapes, tones] = BITS[kind] ?? BITS.sparks;
  if (!n || still()) return null;
  const line = kind === "snow";
  return (
    <span key={n} className="st-burst" aria-hidden="true">
      {Array.from({ length: many }, (_, i) => {
        const turn = ((-90 + ((i + 0.5) / many - 0.5) * 230 + (((i * 37) % 11) - 5) * 3) * Math.PI) / 180;
        const far = (62 + ((i * 53) % 34)) * wide;
        const tone = tones[i % tones.length];
        return (
          <i key={i} style={{ "--st-x": `${r(Math.cos(turn) * far)}px`, "--st-y": `${r(Math.sin(turn) * far)}px`, "--st-r": `${((i * 97) % 300) - 150}deg`, "--st-s": 0.75 + ((i * 7) % 5) * 0.13, "--st-late": `${(i % 4) * 34}ms` }}>
            <svg viewBox="-1 -1 22 22" focusable="false">
              <path d={shapes[i % shapes.length]} fill={line ? "none" : tone} stroke={line ? tone : INK} strokeOpacity={line ? 1 : 0.55} strokeWidth={line ? 2.6 : 1.3} strokeLinejoin="round" strokeLinecap="round" />
            </svg>
          </i>
        );
      })}
    </span>
  );
}

// ---------- a touch ----------
/** How a place, or the piece of it that leads (`data-lead`), answers: [transform, when]. */
const MOVES = {
  hop: [["none", 0], ["scale(1.06, .9)", 0.16], ["translateY(-11%) scale(.97, 1.05)", 0.42], ["scale(1.05, .94)", 0.7], ["none", 1]],
  ring: [["none", 0], ["rotate(17deg)", 0.14], ["rotate(-15deg)", 0.3], ["rotate(12deg)", 0.46], ["rotate(-8deg)", 0.62], ["rotate(4deg)", 0.8], ["none", 1]],
  up: [["none", 0], ["scale(1.03, .95)", 0.1], ["translateY(-24%) rotate(3deg)", 0.46], ["translateY(-20%) rotate(-2deg)", 0.62], ["none", 1]],
  water: [["none", 0], ["scale(1.08, 1.12)", 0.24], ["scale(.98, .95)", 0.52], ["scale(1.05, 1.07)", 0.74], ["none", 1]],
  puff: [["none", 0], ["translateX(-2%) scale(1.02, .97)", 0.2], ["translateX(3%)", 0.5], ["translateX(-1%)", 0.75], ["none", 1]],
};
const LONG = { up: 1500, ring: 1300 };
/** Lies over a place, a real button as large as it: put it into the box the place is in, after it. */
export function Tap({ m }) {
  const [n, setN] = useState(0);
  const node = useRef(null);
  const { burst, move } = momentOf(m);
  const go = () => {
    haptic(partyOf(m) > 1 ? "medium" : "light");
    setN((had) => had + 1);
    if (still()) return;
    const place = node.current.parentElement.querySelector(".st-place");
    const leads = move === "hop" ? [] : [...(place?.querySelectorAll("[data-lead]") ?? [])];
    const way = (MOVES[move] ?? MOVES.hop).map(([transform, offset]) => ({ transform, offset }));
    for (const one of leads.length ? leads : [place]) one?.animate(way, { duration: LONG[move] ?? 760, easing: "ease-in-out" });
  };
  return (
    <button ref={node} type="button" className="st-tap" onClick={go} aria-label={`${m.label}. touch it for a small surprise`}>
      <Burst kind={burst} n={n} many={partyOf(m) > 1 ? 11 : 7} />
    </button>
  );
}

// ---------- the day itself ----------
const FLAGS = {
  valentine: ["#d6304f", "#ffd3da", "#f4738b", "#fffaf2"],
  sweetheart: ["#f4738b", "#fffaf2", "#cbbcf0", "#d6304f"],
  birthday: ["#d6304f", "#f7ca75", "#7aa7d9", "#cbbcf0"],
  newyear: ["#f7ca75", "#fffaf2", "#5a4a8a", "#d6304f"],
  halloween: ["#ee8a36", "#5a4a6b", "#fff1cf", "#8f78c9"],
  christmas: ["#d6304f", "#4f8a68", "#f7ca75", "#fffaf2"],
  half: ["#f7ca75", "#fffaf2", "#8f78c9", "#f4a5b4"],
  year: ["#d6304f", "#fffaf2", "#f7ca75", "#fffaf2"],
};
const ANY = ["#d6304f", "#fffaf2", "#f7ca75", "#cbbcf0"];
const PINS = [17, 185, 353]; // where the flags are pinned to the picture, `PIN` from its top
const PIN = 11;
/** One line of small flags, hanging from one pin to the next at the top of the scene (370 wide); it sways, its ends stay. */
function Garland({ x0, x1, sag, tones, n, hearts }) {
  const w = x1 - x0;
  return (
    <svg className="st-garland" viewBox={`${x0} 0 ${w} 40`} style={{ left: `${(x0 / 370) * 100}%`, top: `${(PIN / 240) * 100}%`, width: `${(w / 370) * 100}%`, "--st-late": `${x0 > 100 ? -2.4 : 0}s` }} aria-hidden="true" focusable="false">
      <path d={`M${x0} 0Q${x0 + w / 2} ${sag * 2} ${x1} 0`} fill="none" stroke={INK} strokeWidth="1.500" opacity=".75" />
      {Array.from({ length: n }, (_, i) => {
        const t = (i + 0.7) / (n + 0.4);
        const [px, py] = [r(x0 + w * t), r(4 * sag * t * (1 - t))];
        const heart = hearts && i % 2 === 1;
        return <path key={i} d={heart ? heartAt(px, py + 8, 0.95) : "M-7-.5H7L0 14Z"} transform={heart ? undefined : `translate(${px} ${py}) rotate(${r((0.5 - t) * sag * 0.9)})`} fill={tones[i % tones.length]} stroke={INK} strokeWidth="1.300" strokeLinejoin="round" />;
      })}
    </svg>
  );
}
/** The pins that hold them, each with the knot round it and, at both ends, what was left of the cord. */
const Pins = () => (
  <svg className="sy-pins" viewBox="0 0 370 40" aria-hidden="true" focusable="false">
    <path d={`M${PINS[0]} ${PIN}C${PINS[0] - 7} ${PIN + 4} ${PINS[0] - 1} ${PIN + 9} ${PINS[0] - 6} ${PIN + 14}M${PINS[2]} ${PIN}C${PINS[2] + 7} ${PIN + 4} ${PINS[2] + 1} ${PIN + 9} ${PINS[2] + 6} ${PIN + 14}`} fill="none" stroke={INK} strokeWidth="1.500" strokeLinecap="round" opacity=".75" />
    {PINS.map((x) => (
      <g key={x}>
        <ellipse cx={x + 1.200} cy={PIN + 3.200} rx="5" ry="4" fill={INK} opacity=".22" />
        <circle cx={x} cy={PIN} r="4.800" fill="#d6304f" stroke={INK} strokeWidth="1.500" />
        <circle cx={x - 1.400} cy={PIN - 1.500} r="1.400" fill="#ffc2cb" />
      </g>
    ))}
  </svg>
);
/** A paper hat, or a crown for the birthday, on a head as `measure` (wear.jsx) finds it. */
const Hat = ({ top, tones, crown }) => (
  <g data-worn="" transform={`translate(${top.x} ${top.y + 3}) rotate(${crown ? -4 : -9}) scale(${Math.round(top.w * 2.4) / 100})`} stroke={INK} strokeWidth="2.200" strokeLinejoin="round" strokeLinecap="round">
    {crown ? (
      <>
        <path d="M-15 2-18-15-8-8 0-20 8-8 18-15 15 2C6 5-6 5-15 2Z" fill="#f7ca75" />
        <path d="M-13-2C-5 .5 5 .5 13-2" fill="none" stroke="#c9862a" strokeWidth="1.700" />
        <path d="M0-7h.01" stroke="#d6304f" strokeWidth="5" />
      </>
    ) : (
      <>
        <path d="M-12 2 0-26 12 2C5 5-5 5-12 2Z" fill={tones[0]} />
        <path d="M-8.500-6C-3-4 3-4 8.500-6L6-12C2-10.500-2-10.500-6-12Z" fill={tones[1]} stroke="none" />
        <path d="M-12 2 0-26 12 2C5 5-5 5-12 2Z" fill="none" />
        <path d="M0-27h.01" strokeWidth="10" />
        <path d="M0-27h.01" stroke={tones[2]} strokeWidth="6" />
      </>
    )}
  </g>
);
/** Hats for the two in the scene around `box`. (Somebody who has a hat of their own keeps it.) */
function Hats({ box, kinds, tones, crowned }) {
  const [heads, setHeads] = useState([]);
  useEffect(() => {
    const look = () =>
      setHeads((had) => {
        if (had.length && had.every((one) => one.head.isConnected)) return had;
        const both = [...(box.current?.closest(".walk")?.querySelectorAll(".walk__who .cr") ?? [])];
        return both.map((svg, i) => ({ ...measure(svg, kinds[i]), i })).filter((one) => one.head && one.top);
      });
    look();
    const timer = setInterval(look, 3000); // (one of them may just have been changed for another)
    return () => clearInterval(timer);
  }, [box, kinds]);
  return heads.map(({ head, top, i }) => createPortal(<Hung on={head}><Hat top={top} tones={i ? [tones[1], tones[0], tones[2]] : tones} crown={crowned === i} /></Hung>, head, `hat${i}`));
}

const RAYS = Array.from({ length: 12 }, (_, i) => [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)]);
// (Beside and under the number and its words, never behind them.)
const ROCKETS = [[58, 112, 1.05, "#f7ca75"], [334, 70, 1, "#f4a5b4"], [208, 104, 0.86, "#fffaf2"], [340, 124, 0.8, "#cbbcf0"], [132, 116, 0.76, "#f4738b"], [272, 100, 0.92, "#f7ca75"], [24, 134, 0.66, "#cbbcf0"]];
/** Fireworks in the sky over them: all of them once (`go`), then two far ones now and then. */
const Fireworks = ({ go }) =>
  ROCKETS.filter((_, i) => go || i < 2).map(([x, y, s, tone], i) => (
    <svg key={`${i}${go}`} className="st-firework" data-once={i > 1 || undefined} viewBox="-30 -30 60 60" style={{ left: `${(x / 370) * 100}%`, top: `${(y / 240) * 100}%`, width: `${((60 * s) / 370) * 100}%`, "--st-late": `${r(go ? 0.5 + i * 0.42 : i * 3.7)}s` }} aria-hidden="true" focusable="false">
      <path d={RAYS.map(([a, b], k) => `M${r(a * 8)} ${r(b * 8)}L${r(a * (k % 2 ? 18 : 24))} ${r(b * (k % 2 ? 18 : 24))}`).join("")} stroke={tone} strokeWidth="3.200" strokeLinecap="round" fill="none" />
      <path d={RAYS.map(([a, b], k) => (k % 2 ? "" : `M${r(a * 28)} ${r(b * 28)}h.01`)).join("")} stroke="#fff" strokeWidth="3.600" strokeLinecap="round" />
    </svg>
  ));
const Confetti = ({ tones, hearts }) => (
  <span className="st-confetti">
    {Array.from({ length: 20 }, (_, i) => {
      const heart = hearts && i % 2 === 1;
      return (
        <i key={i} data-round={(!hearts && i % 3 === 0) || undefined} style={{ left: `${(i * 61) % 100}%`, background: heart ? "none" : tones[i % tones.length], "--st-x": `${((i * 47) % 60) - 30}px`, "--st-r": `${((i * 83) % 540) - 270}deg`, "--st-late": `${(i % 9) * 90}ms`, "--st-fall": `${1900 + ((i * 131) % 900)}ms` }}>
          {heart && <svg viewBox="0 0 20 20" focusable="false"><path d={heartAt(10, 10, 1.7)} fill={tones[i % 3 === 0 ? 0 : 2]} /></svg>}
        </i>
      );
    })}
  </span>
);
const Sparkles = ({ go }) =>
  [[16, 13, 15], [44, 8, 11], [70, 16, 14], [88, 10, 10], [31, 29, 9]].map(([x, y, s], i) => (
    <svg key={`${i}${go}`} className="st-sparkle" data-once={i > 1 || undefined} viewBox="0 0 20 20" style={{ left: `${x}%`, top: `${y}%`, width: `${(s / 370) * 100}%`, "--st-late": `${r((go ? 0.2 : 2) + i * 0.24)}s` }} aria-hidden="true" focusable="false">
      <path d={STAR} fill="#ffe08f" stroke={INK} strokeOpacity=".5" strokeWidth="1.200" strokeLinejoin="round" />
    </svg>
  ));
/**
 * The two of them on a day that counts, in party dress as large as the day is. A child of the scene (WalkScene), before the
 * number in its sky, which makes room for the flags. `kinds`: who they are; `go`: now, once (confetti, all the fireworks).
 */
export function Party({ m, kinds, go = false }) {
  const box = useRef(null);
  const size = partyOf(m);
  if (!size) return null;
  const mood = moodOf(m);
  const tones = FLAGS[mood] ?? ANY;
  const birthday = [m, ...(m.with ?? [])].find((one) => one.occasion === "birthday");
  const crowned = birthday ? (birthday.whose === "mine" ? 0 : 1) : null;
  const sweet = mood === "valentine" || mood === "sweetheart";
  const now = go && !still();
  return (
    <span ref={box} className="st-party" data-size={size} aria-hidden="true">
      {size > 1 && (
        <>
          <Garland x0={PINS[0]} x1={PINS[1]} sag={9} n={7} tones={tones} hearts={sweet} />
          <Garland x0={PINS[1]} x1={PINS[2]} sag={9} n={7} tones={[...tones].reverse()} hearts={sweet} />
          <Pins />
          <Hats box={box} kinds={kinds} tones={tones} crowned={crowned} />
        </>
      )}
      {size === 3 && <Fireworks go={now} />}
      {now && size > 1 && <Confetti tones={tones} hearts={sweet} />}
      {size === 1 && <Sparkles go={now} />}
    </span>
  );
}

/**
 * True from the first time on this phone that `node` is really looked at with this `mark` (null: there's nothing to
 * celebrate): so a celebration is once, and seen.
 */
export function useOnce(node, mark, ready = true) {
  const [seen, setSeen] = useState(null);
  useEffect(() => {
    if (!mark || !ready || !node.current || localStore.getItem(mark)) return undefined;
    let timer;
    const watch = new IntersectionObserver(
      (reports) => {
        if (!reports.at(-1).isIntersecting) return;
        watch.disconnect();
        localStore.setItem(mark, "1");
        timer = setTimeout(() => (setSeen(mark), haptic("success")), 700);
      },
      { threshold: 0.5 },
    );
    watch.observe(node.current);
    return () => (watch.disconnect(), clearTimeout(timer));
  }, [mark, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  return mark != null && seen === mark;
}
