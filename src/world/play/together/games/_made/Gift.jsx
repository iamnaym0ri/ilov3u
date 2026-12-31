import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { feel } from "../../../games/_solo/feel.js";
import { burst, squash, stillness } from "../../../games/_solo/motion.js";
import { newClientId, useSendMessage } from "../../../../../lib/chat.js";
import { useSession } from "../../../../../lib/session.js";
import { failureText } from "../../useDuo.js";
import Doorstep, { usePath } from "./Doorstep.jsx";
import Tag from "./Tag.jsx";
import { useCounter, useSign } from "../_tables/parts.jsx";
import { useEdge } from "./edge.js";
import { givenJustNow } from "./send.js";
import { clockText } from "../../../../../../shared/phoneUnits.js";
import "./gift.css";
import { pointOut } from "../../../../../shared/missing/missing.js";

// A made thing on its way from one to the other: one wrapped object with two resting places, closed
// and open, and everything between is CSS transitions, so the same film wraps it up for whoever made
// it and unwraps it for whoever gets it, from any moment, in either direction.
//
// `draw(open)` draws the object in a 340 x 400 box; `tag` is where its name tag hangs (in %).
// Times (ms): how long the object needs to open or close (`openMs`).

/** What the receiver finds: the wrapped thing with the sender's name on it. One tap opens it. */
export function Unwrap({ duo, what, draw, tag, openMs = 1500, ready = true, label = "open it ♡", start = false, onOpen, onOpened, children, foot }) {
  const from = duo.names?.[duo.them] || "your partner";
  const [open, setOpen] = useState(start);
  const [shown, setShown] = useState(start);
  const [error, setError] = useState(null);
  const desk = useCounter();
  const timers = useRef([]);
  const stage = useRef(null);
  useEdge(stage);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  async function unwrap() {
    if (open || !ready) return;
    setError(null);
    setOpen(true);
    feel("lift");
    const calm = stillness();
    timers.current = [
      setTimeout(() => {
        feel("win");
        const box = stage.current;
        if (box) burst(box, box.clientWidth / 2, box.clientHeight * 0.42, { count: 12, kinds: ["heart", "petal", "star"], far: 150, up: 0.5, size: 19 });
      }, calm ? 0 : openMs * 0.42),
    ];
    const landed = new Promise((resolve) => timers.current.push(setTimeout(resolve, calm ? 0 : openMs)));
    try {
      const [answer] = await Promise.all([onOpen?.(), landed]);
      if (answer === null) throw new Error();
      setShown(true);
      onOpened?.();
    } catch (failure) {
      // It folds itself up again: nothing was opened.
      timers.current.forEach(clearTimeout);
      setOpen(false);
      setError(failure?.message ? failureText(failure) : "that didn’t open, try again? ♡");
    }
  }
  return (
    <div className="gift" style={desk} data-mode="get" data-open={open || undefined} data-shown={shown || undefined}>
      <div className="gift__room">
        <div className="gift__stage" ref={stage}>
          <button type="button" className="gift__thing" onClick={unwrap} disabled={open || !ready} aria-label={open ? what : `open ${what} from ${from}`}>
            <span className="gift__shadow" aria-hidden="true" />
            <span className="gift__object" style={{ "--tag-x": `${tag[0]}%`, "--tag-y": `${tag[1]}%` }}>
              {draw(open)}
              <Tag word="from" name={from} />
            </span>
          </button>
        </div>
      </div>
      {children}
      {error && (
        <p className="gift__error" role="alert">
          {error}
        </p>
      )}
      <div className="gift__foot">
        {shown ? (
          foot
        ) : (
          <button type="button" className="duo-button duo-button--big gift__open" onClick={unwrap} disabled={open || !ready || duo.pending}>
            {label}
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * What the maker sees: the thing wraps itself up and goes to their front door, waits on the mat (tap
 * to peek), and once it's opened the door stands open. `opened`: they've opened it; `at`: when.
 */
export function OnItsWay({ duo, what, draw, tag, openMs = 1500, opened = false, at = null, line, children }) {
  const them = duo.names?.[duo.them] || "your partner";
  const [desk, path] = [useCounter(), usePath()];
  const [step, setStep] = useState(() => (!opened && givenJustNow(duo.game) && !stillness() ? "table" : opened ? "open" : "mat"));
  const [peek, setPeek] = useState(false);
  const [knock, setKnock] = useState(false);
  const timers = useRef([]);
  const stage = useRef(null);
  useEdge(stage);
  const wait = (ms, then) => timers.current.push(setTimeout(then, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  // From the table to the door, once, right after it was given.
  useEffect(() => {
    if (step !== "table") return;
    wait(380, () => setStep("wrapped"));
    wait(380 + openMs * 0.75, () => feel("set"));
    wait(700 + openMs, () => {
      setStep("mat");
      feel("slide");
    });
    // Down on the mat, and two knocks.
    wait(700 + openMs + 620, () => {
      feel("set");
      setKnock(true);
    });
    wait(700 + openMs + 980, () => feel("tap"));
    wait(700 + openMs + 1140, () => feel("tap"));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!opened) return undefined;
    timers.current.forEach(clearTimeout);
    setPeek(false);
    setStep("open");
    const timer = setTimeout(() => duo.reveal?.(), stillness() ? 0 : 900);
    return () => clearTimeout(timer);
  }, [opened]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = step === "table" || step === "open" || peek;
  const place = step === "mat" && !peek ? "mat" : step === "open" ? "door" : "hand";
  return (
    <div className="gift" style={{ ...desk, ...path }} data-mode="give" data-step={step} data-peek={peek || undefined} data-open={open || undefined}>
      <div className="gift__room">
        <div className="gift__stage" ref={stage}>
          <i className="gift__desk" aria-hidden="true" />
          <Doorstep name={them} open={step === "open"} knock={knock} />
          <button
            type="button"
            className="gift__thing"
            data-place={place}
            disabled={step !== "mat"}
            onClick={() => {
              setPeek((now) => !now);
              feel(peek ? "set" : "lift");
            }}
            aria-label={step === "open" ? what : peek ? `wrap ${what} up again` : `peek at ${what} you sent`}
          >
            <span className="gift__shadow" aria-hidden="true" />
            <span className="gift__object" style={{ "--tag-x": `${tag[0]}%`, "--tag-y": `${tag[1]}%` }}>
              {draw(open)}
              <Tag word="for" name={them} />
            </span>
          </button>
        </div>
      </div>
      {children}
      <p className="gift__line" aria-live="polite">
        {step === "open" ? (line ?? openedLine(at)) : step === "mat" ? (peek ? "tap it to wrap it up again" : "tap it for a peek") : " "}
      </p>
    </div>
  );
}

/** "opened at 9:41", or with its day when that's not today. */
export function openedLine(at) {
  if (!at) return "opened with love ♡";
  const when = new Date(at);
  if (Number.isNaN(when.getTime())) return "opened with love ♡";
  const time = clockText(when);
  const today = new Date().toDateString() === when.toDateString();
  return today ? `opened at ${time}` : `opened ${when.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" }).toLowerCase()}, ${time}`;
}

/** One tap that tells them it landed: a small message in the chat, in the words on the button. */
export function Loved({ words = "i love it ♡", id }) {
  const me = useSession().data?.me?.id ?? null;
  const send = useSendMessage(me);
  const queryClient = useQueryClient();
  const key = ["duo-loved", id];
  const [told, setTold] = useState(() => Boolean(queryClient.getQueryData(key)));
  const button = useRef(null);
  function tell() {
    if (told || send.isPending) return;
    feel("tap");
    send.mutate(
      { clientId: newClientId(), kind: "text", body: words },
      {
        onSuccess: () => {
          queryClient.setQueryData(key, true);
          setTold(true);
          feel("right", 2);
          squash(button.current, { hard: 0.7 });
          const heart = button.current;
          if (heart) burst(heart, 28, heart.clientHeight / 2, { count: 6, kinds: ["heart"], far: 56, up: 0.7, size: 14 });
        },
      },
    );
  }
  return (
    <button ref={button} type="button" className="gift__say" data-told={told || undefined} onClick={tell} disabled={told || send.isPending}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 20.3C5.6 16 2.8 12.7 2.8 9.1 2.8 6.4 4.9 4.4 7.4 4.4c1.9 0 3.6 1 4.6 2.7 1-1.7 2.7-2.7 4.6-2.7 2.5 0 4.6 2 4.6 4.7 0 3.6-2.8 6.9-9.2 11.2Z" />
      </svg>
      {told ? "told them ♡" : send.isError ? "try again?" : `say “${words}”`}
    </button>
  );
}

/**
 * Making one: the game's own table (`children`) with one button under it. While another one was
 * opened before, a quiet way back to it stands beside the button. `tools`: small keys beside it.
 */
export function Making({ duo, title, needs = null, so = "it can go", canSend = true, sendLabel, why, onSend, onStep, stepLabel, tools, children, className = "" }) {
  const [busy, setBusy] = useState(false);
  const table = useRef(null);
  const [error, setError] = useState(null);
  const sign = useSign(/\bbo-sign\b/.test(className));
  const them = duo.names?.[duo.them] || "them";
  async function send() {
    if (busy) return;
    if (!canSend) return void pointOut(needs?.some(Boolean) ? needs : [{ at: table, tell: why }], { so });
    setBusy(true);
    setError(null);
    try {
      const match = await onSend();
      if (match === null) throw new Error();
    } catch (failure) {
      setError(failure?.message ? failureText(failure, "that didn’t send, try again? ♡") : "that didn’t send, try again? ♡");
      setBusy(false);
    }
  }
  const back = onStep ?? (duo.match && duo.done ? () => duo.make?.(false) : null);
  return (
    <div className={`gift gift--make ${className}`} data-open>
      {title && <h3 className="gift__title" style={sign}>{title}</h3>}
      <div ref={table} className="gift__table">{children}</div>
      <p className="gift__line" data-error={Boolean(error) || undefined} role={error ? "alert" : undefined}>
        {error ?? (canSend ? " " : (why ?? " "))}
      </p>
      <div className="gift__foot">
        {back && (
          <button type="button" className="gift__keep" onClick={back} disabled={busy}>
            {stepLabel ?? "back"}
          </button>
        )}
        {tools && <span className="gift__tools">{tools}</span>}
        <button type="button" className="duo-button duo-button--big" disabled={busy || duo.pending} onClick={send}>
          {busy ? "wrapping it…" : (sendLabel ?? `send it to ${them} ♡`)}
        </button>
      </div>
    </div>
  );
}

/** The big line over the game says this for as long as this part of it is on screen. */
export function useSays(duo, text) {
  const { say } = duo;
  useEffect(() => {
    say?.(text);
  }, [say, text]);
  useEffect(() => () => say?.(null), [say]);
}
