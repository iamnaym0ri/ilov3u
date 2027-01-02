// Its portrait on the wall, always as it is right now: bright, hungry, sad, tired. So that one look is enough, also when its bed is empty.
import { useEffect, useRef } from "react";
import { TIRED, collarOf, tagText } from "../../../lib/pet.js";
import { MIDDLE, drawPet } from "../body/draw.js";
import { breedOf } from "../body/breeds.js";
import { Rig } from "../body/rig.js";

/** Its head and shoulders on a canvas of `size` px. `how`: pet.js howIsIt. */
export function drawFace(canvas, { breed, how, collar, name = "", size = 50, zoom = 0.86, turn = 1, low = 0, happy = null }) {
  const dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1)), ctx = canvas.getContext("2d");
  canvas.width = canvas.height = Math.round(size * dpr);
  const rig = new Rig(breedOf(breed), "sit"), lonely = how?.mood === "huddled" || how?.mood === "hiding";
  const sad = how ? { well: 0, peckish: 0, hungry: 0.62, weak: 0.85, curled: 0.9 }[how.body] || (lonely ? 0.6 : 0) : 0;
  rig.s.sad.to = sad;
  rig.happy = happy ?? Boolean(how?.shines);
  rig.turnTo(turn, { now: true });
  rig.lookAt({ x: -0.5, y: sad > 0.7 ? -0.35 : 0.15 });
  rig.blinkAt = 1e9;
  rig.t = 1;
  rig.rest();
  const b = rig.bones(), k = zoom * dpr, [x, y] = b.line[3], at = rig.b.head.at ?? [0, -14];
  // (Its face in the middle, whatever the breed; the collar below it.)
  const mid = [MIDDLE + (x - MIDDLE) * turn + (at[0] + 3) * turn, y + at[1] + 7 + low];
  ctx.setTransform(k, 0, 0, k, (size / 2) * dpr - mid[0] * k, (size / 2) * dpr - mid[1] * k);
  drawPet(ctx, rig.b, b, { collar: collarOf(collar), tag: tagText(name), dull: how ? TIRED[how.body] : 0, fine: zoom < 0.95, font: getComputedStyle(document.body).fontFamily });
}

export default function Portrait({ breed, how, collar, name, size = 46, zoom = 0.62 }) {
  const canvas = useRef(null);
  const feels = `${how?.body}|${how?.mood}|${how?.shines}`;
  useEffect(() => {
    drawFace(canvas.current, { breed, how, collar, name, size, zoom });
  }, [breed, collar, name, size, zoom, feels]); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={canvas} className="ph-face" style={{ width: size, height: size }} aria-hidden="true" />;
}
