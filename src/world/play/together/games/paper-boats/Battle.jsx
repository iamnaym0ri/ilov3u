import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { boatCells } from "../../../../../../shared/duo/paper-boats.js";
import { feel } from "../../../games/_solo/feel.js";
import { hold, spring, squash, stillness, sway } from "../../../games/_solo/motion.js";
import { useDuoSignal } from "../../useDuo.js";
import { reducedMotion, useSeen, wait } from "../_tables/seen.js";
import { justSet, useGround } from "./ground.js";
import { PaperBoat, Pond, Splash, Stone, cellBox } from "./Pond.jsx";
import { bounceOff, throwPebble } from "./water.js";

// Throwing pebbles. Their pond is big on your turn: tap a square to aim (slide to move the ring),
// tap it again or press "throw". The pebble arcs over, then splash, bonk, or a boat goes down with
// bubbles. Then the ponds change places, so you watch their pebble land on yours. Tap the little pond
// in the corner to look at it any time. While you're both here, the ring they're moving shows on
// your pond (a quick live signal; nothing depends on it).

const ARC_MS = 520;
const BONK_MS = 330;

function FleetLine({ fleet, sunk, label, owner }) {
  const down = new Set(sunk.map((boat) => boat.i));
  const left = fleet.length - down.size;
  return (
    <span className="pb-fleet" data-owner={owner} aria-label={`${label}: ${left} of ${fleet.length} boats afloat`}>
      {fleet.map((len, i) => (
        <span key={i} className="pb-fleet__boat" data-down={down.has(i) || undefined} style={{ "--len": len }}>
          <PaperBoat len={len} face={null} />
        </span>
      ))}
    </span>
  );
}

export default function Battle({ duo, view }) {
  const { size, fleet, shots, sunk } = view;
  const { me, them, names } = duo;
  const themName = names[them] ?? "them";
  const matchId = duo.match.id;
  const myShots = shots[me];
  const theirShots = shots[them];
  const done = duo.done;
  const myTurn = duo.active && duo.myTurn;
  const reduced = reducedMotion() || stillness();

  // The finish is called after an animation: always speak to the newest board, not the one from before the throw.
  const duoRef = useRef(duo);
  duoRef.current = duo;
  const root = useRef(null);
  const { ground, vars, there } = useGround(root, size);
  const theirPond = useRef(null);
  const myPond = useRef(null);
  const ring = useRef(null);
  const throwButton = useRef(null);
  const pebble = useRef(null);
  const shadow = useRef(null);
  const flight = useRef(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const seenTheirs = useSeen("paper-boats", matchId, "theirs", Math.max(0, theirShots.length - 1));
  const unseen = theirShots.length > seenTheirs.value;
  // The boats were set just now: a look at one's own pond first, then theirs comes.
  const [first, setFirst] = useState(() => !done && !unseen && !myShots.length && !theirShots.length && justSet(matchId) && !reduced);
  const [focus, setFocusState] = useState(() => (first ? "mine" : done ? "theirs" : unseen ? "mine" : myTurn ? "theirs" : "mine"));
  // Over before it opened and nothing to replay here (their last pebble was already seen): the
  // result needn't wait for anything.
  const unseenAtOpen = useRef(unseen);
  useEffect(() => {
    if (!done || duoRef.current.revealed !== false) return;
    const replaying = unseenAtOpen.current && duoRef.current.result?.winner === them && !duoRef.current.result?.ended;
    if (!replaying) duoRef.current.reveal?.(null);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const focusRef = useRef(focus);
  const setFocus = useCallback((value) => {
    focusRef.current = value;
    setFocusState(value);
  }, []);
  const [aim, setAim] = useState(null);
  // A pebble thrown before the app was closed, still waiting for its splash (request 481 A).
  const waitingAt = duo.waiting?.move?.type === "shoot" ? duo.waiting.move.at : null;
  const [flying, setFlying] = useState(waitingAt);
  const thrownHere = useRef(false);
  useEffect(() => {
    if (waitingAt == null && !thrownHere.current) setFlying(null);
  }, [waitingAt]);
  const [held, setHeld] = useState(() => (unseen ? theirShots.at(-1)?.at ?? null : null));
  const [fx, setFx] = useState([]);
  const [fresh, setFresh] = useState(() => new Set());
  const [toast, setToast] = useState(null);
  const [theirAim, setTheirAim] = useState(null);
  const [said, setSaid] = useState("");
  // Their pebble is on its way, or has just landed: that comes first, my own throw waits for it.
  const [watching, setWatching] = useState(unseen || first);
  const gesture = useRef(null);
  const finished = useRef(false);
  finished.current = done && duo.result?.winner === them && !duo.result?.ended;

  const addFx = useCallback((pond, at, kind, more) => {
    const id = `${pond}-${at}-${kind}-${Date.now()}`;
    setFx((now) => [...now, { id, pond, at, kind, ...more }]);
    setTimeout(() => alive.current && setFx((now) => now.filter((item) => item.id !== id)), kind === "miss" ? 1100 : 1500);
  }, []);
  const toastTimer = useRef(0);
  /** A little word bubble that pops up by the square where the pebble landed (on the big pond). */
  const say = useCallback((text, at, boat = null) => {
    clearTimeout(toastTimer.current);
    // (Over a whole boat, so one sees it go down; under it where there's no room above.)
    let [row, col, tall] = [Math.floor(at / size), at % size, 1];
    if (boat) [row, col, tall] = [Math.floor(boat.at / size), (boat.at % size) + (boat.dir === "v" ? 0 : (boat.len - 1) / 2), boat.dir === "v" ? boat.len : 1];
    const below = row < 1;
    setToast({ text, row: below ? row + tall - 1 : row, col, below, id: Date.now() });
    toastTimer.current = setTimeout(() => alive.current && setToast(null), 1900);
  }, [size]);
  const markFresh = useCallback((key) => {
    setFresh((now) => new Set(now).add(key));
    setTimeout(() => {
      if (!alive.current) return;
      setFresh((now) => {
        const next = new Set(now);
        next.delete(key);
        return next;
      });
    }, 1800);
  }, []);

  // Their pebble arriving (live, or from while this was closed): watch it land on your pond.
  const lastTheirs = theirShots.length;
  useEffect(() => {
    if (!first) return undefined;
    const timer = setTimeout(() => {
      setFirst(false);
      setWatching(false);
      if (duoRef.current.myTurn && focusRef.current === "mine" && !duoRef.current.view.shots[them].length) setFocus("theirs");
    }, 760);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (lastTheirs <= seenTheirs.value) return;
    const shot = theirShots[lastTheirs - 1];
    seenTheirs.mark(lastTheirs);
    setTheirAim(null);
    const where = `row ${Math.floor(shot.at / size) + 1}, column ${(shot.at % size) + 1}`;
    setSaid(`${themName}’s pebble, ${where}: ${shot.sunk != null ? `sank your ${fleet[shot.sunk]}-boat` : shot.hit ? "hit your boat" : "splash"}`);
    setWatching(true);
    duoRef.current.say?.(`${themName} throws…`);
    (async () => {
      setHeld(shot.at);
      if (focusRef.current !== "mine") {
        setFocus("mine");
        await wait(reduced ? 0 : 520);
      } else await wait(reduced ? 0 : 260);
      if (!alive.current) return;
      const kind = shot.sunk != null ? "sunk" : shot.hit ? "hit" : "miss";
      await fall(shot.at, kind);
      if (!alive.current) return;
      setHeld(null);
      if (!finished.current) duoRef.current.say?.(kind === "sunk" ? "oh no, one went under" : kind === "hit" ? "bonk! that was a boat" : "phew, only water ♡");
      struck("mine", shot, kind);
      if (finished.current) say(`${themName} found your last boat`, shot.at);
      if (finished.current) {
        // Their pebble sank my last boat: the result, once it's under; then their pond, with every boat.
        await wait(reduced ? 200 : 1300);
        if (!alive.current) return;
        setWatching(false);
        duoRef.current.say?.(null);
        duoRef.current.reveal?.(centreOf(shot.at));
        await wait(reduced ? 300 : 900);
      } else await wait(reduced ? 900 : 1700);
      if (!alive.current) return;
      setWatching(false);
      duoRef.current.say?.(null);
      if (focusRef.current === "mine") setFocus("theirs");
    })();
  }, [lastTheirs]); // eslint-disable-line react-hooks/exhaustive-deps

  // Live: the ring they're moving around over your pond.
  useDuoSignal(duo, "aim", (at) => setTheirAim(Number.isInteger(at) ? at : null));
  useEffect(() => {
    if (theirAim == null) return undefined;
    const timer = setTimeout(() => setTheirAim(null), 8000);
    return () => clearTimeout(timer);
  }, [theirAim]);
  const lastSignal = useRef(null);
  const signalAim = (at) => {
    if (!duo.here || lastSignal.current === at) return;
    lastSignal.current = at;
    duo.signal("aim", at);
  };

  const spent = (at) => myShots.some((shot) => shot.at === at);
  /** The middle of square `at` on `which` pond, or whichever is big, on screen (where the finish bursts from). */
  const centreOf = (at, which = focusRef.current) => {
    const pond = (which === "mine" ? myPond : theirPond).current?.getBoundingClientRect();
    if (!pond) return null;
    const cell = pond.width / size;
    return { x: pond.left + ((at % size) + 0.5) * cell, y: pond.top + (Math.floor(at / size) + 0.5) * cell };
  };
  const cellAt = (event) => {
    const rect = theirPond.current?.getBoundingClientRect();
    if (!rect) return null;
    const col = Math.floor(((event.clientX - rect.left) / rect.width) * size);
    const row = Math.floor(((event.clientY - rect.top) / rect.height) * size);
    return col >= 0 && col < size && row >= 0 && row < size ? row * size + col : null;
  };

  const throwAt = async (at) => {
    if (!myTurn || flying || duo.pending || at == null) return;
    if (spent(at)) {
      duo.showError("a pebble already landed there");
      feel("nope");
      return;
    }
    setAim(null);
    signalAim(null);
    thrownHere.current = true;
    setFlying(at);
    feel("lift");
    fly(at);
    const [next] = await Promise.all([duo.move({ type: "shoot", at }), wait(reduced ? 0 : ARC_MS)]);
    if (!alive.current) return;
    thrownHere.current = false;
    setFlying(null);
    if (!next) return void land();
    const shot = next.view.shots[me].at(-1);
    if (shot?.at !== at) return void land();
    const kind = shot.sunk != null ? "sunk" : shot.hit ? "hit" : "miss";
    land(kind, at, "theirs");
    struck("theirs", shot, kind);
    const over = next.status === "done";
    if (kind === "sunk" && !over) say("you sank a boat!", at, next.view.sunk?.[them]?.at(-1));
    else if (kind === "hit") say("bonk! a boat", at);
    else if (kind === "miss") say("splash", at);
    if (over) {
      // The last boat goes under, then the frame celebrates from that square.
      duoRef.current.say?.("that was the last one!");
      await wait(reduced ? 200 : 1300);
      if (!alive.current) return;
      duoRef.current.say?.(null);
      duoRef.current.reveal?.(centreOf(at));
      return;
    }
    await wait(reduced ? 900 : 1700);
    if (alive.current && focusRef.current === "theirs") setFocus("mine");
  };

  /** What it does where it lands: the water, the boat, the pond itself. */
  function struck(pond, shot, kind) {
    addFx(pond, shot.at, kind);
    if (kind === "sunk") markFresh(`${pond}-${shot.sunk}`);
    feel(kind === "miss" ? "set" : pond === "mine" ? "gone" : kind === "sunk" ? "right" : "step", 2);
    const node = pond === "mine" ? myPond.current : theirPond.current;
    if (focusRef.current !== pond || stillness()) return;
    squash(node?.querySelector(".pb-pond__water"), { hard: kind === "miss" ? 0.1 : 0.22 });
    node?.querySelectorAll(".pb-boat:not([data-sunk]) .pb-boat__art").forEach((boat, i) => sway(boat, i % 2 ? 3 : -3, { beat: 640, beats: 2, delay: 40 + i * 30 }));
    if (kind === "hit" && pond === "mine") {
      const i = (view.mine?.boats ?? []).findIndex((boat, n) => boatCells(boat, fleet[n], size)?.includes(shot.at));
      sway(node?.querySelector(`.pb-boat[data-i="${i}"] .pb-boat__art`), 9, { beat: 420, beats: 3 });
    }
  }

  /** Their pebble, coming down on my pond from their corner. */
  function fall(at, kind) {
    if (reduced) return null;
    fly(at, "mine");
    return wait(ARC_MS).then(() => alive.current && land(kind, at, "mine"));
  }

  /** The pebble's way: from the throw button to the square, or from their corner to mine. It waits there until the splash arrives. */
  function fly(at, to = "theirs") {
    const corner = root.current?.closest(".duo")?.querySelector('.duo-seat[data-side="them"] .duo-seat__face');
    const start = (to === "mine" ? corner : throwButton.current)?.getBoundingClientRect();
    const [frame, b] = [root.current?.getBoundingClientRect(), centreOf(at, to)];
    flight.current?.stop();
    flight.current = null;
    if (reduced || !pebble.current?.animate || !start || !frame || !b) return;
    const a = { x: start.left + (to === "mine" ? start.width / 2 : 34) - frame.left, y: start.top + start.height / 2 - frame.top };
    const end = { x: b.x - frame.left, y: b.y - frame.top };
    flight.current = { ...throwPebble(pebble.current, shadow.current, a, end, { high: to === "mine" ? 46 : Math.min(150, Math.abs(end.y - a.y) * 0.4 + 60), ms: ARC_MS }), end };
  }
  /** It's down: under the water, or off a boat and into the water beside it. */
  function land(kind, at, pond) {
    const one = flight.current;
    flight.current = null;
    if (!one || !kind || kind === "miss") return one?.stop();
    const way = { dx: at % size > size / 2 ? -0.86 : 0.86, dy: at >= size * (size - 1) ? -0.3 : 0.42 };
    const jump = bounceOff(pebble.current, shadow.current, one.end, ground.big / size, way);
    one.stop();
    flight.current = jump;
    setTimeout(() => {
      jump.stop();
      if (flight.current === jump) flight.current = null;
      if (!alive.current) return;
      addFx(pond, at, "plip", way);
    }, BONK_MS);
    return undefined;
  }

  const onPointerDown = (event) => {
    if (!myTurn || flying || focusRef.current !== "theirs") return;
    const at = cellAt(event);
    if (at == null) return;
    gesture.current = { id: event.pointerId, start: at, wasAimed: aim === at, moved: false };
    theirPond.current?.setPointerCapture?.(event.pointerId);
    if (at !== aim) {
      setAim(at);
      signalAim(at);
      feel("tap");
    }
  };
  const onPointerMove = (event) => {
    const g = gesture.current;
    if (!g || g.id !== event.pointerId) return;
    const at = cellAt(event);
    if (at == null || at === aim) return;
    g.moved = true;
    setAim(at);
    signalAim(at);
    feel("tap", 0, { quiet: true });
  };
  const onPointerUp = (event) => {
    const g = gesture.current;
    if (!g || g.id !== event.pointerId) return;
    gesture.current = null;
    const at = cellAt(event);
    if (g.wasAimed && !g.moved && at === g.start) throwAt(at);
  };

  // What each pond shows.
  // Their whole fleet shows once the finish has been revealed (the frame's moment comes first).
  const showAll = done && duo.revealed !== false;
  const theirBoats = (showAll ? view.fleets?.[them]?.boats ?? [] : []).map((boat, i) => ({ boat, len: fleet[i], i }));
  const sunkTheirs = new Map(sunk[them].map((boat) => [boat.i, boat]));
  const flyingBoat = flying == null ? -1 : [...sunkTheirs.values()].find((boat) => boatCells(boat, boat.len, size).includes(flying))?.i;
  const theirShown = showAll
    ? theirBoats.map((entry) => ({ ...entry, sunk: sunkTheirs.has(entry.i), reveal: !sunkTheirs.has(entry.i) }))
    : [...sunkTheirs.values()].filter((boat) => boat.i !== flyingBoat).map((boat) => ({ boat, len: boat.len, i: boat.i, sunk: true }));
  const theirMarks = myShots.map((shot) => ({ ...shot, fresh: false }));
  /** Which of their sunk boats covers a square (for the square's spoken label). */
  function boatIndexAt(at) {
    for (const boat of sunkTheirs.values()) if (boatCells(boat, boat.len, size)?.includes(at)) return boat.i;
    return -1;
  }
  const sunkMine = new Set(sunk[me].map((boat) => boat.i));
  // The board already holds a pebble whose flight hasn't begun: it stays unseen from the very first frame.
  const inAir = held ?? (theirShots.length > seenTheirs.value ? (theirShots.at(-1)?.at ?? null) : null);
  const heldBoat = inAir == null ? -1 : (view.mine?.boats ?? []).findIndex((boat, i) => boatCells(boat, fleet[i], size)?.includes(inAir));
  const myShown = (view.mine?.boats ?? []).map((boat, i) => ({ boat, len: fleet[i], i, sunk: sunkMine.has(i) && i !== heldBoat }));
  for (const item of fx) if (item.pond === "mine" && item.kind === "hit") for (const entry of myShown) if (boatCells(entry.boat, entry.len, size)?.includes(item.at)) entry.face = "oops";
  for (const entry of theirShown) if (fresh.has(`theirs-${entry.i}`)) entry.hop = "sink";
  for (const entry of myShown) if (fresh.has(`mine-${entry.i}`)) entry.hop = "sink";

  // (Nobody learns from the little row above that one went down before the pebble is there.)
  const gone = { [them]: sunk[them].filter((boat) => boat.i !== flyingBoat), [me]: sunk[me].filter((boat) => boat.i !== heldBoat) };
  const slot = (pond) => (focus === pond ? "big" : "mini");
  // The two ponds change places: the near one goes back into its corner, the other comes out of it and lies nearer.
  const lay = useRef(null);
  useLayoutEffect(() => {
    if (!there) return;
    const corner = { x: ground.mini / 2 - ground.big / 2, y: ground.dockTop + ground.mini / 2 - ground.top - ground.big / 2, scale: ground.mini / ground.big };
    const before = lay.current;
    lay.current = focus;
    for (const [name, node] of [["theirs", theirPond.current], ["mine", myPond.current]]) {
      const to = focus === name ? {} : corner;
      if (stillness() || (!before && !(first && name === "theirs"))) hold(node, to);
      else if (!before) spring(node, { ...corner, scale: corner.scale * 0.4, opacity: 0 }, to, { kind: "lively", delay: 240, hold: true });
      else if (before !== focus) spring(node, null, to, focus === name ? { kind: [230, 23], delay: 60, hold: true } : { kind: [330, 34], hold: true });
      else hold(node, to);
    }
  }, [focus, there, ground.big, ground.top, ground.mini, ground.dockTop]); // eslint-disable-line react-hooks/exhaustive-deps
  // The ring glides from square to square.
  const aimed = useRef(null);
  useLayoutEffect(() => {
    const before = aimed.current;
    aimed.current = aim;
    if (aim == null || !ring.current) return;
    const cell = ground.big / size;
    if (before == null) spring(ring.current, { scale: 1.9, opacity: 0 }, {}, { kind: "set" });
    else if (before !== aim) spring(ring.current, { x: ((before % size) - (aim % size)) * cell, y: (Math.floor(before / size) - Math.floor(aim / size)) * cell }, {}, { kind: "snap" });
  }, [aim]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggle = () => {
    setFocus(focusRef.current === "theirs" ? "mine" : "theirs");
    feel("slide");
  };
  const miniLabel = focus === "theirs" ? "your pond" : `${themName}’s pond`;
  const myLeft = fleet.length - gone[me].length;
  const theirLeft = fleet.length - sunk[them].length;
  const aimSpent = aim != null && spent(aim);

  let act;
  if (done && duo.revealed === false) {
    act = <p className="pb__note" aria-hidden="true" />;
  } else if (done) {
    const won = duo.result?.winner === me;
    const resigned = duo.result?.ended === "resigned";
    // "Stayed dry" only when no pebble touched them at all; hit but afloat is "none sank".
    const mineHit = theirShots.some((shot) => shot.hit);
    const theirsHit = myShots.some((shot) => shot.hit);
    const mineLine = sunk[me].length ? `${themName} sank ${sunk[me].length} of yours` : mineHit ? "and none of yours sank ♡" : "and yours stayed dry ♡";
    const theirsLine = theirsHit ? `none of ${themName}’s boats sank` : `${themName}’s boats stayed dry`;
    act = (
      <p className="pb__note" data-tone={won ? "won" : "lost"}>
        {won && !resigned ? (
          <>
            <strong>every boat found</strong>
            <span>{mineLine}</span>
          </>
        ) : (
          <>
            <strong>{fleet.length - theirLeft ? `you sank ${fleet.length - theirLeft} of ${fleet.length}` : resigned ? "every boat, shown" : theirsLine}</strong>
            <span>{won ? "here’s where every boat was ♡" : fleet.length - theirLeft ? "here’s where the rest were ♡" : "here’s where they were ♡"}</span>
          </>
        )}
      </p>
    );
  } else if (myTurn && focus === "theirs") {
    act = (
      <div className="pb__throw">
        <button ref={throwButton} type="button" className="duo-button duo-button--big" disabled={aim == null || aimSpent || flying != null || duo.pending} onClick={() => throwAt(aim)}>
          <span className="pb__stone" data-gone={flying != null || undefined}>
            <Stone />
          </span>
          throw
        </button>
        <span className="pb__hint">{aimSpent ? "a pebble already landed there" : aim == null ? "tap a square to aim" : "tap it again, or throw"}</span>
      </div>
    );
  } else if (myTurn && watching) {
    act = <p className="pb__note" />;
  } else if (myTurn) {
    act = (
      <div className="pb__throw">
        <button ref={throwButton} type="button" className="duo-button duo-button--big" onClick={() => setFocus("theirs")}>
          to their pond
        </button>
      </div>
    );
  } else {
    act = (
      <p className="pb__note">
        <strong>{flying != null ? "splash…" : `${myLeft} of ${fleet.length} afloat`}</strong>
        <span>{flying != null ? " " : focus === "mine" ? "tap the little pond to peek ♡" : "your pond is in the corner ♡"}</span>
      </p>
    );
  }

  return (
    <div ref={root} className="pb pb--battle" data-focus={focus} data-ready={there || undefined} style={vars}>
      <header className="pb__head pb__head--battle">
        <strong key={focus} data-owner={focus === "theirs" ? them : me}>
          {focus === "theirs" ? `${themName}’s pond` : "your pond"}
        </strong>
        {focus === "theirs" ? <FleetLine fleet={fleet} sunk={gone[them]} owner={them} label={`${themName}’s boats`} /> : <FleetLine fleet={fleet} sunk={gone[me]} owner={me} label="your boats" />}
      </header>

      <Pond
        ref={theirPond}
        size={size}
        owner={them}
        boats={theirShown}
        shots={theirMarks}
        hide={flying != null ? new Set([flying]) : null}
        className="pb-pond--theirs"
        cross={aim != null && focus === "theirs" && !aimSpent ? aim : null}
        data-slot={slot("theirs")}
        data-aiming={(myTurn && focus === "theirs") || undefined}
        label={`${themName}’s pond: ${theirLeft} boats afloat`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (gesture.current = null)}
      >
        {aim != null && focus === "theirs" && <span ref={ring} className="pb-aim" data-spent={aimSpent || undefined} data-owner={me} style={cellBox(aim, size)} aria-hidden="true" />}
        {/* VoiceOver and keyboards: one button per square (fingers use the pond itself). */}
        {focus === "theirs" && (
          <div className="pb-cells" style={{ "--n": size }}>
            {Array.from({ length: size * size }, (_, at) => {
              const shot = myShots.find((s) => s.at === at);
              const state = shot ? (shot.sunk != null || sunkTheirs.has(boatIndexAt(at)) ? "sunk boat" : shot.hit ? "hit" : "splash") : "water";
              return (
                <button
                  key={at}
                  type="button"
                  className="pb-cell"
                  tabIndex={myTurn && !shot ? 0 : -1}
                  aria-label={`row ${Math.floor(at / size) + 1}, column ${(at % size) + 1}, ${state}`}
                  aria-disabled={!myTurn || Boolean(shot) || undefined}
                  onClick={() => myTurn && !shot && throwAt(at)}
                />
              );
            })}
          </div>
        )}
        {fx.filter((item) => item.pond === "theirs").map((item) => (
          <Splash key={item.id} at={item.at} dx={item.dx} dy={item.dy} size={size} kind={item.kind} />
        ))}
      </Pond>

      <Pond
        ref={myPond}
        size={size}
        owner={me}
        boats={myShown}
        shots={theirShots}
        hide={inAir != null ? new Set([inAir]) : null}
        className="pb-pond--mine"
        data-slot={slot("mine")}
        label={`your pond: ${myLeft} boats afloat`}
      >
        {theirAim != null && <span className="pb-aim pb-aim--theirs" data-owner={them} style={cellBox(theirAim, size)} aria-hidden="true" />}
        {fx.filter((item) => item.pond === "mine").map((item) => (
          <Splash key={item.id} at={item.at} dx={item.dx} dy={item.dy} size={size} kind={item.kind} />
        ))}
      </Pond>

      <button
        type="button"
        className="pb__mini-hit"
        onClick={toggle}
        aria-label={`show ${miniLabel}`}
      >
        <span className="pb__mini-label">{miniLabel}</span>
      </button>

      <div className="pb__act">
        {act}
      </div>

      {toast && (
        <span
          key={toast.id}
          className="pb-toast"
          data-below={toast.below || undefined}
          style={{ "--col": toast.col, "--row": toast.row }}
          role="status"
        >
          {toast.text}
        </span>
      )}
      <span ref={shadow} className="pb-pebble pb-pebble--shadow" aria-hidden="true" />
      <span ref={pebble} className="pb-pebble" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path className="pb-stone__a" d="M2 13C2 6 6.500 2 13 2s9 4.500 9 10-4 10-10.500 10S2 19 2 13Z" />
          <path className="pb-stone__b" d="M7 9.500c1.200-2.500 3-3.800 5.500-4" />
        </svg>
      </span>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </div>
  );
}
