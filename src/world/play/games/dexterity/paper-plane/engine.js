import { buzz } from "../_kit/feel.js";
import { createCamera, out, part, springy } from "../_kit/moves.js";
import { createParticles } from "../_kit/particles.js";
import { packState, unpackState } from "../_kit/round.js";
import { audioContext, makeSounds, pentatonicRate } from "../_kit/sound.js";
import { drawSprite, handFont, paintedCanvas, paintedField, svgSprites } from "../_kit/sprites.js";
import { FAR_WIDE, LOW_WIDE, PAPERS, POLE, SKIES, SOUNDS, SPRITES, paintFar, paintPole, paintSky, townSprites } from "./art.js";
import { CAT_AT, LIVES, PLANE_AT, THROW, catReach, createFlight, floorOf, holdPlane, legLength, resizeFlight, stepFlight, throwPlane } from "./logic.js";

const HEARTS = ["0", "1", "2", "3"];
const POLES = 380; // px between the poles that carry the wire
const WIRE = 7;
const TRAIL = 30;
const OUCH = { house: "bonk!", lantern: "boing!", cat: "got you!", pigeon: "coo!", roof: "oof!" };
const GLAD = { them: ["for me?", "you wrote!", "aww", "again, again!"], me: ["a letter!", "they wrote back!", "hihi", "one more!"] };
const PUFFS = 7;
const COUNTER = [28, -15]; // where the number of stamps stands
const FLIGHT = 0.42; // seconds a stamp takes to get there

export function createEngine({ ctx, hud, end, scene }) {
  let width = 414;
  let height = 640;
  let field = { top: 0, bottom: 0, dark: false };
  let sprites = null;
  let town = null;
  const towns = {};
  let font = handFont(25);
  let state = createFlight({ width, height });
  let preview = true;
  let clock = 0;
  let pitch = 0;
  // Paper: its nose swings past where it wants to point, its wings give when the wind turns, and it crumples a little at a bump.
  const nose = springy(0, 210, 15);
  const wing = springy(0, 300, 11);
  const crumple = springy(0, 520, 13);
  const view = createCamera();
  const sways = Array.from({ length: 10 }, () => ({ of: 0, swing: springy(0, 30, 1.5), dip: springy(0, 320, 13) })); // one for each gate
  const mail = Array.from({ length: 10 }, () => ({ t: 9, x: 0, y: 0, kind: "stamp", look: 0, value: 0 })); // stamps on their way to the number
  let mailAt = 0;
  let lastVy = 0;
  let lastX = 0;
  let music = 0;
  let endIn = -1;
  let guest = -1; // seconds since the pigeon set off for the plane that came down
  let finger = null;
  let lastScore = -1;
  let lastLives = -1;
  let lastLetters = -1;
  let waved = 0;
  // the sky of this letter, and the one before it while they change over
  let now = { leg: -1 };
  let before = null;
  let fade = 0;
  let glow = null;
  const trailX = new Float64Array(TRAIL), trailY = new Float64Array(TRAIL);
  let trailAt = 0;
  let trailCount = 0;
  const particles = createParticles(72);
  const sounds = makeSounds(SOUNDS);
  const clouds = [
    { x: 40, y: 0.1, far: 0.1, size: 0.9 },
    { x: 300, y: 0.27, far: 0.07, size: 0.62 },
    { x: 520, y: 0.17, far: 0.13, size: 0.74 },
  ];

  const loadTown = async (dark) => {
    towns[dark] ??= svgSprites(townSprites(dark));
    const loaded = await towns[dark];
    if (field.dark === dark || !town) town = loaded;
  };
  const ready = Promise.all([svgSprites(SPRITES), loadTown(typeof document !== "undefined" && document.documentElement.dataset.scheme === "dark")]).then(([loaded]) => {
    sprites = loaded;
  });

  function paintLook(leg) {
    const looks = SKIES[field.dark ? "dark" : "light"], look = looks[leg % looks.length];
    const tall = Math.ceil(height * 0.62 + field.bottom);
    return {
      leg, look, dark: field.dark,
      sky: paintedField(width, height, field, (c, w, h, a) => paintSky(c, w, h, a, look)),
      far: paintedCanvas(FAR_WIDE, tall, (c, w, h) => paintFar(c, w, h, look, look.far, 7 + leg, 0.8, field.dark)),
      near: paintedCanvas(FAR_WIDE, tall, (c, w, h) => (c.translate(0, h * 0.16), paintFar(c, w, h, look, look.near, 91 + leg, 1.25, field.dark))),
      pole: paintedCanvas(POLE, height + 20, (c, w, h) => paintPole(c, h, WIRE + 12, look, field.dark)),
    };
  }
  function changeSky(leg) {
    if (now.leg === leg && now.dark === field.dark) return;
    before = now.sky ? now : null;
    now = paintLook(leg);
    fade = before ? 1 : 0;
  }

  const other = (who) => (who === "me" ? "them" : "me");
  const thrower = () => (state.leg % 2 ? "them" : "me");
  const told = {};
  const tell = (name, value) => {
    if (told[name] !== value) scene(name, (told[name] = value));
  };
  /** What each of the two is doing at their window. */
  function tellScene() {
    const from = thrower(), to = other(from);
    const at = state.mode;
    tell(from, at === "hold" ? "hold" : at === "throw" ? "throw" : at === "fly" && waved > 0 ? "wave" : at === "read" ? "gone" : "wait");
    tell(to, at === "land" ? "reach" : at === "read" ? "read" : "wait");
    tell("paper", state.leg % PAPERS.length);
    tell("from", from);
  }

  function updateHud() {
    // The number grows when the stamp gets there, not before.
    let score = state.score;
    for (const each of mail) if (each.t < FLIGHT) score -= each.value;
    if (score !== lastScore) hud("score", String((lastScore = score)));
    if (state.lives !== lastLives) hud("lives", HEARTS[Math.max(0, (lastLives = state.lives))]);
    if (state.letters !== lastLetters) hud("letters", (lastLetters = state.letters) ? String(state.letters) : "");
  }

  function react() {
    const camera = state.x - width * PLANE_AT;
    for (let i = 0; i < state.eventCount; i++) {
      const event = state.events[i];
      const x = event.x - camera, y = event.y;
      if (event.type === "stamp") {
        const gold = event.kind === "gold";
        particles.burst(x, y, sprites.sparkle, { count: gold ? 9 : 2, speed: gold ? 190 : 90, life: gold ? 0.7 : 0.4, gravity: 200, scale: gold ? 1 : 0.6 });
        if (gold) particles.label(x, y - 34, "+5", 0.9);
        if (gold) sounds.play("gold");
        else sounds.play("stamp", { rate: pentatonicRate(music++), volume: 0.8 });
        buzz(gold ? "medium" : "light");
        crumple.v -= gold ? 7 : 4;
        const thing = state.stampPool.find((one) => one.x === event.x && one.y === event.y);
        Object.assign(mail[mailAt++ % mail.length], { t: 0, x, y, kind: event.kind, look: thing?.look ?? 0, value: event.value });
      } else if (event.type === "heart") {
        particles.burst(x, y, sprites.mini, { count: 6, speed: 130, life: 0.6, gravity: 160 });
        particles.label(x, y - 34, "good as new", 0.9);
        sounds.play("heart");
        buzz("medium");
      } else if (event.type === "bump") {
        particles.burst(x + 12, y, event.kind === "pigeon" ? sprites.feather : sprites.scrap, { count: 7, speed: 170, life: 0.7, gravity: 380 });
        particles.label(x + 8, y - 38, OUCH[event.kind] ?? "oof!", 0.95);
        sounds.play("bump");
        if (event.kind === "pigeon") sounds.play("coo", { rate: 1.3 });
        if (event.kind === "cat") sounds.play("mew");
        buzz("warning");
        music = 0;
        // It stops dead for a breath, crumples and tumbles once; whatever it flew into feels it too.
        crumple.v += 20;
        nose.v += event.kind === "lantern" || event.kind === "roof" ? -9 : 9;
        wing.v += 16;
        if (!state.calm) {
          view.knock(-70, event.kind === "roof" ? 80 : 30);
          view.breath(0.05);
        }
        const at = state.gates.findIndex((gate) => gate.active && Math.abs(gate.x - state.x) < 80);
        if (at >= 0) {
          sways[at].swing.v += 2.6;
          if (event.kind === "house" || event.kind === "cat") sways[at].dip.v += 120;
        }
        if (state.over) sounds.play("over");
      } else if (event.type === "wiggle") sounds.play("mew", { rate: 0.8, volume: 0.5 });
      else if (event.type === "swipe") sounds.play("swipe");
      else if (event.type === "missed") {
        particles.label(x, y, "almost! +2", 0.95);
        buzz("light");
      } else if (event.type === "draft") sounds.play("draft");
      else if (event.type === "throw") {
        sounds.play("throw");
        buzz("medium");
        waved = 1.3;
        trailCount = 0;
      } else if (event.type === "delivered") {
        const words = GLAD[event.kind];
        particles.label(x + 34, y - 118, words[(state.letters >> 1) % words.length], 1.35);
        particles.label(x + 128, y - 40, "+5", 1.1);
        particles.burst(x + 30, y - 40, sprites.mini, { count: 12, speed: 210, life: 1, gravity: 190, spread: 3.4 });
        // a little run of four notes, up to the octave
        const from = audioContext()?.currentTime ?? 0;
        for (let k = 0; k < 4; k++) sounds.play("home", { rate: [1, 1.26, 1.5, 2][k], when: from + k * 0.085, volume: 0.9 });
        buzz("success");
        changeSky(state.letters);
      } else if (event.type === "landed") {
        sounds.play("hold", { volume: 2 });
        guest = 0;
        endIn = 2.05;
      }
    }
  }

  function drift(dt) {
    clock += dt;
    if (fade > 0) fade = Math.max(0, fade - dt / 1.3);
    if (waved > 0) waved -= dt;
    for (const each of mail) if (each.t < FLIGHT) each.t += dt;
    for (let i = 0; i < sways.length; i++) {
      const gate = state.gates[i], one = sways[i];
      if (one.of !== gate.x) {
        one.of = gate.x;
        one.swing.set(0);
        one.dip.set(0);
      }
      // The wind it makes as it goes by.
      if (gate.active && lastX < gate.x && state.x >= gate.x) one.swing.v += 0.55;
      one.swing.step(dt);
      one.dip.step(dt);
    }
    lastX = state.x;
  }

  // ---------- painting ----------
  const wireAt = (x) => {
    const t = (((x % POLES) + POLES) % POLES) / POLES;
    return WIRE + 52 * t * (1 - t);
  };
  /** A strip that goes on for ever, `far` times as fast as the plane. */
  const strip = (canvas, camera, far, wide, y, w = wide) => {
    let x = -((((camera * far) % wide) + wide) % wide);
    for (; x < width; x += wide) ctx.drawImage(canvas, x, y, w, canvas.h);
  };
  function backdrop(set, camera, alpha) {
    if (alpha < 1) ctx.globalAlpha = alpha;
    set.sky.draw(ctx);
    ctx.globalAlpha = alpha * (field.dark ? 0.1 : 0.85);
    for (const cloud of clouds) {
      const span = width + 260, x = ((((cloud.x - camera * cloud.far - clock * 3) % span) + span) % span) - 130;
      ctx.drawImage(sprites.cloud, x, height * cloud.y, 112 * cloud.size, 42 * cloud.size);
    }
    if (set.leg % 4 === 1) {
      const span = width + 900, x = ((((640 - camera * 0.12) % span) + span) % span) - 90;
      ctx.globalAlpha = alpha * (field.dark ? 0.55 : 0.95);
      ctx.drawImage(sprites.balloon, x, height * 0.16 + Math.sin(clock * 0.7) * 5, 53, 74);
    }
    ctx.globalAlpha = alpha;
    strip(set.far, camera, 0.16, FAR_WIDE, height * 0.38);
    strip(set.near, camera, 0.36, FAR_WIDE, height * 0.38);
    ctx.globalAlpha = 1;
  }
  function wire(camera) {
    const from = Math.floor(camera / POLES) * POLES;
    for (let x = from; x < camera + width + POLES; x += POLES) ctx.drawImage(now.pole, x - camera - POLE / 2, -12, POLE, now.pole.h);
    // (The last street's colour goes from the poles as slowly as from the sky.)
    if (fade > 0 && before) {
      ctx.globalAlpha = fade;
      for (let x = from; x < camera + width + POLES; x += POLES) ctx.drawImage(before.pole, x - camera - POLE / 2, -12, POLE, before.pole.h);
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = field.dark ? "#120c22" : "#7a4a52";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = Math.floor(camera / POLES) * POLES; x < camera + width; x += POLES) {
      ctx.moveTo(x - camera, WIRE);
      ctx.quadraticCurveTo(x - camera + POLES / 2, WIRE + 26, x - camera + POLES, WIRE);
    }
    ctx.stroke();
  }
  function lanterns(gate, x, one) {
    const from = wireAt(gate.x);
    const n = Math.max(1, Math.floor((gate.high - from - 4) / 48));
    ctx.save();
    ctx.translate(x, from);
    ctx.rotate(state.calm ? 0 : Math.sin(clock * 1.5 + gate.look * 2) * 0.022 + one.x * 0.5);
    const first = gate.high - from - n * 48 + 2;
    ctx.strokeStyle = field.dark ? "#120c22" : "#46152a";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, first + 4);
    ctx.stroke();
    for (let i = 0; i < n; i++) {
      // Each one swings a little further than the one it hangs from.
      if (i && !state.calm) {
        ctx.translate(0, first + i * 48);
        ctx.rotate(one.x * 0.12 + Math.sin(clock * 1.5 + gate.look * 2 - i * 0.7) * 0.012);
        ctx.translate(0, -first - i * 48);
      }
      const y = first + i * 48;
      if (field.dark) ctx.drawImage(glow, -46, y - 22, 92, 92);
      ctx.drawImage(sprites[LANTERNS[(gate.look + i) % 3]], -21, y, 42, 46);
    }
    ctx.restore();
  }
  function cat(gate, x) {
    const t = gate.catTime, y = gate.low + 2;
    if (t < 0) {
      // It breathes, and now and then looks a little to the side.
      const breath = Math.sin(clock * 2.2 + gate.x) * 0.018;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1 - breath, 1 + breath);
      ctx.drawImage(sprites.catSits, -28, -54, 60, 56);
      ctx.restore();
    } else if (t < CAT_AT) {
      // Down it goes, flatter and flatter, with its behind wiggling.
      const low = out(part(t, 0, 0.2)), last = part(t, CAT_AT - 0.1, 0.1);
      ctx.save();
      ctx.translate(x + Math.sin(t * 46) * 3 * low, y);
      ctx.scale(1 + 0.05 * low + 0.05 * last, 1.12 - 0.12 * low - 0.16 * last);
      ctx.drawImage(sprites.catLow, -33, -44, 66, 45);
      ctx.restore();
    } else {
      const up = catReach(gate);
      if (up > 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1.1 - 0.16 * up, 0.6 + 0.4 * up + (t - CAT_AT < 0.16 ? 0.09 * up : 0));
        ctx.drawImage(sprites.catSwipe, -30, -92, 62, 95);
        ctx.restore();
      } else ctx.drawImage(sprites.catSits, x - 28, y - 54, 60, 56);
    }
  }
  function homeAt(x, y, whose, camera) {
    const left = x - camera - 118;
    if (left > width || left < -190) return;
    ctx.drawImage(town[whose ? "home1" : "home0"], left, y + SILL - 184, 176, 640);
    ctx.drawImage(town[whose ? "sill1" : "sill0"], left + 16, y + SILL - 13, 144, 64);
  }
  const placed = (x, y, camera) => {
    const at = x - camera - 30;
    return at < -90 || at > width + 90 ? "translate(-300px, 0)" : `translate(${at.toFixed(1)}px, ${(y + SILL).toFixed(1)}px)`;
  };

  function trail(camera) {
    if (state.mode === "fly" || state.mode === "land") {
      const last = (trailAt + TRAIL - 1) % TRAIL;
      if (!trailCount || Math.abs(state.x - 30 - trailX[last]) > 9) {
        trailX[trailAt] = state.x - 30 * Math.cos(pitch);
        trailY[trailAt] = state.y - 30 * Math.sin(pitch);
        trailAt = (trailAt + 1) % TRAIL;
        trailCount = Math.min(TRAIL, trailCount + 1);
      }
    }
    if (trailCount < 3) return;
    ctx.strokeStyle = now.look.trail;
    ctx.lineWidth = 3.4;
    ctx.lineCap = "round";
    for (let i = 1; i < trailCount; i++) {
      // the dashes lie still in the air: which ones are drawn goes by where they are
      const a = (trailAt - i + TRAIL) % TRAIL, b = (trailAt - i - 1 + TRAIL) % TRAIL;
      if (Math.floor(trailX[a] / 10) % 2) continue;
      if (i >= trailCount - 1) break;
      ctx.globalAlpha = 0.95 * (1 - i / TRAIL);
      ctx.beginPath();
      ctx.moveTo(trailX[a] - camera, trailY[a]);
      ctx.lineTo(trailX[b] - camera, trailY[b]);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  return {
    ready,
    snapshot: () => (preview || state.over || state.mode === "hold" ? null : packState(state)),
    restore(kept) {
      const fresh = createFlight({ width: kept.width, height: kept.height, calm: kept.calm });
      state = unpackState(fresh, kept);
      state.held = false;
      resizeFlight(state, width, height);
      preview = false;
      changeSky(state.mode === "read" ? state.letters : state.leg);
      fade = 0;
      lastScore = lastLives = lastLetters = -1;
      updateHud();
      tellScene();
    },
    debug: () => state,
    resize(w, h, around) {
      width = w;
      height = h;
      const turned = field.dark !== around.dark || !now.sky;
      field = around;
      font = handFont(25);
      resizeFlight(state, w, h);
      if (turned || !town) loadTown(around.dark).then(() => this.render());
      before = null;
      fade = 0;
      now = paintLook(Math.max(0, now.leg));
      glow ??= paintedCanvas(92, 92, (c) => {
        const g = c.createRadialGradient(46, 46, 4, 46, 46, 46);
        g.addColorStop(0, "rgba(255, 206, 120, 0.55)");
        g.addColorStop(1, "rgba(255, 190, 100, 0)");
        c.fillStyle = g;
        c.fillRect(0, 0, 92, 92);
      });
    },
    reset(settings) {
      preview = !!settings.preview;
      state = createFlight({ width, height, calm: settings.calm });
      particles.clear();
      pitch = waved = music = lastVy = 0;
      for (const each of [nose, wing, crumple]) each.set(0);
      for (const each of mail) each.t = 9;
      view.still();
      lastX = state.x;
      trailCount = 0;
      guest = endIn = -1;
      finger = null;
      changeSky(0);
      fade = 0;
      for (const name in told) delete told[name]; // the frame forgets what was said when a round starts
      lastScore = lastLives = lastLetters = -1;
      updateHud();
      tellScene();
      if (!preview) sounds.warm();
    },
    pace(calm) {
      state.calm = calm;
    },
    resume() {
      // Back in the air: the wind holds it for a moment.
      finger = null;
      holdPlane(state, false);
      if (state.mode === "fly") state.steer = 1;
    },
    idle(dt) {
      drift(dt);
    },
    update(dt) {
      drift(dt);
      dt = view.step(dt);
      if (state.mode === "hold" && state.modeTime > 0.6) throwPlane(state);
      stepFlight(state, dt);
      react();
      const lean = state.mode === "down" ? Math.sin(state.modeTime * 5) * 0.5 : state.mode === "done" ? 0.1 : Math.atan2(state.vy, 210) * 0.86;
      nose.to = lean;
      pitch = nose.step(dt);
      // Its wings feel every change of the wind: down as it's lifted, up as it drops.
      wing.v += Math.max(-60, Math.min(60, (state.vy - lastVy) * 0.12));
      lastVy = state.vy;
      wing.step(dt);
      crumple.step(dt);
      particles.update(dt);
      if (guest >= 0) {
        const was = guest;
        guest += dt;
        if (was < 0.95 && guest >= 0.95) {
          sounds.play("coo");
          buzz("light");
          crumple.v += 12;
        }
      }
      updateHud();
      tellScene();
      if (endIn >= 0 && (endIn -= dt) < 0) end({ score: state.score, letters: state.letters, stamps: state.stamps });
    },
    render() {
      if (!now.sky) return;
      if (!sprites || !town) return void now.sky.draw(ctx);
      const camera = state.x - width * PLANE_AT, floor = floorOf(state);
      const ship = width * PLANE_AT;
      backdrop(now, camera, 1);
      if (fade > 0 && before) backdrop(before, camera, fade);
      ctx.save();
      ctx.translate(view.x, view.y);
      wire(camera);

      // chimneys with warm air over them
      for (const draft of state.drafts) {
        const x = draft.x - camera;
        if (!draft.active || x < -60 || x > width + 60) continue;
        const high = draft.top - 90;
        for (let i = 0; i < PUFFS; i++) {
          const t = (clock * 0.34 + i / PUFFS) % 1;
          drawSprite(ctx, sprites.puff, x + Math.sin(t * 9 + i) * 9 * t, draft.top - 16 - t * high, 0, 0.42 + t * 1.15, 0.42 + t * 1.15, (field.dark ? 0.3 : 0.75) * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.06)));
        }
        ctx.drawImage(town.chimney, x - 26, draft.top - 14, 52, 62);
      }
      homeAt(state.homeX, state.homeY, state.leg % 2, camera);
      homeAt(state.goalX, state.goalY, (state.leg + 1) % 2, camera);
      for (let i = 0; i < state.gates.length; i++) {
        const gate = state.gates[i], x = gate.x - camera;
        if (!gate.active || !gate.low || x < -70 || x > width + 70) continue;
        const dip = sways[i].dip.x;
        ctx.save();
        ctx.translate(0, dip);
        ctx.drawImage(town[HOUSES[gate.look]], x - 52, gate.low - 14, 104, 640);
        if (gate.cat) cat(gate, x);
        ctx.restore();
      }
      strip(town.lows, camera, 1, LOW_WIDE, floor - 34, LOW_WIDE + 6);
      for (let i = 0; i < state.gates.length; i++) {
        const gate = state.gates[i], x = gate.x - camera;
        if (gate.active && gate.high && x > -60 && x < width + 60) lanterns(gate, x, sways[i].swing);
      }

      for (const thing of state.stampPool) {
        const x = thing.x - camera;
        if (!thing.active || x < -30 || x > width + 30) continue;
        const bob = Math.sin(clock * 2.6 + thing.x * 0.02) * 3;
        const sprite = thing.kind === "stamp" ? sprites[STAMPS[thing.look]] : sprites[thing.kind];
        const big = thing.kind === "stamp" ? 0.88 : 1.04;
        drawSprite(ctx, sprite, x, thing.y + bob, Math.sin(clock * 1.7 + thing.x) * 0.12, big, big);
      }
      for (const bird of state.birds) {
        const x = bird.x - camera;
        if (!bird.active || x < -40 || x > width + 40) continue;
        drawSprite(ctx, Math.sin(clock * 17 + bird.phase) > 0 ? sprites.birdUp : sprites.birdDown, x, bird.y, bird.shy ? 0.4 : 0, 0.92, 0.92);
      }

      trail(camera);
      if (state.mode === "fly" || state.mode === "land" || state.mode === "down" || state.mode === "done") {
        const worn = Math.min(2, LIVES - state.lives), sprite = sprites[`plane${state.leg % PAPERS.length}${worn}`];
        const spin = state.loop > 0 ? -(1 - state.loop) * Math.PI * 2 : 0;
        const flat = Math.max(-0.6, Math.min(1, crumple.x)), flap = Math.max(-0.5, Math.min(0.5, wing.x * 0.35));
        // Still shaken from the bump: its wings flutter until it has caught itself.
        const flutter = state.hurt > 0 && !state.over ? Math.sin(clock * 34) * 0.13 * Math.min(1, state.hurt) : 0;
        drawSprite(ctx, sprite, ship, state.y + (state.mode === "fly" ? Math.sin(clock * 4) * 1.2 : 0), pitch + spin, 0.92 * (1 - flat * 0.26), 0.92 * (state.mode === "done" && guest > 0.95 ? 0.9 : 1) * (1 + flat * 0.2 - flap + flutter));
      }
      if (guest > 0.3) {
        // Somebody comes to see what's become of it, and sits down.
        const t = Math.min(1, (guest - 0.3) / 0.65), left = (1 - t) * (1 - t);
        if (t < 1) drawSprite(ctx, Math.sin(clock * 26) > 0 ? sprites.birdUp : sprites.birdDown, ship + left * 190, state.y - 32 - left * 170, -0.12, 0.92, 0.92);
        else drawSprite(ctx, sprites.birdSits, ship + 2, state.y - 31 + (guest < 1.1 ? 3 : 0), 0, 1, 1);
      }
      // A stamp it has picked up goes to be counted: a hop, and off to the number.
      for (const each of mail) {
        if (each.t >= FLIGHT) continue;
        const t = each.t / FLIGHT, on = t * t * (1.6 * t - 0.6), size = (each.kind === "gold" ? 1.04 : 0.88) * (1 - Math.max(0, on) * 0.5);
        drawSprite(ctx, each.kind === "gold" ? sprites.gold : sprites[STAMPS[each.look]], each.x + (COUNTER[0] - each.x) * on, each.y + (COUNTER[1] - each.y) * on - Math.sin(t * Math.PI) * 26, t * -1.2, size, size);
      }
      particles.draw(ctx, font, field.dark ? "#fff1ee" : "#46152a", field.dark ? "#2a1822" : "#fffaf7");
      ctx.restore();

      // The two of them at their windows, and how far the letter has come.
      const from = thrower();
      const here = placed(state.homeX, state.homeY, camera);
      scene(PLACES[from], here);
      scene(PLACES[other(from)], placed(state.goalX, state.goalY, camera));
      // Before the first touch it may stand still (less motion): then this is all the window hears.
      if (state.mode === "hold") tell("spot", here);
      const flown = state.mode === "read" ? 1 : Math.max(0, Math.min(1, (state.x - state.homeX) / (legLength(state.leg) - 60)));
      scene("style:mark", `translateX(${((from === "me" ? flown : 1 - flown) * 100).toFixed(1)}%)`);
    },
    pointer(kind, x, y, id) {
      if (kind === "down") {
        finger = id;
        if (state.mode === "hold") throwPlane(state);
        if (state.mode === "fly" && !state.held) sounds.play("hold");
        holdPlane(state, true);
      } else if (kind === "up" && id === finger) {
        finger = null;
        holdPlane(state, false);
      }
    },
    key(code, down) {
      if (code !== "Space" && code !== "ArrowUp" && code !== "Enter") return false;
      if (down && state.mode === "hold") throwPlane(state);
      holdPlane(state, down);
      return true;
    },
  };
}

const SILL = 28; // from the plane at a window down to its sill
const HOUSES = ["house0", "house1", "house2", "house3"];
const LANTERNS = ["lantern0", "lantern1", "lantern2"];
const STAMPS = ["stamp0", "stamp1", "stamp2", "stamp3"];
const PLACES = { me: "style:me", them: "style:them" };
export { THROW };
