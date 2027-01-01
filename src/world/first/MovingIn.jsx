// The whole list, as a sheet: their little room on top, filling up, and under it what's left to unpack, box by box. What's new since
// this phone last looked comes in while one watches. When the last thing is in, the lamps twinkle and the two of them sit down.
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { haptic } from "../../lib/native.js";
import { said } from "../../lib/said.js";
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import { still } from "../../shared/edit/motion.js";
import { openPet } from "../pet/usePet.js";
import { aboutOf } from "./about.js";
import { One } from "./Duo.jsx";
import { openWhats, startTour } from "./open.js";
import Room from "./Room.jsx";
import { GROUPS, nextOf } from "./steps.js";
import { Thing } from "./things.jsx";
import "./first.css";

// The sheet is up, then one thing after the other flies out of its box (`LANDS` after it set off: first.css); a breath, and the two come home.
const [UP, LANDS, THEN] = [620, 690, 1500];
/** How long after the last one the next sets off: a few are watched one by one, many come as a shower. */
const each = (many) => (many > 3 ? 430 : 1150);

const Tick = () => (
  <svg className="fs-tick" viewBox="0 0 28 28" aria-hidden="true" focusable="false">
    <path d="M6 14.800c2 1.600 3.600 3.600 5 6.200C14 14.500 17.500 9.500 23 6" />
  </svg>
);
const Go = () => (
  <svg className="fs-go" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M9 5.500 15.500 12 9 18.500" />
  </svg>
);

function Step({ step, next, facts, onGo }) {
  const inside = (
    <>
      <span className="fs-step__thing">
        <Thing of={step.key} about={step.done ? aboutOf(step.key, facts) : undefined} />
      </span>
      <span className="fs-step__words">
        <b>{step.label}</b>
        <small>{step.done ? step.told : step.why}</small>
      </span>
      {step.done ? <Tick /> : <Go />}
    </>
  );
  return (
    <li className="fs-step" data-done={step.done || undefined} data-next={next || undefined}>
      {step.done ? (
        <div className="fs-step__row">
          {inside}
          <span className="sr-only">done</span>
        </div>
      ) : (
        <button type="button" className="fs-step__row" onClick={() => onGo(step)}>
          {inside}
        </button>
      )}
    </li>
  );
}

/** One box's steps. Was it all done when the sheet opened, it's one line (`folds`), and a tap unfolds it. */
function Group({ title, steps, folds, children }) {
  const [unfolded, setUnfolded] = useState(false);
  const done = steps.filter((step) => step.done).length;
  if (!folds)
    return (
      <section className="fs-group" aria-label={title}>
        <h3>
          {title}
          <span>{done === steps.length ? "all done" : `${done} of ${steps.length}`}</span>
        </h3>
        <ul>{children}</ul>
      </section>
    );
  return (
    <section className="fs-group" data-folded={!unfolded || undefined}>
      <h3>
        <button type="button" aria-expanded={unfolded} onClick={() => (haptic("light"), setUnfolded(!unfolded))}>
          {title}
          <span>all done</span>
          <Tick />
        </button>
      </h3>
      {unfolded && <ul>{children}</ul>}
    </section>
  );
}

export default function MovingIn({ open, firsts, onClose }) {
  const { ready, list, facts, me, partner, name, land, saw, away, home, show } = firsts;
  const navigate = useNavigate();
  const party = ready && list.length > 0 && list.every((step) => step.done);

  // What comes in while one looks: taken once as the sheet opens, and whatever happens while it's open after that.
  const [comes, setComes] = useState([]); // every key that came in since it opened, in order
  const [inside, setInside] = useState(0); // how many of them are in
  const [sitting, setSitting] = useState(false);
  const opened = useRef(0);
  const waits = land.join();
  useEffect(() => {
    if (!open) return;
    opened.current = performance.now();
    setComes([]);
    setInside(0);
    setSitting(false);
  }, [open]);
  useEffect(() => {
    if (open && waits) setComes((had) => [...had, ...waits.split(",").filter((key) => !had.includes(key))]);
  }, [open, waits]);
  const left = comes.length - inside;
  useEffect(() => {
    if (!open || !left) return undefined;
    const first = Math.max(0, UP - (performance.now() - opened.current));
    const timer = setTimeout(() => {
      setInside((n) => (still() ? comes.length : n + 1));
      setTimeout(() => haptic("medium"), still() ? 0 : LANDS);
    }, still() ? 0 : inside ? each(comes.length) : first);
    return () => clearTimeout(timer);
  }, [open, left, inside, comes.length]);
  const allIn = open && comes.length > 0 && !left;
  useEffect(() => {
    if (allIn) saw(comes);
  }, [allIn, comes.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const sits = open && party && !left;
  useEffect(() => {
    if (!sits) return undefined;
    const timer = setTimeout(() => {
      setSitting(true);
      setTimeout(() => haptic("success"), still() ? 0 : 1900); // (they've sat down: first.css, "evening")
    }, still() ? 0 : comes.length ? THEN : UP);
    return () => clearTimeout(timer);
  }, [sits]); // eslint-disable-line react-hooks/exhaustive-deps

  const coming = useMemo(() => new Set([...comes.slice(inside), ...(waits ? waits.split(",").filter((key) => !comes.includes(key)) : [])]), [comes, inside, waits]);
  const shown = list.map((step) => (coming.has(step.key) ? { ...step, done: false } : step));
  // What's left stands first, in each box and among the boxes: as it was when the sheet opened, so nothing changes places under a thumb.
  const before = useRef(null);
  if (!open) before.current = null;
  else if (ready && !before.current) before.current = new Set(shown.filter((step) => step.done).map((step) => step.key));
  const late = (step) => (before.current?.has(step.key) ? 1 : 0);
  const groups = GROUPS.map((group) => ({ ...group, steps: shown.filter((step) => step.group === group.key).sort((a, b) => late(a) - late(b)) }))
    .filter((group) => group.steps.length)
    .sort((a, b) => Number(a.steps.every(late)) - Number(b.steps.every(late)));
  const next = nextOf(shown);
  const boxes = groups.map(({ key, steps }) => ({ key, state: steps.every((step) => step.done) ? "gone" : key === next?.group ? "open" : "shut" }));
  const done = shown.filter((step) => step.done).length;

  const shut = () => {
    if (sitting && show) home();
    onClose();
  };
  const putAway = () => {
    haptic("light");
    const key = list.find((one) => one.key === "key" && !one.done);
    away(); // (while the sheet still lies over the page: nothing on it is seen to move)
    onClose();
    said({ title: "put away", text: key ? "your spare key waits in the settings" : "it’s in the settings if you miss it", mark: "out", to: "/world/me/settings" });
  };
  const go = (step) => {
    haptic("light");
    onClose();
    // (The sheet goes down first: what opens next may be a sheet of its own.)
    setTimeout(() => {
      navigate(step.go);
      if (step.then === "pet") setTimeout(() => openPet("adopt"), 420);
    }, still() ? 0 : 200);
  };
  return (
    <EditSheet open={open} doneOnly title={party ? "you’re home" : "moving in"} subtitle={party ? null : ready ? `${done} of ${shown.length} unpacked` : null} onClose={shut}>
      {ready ? (
        <div className="fs-in">
          <p className="sr-only">{`the little room you two are moving into, with ${done} of ${shown.length} things in it.`}</p>
          <Room list={shown} facts={facts} me={me} partner={partner} fresh={comes} boxes={boxes} home={sitting} onPick={(step) => !step.done && go(step)}>
            {party && (
              <span className="fs-sit" data-on={sitting || undefined}>
                <One who="lt" look={sitting ? "happy" : "open"} act={sitting ? "sway" : ""} />
                <One who="three" look={sitting ? "happy" : "open"} act={sitting ? "sway" : ""} />
              </span>
            )}
          </Room>
          {party && (
            <p className="fs-home" data-on={sitting || undefined} role="status">
              everything is in its place, and so are you. the door stays open for whatever {name} and you come up with next.
            </p>
          )}
          {groups.map(({ key, title, steps }) => (
            <Group key={key} title={title} steps={steps} folds={steps.every(late)}>
              {steps.map((step) => (
                <Step key={step.key} step={step} next={step.key === next?.key} facts={facts} onGo={go} />
              ))}
            </Group>
          ))}
          <div className="fs-foot">
            <button type="button" onClick={() => (onClose(), setTimeout(startTour, still() ? 0 : 260))}>
              look around again
            </button>
            <button type="button" onClick={() => (onClose(), setTimeout(openWhats, still() ? 0 : 420))}>
              what’s what
            </button>
            {show === "list" && (
              <button type="button" onClick={putAway}>
                put it away
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="fs-wait" role="status">
          <span className="sr-only">one moment</span>
        </div>
      )}
    </EditSheet>
  );
}
