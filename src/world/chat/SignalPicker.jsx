// The signals to send (round 5): the seven, alive, in one row, and under them the ones the two of them made. A tap gives under
// the finger and a bit of it flies to its card in the chat (signalFlight.jsx). "create signal" sits by the x and turns the
// same sheet into the place where one is made: its emoji, its name, how it feels. Seven of one's own fit; one that's let go
// makes room (what was sent with it stays in the chat, its words travel inside).
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { SIGNAL_LIMITS, PLUS_ON, mayMakeSignal, signalAllowed } from "../../../shared/limits.js";
import { SIGNALS } from "../../../shared/taps.js";
import { SIGNAL_SOUNDS } from "../../lib/chatItems.js";
import { useNameSignal } from "../../lib/chat.js";
import { haptic } from "../../lib/native.js";
import { EASE, still } from "../../shared/edit/motion.js";
import { openPaywall } from "../plus/open.js";
import { ChatIcon } from "./parts.jsx";
import { SIGNAL_LOOK, SignalPicture, colourOf } from "./signalArt.jsx";
import { liftOff } from "./signalFlight.jsx";
import "./signalPicker.css";

const MAX = SIGNAL_LIMITS.paid;
const life = () => (still() ? "still" : "full");

/** How each one feels: its sound and its movement are one choice (signalArt.jsx). */
const FEELS = { thinking: "a heartbeat", morning: "morning birds", hug: "a soft hum", kiss: "a little kiss", miss: "a sigh", night: "a lullaby", water: "water" };
const IDEAS = [
  ["🧋", "boba run"], ["🐻", "bear hug"], ["☕️", "coffee?"], ["🍓", "something sweet"], ["🎮", "one more round"], ["🎬", "movie night"], ["🌧️", "rainy day in"], ["🐱", "cat says hi"],
  ["🛁", "take it easy"], ["💪", "you’ve got this"], ["🏡", "come home"], ["🍜", "noodles tonight"], ["✈️", "soon"], ["🎧", "listen to this"], ["🌸", "just because"], ["🫶", "proud of you"],
];

/** The seven, then theirs. `onPick(tap)` sends; the sheet closes itself. */
export default function SignalPicker({ named = [], paid, onPick, onClose }) {
  const root = useRef(null);
  const [hint, setHint] = useState("");
  const [fired, setFired] = useState(null);
  const [making, setMaking] = useState(false);
  const mine = named.filter((s) => s.mine);
  // Mine first, then the ones the other one made: every one of them is for both.
  const ours = useMemo(() => [...named].sort((a, b) => Number(b.mine) - Number(a.mine)).map((s) => ({ key: s.id, emoji: s.emoji || "♡", label: s.name, named: s })), [named]);
  useGrow(root, making ? "make" : `pick ${ours.length > 0} ${ours.length > 7}`);
  const leave = (after = onClose) => {
    const node = root.current;
    if (!node || still()) return after();
    // It sinks into the writing row; the list follows its edge (ChatPage.jsx watches the composer).
    const { height } = node.getBoundingClientRect();
    node.style.pointerEvents = "none";
    node.animate([{ height: `${height}px`, opacity: 1, marginBottom: "8px" }, { height: "0px", opacity: 0, marginBottom: "0px" }], { duration: 230, easing: "cubic-bezier(.4, 0, .2, 1)", fill: "forwards" }).onfinish = after;
  };
  const pick = (tap, node) => {
    if (fired) return;
    if (!tap.named && !signalAllowed(tap.key, { paid })) return void openPaywall(`signal:${tap.key}`);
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
    if (mayMakeSignal({ mine: 0, paid }) === "plus") return void openPaywall("signal:own");
    setMaking(true);
  };
  const tile = (tap, i) => {
    const locked = PLUS_ON && !tap.named && !signalAllowed(tap.key, { paid });
    return (
      <button
        key={tap.key}
        type="button"
        className="sigtile"
        data-fired={fired === tap.key || undefined}
        data-quiet={(fired && fired !== tap.key) || undefined}
        style={{ "--i": i, "--sig": colourOf(tap.named ? { sound: tap.named.sound } : tap) }}
        aria-label={locked ? `${tap.label}, with plus` : tap.label}
        onPointerDown={() => !fired && setHint(tap.label)}
        onPointerLeave={() => !fired && setHint("")}
        onClick={(event) => pick(tap, event.currentTarget)}
      >
        <SignalPicture {...(tap.named ? { signal: "own", emoji: tap.emoji, sound: tap.named.sound } : { signal: tap.key })} life={life()} i={i} />
        {locked && <PlusMark />}
        <span className="sigtile__word" aria-hidden="true">
          {tap.named ? tap.label : (SIGNAL_LOOK[tap.key]?.word ?? tap.label)}
        </span>
      </button>
    );
  };
  return (
    <div ref={root} className="sheet sheet--signals" role="dialog" aria-label={making ? "create a signal" : "send a signal"}>
      <div className="sheet__bar">
        {making && (
          <button type="button" className="sigback" aria-label="back to the signals" onClick={() => setMaking(false)}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" /></svg>
          </button>
        )}
        <p className="sheet__title" aria-live="polite">
          {making ? "a signal of our own" : hint ? `${hint} ♡` : "a little signal ♡"}
        </p>
        {!making && (
          <button type="button" className="sigcreate" onClick={create}>
            <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
              <path d="M12 20.4C6.700 16.8 2.8 13.5 2.8 9.2 2.8 6 5.1 3.8 7.9 3.8c1.700 0 3.2.8 4.1 2.2.9-1.4 2.4-2.2 4.1-2.2 2.8 0 5.1 2.2 5.1 5.4 0 4.3-3.9 7.6-9.2 11.2Z" fill="currentColor" />
              <path d="M12 8.2v6.400M8.800 11.4h6.400" stroke="var(--sig-create)" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            create signal
          </button>
        )}
        <button type="button" className="sheet__close" aria-label="close signals" onClick={() => leave()}>
          <ChatIcon name="close" size={18} />
        </button>
      </div>
      {making ? (
        <SignalMaker mine={mine} onDone={() => setMaking(false)} />
      ) : (
        <>
          <div className="sigrow" role="group" aria-label="signals">
            {SIGNALS.map(tile)}
          </div>
          {ours.length > 0 && (
            <div className="sigrow sigrow--ours" role="group" aria-label="signals of your own">
              {ours.map((tap, i) => tile(tap, i + SIGNALS.length))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

const PlusMark = () => (
  <span className="sigtile__plus" aria-hidden="true">
    <svg width="9" height="9" viewBox="0 0 12 12"><path d="M6 .5 7.3 4.7 11.5 6 7.3 7.3 6 11.5 4.7 7.3.5 6 4.7 4.7Z" fill="currentColor" /></svg>
  </span>
);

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

/** The first emoji somebody typed or pasted, whatever it's made of. */
export function oneEmoji(text) {
  const clean = String(text ?? "").trim();
  if (!clean) return "";
  const parts = globalThis.Intl?.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(clean)].map((part) => part.segment) : [...clean];
  return parts.at(-1).slice(0, 16);
}

/** One is made here, seen as it will be; and the ones already made, to let go of. */
function SignalMaker({ mine, onDone }) {
  const { add, remove } = useNameSignal();
  const [idea] = useState(() => IDEAS[Math.floor(Math.random() * 5)]);
  const [emoji, setEmoji] = useState(idea[0]);
  const [name, setName] = useState("");
  const [sound, setSound] = useState("thinking");
  const [error, setError] = useState("");
  const [asked, setAsked] = useState(null); // the one that may be let go
  const full = mayMakeSignal({ mine: mine.length, paid: true }) === "full";
  const isIdea = IDEAS.some(([one]) => one === emoji);
  const save = (event) => {
    event.preventDefault();
    if (!name.trim() || add.isPending) return;
    setError("");
    add.mutate({ name, emoji, sound }, { onSuccess: () => (haptic("success"), onDone()), onError: (e) => setError(e?.message ?? "that couldn’t be saved just now") });
  };
  const change = (fn) => (value) => (haptic("light"), fn(value));
  return (
    <form className="sigmake" onSubmit={save}>
      {!full && (
        <>
          <div className="sigmake__top">
            <SignalPicture key={`${emoji} ${sound}`} signal="own" emoji={emoji} sound={sound} life={life()} className="sigmake__picture" />
            <label className="sigmake__name">
              <span>what it says</span>
              <input value={name} maxLength={40} onChange={(event) => setName(event.target.value)} placeholder={IDEAS.find(([one]) => one === emoji)?.[1] ?? "just for you"} enterKeyHint="done" />
            </label>
          </div>
          <div className="sigmake__row" role="group" aria-label="its emoji">
            <label className="sigmake__own" data-on={!isIdea || undefined}>
              <input value="" aria-label="another emoji, from your keyboard" onChange={(event) => oneEmoji(event.target.value) && setEmoji(oneEmoji(event.target.value))} />
              <span aria-hidden="true">{isIdea ? "any" : emoji}</span>
            </label>
            {IDEAS.map(([one]) => (
              <button key={one} type="button" aria-pressed={one === emoji} onClick={() => change(setEmoji)(one)}>
                {one}
              </button>
            ))}
          </div>
          <div className="sigmake__row sigmake__row--feels" role="radiogroup" aria-label="how it sounds and moves">
            {SIGNAL_SOUNDS.map((key) => (
              <button key={key} type="button" role="radio" aria-checked={sound === key} onClick={() => change(setSound)(key)}>
                <SignalPicture signal="own" emoji={emoji} sound={key} size={30} life={life()} />
                {FEELS[key] ?? key}
              </button>
            ))}
          </div>
        </>
      )}
      {mine.length > 0 && (
        <div className="sigmake__mine">
          <p>{full ? `that’s all ${MAX} ♡ let one go to make another` : `yours, ${mine.length} of ${MAX}`}</p>
          <div>
            {mine.map((s) => (
              <button key={s.id} type="button" data-asked={asked === s.id || undefined} aria-label={asked === s.id ? `let ${s.name} go` : `${s.name}, let it go?`} onClick={() => (asked === s.id ? (haptic("light"), remove.mutate(s.id), setAsked(null)) : setAsked(s.id))}>
                <SignalPicture signal="own" emoji={s.emoji} sound={s.sound} size={38} life="still" />
                {asked === s.id ? <b>let go</b> : <svg viewBox="0 0 12 12" width="16" height="16" aria-hidden="true"><circle cx="6" cy="6" r="6" fill="currentColor" /><path d="m4 4 4 4M8 4 4 8" stroke="#fffaf2" strokeWidth="1.5" strokeLinecap="round" /></svg>}
              </button>
            ))}
          </div>
        </div>
      )}
      {error && <p className="sigmake__error" role="alert">{error}</p>}
      {!full && (
        <button type="submit" className="sigmake__save" disabled={!name.trim() || add.isPending}>
          {add.isPending ? "saving…" : "save it ♡"}
        </button>
      )}
    </form>
  );
}
