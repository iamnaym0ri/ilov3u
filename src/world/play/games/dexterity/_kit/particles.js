import { drawSprite } from "./sprites.js";

// A fixed pool of little sparkles, hearts and floating words. Nothing is allocated while playing.
export function createParticles(size = 64) {
  const items = Array.from({ length: size }, () => ({
    life: 0, max: 1, x: 0, y: 0, vx: 0, vy: 0, gravity: 0, rot: 0, spin: 0, scale: 1, grow: 0, sprite: null, text: "",
  }));
  let cursor = 0;
  const next = () => {
    const item = items[cursor];
    cursor = (cursor + 1) % size;
    return item;
  };
  return {
    burst(x, y, sprite, { count = 6, speed = 120, life = 0.7, gravity = 160, scale = 1, spread = Math.PI * 2, angle = -Math.PI / 2 } = {}, random = Math.random) {
      for (let i = 0; i < count; i++) {
        const p = next();
        const a = angle + (random() - 0.5) * spread;
        const v = speed * (0.55 + random() * 0.6);
        p.life = p.max = life * (0.75 + random() * 0.5);
        p.x = x;
        p.y = y;
        p.vx = Math.cos(a) * v;
        p.vy = Math.sin(a) * v;
        p.gravity = gravity;
        p.rot = random() * 6.28;
        p.spin = (random() - 0.5) * 6;
        p.scale = scale * (0.7 + random() * 0.5);
        p.grow = 0;
        p.sprite = sprite;
        p.text = "";
      }
    },
    /** A floating label ("+1", "perfect!") that drifts up and fades. */
    label(x, y, text, life = 0.8) {
      // A word that's still standing there makes room for the new one.
      for (let i = 0; i < size; i++) if (items[i].text && items[i].life > 0.1 && Math.abs(items[i].x - x) < 70 && Math.abs(items[i].y - y) < 34) items[i].life = 0.1;
      const p = next();
      p.life = p.max = life;
      p.x = x;
      p.y = y;
      p.vx = 0;
      p.vy = -26;
      p.gravity = 0;
      p.rot = 0;
      p.spin = 0;
      p.scale = 1;
      p.grow = 0;
      p.sprite = null;
      p.text = text;
    },
    /** Everything in the air moves along when the view does. */
    shift(dy) {
      for (let i = 0; i < size; i++) items[i].y += dy;
    },
    clear() {
      for (let i = 0; i < size; i++) items[i].life = 0;
    },
    update(dt) {
      for (let i = 0; i < size; i++) {
        const p = items[i];
        if (p.life <= 0) continue;
        p.life -= dt;
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.spin * dt;
      }
    },
    /** `font` and `colour` style the labels, `halo` keeps them readable on anything. */
    draw(ctx, font, colour = "#46152a", halo = "#fffaf7") {
      let styled = false;
      for (let i = 0; i < size; i++) {
        const p = items[i];
        if (p.life <= 0) continue;
        const t = p.life / p.max;
        if (p.sprite) {
          drawSprite(ctx, p.sprite, p.x, p.y, p.rot, p.scale * (0.6 + 0.4 * t), p.scale * (0.6 + 0.4 * t), Math.min(1, t * 1.6));
        } else if (p.text) {
          if (!styled) {
            ctx.font = font;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.lineWidth = 5;
            ctx.lineJoin = "round";
            ctx.strokeStyle = halo;
            ctx.fillStyle = colour;
            styled = true;
          }
          // Words come out of the thing they're about: small, a touch too big, then right.
          const age = p.max - p.life;
          const size = age < 0.09 ? 0.5 + (age / 0.09) * 0.62 : age < 0.18 ? 1.12 - ((age - 0.09) / 0.09) * 0.12 : 1;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.scale(size, size);
          ctx.globalAlpha = Math.min(1, t * 2.4);
          ctx.strokeText(p.text, 0, 0);
          ctx.fillText(p.text, 0, 0);
          ctx.restore();
        }
      }
    },
  };
}
