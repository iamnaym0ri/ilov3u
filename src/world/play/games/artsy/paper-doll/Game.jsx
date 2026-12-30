import { memo, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Hand, Little, Quiet, Tabs, Tool, Tools } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, fly, hop, land, spring, squash, stillness } from "../../_solo/motion.js";
import { Swap, useDrag, useShow } from "../../_solo/show.jsx";
import { carry } from "../_kit/carry.js";
import { Frame, Sheet } from "../_kit/Frame.jsx";
import { useCalm, useElementSize, usePageVisible, useSavedState } from "../_kit/hooks.js";
import { KeepCard } from "../_kit/Keep.jsx";
import { drawSvg, usePartner } from "../_kit/share.js";
import { newId } from "../_kit/store.js";
import { useGive } from "../../../together/games/_made/useGive.js";
import Doll from "./Doll.jsx";
import { BACKDROPS, DRAWERS, EYE_COLOURS, EYE_STYLES, HAIR, HAIR_COLOURS, ITEMS, MOUTHS, SETS, SKINS, hairById, itemById } from "./wardrobe.jsx";
import { DEFAULT_LOOK, addLook, inSet, isWearing, lookName, pushHistory, removeLook, surprise, takeOff, tidyLook, wear, wearSet } from "./logic.js";
import { BackIcon, BookIcon, CameraIcon, FaceThumb, Finder, HairThumb, HeartIcon, ItemThumb, Photo, RedoIcon, Roller, Scene, SceneThumb, boxOf } from "./Room.jsx";
import { useSwing } from "./swing.js";
import "./paper-doll.css";

// The paper doll in her dressing room: a big wardrobe in drawers, themed sets, her look (hair, eyes, face) and the scene behind her.
// A piece flies out of its drawer onto her (a tap, or pulled up by a finger) and she swings under it; one dragged off her goes back.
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
    <li>tap a piece in a drawer and it flies onto the doll, or pull it up yourself</li>
    <li>drag a piece off the doll to put it back, or tap it to <b>open its drawer</b></li>
    <li>keep a look you like: it goes into your lookbook</li>
  </ul>
);
const TOP = 9; // (px of wall over the sheet)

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
  const [glad, setGlad] = useState(false);
  const rootRef = useRef(null), stageRef = useRef(null), trayRef = useRef(null), dollRef = useRef(null), boxRef = useRef(null), pictureRef = useRef(null);
  const finderRef = useRef(null), flashRef = useRef(null), usRef = useRef(null);
  const calm = useCalm(), visible = usePageVisible();
  const swing = useSwing(dollRef, visible && !calm);
  const show = useShow();
  const { partner } = usePartner();
  const giving = useGive("doll-gift", "outfit", { partner, duo: gift });

  // One window onto the doll's space, for her and for the sheet behind her: her feet always stand on its rug.
  const stage = useElementSize(stageRef);
  const high = Math.max(0, stage.height - TOP), most = Math.max(0, stage.width - 34);
  const k = Math.max(Math.min(high / 400, most / 300), high / 420) || 1;
  const wide = Math.min(most, 390 * k);
  const view = [120 - wide / k / 2, 400 - high / k, wide / k, high / k];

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
    setAway([]);
    air.current = {};
    turn(setFrom === setPast ? -1 : 1);
    setFrom((list) => list.slice(0, -1));
    setTo((list) => [...list, look].slice(-50));
    setSaved((old) => ({ ...START, ...old, look: next }));
    feel("slide");
  }

  // ---------- what's in the air ----------
  /** Where a piece of doll space is on the screen while she stands still. */
  const placeOf = ([x, y, w, h]) => {
    const rect = stageRef.current.getBoundingClientRect();
    return { left: rect.left + (rect.width - wide) / 2 + (x - view[0]) * k, top: rect.top + TOP + (y - view[1]) * k, width: w * k, height: h * k };
  };
  function airborne(place, inside, box) {
    const root = rootRef.current.getBoundingClientRect();
    const node = document.createElement("span");
    node.className = "pd-flying";
    node.setAttribute("aria-hidden", "true");
    node.style.cssText = `left:${place.left - root.left}px;top:${place.top - root.top}px;width:${place.width}px;height:${place.height}px`;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", box.map((v) => v.toFixed(1)).join(" "));
    for (const one of inside) {
      const copy = svg.appendChild(one.cloneNode(true));
      copy.removeAttribute("transform");
      copy.removeAttribute("opacity");
    }
    node.append(svg);
    rootRef.current.append(node);
    return node;
  }
  /** The piece she wears in `slot`, as something that can be taken: { node, item, box }. */
  function lifted(slot) {
    const groups = [...dollRef.current.querySelectorAll(`[data-slot="${slot}"]`)];
    const item = itemById(look.outfit?.[slot]?.id);
    const box = item && groups.length ? boxOf(item.id, groups) : null;
    return box ? { node: airborne(placeOf(box), groups, box), item, box } : null;
  }
  const tileOf = (item) => {
    const thing = trayRef.current.querySelector(`.solo-swap__one:not([data-gone]) [data-wear="${item.id}"] .pd-thing`);
    const rect = thing?.getBoundingClientRect();
    return rect && rect.right > 0 && rect.left < innerWidth ? rect : null;
  };
  /** Back into its drawer, or down behind the edge of the chest when that isn't open. */
  function goHome({ node, item }, at = null) {
    const own = node.getBoundingClientRect(), to = tileOf(item);
    if (at) Object.assign(node.style, { translate: "", rotate: "", scale: "" });
    const chest = trayRef.current.getBoundingClientRect();
    const target = to ?? { x: own.left + own.width / 2 + (own.left > innerWidth / 2 ? 30 : -30), y: chest.top + own.height * 0.45 + 12 };
    if (!to) node.style.zIndex = 1; // (the chest hides it)
    const natural = at ? node.getBoundingClientRect() : own;
    fly(node, own, target, { arc: 34, ms: 330, scale: [own.width / natural.width, to ? to.width / natural.width : (own.width / natural.width) * 0.8], hold: true }).then(() => {
      node.remove();
      if (to) squash(trayRef.current.querySelector(`[data-wear="${item.id}"]`), { hard: 0.7 });
    });
  }
  const air = useRef({}); // (which piece is on its way to a slot: a later one takes its place)
  const show1 = (slot) => setAway((list) => list.filter((each) => each !== slot));
  /** It's on her: she feels it. */
  function arrived(item) {
    show1(item.slot);
    feel("set");
    const upper = ["head", "face"].includes(item.slot), low = ["shoes", "socks"].includes(item.slot);
    const side = Math.random() < 0.5 ? -1 : 1;
    swing.push({ head: side * (upper ? 70 : 30), hair: side * -40, skirt: side * (low ? 20 : 85) });
    if (upper || item.slot === "neck") swing.blink();
    squash(boxRef.current, { hard: low ? 0.22 : 0.36 });
  }
  /** What the new look doesn't have any more flies off her first (it's asked before the look changes). */
  function letGoOf(next) {
    if (stillness()) return;
    for (const [slot, worn] of Object.entries(look.outfit ?? {})) {
      if (next.outfit?.[slot]?.id === worn.id) continue;
      if (away.includes(slot)) {
        air.current[slot] = null;
        continue;
      }
      const piece = lifted(slot);
      if (piece) goHome(piece);
    }
  }
  /** `thing`: its picture in the drawer. */
  function putOn(item, c, thing) {
    const next = wear(look, item, c);
    letGoOf(next);
    change(next);
    feel("lift");
    const box = thing && !stillness() && boxOf(item.id, []);
    if (!box) return void feel("set");
    setAway((list) => [...list, item.slot]);
    const from = thing.getBoundingClientRect(), place = placeOf(box);
    const node = airborne(place, thing.childNodes, box);
    const mine = (air.current[item.slot] = {});
    swing.look(item.slot === "shoes" || item.slot === "socks" ? 0 : from.left < innerWidth / 2 ? -4 : 4);
    fly(node, from, place, { arc: 56, ms: 310, scale: [from.width / place.width, 1], hold: true }).then(() => {
      swing.look(0);
      if (air.current[item.slot] !== mine) return node.remove();
      arrived(item);
      requestAnimationFrame(() => requestAnimationFrame(() => node.remove()));
    });
  }
  function takeAway(slot) {
    const piece = stillness() || away.includes(slot) ? null : lifted(slot);
    air.current[slot] = null;
    show1(slot);
    change((old) => takeOff(old, slot));
    if (piece) goHome(piece);
    swing.push({ head: 26, hair: -50, skirt: -60 });
    feel("gone");
  }
  const toggle = (item, thing) => (isWearing(look, item) ? takeAway(item.slot) : putOn(item, 0, thing));

  /** She turns round like the paper she is, and stands there in the new look. `way`: from which side. */
  function turn(way = 1) {
    if (stillness()) return;
    const old = boxRef.current.cloneNode(true);
    old.removeAttribute("id");
    old.setAttribute("aria-hidden", "true");
    boxRef.current.after(old);
    old.animate([{ scale: "1 1", rotate: "0deg" }, { scale: "0.020 1.015", rotate: `${way * 2}deg` }], { duration: 140, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)", fill: "forwards" }).finished.then(() => old.remove(), () => old.remove());
    spring(boxRef.current, { sx: 0.02, sy: 1.015, rotate: way * -2 }, {}, { kind: "lively", delay: 140 });
    setTimeout(() => swing.push({ head: way * 40, hair: way * 130, skirt: way * -150 }), 190);
  }
  function chooseSet(set) {
    setAway([]);
    air.current = {};
    turn();
    change((old) => wearSet(old, set));
    const tried = [...new Set([...(saved.tried ?? []), set.id])];
    setSaved((old) => ({ ...START, ...old, backdrop: set.backdrop, tried }));
    feel("right", 1);
    const root = rootRef.current.getBoundingClientRect(), at = placeOf([120, 190, 0, 0]);
    burst(rootRef.current, at.left - root.left, at.top - root.top, { count: 9, kinds: ["star", "petal", "heart"], far: 130, up: 0.4, delay: 240 });
  }
  function newHair(patch) {
    change((old) => ({ ...old, hair: { ...old.hair, ...patch } }));
    // A new cut falls down from the crown and swings out.
    if (patch.id) swing.push({ from: { long: 0.55 }, head: 44, hair: -60 });
    else swing.push({ head: 16, hair: 24 });
    feel(patch.id ? "slide" : "tap");
  }
  function newFace(patch) {
    swing.blink();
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
      swing.push({ head: -34 });
      spring(finderRef.current, { scale: 1.14, opacity: 0 }, { opacity: 1 }, { kind: "set", hold: true });
      await rest(330);
      flashRef.current?.animate([{ opacity: 0 }, { opacity: 0.86, offset: 0.16 }, { opacity: 0 }], { duration: 520, easing: "ease-out" });
      swing.blink();
      feel("win");
      setGlad(true);
      usRef.current?.querySelectorAll(".cr").forEach((one, i) => hop(one, { high: 18, delay: i * 90 }));
      await rest(90);
      hop(boxRef.current, { high: 12 });
      swing.push({ hair: 90, skirt: 110 });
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
  const slotAt = (x, y) => document.elementFromPoint(x, y)?.closest?.(".pd-doll [data-slot], .pd-doll [data-hair]") ?? null;
  const taken = useRef(null);
  const offHer = useDrag({
    slack: 6,
    start({ x, y }) {
      const slot = slotAt(x, y)?.dataset.slot;
      const piece = slot && !away.includes(slot) ? lifted(slot) : null;
      if (!piece) return false;
      setAway((list) => [...list, slot]);
      taken.current = { ...piece, slot, hang: carry(piece.node, { lift: 16, scale: 1.05, most: 20 }) };
      swing.push({ head: 24, hair: 40, skirt: 60 });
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
        change((old) => takeOff(old, one.slot));
        show1(one.slot);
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
      const hit = slotAt(x, y);
      if (!hit) return;
      setTab(hit.dataset.slot ?? "hair");
      swing.push({ head: x > innerWidth / 2 ? 34 : -34 });
      swing.blink();
      feel("tap");
    },
  });
  /** Pulled up out of the drawer: answers what carries it. */
  function pull(item, c, thing) {
    const box = boxOf(item.id, []);
    if (!box) return null;
    const from = thing.getBoundingClientRect(), place = placeOf(box);
    const node = airborne(from, thing.childNodes, box);
    const hang = carry(node, { lift: 34, scale: Math.max(1, Math.min(2.6, place.width / from.width)), most: 26 });
    feel("lift");
    return {
      to(dx, dy) {
        hang.to(dx, dy);
        const x = from.left + from.width / 2 + dx;
        swing.look(Math.max(-6, Math.min(6, (x - innerWidth / 2) / 22)));
      },
      end({ x, y, cancelled }) {
        const at = hang.end();
        swing.look(0);
        if (cancelled || !overDoll(x, y - 20)) return void spring(node, at, {}, { kind: "set" }).then(() => (node.remove(), feel("tap", 0, { quiet: true })));
        const next = wear(look, item, c);
        letGoOf(next);
        setAway((list) => [...list, item.slot]);
        change(next);
        const mine = (air.current[item.slot] = {});
        spring(node, at, { x: place.left + place.width / 2 - from.left - from.width / 2, y: place.top + place.height / 2 - from.top - from.height / 2, scale: place.width / from.width }, { kind: "snap", hold: true }).then(() => {
          if (air.current[item.slot] !== mine) return node.remove();
          arrived(item);
          requestAnimationFrame(() => requestAnimationFrame(() => node.remove()));
        });
      },
    };
  }

  // The first moment: she's set down on her place.
  useLayoutEffect(() => {
    if (stage.width) land(boxRef.current, { high: 26, hard: 0.4 });
  }, [Boolean(stage.width)]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => swing.draw()); // (what's redrawn swings on)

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
          <Tool icon="hint" label="surprise" onClick={() => { setAway([]); air.current = {}; turn(); change((old) => surprise(old, ITEMS, HAIR, HAIR_COLOURS.length)); feel("right", 1); }}>
            {stage.width < 390 || back ? null : "surprise"}
          </Tool>
          <Tool main icon={<CameraIcon />} onClick={saveLook}>
            {gift ? "this one" : "keep it"}
          </Tool>
        </Tools>

        <div className="pd-stage" ref={stageRef} {...offHer}>
          {stage.width > 0 && (
            <>
              <Scene id={backdrop} view={view.join(" ")} width={wide} height={high} />
              <Roller width={wide} at={backdrop} />
            </>
          )}
          {setOn && (
            <span className="pd-swing-tag" key={setOn.id}>
              <span>{setOn.name}</span>
            </span>
          )}
          <div className="pd-doll" ref={boxRef} style={page}>
            <Doll look={look} away={away} svgRef={dollRef} className="pd-doll__svg" viewBox={view.join(" ")} label={`your paper doll: ${lookName(look, itemById, SETS)}`} />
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
          <Tabs label="wardrobe" value={tab} tabs={TABS.map(([id, name]) => [id, name, Boolean(look.outfit?.[id])])} onChange={(id) => { setTab(id); feel("slide", 0, { quiet: true }); }} />
          <Swap at={tab} className="pd-drawers">
            <div className="pd-drawer">
              {tab === "sets" ? (
                <div className="pd-row pd-row--photos" role="tabpanel" aria-label="themed sets">
                  {SETS.map((set) => (
                    <SetCard key={set.id} set={set} base={look} on={setOn?.id === set.id} tried={(saved.tried ?? []).includes(set.id)} onWear={chooseSet} />
                  ))}
                </div>
              ) : tab === "hair" ? (
                <div role="tabpanel">
                  <Dabs label="hair colour" colours={HAIR_COLOURS} value={look.hair?.c ?? 0} onPick={(c) => newHair({ c })} />
                  <div className="pd-row" aria-label="hairstyles">
                    {HAIR.map((hair) => (
                      <button key={hair.id} type="button" className="pd-tile" aria-pressed={look.hair?.id === hair.id} aria-label={hair.name} onClick={() => look.hair?.id !== hair.id && newHair({ id: hair.id })}>
                        <HairThumb hair={hair} c={look.hair?.c ?? 0} skin={look.skin} eyes={look.eyes} />
                        <span>{hair.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : tab === "doll" ? (
                <div role="tabpanel">
                  <div className="pd-both">
                    <Dabs label="skin" colours={SKINS} value={look.skin ?? 0} onPick={(skin) => newFace({ skin })} />
                    <Dabs label="eye colour" className="pd-irises" colours={EYE_COLOURS} value={look.eyes ?? 0} onPick={(eyes) => newFace({ eyes })} />
                  </div>
                  <div className="pd-row" aria-label="eyes and mouth">
                    {EYE_STYLES.map((each) => (
                      <button key={each.id} type="button" className="pd-tile" aria-pressed={look.eyeStyle === each.id} onClick={() => newFace({ eyeStyle: each.id })}>
                        <FaceThumb look={look} eyeStyle={each.id} />
                        <span>{each.name} eyes</span>
                      </button>
                    ))}
                    {MOUTHS.map((each) => (
                      <button key={each.id} type="button" className="pd-tile" aria-pressed={look.mouth === each.id} onClick={() => newFace({ mouth: each.id })}>
                        <FaceThumb look={look} mouth={each.id} />
                        <span>{each.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : tab === "scene" ? (
                <div className="pd-row pd-row--photos" role="tabpanel" aria-label="scenes">
                  {BACKDROPS.map((each) => (
                    <button key={each.id} type="button" className="pd-print" aria-pressed={backdrop === each.id} onClick={() => { setSaved((old) => ({ ...START, ...old, backdrop: each.id })); feel("slide"); swing.push({ hair: 30, skirt: 30 }); }}>
                      <SceneThumb id={each.id} />
                      <span>{each.name}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div role="tabpanel">
                  {wornItem ? (
                    <div className="pd-colours">
                      <Dabs label={`${wornItem.name} colour`} colours={wornItem.colors.map(([c, a]) => (wornItem.pattern ? `linear-gradient(135deg, ${c} 50%, ${a} 50%)` : c))} value={worn.c} onPick={(c) => { change((old) => wear(old, wornItem, c)); swing.push({ skirt: 40, hair: 14 }); feel("tap"); }} />
                      <Quiet onClick={() => takeAway(drawer)}>take off</Quiet>
                    </div>
                  ) : (
                    <p className="pd-hint">tap one, or pull it up onto the doll</p>
                  )}
                  <div className="pd-row">
                    {ITEMS.filter((item) => item.slot === drawer).map((item) => (
                      <Piece key={item.id} item={item} on={isWearing(look, item)} c={isWearing(look, item) ? look.outfit[item.slot].c : 0} onTap={toggle} onPull={pull} />
                    ))}
                  </div>
                </div>
              )}
              <i className="pd-front" aria-hidden="true" />
            </div>
          </Swap>
          {!saved.look && !past.length && tab === "sets" && <Hand x={62} y={96} />}
        </div>

        <Lookbook
          open={book}
          looks={looks}
          onClose={() => setBook(false)}
          onWear={(entry) => {
            turn();
            change(tidyLook(entry.look, LOOK_RULES));
            setSaved((old) => ({ ...START, ...old, backdrop: entry.backdrop ?? old.backdrop }));
            setBook(false);
            feel("right", 1);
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
          make={async () => {
            const made = document.createElement("canvas");
            made.width = 900;
            made.height = 1200;
            await drawSvg(made.getContext("2d"), pictureRef.current, 0, 0, 900, 1200);
            return made;
          }}
          picture={{ file: "paper-doll", title: `paper doll · ${keeping?.name}`, alt: `a paper doll look: ${keeping?.name}` }}
          drawn={keeping && <Doll look={keeping.look} backdrop={keeping.backdrop} svgRef={pictureRef} label={keeping.name} />}
          gift={{ ...giving, body: () => ({ look: keeping.look, backdrop: keeping.backdrop, text: String(keeping.name ?? "").slice(0, 80) }) }}
          more={<Quiet onClick={() => setKeeping(null)}>back to the wardrobe</Quiet>}
        />
      </div>
    </Frame>
  );
}

// ---------------------------------------------------------------- in the drawers
function Dabs({ label, colours, value, onPick, className = "" }) {
  return (
    <div className={`mk-dabs ${className}`.trim()} role="radiogroup" aria-label={label}>
      {colours.map((colour, i) => (
        <button key={`${colour}${i}`} type="button" role="radio" aria-checked={value === i} aria-pressed={value === i} aria-label={`${label} ${i + 1}`} className="mk-dab" style={{ "--dab": colour }} onClick={() => onPick(i)} />
      ))}
    </div>
  );
}
/** One piece in its place in the drawer; while she wears it only its place is there. */
const Piece = memo(function Piece({ item, on, c, onTap, onPull }) {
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
    <button ref={spot} type="button" className="pd-tile pd-tile--piece" data-wear={item.id} aria-pressed={on} aria-label={`${item.name}${on ? ", wearing (tap to take off)" : ""}`} onClick={(event) => event.detail === 0 && onTap(item, thing())} {...drag}>
      <ItemThumb item={item} c={c} />
      <span>{item.name}</span>
    </button>
  );
}, (a, b) => a.item === b.item && a.on === b.on && a.c === b.c && a.onTap === b.onTap);

const SetCard = memo(function SetCard({ set, base, on, tried, onWear }) {
  const look = useMemo(() => wearSet(base, set), [base.skin, base.eyes, set]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <button type="button" className="pd-print" aria-pressed={on} onClick={() => onWear(set)} aria-label={`wear the ${set.name} set${tried ? "" : ", new"}`}>
      <Photo look={look} backdrop={set.backdrop} viewBox="20 20 200 200" />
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
                  <Photo look={look} backdrop={entry.backdrop} label={name} />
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
