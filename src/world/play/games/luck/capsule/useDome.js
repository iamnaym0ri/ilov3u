// The capsules in the dome: a little physics loop (dome.js) that moves them and rests when everything lies still.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MACHINE } from "./art.jsx";
import { addCapsule, createDome, stepDome, stirDome, takeCapsule } from "./dome.js";

const looks = (dome) => dome.balls.map((ball) => ({ id: ball.id, colour: ball.colour }));

/** `scale`: px for one unit of the machine. `still`: they lie where they are. */
export function useDome({ scale, still, visible }) {
  const dome = useMemo(() => createDome({ radius: MACHINE.dome.r - 2, ballRadius: 20, count: 15 }), []);
  const nodes = useRef(new Map());
  const frame = useRef(0);
  const [balls, setBalls] = useState(() => looks(dome));
  const size = useRef(scale);
  size.current = scale;

  const paint = useCallback(() => {
    for (const ball of dome.balls) {
      const node = nodes.current.get(ball.id);
      if (!node) continue;
      node.style.translate = `${(ball.x * size.current).toFixed(2)}px ${(ball.y * size.current).toFixed(2)}px`;
      node.style.rotate = `${ball.angle.toFixed(1)}deg`;
    }
  }, [dome]);

  const run = useCallback(() => {
    if (frame.current || still || !visible) return;
    let last = performance.now();
    let carry = 0;
    const tick = (now) => {
      carry = Math.min(carry + (now - last) / 1000, 0.05);
      last = now;
      while (carry >= 1 / 60) {
        stepDome(dome, 1 / 60);
        carry -= 1 / 60;
      }
      paint();
      frame.current = dome.calm > 40 ? 0 : requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [dome, paint, still, visible]);

  /** Without motion they're simply where they come to lie. */
  const lie = () => {
    for (let i = 0; still && i < 160; i++) stepDome(dome, 1 / 60);
  };

  useEffect(() => {
    paint();
    if (visible && dome.calm <= 40) run();
    return () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [paint, run, visible, scale, balls, dome]);

  return {
    balls,
    ref: useCallback((node) => {
      if (!node) return undefined;
      const id = Number(node.dataset.id);
      nodes.current.set(id, node);
      return () => nodes.current.delete(id);
    }, []),
    stir(strength) {
      if (still) return;
      stirDome(dome, strength);
      run();
    },
    /** One leaves: its node stays (and falls down the throat) until `gone`. */
    take(colour) {
      const ball = takeCapsule(dome, colour);
      lie();
      run();
      return ball && { ...ball, node: nodes.current.get(ball.id) };
    },
    gone: () => setBalls(looks(dome)),
    refill() {
      addCapsule(dome);
      lie();
      setBalls(looks(dome));
    },
  };
}
