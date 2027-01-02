// The pet inside a card or a sheet: the same life as on the page (live/life.js) on a small ground of its own. Only ever one of
// them is alive: a sheet covers the page, and the one on the page rests while it does.
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { haptic } from "../../lib/native.js";
import { still } from "../../shared/edit/motion.js";
import { collarOf, tagText } from "../../lib/pet.js";
import { shine } from "./glint.js";
import { heartUp } from "./hearts.js";
import { breedOf } from "./body/breeds.js";
import { atBed } from "./home/atBed.js";
import { meets, movesIn, showsIt } from "./home/shows.js";
import { drawStill } from "./body/still.js";
import { leaving, setOut } from "./live/leaving.js";
import { Life } from "./live/life.js";
import { View } from "./live/View.js";

/**
 * `enter`: "in" it walks in from the side, "leaves" it packs its bag and goes (`onLeft`), "basket" it lies in its basket, else it's simply there. `label`: what VoiceOver says of
 * it; without `onTap` it's only looked at. `foot`: the ground, px over the lower edge. `bed`: { kind, name, mess } which one it lies in
 * (home/beds.js), `bedX`: where that stands. `quiet`: part of something that is one button itself: no finger reaches it.
 * `film`: a small moving picture it plays again and again (home/films.js) while most of it can be seen; `props`: what the picture moves. `met`:
 * it's one of a row that waits to be met (AdoptSheet.jsx); once it's the one in front it gets up and says hello.
 */
const PetStage = forwardRef(function PetStage({ breed, name, collar, how = null, tall = 150, scale = 1, foot = 16, enter = null, label, onTap, onStroke, onAte, onLeft, bed = null, bedX = null, quiet = false, film = null, props = null, met = null, className = "" }, ref) {
  const box = useRef(null);
  const [back, front, canvas, hit] = [useRef(null), useRef(null), useRef(null), useRef(null)];
  const kept = useRef(null);
  const says = useRef({});
  says.current = { onTap, onStroke, onAte, onLeft };
  useImperativeHandle(ref, () => ({ life: () => kept.current?.life, paint: () => kept.current?.view.paint() }), []);

  useEffect(() => {
    const width = box.current.clientWidth || 340;
    const room = { width, height: tall, floor: tall - foot, top: 0, edge: tall, within: [56 * scale, width - 56 * scale], shut: false, ledge: null };
    const left = Math.random() < 0.5;
    const life = new Life(breedOf(breed), {
      scale, calmly: still(), x: width / 2,
      say: (what, more) => {
        if (what === "landed" || what === "sat") haptic("light");
        if (what === "purr" || what === "tick") haptic("selection");
        if (what === "heart") (heartUp(box.current, more), haptic("selection"));
        if (what === "stroked" && more.long > 0.8) says.current.onStroke?.();
        if (what === "packed" || what === "tied") haptic(what === "tied" ? "medium" : "light");
        if (what === "print") print(more.x);
        if (what === "left") says.current.onLeft?.();
        if (what === "ate") says.current.onAte?.(more.kind);
      },
    });
    const print = (x) => {
      const one = document.createElement("i");
      one.className = "pt-print";
      one.style.cssText = `left:${x}px;top:${room.floor}px`;
      back.current?.append(one);
    };
    life.room = room;
    life.y = room.floor;
    life.nook = enter === "basket";
    if (bed) life.home = { bed: bed.kind, name: bed.name, mess: bed.mess };
    if (enter === "in" && !still()) {
      life.x = left ? -70 : width + 70;
      life.run("come", Life.back(life, left, width / 2));
    } else if (enter === "leaves") {
      setOut(life);
      life.run("leaving", leaving(life));
    } else if (enter === "basket") {
      life.x = bedX ?? width / 2;
      life.toys.basket = { x: life.x, size: 1, want: 1 };
      // (Here it stays in its bed, however it is: home/atBed.js.)
      life.next = () => life.run("idle", atBed(life));
      life.next();
    }
    if (film) {
      film.start(life);
      // (Calm, or played again and again.)
      life.next = () => (life.calmly ? life.run("film", (function* () { film.calm(life, props.current); while (true) yield 60000; })()) : life.run("film", film.play(life, props.current)));
      life.next();
    }
    const view = new View({ life, back: back.current, front: front.current, canvas: canvas.current, hit: hit.current, look: { collar: collarOf(collar), tag: tagText(name), font: getComputedStyle(document.body).fontFamily } });
    if (how) life.setHow({ ...how, settled: true });
    kept.current = { life, view };
    if (import.meta.env.DEV) window.petStageLab = { life, view };
    // Off the screen, or the app in the background: it rests.
    const seen = new IntersectionObserver(([one]) => view.ticker.block("away", !one.isIntersecting), { threshold: film || met !== null ? 0.6 : 0 });
    seen.observe(box.current);
    const hidden = () => view.ticker.block("hidden", document.hidden);
    document.addEventListener("visibilitychange", hidden);
    view.paint();
    return () => {
      seen.disconnect();
      document.removeEventListener("visibilitychange", hidden);
      view.stop();
      kept.current = null;
    };
  }, [breed, tall, scale, foot]); // eslint-disable-line react-hooks/exhaustive-deps
  const first = useRef(true);
  useEffect(() => {
    if (how && !first.current) kept.current?.life.setHow({ ...how, settled: false });
    first.current = false;
  }, [how]);
  const shines = Boolean(how?.shines && enter !== "leaves");
  useEffect(() => (shines ? shine(() => kept.current?.life, () => box.current) : undefined), [shines]);
  const worn = useRef(collar);
  useEffect(() => {
    const { life, view } = kept.current ?? {};
    if (!view) return;
    view.look = { ...view.look, collar: collarOf(collar), tag: tagText(name) };
    // (Something new on: it shows it.)
    if (worn.current !== collar && enter !== "basket" && enter !== "leaves" && !["eat", "come"].includes(life.job)) life.run("shows", showsIt(life)), view.wake();
    worn.current = collar;
    view.paint();
  }, [collar, name]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const { life, view } = kept.current ?? {};
    if (!life || !bed) return;
    const swap = () => {
      life.home = { bed: bed.kind, name: bed.name, mess: bed.mess };
      view.paint();
    };
    // (Another one: it has to be tried at once.)
    if (life.home?.bed !== bed.kind && life.lift) life.run("shows", movesIn(life, swap)), view.wake();
    else swap();
  }, [bed?.kind, bed?.name, bed?.mess]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const { life, view } = kept.current ?? {};
    if (met && life && life.job !== "come") life.run("shows", meets(life)), view.wake();
  }, [met]);

  const from = useRef(null);
  const at = (event) => {
    const r = box.current.getBoundingClientRect();
    return [event.clientX - r.left, event.clientY - r.top];
  };
  /** Beside it, on its ground: it looks there at once, and comes when that was a tap. */
  const beside = (event) => {
    const { life, view } = kept.current ?? {};
    if (!life || hit.current.contains(event.target) || enter === "leaves") return;
    const [x, y] = at(event);
    if (event.type === "pointerdown") return void (life.sees(x, y, true), view.wake());
    if (enter !== "basket" && !life.low && !life.calmly && life.job !== "eat") life.come(x);
  };
  if (quiet)
    return (
      <span ref={box} className={`pt-stage pt-stage--quiet ${className}`.trim()} style={{ height: tall }} aria-hidden="true">
        <span ref={back} className="pt-toys" />
        <canvas ref={canvas} className="pt-body" />
        <span ref={front} className="pt-toys" />
        <i ref={hit} hidden />
      </span>
    );
  return (
    <div ref={box} className={`pt-stage ${className}`.trim()} style={{ height: tall }} data-sheet-no-drag="" onPointerDown={beside} onClick={beside}>
      <div ref={back} className="pt-toys" aria-hidden="true" />
      <canvas ref={canvas} className="pt-body" aria-hidden="true" />
      <div ref={front} className="pt-toys" aria-hidden="true" />
      <button
        ref={hit}
        type="button"
        className="pt-hit"
        style={{ width: 88 * scale, height: 84 * scale, marginLeft: 32 - 44 * scale, marginTop: 62 - 84 * scale }}
        aria-label={label}
        tabIndex={label ? 0 : -1}
        aria-hidden={label ? undefined : true}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture?.(event.pointerId);
          from.current = { at: [event.clientX, event.clientY], moved: false };
          const { life, view } = kept.current ?? {};
          if (!life) return;
          life.touch(...at(event));
          view.wake();
          haptic("selection");
        }}
        onPointerMove={(event) => {
          const f = from.current;
          if (!f || (!f.moved && Math.hypot(event.clientX - f.at[0], event.clientY - f.at[1]) < 4)) return;
          f.moved = true;
          kept.current?.life.stroke(...at(event));
        }}
        onPointerUp={() => {
          kept.current?.life.untouch();
          from.current = from.current?.moved ? { done: performance.now() } : null;
        }}
        onPointerCancel={() => {
          kept.current?.life.untouch();
          from.current = null;
        }}
        onClick={() => {
          if (from.current?.done && performance.now() - from.current.done < 400) return;
          haptic("light");
          kept.current?.life.tapped();
          says.current.onTap?.();
        }}
      />
    </div>
  );
});
export default PetStage;

/** A picture of it, drawn once: for a tile, a row, a card that rests. */
export function PetPicture({ breed, pose = "sit", width = 96, tall = 84, scale = 0.8, turn = 1, collar = "ruby", tag = "", className = "" }) {
  const canvas = useRef(null);
  useEffect(() => {
    drawStill(canvas.current, { breed, pose, width, tall, scale, turn, collar: collarOf(collar), tag });
  }, [breed, pose, width, tall, scale, turn, collar, tag]);
  return <canvas ref={canvas} className={`pt-pic ${className}`.trim()} style={{ width, height: tall }} aria-hidden="true" />;
}
