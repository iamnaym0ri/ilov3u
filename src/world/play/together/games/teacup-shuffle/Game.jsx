import { useEffect, useRef, useState } from "react";
import { CUPS, PACES, SWAPS, charmAfter } from "../../../../../../shared/duo/teacup-shuffle.js";
import { haptic } from "../../../../../lib/native.js";
import { useKept } from "../_kept/useKept.js";
import { MakerFrame, Sent } from "../_made/Made.jsx";
import "./teacup.css";

// Teacup shuffle (phase 7b): the maker hides the charm and sets the swaps; the receiver watches the
// shuffle once (the server hands their phone the swaps only then) and picks a cup. Nothing typed.

const COLOURS = ["#ffb8d5", "#c9a8f5", "#97dcc8"];
const STEP = { gentle: 900, brisk: 620, quick: 400 };
const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function randomSwaps(count = 6) {
  const list = [];
  for (let i = 0; i < count; i += 1) {
    const a = Math.floor(Math.random() * CUPS);
    const b = (a + 1 + Math.floor(Math.random() * (CUPS - 1))) % CUPS;
    list.push([a, b]);
  }
  return list;
}

/** Where each cup stands (slot) after the first `step` swaps: swaps trade the cups in two slots. */
function slotsAfter(swaps, step) {
  const at = Array.from({ length: CUPS }, (_, i) => i); // at[cup] = slot
  for (const [a, b] of swaps.slice(0, step)) {
    const ca = at.indexOf(a);
    const cb = at.indexOf(b);
    at[ca] = b;
    at[cb] = a;
  }
  return at;
}

function Cup({ colour, lifted }) {
  return (
    <svg viewBox="0 0 80 70" className="tc-cup" data-lifted={lifted || undefined} aria-hidden="true">
      <path d="M8 62 16 10h48l8 52z" fill={colour} stroke="#4a2f57" strokeWidth="3" strokeLinejoin="round" />
      <path d="M12 10h56" stroke="#4a2f57" strokeWidth="3" strokeLinecap="round" />
      <path d="M22 30h36" stroke="#fffaf3" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

/** Three cups on the table; cup `i` stands in slot `slots[i]`. The charm sits under slot `charm`. */
function Table({ slots, charm, showCharm, lift = [], onPick, label }) {
  return (
    <div className="tc-table" role={onPick ? "radiogroup" : undefined} aria-label={label}>
      {showCharm && charm != null && <span className="tc-charm" style={{ "--slot": charm }} aria-hidden="true" />}
      {slots.map((slot, cup) => (
        <button
          key={cup}
          type="button"
          className="tc-place"
          style={{ "--slot": slot }}
          disabled={!onPick}
          onClick={() => onPick?.(slot)}
          aria-label={`the cup in place ${slot + 1}`}
        >
          <Cup colour={COLOURS[cup]} lifted={lift.includes(slot)} />
        </button>
      ))}
    </div>
  );
}

const STILL = [0, 1, 2];

function Maker({ duo }) {
  // The last match this pair had, so a sent shuffle doesn't come back in the next one.
  const after = duo.match?.id ?? "first";
  const [cup, setCup] = useKept("teacup-shuffle", after, "cup", null);
  const [swaps, setSwaps] = useKept("teacup-shuffle", after, "swaps", [], Array.isArray);
  const [first, setFirst] = useState(null);
  const [pace, setPace] = useState(PACES[0]);
  const enough = swaps.length >= SWAPS[0];
  function tap(slot) {
    if (cup == null) return setCup(slot);
    if (swaps.length >= SWAPS[1]) return;
    if (first == null) return setFirst(slot);
    if (first !== slot) setSwaps((list) => [...list, [first, slot]]);
    setFirst(null);
  }
  return (
    <MakerFrame
      duo={duo}
      title="hide the charm ♡"
      hint={cup == null ? "tap a cup to hide the charm under it" : `now the shuffle: tap two cups to swap them (${SWAPS[0]} to ${SWAPS[1]} swaps)`}
      canSend={cup != null && enough}
      onSend={() => duo.start({ cup, swaps, pace })}
    >
      <Table slots={STILL} charm={cup} showCharm={cup != null && swaps.length === 0} lift={first == null ? [] : [first]} onPick={tap} label="the cups" />
      <p className="made-sent__line">
        {swaps.length} {swaps.length === 1 ? "swap" : "swaps"}
        {cup != null && swaps.length > 0 ? ` · the charm ends under cup ${charmAfter(cup, swaps) + 1}` : ""}
      </p>
      <div className="made-chips">
        <button type="button" className="made-chip" disabled={cup == null} onClick={() => setSwaps(randomSwaps())}>
          shuffle for me
        </button>
        <button type="button" className="made-chip" disabled={!swaps.length} onClick={() => setSwaps((list) => list.slice(0, -1))}>
          undo a swap
        </button>
      </div>
      <div className="made-chips" role="radiogroup" aria-label="how fast">
        {PACES.map((p) => (
          <button key={p} type="button" role="radio" aria-checked={p === pace} className="made-chip" onClick={() => setPace(p)}>
            {p}
          </button>
        ))}
      </div>
    </MakerFrame>
  );
}

/** Plays the shuffle once: the charm shows, the cups drop, then each swap in turn. */
function useShuffle(shuffle, pace, run) {
  const [step, setStep] = useState(-1);
  const timer = useRef(null);
  // Keyed on the swaps themselves: a refetched board (a new object) doesn't start it over.
  const sig = shuffle ? JSON.stringify(shuffle.swaps) : null;
  useEffect(() => {
    if (!run || !shuffle) return undefined;
    const wait = reduced() ? Math.max(STEP[pace] ?? 900, 900) : STEP[pace] ?? 900;
    let at = -1;
    const tick = () => {
      at += 1;
      setStep(at);
      if (at <= shuffle.swaps.length) timer.current = setTimeout(tick, at === 0 ? 1200 : wait);
    };
    tick();
    return () => clearTimeout(timer.current);
  }, [run, sig, pace]); // eslint-disable-line react-hooks/exhaustive-deps
  const finished = shuffle && step > shuffle.swaps.length;
  return { step, finished };
}

export default function Game({ duo }) {
  const { view, done } = duo;
  const [watching, setWatching] = useState(false);
  const shuffle = view?.shuffle ?? view?.revealed ?? null;
  const replay = Boolean(view?.watched && !done && !view?.making);
  const { step, finished } = useShuffle(shuffle?.swaps ? shuffle : null, view?.pace, watching || replay);
  if (duo.making) return <Maker duo={duo} />;
  if (!view) return null;
  if (view.making || done) {
    const where = shuffle?.swaps ? charmAfter(shuffle.cup, shuffle.swaps) : null;
    const slots = shuffle?.swaps ? slotsAfter(shuffle.swaps, shuffle.swaps.length) : STILL;
    const line = done
      ? view.making
        ? duo.result?.found
          ? "they found the charm ♡"
          : "they picked the wrong cup ♡ it was a good shuffle"
        : duo.result?.found
          ? "you found it ♡"
          : "it was under the other one ♡"
      : undefined;
    return (
      <Sent duo={duo} line={line}>
        <Table slots={slots} charm={where} showCharm={done} lift={done && view.pick != null ? [view.pick] : []} label="the cups" />
      </Sent>
    );
  }
  const swaps = shuffle?.swaps ?? [];
  const slots = step <= 0 ? STILL : slotsAfter(swaps, Math.min(step, swaps.length));
  const showCharm = step === 0;
  return (
    <div className="made-sent">
      <Table
        slots={slots}
        charm={shuffle?.cup}
        showCharm={showCharm}
        lift={showCharm ? [shuffle?.cup] : []}
        onPick={finished ? (slot) => (haptic("light"), duo.move({ type: "pick", cup: slot })) : undefined}
        label={finished ? "pick a cup" : "the cups"}
      />
      {!view.watched && !watching && (
        <button
          type="button"
          className="duo-button duo-button--big"
          disabled={duo.pending}
          onClick={async () => {
            await duo.move({ type: "watch" });
            setWatching(true);
          }}
        >
          watch the shuffle ♡
        </button>
      )}
      <p className="made-sent__line">{finished ? "which cup is it under?" : step >= 0 ? `swap ${Math.max(0, Math.min(step, swaps.length))} of ${swaps.length}` : "you see it once ♡"}</p>
    </div>
  );
}
