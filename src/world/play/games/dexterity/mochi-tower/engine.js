import { buzz } from "../_kit/feel.js";
import { createParticles } from "../_kit/particles.js";
import { ease } from "../_kit/random.js";
import { makeSounds, pentatonicRate } from "../_kit/sound.js";
import { packState, unpackState } from "../_kit/round.js";
import { drawSprite, handFont, paintedCanvas, paintedField, svgSprites } from "../_kit/sprites.js";
import { FLAVOUR_FILLS, SOUNDS, SPRITES, paintLand, paintSky, paintTable } from "./art.js";
import { cameraHeight, createTower, dropPiece, hangPosition, layoutTower, plateGap, stepTower, swayOffset } from "./logic.js";

const HEARTS = ["0", "1", "2", "3"];
const COMBO_LABELS = ["perfect!", "perfect!", "two in a row!", "three in a row!", "four in a row!", "five in a row!", "so steady ♡"];
const TALL = Array.from({ length: 400 }, (_, n) => String(n));
const LAND = 170; // how far the hills reach up behind the table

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
  let shake = 0;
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
    looks = FLAVOUR_FILLS.map((_, f) => ({ open: loaded[`mochi${f}.open`], happy: loaded[`mochi${f}.happy`], oops: loaded[`mochi${f}.oops`] }));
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
        if (!state.calm) shake = 0.3;
      } else if (event.type === "over") {
        sounds.play("over");
        overIn = 0.35;
      }
    }
  }

  // A squash that ends in one small stretch, never a wobble.
  const squashNow = () => (state.squash > 0 ? Math.cos((1 - state.squash) * 4.4) * state.squash : 0);

  function drawMochi(sprite, x, y, rot = 0, sx = 1, sy2 = 1) {
    drawSprite(ctx, sprite, x, y, rot, (state.w / 116) * sx, (state.w / 102) * sy2);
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
      shake = glow = gladFor = 0;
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
    },
    update(dt) {
      clock += dt;
      glow = Math.max(0, glow - dt * 2.4);
      shake = Math.max(0, shake - dt);
      if (gladFor > 0 && (gladFor -= dt) <= 0) scene("mood", "awake");
      if (overIn >= 0) {
        overIn -= dt;
        particles.update(dt);
        if (overIn < 0) end({ score: state.score, floors: state.floors, perfects: state.perfects, bestCombo: state.bestCombo });
        return;
      }
      stepTower(state, dt);
      react();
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
      const landY = height - gap - LAND + 28 + cam * 0.7;
      if (landY < height + field.bottom) ctx.drawImage(land, 0, landY, width, LAND + 40);
      ctx.save();
      if (shake > 0) ctx.translate(Math.sin(shake * 60) * shake * 12, 0);
      if (plateY < height + field.bottom + 40) {
        ctx.drawImage(table, 0, plateY - 14, width, gap + field.bottom + 20);
        // a little blur of shade where the plate stands
        ctx.fillStyle = "rgba(90, 40, 30, 0.14)";
        ctx.beginPath();
        ctx.ellipse(cx(), plateY + 25, 84, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        drawSprite(ctx, sprites.plate, cx(), plateY + 10);
      }
      // The stack: the newest floor gives as it lands, and passes a little of it on to the two below.
      const { h } = state;
      const give = squashNow();
      const first = Math.max(0, Math.floor((cam - gap - field.bottom) / h) - 1);
      let sunk = 0;
      for (let k = first; k < state.floors; k++) {
        const under = state.floors - 1 - k;
        const squish = under > 2 ? 0 : give * (under === 0 ? 1 : under === 1 ? 0.45 : 0.2);
        const low = squish * h * 0.2;
        const y = sy((k + 0.5) * h) + sunk + low / 2;
        sunk += low;
        const look = looks[state.flavours[k]];
        const face = (under === 0 && state.perfect[k]) || (gladFor > 0 && under < 4) ? look.happy : look.open;
        drawMochi(face, cx() + state.xs[k] + swayOffset(state, k), y + 1, 0, 1 + squish * 0.13, 1 - squish * 0.2);
      }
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
      // the hanging or falling piece, on its thread
      const piece = state.piece;
      const pieceLook = looks[piece.flavour];
      if (piece.mode === "hang") {
        // A new one is let down on its thread, it doesn't just appear.
        const arrive = piece.wait > 0 ? piece.wait / 0.35 : 0;
        const up = arrive * arrive * state.rope * 0.7;
        const px = cx() + piece.x;
        const py = sy(piece.y + h / 2) - up;
        const anchorY = sy(piece.y + h + state.rope * Math.cos(piece.angle));
        ctx.strokeStyle = "#c81f3e";
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(cx(), anchorY);
        ctx.lineTo(px + Math.sin(piece.angle) * (h / 2), py - Math.cos(piece.angle) * (h / 2) + 3);
        ctx.stroke();
        const s = 1 - arrive * 0.35;
        drawMochi(pieceLook.open, px, py, piece.angle * 0.6, s, s);
        drawSprite(ctx, sprites.anchor, cx(), anchorY - 14);
      } else {
        // the thread draws back up into its cloud
        const anchorY = sy(piece.y > 0 && piece.mode === "fall" ? Math.max(piece.y, state.startHeight) + h + state.rope : cam + state.startHeight + h + state.rope);
        drawSprite(ctx, sprites.anchor, cx(), anchorY - 14);
        if (piece.mode === "fall") drawMochi(pieceLook.open, cx() + piece.x, sy(piece.y + h / 2), 0, 0.95, 1.07);
      }
      const t = state.tumble;
      if (t.active) drawMochi(looks[t.flavour].oops, cx() + t.x, sy(t.y + h / 2), t.rot);
      particles.draw(ctx, font, field.dark ? "#fff1ee" : "#46152a", field.dark ? "#2a1822" : "#fffaf7");
      ctx.restore();
      place();
    },
    pointer(kind) {
      if (kind === "down") dropPiece(state);
    },
    key(code, down) {
      if (code !== "Space" && code !== "Enter") return false;
      if (down) dropPiece(state);
      return true;
    },
  };
}
