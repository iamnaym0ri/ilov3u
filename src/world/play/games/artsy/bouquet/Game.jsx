import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useGesture } from "@use-gesture/react";
import { Hand, Little, Quiet, Tabs, Tool, Tools } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, fly, hop, land, nope, spring, squash, stillness, swell } from "../../_solo/motion.js";
import { Swap, useShow } from "../../_solo/show.jsx";
import { carry } from "../_kit/carry.js";
import { Frame, Note, Sheet, useNote } from "../_kit/Frame.jsx";
import { useCalm, useElementSize, usePageVisible, useSavedState } from "../_kit/hooks.js";
import { KeepCard } from "../_kit/Keep.jsx";
import { usePartner } from "../_kit/share.js";
import { newId } from "../_kit/store.js";
import { useGive } from "../../../together/games/_made/useGive.js";
import { Painted } from "../../_solo/paint.jsx";
import Bouquet, { Standing, onto, prepare } from "./Bouquet.jsx";
import { FLOWERS, flowerById, nameOf, roleOf } from "./flowers.jsx";
import { CARD_BOX, RIBBONS, Ribbon } from "./ribbons.jsx";
import { WRAPS, WrapBack, WrapFront } from "./wraps.jsx";
import { CARD_MAX, CARD_PRESETS, H, MAX_FLOWERS, PAD, VIEW, VIEW_W, addFlower, arrange, bouquetName, clampToFan, duplicate, handleTo, lean, moveTo, nextLook, pickBouquet, pinchTo, placeNew, pushHistory, removeItem, shelve, surprise, tidyCard, toBack, toFront, turnOf, unshelve, updateItem } from "./logic.js";
import { BackIcon, BowIcon, Bucket, FluffIcon, LayerIcon, OutIcon, Tub, TwoIcon, VaseIcon, WallShelf } from "./Shop.jsx";
import { useSway } from "./sway.js";
import "./bouquet.css";

// The bouquet maker, a little flower shop: flowers come up out of their buckets and into the paper (a tap, or pulled up by a
// finger), and the ones beside them make way. A finger moves one, two fingers or the small handle size and turn it. Then the
// ribbon goes round and it's tied: it stands on the vase shelf (on the phone), and it can be given, kept as a picture or sent.
// `gift` (the open "a bouquet for you" game): the same shop, opened to make one for them.

const START = { items: [], wrap: { id: "tissue", c: 0 }, ribbon: { id: "satin", c: 0 }, card: "", shelf: [], editing: null, colours: {} };
const TABS = [["bloom", "blooms"], ["little", "little ones"], ["green", "greenery"], ["extra", "extras"], ["wrap", "wrap"], ["ribbon", "ribbon"], ["card", "card"]];
const CATALOGUE = { flowers: FLOWERS, wraps: WRAPS, ribbons: RIBBONS };
const RULES = (
  <ul>
    <li>tap a flower, or pull it up out of its bucket and put it where you like</li>
    <li>drag one in the paper to move it. two fingers, or its small handle, size and <b>turn</b> it</li>
    <li>choose the paper, the ribbon and a card, then <b>tie it</b></li>
  </ul>
);
const pick = (draft) => ({ items: draft.items, wrap: draft.wrap, ribbon: draft.ribbon, card: draft.card });
const DOWN_MS = 290; // (how long a flower is in the air)

export default function BouquetMaker({ onFinish, gift = null }) {
  const [saved, setSaved] = useSavedState("bouquet", START);
  const draft = { ...START, ...saved };
  const bouquet = pick(draft);
  const shelf = draft.shelf ?? [];
  const [tab, setTab] = useState("bloom");
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState([]);
  const [shelfOpen, setShelfOpen] = useState(false);
  const [finished, setFinished] = useState(null); // the shelf entry that was just tied up
  const [tie, setTie] = useState("open"); // "open" | "tying" | "tied"
  const [glad, setGlad] = useState(false);
  const [surprised, setSurprised] = useState(0);
  const [note, say] = useNote(2800);
  const calm = useCalm();
  const visible = usePageVisible();
  const show = useShow();
  const { partner } = usePartner();
  const giving = useGive("bouquet-gift", "bouquet", { partner, duo: gift });

  const rootRef = useRef(null), stageRef = useRef(null), canvasRef = useRef(null), svgRef = useRef(null), ringRef = useRef(null);
  const wallRef = useRef(null), usRef = useRef(null), shelfKey = useRef(null);
  const stage = useElementSize(stageRef);
  const width = Math.max(150, Math.floor(Math.min(stage.width - 26, ((stage.height - 2) * VIEW_W) / H, 410)));
  const height = Math.round((width * H) / VIEW_W);
  const wall = stage.height - height * 0.9 > 112; // (room on the wall for the shelf)
  const chosen = draft.items.find((item) => item.id === selected) ?? null;
  const used = draft.items.length;

  /** Every change goes through here, so undo can step back through it. */
  function change(patch, { keep = true } = {}) {
    if (keep) setHistory((old) => pushHistory(old, pick({ ...START, ...saved })));
    setSaved((old) => {
      const base = { ...START, ...old };
      return { ...base, ...(typeof patch === "function" ? patch(base) : patch) };
    });
  }

  // ---------- the flowers' own life: refs, so a drag never renders the whole bouquet again ----------
  const held = useRef(null);
  const placeRing = (item, off = null) => {
    const ring = ringRef.current;
    if (!ring || !item) return;
    const r = 42 * (item.s ?? 1);
    const a = ((turnOf(item) + 45) * Math.PI) / 180;
    ring.setAttribute("transform", `translate(${item.x + (off?.x ?? 0)} ${item.y + (off?.y ?? 0)})`);
    ring.querySelector("[data-ring]")?.setAttribute("r", String(r));
    ring.querySelector("[data-handle]")?.setAttribute("transform", `translate(${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)})`);
  };
  const sway = useSway(draft.items, held, (item, off) => item.id === selected && placeRing(item, off));
  useEffect(() => placeRing(chosen));

  // What's to happen to flowers that only just came in: done once they're drawn.
  const coming = useRef([]);
  useLayoutEffect(() => {
    const now = coming.current;
    coming.current = [];
    now.forEach((one) => one());
  }, [draft.items]);
  /** From where they stood to where they stand now (fluffed, undone, a surprise): each goes over on its own spring. */
  const settleFrom = (before) => {
    if (stillness()) return;
    const were = new Map(before.map((item) => [item.id, item]));
    coming.current.push(() => {
      let i = 0;
      for (const item of latest.current) {
        const old = were.get(item.id);
        if (!old) sway.push(item.id, { from: { y: -70, x: (item.x - 150) * 0.16, s: -0.25 }, y: 160, wait: 40 + i++ * 45, hit: () => (sway.makeWay(item.x, item.y, item.id, 0.45), feel("step", (i + 2) % 7)) });
        else if (old.x !== item.x || old.y !== item.y || old.t !== item.t || old.s !== item.s) sway.push(item.id, { from: { x: old.x - item.x, y: old.y - item.y, t: lean(old.x, old.y) + (old.t ?? 0) - lean(item.x, item.y) - (item.t ?? 0), s: (old.s ?? 1) / (item.s ?? 1) - 1 } });
      }
    });
  };
  const latest = useRef(draft.items);
  latest.current = draft.items;

  /** The paper gives way where something comes in: `side` -1 left … 1 right. */
  const gives = (side = 0, hard = 1) => spring(canvasRef.current, { rotate: side * 1.5 * hard, sy: 1 - 0.014 * hard, sx: 1 + 0.008 * hard }, {}, { kind: "lively" });
  const inPage = (x, y) => {
    const box = svgRef.current.getBoundingClientRect();
    return { x: box.left + ((x + PAD) / VIEW_W) * box.width, y: box.top + (y / H) * box.height };
  };
  /** A copy of the bucket's front flower that can leave it. */
  function copyOf(front) {
    const box = front.getBoundingClientRect(), root = rootRef.current.getBoundingClientRect();
    const node = document.createElement("span");
    node.className = "bq-flying";
    node.setAttribute("aria-hidden", "true");
    node.style.cssText = `left:${box.left - root.left}px;top:${box.top - root.top}px;width:${box.width}px;height:${box.height}px`;
    node.append(front.cloneNode(true));
    rootRef.current.append(node);
    // The next one comes up in the bucket.
    spring(front, { y: 26, scale: 0.6, opacity: 0 }, {}, { kind: "lively", delay: 120 });
    return { node, box, unit: box.width / Number(front.dataset.side) };
  }
  const full = (front) => {
    nope(front?.closest(".bq-bucket")?.querySelector(".bq-bucket__all"));
    feel("nope");
    say("a very full bouquet. tie it, or take a few out");
  };
  function comeIn(item, flower) {
    change((old) => ({ items: addFlower(old.items, item, flower.role) }));
    setTie("open");
  }
  function addKind(flower, front) {
    if (used >= MAX_FLOWERS) return full(front);
    const item = placeNew(draft.items, { kind: flower.id, c: draft.colours?.[flower.id] ?? 0, role: flower.role });
    comeIn(item, flower);
    setSelected(null);
    feel("lift");
    const landed = () => {
      feel("set");
      sway.makeWay(item.x, item.y, item.id);
      gives((item.x - 150) / 118);
    };
    if (!front || stillness()) return void feel("set");
    const { node, box, unit } = copyOf(front);
    const a = (turnOf(item) * Math.PI) / 180;
    const up = 58; // (it comes from above, along its own stem)
    const from = { x: Math.sin(a) * up, y: -Math.cos(a) * up };
    coming.current.push(() => {
      sway.hide(item.id);
      const to = inPage(item.x + from.x, item.y + from.y);
      const size = ((svgRef.current.getBoundingClientRect().width / VIEW_W) * (item.s ?? 1) * 1.12) / unit;
      fly(node, box, to, { arc: 46, ms: DOWN_MS, spin: turnOf(item), scale: [1, size], hold: true }).then(() => {
        sway.push(item.id, { from: { ...from, s: 0.12 }, x: -from.x * 7, y: -from.y * 7, hit: landed });
        node.remove();
      });
    });
  }
  /** Pulled up out of its bucket by a finger: it hangs from it, and goes where it's let go. */
  function pull(flower, front) {
    if (used >= MAX_FLOWERS) return full(front), null;
    const { node, box, unit } = copyOf(front);
    const hang = carry(node, { lift: 30, scale: 1.25, most: 30 });
    setSelected(null);
    feel("lift");
    return {
      to: hang.to,
      end({ y, cancelled }) {
        const rect = svgRef.current.getBoundingClientRect();
        const at = hang.end();
        const [px, py] = [box.left + box.width / 2 + at.x, box.top + box.height / 2 + at.y];
        const inside = !cancelled && y < rect.bottom - rect.height * 0.16 && px > rect.left - 20 && px < rect.right + 20;
        if (!inside) return void spring(node, at, { scale: 0.8, opacity: 0 }, { kind: "soft" }).then(() => node.remove());
        const [x, spot] = clampToFan(...toBouquet(px, py), 1, flower.id);
        const item = { ...placeNew(draft.items, { kind: flower.id, c: draft.colours?.[flower.id] ?? 0, role: flower.role }), x, y: spot, t: 0 };
        comeIn(item, flower);
        coming.current.push(() => {
          node.remove();
          const [bx, by] = toBouquet(px, py);
          const scale = (unit * at.sx) / ((rect.width / VIEW_W) * (item.s ?? 1));
          sway.push(item.id, { from: { x: bx - x, y: by - spot, t: at.rotate - lean(x, spot), s: scale - 1 }, y: 120, hit: () => feel("set") });
          sway.makeWay(x, spot, item.id);
          gives((x - 150) / 118);
        });
      },
    };
  }

  // One finger moves a flower (or turns it by its handle); two fingers size and turn it. They keep
  // separate notes, so a pinch that starts while the first finger is already dragging never loses
  // its flower to the drag.
  const live = useRef(null);
  const pinchLive = useRef(null);
  const toBouquet = (x, y) => {
    const rect = svgRef.current.getBoundingClientRect();
    return [((x - rect.left) / rect.width) * VIEW_W - PAD, ((y - rect.top) / rect.height) * H];
  };
  /** The flower a pinch is about: the chosen one when the fingers are around it, else the one under them. */
  const pinchTarget = ([x, y]) => {
    const current = draft.items.find((each) => each.id === selected);
    if (current && svgRef.current) {
      const [bx, by] = toBouquet(x, y);
      if (Math.hypot(bx - current.x, by - current.y) < 30 * (current.s ?? 1) + 34) return current;
    }
    const under = document.elementFromPoint(x, y)?.closest?.("[data-flower]")?.dataset.flower;
    return draft.items.find((each) => each.id === under) ?? current ?? null;
  };
  const moving = (item) => {
    held.current = item;
    sway.draw(item, sway.at(item.id));
    if (item.id === selected || chosen?.id === item.id) placeRing(item, sway.at(item.id));
  };
  const letGo = (item) => {
    held.current = null;
    sway.grow(item.id, 0);
  };
  useGesture(
    {
      onDragStart: ({ event, pinching, touches }) => {
        if (pinching || touches > 1 || tie === "tying") {
          live.current = null;
          return;
        }
        const handle = event.target.closest?.("[data-handle]");
        const id = handle ? selected : event.target.closest?.("[data-flower]")?.dataset.flower ?? null;
        const item = draft.items.find((each) => each.id === id);
        live.current = item ? { start: item, item, handle: Boolean(handle), far: 0 } : null;
      },
      onDrag: ({ tap, movement: [mx, my], delta: [dx, dy], initial, xy, pinching, touches, canceled, cancel, last, event }) => {
        if (pinching || touches > 1 || canceled) {
          if (live.current) letGo(live.current.item);
          live.current = null;
          return pinching && !canceled ? cancel() : undefined;
        }
        if (tap) {
          const handle = event?.target?.closest?.("[data-handle]");
          const id = handle ? selected : event?.target?.closest?.("[data-flower]")?.dataset.flower ?? null;
          if (tie !== "tying") setSelected(id);
          if (id) {
            feel("tap");
            sway.push(id, { s: 1.7, t: 60 });
          }
          live.current = null;
          return;
        }
        const current = live.current;
        if (!current || !svgRef.current) return;
        const per = VIEW_W / svgRef.current.getBoundingClientRect().width;
        if (!current.on) {
          current.on = true;
          if (current.start.id !== selected) setSelected(current.start.id);
          if (!current.handle) sway.grow(current.start.id, 0.1);
          feel("lift");
        }
        const next = current.handle ? handleTo(current.start, toBouquet(...initial), toBouquet(...xy)) : moveTo(current.start, current.start.x + mx * per, current.start.y + my * per);
        current.item = next;
        if (!current.handle) {
          sway.push(next.id, { t: Math.max(-60, Math.min(60, -dx * per * 9)) });
          current.far += Math.hypot(dx, dy) * per;
          if (current.far > 7) (current.far = 0), sway.makeWay(next.x, next.y, next.id, 0.16, 46);
        }
        moving(next);
        if (last) {
          letGo(next);
          change((old) => ({ items: updateItem(old.items, next.id, next) }));
          setTie("open");
          live.current = null;
          feel("set");
          if (!current.handle) {
            sway.makeWay(next.x, next.y, next.id, 0.55);
            gives((next.x - 150) / 118, 0.5);
          }
        }
      },
      onPinchStart: ({ origin }) => {
        // A drag the first finger had begun stops here; its flower snaps back under the pinch.
        const dragged = live.current;
        live.current = null;
        if (dragged) {
          letGo(dragged.item);
          sway.draw(dragged.start);
        }
        const item = pinchTarget(origin);
        pinchLive.current = item ? { start: item, item } : null;
        if (item && item.id !== selected) setSelected(item.id);
      },
      onPinch: ({ movement: [ratio, turn], last }) => {
        const current = pinchLive.current;
        if (!current) return;
        const next = pinchTo(current.start, ratio, turn);
        current.item = next;
        moving(next);
        if (last) {
          letGo(next);
          change((old) => ({ items: updateItem(old.items, next.id, next) }));
          setTie("open");
          pinchLive.current = null;
          feel("set");
        }
      },
    },
    {
      target: canvasRef,
      eventOptions: { passive: false },
      drag: { filterTaps: true, tapsThreshold: 6 },
      // Every pinch measures from 1 (not from where the last one ended), so sizing never gets stuck.
      pinch: { from: () => [1, 0], scaleBounds: { min: 0.2, max: 6 }, rubberband: false },
    },
  );

  // A breath of air, now and then, while nothing else happens.
  useEffect(() => {
    if (calm || !visible || !used) return undefined;
    const timer = setInterval(() => !held.current && sway.all((item) => ({ t: 16 + Math.sin(item.x / 40) * 10, x: 4 })), 7800);
    return () => clearInterval(timer);
  }, [calm, visible, used > 0, sway]); // eslint-disable-line react-hooks/exhaustive-deps

  function undo() {
    if (!history.length) return;
    const previous = history.at(-1);
    settleFrom(draft.items);
    setHistory((old) => old.slice(0, -1));
    setSaved((old) => ({ ...START, ...old, ...previous }));
    setTie("open");
    if (!previous.items.some((item) => item.id === selected)) setSelected(null);
    feel("slide");
  }
  function recolour(item, c) {
    change((old) => ({ items: updateItem(old.items, item.id, { c }), colours: { ...old.colours, [item.kind]: c } }));
    sway.push(item.id, { s: 2.2 });
    feel("tap");
  }
  /** Out of the paper: it drops back towards the buckets. */
  function takeOut(item) {
    const head = svgRef.current.querySelector(`[data-flower="${item.id}"]`);
    if (head && !stillness()) {
      const root = rootRef.current.getBoundingClientRect(), at = inPage(item.x, item.y), half = 70;
      const node = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      const size = half * 2 * (svgRef.current.getBoundingClientRect().width / VIEW_W) * (item.s ?? 1);
      node.setAttribute("viewBox", `${-half} ${-half} ${half * 2} ${half * 2}`);
      node.setAttribute("class", "bq-flying");
      node.style.cssText = `left:${at.x - root.left - size / 2}px;top:${at.y - root.top - size / 2}px;width:${size}px;height:${size}px`;
      for (const child of head.childNodes) node.append(child.cloneNode(true));
      rootRef.current.append(node);
      fly(node, node.getBoundingClientRect(), { x: at.x + (item.x > 150 ? 40 : -40), y: root.bottom - 90 }, { arc: 60, ms: 380, spin: item.x > 150 ? 70 : -70, scale: [1, 0.7], hold: true }).then(() => node.remove());
    }
    change((old) => ({ items: removeItem(old.items, item.id) }));
    setSelected(null);
    sway.makeWay(item.x, item.y, item.id, -0.6);
    feel("gone");
  }

  // ---------- a surprise ----------
  // The next one is thought up and painted while nothing else is to be done, so it's there at once.
  const upNext = useRef(null);
  const thinkUp = () => (upNext.current = { bouquet: surprise(CATALOGUE), painted: null });
  useEffect(() => {
    let here = true;
    const timer = setTimeout(() => {
      const one = upNext.current ?? thinkUp();
      one.painted ??= prepare(one.bouquet, () => here || upNext.current !== one);
    }, 2600);
    return () => {
      here = false;
      clearTimeout(timer);
    };
  }, [surprised]); // eslint-disable-line react-hooks/exhaustive-deps
  async function surpriseMe() {
    const one = upNext.current ?? thinkUp();
    upNext.current = null;
    setSelected(null);
    feel("tap");
    one.painted ??= prepare(one.bouquet);
    // Not painted yet: the paper is shaken out meanwhile, a moment at the most.
    let there = false;
    one.painted.then(() => (there = true));
    await new Promise((go) => setTimeout(go, 0));
    for (let i = 0; i < 5 && !there; i++) {
      gives(i % 2 ? 0.5 : -0.5, 0.8);
      await Promise.race([one.painted, new Promise((go) => setTimeout(go, 340))]);
    }
    if (!svgRef.current) return;
    settleFrom([]);
    setTie("open");
    change({ ...one.bouquet, editing: null });
    setSurprised((n) => n + 1);
    feel("right", 1);
  }

  // ---------- tying it up ----------
  async function tieUp() {
    if (!used || tie === "tying") return;
    setSelected(null);
    // (never half a bouquet: one that isn't all painted yet gets a moment)
    if (soonTied.current) return;
    soonTied.current = true;
    await Promise.race([prepare(bouquet), new Promise((go) => setTimeout(go, 1500))]);
    soonTied.current = false;
    if (!svgRef.current) return;
    const name = bouquetName(draft.items, nameOf);
    const result = shelve(shelf, bouquet, { id: newId("bq"), name, editing: draft.editing });
    setSaved((old) => ({ ...START, ...old, shelf: result.shelf, editing: result.entry.id }));
    // A new bouquet on the shelf is the report (an edited one isn't another); the server counts them.
    if (result.added) onFinish?.({});
    made.current = { of: result.entry, picture: paintBouquet(result.entry) }; // (ready by the time the card is up)
    made.current.picture.catch(() => {});
    const done = () => {
      setTie("tied");
      setGlad(false);
      setFinished(result.entry);
    };
    if (stillness()) return done();
    skip.current = done;
    setTie("tying");
    show(async (rest) => {
      const node = canvasRef.current;
      feel("slide");
      spring(node, null, { y: -10, scale: 1.012 }, { kind: "soft", hold: true });
      await rest(330);
      feel("slide", 0, { quiet: true });
      await rest(300);
      // Round it twice, and pulled tight: everything in it leans together.
      feel("set");
      sway.all((item) => ({ x: (150 - item.x) * 1.5, y: 26, t: (item.x - 150) * 0.9 }));
      spring(node, { y: -10, sx: 0.955, sy: 1.03 }, {}, { kind: "lively" });
      await rest(110);
      feel("step", 2);
      await rest(100);
      feel("step", 4);
      await rest(170);
      feel("win");
      const at = inPage(150, 300), box = rootRef.current.getBoundingClientRect();
      burst(rootRef.current, at.x - box.left, at.y - box.top, { count: 12, kinds: ["petal", "heart", "petal", "star"], far: 104, up: 0.5, size: 17 });
      sway.all((item) => ({ y: -34 - Math.abs(item.x - 150) * 0.1, t: (item.x - 150) * 0.5, s: 0.5 }));
      swell(node, { much: 0.025 });
      setGlad(true);
      usRef.current?.querySelectorAll(".cr").forEach((one, i) => hop(one, { high: 20, delay: i * 90 }));
      await rest(720);
      skip.current = null;
      done();
    });
  }
  const made = useRef(null), soonTied = useRef(false);
  const skip = useRef(null); // (a tap while it's being tied: the card at once)

  /** The one that's tied goes to its place on the shelf, and a new paper stands there. */
  function another() {
    setFinished(null);
    const goes = canvasRef.current.getBoundingClientRect(), root = rootRef.current.getBoundingClientRect();
    if (!stillness()) {
      const node = document.createElement("span");
      node.className = "bq-flying";
      node.setAttribute("aria-hidden", "true");
      node.style.cssText = `left:${goes.left - root.left}px;top:${goes.top - root.top}px;width:${goes.width}px;height:${goes.height}px`;
      node.append(svgRef.current.cloneNode(true));
      rootRef.current.append(node);
      const target = (wall ? wallRef.current : shelfKey.current)?.getBoundingClientRect();
      const to = target ? { x: target.left + target.width * (wall ? 0.29 : 0.5), y: target.top + target.height * (wall ? 0.36 : 0.5) } : { x: goes.left, y: goes.top };
      const small = wall ? 74 / goes.width : 0.08;
      setTimeout(() => {
        feel("lift");
        fly(node, goes, to, { arc: 40, ms: 460, scale: [1, small], hold: true }).then(() => {
          node.remove();
          feel("set");
          const one = wall ? wallRef.current?.querySelector(".bq-wall__one") : shelfKey.current;
          if (one) squash(one, { hard: 1.2 });
        });
      }, 160);
    }
    change({ items: [], card: "", editing: null });
    setSelected(null);
    setTie("open");
    setTab("bloom");
    spring(canvasRef.current, { y: 46, scale: 0.9, opacity: 0 }, {}, { kind: "set", delay: 520 });
    setTimeout(() => say("a fresh paper. undo brings the last one back"), 900);
  }

  // The first moment: the paper is set into its tub.
  useLayoutEffect(() => {
    if (stage.width) land(canvasRef.current, { high: 30, hard: 0.35 });
  }, [Boolean(stage.width)]); // eslint-disable-line react-hooks/exhaustive-deps

  const seen = shelf.filter((entry) => entry.id !== draft.editing || finished).slice(0, 3);
  const ribbonState = tie === "tying" ? "tying" : tie === "tied" || tab === "ribbon" ? "tied" : "open";
  const drawer = chosen ? "one" : tab;
  const narrow = stage.width < 390 || Boolean(gift?.match && gift.done);
  return (
    <Frame gift={gift} game="bouquet" className="bq" ground="mint" rules={RULES}>
      <div className="solo-col bq-shop" ref={rootRef}>
        <Tools
          className="bq-tools"
          left={
            <>
              {gift?.match && gift.done && <Tool icon={<BackIcon />} label="back to the last one" onClick={() => gift.make?.(false)} />}
              <Tool icon="undo" label="undo" disabled={!history.length || tie === "tying"} onClick={undo} />
              <span ref={shelfKey} className="mk-counted">
                <Tool icon={<VaseIcon />} label={`your vase shelf, ${shelf.length} bouquets`} onClick={() => { setSelected(null); setShelfOpen(true); feel("tap"); }} />
                {shelf.length > 0 && <i key={shelf.length}>{shelf.length}</i>}
              </span>
              <Tool icon={<FluffIcon />} label="fluff" disabled={used < 3 || tie === "tying"} onClick={() => { settleFrom(draft.items); setSelected(null); setTie("open"); change((old) => ({ items: arrange(old.items, roleOf) })); feel("right"); }} />
            </>
          }
        >
          <Tool
            icon="hint"
            label="surprise"
            disabled={tie === "tying"}
            onClick={surpriseMe}
          >
            {narrow ? null : "surprise"}
          </Tool>
          <Tool main icon={<BowIcon />} disabled={!used || tie === "tying"} onClick={tieUp}>
            tie it
          </Tool>
        </Tools>

        <div className="bq-stage" ref={stageRef} onPointerUp={() => tie === "tying" && skip.current && (show(() => {}), skip.current(), (skip.current = null))}>
          <Note note={note} />
          {wall && <WallShelf shelfRef={wallRef} width={Math.min(stage.width - 26, 390)} entries={seen} count={shelf.length} onOpen={() => { setSelected(null); setShelfOpen(true); feel("tap"); }} />}
          {/* (For two, both of you already stand on the beam above.) */}
          {!gift && (
            <div className="bq-us" ref={usRef} aria-hidden="true">
              <Little who="them" size={Math.min(62, width * 0.165)} mood={glad ? "happy" : "awake"} sit={!glad} />
              <Little who="me" size={Math.min(62, width * 0.165)} mood={glad ? "happy" : "awake"} sit={!glad} flip />
            </div>
          )}
          <div className="bq-canvas" ref={canvasRef} data-tie={ribbonState} style={{ width, height }}>
            <Bouquet bouquet={bouquet} ribbon={ribbonState} svgRef={svgRef} register={sway.register} className="bq-svg" label={used ? `your bouquet: ${bouquetName(draft.items, nameOf)}` : "an empty wrap, waiting for flowers"} />
            <svg className="bq-overlay" viewBox={VIEW} aria-hidden="true">
              {chosen && (
                <g ref={ringRef}>
                  <g className="bq-ring" key={chosen.id}>
                    <circle data-ring r="30" />
                    <g data-handle>
                      <circle r="20" fill="transparent" stroke="none" />
                      <circle r="9.500" className="bq-ring__knob" />
                      <path d="M-3.500 1.500A4 4 0 1 0-1-3.800M-1-3.800l-.4-2.600M-1-3.800l2.400-.6" />
                    </g>
                  </g>
                </g>
              )}
            </svg>
            {!used && <p className="bq-hello" aria-hidden="true">tap a flower,<br />or pull one up</p>}
          </div>
          <span className="bq-stand" style={{ width, height }}><Tub width={width} /></span>
        </div>

        <div className="solo-table bq-counter">
          <Swap at={chosen ? `one:${chosen.kind}` : "shop"} way={chosen ? "up" : "fade"} className="bq-drawers">
            {chosen ? (
              <One
                item={chosen}
                full={used >= MAX_FLOWERS}
                onColour={(c) => recolour(chosen, c)}
                onFront={() => { change((old) => ({ items: toFront(old.items, chosen.id) })); sway.push(chosen.id, { s: 2, y: -40 }); feel("set"); }}
                onBack={() => { change((old) => ({ items: toBack(old.items, chosen.id) })); sway.push(chosen.id, { s: -1.6, y: 40 }); feel("set"); }}
                onCopy={() => { const id = newId("f"); change((old) => ({ items: duplicate(old.items, chosen.id, id) })); coming.current.push(() => sway.push(id, { from: { x: -16, y: 10, s: -0.5 } })); setSelected(id); feel("right"); }}
                onRemove={() => takeOut(chosen)}
                onDone={() => { setSelected(null); feel("tap"); }}
              />
            ) : (
              <>
                <Tabs label="what to add" value={tab} tabs={TABS} onChange={(id) => { setTab(id); feel("tap"); }} className="bq-tabs" />
                <Swap at={drawer} way="on" className="bq-row">
                  {tab === "wrap" ? (
                    <Choices label="wrap" options={WRAPS} value={draft.wrap} onPick={(wrap) => { change({ wrap }); setTie("open"); gives(0.6, 1.2); sway.all((item) => ({ t: (item.x - 150) * 0.3 })); feel("slide"); }} Thumb={WrapThumb} />
                  ) : tab === "ribbon" ? (
                    <Choices label="ribbon" options={RIBBONS} value={draft.ribbon} onPick={(ribbon) => { change({ ribbon }); feel("set"); }} Thumb={RibbonThumb} swatch={(colour) => colour} />
                  ) : tab === "card" ? (
                    <CardPicker value={draft.card} onChange={(card) => change({ card: tidyCard(card) })} />
                  ) : (
                    <div className="bq-buckets" role="tabpanel">
                      {FLOWERS.filter((flower) => flower.role === tab).map((flower) => (
                        <Bucket key={flower.id} flower={flower} c={draft.colours?.[flower.id] ?? 0} look={nextLook(draft.items, flower.id)} onAdd={addKind} onPull={pull} />
                      ))}
                      {!used && !history.length && tab === "bloom" && <Hand x={52} y={34} />}
                    </div>
                  )}
                </Swap>
              </>
            )}
          </Swap>
        </div>

        <ShelfSheet
          open={shelfOpen}
          shelf={shelf}
          onClose={() => setShelfOpen(false)}
          onOpen={(entry) => {
            settleFrom([]);
            change({ items: entry.items, wrap: entry.wrap, ribbon: entry.ribbon, card: entry.card ?? "", editing: entry.id });
            setShelfOpen(false);
            setSelected(null);
            setTie("open");
            feel("lift");
          }}
          onRemove={(id) => { setSaved((old) => ({ ...START, ...old, shelf: unshelve(old.shelf ?? [], id), editing: old.editing === id ? null : old.editing })); feel("gone"); }}
        />
        <KeepCard
          open={Boolean(finished)}
          onClose={() => { setFinished(null); setTie("open"); }}
          title="tied with a bow"
          name={finished?.name}
          line="it’s on your vase shelf"
          make={() => (made.current?.of === finished ? made.current.picture : paintBouquet(finished))}
          picture={{ file: "bouquet", title: `bouquet · ${finished?.name}`, alt: `a bouquet of ${finished?.name}`, caption: finished?.card || "" }}
          drawn={finished && <Bouquet bouquet={finished} label={finished.name} />}
          gift={{ ...giving, body: () => pickBouquet(finished) }}
          more={
            <>
              <Quiet onClick={() => { setFinished(null); setTie("open"); }}>change something</Quiet>
              <Quiet icon="again" onClick={another}>a fresh one</Quiet>
            </>
          }
        />
      </div>
    </Frame>
  );
}

// ---------------------------------------------------------------- on the counter
/** The flower that's chosen: its colours, and what can be done with it. */
function One({ item, full, onColour, onFront, onBack, onCopy, onRemove, onDone }) {
  const flower = flowerById(item.kind);
  if (!flower) return null;
  return (
    <div className="bq-one" role="toolbar" aria-label={`this ${flower.name}`}>
      <div className="bq-one__top">
        <b>{flower.name}</b>
        <Quiet onClick={onDone}>done</Quiet>
      </div>
      <Swatches label={`${flower.name} colour`} colours={flower.colors} value={item.c} onPick={onColour} />
      <div className="bq-one__keys">
        <button type="button" className="solo-key" onClick={onFront}><LayerIcon up /><span>front</span></button>
        <button type="button" className="solo-key" onClick={onBack}><LayerIcon /><span>back</span></button>
        <button type="button" className="solo-key" disabled={full} onClick={onCopy}><TwoIcon /><span>copy</span></button>
        <button type="button" className="solo-key" onClick={onRemove}><OutIcon /><span>take out</span></button>
      </div>
    </div>
  );
}
function Swatches({ label, colours, value, onPick }) {
  return (
    <div className="mk-dabs" role="radiogroup" aria-label={label}>
      {colours.map((colour, i) => (
        <button key={i} type="button" role="radio" aria-checked={(value ?? 0) === i} aria-pressed={(value ?? 0) === i} aria-label={`${label} ${i + 1}`} className="mk-dab" style={{ "--dab": colour }} onClick={() => onPick(i)} />
      ))}
    </div>
  );
}
function Choices({ label, options, value, onPick, Thumb, swatch = (colour) => colour[0] }) {
  const current = options.find((each) => each.id === value?.id) ?? options[0];
  return (
    <div className="bq-choices" role="tabpanel">
      <Swatches label={`${current.name} colour`} colours={current.colors.map(swatch)} value={value?.c ?? 0} onPick={(c) => onPick({ id: current.id, c })} />
      <div className="bq-tiles" role="radiogroup" aria-label={label}>
        {options.map((each) => {
          const one = { id: each.id, c: current.id === each.id ? value?.c ?? 0 : 0 };
          return (
            <button key={each.id} type="button" role="radio" aria-checked={current.id === each.id} className="solo-key bq-tile" onClick={() => onPick(one)}>
              <Thumb id={one.id} c={one.c} />
              <span>{each.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
const WrapThumb = memo(function WrapThumb({ id, c }) {
  return <Painted id={`bwt:${id}:${c}`} box={[-14, 50, 328, 248]} width={66}><g><WrapBack wrap={{ id, c }} open={0.85} /><WrapFront wrap={{ id, c }} open={0.85} /></g></Painted>;
});
const RibbonThumb = memo(function RibbonThumb({ id, c }) {
  return <Painted id={`brt:${id}:${c}`} box={[78, 262, 144, 109]} width={66}><Ribbon ribbon={{ id, c }} /></Painted>;
});

function CardPicker({ value, onChange }) {
  return (
    <div className="bq-cards" role="tabpanel">
      <div className="bq-tags">
        <button type="button" className="bq-tag-key" aria-pressed={!value} onClick={() => { onChange(""); feel("tap"); }}>
          no card
        </button>
        {CARD_PRESETS.map((text) => (
          <button key={text} type="button" className="bq-tag-key" aria-pressed={value === text} onClick={() => { onChange(text); feel("set"); }}>
            {text}
          </button>
        ))}
      </div>
      <label className="bq-write">
        <span>or in your own words</span>
        <input value={value} maxLength={CARD_MAX} placeholder="a few little words" onChange={(event) => onChange(event.target.value)} enterKeyHint="done" onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()} />
      </label>
    </div>
  );
}

// ---------------------------------------------------------------- the vase shelf
function ShelfSheet({ open, shelf, onClose, onOpen, onRemove }) {
  const [asking, setAsking] = useState(null);
  return (
    <Sheet open={open} title="your vase shelf" onClose={onClose} className="bq-sheet">
      {shelf.length === 0 ? (
        <p className="bq-empty">tie up a bouquet and it stands here, fresh forever</p>
      ) : (
        <div className="bq-vases">
          {shelf.map((entry) => (
            <div key={entry.id} className="bq-vase">
              <button type="button" className="bq-vase__open solo-touch" onClick={() => onOpen(entry)} aria-label={`open ${entry.name} to change it`}>
                <Standing bouquet={entry} label={entry.name} width={112} />
                <span>{entry.name}</span>
              </button>
              <button type="button" className="bq-vase__remove" data-sure={asking === entry.id || undefined} aria-label={asking === entry.id ? "sure? remove it" : `remove ${entry.name}`} onClick={() => (asking === entry.id ? (onRemove(entry.id), setAsking(null)) : setAsking(entry.id))}>
                {asking === entry.id ? "sure?" : "×"}
              </button>
            </div>
          ))}
          {/* (the board goes on to the end of the row) */}
          {Array.from({ length: (3 - (shelf.length % 3)) % 3 }, (_, i) => <i key={i} className="bq-vase" aria-hidden="true" />)}
        </div>
      )}
    </Sheet>
  );
}

/** The bouquet as a 900 × 1200 picture on soft lilac paper, its card written in partner A's handwriting font. */
async function paintBouquet(bouquet) {
  const { card } = bouquet;
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 1200;
  const ctx = canvas.getContext("2d");
  const glow = ctx.createRadialGradient(450, 420, 80, 450, 560, 820);
  glow.addColorStop(0, "#fffbfe");
  glow.addColorStop(1, "#efe2f8");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 900, 1200);
  const k = 900 / VIEW_W, high = Math.round(H * k), top = Math.round((1200 - high) / 2);
  ctx.save();
  ctx.translate(0, top);
  await onto(ctx, bouquet, k);
  ctx.restore();
  if (card) {
    const font = getComputedStyle(document.documentElement).getPropertyValue("--font-hand").trim() || "cursive";
    const size = card.length > 12 ? 10.5 : 13;
    try {
      await document.fonts?.load(`700 ${size * 3}px ${font}`);
    } catch {
      // the card is written in the fallback font then
    }
    const { x, y, w, h, turn } = CARD_BOX;
    ctx.save();
    // (The drawing shows a margin at its sides: logic.js VIEW. The words go where its tag is.)
    ctx.translate(PAD * k, top);
    ctx.scale(k, k);
    ctx.translate(x, y);
    ctx.rotate((turn * Math.PI) / 180);
    ctx.font = `700 ${size}px ${font}`;
    ctx.fillStyle = "#6b2a4a";
    ctx.textAlign = "center";
    ctx.fillText(card, w / 2 + 5, h / 2 + 5, w - 14);
    ctx.restore();
  }
  return canvas;
}
