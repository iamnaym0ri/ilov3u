import { buzz } from "../_kit/feel.js";
import { createCamera, give, out, part, pop, springy } from "../_kit/moves.js";
import { createParticles } from "../_kit/particles.js";
import { makeSounds, pentatonicRate } from "../_kit/sound.js";
import { packState, unpackState } from "../_kit/round.js";
import { drawSprite, handFont, paintedField, svgSprite, svgSprites } from "../_kit/sprites.js";
import { BOUGH, SOUNDS, paintMeadow } from "./art.js";
import { SPRITES, branch } from "./sprites.jsx";
import { LIVES, aimBasket, createPetals, resizePetals, spawn, stepPetals } from "./logic.js";

const HEARTS = ["0", "1", "2", "3"];
const LABELS = { 1: "+1", 2: "+2", 5: "+5" };
// where caught petals settle in the basket: [x, y, rotation] from its centre
const PILE = [[-24, -24, 0.4], [6, -25, -0.6], [28, -23, 1.2], [-8, -30, 2.1], [18, -31, 0.2], [-32, -29, -1], [2, -37, 0.9], [-18, -36, 1.7], [32, -30, -0.3]];
const TUCK = 0.3; // seconds a caught one takes to slip in behind the rim
const LIE = 2.6; // how long one that was missed lies in the grass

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
  let bough = null, boughDark = null;
  // The basket hangs on the finger by springs of its own: it leans into the way it's drawn and swings past, it gives when something
  // lands in it, and it's put down from above when a round begins. (Where it catches is the rules' business: logic.js.)
  const lean = springy(0, 210, 9);
  const flat = springy(0, 480, 15);
  const drop = springy(0, 260, 15);
  const rustle = springy(0, 60, 2.6); // the boughs
  const camera = createCamera();
  let lastX = null;
  let pileHop = 9;
  const lying = Array.from({ length: 10 }, () => ({ t: 0, x: 0, y: 0, rot: 0, kind: "lilac" }));
  let lieAt = 0;
  const burr = { t: 9, x: 0, y: 0, vx: 0, vy: 0, rot: 0 }; // the one that pricked, springing off again
  let spill = 9;
  let over = 1; // the side it tips to: where there is room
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
        // It weighs something: down with the rim, and over to the side it fell on.
        const star = event.kind === "star";
        flat.v += star || event.kind === "heart" ? 17 : 10;
        lean.v += ((event.x - state.basket.x) / state.basket.w) * 3.2;
        pileHop = 0;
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
        // The basket jumps back from it, a few petals fly out, and the prickle hops off into the grass.
        const side = state.basket.x > width - 90 ? 1 : state.basket.x < 90 ? -1 : event.x < state.basket.x ? 1 : -1;
        if (gladFor > 0) gladFor = 0.01;
        flat.v -= 15;
        lean.v += side * 7;
        pileHop = 0;
        Object.assign(burr, { t: 0, x: event.x, y: event.y - 6, vx: -side * 130, vy: -330, rot: 0 });
        if (!state.calm) {
          camera.knock(side * 90, 60);
          camera.breath(0.05);
        }
        particles.label(event.x, event.y - 46, "ouch!", 0.9);
        particles.burst(state.basket.x, event.y - 10, sprites.lilac, { count: 2, speed: 230, life: 0.8, gravity: 520, spread: 1.7, scale: 0.8 });
        particles.burst(state.basket.x, event.y - 10, sprites.sakura, { count: 3, speed: 230, life: 0.8, gravity: 520, spread: 2, scale: 0.8 });
      } else if (event.type === "miss") {
        music = 0;
      } else if (event.type === "flurry") {
        sounds.play("flurry");
        rustle.v += 1.1;
        particles.label(width / 2, 104, "a little flurry!", 1.4);
      } else if (event.type === "over") {
        sounds.play("over");
        // It tips over and everything in it is carried off by the wind.
        overIn = 0.95;
        spill = 0;
        over = state.basket.x > width / 2 ? -1 : 1;
      }
    }
  }

  /** Everything that only moves for the eye. */
  function swing(dt) {
    const { basket } = state;
    const speed = lastX === null ? 0 : (basket.x - lastX) / Math.max(dt, 0.004);
    lastX = basket.x;
    lean.to = Math.max(-0.3, Math.min(0.3, speed / 2100)) + (spill < 5 ? 1.25 * over : 0);
    lean.step(dt);
    flat.step(dt);
    drop.step(dt);
    pileHop += dt;
    for (const lie of lying) if (lie.t > 0) lie.t -= dt;
    if (burr.t < 3) {
      burr.t += dt;
      burr.vy += 900 * dt;
      burr.x += burr.vx * dt;
      burr.y += burr.vy * dt;
      burr.rot += burr.vx * 0.06 * dt;
      const floor = height - 14;
      if (burr.y > floor && burr.vy > 0) {
        burr.y = floor;
        burr.vy *= -0.42;
      }
    }
    // One that got past the basket lies down in the grass, each a little further on.
    for (let i = 0; i < state.items.length; i++) {
      const item = state.items[i];
      if (!item.active) continue;
      const floor = grass(i);
      if (item.prevY < floor && item.y >= floor && item.kind !== "thorn") Object.assign(lying[lieAt++ % lying.length], { t: LIE, x: item.x, y: floor, rot: item.rot % 6.28, kind: item.kind });
    }
    if (spill < 5) {
      if (spill === 0 && sprites)
        for (const kind of ["lilac", "sakura", "bit"])
          particles.burst(basket.x + 40 * over, basket.y - 4, sprites[kind], { count: kind === "bit" ? 6 : Math.min(5, 1 + Math.floor(state.caught / 8)), speed: 260, life: 1.1, gravity: 170, spread: 1.5, angle: over > 0 ? -0.8 : -2.34, scale: 0.9 });
      spill += dt;
    }
  }
  const grass = (i) => state.basket.y + 48 + ((i * 37) % 23);

  function drift(dt) {
    clock += dt;
    if (!state.calm && Math.sin(clock * 0.37) > 0.995) rustle.v += dt * 1.6;
    rustle.step(dt);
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
      meadow = paintedField(w, h, around, paintMeadow);
      if (boughDark !== around.dark) {
        boughDark = around.dark;
        svgSprite(branch(around.dark), BOUGH.w, BOUGH.h).then((made) => boughDark === around.dark && (bough = made), () => {});
      }
      lastX = null;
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
      gladFor = 0;
      lastX = null;
      spill = burr.t = 9;
      for (const lie of lying) lie.t = 0;
      lean.set(0);
      flat.set(0);
      camera.still();
      // The first touch lifts the basket: a hop, and it's yours.
      drop.set(0);
      if (!preview && !settings.calm) {
        drop.v = -620;
        flat.v = -9;
      }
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
      dt = camera.step(dt);
      for (const tuck of tucks) if (tuck.t > 0) tuck.t -= dt;
      if (overIn >= 0) {
        overIn -= dt;
        swing(dt);
        particles.update(dt);
        if (overIn < 0) end({ score: state.score, caught: state.caught, bestStreak: state.bestStreak, time: state.time });
        return;
      }
      stepPetals(state, dt);
      react();
      swing(dt);
      particles.update(dt);
      updateHud();
    },
    render() {
      if (!meadow) return;
      meadow.draw(ctx);
      if (!sprites) return;
      ctx.save();
      ctx.translate(camera.x, camera.y);
      if (field.dark) ctx.globalAlpha = 0.14;
      for (let i = 0; i < clouds.length; i++) {
        const cloud = clouds[i];
        ctx.drawImage(sprites.cloud, cloud.x - 56 * cloud.scale, cloud.y, 112 * cloud.scale, 42 * cloud.scale);
      }
      ctx.globalAlpha = 1;
      const { basket } = state;
      // the boughs, each from its own corner
      const wave = rustle.x * 0.5;
      for (const flip of [1, -1]) {
        ctx.save();
        ctx.translate(flip > 0 ? 0 : width, 26);
        ctx.scale(flip > 0 ? 1 : -0.88, flip > 0 ? 1 : 0.88);
        ctx.rotate(wave * 0.16 + Math.sin(clock * 0.9 + flip) * 0.008);
        if (bough) ctx.drawImage(bough, -BOUGH.x, -BOUGH.y - 4, BOUGH.w, BOUGH.h);
        ctx.restore();
      }
      // what got past lies in the grass for a while
      for (const lie of lying) {
        if (lie.t <= 0) continue;
        const down = LIE - lie.t;
        drawSprite(ctx, sprites[lie.kind], lie.x, lie.y + 3, lie.rot * 0.3, 0.86 + give(down) * 0.12, 0.5 - give(down) * 0.12, Math.min(1, lie.t / 0.7));
      }
      const up = drop.x;
      ctx.fillStyle = field.dark ? "rgba(0, 0, 0, 0.26)" : "rgba(40, 60, 40, 0.18)";
      ctx.beginPath();
      ctx.ellipse(basket.x + 4, basket.y + 34, 50 + up * 0.35, 8 + up * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
      const press = Math.max(-0.9, Math.min(1.1, flat.x * 1.5));
      // While it's still getting over the prickle it shivers.
      const shiver = state.hurt > 0 ? Math.sin(state.hurt * 42) * 0.045 * state.hurt : 0;
      // The falling things pass between the back of the basket and its front.
      const inBasket = () => {
        ctx.save();
        ctx.translate(basket.x, basket.y + 32 + up);
        // It stands on one of its edges when it leans.
        const tilt = lean.x + shiver;
        const edge = Math.max(-30, Math.min(30, tilt * 150));
        ctx.translate(edge, 0);
        ctx.rotate(tilt);
        ctx.translate(-edge, 0);
        ctx.scale(1 + press * 0.1, 1 - press * 0.14);
        ctx.translate(0, -30);
      };
      inBasket();
      ctx.drawImage(sprites.basketBack, -54, -47, 108, 34);
      // what's been caught so far looks over the rim, and hops when something lands on it
      const pile = spill < 5 ? 0 : Math.min(PILE.length, Math.floor(state.caught / 3));
      for (let i = pile - 1; i >= 0; i--) {
        const spot = PILE[i];
        const hop = Math.max(0, Math.sin(part(pileHop, 0.05 + (i % 3) * 0.03, 0.26) * Math.PI)) * (6 + (i % 4) * 2);
        drawSprite(ctx, i % 2 ? sprites.sakura : sprites.lilac, spot[0], spot[1] - hop, spot[2] + hop * 0.03, 0.85);
      }
      ctx.restore();
      for (let i = 0; i < state.items.length; i++) {
        const item = state.items[i];
        if (!item.active) continue;
        if (item.kind !== "thorn" && item.y > grass(i)) continue;
        // it opens as it leaves the bough; then it sails: over to the side it's drifting to, flat for a breath where it turns
        const open = 0.15 + 0.85 * pop(item.age / 0.32);
        const swim = Math.cos(item.phase + item.age * item.rate); // 1 and -1: in the middle of its swing, 0: where it turns
        let turn = 1, tall = 1, rot = item.rot;
        if (item.kind === "sakura") {
          rot = item.rot * 0.35 + swim * 0.75;
          turn = 0.62 + 0.38 * Math.abs(swim);
        } else if (item.kind === "lilac") {
          rot = item.rot * 0.5 + swim * 0.5;
          tall = 0.8 + 0.2 * Math.abs(swim);
        } else if (item.kind === "thorn") tall = turn = 1 + Math.sin(item.age * 9) * 0.03;
        else {
          rot = Math.sin(item.age * 2.6) * 0.28;
          const beat = item.kind === "heart" ? Math.max(0, Math.sin(item.age * 5.5)) ** 6 * 0.16 : 0;
          tall = turn = 1.08 + beat;
          if (item.kind === "star")
            for (let k = 0; k < 2; k++) {
              const t = (item.age * 1.1 + k * 0.5) % 1;
              drawSprite(ctx, sprites.sparkle, item.x + Math.sin(k * 4 + item.age * 2) * 11, item.y - 16 - t * 34, t * 2, 0.75 * (1 - t), 0.75 * (1 - t), 1 - t);
            }
        }
        drawSprite(ctx, sprites[item.kind], item.x, item.y, rot, open * turn, open * tall);
      }
      inBasket();
      for (const tuck of tucks) {
        if (tuck.t <= 0) continue;
        // Over the rim with a last little hop, and down behind it.
        const into = 1 - tuck.t / TUCK;
        const hop = Math.sin(Math.min(1, into * 1.7) * Math.PI) * 9;
        drawSprite(ctx, sprites[tuck.kind], tuck.x * (1 - out(into) * 0.55), -24 - hop + into * into * 34, tuck.rot + into * 1.4, 1 - into * 0.2);
      }
      ctx.drawImage(sprites.basket, -54, -33, 108, 65);
      ctx.restore();
      if (burr.t < 1.6) drawSprite(ctx, sprites.thorn, burr.x, burr.y, burr.rot, 1, 1, 1 - part(burr.t, 1.1, 0.5));
      particles.draw(ctx, font, field.dark ? "#fff1ee" : "#46152a", field.dark ? "#2a1822" : "#fffaf7");
      ctx.restore();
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
