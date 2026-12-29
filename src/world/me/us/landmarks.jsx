// The places on their road (round 4; anew in round 6): every day worth stopping for is somewhere, not a dot, and one knows it
// from far off. A year is the grandest (yearPlaces.jsx), then the hundreds and the halves (hundredPlaces.jsx), the days
// everybody has and their own (feastPlaces.jsx); the small ones are dear little things with their number (littlePlaces.jsx).
// What hasn't come yet is the same place asleep in the mist, dotted, and it's built from the ground up as the day comes
// nearer. `landmarkSize(row)`: how large each is, in units of the road; every one stands on 0 0 in the middle of it.
import { memo } from "react";
import { Charm } from "./charms.jsx";
import { FEAST_BOX, Feast, Pavilion } from "./feastPlaces.jsx";
import { HUNDRED_BOX, HalfMoon, Hundred, movesLike } from "./hundredPlaces.jsx";
import { Little, SMALL_BOX } from "./littlePlaces.jsx";
import { moodOf } from "./occasions.js";
import { BigTree, House, LEAF, r } from "./road.jsx";
import { Pic, Shade, Sheet } from "./stopParts.jsx";
import { Thousand, YEAR_BOX, Year } from "./yearPlaces.jsx";

/** What each of their own charms lives in; the others hang in the pavilion. */
const KIND = {
  ring: "gate", swans: "pond", boat: "pond", shell: "pond", moon: "tower", star: "tower", comet: "tower", rocket: "tower", plane: "tower",
  key: "home", house: "home", lantern: "home", paw: "home", cake: "shop", teapot: "shop", record: "shop", camera: "shop", guitar: "shop", book: "shop", umbrella: "shop",
  tree: "tree", balloon: "tree", sprout: "tree",
};
/** Where the charm belongs on each: its middle and its size. */
const SPOT = { gate: [0, -33, 40], pond: [0, -21, 44], tower: [0, -66, 34], home: [29, -23, 25], shop: [0, -57, 38], tree: [1, -49, 38], pavilion: [0, -29, 36] };

/** The gate of roses, the very one they went through on the first day (places.jsx draws it from the side). */
const ROSES = [[-29, -28, 4.2], [-30, -38, 5.6], [-28, -48, 6.8], [-22, -57, 7.6], [-13, -64, 8.2], [-2, -67, 8.4], [9, -65, 8.2], [19, -59, 7.6], [26, -50, 6.8], [30, -40, 5.8], [29, -30, 4.4]];
const round = (list, stroke, more) => list.map(([x, y, s]) => <path key={`${x}${y}`} d={`M${x} ${y}h.01`} stroke={stroke} strokeWidth={r(Math.max(1, s * 2 + more))} strokeLinecap="round" />);
const Gate = ({ p, season, ghost }) => {
  const [a, b] = LEAF[season === "spring" ? "summer" : season].map(p.t);
  const [rose, light] = season === "winter" ? ["#ffffff", "#dfe9f2"] : ["#f4738b", "#ffd3da"];
  const buds = ROSES.filter((_, i) => i % 2).map(([x, y]) => [x * 0.98, y - 1, 4.2]);
  return (
    <>
      <path d="M-20 4C-12 0 12 0 20 4 12 7-12 7-20 4Z" fill={p.t("#e9dcc6")} />
      <path d="M-28 2V-36C-28-74 28-74 28-36V2" fill="none" {...p.line} strokeWidth="9" />
      <path d="M-28 2V-36C-28-74 28-74 28-36V2" fill="none" stroke={p.t("#fff6e8")} strokeWidth="5.500" strokeLinecap="round" />
      {ghost ? (
        <path d="M-35-28C-42-40-34-58-24-66-10-77 12-77 24-67 36-57 42-40 35-29" fill="none" {...p.line} />
      ) : (
        <>
          {round(ROSES, p.ink, 3.4)}
          {round(ROSES, a, 0)}
          <path d={ROSES.map(([x, y, s]) => `M${r(x - s * 0.55)} ${r(y + s * 0.35)}q${r(s * 0.5)} ${r(s * 0.4)} ${r(s)} 0`).join("")} fill="none" stroke={b} strokeWidth="1.800" strokeLinecap="round" />
          {round(buds, p.ink, 2.600)}
          {round(buds, p.t(rose), 0)}
          {round(buds.map(([x, y]) => [x, y, 1.500]), p.t(light), 0)}
        </>
      )}
      <path d="M0-58V-50" stroke={p.t("#c32344")} strokeWidth="2" />
    </>
  );
};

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
    {/* The spike on the roof that carries what stands up there. */}
    <path d="M0-52V-63" {...p.line} strokeWidth="4.600" />
    <path d="M0-52V-63" stroke={p.t("#f0b84c")} strokeWidth="2" strokeLinecap="round" />
    <path d="M-6-52C-5.500-56.500 5.500-56.500 6-52Z" fill={p.t("#f0b84c")} {...p.thin} />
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
    <House p={p} season={season} kind="red" x={-17} y={1} s={0.72} />
    {/* The post by the gate, and what hangs from its arm. */}
    <path d="M44 2V-49M44-44H29M44-35 36-44" fill="none" {...p.line} strokeWidth="5" />
    <path d="M44 2V-49M44-44H29M44-35 36-44" fill="none" stroke={p.t("#c98f5c")} strokeWidth="2.200" strokeLinecap="round" />
    <path d="M29-43V-32" stroke={p.ink} strokeWidth="1.600" strokeLinecap="round" />
  </>
);

const DRAW = { gate: Gate, pond: Pond, tower: Tower, shop: Shop, home: Home, tree: ({ p, season }) => (
  <>
    <BigTree p={p} season={season} x={0} y={2} s={0.98} />
    {/* The cord it hangs on in the crown, tied twice. */}
    <path d="M-11-76.500 1-66.500 13-76.500" fill="none" stroke={p.t("#c32344")} strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M-13.500-78l5 3M-9-79l-4 5M15.500-78l-5 3M11-79l4 5" stroke={p.t("#c32344")} strokeWidth="1.700" strokeLinecap="round" />
  </>
) };

const OWN_BOX = [-50, -84, 100, 92];
/** A day of their own: the building that suits its charm, and the charm on it. (Day one is the gate with the heart.) */
function Own({ m, p, season, ghost }) {
  const first = m.day === 1;
  const kind = first ? "gate" : (KIND[m.charm] ?? "pavilion");
  const Draw = DRAW[kind];
  const [x, y, size] = SPOT[kind];
  const share = (v, of) => `${r((v / of) * 100)}%`;
  return (
    <>
      {Draw ? (
        <Pic>
          {!ghost && <Shade p={p} w={42} h={5.500} />}
          <Draw p={{ ...p, foot: false }} season={season} snow={season === "winter"} ghost={ghost} />
        </Pic>
      ) : (
        <Pavilion p={p} />
      )}
      <span className="place__charm" data-lead="" data-on={kind} style={{ left: share(x + 50 - size / 2, 100), top: share(y + 84 - size / 2, 92), width: share(size, 100) }}>
        <Charm name={first ? "heart" : m.charm} size="100%" ghost={ghost} />
      </span>
    </>
  );
}

/** What stands there: [the sheet it's drawn on, the drawing, its burst and its motion when it's tapped (celebrate.jsx)]. */
function standsAt(m) {
  const mood = moodOf(m);
  if (m.day === 1) return [OWN_BOX, Own, "petals", "ring"];
  if (mood === "year") return [YEAR_BOX, YearOf, "stars", "hop"];
  if (mood === "hundred") return m.day % 1000 === 0 ? [YEAR_BOX, ThousandOf, "stars", "hop"] : [HUNDRED_BOX, HundredOf, ["hearts", "stars", "drops", "petals", "notes", "hearts", "hearts", "stars"][Math.max(0, m.day / 100 - 1) % 8 | 0], movesLike(m.day)];
  if (mood === "half") return [HUNDRED_BOX, HalfOf, "stars", "ring"];
  if (m.occasion) return [FEAST_BOX, Feast, { birthday: "confetti", newyear: "stars", halloween: "bats", christmas: "snow" }[mood] ?? (m.occasion === "valentine" ? "petals" : "hearts"), { boyfriend: "up", valentine: "up", girlfriend: "ring" }[m.occasion] ?? "hop"];
  if (mood === "own") return [KIND[m.charm] ? OWN_BOX : FEAST_BOX, Own, "hearts", "ring"];
  return [SMALL_BOX, LittleOf, "sparks", "hop"];
}
const yearsOf = (m) => Number(/^\d+/.exec(m.short)?.[0]) || 1;
const YearOf = ({ m, ...all }) => <Year {...all} n={yearsOf(m)} />;
const HalfOf = ({ m, ...all }) => <HalfMoon {...all} n={Math.floor(yearsOf(m) / 12)} />;
const HundredOf = ({ m, ...all }) => <Hundred {...all} n={m.day} />;
const ThousandOf = ({ m, ...all }) => <Thousand {...all} text={m.day.toLocaleString("en-GB")} />;
const LittleOf = ({ m, ...all }) => <Little {...all} bead={m.bead} words={m.short} />;

/** How large the place of `row` is on the road (WIDE units across): { w, h, foot }: `foot`: so far under the line it stands on. */
export function landmarkSize(row) {
  const [[, y, w, h]] = standsAt(row);
  return { w, h, foot: h + y };
}
/** What happens when it's tapped: { burst, move }. */
export const momentOf = (row) => (([, , burst, move]) => ({ burst, move }))(standsAt(row));

function Art({ m, p, season, ghost = false }) {
  const [box, Draw] = standsAt(m);
  return (
    <Sheet.Provider value={box}>
      <Draw m={m} p={p} season={season} ghost={ghost} />
    </Sheet.Provider>
  );
}

/**
 * A place on their road. `built`: 1 when it's theirs; less for one ahead: how much of the way to it is behind them, which
 * is how high it has been built (`mist`: the pens it's sketched with).
 */
export const Landmark = memo(function Landmark({ m, p, season, built = 1, mist = null }) {
  const { w, h } = landmarkSize(m);
  const place = (more, children) => (
    <span className="place st-place" data-big={m.big || undefined} style={{ aspectRatio: `${w} / ${h}` }} aria-hidden="true" {...more}>
      {children}
    </span>
  );
  if (built >= 1) return place({}, <Art m={m} p={p} season={season} />);
  return place(
    { "data-ahead": "", style: { aspectRatio: `${w} / ${h}`, "--st-mist": mist?.ink } },
    <>
      <Art m={m} p={mist} season={season} ghost />
      {built > 0.06 && (
        <span className="place__built" style={{ height: `${r((0.1 + built * 0.8) * 100)}%` }}>
          {place({}, <Art m={m} p={p} season={season} />)}
        </span>
      )}
    </>,
  );
});

/** Pens for what isn't there yet: every colour mostly mist, every line a row of dots. */
export function mistPens(p, night) {
  const line = { stroke: night ? "#5b4a78" : "#b0637c", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round", strokeDasharray: ".1 3.9" };
  return { ...p, mist: true, foot: false, t: () => (night ? "#c3c9ea" : "#ffffff"), ink: night ? "#5b4a78" : "#a85a74", lit: 0, on: () => false, lamp: false, line, thin: { ...line, strokeWidth: 1.4 } };
}
