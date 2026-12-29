import { buzz } from "../_kit/feel.js";
import { createParticles } from "../_kit/particles.js";
import { makeSounds, pentatonicRate } from "../_kit/sound.js";
import { packState, unpackState } from "../_kit/round.js";
import { drawSprite, handFont, paintedCanvas, paintedField, svgSprites } from "../_kit/sprites.js";
import { PLANK, SOUNDS, SPRITES, boxLook, paintPlank, paintWall } from "./art.js";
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

// springy pop: overshoots a little, settles at 1
const pop = (t) => {
  const c = 1.9;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
};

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
  const boxes = Array.from({ length: CELLS }, () => ({ x: 0, rim: 0, scale: 1, left: 0, top: 0, right: 0, bottom: 0, press: 0, foot: 0 }));

  let looks = null; // kind → { open, happy, wow, grumpy, paws }, so drawing never builds names
  const ready = svgSprites(SPRITES).then((loaded) => {
    sprites = loaded;
    looks = {};
    for (const kind of ["calico", "grey", "black", "chonk", "sleepy"]) {
      looks[kind] = {
        open: loaded[`${kind}.open`],
        happy: loaded[`${kind}.happy`] ?? loaded[`${kind}.open`],
        wow: loaded[`${kind}.wow`] ?? loaded[`${kind}.open`],
        grumpy: loaded[`${kind}.grumpy`] ?? loaded[`${kind}.open`],
        paws: loaded[`${kind}.paws`],
      };
    }
  });

  function layout() {
    const rowHeight = (height - TOP - BOTTOM) / ROWS;
    const colWidth = width / COLS;
    // A whole head and a good piece of box have to fit between two planks.
    const scale = Math.min((colWidth - 7) / 132, (rowHeight - PLANK) / 156, 1.2);
    for (let i = 0; i < CELLS; i++) {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const box = boxes[i];
      box.scale = scale;
      box.x = colWidth * (col + 0.5);
      const rowBottom = TOP + rowHeight * (row + 1);
      box.foot = rowBottom - PLANK;
      box.rim = Math.max(rowBottom - PLANK - 124 * scale, rowBottom - rowHeight + 104 * scale);
      box.left = colWidth * col;
      box.right = box.left + colWidth;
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
        particles.burst(box.x, box.rim - 64 * box.scale, sprites.heart, { count: 3, speed: 120, life: 0.75, gravity: -40, scale: 0.8, spread: 1.4 });
        particles.burst(box.x, box.rim - 50 * box.scale, sprites.sparkle, { count: 5, speed: 150, life: 0.5, gravity: 200 });
        particles.label(box.x, box.rim - 96 * box.scale, event.value > 1 ? `+${event.value}` : WORDS[word++ % WORDS.length]);
        sounds.play("boop", { rate: pentatonicRate(Math.min(10, state.combo - 1)), volume: 0.9 });
        buzz("light");
      } else if (event.type === "nudge") {
        particles.burst(box.x, box.rim - 50 * box.scale, sprites.puff, { count: 4, speed: 90, life: 0.4, gravity: 0 });
        particles.label(box.x, box.rim - 96 * box.scale, "once more!", 0.6);
        sounds.play("nudge");
        buzz("light");
      } else if (event.type === "woke") {
        particles.label(box.x, box.rim - 96 * box.scale, "mrr… −1", 1);
        sounds.play("grumble");
        buzz("warning");
      } else if (event.type === "pop") {
        sounds.play("pop", { rate: 0.9 + (event.cell % 3) * 0.1 });
      } else if (event.type === "over") {
        sounds.play("over");
        overIn = 0.45;
      }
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
      wall = paintedField(w, h, around, paintWall([boxes[0].foot, boxes[3].foot, boxes[6].foot]));
      plank = paintedCanvas(w, PLANK, (c, ww, hh) => paintPlank(c, ww, hh, around.dark));
    },
    reset(settings) {
      // The ones already looking out when the first touch comes stay: that touch can be a boop.
      const out = preview && !settings.preview ? state.cells : null;
      state = createBoop({ calm: settings.calm });
      particles.clear();
      overIn = -1;
      word = 0;
      lastScore = lastSecond = lastCombo = -1;
      preview = !!settings.preview;
      if (preview)
        for (const [i, kind] of [[1, "calico"], [3, "black"], [5, "sleepy"], [7, "chonk"]]) Object.assign(state.cells[i], { mode: "up", kind, lift: 1, stay: 1.6, left: kind === "chonk" ? 2 : 1 });
      else {
        if (out) out.forEach((cell, i) => cell.mode === "up" && Object.assign(state.cells[i], cell, { t: 0, stay: 1.2 + (i % 3) * 0.3 }));
        sounds.warm();
      }
      updateHud();
    },
    pace(calm) {
      state.calm = calm;
    },
    idle(dt) {
      clock += dt;
    },
    update(dt) {
      clock += dt;
      if (overIn >= 0) {
        overIn -= dt;
        particles.update(dt);
        if (overIn < 0) end({ score: state.score, boops: state.boops, missed: state.missed, woke: state.woke, bestCombo: state.bestCombo });
        return;
      }
      stepBoop(state, dt);
      react();
      particles.update(dt);
      for (let i = 0; i < CELLS; i++) boxes[i].press = Math.max(0, boxes[i].press - dt * 3.6);
      updateHud();
    },
    render() {
      if (!wall) return;
      wall.draw(ctx);
      if (!sprites) return;
      for (let i = 0; i < CELLS; i++) {
        drawBox(i);
        if (i % COLS === COLS - 1) ctx.drawImage(plank, 0, boxes[i].foot, width, PLANK);
      }
      particles.draw(ctx, font, field.dark ? "#fff1ee" : "#46152a", field.dark ? "#2a1822" : "#fffaf7");
    },
    pointer(kind, x, y) {
      if (kind !== "down") return;
      const index = cellAt(x, y);
      if (index < 0) return;
      boxes[index].press = 1;
      boop(state, index);
      react();
    },
    key(code, down) {
      // 1–9 on a keyboard, laid out like a phone keypad (for testing on a computer)
      const n = /^Digit([1-9])$/.exec(code)?.[1] ?? /^Numpad([1-9])$/.exec(code)?.[1];
      if (!n) return false;
      if (down) {
        boxes[Number(n) - 1].press = 1;
        boop(state, Number(n) - 1);
        react();
      }
      return true;
    },
  };

  function drawBox(i) {
    const box = boxes[i];
    const cell = state.cells[i];
    // a boop goes through cat and box: both give, and come back once
    const dip = box.press > 0 ? Math.cos((1 - box.press) * 4.6) * box.press : 0;
    const s = box.scale;
    const rim = box.rim + dip * 5 * s;
    const back = sprites[BACKS[i]];
    const front = sprites[FRONTS[i]];
    ctx.drawImage(back, box.x - (back.w * s) / 2, rim + 2 * s - back.h * s, back.w * s, back.h * s);
    if (cell.mode !== "empty" && cell.lift > 0) {
      const face = faceFor(cell);
      const lift = cell.mode === "rising" ? pop(cell.lift) : cell.lift;
      const give = cell.mode === "booped" || cell.wobble > 0 ? dip : 0;
      const centre = rim + (48 - 82 * lift + give * 9) * s;
      const wobble = cell.wobble > 0 ? Math.sin(cell.wobble * 18) * cell.wobble * 0.1 : 0;
      const breathe = cell.mode === "up" ? Math.sin(clock * (cell.kind === "sleepy" ? 2.4 : 3.4) + i) * (cell.kind === "sleepy" ? 0.022 : 0.01) : 0;
      ctx.save();
      ctx.beginPath();
      ctx.rect(box.x - 72 * s, rim - 140 * s, 144 * s, 142 * s);
      ctx.clip();
      drawSprite(ctx, face, box.x, centre, wobble, s * 1.06 * (1 + breathe + give * 0.09), s * 1.06 * (1 - breathe - give * 0.13));
      ctx.restore();
    }
    // the front ends where the shelf's edge begins
    const tall = Math.min(front.h * s, box.foot - rim + 6 * s + 2);
    const scale = front.height / front.h;
    ctx.drawImage(front, 0, 0, front.width, (tall / s) * scale, box.x - (front.w * s) / 2, rim - 6 * s, front.w * s, tall);
    if (cell.mode !== "empty" && cell.mode !== "hiding" && cell.lift > 0.85) {
      drawSprite(ctx, looks[cell.kind].paws, box.x, rim + 2 * s, 0, s);
      if (cell.kind === "sleepy" && cell.mode === "up") {
        ctx.font = small;
        ctx.fillStyle = field.dark ? "#c6a7eb" : "#8d6bc0";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        for (const late of [0, 0.5]) {
          const drift = (clock * 0.6 + late) % 1;
          ctx.globalAlpha = Math.min(1, (1 - drift) * 2, drift * 5);
          ctx.fillText("z", box.x + 40 * s + drift * 12, rim - 80 * s - drift * 24);
        }
        ctx.globalAlpha = 1;
      }
    }
  }

  function faceFor(cell) {
    const look = looks[cell.kind];
    if (cell.mode === "booped" || (cell.mode === "hiding" && cell.left <= 0 && cell.kind !== "sleepy")) return look.happy;
    if (cell.mode === "grumpy") return look.grumpy;
    if (cell.kind === "chonk" && cell.left < 2) return look.wow;
    return look.open;
  }
}
