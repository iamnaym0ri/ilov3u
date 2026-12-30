import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CUPS, PACES, SWAPS } from "../../../../../../shared/duo/teacup-shuffle.js";
import { feel } from "../../../games/_solo/feel.js";
import { burst, fly, hold, letGo, nope, spring, squash, stillness } from "../../../games/_solo/motion.js";
import { useDrag, useShow } from "../../../games/_solo/show.jsx";
import { Choice, Go, Quiet } from "../../../games/_solo/Solo.jsx";
import { play, unlockAudio } from "../../../games/luck/_kit/sound.js";
import { CupTable, StarCharm } from "../../../games/luck/cups/Cups.jsx";
import { useKept } from "../_kept/useKept.js";
import { Loved, Making, OnItsWay, Unwrap, useSays } from "../_made/Gift.jsx";
import { markGiven } from "../_made/send.js";
import TeaGift from "../_made/TeaGift.jsx";
import "../_live/sign.css";
import "./teacup.css";

// Teacup shuffle (phase 7b): the maker puts the star under a cup (dragged there, or a cup is tapped and it hops under) and shuffles the
// tray by hand; the receiver watches that shuffle once (the server hands their phone the swaps only then) and picks a cup. Nothing typed.

const STEP = { gentle: 900, brisk: 620, quick: 400 };
const STILL = [0, 1, 2];
const TAG = [66, 46];
const OPEN_MS = 1200;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
/** Where the star lies under this cup, on the screen. */
function under(node) {
  const box = node.getBoundingClientRect();
  const wide = box.width * 0.48;
  return { left: box.left + box.width * 0.47 - wide / 2, top: box.bottom - box.height * 0.01 - wide, width: wide, height: wide };
}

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
  if (!opened && !view.watched) return <Unwrap duo={duo} what="three teacups" label="lift the lid" draw={draw} tag={TAG} openMs={OPEN_MS} onOpened={() => setTimeout(() => setOpened(true), 160)} />;
  return <Watch duo={duo} />;
}

/** A bead on a red thread for every swap. */
const Beads = ({ of, on, need = of, hidden, label }) => (
  <ol className="tc-beads" aria-label={label} aria-hidden={label ? undefined : true} data-hidden={hidden || undefined}>
    {Array.from({ length: of }, (_, i) => (
      <li key={i} data-on={i < on || undefined} data-need={i < need || undefined} />
    ))}
  </ol>
);

/** Making: the star goes under a cup, then the cups change places, by finger or by themselves. */
function Hide({ duo }) {
  // The last match this pair had, so a sent shuffle doesn't come back in the next one.
  const after = duo.match?.id ?? "first";
  const [cup, setCup] = useKept("teacup-shuffle", after, "cup", null);
  const [swaps, setSwaps] = useKept("teacup-shuffle", after, "swaps", [], Array.isArray);
  const [pace, setPace] = useState(PACES[0]);
  const [first, setFirst] = useState(null);
  const [up, setUp] = useState(null); // the cup that's held up
  const [busy, setBusy] = useState(false);
  const table = useRef(null);
  const room = useRef(null);
  const star = useRef(null);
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

  /** Up with the cup, the star hops under it, and down it comes. */
  async function hide(which, from = null) {
    if (busy) return;
    setBusy(true);
    setUp(which);
    feel("lift");
    play("lift");
    const node = star.current;
    const start = from ?? node.getBoundingClientRect();
    Object.assign(node.style, { translate: "", rotate: "", scale: "" });
    const to = under(room.current.querySelectorAll(".cuptable__cup")[which]);
    if (!stillness()) {
      if (!from) await wait(130);
      await fly(node, start, to, { arc: from ? 26 : 74, ms: from ? 260 : 400, scale: [from ? 1.1 : 1, to.width / node.offsetWidth], spin: from ? 0 : -360, hold: true });
    }
    if (!alive.current) return;
    setCup(which);
    feel("set");
    await wait(stillness() ? 300 : 560);
    if (!alive.current) return;
    setUp(null);
    await wait(stillness() ? 0 : 170);
    if (!alive.current) return;
    play("clink");
    feel("step", 1, { quiet: true });
    squash(table.current?.cup(which), { hard: 0.5 });
    setBusy(false);
  }
  // By finger: the cup it's held over lifts itself.
  const over = useRef(null);
  const drag = useDrag({
    slack: 5,
    start: () => {
      if (busy) return false;
      over.current = null;
      feel("lift");
      return true;
    },
    move: ({ x, y, dx, dy }) => {
      hold(star.current, { x: dx, y: dy - 14, rotate: Math.max(-14, Math.min(14, dx * 0.12)), scale: 1.1 });
      const cups = [...room.current.querySelectorAll(".cuptable__cup")].map((node) => node.getBoundingClientRect());
      const at = cups.findIndex((box) => x > box.left && x < box.right && y - 14 < box.bottom + 26 && y > box.top - 60);
      if (at === (over.current ?? -1)) return;
      over.current = at < 0 ? null : at;
      setUp(over.current);
      if (at >= 0) feel("slide", 1);
    },
    end: () => {
      if (over.current != null) return void hide(over.current, star.current.getBoundingClientRect());
      setUp(null);
      letGo(star.current, { kind: "lively" });
    },
    tap: () => {
      feel("tap");
      nope(star.current, { far: 5 });
    },
  });

  async function trade(a, b, ms = 420) {
    if (busy || swaps.length >= SWAPS[1]) return;
    setBusy(true);
    setFirst(null);
    feel("slide");
    await table.current?.swap(a, b, ms);
    if (!alive.current) return;
    play("clink");
    setSwaps((list) => [...list, [a, b]]);
    setBusy(false);
  }
  async function shuffleForMe() {
    if (busy) return;
    setBusy(true);
    setFirst(null);
    feel("tap");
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
      play("clink");
      feel("slide", 0, { quiet: true });
    }
    setBusy(false);
  }
  async function back() {
    const last = swaps.at(-1);
    if (busy || !last) return;
    setBusy(true);
    feel("slide");
    await table.current?.swap(last[0], last[1], 300);
    if (!alive.current) return;
    setSwaps((list) => list.slice(0, -1));
    setBusy(false);
  }
  return (
    <Making
      duo={duo}
      className="bo-teas bo-sign"
      title={cup == null ? "hide the star under a cup" : "now mix them up"}
      canSend={cup != null && left <= 0 && !busy}
      why={cup == null ? `${them} will watch once, then guess` : left > 0 ? `${left} more ${left === 1 ? "swap" : "swaps"}: drag a cup onto another` : " "}
      sendLabel={`put the lid on for ${them}`}
      onSend={() => {
        markGiven("teacup-shuffle");
        return duo.start({ cup, swaps, pace });
      }}
    >
      <div ref={room} className="tc-room" onPointerDownCapture={unlockAudio}>
        <CupTable
          ref={table}
          slotOf={slotOf}
          charm={cup}
          lifted={up == null ? [] : [up]}
          held={first}
          label="the cups: tap one, then another, to swap them"
          onPick={(which) => {
            if (busy) return;
            if (cup == null) return void hide(which);
            if (first == null) {
              setFirst(which);
              feel("tap");
            } else if (first === which) setFirst(null);
            else trade(slotOf[first], slotOf[which]);
          }}
          onDrag={cup == null || busy ? undefined : (which, slot) => trade(slotOf[which], slot, 300)}
        />
        {cup == null && (
          <span className="tc-star" aria-hidden="true">
            <span ref={star} className="bo-teas__star" data-waits={busy || up != null ? undefined : ""} {...drag}>
              <StarCharm />
            </span>
          </span>
        )}
      </div>
      <Beads of={SWAPS[1]} on={swaps.length} need={SWAPS[0]} hidden={cup == null} label={`${swaps.length} of ${SWAPS[1]} swaps`} />
      <div className="tc-tools" data-hidden={cup == null || undefined}>
        <Quiet icon="undo" disabled={!swaps.length || busy} onClick={back}>
          one back
        </Quiet>
        <Quiet icon="again" disabled={cup == null || busy} onClick={shuffleForMe}>
          mix them for me
        </Quiet>
      </div>
      <div className="tc-pace" data-hidden={cup == null || undefined} inert={cup == null || undefined}>
        <Choice
          label="how fast they see it"
          value={pace}
          options={PACES.map((p) => [p, p])}
          onChange={(p) => {
            setPace(p);
            feel("tap");
          }}
        />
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
  const room = useRef(null);
  const alive = useRef(true);
  const them = duo.names?.[duo.them] ?? "they";
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  // From under the lid it comes nearer.
  useLayoutEffect(() => void spring(room.current?.firstElementChild, { y: 46, scale: 0.86 }, {}, { kind: "soft" }), []);
  async function watch() {
    if (state !== "ready") return;
    setState("star");
    feel("tap");
    let set = shuffle;
    if (!set) {
      const match = await duo.move({ type: "watch" });
      set = match?.view?.shuffle ?? null;
      if (!set) return void setState("ready");
    }
    await wait(1300);
    if (!alive.current) return;
    setState("moving");
    await wait(230);
    play("clink");
    feel("set", 0, { quiet: true });
    squash(table.current?.cup(set.cup), { hard: 0.5 });
    await wait(260);
    const ms = STEP[view.pace] ?? 900;
    let now = STILL;
    for (const [i, [a, b]] of set.swaps.entries()) {
      play("tick");
      now = (await table.current?.swap(a, b, ms * 0.84, now)) ?? now;
      if (!alive.current) return;
      setSlotOf(now);
      setGone(i + 1);
      play("clink");
      await wait(ms * 0.12);
    }
    if (!alive.current) return;
    setState("pick");
    feel("lift");
  }
  async function pick(cup) {
    setState("picked");
    feel("tap");
    play("clack");
    // One breath: it rattles under the finger, then it's up.
    nope(table.current?.cup(cup), { far: 3 });
    const [match] = await Promise.all([duo.move({ type: "pick", cup: slotOf[cup] }), wait(stillness() ? 0 : 210).then(() => alive.current && (setPicked(cup), play("lift")))]);
    if (!match && alive.current) {
      setPicked(null);
      setState("pick");
    }
  }
  const says = state === "ready" ? (view.watched ? "one more look?" : `follow ${them}’s star`) : state === "star" ? "here it is…" : state === "moving" ? "don’t blink" : state === "pick" ? "which cup is it under?" : "…";
  useSays(duo, says);
  return (
    <div className="gift gift--make bo-teas bo-sign" data-open>
      <div className="gift__table">
        <div ref={room} className="tc-room" onPointerDownCapture={unlockAudio}>
          <CupTable ref={table} slotOf={slotOf} charm={state === "star" || state === "picked" ? (shuffle?.cup ?? null) : null} lifted={state === "star" && shuffle ? [shuffle.cup] : picked != null ? [picked] : []} onPick={state === "pick" ? pick : undefined} />
        </div>
        <Beads of={view.count ?? shuffle?.swaps.length ?? 0} on={gone} hidden={state === "ready"} />
      </div>
      <div className="gift__foot">
        {state === "ready" && (
          <Go disabled={duo.pending} onClick={watch}>
            {view.watched ? "show me again" : "i’m watching"}
          </Go>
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
  const table = useRef(null);
  const room = useRef(null);
  const show = useShow();
  useEffect(() => {
    if (up) return;
    show(async (rest) => {
      if (!found) {
        await rest(620);
        // The star's own cup gives itself away.
        nope(table.current?.cup(shuffle?.cup), { far: 4 });
        await rest(300);
      } else await rest(140);
      setUp(true);
      play("lift");
      await rest(170);
      const at = under(room.current.querySelectorAll(".cuptable__cup")[shuffle?.cup ?? 0]);
      const spot = { x: at.left + at.width / 2, y: at.top + at.height / 2 };
      if (found) {
        const box = room.current.getBoundingClientRect();
        burst(room.current, spot.x - box.left, spot.y - box.top, { count: 8, kinds: ["spark", "star"], far: 84, size: 17 });
      }
      await rest(found ? 260 : 480);
      duo.reveal?.(spot);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const who = view.making ? (duo.names?.[duo.them] ?? "them") : "you";
  useSays(duo, up ? null : "let’s see…");
  return (
    <div className="gift gift--make bo-teas bo-sign" data-open>
      <div className="gift__table">
        <div ref={room} className="tc-room">
          <CupTable ref={table} slotOf={slotOf} charm={shuffle?.cup ?? null} lifted={[theirs, ...(up ? [shuffle?.cup] : [])]} marks={theirs == null ? {} : { [theirs]: who }} />
        </div>
      </div>
      {!view.making && (
        <div className="gift__foot" data-hidden={!up || undefined}>
          <Loved id={duo.match?.id} words={found ? "found your star ♡" : "that was sneaky ♡"} />
        </div>
      )}
    </div>
  );
}
