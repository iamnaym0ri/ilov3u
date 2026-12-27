// The places on their road (round 4): every day worth stopping for is somewhere, not a dot. A small one is a milestone with
// its number cut into the stone; a big one is a little building that suits its charm: a shop for the cake, a pond for the
// boat, a tower for the moon. What hasn't come yet is the same place asleep in the mist, dotted, and it's built from the
// ground up as the day comes nearer. Every one stands on 0 0 in a box from -50 -84 to 50 8.
import { memo } from "react";
import { Bead, Charm } from "./charms.jsx";
import { BigTree, Bush, House, LEAF, at, r } from "./road.jsx";

const KIND = {
  heart: "gate", ring: "gate", swans: "pond", boat: "pond", shell: "pond", moon: "tower", star: "tower", comet: "tower", rocket: "tower",
  key: "home", house: "home", lantern: "home", cake: "shop", teapot: "shop", record: "shop", camera: "shop", guitar: "shop", book: "shop", umbrella: "shop",
  tree: "tree", balloon: "tree", sprout: "plinth", crown: "plinth", mountain: "plinth", diamond: "plinth",
};
/** Where the charm belongs on each: its middle and its size. */
const SPOT = { gate: [0, -34, 40], pond: [0, -21, 44], tower: [0, -66, 34], home: [31, -24, 30], shop: [0, -57, 38], tree: [1, -38, 40], plinth: [0, -45, 50] };

const Gate = ({ p, season }) => (
  <>
    <path d="M-20 4C-12 0 12 0 20 4 12 7-12 7-20 4Z" fill={p.t("#e9dcc6")} />
    <path d="M-28 2V-42C-28-72 28-72 28-42V2" fill="none" {...p.line} strokeWidth="9.400" />
    <path d="M-28 2V-42C-28-72 28-72 28-42V2" fill="none" stroke={p.t("#fff3e2")} strokeWidth="5.800" strokeLinecap="round" />
    <path d="M-38-36C-45-40-42-50-35-49-39-58-29-66-22-61-19-72-5-76 1-68 9-76 23-71 24-61 33-65 42-55 36-48 43-47 44-37 37-35 33-30 26-33 26-39 23-50 12-56 0-56S-23-50-26-39C-26-32-33-31-38-36Z" fill={p.t(LEAF[season === "spring" ? "summer" : season][0])} {...p.line} />
    <path d="M-34-42c3 2 6 1.500 8-.5M-20-56c3 1.500 6 .5 8-2M8-61c3 1.800 6 1.800 9 0M26-46c3 1.500 5 1.500 8 0" fill="none" stroke={p.t(LEAF[season === "spring" ? "summer" : season][1])} strokeWidth="2.200" strokeLinecap="round" />
    <path d="M-31-55h.01M-11-65h.01M14-66h.01M31-55h.01M-36-43h.01M37-42h.01" stroke={p.t(season === "winter" ? "#ffffff" : "#f4738b")} strokeWidth="6" strokeLinecap="round" />
    <path d="M0-54V-50" stroke={p.t("#c32344")} strokeWidth="2" />
  </>
);

const Pond = ({ p, season }) => (
  <>
    <path d="M-44-4C-46-14-24-19-2-18 24-20 46-14 45-4 44 5 18 8-4 7-26 8-42 4-44-4Z" fill={p.t(season === "winter" ? "#cfe6f3" : "#7fc0de")} {...p.line} />
    <path d="M-32 0h12M10 3h14M22-9h12M-28-9h8" stroke={p.t("#eaf7fc")} strokeWidth="1.800" strokeLinecap="round" />
    <path d="M36-6C35-18 36-26 38-33M41-5C41-14 43-20 47-25M-39-5C-40-16-41-22-44-28" fill="none" stroke={p.t("#5a8a56")} strokeWidth="2.400" strokeLinecap="round" />
    <path d="M37-32c-2.500-3 .5-10 2-9.500S41-34 37-32ZM-44.500-27c-3-2.500-1-9.500 .8-9.500S-41-29-44.500-27Z" fill={p.t("#a8643c")} {...p.thin} />
  </>
);

const Tower = ({ p }) => (
  <>
    <path d="M-20 2-14.500-38H14.500L20 2Z" fill={p.t("#fff1da")} {...p.line} />
    <path d="M-16.800-20H16.800L18-12H-18Z" fill={p.t("#ecd3b3")} />
    <path d="M-6.500 2V-9C-6.500-16 6.500-16 6.500-9V2Z" fill={p.t("#5a4a8a")} {...p.line} />
    <path d="M-4.500-25C-4.500-32 4.500-32 4.500-25V-22H-4.500Z" fill={p.on(0) ? "#ffd977" : p.t("#a5cfe2")} {...p.thin} />
    <path d="M-19-38C-19-58 19-58 19-38Z" fill={p.t("#8f78c9")} {...p.line} />
    <path d="M-13-43C-10-50-5-52 0-52.500" fill="none" stroke={p.t("#cbbcf0")} strokeWidth="2.400" strokeLinecap="round" />
    <path d="M-21-38H21" {...p.line} strokeWidth="3" />
    <path d="M-20 2-14.500-38H14.500L20 2Z" fill="none" {...p.line} />
  </>
);

const Shop = ({ p, snow }) => (
  <>
    <path d="M-34 2V-30H34V2Z" fill={p.t("#fff6e8")} {...p.line} />
    <path d="M-34-6H34V2H-34Z" fill={p.t("#e8d2b4")} />
    <path d="M-27-7V-22H1V-7Z" fill={p.on(0) ? "#ffe08f" : p.t("#b7dbe8")} {...p.thin} strokeWidth="1.500" />
    <path d="M-13-22V-7" {...p.thin} />
    <path d="M9 2V-15C9-21 25-21 25-15V2Z" fill={p.t("#8f1c36")} {...p.line} />
    <path d="M14-9h6" stroke={p.t("#ffd56b")} strokeWidth="1.800" strokeLinecap="round" />
    <path d="M-39-38H39L42-25C38-19 31-19 28-25 25-19 17-19 14-25 11-19 3-19 0-25-3-19-11-19-14-25-17-19-25-19-28-25-31-19-38-19-42-25Z" fill={p.t("#fff8ee")} {...p.line} />
    <path d="M-39-38H-25L-28-25C-31-19-38-19-42-25ZM-13-38H0V-25C-3-19-11-19-14-25ZM13-38H26L28-25C25-19 17-19 14-25Z" fill={p.t("#d6304f")} />
    <path d="M-39-38H39L42-25C38-19 31-19 28-25 25-19 17-19 14-25 11-19 3-19 0-25-3-19-11-19-14-25-17-19-25-19-28-25-31-19-38-19-42-25Z" fill="none" {...p.line} />
    {snow && <path d="M-41-37C-38-43-28-41-22-42S-6-40 0-42 18-40 24-42 38-42 41-37C36-34 30-37 24-35S8-37 0-35-18-37-24-35-37-34-41-37Z" fill={p.t("#f8fbfe")} {...p.thin} />}
    <path d="M0-57m-20 0a20 20 0 1 0 40 0a20 20 0 1 0-40 0" fill={p.t("#fffaf2")} {...p.line} />
  </>
);

const Home = ({ p, season }) => (
  <>
    <House p={p} season={season} kind="red" x={-11} y={1} s={0.78} />
    <path d="M31 2V-48M31-44H44" {...p.line} strokeWidth="5" />
    <path d="M31 2V-48M31-44H44" stroke={p.t("#c98f5c")} strokeWidth="2.200" strokeLinecap="round" />
  </>
);

const Plinth = ({ p, season }) => (
  <>
    <path d="M-34 4V-4H34V4Z" fill={p.t("#d5cbd6")} {...p.line} />
    <path d="M-25-4V-11H25V-4Z" fill={p.t("#e3dbe3")} {...p.line} />
    <path d="M-17-11C-14-15-14-19-15-23H15C14-19 14-15 17-11Z" fill={p.t("#f1ebf0")} {...p.line} />
    <Bush p={p} season={season} x={-35} y={5} s={0.62} />
    <Bush p={p} season={season} x={36} y={5} s={0.56} />
  </>
);

const DRAW = { gate: Gate, pond: Pond, tower: Tower, shop: Shop, home: Home, plinth: Plinth, tree: ({ p, season }) => <BigTree p={p} season={season} x={0} y={2} s={0.98} /> };

/** The number cut into a milestone: "77"; months have a small moon under theirs, years a star. */
function Stone({ p, season, words }) {
  const [n, unit] = String(words).split(" ");
  const size = n.length > 4 ? 10.5 : n.length > 3 ? 12 : 15;
  return (
    <>
      <path d="M-19 2V-25C-19-41 19-41 19-25V2Z" fill={p.t("#dcd3dc")} {...p.line} />
      <path d="M-15-5V-24C-15-31-9-34.500-2-35" fill="none" stroke={p.t("#f4eef4")} strokeWidth="2.600" strokeLinecap="round" />
      <path d="M19-14V2H9C15-1 16-8 15-17Z" fill={p.t("#bfb3c2")} />
      <path d="M-19 2V-25C-19-41 19-41 19-25V2Z" fill="none" {...p.line} />
      <text x="0" y={unit ? -14.500 : -12} textAnchor="middle" fill={p.ink} style={{ font: `800 ${size}px var(--font-ui)`, letterSpacing: "-.02em" }}>
        {n}
      </text>
      {unit?.startsWith("month") && <path d="M1.500-12.500A5 5 0 1 0 5-4.500 4.200 4.200 0 0 1 1.500-12.500Z" fill={p.ink} />}
      {unit && !unit.startsWith("month") && <path d="M0-13l1.500 3 3.300.500-2.400 2.300.6 3.300L0-5.400-3-3.900l.6-3.300-2.400-2.300 3.300-.5Z" fill={p.ink} />}
      {season === "winter" ? <path d="M-20-24C-18-38-8-38 0-37S17-38 20-24C15-29 12-26 8-29S-3-27-8-30-15-28-20-24Z" fill={p.t("#f8fbfe")} {...p.thin} /> : <path d="M-23 3C-24-3-19-6-16-3-14-8-8-6-9 0M12 3C12-3 17-5 19-1 23-4 27 0 24 3" fill={p.t(LEAF[season === "spring" ? "summer" : season][1])} {...p.thin} />}
    </>
  );
}

const share = (v, of) => `${r((v / of) * 100)}%`;
/** A charm or a bead on its place in the box of a landmark. */
const Set = ({ x, y, size, children }) => (
  <span className="place__charm" style={{ left: share(x + 50 - size / 2, 100), top: share(y + 84 - size / 2, 92), width: share(size, 100) }}>
    {children}
  </span>
);

/** One place. `m`: the milestone; `p`: the pens of the hour (road.jsx) or of the mist (`ghost`). */
function Art({ m, p, season, ghost }) {
  const kind = KIND[m.charm] ?? "plinth";
  const Draw = m.big ? DRAW[kind] : Stone;
  const [x, y, size] = m.big ? SPOT[kind] : [0, -39, 19];
  return (
    <>
      <svg viewBox="-50 -84 100 92" aria-hidden="true" focusable="false">
        {!ghost && <ellipse cx="0" cy="3" rx={m.big ? 42 : 24} ry={m.big ? 5.500 : 4} fill={p.ink} opacity=".12" />}
        <Draw p={p} season={season} words={m.short} snow={season === "winter"} />
      </svg>
      <Set x={x} y={y} size={size}>
        {m.big ? <Charm name={m.charm} size="100%" ghost={ghost} /> : <Bead name={m.bead} size="100%" ghost={ghost} />}
      </Set>
    </>
  );
}

/**
 * A place on their road. `built`: 1 when it's theirs; less for one ahead: how much of the way to it is behind them, which
 * is how high it has been built (`mist`: the pens it's sketched with).
 */
export const Landmark = memo(function Landmark({ m, p, season, built = 1, mist = null }) {
  if (built >= 1)
    return (
      <span className="place" data-big={m.big || undefined} aria-hidden="true">
        <Art m={m} p={p} season={season} />
      </span>
    );
  return (
    <span className="place" data-big={m.big || undefined} data-ahead="" aria-hidden="true">
      <Art m={m} p={mist} season={season} ghost />
      {built > 0.06 && (
        <span className="place__built" style={{ height: `${r((0.1 + built * 0.8) * 100)}%` }}>
          <span className="place">
            <Art m={m} p={p} season={season} />
          </span>
        </span>
      )}
    </span>
  );
});

/** Pens for what isn't there yet: every colour mostly mist, every line a row of dots. */
export function mistPens(p, night) {
  const line = { stroke: night ? "#5b4a78" : "#b0637c", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round", strokeDasharray: ".1 3.9" };
  return { ...p, t: () => (night ? "#c3c9ea" : "#ffffff"), ink: night ? "#5b4a78" : "#a85a74", lit: 0, on: () => false, lamp: false, line, thin: { ...line, strokeWidth: 1.4 } };
}

/** Where the far stretches are folded away: the road goes into a small hill, and out again on the other side. */
export const Tunnel = ({ p, colour, x, y }) => (
  <g {...at(x, y)}>
    <path d="M-62 14C-64-14-40-40-6-41 32-42 62-16 62 14Z" fill={colour} {...p.line} />
    <path d="M-46-6C-38-20-24-28-8-30" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".28" />
    <path d="M-19 15V-4C-19-24 19-24 19-4V15Z" fill={p.t("#e9dce0")} {...p.line} />
    <path d="M-13 15V-3C-13-17 13-17 13-3V15Z" fill={p.t("#5b3a4c")} {...p.line} strokeWidth="1.300" />
    <path d="M-36 6l-2-6M-33 6l.5-8M-30 6l3-5M36 8l-2-6M39 8l.5-8M42 8l3-5" fill="none" stroke={p.ink} strokeWidth="1.500" strokeLinecap="round" opacity=".45" />
  </g>
);
