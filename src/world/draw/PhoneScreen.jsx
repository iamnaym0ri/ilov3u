// What's behind the ink on somebody's phone (round 4): their real wallpaper with the clock drawn where it stands, or soft
// empty squares where the icons usually sit; the screenshot they gave before round 4, as it is; and when they gave none, a
// plain sheet of paper in the phone's shape. Never a made-up phone. The clock is their own time.
import { useEffect, useState } from "react";
import "./screen.css";

const say = (date, tz, options) => {
  try {
    return new Intl.DateTimeFormat(undefined, { ...options, timeZone: tz }).format(date);
  } catch {
    return new Intl.DateTimeFormat(undefined, options).format(date);
  }
};

/** The clock and the date of a lock screen, for whoever is in `tz`. */
export function Clock({ tz }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 20_000);
    return () => clearInterval(timer);
  }, []);
  return (
    <span className="phone-screen__clock">
      <small>{say(now, tz, { weekday: "long", month: "long", day: "numeric" }).toLowerCase()}</small>
      <strong>{say(now, tz, { hour: "numeric", minute: "2-digit" }).replace(/\s?[ap]\.?m\.?$/i, "")}</strong>
    </span>
  );
}

const ICONS = Array.from({ length: 24 }, (_, i) => i);
export const Icons = () => (
  <>
    <span className="phone-screen__icons">{ICONS.map((i) => <i key={i} />)}</span>
    <span className="phone-screen__dock">{ICONS.slice(0, 4).map((i) => <i key={i} />)}</span>
  </>
);

/** `screen`: { url, wall, tone } (lib/drawnScreens.js), or null for paper. `bare`: only the picture, no clock and no squares. */
export default function PhoneScreen({ which = "lock", screen = null, tz, bare = false }) {
  if (screen?.url && !screen.wall) return <img className="phone-screen phone-screen--real" src={screen.url} alt="" draggable="false" />;
  return (
    <span className="phone-screen" data-which={which} data-paper={screen?.url ? undefined : ""} data-tone={screen?.url ? (screen.tone ?? "dark") : "dark"} aria-hidden="true">
      {screen?.url ? <img className="phone-screen__wall" src={screen.url} alt="" draggable="false" /> : <Flecks />}
      {!bare && (which === "home" ? <Icons /> : <Clock tz={tz} />)}
    </span>
  );
}

// The paper's own fibres: a few short threads and dots, always the same ones.
const FLECKS = Array.from({ length: 46 }, (_, i) => [((i * 389) % 997) / 9.97, ((i * 613 + 71) % 991) / 4.57, i % 3, (i * 47) % 180]);
const Flecks = () => (
  <svg className="phone-screen__flecks" viewBox="0 0 100 217" preserveAspectRatio="xMidYMid slice">
    {FLECKS.map(([x, y, kind, turn], i) => (
      <path key={i} d={kind ? "M0 0q1.400-.7 2.600.2" : "M0 0h.1"} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn})`} stroke={kind === 1 ? "#a9b4d2" : "#75829f"} />
    ))}
  </svg>
);
