import { useEffect, useRef, useState } from "react";
import { boatCells, fleetProblem, randomFleet } from "../../../../../../shared/duo/paper-boats.js";
import { haptic } from "../../../../../lib/native.js";
import { Pond, boatBox, coveredBy } from "./Pond.jsx";
import { sessionStore } from "../../../../../lib/deviceUser.js";

// Folding the boats: both do it at the same time. Press a boat and slide it (it lifts and follows
// your finger; the squares it would land on light up), tap it to turn it, "shuffle" for a new tidy
// fleet, then "ready". The layout lives on this phone until "ready" (kept for this match, so a
// reload doesn't lose it); the server only ever learns the final one.

const DRAG_START_PX = 6;
const draftKey = (id) => `pb-draft:${id}`;
function loadDraft(id, fleet, size) {
  try {
    const boats = JSON.parse(sessionStore.getItem(draftKey(id)) ?? "null");
    return boats && !fleetProblem(boats, fleet, size) ? boats : null;
  } catch {
    return null;
  }
}
function saveDraft(id, boats) {
  try {
    if (boats) sessionStore.setItem(draftKey(id), JSON.stringify(boats));
    else sessionStore.removeItem(draftKey(id));
  } catch {
    // No storage: the layout just won't survive a reload.
  }
}
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

export default function Placement({ duo, view }) {
  const { size, fleet } = view;
  const matchId = duo.match.id;
  const themName = duo.names[duo.them] ?? "them";
  const [boats, setBoats] = useState(() => loadDraft(matchId, fleet, size) ?? view.mine?.boats ?? randomFleet(Math.random, fleet, size));
  const [drag, setDrag] = useState(null);
  const [wobble, setWobble] = useState(null);
  const [hop, setHop] = useState(0);
  const pond = useRef(null);
  const gesture = useRef(null);
  const duoRef = useRef(duo);
  duoRef.current = duo;
  const theyReady = view.ready[duo.them];

  useEffect(() => saveDraft(matchId, boats), [matchId, boats]);

  const fits = (candidate, i, list = boats) => {
    const cells = boatCells(candidate, fleet[i], size);
    if (!cells) return false;
    const taken = coveredBy(list, fleet, size, i);
    return cells.every((cell) => !taken.has(cell));
  };
  const shake = (i) => {
    setWobble(null);
    requestAnimationFrame(() => setWobble(i));
    haptic("warning");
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
        haptic("light");
        return;
      }
    }
    shake(i);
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
    gesture.current = { id: event.pointerId, i, x0: event.clientX, y0: event.clientY, offX: event.clientX - left, offY: event.clientY - top, box, cell, moved: false, at: boat.at };
    pond.current.setPointerCapture?.(event.pointerId);
  };
  const onPointerMove = (event) => {
    const g = gesture.current;
    if (!g || g.id !== event.pointerId) return;
    if (!g.moved && Math.hypot(event.clientX - g.x0, event.clientY - g.y0) < DRAG_START_PX) return;
    if (!g.moved) {
      g.moved = true;
      haptic("light");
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
    if (at !== g.at) {
      g.at = at;
      haptic("light");
    }
    setDrag({ i: g.i, x, y, at, ok: fits({ at, dir: boat.dir }, g.i) });
  };
  const onPointerUp = (event) => {
    const g = gesture.current;
    if (!g || g.id !== event.pointerId) return;
    gesture.current = null;
    if (!g.moved) {
      const boat = boats[g.i];
      const k = Math.floor((boat.dir === "h" ? g.offX : g.offY) / g.cell);
      turn(g.i, clamp(k, 0, fleet[g.i] - 1));
      return;
    }
    const placed = drag && drag.i === g.i ? drag : null;
    setDrag(null);
    if (placed?.ok) {
      setBoats((now) => now.map((b, j) => (j === g.i ? { ...b, at: placed.at } : b)));
      haptic("light");
    } else shake(g.i);
  };
  const onPointerCancel = () => {
    gesture.current = null;
    setDrag(null);
  };

  const shuffle = () => {
    setBoats(randomFleet(Math.random, fleet, size));
    setHop((n) => n + 1);
    haptic("medium");
  };
  const ready = async () => {
    const problem = fleetProblem(boats, fleet, size);
    if (problem) return duo.showError(problem);
    // Both pressing "ready" at once: the second meets a newer board (a 409 brings it back) and tries
    // once more. A slow try that timed out may have landed: then the board isn't replaced yet (the
    // frame is fetching it), so no second try and no "the board changed" for nothing.
    const move = { type: "ready", boats };
    const before = duoRef.current.match;
    let next = await duo.move(move, { quiet: true });
    if (!next) {
      await new Promise((resolve) => requestAnimationFrame(() => resolve()));
      const now = duoRef.current;
      const fresh = now.match && now.match !== before;
      if (fresh && !now.view?.ready?.[now.me]) next = await duo.move(move);
    }
    if (next) {
      saveDraft(matchId, null);
      haptic("success");
    }
  };

  const shown = boats.map((boat, i) => ({
    boat,
    len: fleet[i],
    i,
    lifted: drag?.i === i,
    float: drag?.i === i ? { x: drag.x, y: drag.y } : null,
    invalid: drag?.i === i && !drag.ok,
    hop: hop > 0 ? (hop % 2 ? "a" : "b") : null,
    wobble: wobble === i,
    face: wobble === i || (drag?.i === i && !drag.ok) ? "oops" : "happy",
  }));
  return (
    <div className="pb pb--place">
      <header className="pb__head">
        <span>drag a boat to move it · tap it to turn</span>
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
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onAnimationEnd={(event) => event.animationName === "pb-wobble" && setWobble(null)}
      >
        {drag && <span className="pb-ghost" data-ok={drag.ok || undefined} style={boatBox({ at: drag.at, dir: boats[drag.i].dir }, fleet[drag.i], size)} aria-hidden="true" />}
      </Pond>
      <div className="pb__actions">
        <button type="button" className="duo-button duo-button--soft pb__button" onClick={shuffle} disabled={duo.pending}>
          shuffle ↻
        </button>
        <button type="button" className="duo-button pb__button pb__button--go" onClick={ready} disabled={duo.pending}>
          ready ♡
        </button>
      </div>
      <p className="pb__aside" data-on={theyReady || undefined}>
        {theyReady ? `${themName}’s boats are already on the water ♡` : `${themName} is folding boats too…`}
      </p>
    </div>
  );
}
