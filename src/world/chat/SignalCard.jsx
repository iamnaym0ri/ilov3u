// A signal in the chat (round 5): its picture, its line, and for one that came to you, the ways to answer. The first time it's
// seen it arrives in its own way: the picture comes to life and three small bits come off it. After that it lives quietly,
// and only while it's on the screen. A tap on the picture plays it again.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { signalAllowed } from "../../../shared/limits.js";
import { SIGNALS, answerMode, tapLine, tapWords } from "../../../shared/taps.js";
import { haptic } from "../../lib/native.js";
import { usePeople } from "../../lib/session.js";
import { still as prefersLessMotion } from "../../shared/edit/motion.js";
import { useResting } from "../../shared/resting.js";
import { PlusMark, plusSaid, usePlusGate } from "../plus/gate.jsx";
import { usePaid } from "../plus/usePlus.js";
import { HEART, SIGNAL_LOOK, SignalPicture, colourOf, pictureOf } from "./signalArt.jsx";
import { Flight, liftOff, takeFlight } from "./signalFlight.jsx";
import { tapOf } from "./snippet.js";
import { timeOf } from "./when.js";
import "./signalCard.css";

/** Seen arriving since the app was opened: once each. One from yesterday is simply there. */
const greeted = new Set();
const FRESH_MS = 24 * 3600 * 1000;
/** How long what goes over the card takes, at most (signalCard.css): longer than the picture's own arrival. */
const AIR_MS = 1500;
const BITS = 3;

/** How the picture lives now: { life, air, play(), flight, land() }. */
function useArrival(root, message, mine, arrive) {
  const id = message.clientId ?? message.id;
  const [flight, setFlight] = useState(() => (arrive === "mine" ? takeFlight() : null));
  const [life, setLife] = useState(() => {
    if (prefersLessMotion()) return "still";
    const fresh = !mine && Date.now() - Date.parse(message.createdAt) < FRESH_MS;
    return !greeted.has(id) && (arrive || fresh) ? "wait" : "full";
  });
  const [air, setAir] = useState(false);
  const [turn, setTurn] = useState(0);
  const come = () => {
    greeted.add(id);
    setTurn((n) => n + 1);
    setLife("come");
    setAir(true);
  };
  useEffect(() => {
    if (!air) return undefined;
    const over = setTimeout(() => setAir(false), AIR_MS);
    return () => clearTimeout(over);
  }, [air, turn]);
  useEffect(() => {
    if (life !== "wait" || flight) return undefined;
    const watcher = new IntersectionObserver((reports) => reports.at(-1).isIntersecting && (watcher.disconnect(), come()), { threshold: 0.6 });
    watcher.observe(root.current);
    return () => watcher.disconnect();
  }, [life, flight]); // eslint-disable-line react-hooks/exhaustive-deps
  return {
    life,
    air,
    turn,
    flight,
    land: () => (setFlight(null), come()),
    settle: () => setLife((now) => (now === "come" ? "full" : now)),
    play: () => {
      if (life !== "full" || air) return;
      haptic("light");
      come();
    },
  };
}

/**
 * `tapBack(key, answers, answering)` sends one back. `responding`: opened from a notification's "Reply with…";
 * `answered`: this phone has answered it already.
 */
export default function SignalCard({ message, mine, names, arrive, onTapBack, onCloseRespond, responding, answered }) {
  const people = usePeople();
  const root = useRef(null);
  const picture = useRef(null);
  const [open, setOpen] = useState(false);
  const [rendered, setRendered] = useState(false);
  const [sent, setSent] = useState(null);
  const wrap = useRef(null);
  const motion = useRef(null);
  useResting(root);
  const arrival = useArrival(root, message, mine, arrive);
  const paid = usePaid();
  const gate = usePlusGate();
  // Answering is once per signal, and an answer isn't answered again.
  const canAnswer = !mine && !answered && !message.answers;

  // Opened from a notification's "Reply with… ✦".
  useEffect(() => {
    if (responding && canAnswer) setOpen(true);
  }, [responding, canAnswer]);
  useEffect(() => {
    if (open) setRendered(true);
  }, [open]);
  // The choices unfold smoothly and fold away just as smoothly (height and fade, Web Animations).
  useLayoutEffect(() => {
    const node = wrap.current;
    if (!node) return;
    motion.current?.cancel();
    if (prefersLessMotion()) {
      if (!open) setRendered(false);
      return;
    }
    if (open) {
      motion.current = node.animate([{ height: "0px", opacity: 0 }, { height: `${node.scrollHeight}px`, opacity: 1 }], { duration: 340, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    } else {
      motion.current = node.animate([{ height: `${node.offsetHeight}px`, opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 220, easing: "cubic-bezier(0.4, 0, 0.8, 0.6)", fill: "forwards" });
      motion.current.onfinish = () => setRendered(false);
    }
  }, [open, rendered]);

  const tap = tapOf(message);
  if (!tap) return null;
  const answers = message.answers ?? null;
  const drawn = pictureOf(tap);
  // The one the signal went to: whichever of the two didn't send it.
  const to = names[message.sender === people.me?.id ? people.partner?.id : people.me?.id];
  const close = () => {
    setOpen(false);
    onCloseRespond?.();
  };
  /** It gives under the finger, and a bit of it flies to the answer. */
  const send = (key, node, asked = false) => {
    if (sent) return;
    // The same one back is always free; another one is what it is in the picker.
    const free = (other) => signalAllowed(other, { answering: other === tap.key, paid });
    if (!asked && !gate.may({ ok: free(key), reason: `signal:${key}`, name: `“${SIGNALS.find((s) => s.key === key)?.label}”`, art: <span className="pl-signal"><SignalPicture signal={key} life="still" /></span>, free: { words: "send the same one back", act: () => send(tap.key, picture.current, true) }, kept: () => send(key, picture.current, true) })) return;
    setSent(key);
    setTimeout(
      () => {
        liftOff(node);
        onTapBack(key, tap.key, message.id);
        setSent(null);
        close();
      },
      prefersLessMotion() ? 0 : 150,
    );
  };
  return (
    <div ref={root} className="signal" data-signal={drawn.signal} data-come={arrival.air || undefined} data-answer={answerMode(tap.key, answers) || undefined} style={{ "--sig": colourOf(tap) }}>
      {arrival.air && <Air key={arrival.turn} picture={drawn} />}
      <button ref={picture} type="button" className="signal__picture" aria-label="play it again" onClick={(event) => (event.stopPropagation(), arrival.play())} onAnimationEnd={(event) => event.animationName.endsWith("-come") && arrival.settle()}>
        <SignalPicture key={arrival.turn} {...drawn} life={arrival.life} />
      </button>
      <span className="signal__words">
        <strong>{tapLine(tap, { mine, answers, from: names[message.sender], to })}</strong>
        <small>
          {tapWords(tap, "", { answers }).note} · {timeOf(message.createdAt)}
        </small>
      </span>
      {arrival.flight && <Flight from={arrival.flight} to={picture} picture={drawn} onLand={arrival.land} />}
      {canAnswer && (
        <div className="signal__answers">
          <button type="button" className="signal__back" data-sent={sent === tap.key || undefined} onClick={(event) => (event.stopPropagation(), send(tap.key, event.currentTarget))}>
            send one back ♡
          </button>
          {!tap.named && (
            <button
              type="button"
              className="signal__other"
              aria-expanded={open}
              onClick={(event) => {
                event.stopPropagation();
                if (open) close();
                else setOpen(true);
              }}
            >
              reply with…
            </button>
          )}
        </div>
      )}
      {rendered && canAnswer && !tap.named && (
        <div ref={wrap} className="signal__picker-wrap">
          <div className="signal__picker" role="group" aria-label="Reply with another signal">
            {SIGNALS.filter((other) => other.key !== tap.key).map((other, i) => (
              <button key={other.key} type="button" className="signal__pick" data-sent={sent === other.key || undefined} style={{ "--i": i, "--sig": colourOf(other) }} aria-label={`${other.label}${plusSaid(gate.marks(signalAllowed(other.key, { paid })))}`} onClick={(event) => (event.stopPropagation(), send(other.key, event.currentTarget))}>
                <SignalPicture signal={other.key} life={prefersLessMotion() ? "still" : "full"} i={i} />
                {gate.marks(signalAllowed(other.key, { paid })) && <PlusMark />}
                <span className="signal__pick-word" aria-hidden="true">
                  {SIGNAL_LOOK[other.key]?.word ?? other.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Three small hearts in its colour, or three of their own emoji (signalCard.css): gone when it's over. */
function Air({ picture }) {
  return (
    <span className="signal__air" aria-hidden="true">
      {Array.from({ length: BITS }, (_, i) => (
        <i key={i} style={{ "--n": i }}>
          {picture.emoji ?? <svg width="12" height="12" viewBox="0 0 24 24"><path d={HEART} fill="currentColor" /></svg>}
        </i>
      ))}
    </span>
  );
}
