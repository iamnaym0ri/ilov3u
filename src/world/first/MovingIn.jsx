// The whole list: it opens out of the floating button and covers the screen (Unfold.jsx). Their little room on top, filling up; the two
// of them on their way home; what's left to unpack, box by box, the next one first; and what's been done folded away small. What's new
// since this phone last looked comes in while one watches. When the last thing is in it gets evening, and the two of them sit down.
// Under it all a second box for the weeks after (more.js).
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { haptic } from "../../lib/native.js";
import { said } from "../../lib/said.js";
import { still } from "../../shared/edit/motion.js";
import { party as celebrate } from "../../shared/party.js";
import { useResting } from "../../shared/resting.js";
import { askPet, openPet } from "../pet/usePet.js";
import { aboutOf } from "./about.js";
import { One } from "./Duo.jsx";
import { useKept } from "./kept.js";
import { openWhats, startTour } from "./open.js";
import Room from "./Room.jsx";
import Scene from "./Scene.jsx";
import { GROUPS, nextOf } from "./steps.js";
import * as stops from "./stops.js";
import { Edge, Thing } from "./things.jsx";
import Trail, { Bar } from "./Trail.jsx";
import Unfold from "./Unfold.jsx";
import "./first.css";
import "./list.css";

// It stands, then one thing after the other flies out of its box (`LANDS` after it set off: first.css); a breath, and the two come home.
const [UP, LANDS, THEN] = [260, 690, 1500];
/** How long after the last one the next sets off: a few are watched one by one, many come as a shower. */
const each = (many) => (many > 3 ? 430 : 1150);
const AGAIN = 430; // ms: the button stands there again, then somewhere else opens

const Tick = () => (
  <svg className="fs-tick" viewBox="0 0 28 28" aria-hidden="true" focusable="false">
    <path d="M6 14.800c2 1.6 3.6 3.6 5 6.200C14 14.5 17.5 9.5 23 6" />
  </svg>
);
const Go = ({ turn }) => (
  <svg className="fs-go" data-turn={turn} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M9 5.5 15.5 12 9 18.5" />
  </svg>
);
const Cross = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M6.5 6.500l11 11M17.5 6.500l-11 11" />
  </svg>
);
const Clock = () => (
  <svg className="fs-clock" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path d="M8 1.800a6.2 6.2 0 1 0 .01 0ZM8 4.800V8l2.2 1.5" />
  </svg>
);

/** What comes next: large, with its scene, what it's good for, how long it takes and where it's done. */
function Next({ step, onGo }) {
  return (
    <button type="button" className="fs-next" onClick={() => onGo(step)}>
      <Scene of={step.key} />
      <span className="fs-next__words" key={step.key}>
        <span className="sr-only">next: </span>
        <b>{step.label}</b>
        <small>{step.why}</small>
        <span className="fs-next__row">
          <span className="fs-pill">{step.act}</span>
          <span className="fs-takes">
            <Clock />
            {step.takes}
          </span>
        </span>
      </span>
    </button>
  );
}

function Step({ step, facts, fresh, onGo }) {
  const inside = (
    <>
      <Scene of={step.key} about={step.done ? aboutOf(step.key, facts) : undefined} alive={!step.done} />
      <span className="fs-step__words">
        <b>{step.label}</b>
        {/* (As it gets done while somebody looks, the row stays as tall as it was: nothing below it moves.) */}
        <small className={fresh && step.done ? "fs-same" : undefined}>
          {fresh && step.done && <i aria-hidden="true">{step.why}</i>}
          <span>{step.done ? step.told : step.why}</span>
        </small>
      </span>
      {step.done && fresh ? (
        <>
          <span className="fs-step__takes fs-kept" aria-hidden="true">{step.takes}</span>
          <span className="fs-over">
            <Go />
            <Tick />
          </span>
        </>
      ) : step.done ? (
        <Tick />
      ) : (
        <>
          <span className="fs-step__takes">{step.takes}</span>
          <Go />
        </>
      )}
    </>
  );
  return (
    <li className="fs-step" data-done={step.done || undefined} data-fresh={fresh || undefined}>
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

/** What was done before the list was opened: its things in a row, small; a tap tells of each. */
function Done({ steps, facts }) {
  const [told, setTold] = useState(false);
  if (!steps.length) return null;
  return (
    <>
      {told && (
        <ul>
          {steps.map((step) => (
            <Step key={step.key} step={step} facts={facts} />
          ))}
        </ul>
      )}
      <button type="button" className="fs-done" aria-expanded={told} onClick={() => (haptic("light"), setTold(!told))}>
        <span className="sr-only">{`${steps.length} unpacked: ${steps.map((step) => step.label).join(", ")}`}</span>
        <span className="fs-done__things" aria-hidden="true">
          {told ? <em>fold it up again</em> : steps.map((step) => <Thing key={step.key} of={step.key} about={aboutOf(step.key, facts)} />)}
        </span>
        <Go turn={told ? "up" : "down"} />
      </button>
    </>
  );
}

/** One box: what's still in it, and what's been taken out. */
function Group({ title, steps, next, late, facts, fresh, onGo }) {
  const box = useRef(null);
  useResting(box);
  const done = steps.filter((step) => step.done).length;
  const open = steps.filter((step) => !late(step) && step.key !== next?.key);
  return (
    <section ref={box} className="fs-group" aria-label={title}>
      <h3>
        {title}
        <Bar done={done} of={steps.length} />
        <span>{done === steps.length ? "all done" : `${done} of ${steps.length}`}</span>
      </h3>
      {open.length > 0 && (
        <ul>
          {open.map((step) => (
            <Step key={step.key} step={step} facts={facts} fresh={fresh.includes(step.key)} onGo={onGo} />
          ))}
        </ul>
      )}
      <Done steps={steps.filter(late)} facts={facts} />
    </section>
  );
}

const SHOWN = 3; // adventures at a time
/** The second box: a little shelf with a place for each, and the next few of them. `main`: how the first one stands ("open" | "empty"). */
function More({ more, name, main, onGo }) {
  const box = useRef(null);
  useResting(box);
  const { list, on, ready } = more;
  const [looked, setLooked] = useState(false); // (somebody lifts the lid while there's still the first box)
  const [all, setAll] = useState(false);
  const done = list.filter((step) => step.done);
  const left = list.filter((step) => !step.done);
  const open = on || looked;
  const begin = () => {
    haptic("medium");
    more.start(done.map((step) => step.key));
    setLooked(true);
  };
  return (
    <section ref={box} className="fs-group fs-more" aria-label="little adventures" data-open={open || undefined}>
      <h3>
        little adventures
        {open && ready && (
          <>
            <Bar done={done.length} of={list.length} tone="more" />
            <span>{left.length ? `${done.length} of ${list.length}` : "all done"}</span>
          </>
        )}
      </h3>
      <p>{open ? (left.length ? "no hurry with these. one now and then is plenty." : `that was all of them. the rest ${name} and you think up yourselves.`) : main === "empty" ? "one more box, for the weeks to come. ten small things, and no hurry at all." : "one more box, for when this one is empty."}</p>
      {open && ready && (
        <div className="fs-shelf" aria-hidden="true">
          {list.map((step) => (
            <span key={step.key} data-next={step.key === left[0]?.key || undefined}>
              {step.done ? <Thing of={step.key} /> : <Edge of={step.key} />}
            </span>
          ))}
        </div>
      )}
      {open && ready && left.length > 0 && (
        <ul>
          {left.slice(0, all ? undefined : SHOWN).map((step) => (
            <Step key={step.key} step={step} onGo={onGo} />
          ))}
        </ul>
      )}
      {open && !all && left.length > SHOWN && (
        <button type="button" className="fs-done" onClick={() => (haptic("light"), setAll(true))}>
          <em>{`${left.length - SHOWN} more in the box`}</em>
          <Go turn="down" />
        </button>
      )}
      {!open && main === "empty" && (
        <button type="button" className="fs-pill fs-pill--wide" onClick={begin}>
          open the box
        </button>
      )}
      {!open && main !== "empty" && (
        <button type="button" className="fs-done" onClick={() => (haptic("light"), setLooked(true))}>
          <em>have a look already</em>
          <Go turn="down" />
        </button>
      )}
      {looked && !on && main === "empty" && left.length > 0 && (
        <button type="button" className="fs-pill fs-pill--wide" onClick={begin}>
          {more.opened ? "take them up again" : "take them along"}
        </button>
      )}
    </section>
  );
}

/** A row of its own at the end: the look around, and what else there is to open. */
const Row = ({ art, title, text, bar, onClick }) => (
  <button type="button" className="fs-row" onClick={onClick}>
    <span className="fs-row__art" aria-hidden="true">
      {art}
    </span>
    <span className="fs-step__words">
      <b>{title}</b>
      <small>{text}</small>
      {bar}
    </span>
    <Go />
  </button>
);
const Glass = () => (
  <svg viewBox="0 0 40 40" focusable="false">
    <path d="M24.5 24.5 33 33" fill="none" stroke="#83563a" strokeWidth="6.5" strokeLinecap="round" />
    <path d="M24.5 24.5 33 33" fill="none" stroke="#e5bd92" strokeWidth="3.6" strokeLinecap="round" />
    <circle cx="17" cy="17" r="11.5" fill="#dcebfb" stroke="#99591d" strokeWidth="5" />
    <circle cx="17" cy="17" r="11.5" fill="none" stroke="#f6c866" strokeWidth="2.8" />
    <path d="M17 22.500c-4-3-5.5-4.6-5.5-7a3 3 0 0 1 5.5-1.6 3 3 0 0 1 5.5 1.600c0 2.4-1.5 4-5.5 7Z" fill="#e34a63" />
  </svg>
);

/** `firsts`, `more`: useFirsts, useMore; `home`: their pet (usePet); `seed`: what the button shows (it's what this grows out of); `from`, `to`: Unfold.jsx. */
export default function MovingIn({ open, from, to, seed, firsts, more, home, onBegin, onClose, onClosed }) {
  const { ready, list, facts, me, partner, name, land, saw, show, over } = firsts;
  const navigate = useNavigate();
  const kept = useKept();
  const party = ready && list.length > 0 && list.every((step) => step.done);
  const [stands, setStands] = useState(false);
  const room = useRef(null);

  // What comes in while one looks: taken once as it opens, and whatever happens while it's open after that.
  const [comes, setComes] = useState([]); // every key that came in since it opened, in order
  const [inside, setInside] = useState(0); // how many of them are in
  const [sitting, setSitting] = useState(false);
  const waits = land.join();
  // (While it shrinks it stays just as it was: nothing is put together anew behind a movement.)
  const [live, setLive] = useState(open);
  if (open && !live) setLive(true);
  useEffect(() => {
    if (live) return;
    setStands(false);
    setComes([]);
    setInside(0);
    setSitting(false);
  }, [live]);
  useEffect(() => {
    if (open && waits) setComes((had) => [...had, ...waits.split(",").filter((key) => !had.includes(key))]);
  }, [open, waits]);
  const left = comes.length - inside;
  useEffect(() => {
    if (!stands || !left) return undefined;
    const timer = setTimeout(() => {
      setInside((n) => (still() ? comes.length : n + 1));
      setTimeout(() => haptic("medium"), still() ? 0 : LANDS);
    }, still() ? 0 : inside ? each(comes.length) : UP);
    return () => clearTimeout(timer);
  }, [stands, left, inside, comes.length]);
  const allIn = stands && comes.length > 0 && !left;
  useEffect(() => {
    if (allIn) saw(comes);
  }, [allIn, comes.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const sits = stands && party && !left;
  const lastNow = comes.length > 0; // (the last one came in just now: then it's the real thing, and not only how it looks since)
  useEffect(() => {
    if (!sits) return undefined;
    let then = 0;
    const timer = setTimeout(() => {
      setSitting(true);
      // (They've sat down: first.css, "evening".)
      then = setTimeout(() => {
        haptic("success");
        if (!lastNow) return;
        const box = room.current?.getBoundingClientRect();
        celebrate({ x: innerWidth / 2, y: box ? box.top + box.height * 0.72 : innerHeight * 0.4, size: "big" });
        askPet("cheer");
      }, still() ? 0 : 1900);
    }, still() ? 0 : lastNow ? THEN : 120);
    return () => (clearTimeout(timer), clearTimeout(then));
  }, [sits]); // eslint-disable-line react-hooks/exhaustive-deps

  const coming = useMemo(() => new Set([...comes.slice(inside), ...(waits ? waits.split(",").filter((key) => !comes.includes(key)) : [])]), [comes, inside, waits]);
  const shown = list.map((step) => (coming.has(step.key) ? { ...step, done: false } : step));
  // What was done when it opened is folded away; what happens now stays where it is, so nothing changes places under a thumb.
  const before = useRef(null);
  if (!live) before.current = null;
  else if (ready && !before.current) before.current = new Set(shown.filter((step) => step.done).map((step) => step.key));
  const late = (step) => before.current?.has(step.key) ?? step.done;
  const next = nextOf(shown.filter((step) => !coming.has(step.key)));
  const groups = GROUPS.map((group) => ({ ...group, steps: shown.filter((step) => step.group === group.key) }))
    .filter((group) => group.steps.length)
    .sort((a, b) => Number(a.steps.every(late)) - Number(b.steps.every(late)));
  const boxes = groups.map(({ key, steps }) => ({ key, state: steps.every((step) => step.done) ? "gone" : key === next?.group ? "open" : "shut" }));
  const done = shown.filter((step) => step.done).length;
  const around = stops.howFar?.(kept.chapters) ?? null;

  const shut = () => {
    if (sitting && show) firsts.home();
    onClose();
  };
  const putAway = () => {
    haptic("light");
    const key = show ? list.find((one) => one.key === "key" && !one.done) : null;
    if (show) firsts.away();
    if (more.on) more.stop();
    onClose();
    said({ title: "put away", text: key ? "your spare key waits in the settings" : "it waits in the settings", mark: "out", to: "/world/me/settings" });
  };
  const bringBack = () => {
    haptic("medium");
    firsts.back();
    onClose();
  };
  /** Shut first, then what's behind the tap. */
  const then = (what, ms = AGAIN) => {
    haptic("light");
    shut();
    setTimeout(what, still() ? 0 : ms);
  };
  const go = (step) =>
    then(() => {
      navigate(step.go);
      if (step.then === "pet") setTimeout(() => openPet("adopt"), 420);
    }, 300);

  const carried = show === "list" || more.on;
  const settled = party && !coming.size; // (the last thing is in its place)
  const head = (
    <header className="fs-head">
      <div>
        <h2>{settled ? "you’re home" : "moving in"}</h2>
        <p>{ready ? (settled ? "everything is in its place" : `${done} of ${shown.length} unpacked`) : " "}</p>
      </div>
      <button type="button" className="fs-shut" aria-label="close" onClick={shut}>
        <Cross />
      </button>
    </header>
  );
  return (
    <Unfold open={open} from={from} to={to} seed={seed} label="moving in" head={head} onClose={shut} onBegin={onBegin} onUp={() => setStands(true)} onClosed={() => (setLive(false), onClosed?.())}>
      {ready && (
        <div className="fs-in">
          <p className="sr-only">{`the little room you two are moving into, with ${done} of ${shown.length} things in it.`}</p>
          <div ref={room}>
            <Room list={shown} facts={facts} me={me} partner={partner} pet={home.pet ? { breed: home.pet.breed, name: home.name, collar: home.collar } : null} how={home.how} next={stands ? next?.key : null} awake={stands} fresh={comes} boxes={boxes} home={sitting} onPick={(step) => go(step)}>
              {party && (
                <span className="fs-sit" data-on={sitting || undefined}>
                  <One who="lt" look={sitting ? "happy" : "open"} act={sitting ? "sway" : ""} />
                  <One who="three" look={sitting ? "happy" : "open"} act={sitting ? "sway" : ""} />
                </span>
              )}
            </Room>
          </div>
          {party ? (
            // (They walk the last steps to their house, and as they sit down inside the words come where the path was.)
            <div className="fs-end" data-on={sitting || undefined}>
              {(comes.length > 0 || coming.size > 0) && <Trail done={done} of={shown.length} home={settled} />}
              <p className="fs-home" data-on={sitting || undefined} role="status">
                everything is in its place, and so are you. the door stays open for whatever {name} and you come up with next.
              </p>
            </div>
          ) : (
            <Trail done={done} of={shown.length} />
          )}
          {next && <Next step={next} onGo={go} />}
          {groups.map(({ key, title, steps }) => (
            <Group key={key} title={title} steps={steps} next={next} late={late} facts={facts} fresh={comes} onGo={go} />
          ))}
          <More more={more} name={name} main={party || over ? "empty" : "open"} onGo={go} />
          <section className="fs-group fs-rows" aria-label="more">
            <Row
              art={<Glass />}
              title={around?.over || !around ? "look around again" : around.done ? "go on looking around" : "a look around"}
              text={!around ? "the five sections, and what’s in them" : around.over ? "you’ve seen all of it" : `${around.done} of ${around.of} places seen. next: ${around.next}`}
              bar={around && !around.over ? <Bar done={around.done} of={around.of} /> : null}
              onClick={() => then(startTour)}
            />
            <Row art={<Scene of="question" alive={false} />} title="what’s what" text="every little sign, and what it means" onClick={() => then(openWhats)} />
          </section>
          <div className="fs-foot">
            {carried ? (
              <button type="button" onClick={putAway}>
                put the button away
              </button>
            ) : (
              over &&
              !party && (
                <button type="button" onClick={bringBack}>
                  put the button back on the screen
                </button>
              )
            )}
          </div>
        </div>
      )}
    </Unfold>
  );
}
