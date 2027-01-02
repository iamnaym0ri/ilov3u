// Draws the life (life.js) on the page: one canvas for the pet, one small drawing for each toy, a round button where its body is.
// The one frame loop is the companions' own (companions/engine/ticker.js): it sleeps while the app is hidden or something lies over
// the page, and looks only ten times a second when nothing moves but its breath.
import { createTicker } from "../../companions/engine/ticker.js";
import { MIDDLE, drawPet } from "../body/draw.js";
import { GROUND } from "../body/rig.js";
import { bagInMouth } from "./bag.js";
import { BALL, MOUSE, YARN, things } from "./things.js";

// What of the sheet the canvas shows: [left, top, wide, high], in units.
export const FRAME = [-34, -44, 172, 154];
const CALM = 0.095;

/**
 * Where its canvas is, and how it lies there: swinging from a finger (`turned`), along the arc of a leap (`tip`), a little flatter
 * under a finger or as it lands, a little longer in the air (`give`). It turns round (MIDDLE, 56); its feet stay where they stand.
 */
export function placed(life) {
  const { scale: u, grown, give, tip, turned } = life;
  const askew = turned + tip;
  const [sx, sy] = [grown * (1 + give * 0.7), grown * (1 - give)];
  // (Nose up or nose down it stands on its back feet, or on its front ones: neither goes into the ground.)
  const down = life.held ? 0 : (1 - sy) * 30 * u - Math.abs(Math.sin(tip * 0.01745)) * 17 * u;
  const [x, y] = [life.x - (MIDDLE - FRAME[0]) * u, life.y + down - (GROUND + 0.9 - FRAME[1]) * u];
  return `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)${askew ? ` rotate(${askew.toFixed(2)}deg)` : ""}${sx === 1 && sy === 1 ? "" : ` scale(${sx.toFixed(4)},${sy.toFixed(4)})`}`;
}

/** What it has in its mouth, drawn with its head. */
const art = {};
function inMouth(kind) {
  if (!kind) return null;
  if (kind === "bag") return Object.assign(bagInMouth, { long: 26.6 }); // (so far down it hangs, in units: a low dog's stands on the ground)
  if (kind === "lead")
    return (ctx, x, y, dir) => {
      ctx.beginPath();
      ctx.moveTo(x - 4, y);
      ctx.quadraticCurveTo(x + 3 * dir, y + 9, x + 12 * dir, y + 15);
      ctx.quadraticCurveTo(x + 18 * dir, y + 19, x + 24 * dir, y + 15);
      ctx.strokeStyle = "#46152a";
      ctx.lineWidth = 5.4;
      ctx.stroke();
      ctx.strokeStyle = "#e0475b";
      ctx.lineWidth = 2.6;
      ctx.stroke();
    };
  if (!art[kind]) {
    const img = new Image();
    img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 26 26" width="104" height="104">${{ ball: BALL, mouse: MOUSE, yarn: YARN }[kind]}</svg>`)}`;
    art[kind] = img;
  }
  // (As big as it was on the ground.)
  if (kind === "ball") return (ctx, x, y) => art.ball.complete && ctx.drawImage(art.ball, x - 11, y - 9, 23.4, 23.4);
  return (ctx, x, y) => art[kind].complete && ctx.drawImage(art[kind], x - 9.4, y - 8, 21, 21);
}

export class View {
  constructor({ life, back, front, canvas, hit, look }) {
    Object.assign(this, { life, canvas, hit, look });
    this.ctx = canvas.getContext("2d");
    this.toys = things(back, front);
    this.last = {};
    this.wait = 0;
    this.size();
    this.ticker = createTicker((dt) => this.frame(dt));
    // (A phone short of memory may take a canvas away and give it back empty. It lies still, it would stay so.)
    canvas.addEventListener?.("contextrestored", () => this.wake());
  }
  size() {
    const u = this.life.scale;
    this.dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
    const [, , w, h] = FRAME;
    this.canvas.width = Math.round(w * u * this.dpr);
    this.canvas.height = Math.round(h * u * this.dpr);
    this.canvas.style.width = `${w * u}px`;
    this.canvas.style.height = `${h * u}px`;
    // It swings around where the finger holds it.
    this.canvas.style.transformOrigin = `${(MIDDLE - FRAME[0]) * u}px ${(56 - FRAME[1]) * u}px`;
    this.last = {};
  }
  /** Somebody has touched it: it's drawn again in the very next frame, however quietly it lies there. */
  wake() {
    this.wait = Math.max(this.wait, CALM);
  }
  frame(dt) {
    const { life } = this;
    this.wait += dt;
    if (life.calm && this.wait < CALM) return;
    const step = this.wait;
    this.wait = 0;
    for (let left = Math.min(step, 0.12); left > 0; left -= 0.034) life.tick(Math.min(left, 0.034));
    this.paint();
  }
  paint() {
    const { life, ctx, canvas, last } = this;
    const u = life.scale;
    const k = u * this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(k, 0, 0, k, -FRAME[0] * k, -FRAME[1] * k);
    drawPet(ctx, life.breed, life.rig.bones(), { ...this.look, dull: life.dull ?? 0, rough: life.rough ?? 0, fine: u < 0.95, holds: inMouth(life.holds) });
    const at = placed(life);
    if (at !== last.at) canvas.style.transform = last.at = at;
    // Where a finger finds it: its body, no more.
    const low = ["lie", "chin", "loaf", "curl", "side", "back"].includes(life.rig.pose);
    // (Looking in from the side: only what's seen of it.)
    const seen = Math.min(30, Math.max(16, 60 * u - Math.max(-life.x, life.x - life.room.width)));
    const side = life.aside && !life.goal ? (life.x < 60 ? seen - 64 : life.room.width - seen) : life.x - 32;
    const hit = `translate3d(${Math.round(side)}px,${Math.round(life.y - (low ? 50 : 62))}px,0)`;
    if (hit !== last.hit) this.hit.style.transform = last.hit = hit;
    this.toys.paint(life);
    this.painted?.();
  }
  stop() {
    this.ticker.stop();
    this.toys.clear();
  }
}
