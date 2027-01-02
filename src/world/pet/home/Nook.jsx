// The corner of the room its bed stands in: what its card shows. The light is the hour's, the bowl is as full as it really is, and
// when nobody came by for days one sees that too: the blanket has slipped, it's dim, and on the last day a small bundle stands there.
import { Suspense, lazy, memo, useEffect, useRef, useState } from "react";
import { HOUR, tagText } from "../../../lib/pet.js";
import { collarOf } from "../../../lib/petWear.js";
import { breedColours } from "./colours.js";
import { BUNDLE } from "../live/bag.js";
import { BALL, YARN, bowlArt } from "../live/things.js";
import { Prints } from "../Note.jsx";
import { BED_HALF, bedArt } from "./beds.js";
import Window, { skyNow } from "./Window.jsx";
import "./home.css";

const PetStage = lazy(() => import("../PetStage.jsx"));
const Portrait = lazy(() => import("./Portrait.jsx"));

/** The bed's place in the corner, px from its left edge, and its ground from the top; how big everything is there. */
const AT = { wicker: 116, round: 116, box: 116, house: 82 }, FLOOR = 143, WIDE = 232;
export const NOOK_TALL = 158;
const SIZE = { wicker: 0.82, round: 0.82, box: 0.8, house: 0.74 };

const Drawn = ({ box, w, h, art, className, style }) => <svg className={className} style={style} viewBox={box ?? `0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: art }} />;
/** Half of its bed (beds.js) as a picture. */
export function BedPicture({ bed, name, half, mess = false, warm = true, scale = 1, ...more }) {
  const art = bedArt(bed, { name: tagText(name ?? ""), mess, warm });
  const box = `${-BED_HALF} ${-art.tall} ${BED_HALF * 2} ${art.tall + 2}`;
  return <Drawn box={box} w={BED_HALF * 2 * scale} h={(art.tall + 2) * scale} art={half ? art[half] : art.back + art.front} {...more} />;
}

/** A few of its hairs, where it has just lain. */
const Hairs = ({ color }) => (
  <g fill="none" strokeLinecap="round">
    <path d="M-15-33.500c2-2.600 4.600-2.400 6.600-.6M4-31.600c1.600 1.600 4.200 1.600 6-.4M17-34c1.800-1.800 3.400-1.600 4.800-.2" stroke="#46152a" strokeWidth="2.100" opacity=".34" />
    <path d="M-15-33.800c2-2.600 4.600-2.400 6.600-.6M4-31.900c1.600 1.600 4.200 1.600 6-.4M17-34.300c1.800-1.800 3.400-1.600 4.800-.2" stroke={color} strokeWidth="1.300" />
  </g>
);
/** And how warm it still is. */
const Warmth = () => (
  <svg className="ph-warmth" viewBox="0 0 40 20" width="40" height="20" aria-hidden="true" focusable="false">
    {[["M8 17c-2.600-3 2.600-4.500 0-7.500S8 5 7.600 3", 0], ["M20 16c-2.900-3.300 2.900-5 0-8.300S20 3 19.600 1", -1.900], ["M32 17c-2.600-3 2.600-4.500 0-7.500S32 5 31.600 3", -3.600]].map(([d, wait]) => (
      <path key={d} d={d} style={{ animationDelay: `${wait}s` }} />
    ))}
  </svg>
);
/** What the window lays on the floor. */
const Light = ({ sky }) => (
  <svg className={`ph-light ph-light--${sky}`} viewBox="0 0 150 44" width="150" height="44" aria-hidden="true" focusable="false">
    <path d="M14 2h27l13 17H24ZM47 2h27l17 17H61ZM26 22h31l15 19H37ZM64 22h31l19 19H80Z" />
  </svg>
);
/** At night: small lamps on a wire between three nails. */
const LAMPS = [[13, 4.800], [31, 7.200], [49, 7.200], [66, 5.100], [88, 5.400], [105, 7.400], [123, 7], [140, 4.600]];
const Lamps = () => (
  <svg className="ph-lamps" viewBox="0 0 154 16" width="154" height="16" aria-hidden="true" focusable="false">
    <path d="M3 3C22 9 58 9 77 3c19 6 55 6 74 0" fill="none" stroke="#9a86a5" strokeWidth="1.200" />
    {LAMPS.map(([x, y], i) => (
      <g key={x} className={i % 3 === 1 ? "ph-lamp" : undefined} style={i % 3 === 1 ? { animationDelay: `${-i * 1.100}s` } : undefined}>
        <circle cx={x} cy={y + 4} r="4.800" fill="#ffd879" opacity=".25" />
        <path d={`M${x - 0.900} ${y - 0.300}h1.800v1.600h-1.800Z`} fill="#5c4a66" />
        <path d={`M${x} ${y + 1}c1.700.9 2.300 2.100 2.300 3.200a2.300 2.300 0 0 1-4.600 0c0-1.100.6-2.300 2.300-3.200Z`} fill={["#ffd879", "#ffb0a0", "#ffe9b8"][i % 3]} />
      </g>
    ))}
    {[3, 77, 151].map((x) => <circle key={x} cx={x} cy="3" r="1.600" fill="#d9c7de" />)}
  </svg>
);

/** How full its bowl still is: what it got lasts for most of a day. */
export const bowlNow = (how) => (!how || how.gone ? 0 : how.hours.food <= 1 ? 1 : Math.max(0, 1 - how.hours.food / 18));
/** 0: all is well, 1: it was alone for a while, 2: for days. */
export const neglect = (how) => (!how ? 0 : how.body === "weak" || how.body === "curled" || how.gone ? 2 : how.body === "hungry" || how.mood === "huddled" || how.mood === "hiding" ? 1 : 0);
/** It thinks of going: nobody came for six days (after seven it does). */
export const packs = (how, now) => Boolean(how && !how.gone && now / 1000 - how.where.last > 6 * 24 * HOUR);

/** `state`: "in" (it lies there), "out" (its bed is still warm), "gone", "none" (nobody lives here yet). */
export default memo(function Nook({ pet, how, name, collar, bed = "wicker", state, now, hour }) {
  const box = useRef(null), [seen, setSeen] = useState(true);
  useEffect(() => {
    const look = new IntersectionObserver(([one]) => setSeen(one.isIntersecting));
    look.observe(box.current);
    return () => look.disconnect();
  }, []);
  const sky = skyNow(hour), cat = pet?.species === "cat", bad = neglect(how), k = SIZE[bed] ?? 0.82;
  const { band, light, deep } = collarOf(collar);
  const warm = state === "out", mess = bad > 0, full = bowlNow(how);
  const at = AT[bed] ?? 116;
  return (
    <span ref={box} className="ph-nook" data-bed={bed} data-rests={!seen || undefined} aria-hidden="true">
      <i className="ph-paper" />
      <i className="ph-floor" />
      <i className="ph-board" />
      <Window sky={sky} className="ph-window" />
      {!bad && <Light sky={sky} />}
      {sky === "night" && !bad && <Lamps />}
      {state === "in" && (
        <svg className="ph-small" viewBox="0 0 34 40" width="34" height="40" aria-hidden="true" focusable="false">
          <path d="M17 2.500 8 11.500M17 2.500l9 9" fill="none" stroke="#e0475b" strokeWidth="1.500" strokeLinecap="round" />
          <circle cx="17" cy="2.500" r="2" fill="#f7ca75" stroke="#46152a" strokeWidth="1.300" />
          <path d="M5 10h24c1.400 0 2.400 1 2.400 2.400v22c0 1.400-1 2.400-2.400 2.400H5c-1.400 0-2.400-1-2.400-2.400v-22C2.600 11 3.600 10 5 10Z" fill="var(--pt-wood)" stroke="#46152a" strokeWidth="2" />
          <path d="M6.500 14h21v19h-21Z" fill="#fff3e2" stroke="#46152a" strokeWidth="1.300" strokeLinejoin="round" />
          <path d="M12.700 27.500c-3-1.600-4.300-3.200-4.300-5 0-1.500 1-2.400 2.200-2.400 1 0 1.700.5 2.100 1.400.4-.9 1.100-1.400 2.100-1.400 1.200 0 2.200.9 2.200 2.400 0 1.800-1.300 3.400-4.300 5Z" fill="#e0475b" />
          <path d="M21 29.500c-2.600-1.400-3.700-2.800-3.700-4.300 0-1.300.8-2.100 1.900-2.100.8 0 1.400.4 1.800 1.200.4-.8 1-1.200 1.800-1.200 1.100 0 1.900.8 1.900 2.100 0 1.500-1.100 2.900-3.700 4.300Z" fill="#b9a1ea" />
        </svg>
      )}
      {bad > 0 && <i className="ph-dim" />}
      {state === "out" && (
        <span className="ph-frame">
          <svg viewBox="0 0 66 74" width="66" height="74" aria-hidden="true" focusable="false">
            <path d="M33 3.500 17 19M33 3.500 49 19" fill="none" stroke="#e0475b" strokeWidth="1.700" strokeLinecap="round" />
            <circle cx="33" cy="3.500" r="2.400" fill="#f7ca75" stroke="#46152a" strokeWidth="1.400" />
            <rect x="5" y="16" width="56" height="55" rx="16" fill="var(--pt-wood)" stroke="#46152a" strokeWidth="2.300" />
            <path d="M12 19.300h42" stroke="#fff" strokeWidth="1.300" strokeLinecap="round" opacity=".45" />
            <rect x="10" y="21" width="46" height="45" rx="12" className="ph-frame__back" stroke="#46152a" strokeWidth="1.700" />
          </svg>
          <span className="ph-frame__in">
            <Suspense fallback={null}>
              <Portrait breed={pet.breed} how={how} collar={collar} name={name} />
            </Suspense>
          </span>
        </span>
      )}
      <svg className="ph-rug" viewBox="0 0 176 30" width="176" height="30" aria-hidden="true" focusable="false">
        <path d="M8 12 1.500 9.500M6.500 15.500H-.5M8 19.500l-6.500 3M168 12l6.500-2.500M169.500 15.500h7M168 19.500l6.500 3" stroke={light} strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="88" cy="15.800" rx="81" ry="13.400" fill={deep} />
        <ellipse cx="88" cy="14.600" rx="81" ry="12.800" fill={band} />
        <ellipse cx="88" cy="14.600" rx="71" ry="10.300" fill="none" stroke={light} strokeWidth="1.700" strokeDasharray="5 3.600" />
        <ellipse cx="88" cy="14.600" rx="59" ry="8" fill={light} opacity=".42" />
      </svg>
      {state === "in" ? (
        <Suspense fallback={null}>
          <PetStage quiet breed={pet.breed} name={name} collar={collar} how={how} bed={{ kind: bed, name: tagText(name), mess }} tall={NOOK_TALL} wide={WIDE} scale={k} foot={NOOK_TALL - FLOOR} enter="basket" bedX={at} className="ph-stage" />
        </Suspense>
      ) : (
        <span className="ph-bed" style={{ left: at, top: FLOOR }}>
          <BedPicture bed={bed} name={name} half="back" warm={warm} mess={mess} scale={k} />
          {warm && <Warmth />}
          {warm && <svg className="ph-hairs" viewBox="-64 -50 128 52" width={128 * k} height={52 * k} aria-hidden="true" focusable="false"><Hairs color={breedColours(pet.breed).hair} /></svg>}
          <BedPicture bed={bed} name={name} half="front" warm={warm} mess={mess} scale={k} />
        </span>
      )}
      {state !== "gone" && <Drawn w={40} h={24} art={bowlArt({ kind: "food", cat, full })} className={`ph-bowl${bad > 1 ? " ph-bowl--over" : ""}`} />}
      {state !== "gone" && !packs(how, now) && <Drawn w={26} h={26} art={cat ? YARN : BALL} className="ph-toy" />}
      {state !== "gone" && packs(how, now) && <Drawn w={36} h={39} art={BUNDLE} className="ph-bundle" />}
      {state === "gone" && <Prints n={6} />}
    </span>
  );
});
