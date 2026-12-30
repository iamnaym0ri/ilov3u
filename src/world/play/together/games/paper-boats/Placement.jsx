import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { boatCells, fleetProblem, randomFleet } from "../../../../../../shared/duo/paper-boats.js";
import { Icon } from "../../../games/_solo/Solo.jsx";
import { feel } from "../../../games/_solo/feel.js";
import { hold, hop, letGo, nope, spring, stillness, sway } from "../../../games/_solo/motion.js";
import { Pond, Splash, boatBox, coveredBy } from "./Pond.jsx";
import { useGround } from "./ground.js";
import { localStore } from "../../../../../lib/deviceUser.js";

// Folding the boats: both do it at the same time. Press a boat and slide it (it's taken out of the water and hangs
// on your finger; the squares it would land on light up), tap it to turn it, "shuffle" for a new tidy
// fleet, then "ready". The layout lives on this phone until "ready" (kept for this match, so a
// reload doesn't lose it); the server only ever learns the final one.

const DRAG_START_PX = 6;
const DRAFT = "ilov3u-duo:paper-boats:kept:boats";
function loadDraft(id, fleet, size) {
  try {
    const kept = JSON.parse(localStore.getItem(DRAFT) ?? "null");
    const boats = kept?.id === id ? kept.boats : null;
    return boats && !fleetProblem(boats, fleet, size) ? boats : null;
  } catch {
    return null;
  }
}
function saveDraft(id, boats) {
  try {
    if (boats) localStore.setItem(DRAFT, JSON.stringify({ id, boats }));
    else localStore.removeItem(DRAFT);
  } catch {
    // No storage: the layout just won't survive a reload.
  }
}
const RAISE = 15; // (above the finger, so one sees where it will land, px)
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

export default function Placement({ duo, view }) {
  const { size, fleet } = view;
  const matchId = duo.match.id;
  const themName = duo.names[duo.them] ?? "them";
  const [boats, setBoats] = useState(() => loadDraft(matchId, fleet, size) ?? view.mine?.boats ?? randomFleet(Math.random, fleet, size));
  const [drag, setDrag] = useState(null);
  const [oops, setOops] = useState(null);
  const [rings, setRings] = useState([]);
  const root = useRef(null);
  const pond = useRef(null);
  const gesture = useRef(null);
  const { vars, there } = useGround(root, size);
  const theyReady = view.ready[duo.them];
  const nodeOf = (i) => pond.current.querySelector(`.pb-boat[data-i="${i}"]`);

  // A boat that lies somewhere else now goes there from where it was: off the finger, or around.
  const was = useRef(null);
  const from = useRef(null);
  useLayoutEffect(() => {
    const before = was.current;
    was.current = boats;
    const cell = pond.current.offsetWidth / size;
    if (!before || !cell || stillness()) return;
    const middle = (boat, len) => ({ x: ((boat.at % size) + (boat.dir === "v" ? 1 : len) / 2) * cell, y: (Math.floor(boat.at / size) + (boat.dir === "v" ? len : 1) / 2) * cell });
    const many = boats.filter((boat, i) => boat !== before[i]).length > 1;
    boats.forEach((boat, i) => {
      if (boat === before[i]) return;
      const [a, b] = [middle(before[i], fleet[i]), middle(boat, fleet[i])];
      const held = from.current;
      const round = boat.dir === before[i].dir ? 0 : boat.dir === "v" ? -90 : 90;
      const how = many ? { kind: [230, 21], delay: i * 34 } : { kind: "set" };
      const node = nodeOf(i);
      Object.assign(node.style, { translate: "", rotate: "", scale: "" });
      spring(node, { x: a.x - b.x + (held?.x ?? 0), y: a.y - b.y + (held?.y ?? 0), rotate: round || (held?.rotate ?? 0), scale: held ? 1.1 : many ? 1.12 : 1.06 }, {}, how);
      // (The hull swings round; its sail and its face stay upright.)
      if (round) spring(node.querySelector(".pb-boat__top"), { rotate: -round }, {}, how);
    });
    from.current = null;
  }, [boats]); // eslint-disable-line react-hooks/exhaustive-deps
  /** It lies on the water again: a ring, and the others rock. */
  const settled = (i, boat, wait = 110) =>
    setTimeout(
      () => {
        if (!pond.current) return;
        feel("set");
        const id = Date.now();
        const middle = (fleet[i] - 1) / 2;
        setRings((now) => [...now, { id, at: boat.at, dx: boat.dir === "v" ? 0 : middle, dy: boat.dir === "v" ? middle : 0 }]);
        setTimeout(() => setRings((now) => now.filter((one) => one.id !== id)), 900);
        boats.forEach((_, j) => j !== i && sway(nodeOf(j)?.querySelector(".pb-boat__art"), j % 2 ? 2.4 : -2.4, { beat: 620, beats: 2, delay: 60 + j * 30 }));
      },
      stillness() ? 0 : wait,
    );

  useEffect(() => saveDraft(matchId, boats), [matchId, boats]);

  const fits = (candidate, i, list = boats) => {
    const cells = boatCells(candidate, fleet[i], size);
    if (!cells) return false;
    const taken = coveredBy(list, fleet, size, i);
    return cells.every((cell) => !taken.has(cell));
  };
  const cannot = (i) => {
    setOops(i);
    setTimeout(() => setOops((now) => (now === i ? null : now)), 760);
    feel("nope");
  };

  /** Turns boat `i` about the square that was tapped, nudging it back onto the pond if needed. */
  const turn = (i, k) => {
    const boat = boats[i];
    const len = fleet[i];
    const row = Math.floor(boat.at / size);
    const col = boat.at % size;
    const pivotRow = boat.dir === "h" ? row : row + k;
    const pivotCol = boat.dir === "h" ? col + k : col;
    const dir = boat.dir === "h" ? "v" : "h";
    const offsets = [k, ...Array.from({ length: len }, (_, o) => o).filter((o) => o !== k)];
    for (const o of offsets) {
      const r = clamp(dir === "v" ? pivotRow - o : pivotRow, 0, size - (dir === "v" ? len : 1));
      const c = clamp(dir === "h" ? pivotCol - o : pivotCol, 0, size - (dir === "h" ? len : 1));
      const candidate = { at: r * size + c, dir };
      if (fits(candidate, i)) {
        setBoats((now) => now.map((b, j) => (j === i ? candidate : b)));
        settled(i, candidate, 150);
        return;
      }
    }
    letGo(nodeOf(i), { kind: "set" });
    nope(nodeOf(i), { far: 6 });
    cannot(i);
  };

  const onPointerDown = (event) => {
    if (duo.pending || gesture.current) return;
    const element = event.target.closest?.(".pb-boat");
    if (!element || !pond.current) return;
    const i = Number(element.dataset.i);
    const box = pond.current.getBoundingClientRect();
    const cell = box.width / size;
    const boat = boats[i];
    const left = box.left + (boat.at % size) * cell;
    const top = box.top + Math.floor(boat.at / size) * cell;
    gesture.current = { id: event.pointerId, i, x0: event.clientX, y0: event.clientY, offX: event.clientX - left, offY: event.clientY - top, left, top, box, cell, moved: false, at: boat.at, ok: true, lean: 0, dx: 0, dy: 0, past: 0, frame: 0 };
    pond.current.setPointerCapture?.(event.pointerId);
    spring(element, null, { y: -3, scale: 1.05 }, { kind: "snap", hold: true });
  };
  /** It hangs on the finger: high above the water, its bow after the way it goes. */
  const draw = () => {
    const g = gesture.current;
    if (!g?.moved) return;
    g.frame = requestAnimationFrame(draw);
    const speed = g.dx - g.past;
    g.past = g.dx;
    g.lean += (clamp(speed * 1.3, -11, 11) - g.lean) * 0.2;
    g.up = Math.min(1, (g.up ?? 0) + 0.16);
    if (g.node) hold(g.node, { x: g.dx, y: g.dy - RAISE * g.up, rotate: stillness() ? 0 : g.lean, scale: 1.05 + 0.07 * g.up });
  };
  const onPointerMove = (event) => {
    const g = gesture.current;
    if (!g || g.id !== event.pointerId) return;
    [g.dx, g.dy] = [event.clientX - g.x0, event.clientY - g.y0];
    if (!g.moved && Math.hypot(g.dx, g.dy) < DRAG_START_PX) return;
    if (!g.moved) {
      g.moved = true;
      g.past = g.dx;
      g.node = nodeOf(g.i);
      feel("lift");
      draw();
    }
    const boat = boats[g.i];
    const len = fleet[g.i];
    const x = event.clientX - g.box.left - g.offX;
    const y = event.clientY - g.box.top - g.offY;
    const wide = boat.dir === "v" ? 1 : len;
    const tall = boat.dir === "v" ? len : 1;
    const col = clamp(Math.round(x / g.cell), 0, size - wide);
    const row = clamp(Math.round(y / g.cell), 0, size - tall);
    const at = row * size + col;
    if (at === g.at && drag) return;
    if (at !== g.at) feel("tap", 0, { quiet: true });
    g.at = at;
    g.ok = fits({ at, dir: boat.dir }, g.i);
    setDrag({ i: g.i, at, ok: g.ok });
  };
  const letDown = (event) => {
    const g = gesture.current;
    if (!g || g.id !== event.pointerId) return;
    gesture.current = null;
    cancelAnimationFrame(g.frame);
    setDrag(null);
    const boat = boats[g.i];
    const up = event.type === "pointerup";
    if (!g.moved) {
      if (!up) return void letGo(nodeOf(g.i));
      const k = Math.floor((boat.dir === "h" ? g.offX : g.offY) / g.cell);
      return void turn(g.i, clamp(k, 0, fleet[g.i] - 1));
    }
    if (up && g.ok && g.at !== boat.at) {
      const next = { ...boat, at: g.at };
      from.current = { x: g.dx, y: g.dy - RAISE, rotate: g.lean };
      setBoats((now) => now.map((b, j) => (j === g.i ? next : b)));
      return void settled(g.i, next);
    }
    // Home again, the way it came.
    letGo(g.node, { kind: g.ok ? "set" : "soft" });
    if (g.ok) settled(g.i, boat, 180);
    else if (up) cannot(g.i);
  };
  useEffect(() => () => cancelAnimationFrame(gesture.current?.frame), []);

  const shuffle = () => {
    setBoats(randomFleet(Math.random, fleet, size));
    feel("slide");
  };
  const ready = async () => {
    const problem = fleetProblem(boats, fleet, size);
    if (problem) return duo.showError(problem);
    feel("right");
    boats.forEach((_, i) => hop(nodeOf(i), { high: 9, delay: i * 45 }));
    // Both pressing "ready" at once: the second meets a newer board and goes again (outbox.js).
    if (await duo.move({ type: "ready", boats })) saveDraft(matchId, null);
  };

  const shown = boats.map((boat, i) => ({
    boat,
    len: fleet[i],
    i,
    lifted: drag?.i === i,
    invalid: drag?.i === i && !drag.ok,
    face: oops === i || (drag?.i === i && !drag.ok) ? "oops" : drag?.i === i ? "up" : "happy",
  }));
  return (
    <div ref={root} className="pb pb--place" data-ready={there || undefined} style={vars}>
      <header className="pb__head">
        <strong data-owner={duo.me}>drag to move, tap to turn</strong>
      </header>
      <Pond
        ref={pond}
        size={size}
        owner={duo.me}
        boats={shown}
        className="pb__big pb-pond--place"
        label="your pond: drag a boat to move it, tap it to turn it"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={letDown}
        onPointerCancel={letDown}
      >
        {drag && <span className="pb-ghost" data-ok={drag.ok || undefined} style={boatBox({ at: drag.at, dir: boats[drag.i].dir }, fleet[drag.i], size)} aria-hidden="true" />}
        {rings.map((one) => (
          <Splash key={one.id} at={one.at} dx={one.dx} dy={one.dy} size={size} kind="plip" />
        ))}
      </Pond>
      <div className="pb__dock">
        <div className="pb__actions">
          <button type="button" className="duo-button duo-button--soft pb__button" onClick={shuffle} disabled={duo.pending}>
            <Icon name="again" size={20} /> shuffle
          </button>
          <button type="button" className="duo-button pb__button" onClick={ready} disabled={duo.pending}>
            ready
          </button>
        </div>
        <p className="pb__aside" data-on={theyReady || undefined}>
          {theyReady ? `${themName}’s boats are already on the water ♡` : duo.here ? `${themName} is folding boats too…` : `${themName} folds theirs whenever they like ♡`}
        </p>
      </div>
    </div>
  );
}
