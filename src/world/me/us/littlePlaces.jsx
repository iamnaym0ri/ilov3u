// The small days on their road (round 6): one week, fifty days, 111 ... Dear little things one could take home, each with its
// number: a birdhouse, a pinwheel, a mushroom with a door, a jar of light, a pot of clover, a tree full of wishes, two birds
// on a sign, a lantern. Drawn on a sheet from -32 -53 to 32 6.
import { LEAF, r } from "./road.jsx";
import { Glow, Live, Num, Pic, heartAt, lamp } from "./stopParts.jsx";

export const SMALL_BOX = [-32, -53, 64, 59];

/** Its number, with a small moon for months: "1 month" is a 1 and a moon. */
function Count({ p, words, x, y, h, most, fill }) {
  const [n, unit] = String(words).split(" ");
  const moon = unit?.startsWith("month");
  if (!moon) return <Num text={n} x={x} y={y} h={h} most={most} fill={fill} />;
  return (
    <>
      <Num text={n} x={x - 4.200} y={y} h={h} most={most} fill={fill} />
      <path d={`M${x + 5} ${r(y - h + 1.500)}A${r(h * 0.38)} ${r(h * 0.38)} 0 1 0 ${x + 8} ${r(y - h * 0.24)} ${r(h * 0.32)} ${r(h * 0.32)} 0 0 1 ${x + 5} ${r(y - h + 1.500)}Z`} fill={p.t("#f0b84c")} {...p.thin} strokeWidth="1" />
    </>
  );
}
const Foot = ({ p, w = 18 }) => <ellipse cx="0" cy="2.500" rx={w} ry="3" fill={p.ink} opacity=".12" />;
/** A few blades and flowers at its foot, as the season has them. */
const Tuft = ({ p, season, x = 0 }) => {
  const [, b] = LEAF[season === "spring" ? "summer" : season].map(p.t);
  return (
    <>
      <path d={`M${x - 5} 3l-2.500-6M${x - 2} 3l-.5-8M${x + 1} 3l2-6.500`} fill="none" stroke={b} strokeWidth="2" strokeLinecap="round" />
      {season !== "winter" && <path d={`M${x - 7.500}-4h.01M${x + 3.500}-5h.01`} stroke={p.t(season === "autumn" ? "#d6304f" : "#f4738b")} strokeWidth="4" strokeLinecap="round" />}
    </>
  );
};
const Snow = ({ p, d }) => <path d={d} fill={p.t("#f8fbfe")} {...p.thin} strokeWidth="1" />;

function Birdhouse({ p, season, words }) {
  return (
    <>
      <Pic>
        <Foot p={p} w={12} />
        <path d="M-2.500 3V-16H2.500V3Z" fill={p.t("#b07d4f")} {...p.line} />
        <path d="M-15-15V-35L0-47 15-35V-15Z" fill={p.t("#fff1da")} {...p.line} />
        <path d="M9-15V-40L15-35V-15Z" fill={p.t("#ecd3b3")} />
        <path d="M-15-15V-35M15-35V-15H-15" fill="none" {...p.line} />
        <path d="M-20-32C-13-38-6-44-1-50 0-51 1-51 2-50 7-44 13-38 20-32 19-29 16-28 14-30L.500-42-13-30C-16-28-19-29-20-32Z" fill={p.t("#d6304f")} {...p.line} />
        {season === "winter" && <Snow p={p} d="M-20-32C-13-38-6-44-1-50 0-51 1-51 2-50 7-44 13-38 20-32 16-31 14-36 10-36S3-44 0-44-6-37-10-36-16-31-20-32Z" />}
        <path d="M-12-17H12V-27H-12Z" fill={p.t("#fffdf9")} {...p.thin} />
        <Count p={p} words={words} x={0} y={-17.600} h={9} most={20} fill={p.t("#a81e3b")} />
        <circle cx="0" cy="-33" r="4.600" fill={p.on(0) ? "#ffdb7d" : p.t("#6b3f3a")} {...p.thin} />
        <Tuft p={p} season={season} x={-9} />
      </Pic>
      <Live box={[11, -30, 18, 16]} at={[19, -16]} move="peck">
        <path d="M14-16C11-20 13-26 18-26 20-29 25-28 25-24L28-22.500 25-21.500C25-17 20-14.500 14-16Z" fill={p.t("#7aa7d9")} {...p.thin} />
        <path d="M22.500-24.500h.01" stroke={p.ink} strokeWidth="1.700" strokeLinecap="round" />
      </Live>
      <Pic><path d="M13-14.500H25" stroke={p.ink} strokeWidth="3.400" strokeLinecap="round" /></Pic>
    </>
  );
}
function Pinwheel({ p, season, words }) {
  const wing = "M0-31C-3-38 1-45 9-46 10-40 7-34 0-31Z";
  return (
    <>
      <Pic>
        <Foot p={p} w={13} />
        <path d="M0 3V-31" {...p.line} strokeWidth="4.600" />
        <path d="M0 3V-31" stroke={p.t("#fff1da")} strokeWidth="2.200" strokeLinecap="round" />
        <Tuft p={p} season={season} x={11} />
      </Pic>
      <Live box={[-20, -51, 40, 40]} at={[0, -31]} move="spin">
        {["#d6304f", "#f7ca75", "#8f78c9", "#7fb37a"].map((colour, i) => <path key={colour} d={wing} transform={`rotate(${i * 90} 0 -31) translate(0 -31) scale(1.160) translate(0 31)`} fill={p.t(colour)} {...p.thin} />)}
      </Live>
      <Pic>
        <path d="M0-31h.01" stroke={p.ink} strokeWidth="6.600" strokeLinecap="round" />
        <path d="M0-31h.01" stroke={p.t("#fffdf9")} strokeWidth="3.800" strokeLinecap="round" />
        <path d="M-15-3V-15H15V-3Z" fill={p.t("#f0c79a")} {...p.line} />
        <Count p={p} words={words} x={0} y={-4.200} h={9.500} most={25} fill={p.t("#7d2038")} />
      </Pic>
    </>
  );
}
function Mushroom({ p, season, words }) {
  return (
    <Pic>
      <Glow p={p} y={-14} s={24} much={0.4} />
      <Foot p={p} />
      <path d="M-13 3C-9-6-11-14-10-24H10C11-14 9-6 13 3Z" fill={p.t("#fff6e8")} {...p.line} />
      <path d="M-28-20C-28-40-14-50 0-50S28-40 28-20C18-14-18-14-28-20Z" fill={p.t("#d6304f")} {...p.line} strokeWidth="1.800" />
      <path d="M-20-28C-19-37-13-42-7-44" fill="none" stroke={p.t("#f58a9c")} strokeWidth="2.800" strokeLinecap="round" />
      <path d="M-20-23h.01M19-34h.01M8-46h.01M22-22h.01" stroke={p.t("#fffaf2")} strokeWidth="6" strokeLinecap="round" />
      <path d="M-15-38C-15-43 15-43 15-38V-26C15-21-15-21-15-26Z" fill={p.t("#fffaf2")} {...p.thin} />
      <Count p={p} words={words} x={0} y={-26.500} h={11} most={25} fill={p.t("#a81e3b")} />
      <path d="M-5 3V-6C-5-12 5-12 5-6V3Z" fill={p.on(0) ? "#ffdb7d" : p.t("#8a5d44")} {...p.thin} />
      <path d="M2.500-3h.01" stroke={p.t("#8f1c36")} strokeWidth="1.900" strokeLinecap="round" />
      {season === "winter" && <Snow p={p} d="M-24-31C-19-45-9-50 0-50S19-45 24-31C19-34 17-40 12-40S4-46-1-45-10-39-14-39-20-32-24-31Z" />}
      <Tuft p={p} season={season} x={17} />
    </Pic>
  );
}
function JarOfLight({ p, season, words }) {
  const night = p.lit > 0.25 && !p.mist;
  return (
    <>
      <Pic>
        <Glow p={p} y={-22} s={27} much={0.55} colour="#ffe08f" />
        <Foot p={p} />
        <path d="M-19 3C-20-5-16-7 0-7S20-5 19 3C10 6-10 6-19 3Z" fill={p.t("#a3714a")} {...p.line} />
        <path d="M-15-4C-9-2 9-2 15-4" fill="none" stroke={p.t("#e9c9a0")} strokeWidth="2.200" strokeLinecap="round" />
        <path d="M-15-9V-31C-15-36-10-37-10-41H10C10-37 15-36 15-31V-9C15-5-15-5-15-9Z" fill={night ? "#ffeeb8" : p.t("#dff2f5")} {...p.line} strokeWidth="1.800" />
      </Pic>
      <Live box={[-15, -42, 30, 36]} at={[0, -24]} move="glow">
        <path d={`${heartAt(-6, -33, 0.5)}${heartAt(6, -30, 0.62)}${heartAt(-8, -25, 0.42)}`} fill={night ? "#ff8a5c" : p.t("#f4738b")} />
        <path d="M-1-35h.01M9-36h.01M10-25h.01M-11-31h.01" stroke={night ? "#ffb52e" : p.t("#f0b84c")} strokeWidth="2.800" strokeLinecap="round" />
      </Live>
      <Pic>
        <path d="M-15-22.500H15V-9.500H-15Z" fill={p.t("#fffdf9")} {...p.thin} />
        <Count p={p} words={words} x={0} y={-10.800} h={10} most={25} fill={p.t("#a81e3b")} />
        <path d="M-11-29C-11-32-9-33-8-34" fill="none" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" />
        <path d="M-12-41V-47H12V-41Z" fill={p.t("#d6304f")} {...p.line} />
        <path d="M-7-46.500V-41.500M0-46.500V-41.500M7-46.500V-41.500" stroke={p.t("#a81e3b")} strokeWidth="1.400" />
        <Tuft p={p} season={season} x={-24} />
      </Pic>
    </>
  );
}
function Clover({ p, season, words }) {
  const leaf = "M0-30C-7-31-12-37-9-42-6-45-1-43 0-39 1-43 6-45 9-42 12-37 7-31 0-30Z";
  return (
    <>
      <Live box={[-26, -53, 52, 48]} at={[0, -14]} move="lean">
        <path d="M0-14C1-20 0-26 0-30" {...p.line} fill="none" strokeWidth="4.600" />
        <path d="M0-14C1-20 0-26 0-30" fill="none" stroke={p.t("#4d8a54")} strokeWidth="2.400" strokeLinecap="round" />
        {[45, 135, 225, 315].map((turn) => <path key={turn} d={leaf} transform={`rotate(${turn} 0 -30)`} fill={p.t("#7fb37a")} {...p.line} />)}
        {[45, 135, 225, 315].map((turn) => <path key={turn} d="M0-32C-1-35-1-37 0-39" transform={`rotate(${turn} 0 -30)`} fill="none" stroke={p.t("#c6e2b4")} strokeWidth="2" strokeLinecap="round" />)}
      </Live>
      <Pic>
        <Foot p={p} />
        <path d="M-15-14H15L11 2C5 5-5 5-11 2Z" fill={p.t("#e0885a")} {...p.line} />
        <path d="M-18-18H18V-12H-18Z" fill={p.t("#eda274")} {...p.line} />
        <Count p={p} words={words} x={0} y={1} h={10} most={21} fill={p.t("#fffaf2")} />
        <Tuft p={p} season={season} x={23} />
      </Pic>
    </>
  );
}
function WishTree({ p, season, words }) {
  const [a, b, c] = LEAF[season === "bare" ? "autumn" : season].map(p.t);
  return (
    <>
      <Pic>
        <Foot p={p} />
        <path d="M-5 3C-2-4-3-12-4-20H4C3-12 2-4 5 3 2 4-2 4-5 3Z" fill={p.t("#9a6a4c")} {...p.line} />
        <path d="M-17-18C-28-18-31-30-22-34-23-45-11-50-4-46 3-53 16-49 17-41 28-42 32-29 24-23 18-16 5-19 0-17-6-14-13-14-17-18Z" fill={a} {...p.line} strokeWidth="1.800" />
        <path d="M-21-25C-17-21-12-21-9-24M6-24C11-20 17-21 21-26" fill="none" stroke={b} strokeWidth="2.600" strokeLinecap="round" />
        <path d="M-17-37C-15-41-12-42-9-42M5-45C8-46 11-45 13-42" fill="none" stroke={c} strokeWidth="2.400" strokeLinecap="round" />
        <path d="M-14-39H14V-26H-14Z" fill={p.t("#fffaf2")} {...p.line} />
        <Count p={p} words={words} x={0} y={-27.500} h={10} most={24} fill={p.t("#a81e3b")} />
      </Pic>
      <Live box={[-24, -22, 48, 24]} at={[0, -22]} move="sway">
        <path d="M-15-20V-13M14-21V-12M24-22" fill="none" {...p.thin} />
        <path d="M-18-13H-12V-2L-15-4.500-18-2Z" fill={p.t("#f7ca75")} {...p.thin} />
        <path d="M11-12H17V-1L14-3.500 11-1Z" fill={p.t("#cbbcf0")} {...p.thin} />
      </Live>
    </>
  );
}
function TwoBirds({ p, season, words }) {
  const bird = (x, flip, colour, belly) => (
    <g transform={`translate(${x} -29) scale(${flip ? -1 : 1} 1)`}>
      <path d="M-9-1C-13-3-15-6-16-9-12-8-10-9-8-10-7-17 3-20 7-14 9-13 11-12 13-11.500L8-8.500C8-2 1 2-9-1Z" fill={p.t(colour)} {...p.line} />
      <path d="M-1-1C5-1 7-4 7.500-8 3-8 0-5-1-1Z" fill={p.t(belly)} />
      <path d="M3.500-12h.01" stroke={p.ink} strokeWidth="2" strokeLinecap="round" />
    </g>
  );
  return (
    <>
      <Pic>
        <Foot p={p} w={14} />
        <path d="M-2.700 3V-28H2.700V3Z" fill={p.t("#b07d4f")} {...p.line} />
        <path d="M-24-27H22L28-19.500 22-12H-24C-26-12-26-27-24-27Z" fill={p.t("#fff3dc")} {...p.line} />
        <path d="M-21-15H21" stroke={p.t("#ecd3b3")} strokeWidth="2" strokeLinecap="round" />
        <Count p={p} words={words} x={-1} y={-14} h={11} most={34} fill={p.t("#7d2038")} />
        <Tuft p={p} season={season} x={9} />
      </Pic>
      <Live box={[-27, -51, 28, 26]} at={[-12, -28]} move="peck">{bird(-11, false, "#d6304f", "#ffd3da")}</Live>
      <Live box={[-1, -51, 28, 26]} at={[12, -28]} move="peck" late={-3.1}>{bird(13, true, "#8f78c9", "#efe6ff")}</Live>
      <Pic><path d={heartAt(1, -47, 0.55)} fill={p.t("#d6304f")} {...p.thin} strokeWidth="1" /></Pic>
    </>
  );
}
function Lantern({ p, season, words }) {
  return (
    <>
      <Pic>
        <Glow p={p} x={8} y={-24} s={27} much={0.5} />
        <Foot p={p} w={14} />
        <path d="M-14 3V-42C-14-50 8-50 8-43" fill="none" {...p.line} strokeWidth="5.400" />
        <path d="M-14 3V-42C-14-50 8-50 8-43" fill="none" stroke={p.t("#b07d4f")} strokeWidth="2.600" strokeLinecap="round" />
        <Tuft p={p} season={season} x={-6} />
      </Pic>
      <Live box={[-9, -46, 36, 42]} at={[8, -44]} move="swing">
        <path d="M8-44V-39" {...p.line} />
        <path d="M-3-34C0-39 4-40 8-40S16-39 19-34Z" fill={p.t("#d6304f")} {...p.line} />
        <path d="M-4-34H20V-13H-4Z" fill={lamp(p, 0, "#ffe6a8")} {...p.line} />
        <path d="M-4-13H20L16-8H0Z" fill={p.t("#d6304f")} {...p.line} />
        <Count p={p} words={words} x={8} y={-17.500} h={11} most={21} fill={p.mist ? p.ink : "#8f1c36"} />
      </Live>
    </>
  );
}

const LITTLE = { pearl: Birdhouse, stripe: Pinwheel, dot: Mushroom, heart: JarOfLight, clover: Clover, star: WishTree, pair: TwoBirds, flame: Lantern };
export function Little({ bead, ...all }) {
  const One = LITTLE[bead] ?? Birdhouse;
  return <One {...all} />;
}
