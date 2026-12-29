// One picture of a pet in a pose, for whoever needs no life in it: a tile, a card, the still pictures of Reduce Motion.
import { breedOf } from "./breeds.js";
import { MIDDLE, drawPet } from "./draw.js";
import { GROUND, Rig } from "./rig.js";

/** `at`: [x, y] of its feet in px (else the middle of the picture, on its lower edge). */
export function drawStill(canvas, { breed, pose = "sit", width, tall, scale = 0.8, turn = 1, collar, tag = "", dull = 0, sleeps = false, happy = false, sad = 0, at = null, holds = null, look = null }) {
  const dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(tall * dpr);
  const ctx = canvas.getContext("2d");
  const rig = new Rig(breedOf(breed), pose);
  rig.sleeps = sleeps;
  rig.happy = happy;
  rig.s.sad.to = sad;
  rig.turnTo(turn, { now: true });
  if (look) rig.lookAt(look);
  rig.blinkAt = 1e9;
  rig.t = 1;
  rig.rest();
  const k = scale * dpr;
  const [x, y] = at ?? [width / 2, tall - 2];
  ctx.setTransform(k, 0, 0, k, x * dpr - MIDDLE * k, y * dpr - (GROUND + 0.9) * k);
  drawPet(ctx, rig.b, rig.bones(), { collar, tag, dull, holds, fine: scale < 0.95, font: getComputedStyle(document.body).fontFamily });
}
