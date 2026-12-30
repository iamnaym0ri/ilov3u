// Something carried by a finger: it's where the finger is in the very same frame, and it swings after it like a thing that hangs,
// also when the finger rests. `to(dx, dy)` with every move, `end()` when it's let go: answers where it was, for `spring`.
import { now, spring, stillness, stop } from "../../_solo/motion.js";

const put = (node, x, y, turn, scale) => Object.assign(node.style, { translate: `${x.toFixed(1)}px ${y.toFixed(1)}px`, rotate: `${turn.toFixed(2)}deg`, scale: scale.toFixed(3) });

/** `lift`: how far over the finger it's held (px), `scale`: how much nearer, `most`: the farthest it swings (deg). */
export function carry(node, { lift = 24, scale = 1.06, most = 24 } = {}) {
  const from = now(node);
  stop(node);
  const at = { x: from.x, y: from.y, turn: from.rotate, speed: 0, up: 0, last: 0, was: 0, frame: 0, start: from };
  const calm = stillness();
  const tick = (time) => {
    const dt = Math.min(0.032, at.last ? (time - at.last) / 1000 : 0.016);
    at.last = time;
    at.up += (1 - at.up) * Math.min(1, dt * 22);
    const pull = Math.max(-most, Math.min(most, ((at.x - at.was) / Math.max(dt, 0.008)) * 0.03));
    at.was = at.x;
    at.speed += ((pull - at.turn) * 190 - at.speed * 13) * dt;
    at.turn += at.speed * dt;
    put(node, at.x, at.y - lift * at.up, calm ? 0 : at.turn, 1 + (scale - 1) * at.up);
    at.frame = requestAnimationFrame(tick);
  };
  at.was = at.x;
  at.frame = requestAnimationFrame(tick);
  return {
    to(dx, dy) {
      at.x = at.start.x + dx;
      at.y = at.start.y + dy;
      put(node, at.x, at.y - lift * at.up, calm ? 0 : at.turn, 1 + (scale - 1) * at.up);
    },
    end() {
      cancelAnimationFrame(at.frame);
      const last = now(node);
      Object.assign(node.style, { translate: "", rotate: "", scale: "" });
      return last;
    },
    /** Let go over nothing: home again on a spring. */
    home(options) {
      return spring(node, this.end(), {}, { kind: "set", ...options });
    },
  };
}
