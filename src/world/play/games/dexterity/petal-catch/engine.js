import { buzz } from "../_kit/feel.js";
import { createParticles } from "../_kit/particles.js";
import { makeSounds, pentatonicRate } from "../_kit/sound.js";
import { packState, unpackState } from "../_kit/round.js";
import { drawSprite, handFont, paintedField, svgSprites } from "../_kit/sprites.js";
import { SOUNDS, SPRITES, paintBoughs, paintMeadow } from "./art.js";
import { LIVES, aimBasket, createPetals, resizePetals, spawn, stepPetals } from "./logic.js";

const HEARTS = ["0", "1", "2", "3"];
const LABELS = { 1: "+1", 2: "+2", 5: "+5" };
// where caught petals settle in the basket: [x, y, rotation] from its centre
const PILE = [[-24, -24, 0.4], [6, -25, -0.6], [28, -23, 1.2], [-8, -30, 2.1], [18, -31, 0.2], [-32, -29, -1], [2, -37, 0.9], [-18, -36, 1.7], [32, -30, -0.3]];
const TUCK = 0.2; // seconds a caught one takes to slip in behind the rim

export function createEngine({ ctx, hud, end, scene }) {
  let width = 414;
  let height = 760;
  let field = { top: 0, bottom: 0, dark: false };
  let sprites = null;
  let meadow = null;
  let font = handFont(25);
  let state = createPetals({ width, height });
  let preview = true;
  let clock = 0;
  let shake = 0;
  let flash = 0;
  let gladFor = 0;
  let keyDir = 0;
  let lastScore = -1;
  let lastLives = -1;
  let lastStreak = -1;
  let overIn = -1;
  let music = 0;
  const particles = createParticles(72);
  const tucks = Array.from({ length: 6 }, () => ({ t: 0, x: 0, rot: 0, kind: "lilac" }));
  let tuckAt = 0;
  const sounds = makeSounds(SOUNDS);
  const clouds = [
    { x: 60, y: 118, speed: 7, scale: 0.95 },
    { x: 270, y: 220, speed: 4.5, scale: 0.75 },
    { x: 170, y: 330, speed: 3, scale: 0.6 },
  ];

  const ready = svgSprites(SPRITES).then((loaded) => {
    sprites = loaded;
  });

  function updateHud() {
    if (state.score !== lastScore) hud("score", String((lastScore = state.score)));
    if (state.lives !== lastLives) hud("lives", HEARTS[Math.max(0, (lastLives = state.lives))]);
    const streak = state.streak >= 5 ? state.streak : 0;
    if (streak !== lastStreak) hud("streak", (lastStreak = streak) ? `×${streak}` : "");
  }

  function glad(seconds) {
    gladFor = seconds;
    scene("mood", "happy");
  }

  function react() {
    for (let i = 0; i < state.eventCount; i++) {
      const event = state.events[i];
      if (event.type === "catch") {
        const star = event.kind === "star";
        const heart = event.kind === "heart";
        particles.burst(event.x, event.y - 8, star ? sprites.sparkle : heart ? sprites.mini : sprites.bit, { count: star ? 9 : heart ? 6 : 4, speed: star ? 190 : 120, life: star ? 0.7 : 0.5, gravity: 260, spread: 2.6 });
        particles.label(event.x, event.y - 34, heart ? "a heart back" : LABELS[event.value] ?? "+1", star || heart ? 0.95 : 0.55);
        const tuck = tucks[tuckAt++ % tucks.length];
        Object.assign(tuck, { t: TUCK, x: event.x - state.basket.x, rot: event.value, kind: event.kind });
        if (star) sounds.play("star");
        else if (heart) sounds.play("heart");
        else sounds.play("pop", { rate: pentatonicRate(music++), volume: 0.8 });
        buzz(star || heart ? "medium" : "light");
        if (star || heart || state.streak % 20 === 0) glad(1.1);
      } else if (event.type === "hurt") {
        sounds.play("thorn");
        buzz("warning");
        music = 0;
        flash = 1;
        if (!state.calm) shake = 0.3;
        particles.label(event.x, event.y - 34, "ouch!", 0.9);
        particles.burst(event.x, event.y, sprites.bit, { count: 7, speed: 170, life: 0.6, gravity: 420, spread: 2.8 });
      } else if (event.type === "miss") {
        music = 0;
      } else if (event.type === "flurry") {
        sounds.play("flurry");
        particles.label(width / 2, 104, "a little flurry!", 1.4);
      } else if (event.type === "over") {
        sounds.play("over");
        overIn = 0.55;
      }
    }
  }

  function drift(dt) {
    clock += dt;
    for (let i = 0; i < clouds.length; i++) {
      const cloud = clouds[i];
      cloud.x += cloud.speed * dt * (state.calm ? 0.6 : 1);
      if (cloud.x > width + 80) cloud.x = -80;
    }
  }

  return {
    ready,
    // The round as it is, to keep on the phone; null once it's over (its end is on its way).
    snapshot: () => (state.over || overIn >= 0 ? null : packState(state)),
    restore(kept) {
      unpackState(state, kept);
      resizePetals(state, width, height);
      state.eventCount = 0;
      preview = false;
      updateHud();
    },
    debug: () => state,
    resize(w, h, around) {
      width = w;
      height = h;
      field = around;
      font = handFont(25);
      resizePetals(state, w, h);
      meadow = paintedField(w, h, around, (c, ww, hh, a) => {
        paintMeadow(c, ww, hh, a);
        paintBoughs(c, ww, hh, a.dark);
      });
    },
    reset(settings) {
      // The petals already in the air when the first touch comes go on falling.
      const falling = preview && !settings.preview ? state.items.filter((item) => item.active) : [];
      state = createPetals({ width, height, calm: settings.calm });
      resizePetals(state, width, height);
      state.basket.x = state.basket.target = width / 2;
      falling.forEach((item, i) => Object.assign(state.items[i], item));
      preview = !!settings.preview;
      if (preview)
        for (const [kind, x, y] of [["sakura", 0.24, 0.24], ["lilac", 0.68, 0.17], ["sakura", 0.8, 0.4], ["lilac", 0.38, 0.45]]) {
          const item = spawn(state, kind, width * x);
          item.y = item.prevY = height * y;
          item.age = 1;
        }
      particles.clear();
      for (const tuck of tucks) tuck.t = 0;
      shake = flash = gladFor = 0;
      scene("mood", "awake");
      overIn = -1;
      music = 0;
      lastScore = lastLives = lastStreak = -1;
      updateHud();
      if (!preview) sounds.warm();
    },
    pace(calm) {
      state.calm = calm;
    },
    /** Before the first touch the petals drift down and start again at the top. */
    idle(dt) {
      drift(dt);
      for (const item of state.items) {
        if (!item.active) continue;
        item.age += dt;
        item.y += item.vy * dt * 0.45;
        item.x = item.x0 + Math.sin(item.phase + item.age * item.rate) * item.sway;
        item.rot += item.spin * dt * 0.6;
        if (item.y > height * 0.56) {
          item.y = -24;
          item.age = 0;
        }
        item.prevY = item.y;
      }
    },
    update(dt) {
      if (keyDir) aimBasket(state, state.basket.target + keyDir * 520 * dt);
      if (gladFor > 0 && (gladFor -= dt) <= 0) scene("mood", "awake");
      drift(dt);
      shake = Math.max(0, shake - dt);
      flash = Math.max(0, flash - dt * 2.5);
      for (const tuck of tucks) if (tuck.t > 0) tuck.t -= dt;
      if (overIn >= 0) {
        overIn -= dt;
        particles.update(dt);
        if (overIn < 0) end({ score: state.score, caught: state.caught, bestStreak: state.bestStreak, time: state.time });
        return;
      }
      stepPetals(state, dt);
      react();
      particles.update(dt);
      updateHud();
    },
    render() {
      if (!meadow) return;
      meadow.draw(ctx);
      if (!sprites) return;
      ctx.save();
      if (shake > 0) ctx.translate(Math.sin(shake * 70) * shake * 14, 0);
      if (field.dark) ctx.globalAlpha = 0.14;
      for (let i = 0; i < clouds.length; i++) {
        const cloud = clouds[i];
        ctx.drawImage(sprites.cloud, cloud.x - 56 * cloud.scale, cloud.y, 112 * cloud.scale, 42 * cloud.scale);
      }
      ctx.globalAlpha = 1;
      const { basket } = state;
      ctx.fillStyle = "rgba(40, 60, 40, 0.16)";
      ctx.beginPath();
      ctx.ellipse(basket.x, basket.y + 34, 50, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      const squash = basket.squash > 0 ? Math.cos((1 - basket.squash) * 4.4) * basket.squash : 0;
      const blink = state.hurt > 0 && Math.floor(state.hurt * 10) % 2 === 0;
      // The falling things pass between the back of the basket and its front.
      const inBasket = () => {
        ctx.save();
        ctx.translate(basket.x, basket.y + 32);
        ctx.rotate(basket.lean);
        ctx.scale(1 + squash * 0.09, 1 - squash * 0.12);
        ctx.translate(0, -30);
        if (blink) ctx.globalAlpha = 0.5;
      };
      inBasket();
      ctx.drawImage(sprites.basketBack, -54, -47, 108, 34);
      // what's been caught so far looks over the rim
      const pile = Math.min(PILE.length, Math.floor(state.caught / 3));
      for (let i = pile - 1; i >= 0; i--) {
        const spot = PILE[i];
        drawSprite(ctx, i % 2 ? sprites.sakura : sprites.lilac, spot[0], spot[1], spot[2], 0.85);
      }
      ctx.restore();
      for (let i = 0; i < state.items.length; i++) {
        const item = state.items[i];
        if (!item.active) continue;
        // it opens as it leaves the bough; a petal turns over now and then as it falls
        const open = item.age < 0.28 ? 0.2 + (item.age / 0.28) * 0.8 : 1;
        const turn = item.kind === "sakura" ? 0.72 + 0.28 * Math.cos(item.age * item.rate * 1.7) : 1;
        drawSprite(ctx, sprites[item.kind], item.x, item.y, item.kind === "star" || item.kind === "heart" ? Math.sin(item.rot) * 0.3 : item.rot, open * turn, open);
      }
      inBasket();
      for (const tuck of tucks) {
        if (tuck.t <= 0) continue;
        const into = 1 - tuck.t / TUCK;
        drawSprite(ctx, sprites[tuck.kind], tuck.x * (1 - into * 0.3), -20 + into * 26, tuck.rot, 1 - into * 0.25);
      }
      ctx.drawImage(sprites.basket, -54, -33, 108, 65);
      ctx.restore();
      ctx.globalAlpha = 1;
      particles.draw(ctx, font, field.dark ? "#fff1ee" : "#46152a", field.dark ? "#2a1822" : "#fffaf7");
      ctx.restore();
      if (flash > 0) {
        ctx.fillStyle = "#c81f3e";
        ctx.globalAlpha = flash * 0.13;
        ctx.fillRect(0, -field.top, width, field.top + height + field.bottom);
        ctx.globalAlpha = 1;
      }
    },
    pointer(kind, x) {
      if (kind === "down" || kind === "move") aimBasket(state, x);
    },
    key(code, down) {
      if (code === "ArrowLeft") keyDir = down ? -1 : keyDir === -1 ? 0 : keyDir;
      else if (code === "ArrowRight") keyDir = down ? 1 : keyDir === 1 ? 0 : keyDir;
      else return false;
      return true;
    },
  };
}

export { LIVES };
