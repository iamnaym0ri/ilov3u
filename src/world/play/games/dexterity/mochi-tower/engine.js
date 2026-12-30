import { buzz } from "../_kit/feel.js";
import { createCamera, out, part, pop, springy } from "../_kit/moves.js";
import { createParticles } from "../_kit/particles.js";
import { ease } from "../_kit/random.js";
import { makeSounds, pentatonicRate } from "../_kit/sound.js";
import { packState, unpackState } from "../_kit/round.js";
import { drawSprite, handFont, paintedCanvas, paintedField, svgSprites } from "../_kit/sprites.js";
import { FLAVOUR_FILLS, LAND, SOUNDS, SPRITES, paintLand, paintSky, paintTable } from "./art.js";
import { cameraHeight, createTower, dropPiece, hangBase, hangPosition, layoutTower, plateGap, stepTower, swayOffset } from "./logic.js";

const HEARTS = ["0", "1", "2", "3"];
const COMBO_LABELS = ["perfect!", "perfect!", "two in a row!", "three in a row!", "four in a row!", "five in a row!", "so steady ♡"];
const TALL = Array.from({ length: 400 }, (_, n) => String(n));
const SOFT = 10; // how many of the top floors still move like jelly
const TABLE = -22; // the table's height, under the plate

export function createEngine({ ctx, hud, end, scene }) {
  let width = 414;
  let height = 700;
  let gap = 150; // from the plate down to the field's own bottom
  let field = { top: 0, bottom: 0, dark: false };
  let sprites = null;
  let looks = null; // flavour → { open, happy, oops }
  let skies = null;
  let land = null;
  let table = null;
  let font = handFont(26);
  let state = createTower({});
  let cam = 0;
  let overIn = -1;
  // What only moves for the eye (where things really are is in logic.js): jelly on springs, one set for each of the top floors.
  const soft = Array.from({ length: SOFT }, () => ({ flat: springy(0, 430, 9.5), lean: springy(0, 260, 8), slip: springy(0, 400, 24) }));
  const softAt = (k) => soft[((k % SOFT) + SOFT) % SOFT];
  const hang = springy(0, 130, 7); // how the hanging one swings after its thread
  const holder = springy(0, 230, 9); // the cloud: up when it lets go, down when it takes the next
  const view = createCamera();
  let high = 0; // the cloud's own height, easing after the tower
  let gone = 9; // since the last one was let go: the thread runs back up
  let threadX = 0;
  let wave = 9;
  let waved = 9;
  let wavePower = 1;
  let blinkAt = -1;
  let blinkFor = 0;
  let overFrom = 0;
  let overLong = 1;
  // one that fell off, once it's down on the table: it bounces, rolls and goes
  const down = { t: 9, x: 0, y: 0, vx: 0, vy: 0, rot: 0, flavour: 0, flat: springy(0, 520, 11) };
  let glow = 0; // the soft ring a perfect landing leaves
  let glowAt = { x: 0, h: 0 };
  let marks = null; // a ref with both bests, for the lines in the sky
  let gladFor = 0;
  let lastScore = -1;
  let lastLives = -1;
  let lastCombo = -1;
  let clock = 0;
  const particles = createParticles(64);
  const sounds = makeSounds(SOUNDS);

  const ready = svgSprites(SPRITES).then((loaded) => {
    sprites = loaded;
    looks = FLAVOUR_FILLS.map((_, f) => ({ open: loaded[`mochi${f}.open`], up: loaded[`mochi${f}.up`], blink: loaded[`mochi${f}.blink`], happy: loaded[`mochi${f}.happy`], oops: loaded[`mochi${f}.oops`] }));
  });

  // screen y of a height above the plate
  const sy = (h) => height - gap - (h - cam);
  const cx = () => width / 2;

  function updateHud() {
    if (state.score !== lastScore) hud("score", TALL[(lastScore = state.score)] ?? String(state.score));
    if (state.lives !== lastLives) hud("lives", HEARTS[Math.max(0, (lastLives = state.lives))]);
    const combo = state.combo >= 2 ? Math.min(state.combo, 99) : 0;
    if (combo !== lastCombo) hud("combo", (lastCombo = combo) ? `×${combo}` : "");
  }

  function glad(seconds = 1.1) {
    gladFor = seconds;
    scene("mood", "happy");
  }

  function react() {
    for (let i = 0; i < state.eventCount; i++) {
      const event = state.events[i];
      const x = cx() + event.x;
      const y = sy(event.y);
      if (event.type === "land" || event.type === "perfect") {
        particles.burst(x - state.w * 0.4, y - 2, sprites.crumb, { count: 3, speed: 80, life: 0.42, gravity: 240, spread: 1, angle: -2.6 });
        particles.burst(x + state.w * 0.4, y - 2, sprites.crumb, { count: 3, speed: 80, life: 0.42, gravity: 240, spread: 1, angle: -0.5 });
        sounds.play("plop", { rate: 0.9 + Math.min(state.floors, 30) * 0.012 });
        buzz("light");
        // It lands with its whole weight and gives like jelly; the ones under it feel it one after another.
        const k = state.floors - 1;
        const it = softAt(k);
        const below = k ? state.xs[k - 1] + swayOffset(state, k - 1) : 0;
        it.flat.set(0);
        it.flat.v = 25;
        it.lean.set(0);
        it.lean.v = Math.max(-1, Math.min(1, (state.piece.x - below) / (state.w * 0.5))) * 5;
        it.slip.set(state.piece.x - state.xs[k] - swayOffset(state, k));
        it.slip.to = 0;
        wave = 0;
        waved = 1;
        wavePower = event.type === "perfect" ? 1.35 : 1;
        if (!state.calm) {
          view.knock(0, 70);
          view.breath(0.035);
        }
        const theirs = marks?.current?.theirs;
        const passed = theirs && state.floors === theirs + 1;
        if (event.type === "perfect") {
          glow = 1;
          glowAt = { x: event.x, h: event.y };
          particles.burst(x, y - state.h / 2, sprites.sparkle, { count: 8, speed: 180, life: 0.7, gravity: 120 });
          if (!passed) particles.label(x, y - state.h - 20, COMBO_LABELS[Math.min(COMBO_LABELS.length - 1, event.value)], 0.9);
          sounds.play("perfect", { rate: pentatonicRate(Math.min(8, event.value - 1)) });
          buzz("medium");
          glad();
        }
        if (passed) {
          particles.label(x, y - state.h - 20, marks.current.name ? `past ${marks.current.name}’s ${theirs}!` : `past ${theirs}!`, 1.5);
          particles.burst(x, y - state.h, sprites.sparkle, { count: 10, speed: 210, life: 0.9, gravity: 110 });
          buzz("success");
          glad(2);
        }
      } else if (event.type === "drop") {
        particles.label(x, Math.min(height - 140, y) - 34, event.value > 0 ? "whoops!" : "oh…", 0.9);
        sounds.play("drop");
        buzz("warning");
        const top = softAt(state.floors - 1);
        top.lean.v += Math.sign(state.tumble.vx || 1) * 5;
        top.flat.v += 9;
        if (!state.calm) view.knock(Math.sign(state.tumble.vx || 1) * 60, 0);
      } else if (event.type === "over") {
        sounds.play("over");
        // The view goes down the whole of what the two of them have built, and then says how tall it is.
        overFrom = cam;
        overLong = overIn = cam > 4 ? 0.6 + Math.min(0.8, cam / 1600) : 0.55;
        wave = 0;
        waved = 0;
        wavePower = 0.8;
      }
    }
  }

  /** One mochi, standing on its own bottom: `flat` 1 is as flat as it gets, below 0 it's long; `lean` pushes its top aside. */
  function drawMochi(sprite, x, bottom, flat = 0, lean = 0, rot = 0, size = 1) {
    ctx.save();
    ctx.translate(x, bottom);
    if (rot) {
      ctx.translate(0, -state.h / 2);
      ctx.rotate(rot);
      ctx.translate(0, state.h / 2);
    }
    if (lean) ctx.transform(1, 0, -lean, 1, 0, 0);
    ctx.scale((state.w / 116) * (1 + flat * 0.12) * size, (state.w / 102) * (1 - flat * 0.2) * size);
    ctx.drawImage(sprite, -60, -67, 120, 70);
    ctx.restore();
  }

  function swing(dt) {
    for (const it of soft) {
      it.flat.step(dt);
      it.lean.step(dt);
      it.slip.step(dt);
    }
    wave += dt;
    while (waved < 7 && wave > waved * 0.042) {
      if (waved < state.floors) softAt(state.floors - 1 - waved).flat.v += 15 * wavePower * 0.74 ** waved;
      waved += 1;
    }
    hang.to = state.piece.mode === "hang" ? state.piece.angle * 0.95 : 0;
    hang.step(dt);
    holder.step(dt);
    gone += dt;
    high += (hangBase(state) + state.h + state.rope - high) * ease(8, dt);
    if (blinkFor > 0) blinkFor -= dt;
    else if (Math.random() < dt * 0.6) {
      blinkFor = 0.12;
      blinkAt = state.floors - 1 - Math.floor(Math.random() * 4);
    }
    // One that tumbled as far as the table bounces there.
    const t = state.tumble;
    if (down.t > 5 && t.active && t.y <= TABLE && t.vy < 0) {
      Object.assign(down, { t: 0, x: t.x, y: TABLE, vx: t.vx * 0.9 + t.side * 40, vy: Math.min(420, -t.vy * 0.4), rot: t.rot, flavour: t.flavour });
      down.flat.set(0);
      down.flat.v = 26;
    }
    if (down.t < 5) {
      down.t += dt;
      down.vy -= 1700 * dt;
      down.x += down.vx * dt;
      down.y += down.vy * dt;
      down.rot += (down.vx / 34) * dt;
      down.flat.step(dt);
      if (down.y < TABLE) {
        down.y = TABLE;
        if (down.vy < -60) down.flat.v += -down.vy * 0.045;
        down.vy *= -0.36;
        down.vx *= 0.8;
      }
      if (down.t > 1.5) down.t = 9;
    }
  }

  /** While the view goes down a tall tower, its top melts into the sky under the title. */
  function skyOver(base, mix) {
    const strip = (y, tall, alpha) => {
      for (const [which, share] of [[base, 1], [base + 1, mix]]) {
        const sky = skies[which];
        if (!sky || share <= 0) continue;
        const scale = sky.width / width;
        ctx.globalAlpha = alpha * share;
        ctx.drawImage(sky, 0, (y + field.top) * scale, sky.width, tall * scale, 0, y, width, tall);
      }
    };
    strip(-field.top, field.top + 2, 1);
    for (let i = 0; i < 14; i++) strip(2 + i * 4, 4, 1 - (i + 1) / 15);
    ctx.globalAlpha = 1;
  }

  /** What lies beside the canvas (the two of them, the two best lines) follows the tower. */
  function place() {
    scene("style:table", `translateY(${Math.min(sy(0) - 34, height + 200).toFixed(1)}px)`);
    const now = marks?.current;
    for (const who of ["mine", "theirs"]) {
      const at = now?.[who];
      const y = at ? sy(at * state.h) : -400;
      scene(`style:${who}`, `translateY(${y < -120 || y > height + 80 || at < 3 ? -400 : y.toFixed(1)}px)`);
    }
  }

  return {
    ready,
    // The round as it is, to keep on the phone; null once it's over (its end is on its way).
    snapshot: () => (state.over || overIn >= 0 ? null : packState(state)),
    restore(kept) {
      unpackState(state, kept);
      layoutTower(state, width, height);
      cam = cameraHeight(state);
      high = hangBase(state) + state.h + state.rope;
      state.eventCount = 0;
      updateHud();
    },
    debug: () => ({ ...state, xs: Array.from(state.xs.slice(0, state.floors)), topX: state.floors ? state.xs[state.floors - 1] + swayOffset(state, state.floors - 1) : 0 }),
    resize(w, h, around) {
      width = w;
      height = h;
      field = around;
      gap = plateGap(h);
      font = handFont(26);
      layoutTower(state, w, h);
      skies = [0, 1, 2].map((which) => paintedField(w, h, around, paintSky(which)));
      land = paintedCanvas(w, LAND + 40, (c, ww, hh) => paintLand(c, ww, hh, around.dark));
      table = paintedCanvas(w, gap + around.bottom + 20, (c, ww, hh) => paintTable(c, ww, hh, around.dark));
    },
    reset(settings) {
      state = createTower({ width, calm: settings.calm });
      layoutTower(state, width, height);
      hangPosition(state);
      marks = settings.marks ?? marks;
      cam = 0;
      overIn = -1;
      glow = gladFor = 0;
      high = hangBase(state) + state.h + state.rope;
      gone = down.t = 9;
      wave = waved = 9;
      for (const it of soft) for (const each of [it.flat, it.lean, it.slip]) each.set(0);
      hang.set(0);
      holder.set(0);
      view.still();
      scene("mood", "awake");
      particles.clear();
      lastScore = lastLives = lastCombo = -1;
      updateHud();
      if (!settings.preview) sounds.warm();
    },
    pace(calm) {
      state.calm = calm;
    },
    idle(dt) {
      clock += dt;
      hang.step(dt);
      holder.step(dt);
    },
    update(dt) {
      clock += dt;
      glow = Math.max(0, glow - dt * 2.4);
      dt = view.step(dt);
      if (gladFor > 0 && (gladFor -= dt) <= 0) scene("mood", "awake");
      if (overIn >= 0) {
        overIn -= dt;
        swing(dt);
        if (!state.calm) {
          const t = 1 - Math.max(0, overIn - 0.2) / Math.max(0.01, overLong - 0.2);
          cam = overFrom * (1 - t * t * (3 - 2 * t));
        }
        particles.update(dt);
        if (overIn < 0) end({ score: state.score, floors: state.floors, perfects: state.perfects, bestCombo: state.bestCombo });
        return;
      }
      const was = state.piece.mode;
      stepTower(state, dt);
      react();
      // The cloud feels the next one's weight.
      if (was !== "hang" && state.piece.mode === "hang") {
        holder.v += 70;
        hang.set(0);
      }
      swing(dt);
      const step = (cameraHeight(state) - cam) * ease(5, dt);
      cam += step;
      particles.shift(step);
      particles.update(dt);
      updateHud();
    },
    render() {
      if (!skies) return;
      // the sky turns as the tower climbs: morning → evening (12 floors) → a dusk with stars (24)
      const climb = Math.min(2, state.floors / 12);
      const base = Math.floor(climb);
      skies[base].draw(ctx);
      if (base < 2 && climb > base) {
        ctx.globalAlpha = climb - base;
        skies[base + 1].draw(ctx);
        ctx.globalAlpha = 1;
      }
      if (!sprites) return;
      // drifting clouds, scrolling past at half the tower's speed
      if (field.dark) ctx.globalAlpha = 0.16;
      for (let i = 0; i < 4; i++) {
        const span = height + field.top + 140;
        const y = ((i * 230 + 120 + cam * 0.5) % span) - 70 - field.top * 0.4;
        const x = ((i * 157 + 30 + clock * (6 + i * 2)) % (width + 160)) - 80;
        ctx.drawImage(sprites.cloud, x - 56, y, 112 * (0.7 + (i % 2) * 0.3), 42 * (0.7 + (i % 2) * 0.3));
      }
      ctx.globalAlpha = 1;
      const plateY = sy(0);
      const landY = height - gap - LAND + 40 + cam * 0.7;
      if (landY < height + field.bottom) ctx.drawImage(land, 0, landY, width, LAND + 40);
      ctx.save();
      ctx.translate(view.x, view.y);
      if (plateY < height + field.bottom + 40) {
        ctx.drawImage(table, 0, plateY - 14, width, gap + field.bottom + 20);
        // a little blur of shade where the plate stands
        ctx.fillStyle = "rgba(90, 40, 30, 0.14)";
        ctx.beginPath();
        ctx.ellipse(cx(), plateY + 25, 84, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        drawSprite(ctx, sprites.plate, cx(), plateY + 10);
      }
      // The stack, from below: what one floor gives, all the ones over it sink by.
      const { h } = state;
      const piece = state.piece;
      const first = Math.max(0, Math.floor((cam - gap - field.bottom) / h) - 1);
      const over = state.over;
      let sunk = 0;
      for (let k = first; k < state.floors; k++) {
        const under = state.floors - 1 - k;
        const it = under < SOFT ? softAt(k) : null;
        const flat = it ? Math.max(-0.8, Math.min(1.3, it.flat.x)) : 0;
        const look = looks[state.flavours[k]];
        const happy = over || (under === 0 && state.perfect[k]) || (gladFor > 0 && under < 5);
        const face = happy ? look.happy : under === 0 && piece.mode === "fall" ? look.up : blinkFor > 0 && k === blinkAt ? look.blink : look.open;
        // (The whole tower bends as it sways, so each floor leans a little into it.)
        const bend = k ? (swayOffset(state, k) - swayOffset(state, k - 1)) / h : 0;
        drawMochi(face, cx() + state.xs[k] + swayOffset(state, k) + (it?.slip.x ?? 0), sy(k * h) + sunk + 1, flat, (it?.lean.x ?? 0) * 0.5 + bend, 0);
        sunk += flat * h * 0.19;
      }
      if (over && sy(state.floors * h) < 14) skyOver(base, climb - base);
      if (glow > 0) {
        const wide = 1 + (1 - glow) * 0.5;
        ctx.strokeStyle = field.dark ? "#f3cf7a" : "#e0a43a";
        ctx.lineWidth = 4 * glow;
        ctx.globalAlpha = glow;
        ctx.beginPath();
        ctx.ellipse(cx() + glowAt.x, sy(glowAt.h), state.w * 0.55 * wide, 11 * wide, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // The next one hangs from its cloud on a red thread; let go, the thread runs back up and the cloud bobs.
      const pieceLook = looks[piece.flavour];
      const anchorY = sy(high) + holder.x;
      ctx.strokeStyle = "#c81f3e";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      if (piece.mode === "hang" && !over) {
        // A new one is let down out of the cloud, it doesn't just appear.
        const come = piece.wait > 0 ? 1 - piece.wait / 0.35 : 1;
        const lower = come < 1 ? pop(come) : 1;
        const long = state.rope * (0.12 + 0.88 * lower);
        const px = cx() + Math.sin(piece.angle) * long;
        const top = anchorY + Math.cos(piece.angle) * long;
        const size = 0.45 + 0.55 * out(part(come, 0, 0.8));
        const rot = -hang.x;
        const knot = 9 * size;
        ctx.beginPath();
        ctx.moveTo(cx(), anchorY);
        // the thread bows a little behind the swing
        ctx.quadraticCurveTo((cx() + px) / 2 - (hang.x - piece.angle * 0.95) * 60, (anchorY + top) / 2, px, top + knot);
        ctx.stroke();
        threadX = px;
        // its own weight pulls it long
        ctx.save();
        ctx.translate(px, top);
        ctx.rotate(rot * 0.7);
        drawMochi(blinkFor > 0 && blinkAt < 0 ? pieceLook.blink : pieceLook.open, 0, h * size, -0.16 + (come < 1 ? (1 - come) * 0.5 : 0) + Math.sin(clock * 2.1) * 0.04, 0, 0, size);
        ctx.restore();
      } else {
        const left = 1 - part(gone, 0, 0.2);
        if (left > 0) {
          const long = state.rope * left;
          ctx.beginPath();
          ctx.moveTo(cx(), anchorY);
          ctx.quadraticCurveTo(cx() + Math.sin(gone * 60) * 12, anchorY + long * 0.5, cx() + (threadX - cx()) * left, anchorY + long);
          ctx.stroke();
        }
        if (piece.mode === "fall") drawMochi(pieceLook.happy, cx() + piece.x, sy(piece.y), -Math.min(1, piece.vy / 900) * 0.85, 0, -hang.x * 0.7);
      }
      const holding = holder.x * 0.004;
      if (!over || anchorY > 70) drawSprite(ctx, sprites.anchor, cx(), anchorY - 14, 0, 1 + holding, 1 - holding);
      const t = state.tumble;
      if (t.active && down.t > 5) drawMochi(looks[t.flavour].oops, cx() + t.x, sy(t.y), -0.15, 0, t.rot);
      if (down.t < 5) {
        ctx.globalAlpha = 1 - part(down.t, 1.15, 0.35);
        // (Lying on its side or its head it stands as wide as it is high.)
        drawMochi(looks[down.flavour].oops, cx() + down.x, sy(down.y) + Math.abs(Math.sin(down.rot)) * -h * 0.3, Math.max(-0.6, Math.min(1.2, down.flat.x)) * Math.abs(Math.cos(down.rot)), 0, down.rot);
        ctx.globalAlpha = 1;
      }
      particles.draw(ctx, font, field.dark ? "#fff1ee" : "#46152a", field.dark ? "#2a1822" : "#fffaf7");
      ctx.restore();
      place();
    },
    pointer(kind) {
      if (kind === "down") letGo();
    },
    key(code, down) {
      if (code !== "Space" && code !== "Enter") return false;
      if (down) letGo();
      return true;
    },
  };

  function letGo() {
    if (!dropPiece(state)) return;
    gone = 0;
    holder.v -= 130;
    buzz("light");
  }
}
