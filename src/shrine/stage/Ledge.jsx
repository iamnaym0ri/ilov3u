// The ledge under the caption (lists/72 "Candles" and "Offerings"): a small painted shelf with what they
// left each other. In the partner's shrine you light candles and leave gifts; in your own you see what
// they left, and a tap sends a heart back (a thank-you, a gift accepted), or you light one back in
// theirs. A candle burns down over 24 hours and lights whatever stands beside it, the shelf and, through
// --candlelight on the shrine, the portrait above.
// Its drawings, places, stories and moments live in stage/items/; its looks in stage/items.css.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CANDLES } from "../../../shared/shrine.js";
import { candleAllowed, LIMITS_ON, shrineFree } from "../../../shared/limits.js";
import { addToday, CANDLES as CANDLES_TODAY, countToday, dayOf } from "../../lib/dayCounts.js";
import { haptic } from "../../lib/native.js";
import { usePlusGate } from "../../world/plus/gate.jsx";
import { usePaid } from "../../world/plus/usePlus.js";
import { RubyHeart } from "./art.jsx";
import { GiftPicker } from "./GiftPicker.jsx";
import { wickAt } from "./items/candles.jsx";
import { Item, offsetOf } from "./items/gifts.jsx";
import { ItemCard, candleLabel, dayWords, giftLabel, untilWords } from "./items/ItemCard.jsx";
import { heartOn, land, liftAway, makeRoom, still } from "./items/motion.js";
import { bestFramePlace, bestLedgePlace, burnsUntil, candleLeft, frameGifts, LEDGE_PLACES, layFrame, layLedge, ledgeThings, thingKey } from "./items/places.js";
import { InHand, Place } from "./items/Placing.jsx";
import { aboutThing, addSeen, forget, readSeen, remember, sceneNow, setScene, slotOf, useScene } from "./items/scene.js";
import { Match, Shelf } from "./items/Shelf.jsx";
import { live } from "./items/stories.js";
import { hasRead, openNote, setRead } from "./notes/openNote.js";
import { pressed } from "./taps/press.js";
import "./items.css";

export { frameGifts, season } from "./items/places.js";
/** What stands on the ledge, oldest to newest. */
export const ledgeRow = ledgeThings;

/** The match reaches the wick this long after the candle was set down (items.css "the match"). */
const MATCH_MS = 1420;
const MATCH_GONE_MS = 2700;
/** How much of a candle's light reaches a thing one, two, three places away. */
const REACH = [0, 0.92, 0.5, 0.2];
/** Gifts that hold a light of their own, and how high up their sheet it is. */
const GLOWS = { fireflies: 72, lantern: 80 };

/** How big things stand: as big as the closest two leave room for (their size on the ledge, 1 is the smallest). */
export function sizeOf(places) {
  const row = [...places].sort((a, b) => a - b);
  const gap = Math.min(7, ...row.slice(1).map((n, i) => n - row[i]));
  return gap <= 1 ? (row.length <= 4 ? 1.06 : 1) : gap === 2 ? 1.22 : 1.3;
}

/** Stops everything on the ledge while it isn't on the screen; tells once it's been seen. */
function useOnScreen(ref) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === "undefined") return setOn(true);
    const watcher = new IntersectionObserver((seen) => setOn(seen.at(-1).isIntersecting), { rootMargin: "240px -2px" });
    watcher.observe(ref.current);
    return () => watcher.disconnect();
  }, [ref]);
  return on;
}

/** Looks again when the next candle burns down, and every two hours while one burns. */
function useCandleClock(candles) {
  const [now, setNow] = useState(() => Date.now());
  const next = Math.min(...candles.filter((c) => burnsUntil(c.at) > now).flatMap((c) => [burnsUntil(c.at), c.at + Math.ceil((now - c.at + 1) / 7_200_000) * 7_200_000]));
  useEffect(() => {
    if (!Number.isFinite(next)) return undefined;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(2_147_000_000, Math.max(250, next - Date.now() + 50)));
    const back = () => document.visibilityState === "visible" && setNow(Date.now());
    document.addEventListener("visibilitychange", back);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", back);
    };
  }, [next]);
  return now;
}

/** The small flame on "light a candle". */
const PillFlame = () => (
  <i className="ledge-pill__flame" aria-hidden="true">
    <svg viewBox="0 0 12 20" focusable="false">
      <path d="M6.3.6C6.7 5 11.4 7.8 11.4 13.2C11.4 17.2 9.2 19.4 6 19.4C2.8 19.4.6 17.2.6 13.4C.6 9 5.6 6 6.3.6Z" fill="var(--it-flame-mid)" />
      <path d="M6.1 9.4C6.4 11.6 8.4 12.6 8.4 15.2C8.4 17.2 7.4 18.2 6 18.2C4.6 18.2 3.6 17.2 3.6 15.2C3.6 13 5.8 11.8 6.1 9.4Z" fill="var(--it-flame-white)" />
    </svg>
  </i>
);

/** One thing in its place: a button that answers, with the heart it was thanked with. */
function Thing({ thing, place, now, warm, fire, match, smoke, own, name, hidden, giving, demo, onTap, onArrive }) {
  const ref = useRef(null);
  const arrive = demo ? null : aboutThing(thing)?.arrive;
  useLayoutEffect(() => {
    if (!arrive) return;
    forget(thing, "arrive");
    onArrive(thing, place, arrive, ref.current);
  });
  const candle = thing.kind === "candle";
  const thanked = candle ? thing.thanked : thing.accepted;
  const before = useRef(thanked); // a heart from earlier is simply there; a new one arrives
  useEffect(() => {
    if (thanked && !before.current) heartOn(ref.current?.parentElement.querySelector(".ledge-thing__heart"));
    before.current = thanked;
  }, [thanked]);
  const left = candle ? candleLeft(thing.at, now) : 1;
  const label = candle ? `${candleLabel(thing.candle)}, ${thing.lit ? `burns until ${untilWords(thing.at, now)}` : "burnt down"}` : `${giftLabel(thing.offering)}`;
  const note = thing.text ? (thing.mine || hasRead(thingKey(thing), thing.text) ? "read" : "new") : null;
  const said = thanked ? (own ? ", you sent a heart back" : `, ${name} sent a heart back`) : own ? ". send a heart back" : "";
  const wick = candle ? wickAt(thing.candle, left) : null;
  return (
    <div className="ledge-thing" data-front={place % 2 === 1 || undefined} data-hidden={hidden || undefined} data-lighting={match || undefined} data-giving={giving || undefined} style={{ "--x": (place + 0.5) * (100 / LEDGE_PLACES) }}>
      <button type="button" className="ledge-thing__tap" onClick={() => onTap(thing, ref.current, place)} aria-label={`${label}${note ? ", with a note" : ""}${said}`} tabIndex={demo ? -1 : undefined}>
        <span className="ledge-thing__act" ref={ref}>
          <Item
            gift={candle ? undefined : thing.offering}
            candle={candle ? thing.candle : undefined}
            lit={candle && thing.lit && fire !== "wait" && fire !== "match"}
            catching={fire === "catch"}
            left={left}
            smoke={smoke}
            warmLeft={warm.left}
            warmRight={warm.right}
            offset={offsetOf(thingKey(thing))}
            note={note}
          />
          {match && <Match x={wick.x} y={wick.y} />}
        </span>
        {thanked && <RubyHeart className="ledge-thing__heart" />}
      </button>
    </div>
  );
}

const NOTHING = {};
/** No real actions: none at all, or the editor's stand-in, which answers to any name whatever. */
const onlyShows = (actions) => typeof actions.lightCandle !== "function" || typeof actions.notAnAction === "function";

/**
 * The ledge. `own`: this is your shrine (hearts back, and "light one back" in theirs); otherwise you're
 * the one lighting candles and leaving gifts here. Without real `actions` it only shows (the editor's
 * live copy): no id, no events, nothing saved, nothing shared with the page behind it. `front`: this shrine is
 * the one in front (the other waits beside it); `ready`: its things have been read.
 */
export function Ledge({ ledge, own, name, partner, actions = NOTHING, front = true, ready = true }) {
  const demo = onlyShows(actions);
  const paid = usePaid();
  const gate = usePlusGate();
  const root = useRef(null);
  const opener = useRef(null);
  const kept = useRef(new Map());
  const keptFrame = useRef(new Map());
  const timers = useRef(new Set());
  const onScreen = useOnScreen(root);
  const now = useCandleClock(ledge?.candles ?? []);
  const scene = useScene();
  const placing = demo || own ? null : scene.placing;
  const card = demo || scene.card?.own !== own ? null : scene.card;
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fires, setFires] = useState({});
  const [said, setSaid] = useState(null);
  const after = useCallback((ms, fn) => {
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      fn();
    }, ms);
    timers.current.add(timer);
  }, []);
  useEffect(() => {
    const all = timers.current;
    return () => {
      all.forEach(clearTimeout);
      if (!demo) setScene({ placing: null, card: null, lift: null });
    };
  }, [demo]);

  const things = useMemo(() => ledgeThings(ledge, now), [ledge, now]);
  const hung = useMemo(() => frameGifts(ledge), [ledge]);
  // Something the other one leaves while this is open is set down before your eyes; the rest is simply there.
  const stood = useRef(null);
  if (ready && !demo) {
    if (stood.current)
      for (const thing of things) {
        const key = thingKey(thing);
        if (!stood.current.has(key) && !aboutThing(thing) && !thing.mine) remember(key, { arrive: "come" });
      }
    stood.current = new Set([...(stood.current ?? []), ...things.map(thingKey)]);
  }
  const row = layLedge(things, slotOf, kept.current);
  const around = layFrame(hung, slotOf, keptFrame.current);

  // ---------- the light ----------
  // On your own shrine, a candle they lit catches before your eyes, once: the first time you see it.
  const seen = useRef(null);
  if (seen.current === null) seen.current = demo || still() ? new Set() : readSeen();
  const fireOf = (thing) => {
    const key = thingKey(thing);
    if (fires[key]) return fires[key];
    if (demo || thing.kind !== "candle" || !thing.lit || still()) return null;
    if (["match", "catch"].includes(aboutThing(thing)?.arrive)) return "wait";
    return own && !seen.current.has(key) ? "wait" : null;
  };
  const setFire = useCallback((key, fire) => setFires((f) => ({ ...f, [key]: fire })), []);
  const catchFire = useCallback(
    (key) => {
      setFire(key, "catch");
      haptic("medium");
      root.current?.dispatchEvent(new CustomEvent("shrine:candle-lit", { bubbles: true }));
      after(1300, () => setFire(key, "lit"));
    },
    [after, setFire],
  );
  const waiting = own && !demo ? things.filter((thing) => thing.kind === "candle" && thing.lit && !seen.current.has(thingKey(thing))).map(thingKey).join("|") : "";
  useEffect(() => {
    if (!waiting || !onScreen || document.visibilityState === "hidden") return;
    const keys = waiting.split("|");
    addSeen(keys);
    keys.forEach((key, i) => {
      after(700 + i * 460, () => {
        seen.current.add(key);
        catchFire(key);
      });
    });
    // each key once: they're remembered on this phone, and here as soon as they catch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting, onScreen]);

  const burningAt = [...row.taken].filter(([, thing]) => thing.kind === "candle" && thing.lit && !["wait", "match"].includes(fireOf(thing))).map(([n]) => n);
  const light = burningAt.length ? Math.min(1, 0.34 + burningAt.length * 0.22) : 0;
  useLayoutEffect(() => {
    const stage = root.current?.closest(".shrine--stage");
    if (!stage || stage.style.getPropertyValue("--candlelight") === String(light)) return;
    stage.style.setProperty("--candlelight", String(light));
  }, [light]);
  const warmAt = (place) => {
    const from = (side) => Math.max(0, ...burningAt.filter((n) => Math.sign(n - place) === side).map((n) => REACH[Math.abs(n - place)] ?? 0));
    return { left: from(-1), right: from(1) };
  };

  // ---------- its life: one small story at a time ----------
  const awake = onScreen && front && !placing && !picking;
  useEffect(() => {
    if (!awake || !root.current) return undefined;
    return live(() => [...(root.current?.querySelectorAll(".ledge__slot") ?? [])].map((slot) => ({ node: slot.querySelector(".ledge-thing__act"), n: Number(slot.dataset.n) })).sort((a, b) => a.n - b.n));
  }, [awake]);

  // ---------- arriving ----------
  const thingNode = (place) => root.current?.querySelector(`[data-n="${place}"] .ledge-thing__act`);
  const onArrive = (thing, place, how, node) => {
    const held = Boolean(sceneNow().placing?.leaving);
    setScene((s) => (s.placing?.leaving ? { placing: null } : {}));
    land(node, held);
    after(held ? 300 : 510, () => {
      haptic("light");
      makeRoom(thingNode(place - 1), -1);
      makeRoom(thingNode(place + 1), 1);
    });
    if (how !== "match" || !thing.lit) return;
    const key = thingKey(thing);
    if (still()) {
      root.current?.dispatchEvent(new CustomEvent("shrine:candle-lit", { bubbles: true }));
      return setSaid(thing);
    }
    setFire(key, "match");
    setScene({ match: key });
    after(MATCH_MS, () => {
      catchFire(key);
      setSaid(thing);
    });
    after(MATCH_GONE_MS, () => setScene((s) => (s.match === key ? { match: null } : {})));
  };
  useEffect(() => {
    if (!said) return undefined;
    const timer = setTimeout(() => setSaid(null), 5200);
    return () => clearTimeout(timer);
  }, [said]);
  // The space has its place now: this phone needn't remember it any more.
  useEffect(() => {
    if (demo || own) return;
    for (const thing of [...(ledge?.candles ?? []).map((c) => ({ ...c, kind: "candle" })), ...(ledge?.offerings ?? [])]) {
      const about = aboutThing(thing);
      if (about && about.slot !== undefined && thing.slot === about.slot) forget(thing, "slot");
    }
  }, [ledge, demo, own]);

  // ---------- lighting and leaving ----------
  const candleOk = () => {
    // lists/83: a candle a day without plus, the lock screen's "light one back" included (limits on only).
    const today = dayOf();
    const candleDay = countToday(CANDLES_TODAY) > 0 || (!own && (ledge?.litToday ?? 0) > 0) ? today : null;
    return candleAllowed({ candleDay, today, paid });
  };
  const second = (candle) => ({ reason: "candle", name: "a second candle today", art: <Item candle={candle} lit /> });
  const lightCandle = async (candle, slot, text, asked = false) => {
    if (busy) return;
    if (!asked && !gate.may({ ...second(candle), ok: candleOk(), kept: () => lightCandle(candle, slot, text, true) })) return;
    setBusy(true);
    try {
      const place = own ? undefined : (slot ?? bestLedgePlace(row.taken) ?? oldest("candle") ?? undefined);
      const id = await actions.lightCandle({ candle, slot: place, ...(text ? { text } : {}) });
      if (!own && id) remember(id, { slot: place, arrive: "match" });
      if (LIMITS_ON && !paid) addToday(CANDLES_TODAY);
      if (own) {
        haptic("success");
        setSaid({ back: true });
      }
    } finally {
      setBusy(false);
    }
  };
  /** The place of what makes way when the ledge is full: the oldest gift, or the oldest candle for a candle too many. */
  const oldest = (kind) => {
    const byAge = [...row.taken].filter(([, t]) => thingKey(t) !== (placing?.moving && thingKey(placing.moving))).sort(([, a], [, b]) => a.at - b.at);
    return (byAge.find(([, t]) => t.kind !== "candle" || !t.lit) ?? (kind === "candle" ? byAge[0] : null))?.[0] ?? null;
  };
  const without = (taken, thing) => new Map([...taken].filter(([, t]) => !thing || thingKey(t) !== thingKey(thing)));

  /** Takes a thing in the hand: a new one from the picker, or one that already stands somewhere. */
  const pickUp = (what) => {
    const rowFree = without(row.taken, what.moving);
    const aroundFree = without(around.taken, what.moving);
    const here = what.moving && (what.moving.hung ? { where: "frame", n: around.at.get(thingKey(what.moving)) } : { where: "ledge", n: row.at.get(thingKey(what.moving)) });
    const onLedge = bestLedgePlace(rowFree);
    const byFrame = what.kind === "candle" ? null : bestFramePlace(aroundFree);
    const spot = here ?? (onLedge !== null ? { where: "ledge", n: onLedge } : byFrame !== null ? { where: "frame", n: byFrame } : { where: "ledge", n: oldest(what.kind) ?? 3 });
    // the whole shelf and its buttons have to be in sight, above the tab bar (items.css scroll-margin)
    root.current.scrollIntoView({ block: "nearest", behavior: "instant" });
    setScene({ card: null, placing: { ...what, spot, start: spot } });
    after(260, () => root.current?.querySelector(".ledge__acts")?.focus({ preventScroll: true }));
  };
  /** Something new is put down: a candle too many today, or a gift that comes with plus, asks here (it stands on the shelf already). What to leave, or null: it stays in the hand. (Behind PLUS_ON and LIMITS_ON: plus/gate.jsx.) */
  const mayLeave = async (held) => {
    const candle = held.kind === "candle";
    if (candle && !candleOk()) return (await gate.ask(second(held.candle))) ? held : null;
    if (candle ? shrineFree("candle", held.candle) : shrineFree("offering", held.gift)) return held;
    const how = await gate.ask({ reason: candle ? "candle" : "offering", name: `“${candle ? candleLabel(held.candle) : giftLabel(held.gift)}”`, art: <Item candle={held.candle} gift={held.gift} lit={candle} />, instead: candle ? "light a cream one" : "leave a flower" });
    return how === "plus" ? held : how === "free" ? { ...held, ...(candle ? { candle: "cream" } : { gift: "flower" }) } : null;
  };
  const putDown = async () => {
    let { placing: held } = sceneNow();
    if (!held || held.leaving) return;
    if (gate.on && !held.moving) held = await mayLeave(held);
    if (!held) return;
    const { spot, moving } = held;
    const arrive = spot.where === "frame" ? "hang" : "land";
    if (moving) {
      const key = thingKey(moving);
      const about = aboutThing(moving);
      remember(key, { slot: spot.n, arrive, moves: (about?.moves ?? 0) + 1 });
      setScene({ placing: { ...held, leaving: true } });
      after(700, () => setScene((s) => (s.placing?.leaving ? { placing: null } : {})));
      await Promise.resolve(actions.editPin(moving.id, { slot: spot.n, since: moving.at, ...(moving.kind === "candle" ? {} : { spot: spot.where }) })).catch(() => {});
      return;
    }
    setScene({ placing: { ...held, leaving: true } });
    after(900, () => setScene((s) => (s.placing?.leaving ? { placing: null } : {})));
    if (held.kind === "candle") return void lightCandle(held.candle, spot.n, held.text, true);
    const id = await actions.leaveOffering({ offering: held.gift, text: held.text ?? "", spot: spot.where, slot: spot.n });
    if (id) remember(id, { slot: spot.n, arrive });
  };
  const notNow = () => {
    const { placing: held } = sceneNow();
    if (!held) return;
    if (!held.moving) return setScene({ placing: null });
    setScene({ placing: { ...held, spot: held.start, leaving: true } });
    after(still() ? 0 : 390, () => setScene({ placing: null }));
  };
  useEffect(() => {
    if (!placing) return undefined;
    const key = (event) => event.key === "Escape" && notNow();
    window.addEventListener("keydown", key);
    document.documentElement.classList.add("item-placing");
    return () => {
      window.removeEventListener("keydown", key);
      document.documentElement.classList.remove("item-placing");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(placing)]);

  /** A thing with words in it comes up, and its note opens under it (notes/). `write`: to be written on at once. */
  const openThing = ({ thing, node, write = false }) => {
    const candle = thing.kind === "candle";
    const key = thingKey(thing);
    const thanked = candle ? thing.thanked : thing.accepted;
    const what = candle ? { candle: thing.candle, lit: thing.lit, left: candleLeft(thing.at) } : { gift: thing.offering };
    const label = candle ? candleLabel(thing.candle) : giftLabel(thing.offering);
    const can = !own && thing.mine;
    openNote({
      node,
      art: (note) => <Item {...what} offset={offsetOf(key)} note={note} />,
      before: thing.hung ? (note) => <Item {...what} pose="hang" offset={offsetOf(`${key}.`)} note={note} /> : null,
      title: candle && thing.lit ? `${label}, burns until ${untilWords(thing.at)}` : label,
      words: thing.text ?? "",
      by: `${own ? partner : "you"}, ${dayWords(thing.at)}`,
      heart: own && !thanked,
      said: own ? (thanked ? "you sent a heart back" : `a heart went back to ${partner}`) : thanked ? `${name} sent a heart back` : null,
      acts: can
        ? [
            { label: "change it", how: "write" },
            { label: "move", how: "hand", run: (air) => move(thing, air) },
            { label: "take it back", how: "gone", run: () => Promise.resolve(actions.removePin?.(thing.id)).catch(() => {}) },
          ]
        : [],
      write: can ? { now: write, placeholder: thing.offering === "note" ? "a few words, folded inside" : "why this one?", left: `thing:${key}`, save: (words) => Promise.resolve(actions.noteThing(thing.id, words, thing.at)).catch(() => {}) } : null,
      onGone: (seen) => {
        if (seen && thing.text) setRead(key, thing.text);
        setScene({}); // (a note that was read shakes less from now on)
      },
    });
  };
  const lift = demo || scene.lift?.own !== own ? null : scene.lift;
  useLayoutEffect(() => {
    if (!lift) return;
    setScene({ lift: null });
    openThing(lift);
  }, [lift]); // eslint-disable-line react-hooks/exhaustive-deps

  const tap = (thing, node, place) => {
    if (demo || placing) return;
    if (own && !(thing.kind === "candle" ? thing.thanked : thing.accepted)) actions.thank?.(thing.id, true);
    if (thing.text) return setScene({ lift: { own, node: node.closest(".ledge-thing") ?? node, thing: { ...thing, hung: false } } });
    // it does its own little show (taps/); what stands beside it looks, or flares up
    const beside = [-1, 1, -2, 2].map((far) => ({ node: thingNode(place + far), side: -Math.sign(far), far })).filter((one, i, all) => one.node && !all.slice(0, i).some((near) => near.node && near.side === one.side));
    pressed({ node, home: node.closest(".ledge-thing") ?? node, thing: { ...thing, hung: false }, own, beside });
  };
  const move = (thing, rect) =>
    pickUp({
      kind: thing.kind === "candle" ? "candle" : "gift",
      candle: thing.kind === "candle" ? thing.candle : undefined,
      gift: thing.kind === "candle" ? undefined : thing.offering,
      left: thing.kind === "candle" ? candleLeft(thing.at) : 1,
      moving: thing,
      text: thing.text,
      from: rect,
    });
  const takeBack = (thing) => {
    setScene({ card: null });
    const node = root.current?.closest(".shrine--stage")?.querySelector(`[data-thing="${CSS.escape(thingKey(thing))}"] :is(.ledge-thing__act, .frame-gift__act)`);
    haptic("light");
    liftAway(node).then(() => Promise.resolve(actions.removePin?.(thing.id)).catch(() => {}));
  };

  // ---------- the free places, while something is in the hand ----------
  const free = [];
  let full = false;
  if (placing && !placing.leaving) {
    const taken = without(row.taken, placing.moving);
    for (let n = 0; n < LEDGE_PLACES; n += 1) if (!taken.has(n)) free.push(n);
    full = !free.length;
    if (full) free.push(oldest(placing.kind) ?? 3);
  }
  const movingKey = placing?.moving ? thingKey(placing.moving) : null;
  const lit = ledge?.litToday ?? 0;
  let line = lit > 0 ? `${lit} lit today` : own ? null : "a candle burns for a whole day";
  if (said) line = said.back ? `lit on ${partner}’s shrine` : `burns until ${untilWords(said.at)}`;
  if (placing) line = full ? (placing.kind === "candle" ? "the ledge is full: the oldest makes way" : "the ledge is full: hang it by the frame, or the oldest makes way") : placing.kind === "candle" ? "tap a glowing place, or drag it there" : "tap a glowing place: the ledge, or by the frame";

  const empty = !things.length;
  const size = sizeOf(placing ? [...row.taken.keys(), placing.spot.where === "ledge" ? placing.spot.n : -9].filter((n) => n >= 0) : row.taken.keys());
  return (
    <section ref={root} className="ledge" id={demo || !front ? undefined : "shrine-ledge"} data-still={!onScreen || undefined} data-placing={placing ? true : undefined} style={{ "--size": size }} aria-label={own ? `What ${partner} left for you` : `Candles and gifts for ${name}`}>
      <div className="ledge__scene">
        <div className="ledge__row ledge__row--light" aria-hidden="true">
          {things
            .filter((thing) => thing.kind === "candle" || thing.offering in GLOWS)
            .map((thing) => {
              const place = row.at.get(thingKey(thing));
              const candle = thing.kind === "candle";
              const y = candle ? wickAt(thing.candle, candleLeft(thing.at, now)).y - 8 : GLOWS[thing.offering];
              const on = !candle || burningAt.includes(place);
              return <i key={thingKey(thing)} className="ledge-halo" data-on={on || undefined} data-kind={candle ? "candle" : thing.offering} style={{ "--x": (place + 0.5) * (100 / LEDGE_PLACES), "--wick": (112 - y) / 96, "--off": offsetOf(thingKey(thing)) }} />;
            })}
        </div>
        <Shelf />
        <div className="ledge__pools" aria-hidden="true">
          <div className="ledge__row">
          {things
            .filter((thing) => thing.kind === "candle")
            .map((thing) => {
              const place = row.at.get(thingKey(thing));
              return <i key={thingKey(thing)} className="ledge-pool" data-on={burningAt.includes(place) || undefined} style={{ "--x": (place + 0.5) * (100 / LEDGE_PLACES) }} />;
            })}
          </div>
        </div>
        <div className="ledge__row">
          {empty && (
            <div className="ledge-thing ledge-thing--rest" data-front style={{ "--x": 50 }}>
              <Item candle="cream" />
            </div>
          )}
          {things.map((thing) => {
            const key = thingKey(thing);
            const place = row.at.get(key);
            const fire = thing.kind === "candle" ? fireOf(thing) : null;
            return (
              <div key={`${key}:${aboutThing(thing)?.moves ?? 0}`} data-thing={key} data-n={place} className="ledge__slot" data-front={place % 2 === 1 || undefined}>
                <Thing thing={thing} place={place} now={now} warm={warmAt(place)} fire={fire} match={!demo && scene.match === key} smoke={thing.kind === "candle" && !thing.lit && now - burnsUntil(thing.at) < 120_000} own={own} name={name} hidden={key === movingKey} giving={full && placing.spot.where === "ledge" && placing.spot.n === place} demo={demo} onTap={tap} onArrive={onArrive} />
              </div>
            );
          })}
        </div>
        {free.length > 0 && (
          <div className="ledge__row ledge__row--places" role="group" aria-label="Where it goes, on the ledge">
            {free.map((n) => (
              <Place key={n} where="ledge" n={n} makesWay={full} chosen={placing.spot.where === "ledge" && placing.spot.n === n} style={{ "--x": (n + 0.5) * (100 / LEDGE_PLACES) }} />
            ))}
          </div>
        )}
      </div>
      <div className="ledge__acts" role="group" tabIndex={-1} aria-label={placing ? "Choose where it goes" : undefined}>
        {placing ? (
          <>
            <button type="button" className="ledge-pill ledge-pill--first" onClick={putDown} disabled={placing.leaving}>
              {placing.moving ? "put it here" : placing.kind === "candle" ? "light it here" : "leave it here"}
            </button>
            <button type="button" className="ledge-pill" onClick={notNow} disabled={placing.leaving}>
              not now
            </button>
          </>
        ) : (
          <>
            <button type="button" className="ledge-pill ledge-pill--first" onClick={() => !demo && lightCandle(CANDLES[0].key)} disabled={busy} tabIndex={demo ? -1 : undefined}>
              <PillFlame />
              {own ? "light one back" : "light a candle"}
            </button>
            {!own && (
              <button ref={opener} type="button" className="ledge-pill" data-open={picking || undefined} onClick={() => !demo && setPicking(true)} disabled={busy} tabIndex={demo ? -1 : undefined}>
                leave something
              </button>
            )}
          </>
        )}
      </div>
      <p className="ledge__line" aria-live={demo ? undefined : "polite"}>
        {line && (
          <span key={line} data-new={said || placing ? true : undefined}>
            {line}
          </span>
        )}
      </p>
      {picking && <GiftPicker name={name} from={() => opener.current?.getBoundingClientRect() ?? root.current?.querySelector(".ledge__acts")?.getBoundingClientRect()} onChoose={pickUp} onClose={() => setPicking(false)} />}
      {placing && <InHand placing={placing} />}
      {card && <ItemCard card={card} own={own} name={name} partner={partner} onMove={move} onTakeBack={takeBack} onNote={(thing) => setScene({ card: null, lift: { own, node: card.node, thing, write: true } })} />}
    </section>
  );
}
