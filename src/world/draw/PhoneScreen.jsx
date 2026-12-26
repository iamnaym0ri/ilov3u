// The partner's phone behind the ink (request 503): the screenshot they gave, or a drawn lock or home
// screen in our own shapes (nobody's icons). The clock is their own time.
import { useEffect, useState } from "react";

const say = (date, tz, options) => {
  try {
    return new Intl.DateTimeFormat(undefined, { ...options, timeZone: tz }).format(date);
  } catch {
    return new Intl.DateTimeFormat(undefined, options).format(date);
  }
};
const ICONS = [
  "M12 18s-6-3.7-6-7.4C6 8.3 9.5 7.3 12 10c2.5-2.7 6-1.7 6 .6 0 3.7-6 7.4-6 7.4z",
  "M6 8h12v8H6zM6 8.5l6 4.5 6-4.5",
  "M12 6v12M6 12h12",
  "M7 6.5h10v11H7zM9.5 10h5M9.5 13.5h5",
  "M9 16.5V7.5l8-1.5v9M9 16.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM17 15a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
  "M12 6.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11zM12 9v3l2 1.5",
  "M5.5 16l4-5 3 3.5 2-2 4 3.5M15.5 9h.01",
  "M12 6c1 3 2.5 4.5 6 6-3.5 1.5-5 3-6 6-1-3-2.5-4.5-6-6 3.5-1.5 5-3 6-6z",
];

export default function PhoneScreen({ which, picture = null, tz }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 20_000);
    return () => clearInterval(timer);
  }, []);
  if (picture) return <img className="phone-screen phone-screen--real" src={picture} alt="" draggable="false" />;
  const time = say(now, tz, { hour: "numeric", minute: "2-digit" }).replace(/\s?[ap]\.?m\.?$/i, "");
  return (
    <div className="phone-screen" data-which={which} aria-hidden="true">
      {which === "lock" ? (
        <div className="phone-screen__lock">
          <small>{say(now, tz, { weekday: "long", month: "long", day: "numeric" }).toLowerCase()}</small>
          <strong>{time}</strong>
          <i />
        </div>
      ) : (
        <>
          <div className="phone-screen__bar">{time}</div>
          <div className="phone-screen__icons">
            {Array.from({ length: 16 }, (_, i) => (
              <span key={i} data-tone={(i * 5) % 6}>
                <svg viewBox="0 0 24 24"><path d={ICONS[i % ICONS.length]} /></svg>
              </span>
            ))}
          </div>
          <div className="phone-screen__dock">
            {[0, 1, 4, 7].map((i) => (
              <span key={i} data-tone={i % 6}>
                <svg viewBox="0 0 24 24"><path d={ICONS[i]} /></svg>
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
