// A signal of their own is made here, or one of theirs made anew (round 7): it's seen as it will be all the while. Its emoji
// (ten that come up most, or any from the keyboard), what it says, and its colour: a few that suit it, or any there is.
import { useRef, useState } from "react";
import { SIGNAL_LIMITS } from "../../../shared/limits.js";
import { useNameSignal } from "../../lib/chat.js";
import { haptic } from "../../lib/native.js";
import { still } from "../../shared/edit/motion.js";
import { usePlusGate } from "../plus/gate.jsx";
import { oneEmoji } from "./oneEmoji.js";
import { SignalPicture, colourOf } from "./signalArt.jsx";
import "./signalMaker.css";
import { pointOut } from "../../shared/missing/missing.js";

/** Its emoji, what it says when they give it no words, and how it moves and sounds. */
const IDEAS = [
  ["🫶", "proud of you", "hug"], ["📞", "call me", "kiss"], ["🚗", "on my way", "morning"], ["🏡", "come home", "hug"], ["🍜", "let’s eat", "water"],
  ["☕️", "coffee?", "miss"], ["🎬", "movie night", "night"], ["🎮", "play with me", "morning"], ["🔥", "looking good", "thinking"], ["🌸", "just because", "night"],
];
const COLOURS = [["#ff4d64", "red"], ["#ff7d4a", "coral"], ["#f0b02e", "yellow"], ["#4fb477", "green"], ["#2fb5c9", "aqua"], ["#5b8def", "blue"], ["#9a78f0", "violet"], ["#ff5cb0", "pink"]];

const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
const hslToHex = (h, s, l) => {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n) => Math.round(255 * (l / 100 - a * Math.max(-1, Math.min((n + h / 30) % 12 - 3, 9 - ((n + h / 30) % 12), 1)))).toString(16).padStart(2, "0");
  return `#${f(0)}${f(8)}${f(4)}`;
};
const hexToHsl = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: d ? (d / (1 - Math.abs(2 * l - 1))) * 100 : 0, l: l * 100 };
};

/** A strip one drags along; `value` and `onChange` from 0 to 1. */
function Strip({ value, onChange, label, paint, knob }) {
  const box = useRef(null);
  const move = (event) => {
    const { left, width } = box.current.getBoundingClientRect();
    onChange(clamp((event.clientX - left) / width, 0, 1));
  };
  return (
    <div
      ref={box}
      className="sgm-strip"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      style={{ background: paint }}
      onKeyDown={(event) => {
        const by = { ArrowRight: 0.03, ArrowUp: 0.03, ArrowLeft: -0.03, ArrowDown: -0.03 }[event.key];
        if (by) (event.preventDefault(), onChange(clamp(value + by, 0, 1)));
      }}
      onPointerDown={(event) => (event.currentTarget.setPointerCapture?.(event.pointerId), haptic("selection"), move(event))}
      onPointerMove={(event) => event.currentTarget.hasPointerCapture?.(event.pointerId) && move(event)}
    >
      <i style={{ left: `calc(15px + ${value} * (100% - 30px))`, background: knob }} />
    </div>
  );
}
/** Any colour: which one, and from soft to deep. (Always one that can be seen on a light and on a dark tile.) */
function AnyColour({ colour, onChange }) {
  const [{ h, l }, set] = useState(() => { const { h: hue, l: light } = hexToHsl(colour); return { h: hue, l: clamp((light - 40) / 34, 0, 1) }; });
  const hexAt = (hue, deep) => hslToHex(hue, 78 + 10 * (1 - deep), 40 + deep * 34);
  const put = (next) => (set(next), onChange(hexAt(next.h, next.l)));
  return (
    <div className="sgm-any">
      <Strip label="the colour" value={h / 360} onChange={(n) => put({ h: n * 359.9, l })} knob={hexAt(h, 0.5)} paint="linear-gradient(90deg, #f04a4a, #f0c24a 17%, #58c95e 33%, #3fc6cf 50%, #5b7bf0 67%, #d95bea 83%, #f04a4a)" />
      <Strip label="from deep to soft" value={l} onChange={(n) => put({ h, l: n })} knob={hexAt(h, l)} paint={`linear-gradient(90deg, ${hexAt(h, 0)}, ${hexAt(h, 0.5)}, ${hexAt(h, 1)})`} />
    </div>
  );
}

const Cross = () => (
  <svg viewBox="0 0 12 12" width="18" height="18" aria-hidden="true"><circle cx="6" cy="6" r="6" fill="currentColor" /><path d="m4 4 4 4M8 4 4 8" stroke="var(--sgm-paper)" strokeWidth="1.5" strokeLinecap="round" /></svg>
);

/** `one`: the signal that's made anew, or null for a new one. `mine`: how many of theirs there are. */
export default function SignalMaker({ one = null, mine = 0, onDone }) {
  const { add, change } = useNameSignal();
  const work = one ? change : add;
  const [emoji, setEmoji] = useState(one?.emoji ?? IDEAS[0][0]);
  const [name, setName] = useState(one?.name ?? "");
  const [colour, setColour] = useState(() => one?.colour ?? (one ? colourOf(one) : COLOURS[0][0]));
  const [any, setAny] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const field = useRef(null);
  const idea = IDEAS.find(([each]) => each === emoji);
  const own = !idea;
  const known = COLOURS.some(([hex]) => hex === colour);
  const words = name.trim() || idea?.[1] || "";
  const sound = one && emoji === one.emoji ? one.sound : (idea?.[2] ?? "thinking");
  const gate = usePlusGate();
  const save = async (event) => {
    event.preventDefault();
    if (work.isPending || pointOut([!words && { at: () => document.querySelector(".sgm__name input"), say: "what it says" }], { so: "it’s yours" })) return;
    // Anybody can make one and look at it; keeping it is plus. (Closed again: it's still here, as they made it.)
    if (gate.on && !one && !(await gate.ask({ reason: "signal:own", name: "a signal of your own", art: <span className="pl-signal"><SignalPicture signal="own" emoji={emoji} sound={sound} colour={colour} life="still" /></span> }))) return;
    if (!one && mine >= SIGNAL_LIMITS.paid) return setError(`that’s all ${SIGNAL_LIMITS.paid} ♡ take one out first`);
    setError("");
    return work.mutate({ ...(one ? { id: one.id } : {}), name: words, emoji, sound, colour }, { onSuccess: () => (haptic("success"), onDone()), onError: (e) => setError(e?.message ?? "that couldn’t be saved just now") });
  };
  /** From the keyboard: the first emoji is taken and the keyboard goes; letters stay out. */
  const type = (value) => {
    const found = oneEmoji(value);
    setTyped(found ? "" : value.slice(-1).trim() ? "x" : "");
    if (!found) return;
    haptic("light");
    setEmoji(found);
    field.current?.blur();
  };
  const pick = (each) => (haptic("light"), setTyped(""), setEmoji(each));
  return (
    <form className="sgm" onSubmit={save} style={{ "--sig": colour }}>
      <div className="sgm__top">
        <SignalPicture key={emoji} signal="own" emoji={emoji} sound={sound} colour={colour} life={still() ? "still" : "full"} className="sgm__picture" />
        <label className="sgm__name">
          <span>what it says</span>
          <input value={name} maxLength={40} onChange={(event) => setName(event.target.value)} placeholder={idea?.[1] ?? "a few words"} enterKeyHint="done" />
        </label>
      </div>
      <div className="sgm__emoji" role="group" aria-label="its emoji">
        {IDEAS.map(([each]) => (
          <button key={each} type="button" aria-pressed={each === emoji} onClick={() => pick(each)}>{each}</button>
        ))}
        <span className="sgm__own" data-on={own || undefined}>
          <label>
            <input ref={field} value="" aria-label="any other emoji, from your keyboard" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" onChange={(event) => type(event.target.value)} onBlur={() => setTyped("")} onKeyDown={(event) => event.key === "Enter" && (event.preventDefault(), event.currentTarget.blur())} />
            {own ? <span>{emoji}</span> : (
              <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" aria-hidden="true"><path d="M20.300 11.500a8.500 8.500 0 1 1-7.800-7.800" /><path d="M8.600 14.300c.8 1.200 2 1.800 3.400 1.800s2.600-.6 3.400-1.800" /><path d="M9.300 9.800h.01M14.700 9.800h.01" strokeWidth="2.600" /><path d="M18.800 2.500v6M15.800 5.500h6" /></svg>
            )}
          </label>
          {own && <button type="button" className="sgm__clear" aria-label="take this emoji away" onClick={() => pick(IDEAS[0][0])}><Cross /></button>}
        </span>
      </div>
      <p className="sgm__hint" data-on={typed ? "" : undefined} role="status">{typed ? "that’s a letter. the emoji are on the smiley key of your keyboard." : ""}</p>
      <div className="sgm__colours" role="radiogroup" aria-label="its colour">
        {COLOURS.map(([hex, label]) => (
          <button key={hex} type="button" role="radio" aria-checked={colour === hex} aria-label={label} style={{ "--c": hex }} onClick={() => (haptic("selection"), setAny(false), setColour(hex))} />
        ))}
        <button type="button" className="sgm__rainbow" aria-expanded={any} aria-label="any other colour" data-on={!known || undefined} style={{ "--c": colour }} onClick={() => (haptic("selection"), setAny((was) => !was))} />
      </div>
      {any && <AnyColour colour={colour} onChange={setColour} />}
      {error && <p className="sgm__error" role="alert">{error}</p>}
      <button type="submit" className="sgm__save" disabled={work.isPending}>{work.isPending ? "saving…" : "save it ♡"}</button>
    </form>
  );
}
