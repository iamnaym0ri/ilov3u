// "moving in", small: one line on home and on Us, with the next thing looking out of its box and how far they are. A tap opens the
// whole list; its x is "not now" (steps.js RESTS). What was done since this phone last looked has its moment here, one after the other,
// and then it's the next one's turn. Once it's over nothing is left of it, only the spare key may still ask, now and then (needOf).
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { haptic } from "../../lib/native.js";
import { said } from "../../lib/said.js";
import { still } from "../../shared/edit/motion.js";
import { aboutOf } from "./about.js";
import { One } from "./Duo.jsx";
import { nextOf } from "./steps.js";
import { BoxBack, BoxFront, Thing } from "./things.jsx";

/** How long a moment is read, and how many of them one sits through; more than that is said in one. */
const MOMENT_MS = 3200;
const MOST = 2;

/** True while the card can really be seen: on the screen, the app in front, nothing over it. */
function useSeen(ref, on) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!on || !ref.current) return setSeen(false);
    let inView = false;
    const look = () => setSeen(inView && !document.hidden && !document.documentElement.classList.contains("edit-sheet-open") && !document.querySelector(".jy, .app-lock"));
    const watch = new IntersectionObserver(([entry]) => ((inView = entry.isIntersecting), look()), { threshold: 0.6 });
    watch.observe(ref.current);
    const timer = setInterval(look, 500);
    return () => (watch.disconnect(), clearInterval(timer));
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
  return seen;
}

/** The box with what comes next looking out of it; `out`: it has just come out. At the end the two of them are what's in it. */
const Peek = ({ of, about, out, duo }) => (
  <span className="fs-peek" data-out={out || undefined} data-thing={of}>
    <BoxBack />
    {duo ? (
      <span className="fs-peek__duo" key="duo">
        <One who="lt" look="happy" act="sway" />
        <One who="three" look="happy" act="sway" />
      </span>
    ) : (
      <span className="fs-peek__thing" key={of}>
        <Thing of={of} about={about} />
      </span>
    )}
    <BoxFront />
  </span>
);

const Cross = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <path d="m5.500 5.500 9 9M14.500 5.500l-9 9" />
  </svg>
);

/** `quiet`: the tour is on: the card is there, and says nothing new meanwhile. */
export default function Card({ firsts, quiet = false, onOpen }) {
  const { list, show, early, news, need, facts, told, later } = firsts;
  const navigate = useNavigate();
  const card = useRef(null);
  const [moment, setMoment] = useState(null); // { key } or { key, many }: what's being said right now
  const [leaving, setLeaving] = useState(false);
  const seen = useSeen(card, Boolean(show) && !quiet);
  const waiting = news.join();
  const notNow = () => {
    haptic("light");
    setLeaving(true);
    setTimeout(later, still() ? 0 : 260);
    said({ title: "another time", text: "it waits in the settings", mark: "out", to: "/world/me/settings" });
  };

  // One moment after the other, as long as somebody is looking.
  useEffect(() => {
    if (!seen || !waiting || moment) return undefined;
    const timer = setTimeout(() => {
      const all = waiting.split(",");
      setMoment(all.length > MOST ? { key: all.at(-1), many: all.length, keys: all } : { key: all[0], keys: [all[0]] });
      haptic("light");
    }, 700);
    return () => clearTimeout(timer);
  }, [seen, waiting, moment]);
  useEffect(() => {
    if (!moment) return undefined;
    const timer = setTimeout(() => (told(moment.keys), setMoment(null)), MOMENT_MS);
    return () => clearTimeout(timer);
  }, [moment, told]);

  if (!show && need)
    return (
      <section className="fs-card" data-leaving={leaving || undefined} aria-label={need.label}>
        <button type="button" className="fs-card__open" onClick={() => (haptic("light"), navigate(need.go))}>
          <span className="fs-card__lone">
            <Thing of={need.key} />
          </span>
          <span className="fs-card__words">
            <b>{need.label}</b>
            <small>{need.why}</small>
          </span>
        </button>
        <button type="button" className="fs-card__away" aria-label="not now" onClick={notNow}>
          <Cross />
        </button>
      </section>
    );
  if (!show && !early) return null;

  const [done, of] = show ? [list.filter((step) => step.done).length, list.length] : [early.done, early.of];
  const party = show === "party" && !moment;
  const step = moment ? list.find((one) => one.key === moment.key) : show ? nextOf(list) : early;
  const [line, small] = party
    ? ["you’re all moved in", "come and see"]
    : moment
      ? [moment.many ? `${moment.many} more are unpacked` : step.label, moment.many ? "come and see" : step.told]
      : [step.label, `moving in · ${done} of ${of}`];
  return (
    <section ref={card} className="fs-card" data-moment={Boolean(moment) || undefined} data-party={party || undefined} data-leaving={leaving || undefined} aria-label="moving in">
      <button type="button" className="fs-card__open" aria-haspopup="dialog" onClick={() => (haptic("light"), onOpen())}>
        <Peek of={step?.key} about={aboutOf(step?.key, facts)} out={Boolean(moment)} duo={party} />
        <span className="fs-card__words" key={`${step?.key}${moment ? "!" : ""}`}>
          <b>
            {!moment && !party && <span className="sr-only">next: </span>}
            {line}
          </b>
          <small>{small}</small>
        </span>
      </button>
      <button type="button" className="fs-card__away" aria-label="not now" onClick={notNow}>
        <Cross />
      </button>
      <span className="sr-only" role="status">
        {moment ? `${line}. ${small ?? ""}` : ""}
      </span>
    </section>
  );
}
