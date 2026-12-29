import { useEffect, useRef, useState } from "react";
import { CUPS, PACES, SWAPS } from "../../../../../../shared/duo/teacup-shuffle.js";
import { haptic } from "../../../../../lib/native.js";
import { prefersLessMotion } from "../../../../../shared/effects.js";
import { CupTable, StarCharm } from "../../../games/luck/cups/Cups.jsx";
import { useKept } from "../_kept/useKept.js";
import { Loved, Making, OnItsWay, Unwrap, useSays } from "../_made/Gift.jsx";
import { markGiven } from "../_made/send.js";
import TeaGift from "../_made/TeaGift.jsx";
import "./teacup.css";

// Teacup shuffle (phase 7b): the maker hides the star under a cup and shuffles the tray by hand; the
// receiver watches that shuffle once (the server hands their phone the swaps only then) and picks a
// cup. Nothing typed.

const STEP = { gentle: 900, brisk: 620, quick: 400 };
const STILL = [0, 1, 2];
const TAG = [66, 46];
const OPEN_MS = 1200;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Where each cup stands (slotOf[cup]) after these swaps of two places. */
function slotsAfter(swaps) {
  const at = [...STILL];
  for (const [a, b] of swaps) {
    const ca = at.indexOf(a);
    const cb = at.indexOf(b);
    at[ca] = b;
    at[cb] = a;
  }
  return at;
}

function randomSwap(last) {
  for (;;) {
    const a = Math.floor(Math.random() * CUPS);
    const b = (a + 1 + Math.floor(Math.random() * (CUPS - 1))) % CUPS;
    const pair = [Math.min(a, b), Math.max(a, b)];
    if (!last || `${pair}` !== `${[...last].sort()}`) return pair;
  }
}

export default function Game({ duo }) {
  const { view, done } = duo;
  const [opened, setOpened] = useKept("teacup-shuffle", duo.match?.id ?? "first", "opened", false);
  if (duo.making) return <Hide duo={duo} />;
  if (!view) return null;
  if (done) return <Found duo={duo} />;
  const draw = (open) => <TeaGift open={open} />;
  if (view.making)
    return (
      <OnItsWay duo={duo} what="the teacups" draw={draw} tag={TAG} openMs={OPEN_MS}>
        {view.watched && <p className="cc-news">{duo.names?.[duo.them] ?? "they"} watched it, and is thinking</p>}
      </OnItsWay>
    );
  if (!opened && !view.watched) return <Unwrap duo={duo} what="three teacups" label="lift the lid ♡" draw={draw} tag={TAG} openMs={OPEN_MS} onOpened={() => setTimeout(() => setOpened(true), 160)} />;
  return <Watch duo={duo} />;
}

/** Making: the star goes under a cup, then the cups change places, by finger or by themselves. */
function Hide({ duo }) {
  // The last match this pair had, so a sent shuffle doesn't come back in the next one.
  const after = duo.match?.id ?? "first";
  const [cup, setCup] = useKept("teacup-shuffle", after, "cup", null);
  const [swaps, setSwaps] = useKept("teacup-shuffle", after, "swaps", [], Array.isArray);
  const [pace, setPace] = useState(PACES[0]);
  const [first, setFirst] = useState(null);
  const [showing, setShowing] = useState(false);
  const [busy, setBusy] = useState(false);
  const table = useRef(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const slotOf = slotsAfter(swaps);
  const them = duo.names?.[duo.them] ?? "them";
  const left = SWAPS[0] - swaps.length;

  async function hide(which) {
    setCup(which);
    setShowing(true);
    haptic("light");
    await wait(620);
    if (!alive.current) return;
    setShowing(false);
    haptic("medium");
  }
  async function trade(a, b, ms = 420) {
    if (busy || swaps.length >= SWAPS[1]) return;
    setBusy(true);
    setFirst(null);
    haptic("light");
    await table.current?.swap(a, b, ms);
    if (!alive.current) return;
    setSwaps((list) => [...list, [a, b]]);
    setBusy(false);
  }
  async function shuffleForMe() {
    if (busy) return;
    setBusy(true);
    setFirst(null);
    let list = swaps.length + 6 > SWAPS[1] ? [] : [...swaps];
    const until = list.length + 6;
    let now = slotsAfter(list);
    if (!list.length && swaps.length) setSwaps([]);
    while (list.length < until) {
      const pair = randomSwap(list.at(-1));
      now = (await table.current?.swap(pair[0], pair[1], STEP[pace] * 0.62, now)) ?? now;
      if (!alive.current) return;
      list = [...list, pair];
      setSwaps(list);
      haptic("light");
    }
    setBusy(false);
  }
  async function back() {
    const last = swaps.at(-1);
    if (busy || !last) return;
    setBusy(true);
    await table.current?.swap(last[0], last[1], 300);
    if (!alive.current) return;
    setSwaps((list) => list.slice(0, -1));
    setBusy(false);
    haptic("light");
  }
  return (
    <Making
      duo={duo}
      title={cup == null ? "tap a cup to hide the star" : "now mix them up"}
      canSend={cup != null && left <= 0 && !busy}
      why={cup == null ? `${them} will watch once, then guess` : left > 0 ? `${left} more ${left === 1 ? "swap" : "swaps"}: drag a cup onto another` : " "}
      sendLabel={`put the lid on for ${them} ♡`}
      onSend={() => {
        markGiven("teacup-shuffle");
        return duo.start({ cup, swaps, pace });
      }}
    >
      <div className="tc-room">
        {cup == null && (
          <span className="tc-star" aria-hidden="true">
            <StarCharm />
          </span>
        )}
        <CupTable
          ref={table}
          slotOf={slotOf}
          charm={cup}
          lifted={showing ? [cup] : []}
          held={first}
          label="the cups: tap one, then another, to swap them"
          onPick={(which) => {
            if (busy || showing) return;
            if (cup == null) return void hide(which);
            if (first == null) {
              setFirst(which);
              haptic("light");
            } else if (first === which) setFirst(null);
            else trade(slotOf[first], slotOf[which]);
          }}
          onDrag={cup == null || busy ? undefined : (which, slot) => trade(slotOf[which], slot, 300)}
        />
      </div>
      <ol className="tc-beads" aria-label={`${swaps.length} of ${SWAPS[1]} swaps`} data-hidden={cup == null || undefined}>
        {Array.from({ length: SWAPS[1] }, (_, i) => (
          <li key={i} data-on={i < swaps.length || undefined} data-need={i < SWAPS[0] || undefined} />
        ))}
      </ol>
      <div className="tc-tools" data-hidden={cup == null || undefined}>
        <button type="button" className="gift__idea" disabled={cup == null || busy} onClick={shuffleForMe}>
          mix them for me
        </button>
        <button type="button" className="gift__idea" disabled={!swaps.length || busy} onClick={back}>
          one back
        </button>
      </div>
      <div className="tc-pace" role="radiogroup" aria-label="how fast they see it" data-hidden={cup == null || undefined}>
        {PACES.map((p) => (
          <button key={p} type="button" role="radio" aria-checked={p === pace} disabled={cup == null} onClick={() => (setPace(p), haptic("light"))}>
            {p}
          </button>
        ))}
      </div>
    </Making>
  );
}

/** Watching it once, and picking. */
function Watch({ duo }) {
  const { view } = duo;
  const shuffle = view.shuffle ?? null;
  const [state, setState] = useState("ready"); // ready | star | moving | pick | picked
  const [slotOf, setSlotOf] = useState(STILL);
  const [gone, setGone] = useState(0);
  const [picked, setPicked] = useState(null);
  const table = useRef(null);
  const alive = useRef(true);
  const them = duo.names?.[duo.them] ?? "they";
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  async function watch() {
    if (state !== "ready") return;
    setState("star");
    let set = shuffle;
    if (!set) {
      const match = await duo.move({ type: "watch" });
      set = match?.view?.shuffle ?? null;
      if (!set) return void setState("ready");
    }
    await wait(1300);
    if (!alive.current) return;
    setState("moving");
    haptic("light");
    await wait(420);
    const ms = STEP[view.pace] ?? 900;
    let now = STILL;
    for (const [i, [a, b]] of set.swaps.entries()) {
      now = (await table.current?.swap(a, b, ms * 0.84, now)) ?? now;
      if (!alive.current) return;
      setSlotOf(now);
      setGone(i + 1);
      await wait(ms * 0.12);
    }
    if (!alive.current) return;
    setState("pick");
    haptic("medium");
  }
  async function pick(cup) {
    setPicked(cup);
    setState("picked");
    haptic("medium");
    const match = await duo.move({ type: "pick", cup: slotOf[cup] });
    if (!match && alive.current) {
      setPicked(null);
      setState("pick");
    }
  }
  const says = state === "ready" ? (view.watched ? "one more look?" : `follow ${them}’s star`) : state === "star" ? "here it is…" : state === "moving" ? "don’t blink" : state === "pick" ? "which cup is it under?" : "…";
  useSays(duo, says);
  return (
    <div className="gift gift--make" data-open>
      <div className="gift__table">
        <div className="tc-room">
          <CupTable ref={table} slotOf={slotOf} charm={state === "star" || state === "picked" ? (shuffle?.cup ?? null) : null} lifted={state === "star" && shuffle ? [shuffle.cup] : picked != null ? [picked] : []} onPick={state === "pick" ? pick : undefined} />
        </div>
        <ol className="tc-beads" aria-hidden="true" data-hidden={state === "ready" || undefined}>
          {Array.from({ length: view.count ?? shuffle?.swaps.length ?? 0 }, (_, i) => (
            <li key={i} data-on={i < gone || undefined} data-need />
          ))}
        </ol>
      </div>
      <div className="gift__foot">
        {state === "ready" && (
          <button type="button" className="duo-button duo-button--big" disabled={duo.pending} onClick={watch}>
            {view.watched ? "show me again ♡" : "i’m watching ♡"}
          </button>
        )}
      </div>
    </div>
  );
}

/** How it went: their cup comes up, then the one with the star. */
function Found({ duo }) {
  const { view } = duo;
  const shuffle = view.shuffle ?? view.revealed ?? null;
  const slotOf = slotsAfter(shuffle?.swaps ?? []);
  const theirs = view.pick != null ? slotOf.indexOf(view.pick) : null;
  const found = theirs === shuffle?.cup;
  const [up, setUp] = useState(() => duo.revealed);
  useEffect(() => {
    if (up) return undefined;
    const calm = prefersLessMotion();
    const timers = [setTimeout(() => (setUp(true), haptic(found ? "medium" : "light")), calm || found ? 0 : 700), setTimeout(() => duo.reveal?.(), calm ? 0 : found ? 500 : 1300)];
    return () => timers.forEach(clearTimeout);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const who = view.making ? (duo.names?.[duo.them] ?? "them") : "you";
  return (
    <div className="gift gift--make" data-open>
      <div className="gift__table">
        <div className="tc-room">
          <CupTable slotOf={slotOf} charm={shuffle?.cup ?? null} lifted={[theirs, ...(up ? [shuffle?.cup] : [])]} marks={theirs == null ? {} : { [theirs]: who }} />
        </div>
      </div>
      {!view.making && (
        <div className="gift__foot">
          <Loved id={duo.match?.id} words={found ? "found your star ♡" : "that was sneaky ♡"} />
        </div>
      )}
    </div>
  );
}
