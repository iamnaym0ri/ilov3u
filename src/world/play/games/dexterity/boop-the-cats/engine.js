import { buzz } from "../_kit/feel.js";
import { stillness } from "../../_solo/motion.js";
import { createCamera, out, part, pop, springy } from "../_kit/moves.js";
import { createParticles } from "../_kit/particles.js";
import { makeSounds, pentatonicRate } from "../_kit/sound.js";
import { packState, unpackState } from "../_kit/round.js";
import { drawSprite, handFont, paintedCanvas, paintedField, svgSprites } from "../_kit/sprites.js";
import { FACE, PLANK, POST, SOUNDS, SPRITES, boxLook, byNight, paintPlank, paintWall } from "./art.js";
import { CELLS, boop, createBoop, stepBoop } from "./logic.js";

const COLS = 3;
const ROWS = 3;
const TOP = 6;
const BOTTOM = 12;
const WORDS = ["boop!", "mrrp!", "nya~", "prrr", "boop ♡", "mew!"];
const FRONTS = Array.from({ length: CELLS }, (_, i) => `boxFront${i}`);
const BACKS = Array.from({ length: CELLS }, (_, i) => `boxBack${boxLook(i).card}`);
const SECONDS = Array.from({ length: 61 }, (_, s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
const COMBOS = Array.from({ length: 100 }, (_, n) => (n >= 3 ? `×${n}` : ""));

// Who looks out of which box when everybody comes up at the end.
const ALL = ["grey", "calico", "black", "black", "chonk", "calico", "calico", "grey", "chonk"];

export function createEngine({ ctx, hud, end }) {
  let width = 414;
  let height = 700;
  let sprites = null;
  let field = { top: 0, bottom: 0, dark: false };
  let wall = null;
  let plank = null;
  let font = handFont(26);
  let small = handFont(20);
  let preview = false;
  let state = createBoop({});
  let overIn = -1;
  let word = 0;
  let lastScore = -1;
  let lastSecond = -1;
  let lastCombo = -1;
  let clock = 0;
  const particles = createParticles(64);
  const sounds = makeSounds(SOUNDS);
  // per-box layout, recomputed on resize: centre x, rim y, scale, and the tap area
  const boxes = Array.from({ length: CELLS }, () => ({ x: 0, rim: 0, scale: 1, left: 0, top: 0, right: 0, bottom: 0, foot: 0,
    // What only moves for the eye (what counts is in logic.js): how far the cat is out, how flat the box and the head are, how the
    // head leans, and the ring where the finger came down.
    kind: "calico", was: "empty", out: springy(0, 620, 25), flat: springy(0, 620, 17), head: springy(0, 520, 15), lean: springy(0, 230, 11), ring: 9, blink: 0, wait: 0 }));
  const camera = createCamera();
  let finale = 9;

  let night = null; // the boxes by lamplight
  let looks = null; // kind → { open, happy, wow, grumpy, paws }, so drawing never builds names
  const ready = svgSprites(SPRITES).then((loaded) => {
    sprites = loaded;
    night = Object.fromEntries([...new Set([...FRONTS, ...BACKS])].map((name) => [name, byNight(loaded[name])]));
    looks = {};
    for (const kind of ["calico", "grey", "black", "chonk", "sleepy"]) {
      looks[kind] = {
        open: loaded[`${kind}.open`],
        happy: loaded[`${kind}.happy`] ?? loaded[`${kind}.open`],
        squeeze: loaded[`${kind}.squeeze`] ?? loaded[`${kind}.open`],
        blink: loaded[`${kind}.blink`] ?? loaded[`${kind}.open`],
        wow: loaded[`${kind}.wow`] ?? loaded[`${kind}.open`],
        grumpy: loaded[`${kind}.grumpy`] ?? loaded[`${kind}.open`],
        paws: loaded[`${kind}.paws`],
      };
    }
  });

  function layout() {
    const rowHeight = (height - TOP - BOTTOM) / ROWS;
    const colWidth = (width - POST * 2) / COLS;
    // A whole head and a good piece of box have to fit between two planks.
    const scale = Math.min((colWidth - 8) / 132, (rowHeight - PLANK) / 156, 1.2);
    for (let i = 0; i < CELLS; i++) {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const box = boxes[i];
      box.scale = scale;
      box.x = POST + colWidth * (col + 0.5);
      const rowBottom = TOP + rowHeight * (row + 1);
      box.foot = rowBottom - PLANK;
      box.rim = Math.max(rowBottom - PLANK - 124 * scale, rowBottom - rowHeight + 104 * scale);
      box.left = (width / COLS) * col;
      box.right = box.left + width / COLS;
      box.top = TOP + rowHeight * row;
      box.bottom = rowBottom;
    }
  }

  function updateHud() {
    if (state.score !== lastScore) hud("score", String((lastScore = state.score)));
    const second = Math.max(0, Math.ceil(state.length - state.time));
    if (second !== lastSecond) hud("time", SECONDS[Math.min(60, (lastSecond = second))]);
    const combo = Math.min(99, state.combo);
    if (combo !== lastCombo) hud("combo", COMBOS[(lastCombo = combo)]);
  }

  function react() {
    for (let i = 0; i < state.eventCount; i++) {
      const event = state.events[i];
      const box = boxes[event.cell];
      if (event.type === "boop") {
        hit(box, 1);
        particles.burst(box.x, box.rim - 64 * box.scale, sprites.heart, { count: 3, speed: 120, life: 0.75, gravity: -40, scale: 0.8, spread: 1.4 });
        particles.burst(box.x, box.rim - 50 * box.scale, sprites.sparkle, { count: 5, speed: 150, life: 0.5, gravity: 200 });
        particles.label(box.x, box.rim - 96 * box.scale, event.value > 1 ? `+${event.value}` : WORDS[word++ % WORDS.length]);
        sounds.play("boop", { rate: pentatonicRate(Math.min(10, state.combo - 1)), volume: 0.9 });
        buzz("light");
      } else if (event.type === "nudge") {
        hit(box, 1.35);
        particles.burst(box.x, box.rim - 50 * box.scale, sprites.puff, { count: 4, speed: 90, life: 0.4, gravity: 0 });
        particles.label(box.x, box.rim - 96 * box.scale, "once more!", 0.6);
        sounds.play("nudge");
        buzz("light");
      } else if (event.type === "woke") {
        // It shakes its head at you, and later goes down with its nose in the air.
        box.lean.v += 5.5;
        box.head.v += 7;
        particles.label(box.x, box.rim - 96 * box.scale, "hmph! −1", 1);
        sounds.play("grumble");
        buzz("warning");
      } else if (event.type === "pop") {
        sounds.play("pop", { rate: 0.9 + (event.cell % 3) * 0.1 });
      } else if (event.type === "over") {
        sounds.play("over");
        overIn = 1.15;
        finale = 0;
      }
    }
  }

  /** On the nose: flat for a breath, the box gives with it, and for the big one the whole shelf feels it. */
  function hit(box, hard) {
    box.head.v += 24 * hard;
    box.flat.v += 11 * hard;
    box.ring = 0;
    box.lean.v += (box.lean.x > 0 ? -1 : 1) * 1.6;
    if (state.calm) return;
    camera.breath(0.04);
    if (box.kind !== "chonk") return;
    camera.knock(0, 90);
    for (const other of boxes) if (other !== box && other.foot === box.foot) other.flat.v -= 6;
  }

  /** The cats and boxes follow what the rules say, each on its own springs. */
  function act(dt) {
    if (finale < 5) finale += dt;
    for (let i = 0; i < CELLS; i++) {
      const box = boxes[i], cell = state.cells[i];
      let { mode } = cell;
      if (finale < 5) {
        // Time's up: one after another they all look out once more (whoever sleeps goes on sleeping).
        if (finale > 0.12 + (((i * 5) % 9) * 0.045)) {
          if (mode === "empty" || mode === "hiding" || (box.out.x < 0.2 && mode !== "up")) {
            if (box.was !== "all") box.kind = ALL[i];
          }
          mode = "all";
        } else if (mode === "empty") mode = "empty";
      }
      if (mode !== "empty" && mode !== "all") box.kind = cell.kind;
      if (mode !== box.was) {
        if (mode === "rising" || mode === "all") {
          // Out it comes: the box stretches with it, and it's a little to one side.
          box.flat.v -= 9;
          box.lean.x = ((i * 7 + word) % 2 ? 1 : -1) * 0.16;
          box.lean.v = 0;
        } else if (mode === "hiding") box.flat.v += 5;
        box.was = mode;
      }
      const nearly = mode === "up" && cell.t > cell.stay - 0.2;
      box.out.to =
        mode === "all" || mode === "rising" ? 1
        : mode === "up" ? (nearly ? 0.86 : 1)
        : mode === "booped" ? (cell.t > 0.38 ? 1.16 : 1)
        : mode === "grumpy" ? (cell.t > 0.5 ? 0.8 : 1)
        : -0.12;
      box.lean.to = mode === "grumpy" ? 0.13 : mode === "up" && !nearly ? Math.sin(clock * 0.9 + i * 1.9) * 0.045 : 0;
      if (box.wait > 0) {
        box.wait -= dt;
        box.out.to = -0.12;
      }
      if (state.calm && stillness()) {
        box.out.set(box.out.to);
        box.lean.set(box.lean.to);
      } else {
        box.out.step(dt);
        box.lean.step(dt);
      }
      box.flat.step(dt);
      box.head.step(dt);
      box.ring += dt;
      if (box.blink > 0) box.blink -= dt;
      else if (mode === "up" && Math.random() < dt * 0.35) box.blink = 0.12;
    }
  }

  function cellAt(x, y) {
    for (let i = 0; i < CELLS; i++) {
      const box = boxes[i];
      if (x >= box.left && x < box.right && y >= box.top && y < box.bottom) return i;
    }
    return -1;
  }

  return {
    ready,
    // The round as it is, to keep on the phone; null once it's over (its end is on its way).
    snapshot: () => (state.over || overIn >= 0 ? null : packState(state)),
    restore(kept) {
      preview = false;
      unpackState(state, kept);
      state.eventCount = 0;
      for (let i = 0; i < CELLS; i++) {
        const { mode, kind } = state.cells[i];
        boxes[i].was = mode;
        boxes[i].kind = kind;
        boxes[i].wait = 0;
        boxes[i].out.set(mode === "empty" ? -0.12 : 1);
      }
      updateHud();
    },
    debug: () => ({ ...state, boxes }),
    resize(w, h, around) {
      width = w;
      height = h;
      field = around;
      font = handFont(26);
      small = handFont(20);
      layout();
      wall = paintedField(w, h, around, paintWall([boxes[0].foot, boxes[3].foot, boxes[6].foot], boxes));
      plank = paintedCanvas(w, PLANK, (c, ww, hh) => paintPlank(c, ww, hh, around.dark, boxes.slice(0, COLS)));
    },
    reset(settings) {
      // The ones already looking out when the first touch comes stay: that touch can be a boop.
      const out = preview && !settings.preview ? state.cells : null;
      state = createBoop({ calm: settings.calm });
      particles.clear();
      overIn = -1;
      finale = 9;
      camera.still();
      word = 0;
      lastScore = lastSecond = lastCombo = -1;
      preview = !!settings.preview;
      if (preview)
        for (const [i, kind] of [[1, "calico"], [3, "black"], [5, "sleepy"], [7, "chonk"]]) Object.assign(state.cells[i], { mode: "up", kind, lift: 1, stay: 1.6, left: kind === "chonk" ? 2 : 1 });
      else {
        if (out) out.forEach((cell, i) => cell.mode === "up" && boxes[i].out.x > 0.4 && Object.assign(state.cells[i], cell, { t: 0, stay: 1.2 + (i % 3) * 0.3 }));
        sounds.warm();
      }
      for (let i = 0; i < CELLS; i++) {
        const box = boxes[i], up = state.cells[i].mode !== "empty";
        box.was = up ? "up" : "empty";
        if (up) box.kind = state.cells[i].kind;
        // The first few come up one after the other as the shelves come into view; after a round they all duck down again.
        if (preview) box.out.set(up && stillness() ? 1 : -0.12);
        box.wait = up && preview && !stillness() ? 0.1 + i * 0.045 : 0;
        for (const each of [box.flat, box.head, box.lean]) each.set(0);
        box.ring = 9;
      }
      updateHud();
    },
    pace(calm) {
      state.calm = calm;
    },
    idle(dt) {
      clock += dt;
      act(dt);
    },
    update(dt) {
      clock += dt;
      dt = camera.step(dt);
      if (overIn >= 0) {
        overIn -= dt;
        act(dt);
        if (finale > 0.5 && finale - dt <= 0.5) for (const i of [0, 2, 4, 6, 8]) particles.burst(boxes[i].x, boxes[i].rim - 80 * boxes[i].scale, sprites.heart, { count: 3, speed: 150, life: 0.9, gravity: 60, scale: 0.8, spread: 1.6 });
        particles.update(dt);
        if (overIn < 0) end({ score: state.score, boops: state.boops, missed: state.missed, woke: state.woke, bestCombo: state.bestCombo });
        return;
      }
      stepBoop(state, dt);
      react();
      particles.update(dt);
      act(dt);
      updateHud();
    },
    render() {
      if (!wall) return;
      wall.draw(ctx);
      if (!sprites) return;
      ctx.save();
      ctx.translate(camera.x, camera.y);
      for (let i = 0; i < CELLS; i++) {
        drawBox(i);
        if (i % COLS === COLS - 1) ctx.drawImage(plank, 0, boxes[i].foot, width, PLANK);
      }
      particles.draw(ctx, font, field.dark ? "#fff1ee" : "#46152a", field.dark ? "#2a1822" : "#fffaf7");
      ctx.restore();
    },
    pointer(kind, x, y) {
      if (kind !== "down") return;
      const index = cellAt(x, y);
      if (index < 0) return;
      knock(index);
    },
    key(code, down) {
      // 1–9 on a keyboard, laid out like a phone keypad (for testing on a computer)
      const n = /^Digit([1-9])$/.exec(code)?.[1] ?? /^Numpad([1-9])$/.exec(code)?.[1];
      if (!n) return false;
      if (down) {
        knock(Number(n) - 1);
      }
      return true;
    },
  };

  function knock(index) {
    // An empty box answers too: it gives, and a bit of dust comes out.
    const done = boop(state, index);
    if (!done) {
      const box = boxes[index];
      box.flat.v += 9;
      if (box.was === "empty") particles.burst(box.x, box.rim, sprites.puff, { count: 2, speed: 60, life: 0.4, gravity: -20, scale: 0.7, spread: 1.6 });
    }
    react();
  }

  function drawBox(i) {
    const box = boxes[i];
    const s = box.scale;
    const flat = Math.max(-0.9, Math.min(1.2, box.flat.x * 1.6));
    const rim = box.rim + flat * 9 * s;
    const wide = s * (1 + flat * 0.03);
    const cardboard = field.dark ? night : sprites;
    const back = cardboard[BACKS[i]];
    const front = cardboard[FRONTS[i]];
    ctx.drawImage(back, box.x - (back.w * wide) / 2, rim + 2 * s - back.h * s, back.w * wide, back.h * s);
    const lift = box.out.x;
    const look = looks[box.kind];
    const asleep = box.kind === "sleepy";
    if (lift > 0.03) {
      // How fast it's going makes it long; a finger on the nose makes it flat. It always stands on its chin, behind the rim.
      const hit = Math.max(-0.7, Math.min(1.25, box.head.x * 1.7));
      const long = Math.max(-0.12, Math.min(0.3, box.out.v * 0.022)) + Math.max(0, lift - 1) * 0.8;
      const breathe = box.was === "up" ? Math.sin(clock * (asleep ? 2.4 : 3.4) + i) * (asleep ? 0.022 : 0.012) : 0;
      const chin = rim + (87 - 82 * Math.min(1, lift)) * s;
      ctx.save();
      ctx.beginPath();
      ctx.rect(box.x - 96 * s, rim - 170 * s, 192 * s, 172 * s);
      ctx.clip();
      ctx.translate(box.x, chin);
      ctx.rotate(box.lean.x);
      ctx.scale(s * 1.06 * (1 + hit * 0.14 - long * 0.5 - breathe), s * 1.06 * (1 - hit * 0.24 + long + breathe));
      const face = faceFor(box, state.cells[i], look);
      ctx.drawImage(face, -face.w / 2, -FACE.chin, face.w, face.h);
      ctx.restore();
    }
    // the front ends where the shelf's edge begins
    const tall = Math.min(front.h * s, box.foot - rim + 6 * s + 2);
    const scale = front.height / front.h;
    ctx.drawImage(front, 0, 0, front.width, (tall / s) * scale, box.x - (front.w * wide) / 2, rim - 6 * s, front.w * wide, tall);
    const paws = pop(part(lift, 0.55, 0.4));
    if (paws > 0) {
      const up = Math.max(0, box.head.x * 1.7) * 7 * s;
      drawSprite(ctx, look.paws, box.x, rim + 2 * s - up, box.lean.x * 0.3, s * (0.5 + 0.5 * paws));
      if (asleep && box.was === "up") {
        ctx.font = small;
        ctx.fillStyle = field.dark ? "#c6a7eb" : "#8d6bc0";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        for (const late of [0, 0.5]) {
          const drift = (clock * 0.6 + late) % 1;
          ctx.globalAlpha = Math.min(1, (1 - drift) * 2, drift * 5);
          ctx.fillText("z", box.x - 46 * s - drift * 10, rim - 74 * s - drift * 24);
        }
        ctx.globalAlpha = 1;
      }
    }
    // where the finger came down
    if (box.ring < 0.3) {
      const t = box.ring / 0.3;
      ctx.strokeStyle = field.dark ? "#ffd9de" : "#fffdfb";
      ctx.globalAlpha = 1 - t;
      ctx.lineWidth = 5 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(box.x, rim - 22 * s, (14 + out(t) * 44) * s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function faceFor(box, cell, look) {
    if (box.was === "all") return look.happy;
    if (box.ring < 0.13 && box.kind !== "sleepy") return look.squeeze;
    if (box.was === "booped" || (box.was !== "rising" && box.was !== "up" && cell.left <= 0 && box.kind !== "sleepy")) return look.happy;
    if (box.was === "grumpy" || (box.kind === "sleepy" && (box.was === "hiding" || box.was === "empty") && box.lean.x > 0.05)) return look.grumpy;
    if (box.kind === "chonk" && cell.left < 2) return look.wow;
    return box.blink > 0 ? look.blink : look.open;
  }
}
