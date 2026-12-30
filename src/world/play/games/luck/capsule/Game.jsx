import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Card, Go, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, fly, hold, hop, letGo, nope, spring, squash, stillness, stop, way } from "../../_solo/motion.js";
import { Roll, useDrag, useShow } from "../../_solo/show.jsx";
import { LuckGame, untilTomorrow } from "../_kit/parts.jsx";
import { useLuck, useLuckAction, usePageVisible, useReducedMotion, useStageSize } from "../_kit/hooks.js";
import { play } from "../_kit/sound.js";
import { newRequestId } from "../_kit/random.js";
import { AnySticker } from "../stickers.jsx";
import { CharmArt, CharmShadow } from "./charms.jsx";
import { Ball, Capsule, CrankBar, CrankHint, CrankPlate, Flap, MACHINE, MachineBack, MachineFront, NapSign, Peg, Rays, Wall } from "./art.jsx";
import { useDome } from "./useDome.js";
import "./capsule.css";
import { localStore } from "../../../../../lib/deviceUser.js";

// The capsule machine, in the corner of a shop. Its crank is heavy: it hangs a little behind the finger, sticks at every notch and
// gives with a click, and every click sweeps the capsules round. A full turn, and one falls down the throat, knocks its way through
// the machine and rolls out of the chute. It's pulled open (or tapped); the charm hangs there on a thread, then goes into the book.

const TAU = Math.PI * 2;
const NOTCH = TAU / 12;
const TRAY_KEY = "ilov3u:luck-capsule-tray";
const STEPS = ["turn the crank all the way round, or just tap it.", "pull your capsule open: a charm for your book, sometimes a sticker.", "three capsules a day. a golden lantern can bring one more."];
const RARITY_LABEL = { everyday: "everyday charm", rare: "rare charm", sparkle: "sparkle charm" };

const readTray = () => {
  try {
    return localStore.getItem(TRAY_KEY);
  } catch {
    return null;
  }
};
const writeTray = (value) => {
  try {
    if (value) localStore.setItem(TRAY_KEY, value);
    else localStore.removeItem(TRAY_KEY);
  } catch {
    // The tray simply won't survive a reload.
  }
};
const wrap = (angle) => ((((angle + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
/** Where the crank lets itself be turned to: it sticks at a notch, then gives. */
const notched = (angle) => {
  const k = Math.floor(angle / NOTCH);
  const t = angle / NOTCH - k;
  return (k + t * t * (1.9 - 0.9 * t)) * NOTCH;
};
/** A place in the machine's own space. */
const place = (x, y) => ({ left: `calc(var(--bo-s) * ${x})`, top: `calc(var(--bo-s) * ${y - MACHINE.top})` });

function Turns({ capsule }) {
  if (!capsule) return <small>one moment…</small>;
  const total = capsule.perDay + capsule.bonus;
  return (
    <span className="bo-cap-turns" aria-label={`${capsule.left} ${capsule.left === 1 ? "turn" : "turns"} left today`}>
      <span aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <i key={i} data-used={i >= capsule.left || undefined} data-bonus={i >= capsule.perDay || undefined} />
        ))}
      </span>
      <small aria-hidden="true">{capsule.left ? `${capsule.left} left today` : "all turned out for today"}</small>
    </span>
  );
}

function CharmBook({ open, onClose, capsule, found }) {
  const catalogue = capsule?.catalogue ?? [];
  const charms = capsule?.charms ?? {};
  return (
    <Card open={open} onClose={onClose} title={`your charms, ${found} of ${catalogue.length}`} className="bo-cap-book">
      <div className="bo-cap-book__pages">
        {["everyday", "rare", "sparkle"].map((rarity) => (
          <section key={rarity}>
            <h3>{rarity}</h3>
            <ul>
              {catalogue.filter((charm) => charm.rarity === rarity).map((charm) => {
                const count = charms[charm.id] ?? 0;
                return (
                  <li key={charm.id} data-found={count > 0 || undefined}>
                    {count ? <CharmArt id={charm.id} size={62} /> : <CharmShadow size={62} />}
                    <b>{count ? charm.name : "not yet"}</b>
                    {count > 1 && <small>×{count}</small>}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {capsule?.stickers > 0 && <p className="solo-end__line">and {capsule.stickers} {capsule.stickers === 1 ? "sticker" : "stickers"} for your sticker collection</p>}
        {found === catalogue.length && catalogue.length > 0 && <p className="solo-end__line">every single charm. the machine is very impressed.</p>}
      </div>
      <Go onClick={onClose}>close</Go>
    </Card>
  );
}

export default function CapsuleGame({ onSticker }) {
  const luck = useLuck();
  const pullAction = useLuckAction("capsule");
  const capsule = luck.data?.capsule;
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const show = useShow();

  const root = useRef(null);
  const areaRef = useRef(null);
  const machine = useRef(null);
  const turning = useRef(null);
  const out = useRef(null);
  const hang = useRef(null);
  const prize = useRef(null);
  const me = useRef(null);
  const them = useRef(null);
  const area = useStageSize(areaRef);
  const scale = Math.max(0.1, Math.min((area.width - 22) / MACHINE.width, (area.height - 28) / MACHINE.height, 1.35));
  const dome = useDome({ scale, still: reduced, visible });

  const [phase, setPhase] = useState("idle"); // idle | turning | auto | dropping | tray | opening | reveal | keeping | error
  const at = useRef(phase);
  const go = useCallback((next) => {
    at.current = next;
    setPhase(next);
  }, []);
  const [pull, setPull] = useState(null);
  const [message, setMessage] = useState("");
  const [bookOpen, setBookOpen] = useState(false);
  const [flapOpen, setFlapOpen] = useState(false);
  const pullId = useRef(null);
  const rewarded = useRef(new Set());

  const left = capsule?.left ?? 0;
  const napping = Boolean(capsule) && left === 0 && ["idle", "error"].includes(phase);
  const ready = Boolean(capsule) && left > 0 && (phase === "idle" || phase === "error");

  // It has just been set down: everything in it settles once.
  useEffect(() => {
    const timer = setTimeout(() => {
      dome.stir(0.7);
      squash(machine.current, { hard: 0.16 });
    }, 160);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // A capsule partner A turned out but never opened (the app closed mid-way) waits in the tray.
  useEffect(() => {
    if (!capsule || pull || phase !== "idle") return;
    const waiting = readTray();
    const recent = capsule.recent?.[0];
    if (waiting && recent && recent.id === waiting) {
      setPull(recent);
      go("tray");
      setMessage("your capsule is still waiting for you");
    } else if (waiting) writeTray(null);
  }, [capsule, pull, phase, go]);

  // ---------- the crank ----------
  const crank = useRef({ angle: 0, target: 0, vel: 0, mode: "rest", frame: 0, notch: 0, sent: false, over: null });
  useEffect(() => () => cancelAnimationFrame(crank.current.frame), []);
  const click = (fast) => {
    play("tick");
    feel("slide", 0, { quiet: true });
    dome.stir(0.34 + 0.3 * Math.min(1, fast / 7));
    machine.current?.animate([{ rotate: "0deg" }, { rotate: "0.35deg" }, { rotate: "-0.15deg" }, { rotate: "0deg" }], { duration: 90 });
  };
  const spin = () => {
    const one = crank.current;
    if (one.frame) return;
    let last = performance.now();
    const tick = (time) => {
      const dt = Math.min(0.034, Math.max(0.001, (time - last) / 1000));
      last = time;
      const was = one.angle;
      if (one.mode === "hand") one.angle += (notched(Math.min(TAU, one.target)) - one.angle) * (1 - Math.exp(-dt * 24));
      else if (one.mode === "run") {
        // (By itself: it leans into every notch and drops into the next.)
        one.vel += (8.6 - one.vel) * (1 - Math.exp(-dt * 5));
        const t = (one.angle / NOTCH) % 1;
        one.angle += one.vel * dt * (0.42 + 1.25 * t * t);
      } else {
        one.vel += (-one.angle * 150 - one.vel * 17) * dt;
        one.angle += one.vel * dt;
        if (one.angle < 0) [one.angle, one.vel] = [0, -one.vel * 0.25];
      }
      const notch = Math.floor(one.angle / NOTCH + 0.02);
      if (notch > one.notch && one.mode !== "back" && notch < 12) click((one.angle - was) / dt);
      one.notch = notch;
      const full = one.angle >= TAU - 0.03 && one.mode !== "back";
      if (full || (one.mode === "back" && one.angle < 0.004 && Math.abs(one.vel) < 0.1)) {
        Object.assign(one, { angle: 0, target: 0, vel: 0, mode: "rest", notch: 0, frame: 0 });
        if (turning.current) turning.current.style.rotate = "";
        if (full) one.over?.();
        return;
      }
      if (turning.current) turning.current.style.rotate = `${one.angle.toFixed(4)}rad`;
      one.frame = requestAnimationFrame(tick);
    };
    one.frame = requestAnimationFrame(tick);
  };

  /** More than half round, or tapped: this turn counts. */
  const commit = () => {
    const one = crank.current;
    if (one.sent) return;
    one.sent = true;
    go("auto");
    setMessage("");
    pullId.current ??= newRequestId();
    const request = pullAction.mutateAsync({ pullId: pullId.current });
    request.catch(() => {});
    const round = new Promise((done) => (one.over = done));
    if (stillness()) {
      Object.assign(one, { angle: 0, target: 0, vel: 0, mode: "rest", notch: 0 });
      play("tick");
      one.over();
    }
    show(async (rest) => {
      await round;
      play("clack");
      feel("set");
      squash(machine.current, { hard: 0.34 });
      dome.stir(1.1);
      let waits = true;
      // (A slow line: it knocks about in there until the answer is here.)
      (async () => {
        await rest(520);
        while (waits) {
          squash(machine.current, { hard: 0.12 });
          play("tick");
          await rest(460);
        }
      })();
      try {
        const data = await request;
        waits = false;
        pullId.current = null;
        writeTray(data.pull.id);
        setPull(data.pull);
        await rollOut(data.pull, rest);
      } catch (error) {
        waits = false;
        go("error");
        if (error?.status === 429) {
          pullId.current = null;
          setMessage("the machine is asleep until tomorrow");
          go("idle");
        } else {
          // Keep the same id: if the turn did reach the server, trying again returns that capsule.
          setMessage("the crank got stuck. try again?");
        }
        feel("nope");
        nope(machine.current, { far: 4 });
      } finally {
        one.sent = false;
      }
    });
  };

  /** Down the throat, through the machine, out of the chute. */
  const rollOut = async (result, rest) => {
    go("dropping");
    const ball = dome.take(result.capsule);
    if (ball?.node && !stillness()) {
      const [x, y] = [ball.x * scale, ball.y * scale];
      const low = 134 * scale;
      const frames = Array.from({ length: 15 }, (_, i) => {
        const t = i / 14;
        return { translate: `${(x * (1 - Math.min(1, t * 1.5) ** 0.8)).toFixed(1)}px ${(y + (low - y) * t * t).toFixed(1)}px`, rotate: `${(ball.angle + 90 * t).toFixed(0)}deg` };
      });
      await ball.node.animate(frames, { duration: 250, fill: "forwards" }).finished.catch(() => {});
      dome.gone();
      for (const hard of [0.2, 0.14, 0.24]) {
        play("clack");
        feel("slide", 1, { quiet: true });
        squash(machine.current, { hard });
        await rest(125);
      }
    } else dome.gone();
    setFlapOpen(true);
    play("roll");
  };
  // (It's there with the flap: from then on it rolls.)
  useLayoutEffect(() => {
    if (!flapOpen) return;
    show(async (rest) => {
      const node = out.current;
      if (node && !stillness()) {
        const s = scale;
        const frames = [];
        // Out of the mouth and over its edge, down, two little bounces; it turns as far as it rolls.
        for (let i = 0; i <= 13; i++) {
          const t = i / 13;
          frames.push({ translate: `${(-30 * s * t).toFixed(1)}px ${((-31 + 5 * t) * s).toFixed(1)}px`, rotate: `${(300 - 120 * t).toFixed(0)}deg`, scale: (0.5 + 0.16 * t).toFixed(3), opacity: Math.min(1, i / 2) });
        }
        const bounces = [[15, 0, 0.66, -30, -34], [13, 15, 0.92, -34, -8], [9, 6, 1, -8, 3], [8, 0, 1, 3, 0]];
        bounces.forEach(([n, high, big, from, to], b) => {
          for (let i = 1; i <= n; i++) {
            const t = i / n;
            const y = b === 0 ? -26 * (1 - t * t) : -high * 4 * t * (1 - t);
            const grown = b === 0 ? 0.66 + 0.26 * t : big + ((b === 1 ? 1 : big) - big) * t;
            const done = [0, 15, 28, 37][b] + i;
            frames.push({ translate: `${((from + (to - from) * t) * s).toFixed(1)}px ${(y * s).toFixed(1)}px`, rotate: `${(180 * (1 - done / 45) ** 1.3 - (b === 3 ? 0 : 0)).toFixed(1)}deg`, scale: grown.toFixed(3), opacity: 1 });
          }
        });
        node.animate(frames, { duration: frames.length * 16.67 });
        await rest(13 * 16.67 + 250);
        play("clack");
        feel("set");
        setFlapOpen(false);
        hop(me.current, { high: 12 });
        hop(them.current, { high: 12, delay: 80 });
        await rest(215);
        play("tick");
        await rest(290);
        for (const [k, half] of node.querySelectorAll(".bo-cap-half").entries()) half.animate(way("lively").map((t) => ({ rotate: `${((k ? -7 : -5) * (1 - t)).toFixed(2)}deg` })), { duration: way("lively").length * 16.67 });
      } else setFlapOpen(false);
      go("tray");
      setMessage("");
    });
  }, [flapOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const hand = useRef(null);
  const onCrankDown = (event) => {
    if (!ready) {
      if (napping) {
        feel("nope");
        nope(machine.current, { far: 3 });
        setMessage(`it’s asleep. new capsules ${untilTomorrow()}`);
      }
      return;
    }
    if (!event.isPrimary || (event.button ?? 0) > 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const box = event.currentTarget.getBoundingClientRect();
    const [cx, cy] = [box.left + box.width / 2, box.top + box.height / 2];
    hand.current = { cx, cy, last: Math.atan2(event.clientY - cy, event.clientX - cx), moved: 0, id: event.pointerId };
    const one = crank.current;
    Object.assign(one, { mode: "hand", target: one.angle, vel: 0 });
    feel("tap", 0, { quiet: true });
    spin();
    go("turning");
  };
  const onCrankMove = (event) => {
    const held = hand.current;
    if (!held || held.id !== event.pointerId) return;
    const angle = Math.atan2(event.clientY - held.cy, event.clientX - held.cx);
    const delta = wrap(angle - held.last);
    held.last = angle;
    held.moved += Math.abs(delta);
    const one = crank.current;
    if (one.mode !== "hand") return;
    one.target = Math.max(one.sent ? Math.PI : 0, one.target + delta);
    if (one.target >= Math.PI) commit();
  };
  const onCrankUp = (event) => {
    const held = hand.current;
    if (!held || held.id !== event.pointerId) return;
    hand.current = null;
    const one = crank.current;
    if (one.mode !== "hand") return;
    if (held.moved < 0.2 && event.type === "pointerup") commit();
    if (one.sent) {
      // It goes the rest of the way by itself.
      if (one.mode === "hand") Object.assign(one, { mode: "run", vel: 1.5 });
      return;
    }
    // Let go too early: the crank swings back, and nothing is used up.
    Object.assign(one, { mode: "back", vel: 0 });
    go("idle");
    setMessage("keep going, all the way round");
  };
  // Keyboard and VoiceOver activate with a click that has no pointer behind it.
  const onCrankClick = (event) => event.detail === 0 && turnForMe();
  const turnForMe = () => {
    if (!ready) return;
    commit();
    if (!stillness()) {
      Object.assign(crank.current, { mode: "run", vel: 0 });
      spin();
    }
  };

  // ---------- opening it ----------
  const open = () => {
    if (at.current !== "tray" || !pull) return;
    go("opening");
    setMessage("");
    writeTray(null);
    feel("lift");
  };
  useLayoutEffect(() => {
    if (phase !== "opening") return;
    show(async (rest) => {
      const node = out.current;
      const [low, top] = node.querySelectorAll(".bo-cap-half");
      const special = pull.kind === "sticker" || pull.capsule === "gold" || pull.isNew;
      const box = root.current.getBoundingClientRect();
      const from = hang.current.getBoundingClientRect();
      const middle = { x: box.left + box.width / 2, y: from.top + from.height / 2 + 40 };
      if (!stillness()) {
        const here = node.getBoundingClientRect();
        const big = 128 / (72 * scale);
        const spot = { x: middle.x - here.left - here.width / 2, y: middle.y - here.top - here.height / 2 };
        play("whoosh");
        await Promise.race([spring(node, null, { ...spot, scale: big, rotate: -7 }, { kind: "soft", hold: true }), rest(430)]);
        // It holds its breath, then it gives.
        const shake = Array.from({ length: 17 }, (_, i) => ({ rotate: `${(Math.sin(i * 1.7) * (1.5 + i * 0.36)).toFixed(1)}deg`, translate: `0 ${(Math.sin((i / 16) * Math.PI) * 3).toFixed(1)}px` }));
        play("tick");
        await top.parentElement.animate(shake, { duration: 280 }).finished.catch(() => {});
        play("pop");
        feel("set");
        const fall = (one, vx, vy, spinBy) => one.animate(Array.from({ length: 27 }, (_, i) => ({ translate: `${(vx * i).toFixed(1)}px ${(vy * i + 0.42 * i * i).toFixed(1)}px`, rotate: `${(spinBy * i).toFixed(1)}deg`, opacity: i < 17 ? 1 : (26 - i) / 9 })), { duration: 450, fill: "forwards" });
        fall(top, -4.6, -8.5, -9);
        fall(low, 2.6, 0.5, 5);
        const spots = root.current;
        burst(spots, middle.x - box.left, middle.y - box.top, { count: special ? 14 : 8, kinds: pull.kind === "sticker" ? ["heart", "star"] : ["star", "spark", "dot"], far: 130, size: 20 });
      }
      go("reveal");
    });
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    if (phase !== "reveal" || !pull) return;
    const special = pull.kind === "sticker" || pull.capsule === "gold" || pull.isNew;
    if (pull.capsule === "gold" || pull.kind === "sticker") feel("win");
    else play(special ? "sparkle" : "chime");
    feel("right", special ? 4 : 1, { quiet: true });
    if (!stillness()) {
      // Out of the capsule, up onto its thread, and there it swings.
      const n = 20;
      const up = Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n;
        return { translate: `0 ${(40 * (1 - t) - 46 * Math.sin(t * Math.PI)).toFixed(1)}px`, scale: (0.25 + 0.75 * Math.min(1, t * 1.5)).toFixed(3), rotate: `${(-26 * (1 - t)).toFixed(1)}deg` };
      });
      prize.current.animate(up, { duration: 340 });
      const swing = Array.from({ length: 100 }, (_, i) => ({ rotate: `${(-9 * Math.sin(i / 9.5) * Math.exp(-i / 34)).toFixed(2)}deg` }));
      hang.current.animate(swing, { duration: 1660, delay: 320 });
    }
    if (pull.kind === "sticker" && pull.sticker && !rewarded.current.has(pull.id)) {
      rewarded.current.add(pull.id);
      // The capsule machine's sticker is the server's own prize (it's in the book already).
      onSticker?.(pull.sticker);
    }
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Into the book it goes, and a fresh capsule drops into the dome. */
  const keep = (thenBook = false) => {
    if (at.current !== "reveal") return;
    go("keeping");
    show(async (rest) => {
      if (!stillness() && !thenBook) {
        const book = root.current.querySelector(".bo-cap-foot .solo-quiet");
        play("whoosh");
        fly(prize.current, prize.current.getBoundingClientRect(), book.getBoundingClientRect(), { arc: -30, ms: 400, scale: [1, 0.16], spin: 40, hold: true });
        await rest(390);
        squash(book, { hard: 1 });
        feel("set");
      }
      setPull(null);
      setMessage("");
      go("idle");
      dome.refill();
      if (thenBook) setBookOpen(true);
    });
  };

  // Pulled open: the lid comes up with the finger, harder and harder, and lets go.
  const lid = () => out.current?.querySelector(".bo-cap-half--top");
  const drag = useDrag({
    slack: 4,
    start: () => {
      if (at.current !== "tray") return false;
      stop(out.current);
      feel("lift", 0, { quiet: true });
      return true;
    },
    move: ({ dx, dy }) => {
      if (at.current !== "tray") return;
      const far = Math.hypot(dx, dy);
      const give = 26 * (1 - Math.exp(-far / 70));
      hold(lid(), { y: -give * 0.8, x: (dx / (far || 1)) * give * 0.25, rotate: (dx / (far || 1)) * give * 0.7 });
      hold(out.current, { y: Math.min(0, dy) * 0.16, x: dx * 0.12, rotate: dx * 0.05 });
      if (far > 74) {
        letGo(lid(), { kind: "lively" });
        const node = out.current;
        const from = { x: dx * 0.12, y: Math.min(0, dy) * 0.16 };
        Object.assign(node.style, { translate: "", rotate: "", scale: "" });
        spring(node, from, from, { hold: true });
        open();
      }
    },
    end: () => {
      if (at.current !== "tray") return;
      letGo(lid(), { kind: "lively" });
      letGo(out.current, { kind: "lively" });
      play("tick");
    },
    tap: open,
  });

  // A new day (or a spare coin) wakes the machine: yesterday's line about its nap goes. Only on that change, so it never wipes another
  // line (like "your capsule is still waiting").
  const leftBefore = useRef(left);
  useEffect(() => {
    if (leftBefore.current === 0 && left > 0) setMessage((line) => (line.includes("asleep") ? "" : line));
    leftBefore.current = left;
  }, [left]);

  // (What's still in the capsule isn't in the book yet: nothing gives it away.)
  const unseen = pull && ["dropping", "tray", "opening", "reveal", "keeping"].includes(phase) && pull.kind !== "sticker" && pull.isNew ? 1 : 0;
  const total = capsule?.catalogue.length ?? 18;
  const all = capsule ? Math.max(0, capsule.catalogue.filter((charm) => capsule.charms[charm.id]).length - unseen) : 0;
  const before = useRef(all);
  if (phase !== "auto") before.current = all;
  const found = before.current;
  const line = message || (luck.isError ? "the machine can’t reach home right now. try again soon." : napping ? `new capsules ${untilTomorrow()}` : phase === "tray" ? (pull?.kind === "sticker" ? "ooh, a heart capsule. pull it open" : pull?.capsule === "gold" ? "a golden one! pull it open" : "pull it open") : ready ? "turn the crank" : "");

  const showing = ["reveal"].includes(phase) && Boolean(pull);
  const sticker = pull?.kind === "sticker";
  const item = sticker ? pull.sticker : pull?.charm;
  const rarity = sticker ? "sticker" : pull?.charm?.rarity;
  const count = pull?.charm ? capsule?.charms?.[pull.charm.id] ?? 1 : 1;
  const glad = ["tray", "reveal", "keeping"].includes(phase);

  return (
    <LuckGame game="capsule" className="capsule-game" ground="butter" bests={false} aria-label="charm capsule machine" steps={STEPS} status={<Turns capsule={capsule} />}>
      <Wall />
      <div ref={root} className="solo-col bo-cap" data-phase={phase}>
        <div ref={areaRef} className="bo-cap-area">
          <div className="bo-cap-floor" aria-hidden="true" />
          <div ref={machine} className="bo-cap-machine" style={{ "--bo-s": `${scale}px`, "--bo-n": scale }} data-asleep={napping || undefined}>
            <MachineBack />
            <div className="bo-cap-balls" style={place(MACHINE.dome.cx, MACHINE.dome.cy)} aria-hidden="true">
              {dome.balls.map((ball) => (
                <i key={ball.id} data-id={ball.id} ref={dome.ref}>
                  <Ball colour={ball.colour} />
                </i>
              ))}
            </div>
            <MachineFront />
            <span className="bo-cap-flapbox" data-open={flapOpen || undefined} style={place(MACHINE.chute.x, MACHINE.chute.y)}>
              <Flap />
            </span>
            {napping && (
              <span className="bo-cap-napbox" style={place(MACHINE.dome.cx, 62)}>
                <NapSign />
              </span>
            )}
            <button
              type="button"
              className="bo-cap-crank"
              style={place(MACHINE.crank.cx, MACHINE.crank.cy)}
              aria-label={ready ? `turn the crank (${left} ${left === 1 ? "turn" : "turns"} left today)` : napping ? "the machine is napping until tomorrow" : "the crank"}
              aria-disabled={!ready}
              onPointerDown={onCrankDown}
              onPointerMove={onCrankMove}
              onPointerUp={onCrankUp}
              onPointerCancel={onCrankUp}
              onClick={onCrankClick}
              data-ready={ready || undefined}
              data-held={phase === "turning" || undefined}
            >
              <CrankPlate />
              <span ref={turning} className="bo-cap-crank__turn">
                <CrankBar />
              </span>
              {!reduced || ready ? <CrankHint /> : null}
            </button>
          </div>
          <i ref={me} className="bo-cap-little bo-cap-little--me" aria-hidden="true">
            <Little who="me" size={72} mood={napping ? "asleep" : glad ? "happy" : "awake"} sit />
          </i>
          <i ref={them} className="bo-cap-little bo-cap-little--them" aria-hidden="true">
            <Little who="them" size={72} mood={napping ? "asleep" : glad ? "happy" : "awake"} sit flip />
          </i>
        </div>
        <div className="bo-cap-foot">
          <Say at={line}>{line}</Say>
          <div className="bo-cap-foot__row">
            {phase === "error" && (
              <Quiet icon="again" onClick={turnForMe}>
                try again
              </Quiet>
            )}
            <Quiet onClick={() => setBookOpen(true)} aria-label={`charm book, ${found} of ${total} charms found`}>
              <span>
                your charms, <Roll value={found} /> of {total}
              </span>
            </Quiet>
          </div>
          {napping && luck.data && !luck.data.lanterns?.coinToday && <small>a golden lantern sometimes carries a spare coin</small>}
        </div>

        <div className="bo-cap-dark" data-on={["opening", "reveal"].includes(phase) || undefined} aria-hidden="true" />
        {(phase === "opening" || phase === "reveal" || phase === "keeping") && pull && (
          <div className="bo-cap-show" data-rarity={rarity} data-gold={pull.capsule === "gold" || undefined} data-on={phase !== "opening" || undefined} aria-hidden="true">
            <div ref={hang} className="bo-cap-hang">
              <Rays />
              <i className="bo-cap-thread" />
              <span ref={prize} className="bo-cap-prize">
                {sticker ? (
                  <>
                    <Peg />
                    <AnySticker art={item?.art} size={136} />
                  </>
                ) : (
                  <CharmArt id={item?.id} size={148} />
                )}
              </span>
            </div>
          </div>
        )}
        {(phase === "dropping" ? flapOpen : phase === "tray" || phase === "opening") && pull && (
          <OutAt machine={machine} root={root} scale={scale}>
            <button ref={out} type="button" className="bo-cap-out" data-phase={phase} {...drag} onClick={(event) => event.detail === 0 && open()} disabled={phase === "dropping"} aria-label="open your capsule">
              <span className="bo-cap-both">
                <Capsule colour={pull.capsule} />
              </span>
            </button>
          </OutAt>
        )}
      </div>

      <Card open={showing} veil="none" label={item?.name?.toLowerCase()} className="bo-cap-card">
        <p className="bo-cap-card__kind" data-rarity={rarity}>
          {sticker ? "a sticker for your collection" : RARITY_LABEL[rarity]}
          {!sticker && pull?.isNew && <b>new</b>}
        </p>
        <h2 className="solo-card__title">{item?.name?.toLowerCase()}</h2>
        {item?.line && <p className="solo-end__line">{item.line}</p>}
        {!sticker && !pull?.isNew && <p className="bo-cap-card__have">you have {count} of these now</p>}
        <Go onClick={() => keep(false)}>keep it</Go>
        {!sticker && <Quiet onClick={() => keep(true)}>see all your charms</Quiet>}
      </Card>
      <CharmBook open={bookOpen} onClose={() => setBookOpen(false)} capsule={capsule} found={found} />
      {phase === "auto" && (
        <span className="luck-sr" aria-live="polite">
          turning…
        </span>
      )}
    </LuckGame>
  );
}

/** What has come out lies in front of the machine, over everything else of the game (it's opened in front of the dark). */
function OutAt({ machine, root, scale, children }) {
  const [at, setAt] = useState(null);
  useLayoutEffect(() => {
    const [a, b] = [machine.current, root.current];
    let [x, y] = [0, 0];
    for (let node = a; node && node !== b; node = node.offsetParent) [x, y] = [x + node.offsetLeft, y + node.offsetTop];
    setAt({ left: x + 150 * scale, top: y + (418 - MACHINE.top) * scale });
  }, [machine, root, scale]);
  return (
    <div className="bo-cap-outbox" style={{ "--bo-s": `${scale}px`, ...(at ?? { opacity: 0 }) }}>
      {children}
    </div>
  );
}
