// The sixteen feelings, drawn (round 4): one family of round faces that say it with the face alone, like the best moving
// emoji do, at 20 points as well as at 64. Big eyes, big mouths, clear brows, and one strong idea each: tears that well up
// and fall, a head that steams, a yawn that takes the whole face. On a sheet of 46 by 46; the face is a disc of 31 around
// 20, 26. Colours are the feeling's own (--f-*, set by Feeling.jsx feelVars).
//
// Each plays a short act (moods.css): it begins and ends in the picture drawn here, which already tells the feeling.
// The parts: `m-all` the whole body, `m-look` the face on it, `m-s1` what's there at rest, `m-s2` what takes its place in
// the act, then eyes, brows, mouth and what belongs to it.
import { memo, useEffect, useRef } from "react";
import { still as calm } from "../../../shared/edit/motion.js";
import { laid } from "../../../shared/layers.jsx";
import { MOOD_MOVING } from "./moving.js";

const L = { stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" };
const F = { fill: "none", ...L };
const GLOW = "var(--f-glow)";
const TONGUE = "#f2788a";
const RED = "#d6304f";
const TEAR = "#8cc6f5";
const HEART = "M0 4.2C-1.9 2.8-4.3 1.1-4.3-1.3-4.3-3.1-2.9-4.2-1.5-4-.8-3.9-.3-3.5 0-2.9.3-3.5.8-3.9 1.5-4 2.9-4.2 4.3-3.1 4.3-1.3 4.3 1.1 1.9 2.8 0 4.2Z";
const STAR = "M0-5.5 1.62-2.23 5.23-1.7 2.62.85 3.23 4.45 0 2.75-3.23 4.45-2.62.85-5.23-1.7-1.62-2.23Z";
const SPARK = "M0-6C.5-1.7 1.7-.5 6 0 1.7.5.5 1.7 0 6-.5 1.7-1.7.5-6 0-1.7-.5-.5-1.7 0-6Z";
const DROP = "M0-3.6C1.6-1.6 2.5-.2 2.5 1.1A2.5 2.5 0 0 1-2.5 1.1C-2.5-.2-1.6-1.6 0-3.6Z";
const PUFF = "M-4 2.600C-6.800 2.600-6.800-1-4.400-1.200-4.200-4-.4-4.600.6-2.400 3-3.600 5.200-1.600 4.400.2 6.200.8 5.800 2.600 4 2.600Z";

const At = ({ x, y, s = 1, r = 0, children }) => <g transform={`translate(${x} ${y})${r ? ` rotate(${r})` : ""}${s === 1 ? "" : ` scale(${s})`}`}>{children}</g>;
/** Its body: the disc, a shade along its foot, one light. `tint`: what comes over it (the blood that rises, the blue of a fright). */
const Disc = ({ tint = null }) => (
  <>
    <circle cx="20" cy="26" r="15.5" fill="var(--f-face)" />
    <path d="M5.7 31.8C8.5 38 13.8 41.5 20 41.5S31.5 38 34.3 31.8C30.5 36.2 25.7 38.3 20 38.3S9.5 36.2 5.7 31.8Z" fill={GLOW} opacity=".5" />
    {tint}
    <path d="M8.4 19.4C9.8 16.6 12 14.6 14.800 13.500" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".8" />
    <circle cx="20" cy="26" r="15.5" {...F} strokeWidth="1.8" />
  </>
);
const Cheeks = ({ y = 30, d = 10.4, rx = 2.9, ry = 1.900, o = 0.75, fill = GLOW }) => (
  <g className="m-cheeks" fill={fill} opacity={o}>
    <ellipse cx={20 - d} cy={y} rx={rx} ry={ry} />
    <ellipse cx={20 + d} cy={y} rx={rx} ry={ry} />
  </g>
);
/** Two open eyes, dark and full of light. */
const Eyes = ({ y = 24.500, rx = 3, ry = 3.900, d = 6.500, x = 0, light = 1 }) => (
  <g className="m-eyes">
    {[20 - d + x, 20 + d + x].map((cx) => (
      <g key={cx}>
        <ellipse cx={cx} cy={y} rx={rx} ry={ry} fill="currentColor" />
        <circle cx={cx - rx * 0.28} cy={y - ry * 0.38} r={rx * 0.4 * light} fill="#fff" />
        <circle cx={cx + rx * 0.36} cy={y + ry * 0.4} r={rx * 0.2 * light} fill="#fff" />
      </g>
    ))}
  </g>
);
/** Two eyes that are closed: `up`, for joy; not `up`, at peace. */
const Shut = ({ y = 24.500, w = 3.700, h = 5, d = 6.500, up = true, c = "m-eyes" }) => <path className={c} d={[20 - d, 20 + d].map((x) => `M${x - w} ${y + (up ? h * 0.3 : -h * 0.22)}q${w} ${up ? -h : h * 0.86} ${w * 2} 0`).join("")} {...F} strokeWidth="2.300" />;
/** A white eye with its pupil: for looks that go somewhere. */
const White = ({ x, y, r, px = 0, py = 0, pr, w = 1.700 }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill="#fff" {...L} strokeWidth={w} />
    <circle className="m-pupil" cx={x + px} cy={y + py} r={pr} fill="currentColor" />
  </g>
);
/** A big open laugh: teeth above, a tongue below. */
const Laugh = ({ y = 28.600, w = 8.400, h = 9.600, teeth = true }) => (
  <g className="m-mouth">
    <path d={`M${20 - w} ${y}C${20 - w * 0.5} ${y + 1.300} ${20 + w * 0.5} ${y + 1.300} ${20 + w} ${y}C${20 + w + 0.200} ${y + h * 0.66} ${20 + w * 0.6} ${y + h} 20 ${y + h}S${20 - w - 0.200} ${y + h * 0.66} ${20 - w} ${y}Z`} fill="currentColor" {...L} strokeWidth="1.500" />
    {teeth && <path d={`M${20 - w + 1.500} ${y + 0.900}C${20 - w * 0.4} ${y + 1.700} ${20 + w * 0.4} ${y + 1.700} ${20 + w - 1.500} ${y + 0.900}L${20 + w - 2.100} ${y + 2.900}C${20 + w * 0.4} ${y + 3.800} ${20 - w * 0.4} ${y + 3.800} ${20 - w + 2.100} ${y + 2.900}Z`} fill="#fff" />}
    <path d={`M${20 - w * 0.54} ${y + h * 0.84}C${20 - w * 0.36} ${y + h * 0.56} ${20 + w * 0.36} ${y + h * 0.56} ${20 + w * 0.54} ${y + h * 0.84}C${20 + w * 0.3} ${y + h * 0.99} ${20 - w * 0.3} ${y + h * 0.99} ${20 - w * 0.54} ${y + h * 0.84}Z`} fill={TONGUE} />
  </g>
);
/** A little hand. */
const Hand = ({ c, x, y, r = 3 }) => <circle className={`m-hand ${c}`} cx={x} cy={y} r={r} fill="var(--f-face)" {...L} strokeWidth="1.700" />;

const MOODS = {
  // It laughs with everything it has.
  happy: (
    <>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <Shut y={23.200} />
          <Cheeks y={28.400} d={11.200} />
          <Laugh />
        </g>
      </g>
      <At x={37.500} y={10.500} s={0.95}><path className="m-a" d={SPARK} fill={GLOW} {...L} strokeWidth="1.400" /></At>
      <At x={42.500} y={19} s={0.5}><path className="m-b" d={SPARK} fill={GLOW} {...L} strokeWidth="2" /></At>
    </>
  ),
  // Its eyes turn to hearts.
  loved: (
    <>
      <At x={35.500} y={11}><path className="m-a" d={HEART} fill={RED} {...L} strokeWidth="1.500" /></At>
      <At x={41.500} y={19.500} s={0.6}><path className="m-b" d={HEART} fill={RED} {...L} strokeWidth="2.100" /></At>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <g className="m-s2"><Eyes y={24} rx={3.200} ry={4.200} /></g>
          <g className="m-s1">
            <At x={12.900} y={24} s={1.240}><path className="m-eye" d={HEART} fill={RED} {...L} strokeWidth="1.300" /></At>
            <At x={27.100} y={24} s={1.240}><path className="m-eye" d={HEART} fill={RED} {...L} strokeWidth="1.300" /></At>
          </g>
          <Cheeks y={31} d={11} o={0.7} />
          <Laugh y={31.200} w={5.600} h={6.600} teeth={false} />
        </g>
      </g>
    </>
  ),
  // It sees stars.
  excited: (
    <>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <At x={12.900} y={22.800} s={1.120}><path className="m-star" d={STAR} fill="#fff3b8" {...L} strokeWidth="1.500" /></At>
          <At x={27.100} y={22.800} s={1.120}><path className="m-star" d={STAR} fill="#fff3b8" {...L} strokeWidth="1.500" /></At>
          <Laugh y={29.400} w={8.900} h={9.400} />
        </g>
      </g>
      <path className="m-a" d="M38.300 15.500l3.600-2M35.300 11l2-3.800M39.800 20.500l4.200-.2" {...F} strokeWidth="1.900" />
      <path className="m-b" d="M4.700 11 2.700 7.200M1.700 15.500l-2.600-1.500" {...F} strokeWidth="1.900" />
    </>
  ),
  // One eye here, one eye there, and its tongue out.
  silly: (
    <>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <g transform="rotate(-9 20 28)">
            <White x={12.800} y={23.400} r={5.300} px={1.500} py={0.900} pr={2.400} />
            <White x={27.300} y={23.600} r={3.700} px={-0.900} py={-0.900} pr={1.700} />
            <path className="m-brows" d="M24 17.200q3.200-2 6.300.4" {...F} />
            <path className="m-mouth" d="M11.800 31.200C15.500 33.400 24.500 33.400 28.200 30.600 27.600 35 24.400 37.400 20 37.400S12.400 35.400 11.800 31.200Z" fill="currentColor" {...L} strokeWidth="1.500" />
            <g className="m-tongue">
              <path d="M18.200 33.600C20.200 32.800 24 32.700 25.900 33.200 26.700 37.600 26.300 42 22.700 42.300 19 42.600 17.900 38.400 18.200 33.600Z" fill={TONGUE} {...L} strokeWidth="1.500" />
              <path d="M22 34.800l.4 3.800" {...F} strokeWidth="1.300" />
            </g>
          </g>
        </g>
      </g>
    </>
  ),
  // Tucked in, up to the chin.
  cosy: (
    <>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <Shut y={25} w={3.400} h={4.600} d={5.800} />
          <Cheeks y={29.300} d={7.700} rx={2.600} ry={1.700} fill="#ee7f6a" o={0.75} />
          <path className="m-mouth" d="M17.200 29.200q1.400 2.200 2.800 0 1.400 2.200 2.800 0" {...F} strokeWidth="1.700" />
        </g>
        <g className="m-blanket">
          <path fillRule="evenodd" d="M22.500 5C20.500 7 24.500 8.200 28 10.200 34 13.600 37.500 19 37.500 26 37.500 37 31 43.300 20 43.300S2.500 37 2.500 26C2.500 17.500 7.500 10.800 14.500 8 17.500 6.800 19.500 5 22.500 5ZM20 13.800C12 13.800 7 18.800 7 25.300 7 31.300 12.400 35.300 20 35.300S33 31.300 33 25.300C33 18.800 28 13.800 20 13.800Z" fill="#c8553f" {...L} strokeWidth="1.800" />
          <path d="M20 13.800C12 13.800 7 18.800 7 25.300 7 31.300 12.400 35.300 20 35.300S33 31.300 33 25.300C33 18.800 28 13.800 20 13.800Z" fill="none" stroke="currentColor" strokeWidth="4.600" />
          <path d="M20 13.800C12 13.800 7 18.800 7 25.300 7 31.300 12.400 35.300 20 35.300S33 31.300 33 25.300C33 18.800 28 13.800 20 13.800Z" fill="none" stroke="#fff4e0" strokeWidth="2.200" />
          <path d="M4.800 35.500C11 35.800 16.500 38 20.800 42.600M35.200 35.500C31 35.900 27 37.500 23.200 40.200" {...F} strokeWidth="1.700" />
          <path d="M8 40.300l2-1.700 1.900 2.400 1.900-1.300M28.500 41l1.700-1.900 1.900.6M12.500 11.700l1.600.9 1.500-2.300M27 12l1.300-1 .9 1.900" {...F} stroke="#f2b48d" strokeWidth="1.500" />
        </g>
      </g>
      <g className="m-a"><At x={39.500} y={12} s={0.75}><path d={HEART} fill={RED} {...L} strokeWidth="1.900" /></At></g>
    </>
  ),
  // One long breath.
  peaceful: (
    <>
      <ellipse className="m-shade" cx="20" cy="43.700" rx="10" ry="1.500" fill="currentColor" opacity=".18" />
      <g className="m-all">
        <g className="m-sprout">
          <path d="M20 11C19.600 8.800 19.800 7 20.300 5.500" {...F} />
          <path d="M20 7.200C16.600 7.700 13.800 5.800 13.300 2.400 17 1.700 19.800 3.700 20 7.200ZM20.300 5.700C20.700 2 23.800-.3 27.800.4 27.400 4.300 24.200 6.500 20.300 5.700Z" fill={GLOW} {...L} strokeWidth="1.500" />
        </g>
        <Disc />
        <g className="m-look">
          <Shut y={24.800} up={false} w={4} h={5} d={6.900} />
          <path className="m-brows" d="M9.800 19.300q3.200-2 6.200-.7M30.200 19.300q-3.200-2-6.200-.7" {...F} strokeWidth="1.700" />
          <Cheeks y={30.200} d={10.800} />
          <path className="m-mouth" d="M15.200 31.400Q20 35.800 24.800 31.400" {...F} strokeWidth="2.200" />
        </g>
      </g>
      <path className="m-a" d="M36.500 32.500c2.800 1.400 6 .2 6-2 0-1.700-2.400-2.100-2.800-.6" {...F} strokeWidth="1.700" />
    </>
  ),
  // A yawn that takes the whole face.
  sleepy: (
    <>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <path className="m-s1" d="M9.200 25.300q4 3.800 7.600 1.200M30.800 25.300q-4 3.800-7.600 1.200" {...F} strokeWidth="2.300" />
          <path className="m-s2" d="M8.800 23.300l6.400 2.300M31.200 23.300l-6.400 2.300M9.200 27.400l5-1M30.800 27.400l-5-1" {...F} strokeWidth="2.100" />
          <Cheeks y={31} d={10.800} o={0.6} />
          <g className="m-mouth">
            <ellipse cx="20" cy="33" rx="2.700" ry="3" fill="currentColor" />
            <path d="M18.400 34.500c.8-1.100 2.400-1.100 3.200 0-.8 1.200-2.400 1.200-3.200 0Z" fill={TONGUE} />
          </g>
          <g className="m-tear"><At x={31.400} y={26.500} s={0.72}><path d={DROP} fill={TEAR} {...L} strokeWidth="1.700" /></At></g>
        </g>
        <g className="m-cap">
          <path d="M6 18.800C7.200 8.800 17.200 3 27 7 33 9.500 36.700 14.800 37.300 21.800 33 19 29.500 15.800 27 13.200 30 15.200 32.500 17.500 34.500 20 26.500 15 14 15 6 18.800Z" fill={GLOW} {...L} strokeWidth="1.700" />
          <path d="M5 20.300C4 17.100 5.800 15.900 8 15.300 15 12.900 25 12.900 32 15.300 34.200 16 36 17.300 35 20.300 34.300 21.900 32.600 21.500 31 20.900 24 18.500 16 18.500 9 20.900 7.400 21.500 5.700 21.900 5 20.300Z" fill="#fffaf2" {...L} strokeWidth="1.700" />
          <circle className="m-pom" cx="38" cy="23.500" r="3.200" fill="#fffaf2" {...L} strokeWidth="1.600" />
        </g>
      </g>
      <path className="m-a" d="M36.500 8.500h4.600l-4.600 5.300h4.600" {...F} strokeWidth="2" />
      <path className="m-b" d="M42.500 1h3.400l-3.400 4h3.400" {...F} strokeWidth="1.700" />
    </>
  ),
  // Eyes on the screen, one eye on the clock.
  busy: (
    <>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <path d="M18.600 24.200q1.400-1 2.800 0" {...F} />
          <White x={13} y={24.600} r={5.100} px={0.300} py={1.700} pr={2.200} w={1.900} />
          <White x={27} y={24.600} r={5.100} px={0.300} py={1.700} pr={2.200} w={1.900} />
          <path className="m-brows" d="M9.200 17 15.600 17.200M30.800 17 24.400 17.200" {...F} strokeWidth="2.300" />
          <g className="m-tongue">
            <path d="M19.500 32.200h4.200v1.500a2.100 2.100 0 0 1-4.200 0Z" fill={TONGUE} {...L} strokeWidth="1.300" />
          </g>
          <path className="m-mouth" d="M15.800 32.200H24" {...F} strokeWidth="2" />
        </g>
        <g className="m-lap">
          <path d="M8.300 35.200C8.300 34.300 9 33.700 9.900 33.700H30.100C31 33.700 31.700 34.300 31.700 35.200L33.700 43.200H6.300Z" fill="#fffaf2" {...L} strokeWidth="1.800" />
          <At x={20} y={38.800} s={0.55}><path d={HEART} fill={GLOW} /></At>
        </g>
      </g>
      <g className="m-clock">
        <circle cx="38.500" cy="10.500" r="6" fill="#fffaf2" {...L} strokeWidth="1.700" />
        <path d="M38.500 10.500l2.400 1.400" {...F} strokeWidth="1.700" />
        <path className="m-a" d="M38.500 10.500V6.400" {...F} strokeWidth="1.700" />
      </g>
    </>
  ),
  // It rolls its eyes.
  meh: (
    <>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          {[13, 27].map((x) => (
            <g key={x}>
              <circle cx={x} cy="24.800" r="4.900" fill="#fff" />
              <circle className="m-pupil" cx={x + 2.100} cy="26" r="2.300" fill="currentColor" />
              <circle cx={x} cy="24.800" r="4.900" {...F} strokeWidth="1.700" />
              <g className="m-lid">
                <path d={`M${x - 5.900} 24.200C${x - 6.200} 15.400 ${x + 6.200} 15.400 ${x + 5.900} 24.200Z`} fill="var(--f-face)" />
                <path d={`M${x - 5.900} 24.200H${x + 5.900}`} {...F} strokeWidth="2.200" />
              </g>
            </g>
          ))}
          <path className="m-mouth" d="M13.800 35.400C17.500 34.900 22 34 26 32.300" {...F} strokeWidth="2.300" />
        </g>
      </g>
      <g className="m-puff m-a"><At x={39} y={33} s={0.8}><path d={PUFF} fill="#fffaf2" {...L} strokeWidth="1.900" /></At></g>
    </>
  ),
  // It holds on to a heart, and looks up.
  missing_you: (
    <>
      <At x={37.500} y={9} s={0.7}><path className="m-a" d={HEART} fill={RED} {...L} strokeWidth="1.900" /></At>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <g className="m-eyes">
            {[12.700, 27.300].map((x) => (
              <g key={x}>
                <ellipse cx={x} cy="24.200" rx="4.500" ry="4.900" fill="currentColor" />
                <g className="m-light">
                  <circle cx={x + 1.300} cy="22.100" r="1.850" fill="#fff" />
                  <circle cx={x - 1.500} cy="26.200" r="1.050" fill="#fff" />
                </g>
              </g>
            ))}
          </g>
          <path className="m-brows" d="M8.300 17.900 14.200 15.700M31.700 17.900 25.800 15.700" {...F} strokeWidth="2" />
          <path className="m-mouth" d="M17.800 32Q20 30 22.200 32" {...F} strokeWidth="2" />
        </g>
        <g className="m-hug">
          <At x={20} y={38.200} s={1.400}><path className="m-heart" d={HEART} fill={RED} {...L} strokeWidth="1.300" /></At>
          <Hand c="m-l" x={13.200} y={38.600} r={3.100} />
          <Hand c="m-r" x={26.800} y={38.600} r={3.100} />
        </g>
      </g>
    </>
  ),
  // Is somebody there?
  lonely: (
    <>
      <path className="m-a" d="M36.500 6.500C33.800 9.500 35 14.300 39.300 15.200 41.200 15.600 43 15 44.200 13.700 40.500 13.500 37.300 10.300 36.500 6.500Z" fill={GLOW} {...L} strokeWidth="1.500" />
      <ellipse cx="20" cy="43.300" rx="12" ry="1.400" fill="currentColor" opacity=".16" />
      <g className="m-all">
        <Disc />
        <g className="m-look">
          {[13.800, 28].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="27.300" rx="4" ry="4.300" fill="#fff" />
              <ellipse className="m-pupil" cx={x + 1} cy="28.700" rx="2.700" ry="2.900" fill="currentColor" />
              <circle className="m-pupil" cx={x + 0.400} cy="27.600" r=".85" fill="#fff" />
              <ellipse cx={x} cy="27.300" rx="4" ry="4.300" {...F} strokeWidth="1.600" />
            </g>
          ))}
          <g className="m-lid">
            <path d="M8.900 26.200C8.500 21.500 18.800 20.200 18.900 23.500ZM33 26.200C33.400 21.500 23.100 20.200 23 23.500Z" fill="var(--f-face)" />
            <path d="M8.900 26.200 18.700 23.400M33 26.200 23.200 23.400" {...F} strokeWidth="2.200" />
          </g>
          <path className="m-brows" d="M9 21.200 14.800 18.300M32.800 21.200 27 18.300" {...F} strokeWidth="1.900" />
          <path className="m-mouth" d="M17.800 36.300Q20.600 34.200 23.400 36.300" {...F} strokeWidth="2.200" />
        </g>
        <g className="m-hi"><Hand c="m-l" x={5} y={34.500} r={3.100} /></g>
      </g>
    </>
  ),
  // The tears well up, and fall.
  sad: (
    <>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <g className="m-eyes">
            {[13.100, 26.900].map((x) => (
              <g key={x}>
                <ellipse cx={x} cy="25" rx="4.200" ry="5" fill="currentColor" />
                <circle cx={x - 1} cy="22.700" r="1.700" fill="#fff" />
              </g>
            ))}
          </g>
          <g className="m-pool" fill={TEAR}>
            <path d="M8.700 26.800C10 25.900 11.600 27.600 13.100 26.900 14.600 26.200 16.200 27.400 17.500 26.800 17.300 29.400 15.700 31 13.100 31S8.900 29.400 8.700 26.800Z" {...L} strokeWidth="1.400" />
            <path d="M22.500 26.800C23.800 25.900 25.400 27.600 26.900 26.900 28.400 26.200 30 27.400 31.300 26.800 31.100 29.400 29.500 31 26.900 31S22.700 29.400 22.500 26.800Z" {...L} strokeWidth="1.400" />
          </g>
          <path className="m-brows" d="M7.800 19.700 14.800 16.700M32.200 19.700 25.200 16.700" {...F} strokeWidth="2.300" />
          <g className="m-mouth">
            <path d="M14.300 37C15.300 32.900 24.700 32.900 25.700 37 23 35.800 17 35.800 14.300 37Z" fill="currentColor" {...L} strokeWidth="1.700" />
          </g>
          <g className="m-run">
            <path className="m-stream" d="M10.900 30.200C10.900 33 11 35.500 11.400 38.600L14.600 40.200C14.800 36.700 14.900 33.200 14.900 30.200Z" fill={TEAR} />
            <path className="m-stream" d="M29.100 30.200C29.100 33 29 35.500 28.600 38.600L25.400 40.200C25.200 36.700 25.100 33.200 25.100 30.200Z" fill={TEAR} />
          </g>
          <g className="m-tear"><At x={29.700} y={33.200} s={1.050}><path d={DROP} fill={TEAR} {...L} strokeWidth="1.400" /></At></g>
          <g className="m-tear m-tear--b"><At x={10.300} y={33.200} s={1.050}><path d={DROP} fill={TEAR} {...L} strokeWidth="1.400" /></At></g>
        </g>
      </g>
    </>
  ),
  // Its head steams.
  stressed: (
    <>
      <g className="m-steam m-a"><At x={36.500} y={11} s={0.95} r={24}><path d={PUFF} fill="#fffaf2" {...L} strokeWidth="1.700" /></At></g>
      <g className="m-steam m-b"><At x={3.500} y={11} s={0.95} r={-24}><path d={PUFF} fill="#fffaf2" {...L} strokeWidth="1.700" /></At></g>
      <g className="m-all">
        <Disc
          tint={
            <g fill="#ff8270">
              <path d="M4.500 26A15.500 15.500 0 0 1 35.500 26C31 22 9 22 4.500 26Z" opacity=".8" />
              <circle className="m-heat" cx="20" cy="26" r="15.500" />
            </g>
          }
        />
        <g className="m-look">
          <path className="m-eyes" d="M9.600 20.600 16.200 24.200 9.600 27.600M30.400 20.600 23.800 24.200 30.400 27.600" {...F} strokeWidth="2.500" />
          <g className="m-mouth">
            <path d="M13.200 31.200H26.800C28.600 31.200 29.600 32.500 29.400 34.200 29.200 36 28 37.200 26.400 37.200H13.600C12 37.200 10.800 36 10.600 34.200 10.400 32.500 11.400 31.200 13.200 31.200Z" fill="#fff" {...L} strokeWidth="1.700" />
            <path d="M10.800 34.200H29.200M15.200 31.400V37M20 31.400V37M24.800 31.400V37" {...F} strokeWidth="1.300" />
          </g>
        </g>
      </g>
    </>
  ),
  // Eyes everywhere, cold sweat.
  anxious: (
    <>
      <path className="m-b" d="M.7 20.500q-1.700 5.500 0 11M39.300 20.500q1.700 5.500 0 11" {...F} strokeWidth="1.900" />
      <g className="m-all">
        <Disc tint={<path d="M4.900 22.500A15.500 15.500 0 0 1 35.100 22.500C33 20.500 32 22.700 29.800 21.500 27.400 20.200 26.300 22.600 23.900 21.600 21.500 20.500 20.400 22.800 18 21.700 15.500 20.500 14.500 22.900 12 21.700 9.500 20.500 8.300 22.400 4.900 22.500Z" fill={GLOW} opacity=".75" />} />
        <g className="m-look">
          <White x={13} y={25} r={5.200} pr={1.500} />
          <White x={27} y={25} r={5.200} pr={1.500} />
          <path className="m-brows" d="M7.900 18.300Q11 15 15 16.300M32.100 18.300Q29 15 25 16.300" {...F} strokeWidth="2" />
          <path className="m-mouth" d="M12.800 34.300q1.800-2.700 3.600 0t3.600 0 3.600 0 3.600 0" {...F} strokeWidth="2.200" />
        </g>
        <g className="m-sweat"><At x={33.700} y={19} s={1.050}><path d={DROP} fill={TEAR} {...L} strokeWidth="1.400" /></At></g>
      </g>
    </>
  ),
  // Hmph.
  grumpy: (
    <>
      <g className="m-puff m-a"><At x={39.500} y={31.500} s={0.72}><path d={PUFF} fill="#fffaf2" {...L} strokeWidth="2.100" /></At></g>
      <g className="m-puff m-b"><At x={1} y={31.500} s={0.72}><path d={PUFF} fill="#fffaf2" {...L} strokeWidth="2.100" /></At></g>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <g className="m-eyes">
            {[13.300, 26.700].map((x) => (
              <g key={x}>
                <ellipse cx={x} cy="25.700" rx="3.300" ry="3.700" fill="currentColor" />
                <circle cx={x - 0.900} cy="26" r=".95" fill="#fff" />
              </g>
            ))}
          </g>
          <g className="m-brows">
            <path d="M10 18.500C12 15.500 17.600 18.500 18.300 22.600L16.500 23.800 9.500 20.800ZM30 18.500C28 15.500 22.400 18.500 21.700 22.600L23.500 23.800 30.500 20.800Z" fill="var(--f-face)" />
            <path d="M8.600 19.400 17.400 23.300M31.400 19.400 22.600 23.300" {...F} strokeWidth="3.300" />
          </g>
          <g className="m-cheeks">
            <ellipse cx="9.800" cy="31.700" rx="3.600" ry="2.900" fill={GLOW} opacity=".85" />
            <ellipse cx="30.200" cy="31.700" rx="3.600" ry="2.900" fill={GLOW} opacity=".85" />
          </g>
          <path className="m-mouth" d="M14.800 35.600C16.300 31.300 23.700 31.300 25.200 35.600M18 38.200q2 .9 4 0" {...F} strokeWidth="2.300" />
        </g>
      </g>
    </>
  ),
  // Its nose runs.
  sick: (
    <>
      <g className="m-all">
        <Disc />
        <g className="m-look">
          <g className="m-s1">
            {[12.700, 27.300].map((x) => (
              <g key={x}>
                <circle cx={x} cy="22.800" r="4.500" fill="#fff" {...L} strokeWidth="1.600" />
                <circle className="m-pupil" cx={x} cy="24.500" r="2" fill="currentColor" />
              </g>
            ))}
            <path d="M7.200 23.300C8.800 15.400 17.200 14.200 18.200 21.300ZM32.800 23.300C31.200 15.400 22.800 14.200 21.800 21.300Z" fill="var(--f-face)" />
            <path d="M7.200 23.300 18.200 21.300M32.800 23.300 21.800 21.300" {...F} strokeWidth="2.200" />
            <path d="M10.500 29.300q2.200.6 4.200-.3M29.500 29.300q-2.200.6-4.200-.3" {...F} strokeWidth="1.300" opacity=".55" />
          </g>
          <path className="m-s2" d="M8.300 22 16 25 8.700 27M31.700 22 24 25 31.300 27" {...F} strokeWidth="2.300" />
          <Cheeks y={31} d={11.300} rx={2.700} ry={1.900} o={0.9} />
          <path className="m-mouth" d="M19.800 36.600q1.300-1.600 2.700-.4" {...F} strokeWidth="2" />
          <g className="m-stick">
            <path d="M23 35.600 34.300 38.500" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
            <path d="M23 35.600 34.300 38.500" stroke="#fff" strokeWidth="2.100" strokeLinecap="round" />
            <circle cx="35.300" cy="38.700" r="2.900" fill={RED} {...L} strokeWidth="1.500" />
          </g>
          <path className="m-drip" d="M16.200 28.300C16.200 30.300 15.200 31.700 15.300 33.300 15.500 35.900 19.500 35.900 19.700 33.300 19.800 31.700 19.300 30.300 19.200 28.300Z" fill="#d5efff" {...L} strokeWidth="1.400" />
          <ellipse className="m-nose" cx="20" cy="27.700" rx="3.700" ry="2.800" fill="#ee6a5c" {...L} strokeWidth="1.600" />
          <path className="m-nose" d="M18.100 26.800c.4-.7 1-1 1.700-1" fill="none" stroke="#fff" strokeWidth="1.300" strokeLinecap="round" opacity=".9" />
        </g>
      </g>
    </>
  ),
};
// Laid out in sheets (shared/layers.jsx): what moves in a face is moved by the screen, not drawn anew by the page on every frame.
const LAID = { moves: MOOD_MOVING, round: new Set(["m-pupil"]), box: "0 0 46 46" };
const Laid = memo(function Laid({ feeling }) {
  return laid(MOODS[feeling], LAID);
});

export const hasMood = (feeling) => Object.hasOwn(MOODS, feeling ?? "");

/** How long each one's act is, with its rest (moods.css says the same: `--d`). */
const ACT = { happy: 5, loved: 5.4, excited: 4.8, silly: 5, cosy: 6.4, peaceful: 7, sleepy: 6.6, busy: 5.6, meh: 6.2, missing_you: 6, lonely: 7, sad: 5.8, stressed: 5.2, anxious: 5.2, grumpy: 5.6, sick: 6.2 };

// The quiet ones ("soft"): of all that are on the screen, one plays its act, then for a moment none does, then another.
// (One clock for all of them, so it's never two at a time, wherever they stand.)
const quiet = new Set();
let clock = 0;
let last = null;
const inSight = (node) => {
  const box = node.getBoundingClientRect();
  return box.width > 0 && box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth && !node.closest("[data-resting], .is-still");
};
function next() {
  clearTimeout(clock);
  if (last) last.dataset.life = "soft";
  if (!quiet.size) return void ((clock = 0), (last = null));
  const ready = document.hidden || calm() ? [] : [...quiet].filter((node) => node !== last && inSight(node));
  const one = ready[Math.floor(Math.random() * ready.length)] ?? null;
  last = one;
  if (one) one.dataset.life = "once";
  // (An act rests in its last third: the next one may begin then.)
  clock = setTimeout(next, one ? ACT[one.dataset.mood] * 1000 : 2600);
}

/**
 * `size`: how wide its disc is. `life`: "full" plays its act again and again, with a rest in it; "soft" plays it once in a
 * while, one after the other with all the others that are soft; "still" is a picture. `bare`: the disc alone, without
 * what's round it (very small ones). `sheets`: for one that plays again and again on a page.
 */
export function Mood({ feeling, size = 34, life = "full", bare = false, sheets = false }) {
  const root = useRef(null);
  useEffect(() => {
    const node = root.current;
    if (!node) return undefined;
    // (By hand, not by React: who plays is the clock's to say.)
    node.dataset.life = life;
    if (life !== "soft") return undefined;
    quiet.add(node);
    if (!clock) clock = setTimeout(next, 1200);
    return () => {
      quiet.delete(node);
      if (last === node) last = null;
    };
  }, [life, feeling]);
  if (!hasMood(feeling)) return null;
  const s = size / 32.600; // points to a unit of the drawing
  const [x, y, w, h] = bare ? [3.700, 9.700, 32.600, 32.600] : [0, 0, 46, 46];
  const [wide, tall] = [w, h].map((n) => Math.round(n * s * 10) / 10);
  if (sheets)
    return (
      <span ref={root} className={`us-face mood${bare ? " mood--bare" : ""}`} data-mood={feeling} data-sheets="" style={{ width: wide, height: tall, color: "var(--f-line)", "--d": `${ACT[feeling]}s` }} aria-hidden="true">
        <span className="lay mood__in" style={{ transform: `scale(${s.toFixed(4)}) translate(${-x}px, ${-y}px)` }}>
          <Laid feeling={feeling} />
        </span>
      </span>
    );
  return (
    <svg
      ref={root}
      className={`us-face mood${bare ? " mood--bare" : ""}`}
      data-mood={feeling}
      width={wide}
      height={tall}
      viewBox={`${x} ${y} ${w} ${h}`}
      style={{ color: "var(--f-line)", "--d": `${ACT[feeling]}s` }}
      aria-hidden="true"
      focusable="false"
    >
      {MOODS[feeling]}
    </svg>
  );
}
