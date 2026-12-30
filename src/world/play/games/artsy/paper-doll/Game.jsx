import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Hand, Little, Quiet, Tabs, Tool, Tools } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, fly, hop, land, spring, squash, stillness, swing as sway } from "../../_solo/motion.js";
import { whole } from "../../_solo/paint.jsx";
import { Swap, useDrag, useShow } from "../../_solo/show.jsx";
import { carry } from "../_kit/carry.js";
import { Frame, Sheet } from "../_kit/Frame.jsx";
import { useCalm, useElementSize, usePageVisible, useSavedState } from "../_kit/hooks.js";
import { KeepCard } from "../_kit/Keep.jsx";
import { usePartner } from "../_kit/share.js";
import { newId } from "../_kit/store.js";
import { useGive } from "../../../together/games/_made/useGive.js";
import { DollPicture, WHOLE, dollDrawn } from "./Doll.jsx";
import LiveDoll from "./Live.jsx";
import { BACKDROPS, DRAWERS, EYE_COLOURS, EYE_STYLES, HAIR, HAIR_COLOURS, ITEMS, MOUTHS, SETS, SKINS, hairById, itemById } from "./wardrobe.jsx";
import { DEFAULT_LOOK, addLook, inSet, isWearing, lookName, pushHistory, removeLook, surprise, takeOff, tidyLook, wear, wearSet } from "./logic.js";
import { BackIcon, BookIcon, CameraIcon, Dabs, FaceThumb, Finder, HairThumb, HeartIcon, ItemThumb, Photo, RAIL, RedoIcon, Roller, Scene, SceneThumb, TissueRest } from "./Room.jsx";
import "./paper-doll.css";

// The paper doll in her dressing room: a big wardrobe in drawers, themed sets, her look (hair, eyes, face) and the scene behind her.
// A piece flies off its hanger onto her (a tap, or pulled up by a finger) and she swings under it; one dragged off her goes back.
// A look is kept as a picture: it's in the lookbook, and it can go to the gallery, to the chat, or be given. `gift` (the open "dress
// them up" game): the same wardrobe, opened to pick a look for them.

const START = { look: DEFAULT_LOOK, backdrop: "room", looks: [], tried: [] };
const TABS = [["sets", "sets"], ["hair", "hair"], ...DRAWERS.map((each) => [each.id, each.name]), ["doll", "face"], ["scene", "scene"]];
const LOOK_RULES = {
  itemById,
  hairById,
  hairColours: HAIR_COLOURS.length,
  skins: SKINS.length,
  eyeColours: EYE_COLOURS.length,
  eyeStyles: EYE_STYLES.map((each) => each.id),
  mouths: MOUTHS.map((each) => each.id),
};
const RULES = (
  <ul>
    <li>tap a piece and it flies onto the doll, or pull it up yourself</li>
    <li>drag a piece off the doll to put it back, or tap it to <b>see more like it</b></li>
    <li>keep a look you like: it goes into your lookbook</li>
  </ul>
);
const TOP = 11; // (px of wall over the sheet)

export default function PaperDoll({ onFinish, gift = null }) {
  const [saved, setSaved] = useSavedState("paper-doll", START);
  const look = useMemo(() => tidyLook(saved.look, LOOK_RULES), [saved.look]);
  const backdrop = BACKDROPS.some((each) => each.id === saved.backdrop) ? saved.backdrop : "room";
  const looks = saved.looks ?? [];
  const [tab, setTab] = useState("sets");
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);
  const [book, setBook] = useState(false);
  const [keeping, setKeeping] = useState(null); // the look being kept: { look, backdrop, name }
  const [away, setAway] = useState([]); // slots whose piece is in the air
  const [home, setHome] = useState([]); // items on their way back to their hanger
  const [glad, setGlad] = useState(false);
  const rootRef = useRef(null), stageRef = useRef(null), trayRef = useRef(null), boxRef = useRef(null);
  const live = useRef(null); // (her own handle: see Live.jsx)
  const finderRef = useRef(null), flashRef = useRef(null), usRef = useRef(null);
  const calm = useCalm(), visible = usePageVisible();
  const show = useShow();
  const { partner } = usePartner();
  const giving = useGive("doll-gift", "outfit", { partner, duo: gift });

  const low = useMemo(() => window.matchMedia?.("(max-height: 700px)").matches ?? false, []); // (an iPhone SE: everything in the counter a little smaller)
  // One window onto the doll's space, for her and for the sheet behind her: her feet always stand on its rug.
  const stage = useElementSize(stageRef);
  const high = Math.max(0, stage.height - TOP), most = Math.max(0, stage.width - 34);
  const k = Math.max(Math.min(high / 368, most / 286), high / 420) || 1;
  const wide = Math.min(most, 390 * k);
  const view = [120 - wide / k / 2, 391 - high / k, wide / k, high / k]; // (a tall hat reaches over the roller)

  /** Every change to her look goes through here, so undo can step back through it. */
  function change(next) {
    const after = typeof next === "function" ? next(look) : next;
    if (!after || after === look) return null;
    setPast((list) => pushHistory(list, look));
    setFuture([]);
    setSaved((old) => ({ ...START, ...old, look: after }));
    return after;
  }
  function step(from, setFrom, setTo) {
    if (!from.length) return;
    const next = from.at(-1);
    air.current = {};
    setFrom((list) => list.slice(0, -1));
    setTo((list) => [...list, look].slice(-50));
    turn(next, () => setSaved((old) => ({ ...START, ...old, look: next })), setFrom === setPast ? -1 : 1);
    feel("slide");
  }

  // ---------- what's in the air ----------
  /** Where a piece of doll space is on the screen while she stands still. */
  const placeOf = ([x, y, w, h]) => {
    const rect = stageRef.current.getBoundingClientRect();
    return { left: rect.left + (rect.width - wide) / 2 + (x - view[0]) * k, top: rect.top + TOP + (y - view[1]) * k, width: w * k, height: h * k };
  };
  function airborne(place, pictures) {
    const root = rootRef.current.getBoundingClientRect(), node = document.createElement("span");
    node.className = "pd-flying";
    node.setAttribute("aria-hidden", "true");
    node.style.cssText = `left:${place.left - root.left}px;top:${place.top - root.top}px;width:${place.width}px;height:${place.height}px`;
    node.append(...pictures);
    rootRef.current.append(node);
    return node;
  }
  /** The piece she wears in `slot`, as something that can be taken: { node, item }. */
  function lifted(slot) {
    const item = itemById(look.outfit?.[slot]?.id), one = item && live.current.lift(slot);
    return one ? { node: airborne(placeOf(one.box), [...one.node.childNodes]), item } : null;
  }
  /** Its picture on the rail, to fly with: { from, box, node(place) }. */
  function taken1(thing) {
    const box = thing?.dataset?.box?.split(" ").map(Number);
    if (!box) return null;
    return { from: thing.getBoundingClientRect(), box, node: (place) => { const copy = thing.cloneNode(); copy.style.cssText = "width:100%;height:100%"; copy.className = ""; return airborne(place, [copy]); } };
  }
  const tileOf = (item) => {
    const thing = trayRef.current.querySelector(`.solo-swap__one:not([data-gone]) [data-wear="${item.id}"] .pd-thing`);
    const rect = thing?.getBoundingClientRect();
    return rect && rect.right > 0 && rect.left < innerWidth ? rect : null;
  };
  /** Back onto its hanger, or down behind the counter when that isn't to be seen. */
  function goHome({ node, item }, at = null) {
    const own = node.getBoundingClientRect(), to = tileOf(item);
    if (at) Object.assign(node.style, { translate: "", rotate: "", scale: "" });
    const chest = trayRef.current.getBoundingClientRect();
    const target = to ?? { x: own.left + own.width / 2 + (own.left > innerWidth / 2 ? 30 : -30), y: chest.top + own.height * 0.45 + 12 };
    if (!to) node.style.zIndex = 1; // (the counter hides it)
    const natural = at ? node.getBoundingClientRect() : own;
    fly(node, own, target, { arc: 34, ms: 330, scale: [own.width / natural.width, to ? to.width / natural.width : (own.width / natural.width) * 0.8], hold: true }).then(() => {
      if (to) setHome((list) => list.filter((id) => id !== item.id));
      requestAnimationFrame(() => node.remove());
      const place = trayRef.current?.querySelector(`[data-wear="${item.id}"]`)?.firstElementChild;
      if (to && place) RAIL.has(item.slot) ? sway(place, { far: 7, beats: 2 }) : squash(place, { hard: 0.6 });
    });
    if (to) setHome((list) => [...list, item.id]);
  }
  const air = useRef({}); // (which piece is on its way to a slot: a later one takes its place)
  const show1 = (...slots) => setAway((list) => list.filter((each) => !slots.includes(each)));
  /** It's on her: she feels it. */
  function arrived(item) {
    show1(item.slot);
    feel("set");
    const upper = ["head", "face"].includes(item.slot), low = ["shoes", "socks"].includes(item.slot);
    const side = Math.random() < 0.5 ? -1 : 1;
    live.current.push({ head: side * (upper ? 70 : 30), hair: side * -40, skirt: side * (low ? 20 : 85) });
    if (upper || item.slot === "neck") live.current.blink();
    squash(boxRef.current, { hard: low ? 0.22 : 0.36 });
  }
  /** What the new look doesn't have any more flies off her first (it's asked before the look changes). Answers with those slots. */
  function letGoOf(next) {
    if (stillness()) return [];
    const gone = [];
    for (const [slot, worn] of Object.entries(look.outfit ?? {})) {
      if (next.outfit?.[slot]?.id === worn.id) continue;
      if (away.includes(slot)) {
        air.current[slot] = null;
        continue;
      }
      const piece = lifted(slot);
      if (piece) goHome(piece);
      gone.push(slot);
    }
    return gone;
  }
  /** Something's on its way to her: `there` is kept when it arrives. She puts it on once it's painted, and never shows half of it. */
  function dress(next, item, node, there) {
    const gone = letGoOf(next), mine = (air.current[item.slot] = {}), ready = live.current.ready(next);
    setAway((list) => [...new Set([...list, ...gone, item.slot])]);
    change(next);
    ready.then(() => show1(...gone.filter((slot) => slot !== item.slot)));
    Promise.all([there, ready]).then(() => {
      if (air.current[item.slot] !== mine) return node.remove();
      arrived(item);
      requestAnimationFrame(() => requestAnimationFrame(() => node.remove()));
    });
  }
  /** `thing`: its picture on the rail. */
  function putOn(item, c, thing) {
    const next = wear(look, item, c), one = !stillness() && taken1(thing);
    if (!one) return (change(next), void feel("set"));
    feel("lift");
    const place = placeOf(one.box), node = one.node(place), at = [(one.from.left + one.from.width / 2 - place.left - place.width / 2) / k + one.box[0] + one.box[2] / 2, 330];
    live.current.look(at);
    dress(next, item, node, fly(node, one.from, place, { arc: 56, ms: 330, scale: [one.from.width / place.width, 1], hold: true }).then(() => live.current?.look(null)));
  }
  function takeAway(slot) {
    const piece = stillness() || away.includes(slot) ? null : lifted(slot), next = takeOff(look, slot);
    air.current[slot] = null;
    if (piece) {
      setAway((list) => [...list, slot]);
      live.current.ready(next).then(() => show1(slot));
      goHome(piece);
    } else show1(slot);
    change(next);
    live.current.push({ head: 26, hair: -50, skirt: -60 });
    feel("gone");
  }
  const toggle = (item, thing) => (isWearing(look, item) ? takeAway(item.slot) : putOn(item, 0, thing));

  /** She turns round like the paper she is, and stands there in the new look (`change1` puts it on her). `way`: from which side. */
  async function turn(next, change1, way = 1) {
    setAway([]);
    if (stillness()) return change1();
    feel("slide");
    const box = boxRef.current, mine = (air.current.turn = {});
    live.current.push({ head: way * 30, hair: way * 60, skirt: way * 60 });
    await Promise.all([live.current.ready(next), new Promise((go) => setTimeout(go, 60))]);
    if (air.current.turn !== mine) return change1();
    await box.animate([{ scale: "1 1", rotate: "0deg" }, { scale: "0.020 1.015", rotate: `${way * 2}deg` }], { duration: 140, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)", fill: "forwards" }).finished.catch(() => {});
    change1();
    box.getAnimations().forEach((one) => one.cancel());
    spring(box, { sx: 0.02, sy: 1.015, rotate: way * -2 }, {}, { kind: "lively" });
    setTimeout(() => live.current?.push({ head: way * 40, hair: way * 130, skirt: way * -150 }), 50);
  }
  function chooseSet(set) {
    air.current = {};
    const next = wearSet(look, set), tried = [...new Set([...(saved.tried ?? []), set.id])];
    turn(next, () => {
      change(next);
      setSaved((old) => ({ ...START, ...old, backdrop: set.backdrop, tried }));
      feel("right", 1);
      const root = rootRef.current.getBoundingClientRect(), at = placeOf([120, 190, 0, 0]);
      burst(rootRef.current, at.left - root.left, at.top - root.top, { count: 9, kinds: ["star", "petal", "heart"], far: 130, up: 0.4, delay: 60 });
    });
  }
  function newHair(patch) {
    const next = { ...look, hair: { ...look.hair, ...patch } };
    feel(patch.id ? "slide" : "tap");
    // A new cut falls down from the crown and swings out.
    live.current.ready(next).then(() => patch.id && live.current?.push({ from: { long: 0.55 }, head: 44, hair: -60 }));
    if (!patch.id) live.current.push({ head: 16, hair: 24 });
    change(next);
  }
  function newFace(patch) {
    live.current.blink();
    change((old) => ({ ...old, ...patch }));
    feel("tap");
  }

  function saveLook() {
    const name = lookName(look, itemById, SETS);
    setSaved((old) => ({ ...START, ...old, looks: addLook(old.looks ?? [], look, backdrop, newId("look")) }));
    // A saved look is the report: which themed outfit it is, if it is one (the server counts them all).
    const set = SETS.find((each) => inSet(look, each));
    onFinish?.(set ? { set: set.id } : {});
    const kept = { look, backdrop, name };
    if (stillness()) return setKeeping(kept);
    // She stands still for it, the corners close in, a flash, and there's the picture.
    show(async (rest) => {
      feel("tap");
      live.current.push({ head: -34 });
      spring(finderRef.current, { scale: 1.14, opacity: 0 }, { opacity: 1 }, { kind: "set", hold: true });
      await rest(330);
      flashRef.current?.animate([{ opacity: 0 }, { opacity: 0.86, offset: 0.16 }, { opacity: 0 }], { duration: 520, easing: "ease-out" });
      live.current.blink();
      feel("win");
      setGlad(true);
      usRef.current?.querySelectorAll(".cr").forEach((one, i) => hop(one, { high: 18, delay: i * 90 }));
      await rest(90);
      hop(boxRef.current, { high: 12 });
      live.current.push({ hair: 90, skirt: 110 });
      spring(finderRef.current, null, { scale: 1.03, opacity: 0 }, { kind: "set", hold: true });
      await rest(520);
      setGlad(false);
      setKeeping(kept);
    });
  }

  // ---------- dragging one off her ----------
  const overDoll = (x, y) => {
    const rect = stageRef.current.getBoundingClientRect();
    const inside = x > rect.left && x < rect.right && y > rect.top && y < rect.bottom;
    return inside && Math.abs(x - (rect.left + rect.width / 2)) < 108 * k;
  };
  /** What of her is under a finger: { slot, part }. Small things are found a little beside them too. */
  const hitAt = (x, y) => {
    const rect = stageRef.current.getBoundingClientRect();
    const at = [(x - rect.left - (rect.width - wide) / 2) / k + view[0], (y - rect.top - TOP) / k + view[1]];
    return live.current.at(...at, 1) ?? live.current.at(...at, 7);
  };
  const taken = useRef(null);
  const offHer = useDrag({
    slack: 6,
    start({ x, y }) {
      const slot = hitAt(x, y)?.slot;
      const piece = slot && !away.includes(slot) ? lifted(slot) : null;
      if (!piece) return false;
      setAway((list) => [...list, slot]);
      taken.current = { ...piece, slot, hang: carry(piece.node, { lift: 16, scale: 1.05, most: 20 }) };
      live.current.push({ head: 24, hair: 40, skirt: 60 });
      feel("lift");
      return true;
    },
    move: ({ dx, dy }) => taken.current.hang.to(dx, dy),
    end({ x, y, cancelled }) {
      const one = taken.current;
      taken.current = null;
      if (!cancelled && !overDoll(x, y)) {
        const at = one.hang.end();
        Object.assign(one.node.style, { translate: `${at.x}px ${at.y}px`, scale: `${at.sx}` });
        const next = takeOff(look, one.slot);
        live.current.ready(next).then(() => show1(one.slot));
        change(next);
        goHome(one, at);
        feel("gone");
        return;
      }
      one.hang.home({ kind: "snap" }).then(() => {
        arrived(one.item);
        requestAnimationFrame(() => requestAnimationFrame(() => one.node.remove()));
      });
    },
    tap({ x, y }) {
      const hit = hitAt(x, y);
      if (!hit) return;
      const head = ["face", "iris", "lashes"].includes(hit.key);
      if (hit.slot || head || hit.part === "hair") setTab(hit.slot ?? (head ? "doll" : "hair"));
      live.current.push({ head: x > innerWidth / 2 ? 34 : -34 });
      live.current.blink();
      feel("tap");
    },
  });
  /** Pulled up off its hanger: answers what carries it. */
  function pull(item, c, thing) {
    const one = taken1(thing);
    if (!one) return null;
    const { from, box } = one, place = placeOf(box), node = one.node(from);
    const hang = carry(node, { lift: 34, scale: Math.max(1, Math.min(2.6, place.width / from.width)), most: 26 });
    feel("lift");
    return {
      to(dx, dy) {
        hang.to(dx, dy);
        const rect = stageRef.current.getBoundingClientRect();
        live.current.look([120 + (from.left + from.width / 2 + dx - rect.left - rect.width / 2) / k, (from.top + dy - rect.top) / k]);
      },
      end({ x, y, cancelled }) {
        const at = hang.end();
        live.current.look(null);
        if (cancelled || !overDoll(x, y - 20)) return void spring(node, at, {}, { kind: "set" }).then(() => (node.remove(), feel("tap", 0, { quiet: true })));
        dress(wear(look, item, c), item, node, spring(node, at, { x: place.left + place.width / 2 - from.left - from.width / 2, y: place.top + place.height / 2 - from.top - from.height / 2, scale: place.width / from.width }, { kind: "snap", hold: true }));
      },
    };
  }

  // The first moment: she's set down on her place.
  useLayoutEffect(() => {
    if (stage.width) land(boxRef.current, { high: 26, hard: 0.4 });
  }, [Boolean(stage.width)]); // eslint-disable-line react-hooks/exhaustive-deps
  // The drawer beside this one is painted while nobody's waiting (Room.jsx keeps what's painted).
  const [warm, setWarm] = useState(null);
  useEffect(() => {
    const at = TABS.findIndex(([id]) => id === tab), next = TABS[at + 1]?.[0];
    const timer = setTimeout(() => setWarm(DRAWERS.some((each) => each.id === next) ? next : null), 1200);
    return () => clearTimeout(timer);
  }, [tab]);

  const drawer = DRAWERS.some((each) => each.id === tab) ? tab : null;
  const worn = drawer ? look.outfit?.[drawer] : null;
  const wornItem = worn && itemById(worn.id);
  const setOn = SETS.find((set) => inSet(look, set));
  const back = Boolean(gift?.match && gift.done);
  const page = { width: wide, height: high };
  return (
    <Frame gift={gift} game="paper-doll" className="pd" ground="blush" rules={RULES}>
      <div className="solo-col pd-dressing" ref={rootRef}>
        <Tools
          className="pd-tools"
          left={
            <>
              {back && <Tool icon={<BackIcon />} label="back to the last one" onClick={() => gift.make?.(false)} />}
              <Tool icon="undo" label="undo" disabled={!past.length} onClick={() => step(past, setPast, setFuture)} />
              <Tool icon={<RedoIcon />} label="redo" disabled={!future.length} onClick={() => step(future, setFuture, setPast)} />
              <span className="mk-counted">
                <Tool icon={<BookIcon />} label={`your lookbook, ${looks.length} looks`} onClick={() => { setBook(true); feel("tap"); }} />
                {looks.length > 0 && <i key={looks.length}>{looks.length}</i>}
              </span>
            </>
          }
        >
          <Tool icon="hint" label="surprise" onClick={() => { air.current = {}; const next = surprise(look, ITEMS, HAIR, HAIR_COLOURS.length); turn(next, () => (change(next), feel("right", 1))); }}>
            {stage.width < 390 || back ? null : "surprise"}
          </Tool>
          <Tool main icon={<CameraIcon />} onClick={saveLook}>
            {gift ? "this one" : "keep it"}
          </Tool>
        </Tools>

        <div className="pd-stage" ref={stageRef} {...offHer}>
          {stage.width > 0 && (
            <>
              <Scene id={backdrop} view={view} width={wide} height={high} />
              <Roller width={wide} at={backdrop} />
            </>
          )}
          {setOn && (
            <span className="pd-swing-tag" key={setOn.id}>
              <span>{setOn.name}</span>
            </span>
          )}
          <div className="pd-doll" ref={boxRef} style={page}>
            {stage.width > 0 && <LiveDoll ref={live} look={look} view={view} k={k} away={away} idle={visible && !calm} label={`your paper doll: ${lookName(look, itemById, SETS)}`} />}
          </div>
          <span className="pd-flash" ref={flashRef} style={page} aria-hidden="true" />
          <Finder nodeRef={finderRef} />
          {/* (For two, both of you already stand on the beam above.) */}
          {!gift && (
            <div className="pd-us" ref={usRef} aria-hidden="true">
              <Little who="them" size={52} mood={glad ? "happy" : "awake"} sit={!glad} />
              <Little who="me" size={52} mood={glad ? "happy" : "awake"} sit={!glad} flip />
            </div>
          )}
        </div>

        <div className="solo-table pd-chest" ref={trayRef}>
          <div className="pd-tabs">
            <Tabs label="wardrobe" value={tab} tabs={TABS.map(([id, name]) => [id, name, Boolean(look.outfit?.[id])])} onChange={(id) => { setTab(id); feel("slide", 0, { quiet: true }); }} />
          </div>
          <Swap at={tab} className="pd-drawers" way={RAIL.has(tab) ? "on" : "up"}>
            <div className="pd-drawer" data-kind={RAIL.has(tab) ? "rail" : drawer ? "tissue" : "shelf"}>
              <div className="pd-row" data-row={tab} role="tabpanel" aria-label={TABS.find(([id]) => id === tab)[1]}>
                {tab === "sets"
                  ? SETS.map((set) => <SetCard key={set.id} set={set} base={look} on={setOn?.id === set.id} tried={(saved.tried ?? []).includes(set.id)} high={low ? 74 : 88} onWear={chooseSet} />)
                  : tab === "hair"
                    ? HAIR.map((hair) => (
                        <button key={hair.id} type="button" className="pd-print pd-print--hair" aria-pressed={look.hair?.id === hair.id} aria-label={hair.name} onClick={() => look.hair?.id !== hair.id && newHair({ id: hair.id })}>
                          <span className="pd-photo pd-photo--hair"><HairThumb hair={hair} look={look} high={low ? 74 : 88} /></span>
                          <span>{hair.name}</span>
                        </button>
                      ))
                    : tab === "doll"
                      ? [...EYE_STYLES.map((each) => ["eyeStyle", each, `${each.name} eyes`]), ...MOUTHS.map((each) => ["mouth", each, each.name])].map(([what, each, name]) => (
                          <button key={what + each.id} type="button" className="pd-tile pd-tile--face" aria-pressed={look[what] === each.id} onClick={() => newFace({ [what]: each.id })}>
                            <FaceThumb look={look} {...{ [what]: each.id }} />
                            <span>{name}</span>
                          </button>
                        ))
                      : tab === "scene"
                        ? BACKDROPS.map((each) => (
                            <button key={each.id} type="button" className="pd-print" aria-pressed={backdrop === each.id} onClick={() => { setSaved((old) => ({ ...START, ...old, backdrop: each.id })); feel("slide"); live.current.push({ hair: 30, skirt: 30 }); }}>
                              <SceneThumb id={each.id} height={low ? 74 : 88} />
                              <span>{each.name}</span>
                            </button>
                          ))
                        : ITEMS.filter((item) => item.slot === drawer).map((item, n) => (
                            <Piece key={item.id} item={item} n={n} on={isWearing(look, item)} home={home.includes(item.id)} c={isWearing(look, item) ? look.outfit[item.slot].c : 0} high={low ? 86 : 104} onTap={toggle} onPull={pull} />
                          ))}
                {drawer && !RAIL.has(drawer) && <TissueRest from={ITEMS.filter((item) => item.slot === drawer).length} high={low ? 86 : 104} />}
              </div>
              <div className="pd-front">
                {tab === "hair" ? (
                  <Dabs label="hair colour" kind="hair" colours={HAIR_COLOURS} value={look.hair?.c ?? 0} onPick={(c) => newHair({ c })} />
                ) : tab === "doll" ? (
                  <div className="pd-both">
                    <Dabs label="skin" kind="skin" colours={SKINS} value={look.skin ?? 0} onPick={(skin) => newFace({ skin })} />
                    <Dabs label="eye colour" kind="eyes" colours={EYE_COLOURS} value={look.eyes ?? 0} onPick={(eyes) => newFace({ eyes })} />
                  </div>
                ) : wornItem ? (
                  <>
                    <Dabs label={`${wornItem.name} colour`} kind="cloth" colours={wornItem.colors} two={wornItem.pattern} value={worn.c} onPick={(c) => { change(wear(look, wornItem, c)); live.current.push({ skirt: 40, hair: 14 }); feel("tap"); }} />
                    <Quiet onClick={() => takeAway(drawer)}>take off</Quiet>
                  </>
                ) : drawer ? (
                  <p className="pd-hint">tap one, or pull it up onto the doll</p>
                ) : (
                  <i className="pd-knobs" aria-hidden="true" />
                )}
              </div>
            </div>
          </Swap>
          {warm && warm !== tab && <div className="pd-warm" aria-hidden="true">{ITEMS.filter((item) => item.slot === warm).slice(0, 6).map((item, n) => <ItemThumb key={item.id} item={item} n={n} c={0} high={low ? 86 : 104} />)}</div>}
          {!saved.look && !past.length && tab === "sets" && <Hand x={62} y={112} />}
        </div>

        <Lookbook
          open={book}
          looks={looks}
          onClose={() => setBook(false)}
          onWear={(entry) => {
            const next = tidyLook(entry.look, LOOK_RULES);
            setBook(false);
            turn(next, () => {
              change(next);
              setSaved((old) => ({ ...START, ...old, backdrop: entry.backdrop ?? old.backdrop }));
              feel("right", 1);
            });
          }}
          onKeep={(entry) => {
            setBook(false);
            setKeeping({ look: tidyLook(entry.look, LOOK_RULES), backdrop: entry.backdrop, name: lookName(tidyLook(entry.look, LOOK_RULES), itemById, SETS), fromBook: true });
          }}
          onRemove={(id) => { setSaved((old) => ({ ...START, ...old, looks: removeLook(old.looks ?? [], id) })); feel("gone"); }}
        />
        <KeepCard
          open={Boolean(keeping)}
          onClose={() => setKeeping(null)}
          title={keeping?.fromBook ? "a look from your lookbook" : "what a look"}
          name={keeping?.name}
          line={keeping?.fromBook ? null : "it’s in your lookbook"}
          make={() => whole(dollDrawn(keeping.look, { backdrop: keeping.backdrop }), WHOLE, 900, 1200)}
          picture={{ file: "paper-doll", title: `paper doll · ${keeping?.name}`, alt: `a paper doll look: ${keeping?.name}` }}
          drawn={keeping && <DollPicture look={keeping.look} backdrop={keeping.backdrop} width={188} label={keeping.name} />}
          gift={{ ...giving, body: () => ({ look: keeping.look, backdrop: keeping.backdrop, text: String(keeping.name ?? "").slice(0, 80) }) }}
          more={<Quiet onClick={() => setKeeping(null)}>back to the wardrobe</Quiet>}
        />
      </div>
    </Frame>
  );
}

// ---------------------------------------------------------------- in the counter
/** One piece in its place; while she wears it (or it's under a finger, or on its way back) only its place is there. */
const Piece = memo(function Piece({ item, n, on, home, c, high, onTap, onPull }) {
  const spot = useRef(null), carried = useRef(null);
  const thing = () => spot.current.querySelector(".pd-thing");
  const drag = useDrag({
    slack: 7,
    start({ x, y, event }) {
      if (on || Math.abs(event.clientX - x) > y - event.clientY) return false;
      carried.current = onPull(item, c, thing());
      if (carried.current) spot.current.dataset.out = "";
      return Boolean(carried.current);
    },
    move: ({ dx, dy }) => carried.current?.to(dx, dy),
    end(at) {
      carried.current?.end(at);
      carried.current = null;
      delete spot.current?.dataset.out;
    },
    tap: () => onTap(item, thing()),
  });
  return (
    <button ref={spot} type="button" className="pd-tile pd-tile--piece" data-wear={item.id} data-home={home || undefined} aria-pressed={on} aria-label={`${item.name}${on ? ", wearing (tap to take off)" : ""}`} onClick={(event) => event.detail === 0 && onTap(item, thing())} {...drag}>
      <ItemThumb item={item} n={n} c={c} high={high} />
      <span>{item.name}</span>
    </button>
  );
}, (a, b) => a.item === b.item && a.on === b.on && a.home === b.home && a.c === b.c && a.onTap === b.onTap);

const SetCard = memo(function SetCard({ set, base, on, tried, high, onWear }) {
  const look = useMemo(() => wearSet(base, set), [base.skin, base.eyes, set]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <button type="button" className="pd-print" aria-pressed={on} onClick={() => onWear(set)} aria-label={`wear the ${set.name} set${tried ? "" : ", new"}`}>
      <Photo look={look} backdrop={set.backdrop} height={high} near />
      <span>{set.name}</span>
      {!tried && <i>new</i>}
    </button>
  );
});

// ---------------------------------------------------------------- the lookbook
function Lookbook({ open, looks, onClose, onWear, onKeep, onRemove }) {
  const [asking, setAsking] = useState(null);
  return (
    <Sheet open={open} title="your lookbook" onClose={onClose}>
      {looks.length === 0 ? (
        <p className="pd-empty">keep a look and it’s pasted in here</p>
      ) : (
        <div className="pd-looks">
          {looks.map((entry) => {
            const look = tidyLook(entry.look, LOOK_RULES);
            const name = lookName(look, itemById, SETS);
            return (
              <div key={entry.id} className="pd-look">
                <button type="button" className="pd-print" onClick={() => onWear(entry)} aria-label={`wear ${name}`}>
                  <Photo look={look} backdrop={entry.backdrop} label={name} width={132} height={176} />
                  <span>{name}</span>
                </button>
                <div className="pd-look__keys">
                  <button type="button" aria-label={`keep ${name} in your gallery`} onClick={() => onKeep(entry)}>
                    <HeartIcon />
                  </button>
                  <button type="button" data-sure={asking === entry.id || undefined} aria-label={asking === entry.id ? "sure? remove it" : "remove this look"} onClick={() => (asking === entry.id ? (onRemove(entry.id), setAsking(null)) : setAsking(entry.id))}>
                    {asking === entry.id ? "sure?" : "×"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Sheet>
  );
}
