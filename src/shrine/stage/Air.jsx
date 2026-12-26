// The shrine's air: a few small things that belong to the place behind (snow in the snow, embers over the
// campfire), drawn flat and sharp, at three depths: far and middle ones behind the page, one or two near ones
// in front of it, in the margins only, so nothing ever crosses a face or a word that matters. Each kind has its
// own way: snow sinks, a petal swings down, an ember climbs and goes out, a firefly wanders and glows.
// `look.animation` can ask for another air ("hearts", "sparkles" ...) or for none ("still"); "none", as saved
// by every shrine so far, means the place's own.
// It stands in for the app's own drifting charms while a shrine is open (scene.css hides those) and keeps the
// day's mood: its pace comes from the same html[data-feeling].
import { memo, useRef } from "react";
import { c, heart, l, p, r, star } from "./scenes/draw.js";
import { placeOf } from "./scenes/index.js";
import { usePageScheme } from "./useScene.js";
import { useTwin } from "./useTwin.js";

/** Each kind: how it goes, its drawings on a 24 x 24 sheet (from its two or three inks), its size and pace. */
const KINDS = {
  snow: { way: "fall", size: 0.42, sway: 12, turn: 0, art: ([a, b]) => [c(12, 12, 8, a), c(12, 12, 7, b ?? a), c(12, 12, 9, a)] },
  petals: { way: "fall", size: 0.92, sway: 26, turn: 62, art: ([a, b, x = b]) => [petal(a, b), petal(b, x), petal(a, x)] },
  leaves: { way: "fall", size: 1, sway: 30, turn: 74, art: ([a, b, x = a]) => [leafy(a, b), leafy(x, b), leafy(b, a)] },
  paper: { way: "fall", size: 0.66, sway: 15, turn: 40, flip: true, art: ([a, b, x = a, y = b]) => [r(5, 8, 14, 8, a, 1), c(12, 12, 6, b), r(5, 8, 14, 8, x, 1), p("M12 5l7 13H5Z", y), l("M4 14c3-7 5 5 8-1s5 4 8-2", x, 3)] },
  rain: { way: "rain", size: 1.5, sway: 0, turn: 0, art: ([a]) => [l("M12 2V22", a, 1.1)] },
  dust: { way: "hover", size: 0.3, art: ([a, b = a]) => [c(12, 12, 8, a), c(12, 12, 6, b)] },
  embers: { way: "ember", size: 0.34, sway: 16, art: ([a, b, x = a]) => [c(12, 12, 9, a) + c(12, 12, 4.5, x), c(12, 12, 7, b), p("M12 3l7 9-7 9-7-9Z", a)] },
  fireflies: { way: "hover", glow: true, size: 1.05, art: ([a, b]) => [c(12, 12, 11, a, 'opacity=".16"') + c(12, 12, 6.4, a, 'opacity=".3"') + c(12, 12, 2.7, b)] },
  bubbles: { way: "rise", size: 0.86, sway: 10, turn: 0, art: ([a, b]) => [c(12, 12, 10, a, 'fill-opacity=".16"') + `<circle cx="12" cy="12" r="10" fill="none" stroke="${a}" stroke-width="1.3"/>` + l("M6.2 10.4A6.4 6.4 0 0 1 10 6.2", b, 1.8) + c(16.4, 16, 1, b)] },
  lamps: { way: "rise", size: 1, sway: 9, turn: 8, art: ([a, b, x]) => [p("M6 4C7 1.6 17 1.6 18 4L19.4 17H4.6Z", a) + p("M8.6 17C8 11 9.6 7 12 6C14.4 7 16 11 15.4 17Z", b) + p("M4.6 17H19.4L18.4 20H5.6Z", x)] },
  hearts: { way: "rise", size: 0.72, sway: 12, turn: 14, art: (ink) => ink.map((a) => heart(12, 12, 8.4, a)) },
  sparkles: { way: "hover", glow: true, size: 0.72, art: (ink) => ink.map((a) => star(12, 12, 11, a)) },
};
function petal(a, b) {
  return p("M12 22C4 17 3 8 9 2.6L12 5l3-2.4C21 8 20 17 12 22Z", a) + p("M12 22C9.6 16 9.8 10 12 5C14.6 11 14.4 16 12 22Z", b);
}
function leafy(a, b) {
  return p("M4 20C2 9 9 3 21 3C21 14 15 22 4 20Z", a) + p("M4 20L21 3C21 14 15 22 4 20Z", b) + l("M2 22L13 11", b, 1.2);
}

/** Air chosen by hand: its inks in the light and on a dark scene. */
const CHOSEN = {
  hearts: [["#d8475f", "#eda9ae", "#b596dc"], ["#f08a98", "#c9485f", "#c3a8ea"]],
  sparkles: [["#e2a63c", "#d98a8f", "#b596dc"], ["#ffe0a3", "#fff6e4", "#d5c2f2"]],
  petals: [["#f3b3b4", "#e58f98", "#fbd9d3"], ["#e79aa6", "#c56a7e", "#f3bfc2"]],
  bubbles: [["#7fa9bd", "#ffffff"], ["#a9c6e6", "#ffffff"]],
  snow: [["#ffffff", "#f3f6fb"], ["#ffffff", "#dfe6f5"]],
  leaves: [["#d99a52", "#c06a3e", "#a9ad62"], ["#d99a52", "#b9623f", "#9aa060"]],
  fireflies: [["#e0a42e", "#fff3c4"], ["#ffd876", "#fff6d2"]],
};

// [x % of the width, size px, share of its way already done, share of the time, how far it sways (x the kind's)]
const FAR = [[7, 13, 0.12, 1.5, 0.6], [30, 11, 0.62, 1.66, 0.7], [90, 12, 0.36, 1.54, 0.6]];
const MIDDLE = [[70, 17, 0.8, 1.22, 0.9], [15, 19, 0.44, 1.16, 1]];
const NEAR = [[-1.5, 26, 0.24, 0.96, 0.5], [95.5, 28, 0.66, 1, 0.5]];
/** Where the ones that hover live, in the margins, off every word and card: [x %, y %, size, s]. */
const HOVER = [[2.4, 31, 13, 13], [95.4, 22, 16, 16], [97.6, 58, 13, 12], [2, 66, 18, 15], [97, 80, 15, 17]];

/** Frames with 24 moving pieces of their own: fewer things in the air round them (40 at most on a screen). */
const BUSY = new Set(["vine", "star-chart", "petals", "pearls"]);

const one = (list, i) => list[i % list.length];
const Mote = ({ art }) => <span className="air-mote" dangerouslySetInnerHTML={{ __html: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${art}</svg>` }} />;

/** What drifts here: the chosen air, or the place's own; null when there is none. */
function airOf(look, dark) {
  const asked = look?.animation;
  if (!look || asked === "still") return null;
  const custom = look.background === "custom";
  const place = custom ? null : placeOf(look.background, dark);
  if (CHOSEN[asked]) return { kind: asked, ink: CHOSEN[asked][dark || place?.night ? 1 : 0] };
  return place?.air ?? null;
}

function Pieces({ air, list, depth }) {
  const kind = KINDS[air.kind];
  const art = kind.art(air.ink);
  const scale = air.size ?? 1;
  if (kind.way === "hover")
    return (depth === "near" ? [] : HOVER).map(([x, y, size, time], i) => (
      <i key={i} data-depth={i % 2 ? "middle" : "far"} data-glow={kind.glow || undefined} style={{ left: `${x}%`, top: `${y}%`, width: size * kind.size * scale, height: size * kind.size * scale, "--time": `${time}s`, "--from": `${-i * 3.7}s`, "--lean": i % 2 ? 1 : -1 }}>
        <Mote art={one(art, i)} />
      </i>
    ));
  return list.map(([x, size, done, pace, sway], i) => (
    <i
      key={`${depth}${i}`}
      data-depth={depth}
      data-flip={kind.flip || undefined}
      style={{ left: `${air.x ? air.x[0] + ((air.x[1] - air.x[0]) * ((i * 37 + (depth === "far" ? 11 : 60)) % 100)) / 100 : x}%`, width: size * kind.size * scale, height: size * kind.size * scale, "--done": done, "--pace": pace, "--sway": `${sway * (kind.sway ?? 0)}px`, "--turn": `${kind.turn ?? 0}deg`, "--time": `${(5.4 + ((i * 1.7 + size) % 3)).toFixed(1)}s`, "--lean": i % 2 ? 1 : -1 }}
    >
      <Mote art={one(art, i + (depth === "far" ? 0 : 1))} />
    </i>
  ));
}

/** The far and the middle ones: drawn by the scene itself, behind the page. */
export const AirBehind = memo(function AirBehind({ look, dark }) {
  const air = airOf(look, dark);
  const node = useRef(null);
  const twin = air && `air behind ${air.kind}`;
  useTwin(node, twin);
  if (!air) return null;
  return (
    <div ref={node} className="shrine-air" data-twin={twin} data-where="behind" data-way={KINDS[air.kind].way} aria-hidden="true">
      <Pieces air={air} list={FAR} depth="far" />
      {KINDS[air.kind].way !== "hover" && !BUSY.has(look.frame) && <Pieces air={air} list={MIDDLE} depth="middle" />}
    </div>
  );
});

/** The near ones, over the page's margins (`where="front"`). The ones behind belong to the scene. */
export const Air = memo(function Air({ look = null, where = "front" }) {
  const dark = usePageScheme() === "dark";
  const asked = where === "front" ? airOf(look, dark) : null;
  const air = asked && asked.near !== false && !["hover", "rain", "ember"].includes(KINDS[asked.kind].way) ? asked : null;
  const node = useRef(null);
  const twin = air && `air front ${air.kind}`;
  useTwin(node, twin);
  if (!air) return null;
  return (
    <div ref={node} className="shrine-air" data-twin={twin} data-where="front" data-way={KINDS[air.kind].way} aria-hidden="true">
      <Pieces air={air} list={NEAR} depth="near" />
    </div>
  );
});
