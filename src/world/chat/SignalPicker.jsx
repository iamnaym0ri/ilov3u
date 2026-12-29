// The signals to send (round 5): the seven, alive, in one row, and under them the ones the two of them made. A tap gives under
// the finger and a bit of it flies to its card in the chat (signalFlight.jsx). "create signal" sits by the x and turns the
// same sheet into the place where one is made (SignalMaker.jsx). "edit" over their own (or holding one) lets each be made
// anew or taken out (round 7); what was sent with it stays in the chat, its words travel inside. Under them all: which ones
// stand on the Home Screen widgets (WidgetSignals.jsx).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { signalAllowed } from "../../../shared/limits.js";
import { SIGNALS } from "../../../shared/taps.js";
import { useNameSignal } from "../../lib/chat.js";
import { haptic } from "../../lib/native.js";
import { EASE, still } from "../../shared/edit/motion.js";
import { PlusMark, plusSaid, usePlusGate } from "../plus/gate.jsx";
import { ChatIcon } from "./parts.jsx";
import { SIGNAL_LOOK, SignalPicture, colourOf } from "./signalArt.jsx";
import { liftOff } from "./signalFlight.jsx";
import SignalMaker from "./SignalMaker.jsx";
import WidgetSignals, { OnWidgets, useWidgetSignals } from "./WidgetSignals.jsx";
import "./signalPicker.css";

const life = () => (still() ? "still" : "full");
const HOLD = 420;

/** The seven, then theirs. `onPick(tap)` sends; the sheet closes itself. */
export default function SignalPicker({ named = [], paid, onPick, onClose }) {
  const gate = usePlusGate();
  const root = useRef(null);
  const [hint, setHint] = useState("");
  const [fired, setFired] = useState(null);
  const [making, setMaking] = useState(null); // null, "new", or the one of theirs that's made anew
  const [editing, setEditing] = useState(false);
  const [asked, setAsked] = useState(null); // the one that may be taken out
  const [widget, setWidget] = useState(null); // null, "four" or "six": the widget being arranged
  const widgets = Boolean(useWidgetSignals().data);
  const { remove } = useNameSignal();
  const hold = useRef(null);
  const mine = named.filter((s) => s.mine);
  // Mine first, then the ones the other one made: every one of them is for both.
  const ours = useMemo(() => [...named].sort((a, b) => Number(b.mine) - Number(a.mine)).map((s) => ({ key: s.id, emoji: s.emoji || "♡", label: s.name, named: s })), [named]);
  useGrow(root, making ? "make" : widget ? `widget ${ours.length}` : `pick ${ours.length > 0} ${ours.length > 7} ${Boolean(asked)} ${widgets}`);
  useEffect(() => {
    if (!ours.length) setEditing(false);
  }, [ours.length]);
  const edit = (on) => (haptic("light"), setEditing(on), setAsked(null), setHint(""));
  const leave = (after = onClose) => {
    const node = root.current;
    if (!node || still()) return after();
    // It sinks into the writing row; the list follows its edge (ChatPage.jsx watches the composer).
    const { height } = node.getBoundingClientRect();
    node.style.pointerEvents = "none";
    node.animate([{ height: `${height}px`, opacity: 1, marginBottom: "8px" }, { height: "0px", opacity: 0, marginBottom: "0px" }], { duration: 230, easing: "cubic-bezier(.4, 0, .2, 1)", fill: "forwards" }).onfinish = after;
  };
  const tileOf = (key) => root.current.querySelector(`[data-key="${key}"]`);
  const pick = (tap, node, asked = false) => {
    if (fired) return;
    if (editing) {
      if (!tap.named) return;
      haptic("light");
      // (One the other one made is only theirs to change; here it can be put away.)
      if (tap.named.mine) setMaking(tap.named);
      else setAsked(tap.named);
      return;
    }
    // (Once plus is on it goes by itself; without it there's a hug, free as ever.)
    const hug = SIGNALS.find((s) => s.key === "hug");
    if (!asked && !gate.may({ ok: tap.named || signalAllowed(tap.key, { paid }), reason: `signal:${tap.key}`, name: `“${tap.label}”`, art: <span className="pl-signal"><SignalPicture signal={tap.key} life={life()} /></span>, free: { words: "send a hug", act: () => pick(hug, tileOf("hug"), true) }, kept: () => pick(tap, tileOf(tap.key), true) })) return;
    setFired(tap.key);
    setHint(tap.label);
    haptic("success");
    setTimeout(
      () => {
        liftOff(node.querySelector(".sigp"));
        onPick(tap);
        leave();
      },
      still() ? 0 : 170,
    );
  };
  const create = () => {
    haptic("light");
    setMaking("new");
  };
  const tile = (tap, i) => {
    const locked = gate.marks(tap.named || signalAllowed(tap.key, { paid }));
    return (
      <button
        key={tap.key}
        type="button"
        className="sigtile"
        data-key={tap.key}
        data-fired={fired === tap.key || undefined}
        data-quiet={(fired && fired !== tap.key) || (editing && !tap.named) || undefined}
        data-edit={(editing && tap.named) ? "" : undefined}
        style={{ "--i": i, "--sig": colourOf(tap.named ?? tap) }}
        aria-label={locked ? `${tap.label}${plusSaid(locked)}` : editing && tap.named?.mine ? `change ${tap.label}` : tap.label}
        disabled={editing && !tap.named}
        onPointerDown={() => {
          if (fired || editing) return;
          setHint(tap.label);
          clearTimeout(hold.current);
          if (tap.named) hold.current = setTimeout(() => (hold.held = true, edit(true)), HOLD);
        }}
        onPointerUp={() => clearTimeout(hold.current)}
        onPointerCancel={() => clearTimeout(hold.current)}
        onPointerLeave={() => (clearTimeout(hold.current), !fired && !editing && setHint(""))}
        onContextMenu={(event) => event.preventDefault()}
        onClick={(event) => {
          // (The finger that held it lets go: that isn't a tap.)
          if (hold.held) return void (hold.held = false);
          pick(tap, event.currentTarget);
        }}
      >
        <SignalPicture {...(tap.named ? { signal: "own", emoji: tap.emoji, sound: tap.named.sound, colour: tap.named.colour } : { signal: tap.key })} life={editing ? "still" : life()} i={i} />
        {locked && <PlusMark />}
        <span className="sigtile__word" aria-hidden="true">
          {tap.named ? tap.label : (SIGNAL_LOOK[tap.key]?.word ?? tap.label)}
        </span>
      </button>
    );
  };
  return (
    <div ref={root} className="sheet sheet--signals" role="dialog" aria-label={making ? "create a signal" : widget ? "signals on your widgets" : "send a signal"}>
      <div className="sheet__bar">
        {(making || widget) && (
          <button type="button" className="sigback" aria-label="back to the signals" onClick={() => (setMaking(null), setWidget(null))}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" /></svg>
          </button>
        )}
        <p className="sheet__title" aria-live="polite">
          {making ? "a signal of our own" : widget ? "on your widgets" : hint ? `${hint} ♡` : editing ? "tap one to change it" : "a little signal ♡"}
        </p>
        {!making && !editing && !widget && (
          <button type="button" className="sigcreate" onClick={create}>
            <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
              <path d="M12 20.4C6.700 16.8 2.8 13.5 2.8 9.2 2.8 6 5.1 3.8 7.9 3.8c1.700 0 3.2.8 4.1 2.2.9-1.4 2.4-2.2 4.1-2.2 2.8 0 5.1 2.2 5.1 5.4 0 4.3-3.9 7.6-9.2 11.2Z" fill="currentColor" />
              <path d="M12 8.2v6.400M8.800 11.4h6.400" stroke="var(--sig-create)" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            create signal{gate.marks(false) && <><PlusMark className="sigcreate__plus" /><span className="sr-only">{plusSaid(true)}</span></>}
          </button>
        )}
        <button type="button" className="sheet__close" aria-label="close signals" onClick={() => leave()}>
          <ChatIcon name="close" size={18} />
        </button>
      </div>
      {making ? (
        <SignalMaker key={making.id ?? "new"} one={making.id ? making : null} mine={mine.length} onDone={() => (setMaking(null), setEditing(false))} />
      ) : widget ? (
        <WidgetSignals size={widget} onSize={setWidget} ours={ours} paid={paid} />
      ) : (
        <>
          <div className="sigrow" role="group" aria-label="signals">
            {SIGNALS.map(tile)}
          </div>
          {ours.length > 0 && (
            <div className="sigours">
              <p>ours</p>
              <button type="button" className="sigours__edit" onClick={() => edit(!editing)}>{editing ? "done" : "edit"}</button>
              <div className="sigrow sigrow--ours" role="group" aria-label="signals of your own">
                {ours.map((tap, i) => (
                  <span key={tap.key} className="sigown" data-asked={asked?.id === tap.key || undefined}>
                    {tile(tap, i + SIGNALS.length)}
                    {editing && (
                      <button type="button" className="sigown__out" aria-label={tap.named.mine ? `delete ${tap.label}` : `hide ${tap.label}`} onClick={() => (haptic("light"), setAsked(tap.named))}>
                        <svg viewBox="0 0 12 12" width="20" height="20" aria-hidden="true"><circle cx="6" cy="6" r="6" fill="currentColor" /><path d="m4 4 4 4M8 4 4 8" stroke="#fff6ee" strokeWidth="1.500" strokeLinecap="round" /></svg>
                      </button>
                    )}
                  </span>
                ))}
              </div>
              {editing && asked && (
                <div className="sigask" role="alertdialog" aria-label={`${asked.mine ? "delete" : "hide"} ${asked.name}?`}>
                  <span>{asked.mine ? "delete" : "hide"} <b>{asked.name}</b>?</span>
                  <button type="button" data-out onClick={() => (haptic("medium"), remove.mutate({ id: asked.id, mine: asked.mine }), setAsked(null))}>{asked.mine ? "delete" : "hide"}</button>
                  <button type="button" onClick={() => setAsked(null)}>keep</button>
                </div>
              )}
            </div>
          )}
          {!editing && <OnWidgets onPick={(size) => (setHint(""), setWidget(size))} />}
        </>
      )}
    </div>
  );
}

/** When what's in the sheet changes, it glides to its new height. */
function useGrow(root, what) {
  const tall = useRef(0);
  useLayoutEffect(() => {
    const node = root.current;
    const now = node.offsetHeight;
    const was = tall.current;
    tall.current = now;
    if (!was || still() || Math.abs(was - now) < 2) return;
    node.animate([{ height: `${was}px` }, { height: `${now}px` }], { duration: 300, easing: EASE.go });
  }, [root, what]);
}
