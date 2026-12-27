// "the microphone is asleep" (round 4): the small sheet for somebody who once said no. What it's for, how its row looks on
// ilov3u's page in Settings, and one button that jumps there; it closes by itself when it's on. It has a root of its own,
// so any place in the app can ask without putting anything on its page.
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { EditSheet } from "../edit/EditPencil.jsx";
import { haptic } from "../../lib/native.js";
import AskArt from "./art.jsx";
import { cameBack, leaveFor } from "./index.js";
import { allowance, onReturn, openPhoneSettings } from "./phone.js";
import { THINGS } from "./things.js";
import "./ask.css";

let root = null;
const listeners = new Set();
let now = { asking: null, said: null };
const show = (next) => {
  now = { ...now, ...next };
  if (!root) {
    const home = document.createElement("div");
    home.className = "ask-root";
    document.body.append(home);
    root = createRoot(home);
    flushSync(() => root.render(<Host />));
  }
  listeners.forEach((fn) => fn(now));
};

/** Shows it for `what`; "on" once it's switched on, "off" when it was put away. */
export const showAsk = (what) => new Promise((answer) => show({ asking: { what, answer, key: Date.now() } }));
/** A line at the foot of the screen for a moment: it's on now. */
export const sayOn = (what) => show({ said: { words: THINGS[what]?.on ?? "it’s on now ♡", key: Date.now() } });

function Host() {
  const [state, setState] = useState(now);
  useEffect(() => {
    listeners.add(setState);
    setState(now);
    return () => listeners.delete(setState);
  }, []);
  return (
    <>
      {state.asking && <AskSheet key={state.asking.key} {...state.asking} onGone={() => now.asking?.key === state.asking.key && show({ asking: null })} />}
      {state.said && <Said key={state.said.key} words={state.said.words} />}
    </>
  );
}

function Said({ words }) {
  const [there, setThere] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setThere(false), 2600);
    return () => clearTimeout(timer);
  }, []);
  return <p className="ask-said" role="status" data-gone={there ? undefined : ""}>{words}</p>;
}

function AskSheet({ what, answer, onGone }) {
  const thing = THINGS[what];
  const [open, setOpen] = useState(true);
  const [went, setWent] = useState(false);
  const [on, setOn] = useState(false);
  const leave = (word) => {
    cameBack();
    answer(word);
    setOpen(false);
    setTimeout(onGone, 420);
  };
  // Back from Settings, or from anywhere: is it on? Asked a few times, iOS can take a moment to say so.
  useEffect(() => {
    if (!open || on) return undefined;
    let live = true;
    const look = async () => {
      if ((await allowance(what)) !== "on" || !live) return;
      live = false;
      haptic("success");
      setOn(true);
      setTimeout(() => leave("on"), 900); // it wakes up, and what they were doing goes on
    };
    const stop = onReturn(look);
    const timer = went ? setInterval(look, 900) : 0;
    return () => {
      live = false;
      stop();
      clearInterval(timer);
    };
  }, [open, went, on]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = async () => {
    haptic("light");
    leaveFor(what);
    setWent(true);
    await openPhoneSettings(what);
  };
  return (
    <EditSheet open={open} title={on ? "good morning" : thing.title} variant="ask" titleStart onClose={() => (on ? undefined : leave("off"))}>
      <div className="ask" data-on={on ? "" : undefined}>
        <div className="ask__top">
          <AskArt what={what} on={on} />
          <p>{thing.line}</p>
        </div>
        <SettingsRow thing={thing} on={on} />
        <button type="button" className="ask__go" onClick={go}>open settings</button>
        <button type="button" className="ask__no" onClick={() => leave("off")}>{went ? "leave it off" : "not now"}</button>
      </div>
    </EditSheet>
  );
}

/** Its row in Settings, and a fingertip that does what's to be done there. */
export function SettingsRow({ thing, on = false }) {
  return (
    <div className="ask-row" data-kind={thing.pick ? "pick" : "switch"} data-on={on ? "" : undefined} role="img" aria-label={thing.pick ? `in Settings: ${thing.row}, choose ${thing.pick[1]}` : `in Settings: switch ${thing.row} on`}>
      <span className="ask-row__where" aria-hidden="true">Settings, ilov3u</span>
      <span className="ask-row__row" aria-hidden="true">
        <b>{thing.row}</b>
        {thing.pick ? (
          <span className="ask-row__pick"><i>{thing.pick[0]}</i><i>{thing.pick[1]}</i></span>
        ) : (
          <span className="ask-row__switch"><i /><i /></span>
        )}
        <span className="ask-row__tip" />
      </span>
    </div>
  );
}
