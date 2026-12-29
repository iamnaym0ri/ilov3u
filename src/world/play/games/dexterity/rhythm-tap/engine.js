import { buzz } from "../_kit/feel.js";
import { createParticles } from "../_kit/particles.js";
import { audioContext, makeSounds, masterOut } from "../_kit/sound.js";
import { packState, unpackState } from "../_kit/round.js";
import { drawSprite, handFont, line, paintedCanvas, paintedField, svgSprites } from "../_kit/sprites.js";
import { readNumber } from "../_kit/storage.js";
import { LANES, buildChart, grade } from "./chart.js";
import { createRun, finished, sweep, tap } from "./play.js";
import { songLength } from "./songs.js";

export const TOP = 94; // the line the strings hang from; the two of them dance on it
const PAD = 104; // how tall a pad is
const LEAD_IN = 1.2; // after a pause the song goes back this far, so there's time to find the beat
const LABELS = { perfect: "perfect!", great: "great", good: "good", miss: "oops" };
const NUMBERS = Array.from({ length: 2000 }, (_, n) => String(n));

// Each string has its own shape, and its pad has the same one cut out: the heart goes into the heart.
const SHAPES = [
  "M30 5.5c1.7 0 2.8 1.2 3.7 3.2l4.3 9.4 10.3 1.3c4.2.5 5.4 3.9 2.4 6.8L43.2 33.3l2 10.1c.8 4.1-2.1 6-5.7 4L30 42.3l-9.5 5.1c-3.6 2-6.5.1-5.7-4l2-10.1L9.3 26.2c-3-2.9-1.8-6.3 2.4-6.8L22 18.1l4.3-9.4c.9-2 2-3.2 3.7-3.2z",
  "M30 51.5C12.5 39 6.5 28.5 9.5 19.5 12.8 10 24 9 30 17.8 36 9 47.2 10 50.5 19.5c3 9-3 19.5-20.5 32z",
  "M24.5 24C18.5 15 22 6.5 30 6.5S41.5 15 35.5 24c10.2-3.5 17.3 1.5 16.5 9.2-.8 7.5-9 10-17 5 3.5 8.8 0 15.3-5 15.3s-8.5-6.5-5-15.3c-8 5-16.2 2.5-17-5C7.2 25.5 14.3 20.5 24.5 24z",
];
const FILLS = ["#f6c04d", "#d7385a", "#b397ea"];
const SHADES = ["#e09a2e", "#a5132f", "#8d6bc0"];
const LIT = ["#fff0c0", "#ffc3cd", "#ece1ff"];
const LOOK = {
  light: { sky: ["#e7def7", "#f6eaf3", "#fff0e6"], arcs: ["#ddd0f3", "#e8def8", "#efe8fb"], pads: ["#fbe3ab", "#f9c3cb", "#dccff6"], lips: ["#e4b75d", "#e08c9b", "#ae93dc"], sockets: ["#eec672", "#ee9fac", "#c1acea"], strings: ["#e3b04a", "#e0627c", "#a98be0"] },
  dark: { sky: ["#2a2540", "#332839", "#3c2831"], arcs: ["#352c4d", "#3c3254", "#43395b"], pads: ["#6a5228", "#6d2f41", "#4d3f73"], lips: ["#3a2c13", "#3f1723", "#2a2143"], sockets: ["#8a6b34", "#8f4458", "#6a5998"], strings: ["#c99a3f", "#d0566f", "#9b80d6"] },
};

const note = (i) => `
  <path d="${SHAPES[i]}" fill="${FILLS[i]}"/>
  <path d="${SHAPES[i]}" fill="none" ${line(2.6)}/>
  ${["<path d='M22.5 23.5l4.6-.7 2-4.6' fill='none' stroke='#fff6dc' stroke-width='3.6' stroke-linecap='round' stroke-linejoin='round'/>", "<path d='M16 25.5c.3-3.6 2.3-5.5 5.6-5.5' fill='none' stroke='#ffd0d8' stroke-width='3.6' stroke-linecap='round'/>", "<path d='M30 25.5l1.9 3.6 3.6 1.9-3.6 1.9-1.9 3.6-1.9-3.6-3.6-1.9 3.6-1.9z' fill='#ffdf8a' stroke='#46152a' stroke-width='1.6' stroke-linejoin='round'/><path d='M27.5 12.5c1-1.2 2.7-1.5 4.2-1' fill='none' stroke='#fff' stroke-width='2.6' stroke-linecap='round'/>"][i]}`;

const SPRITES = {
  ...Object.fromEntries(SHAPES.map((_, i) => [`note${i}`, [note(i), 60, 58]])),
  ...Object.fromEntries(SHAPES.map((d, i) => [`bit${i}`, [`<g transform="scale(.27)"><path d="${d}" fill="${FILLS[i]}" stroke="${SHADES[i]}" stroke-width="4"/></g>`, 16, 16]])),
  sparkle: [`<path d="M10 1l2.2 6.8L19 10l-6.8 2.2L10 19l-2.2-6.8L1 10l6.8-2.2z" fill="#fff1b8" stroke="#d79a2c" stroke-width="1.2" stroke-linejoin="round"/>`, 20, 20],
};

const SOUNDS = { tick: [0.35, 0, 1500, 0, 0.005, 0.03, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5] };

/** A pale sunrise behind the two of them. */
function paintStage(ctx, width, height, { top, bottom, dark }) {
  const c = LOOK[dark ? "dark" : "light"];
  const sky = ctx.createLinearGradient(0, -top, 0, height + bottom);
  c.sky.forEach((colour, i) => sky.addColorStop(i / 2, colour));
  ctx.fillStyle = sky;
  ctx.fillRect(0, -top, width, top + height + bottom);
  c.arcs.forEach((colour, i) => {
    ctx.fillStyle = colour;
    ctx.globalAlpha = dark ? 0.6 : 0.75;
    ctx.beginPath();
    ctx.arc(width / 2, TOP, width * (0.47 - i * 0.12), Math.PI, 0);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

/** One pad: its raised face, its lower edge, and the shape cut into it. */
function paintPad(lane, down) {
  return (ctx, width, height, dark) => {
    const c = LOOK[dark ? "dark" : "light"];
    const drop = down ? 5 : 0;
    ctx.fillStyle = c.lips[lane];
    ctx.beginPath();
    ctx.roundRect(1, 8, width - 2, height - 9, 26);
    ctx.fill();
    ctx.fillStyle = c.pads[lane];
    ctx.beginPath();
    ctx.roundRect(1, 1 + drop, width - 2, height - 9, 26);
    ctx.fill();
    const s = Math.min(1.2, (width - 34) / 60);
    ctx.translate(width / 2 - 30 * s, (height - 8) / 2 + drop - 29 * s);
    ctx.scale(s, s);
    const path = new Path2D(SHAPES[lane]);
    ctx.fillStyle = c.sockets[lane];
    ctx.fill(path);
    ctx.strokeStyle = down ? "#fff" : c.lips[lane];
    ctx.lineWidth = 2.6;
    ctx.stroke(path);
  };
}

export function createEngine({ ctx, hud, end, scene }) {
  let width = 414;
  let height = 700;
  let field = { top: 0, bottom: 0, dark: false };
  let hitY = 600;
  let sprites = null;
  let stage = null;
  let pads = null; // lane → [up, down]
  let font = handFont(25);
  let song = null;
  let run = createRun([]);
  let calm = false;
  let lead = 1.6;
  let offset = 0;
  let source = null;
  let songStart = 0;
  let length = 60;
  let running = false;
  let ended = false;
  let lastActual = -1;
  let lastActualPerf = 0;
  let now = 0; // song time this frame
  let lastScore = -1;
  let lastCombo = -1;
  let gladFor = 0;
  let cheered = 0;
  const press = new Float32Array(LANES);
  const rings = new Float32Array(LANES);
  const particles = createParticles(56);
  const sounds = makeSounds(SOUNDS);
  let level = "gentle";
  let choosing = true; // the songs lie over the field: no strings, no pads
  let waiting = false; // a round that stands still: paused, or put back after the phone closed it

  const ready = svgSprites(SPRITES).then((loaded) => {
    sprites = loaded;
  });

  // ---------- the clock: the audio context's time, smoothed between its updates ----------
  function songTimeAt(perf) {
    const audio = audioContext();
    if (!audio || !running) return now;
    const actual = audio.currentTime;
    if (actual !== lastActual) {
      lastActual = actual;
      lastActualPerf = performance.now();
    }
    const ahead = Math.max(-0.1, Math.min(0.05, (perf - lastActualPerf) / 1000));
    return lastActual + ahead - songStart - offset;
  }

  function glad(seconds = 1.6) {
    gladFor = Math.max(gladFor, seconds);
    scene("mood", "happy");
  }

  function updateHud() {
    if (run.score !== lastScore) hud("score", NUMBERS[(lastScore = run.score)] ?? String(run.score));
    const combo = run.combo >= 5 ? run.combo : 0;
    if (combo !== lastCombo) hud("combo", (lastCombo = combo) ? `×${NUMBERS[combo] ?? combo}` : "");
  }

  function stopSong() {
    if (source) {
      try {
        source.stop();
      } catch {
        // already stopped
      }
      source.disconnect();
      source = null;
    }
  }

  function finish() {
    ended = true;
    running = false;
    stopSong();
    const counts = { perfect: run.perfect, great: run.great, good: run.good, miss: run.miss };
    const { accuracy, word } = grade(counts);
    end({ score: run.score, accuracy, word, fullCombo: run.miss === 0 && run.count > 0, maxCombo: run.maxCombo, counts, song: song?.id });
  }

  function judged(result, lane) {
    if (!result) return;
    press[lane] = 1;
    rings[lane] = 1;
    const x = (lane + 0.5) * (width / LANES);
    particles.label(x, hitY - PAD / 2 - 24, LABELS[result], 0.55);
    particles.burst(x, hitY - 6, sprites[BIT[lane]], { count: result === "perfect" ? 7 : 4, speed: result === "perfect" ? 260 : 190, life: 0.5, gravity: 620, spread: 1.9 });
    if (result === "perfect") particles.burst(x, hitY - 6, sprites.sparkle, { count: 3, speed: 170, life: 0.45, gravity: 60, spread: 2.4 });
    sounds.play("tick", { volume: result === "perfect" ? 0.6 : 0.4 });
    buzz("light");
    if (run.combo >= 10 && run.combo % 10 === 0 && run.combo !== cheered) {
      cheered = run.combo;
      glad(run.combo >= 50 ? 4 : 2);
      if (run.combo % 25 === 0 || run.combo === 10) buzz("medium");
    }
  }

  function startAt(position, breath, settings) {
    const audio = audioContext();
    if (!audio || !settings?.buffer) return false;
    stopSong();
    sounds.warm();
    source = audio.createBufferSource();
    source.buffer = settings.buffer;
    source.connect(masterOut());
    const begin = audio.currentTime + breath;
    source.start(begin, position);
    songStart = begin - position;
    lastActual = -1;
    running = true;
    now = position - breath - offset;
    return true;
  }

  /** The two of them step from side to side with the beat, higher the longer the run. */
  function dance() {
    const beat = (now * (song?.bpm ?? 100)) / 60;
    const on = running && !calm && now > -0.3;
    const high = Math.min(1, run.combo / 24);
    for (const name of ["me", "them"]) {
      const t = beat;
      const hop = on ? Math.abs(Math.sin(t * Math.PI)) : 0;
      const lean = on ? Math.sin(t * Math.PI) * (name === "me" ? 1 : -1) : 0;
      scene(`style:${name}`, `translate(${(lean * 5).toFixed(1)}px, ${(-hop * (5 + high * 9)).toFixed(1)}px) rotate(${(lean * 4).toFixed(1)}deg)`);
    }
    scene("style:progress", `scaleX(${Math.max(0, Math.min(1, now / length)).toFixed(4)})`);
  }

  return {
    ready,
    // The round as it is, to keep on the phone: the song, how far in, and every note's mark.
    snapshot: () => (ended || !song || !(running || waiting) ? null : { song: song.id, level, calm, now, run: packState(run) }),
    restore(kept) {
      if (!song || kept.song !== song.id || kept.level !== level || kept.calm !== calm) return false;
      unpackState(run, kept.run);
      now = kept.now;
      waiting = true;
      choosing = false;
      updateHud();
      return true;
    },
    debug: () => ({ now, lead, hitY, length, offset, first: run.first, count: run.count, times: Array.from(run.times.slice(run.first, run.first + 12)), lanes: Array.from(run.lanes.slice(run.first, run.first + 12)), perfect: run.perfect, great: run.great, good: run.good, miss: run.miss, combo: run.combo, maxCombo: run.maxCombo, score: run.score }),
    resize(w, h, around) {
      width = w;
      height = h;
      field = around;
      font = handFont(25);
      hitY = h - PAD / 2 - Math.max(10, Math.min(30, h * 0.035));
      stage = paintedField(w, h, around, paintStage);
      const wide = Math.min(170, w / LANES - 10);
      pads = [0, 1, 2].map((lane) => [false, true].map((down) => paintedCanvas(wide, PAD, (c, ww, hh) => paintPad(lane, down)(c, ww, hh, around.dark))));
    },
    reset(settings) {
      stopSong();
      song = settings.song ?? null;
      calm = !!settings.calm;
      const difficulty = calm ? "gentle" : settings.difficulty ?? "gentle";
      level = difficulty;
      waiting = false;
      choosing = !!settings.preview;
      run = createRun(song ? buildChart(song, difficulty) : []);
      lead = (difficulty === "lively" ? 1.35 : 1.7) * (calm ? 1.2 : 1);
      length = song ? songLength(song) : 60;
      offset = readNumber("rhythm-tap:offset", 0) / 1000;
      scene("title", song?.title ?? "");
      scene("mood", "awake");
      press.fill(0);
      rings.fill(0);
      particles.clear();
      cheered = gladFor = 0;
      ended = false;
      lastScore = lastCombo = -1;
      updateHud();
      now = -1;
      running = false;
      if (settings.preview || !song) return;
      startAt(0, 0.9, settings);
    },
    pace(on) {
      calm = on;
    },
    update(dt, perf) {
      if (!running) return;
      now = Math.max(now, songTimeAt(perf ?? performance.now()));
      const missed = sweep(run, now);
      if (missed) {
        const lane = run.lastLane;
        particles.label((lane + 0.5) * (width / LANES), hitY - PAD / 2 - 24, LABELS.miss, 0.5);
      }
      for (let lane = 0; lane < LANES; lane++) {
        press[lane] = Math.max(0, press[lane] - dt * 5);
        rings[lane] = Math.max(0, rings[lane] - dt * 4);
      }
      particles.update(dt);
      if (gladFor > 0 && (gladFor -= dt) <= 0) scene("mood", "awake");
      updateHud();
      if (!ended && now > length + 0.3 && finished(run)) finish();
    },
    render() {
      if (!stage) return;
      stage.draw(ctx);
      if (!sprites) return;
      dance();
      if (choosing) return;
      const c = LOOK[field.dark ? "dark" : "light"];
      const laneWidth = width / LANES;
      ctx.lineCap = "round";
      // the strings: a tap sets its own one swinging
      for (let lane = 0; lane < LANES; lane++) {
        const x = (lane + 0.5) * laneWidth;
        if (press[lane] > 0) {
          ctx.fillStyle = c.pads[lane];
          ctx.globalAlpha = press[lane] * 0.55;
          ctx.fillRect(x - laneWidth * 0.36, TOP, laneWidth * 0.72, hitY - TOP);
          ctx.globalAlpha = 1;
        }
        const swing = rings[lane] > 0 ? Math.sin(rings[lane] * 34) * rings[lane] * 9 : 0;
        ctx.strokeStyle = c.strings[lane];
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, TOP);
        ctx.quadraticCurveTo(x + swing, (TOP + hitY) / 2, x, hitY - PAD / 2 + 6);
        ctx.stroke();
      }
      const beat = (now * (song?.bpm ?? 100)) / 60;
      const pulse = calm || now < 0 || !running ? 0 : Math.max(0, 1 - (beat - Math.floor(beat)) * 3);
      for (let lane = 0; lane < LANES; lane++) {
        const x = (lane + 0.5) * laneWidth;
        const pad = pads[lane][press[lane] > 0.45 ? 1 : 0];
        const s = 1 + pulse * 0.022;
        ctx.drawImage(pad, x - (pad.w * s) / 2, hitY - (PAD * s) / 2, pad.w * s, PAD * s);
      }
      // what comes down the strings
      const travel = hitY - TOP;
      for (let i = run.first; i < run.count; i++) {
        const dtNote = run.times[i] - now;
        if (dtNote > lead) break;
        if (run.marks[i]) continue;
        const lane = run.lanes[i];
        const along = 1 - dtNote / lead;
        const grown = along < 0.12 ? 0.3 + (along / 0.12) * 0.7 : 1;
        const past = dtNote < 0 ? Math.max(0, 1 + dtNote / 0.16) : 1;
        drawSprite(ctx, sprites[NOTE[lane]], (lane + 0.5) * laneWidth, hitY - 4 - (dtNote / lead) * travel, 0, grown, grown, past);
      }
      particles.draw(ctx, font, field.dark ? "#fff1ee" : "#46152a", field.dark ? "#2a1822" : "#fffaf7");
    },
    pointer(kind, x, y, id, timeStamp) {
      if (kind !== "down" || !running || y < TOP - 10) return;
      const lane = Math.max(0, Math.min(LANES - 1, Math.floor(x / (width / LANES))));
      const perf = Math.abs(performance.now() - timeStamp) < 1000 ? timeStamp : performance.now();
      press[lane] = 1;
      judged(tap(run, lane, songTimeAt(perf)), lane);
    },
    key(code, down) {
      const lane = code === "KeyJ" || code === "ArrowLeft" ? 0 : code === "KeyK" || code === "ArrowDown" ? 1 : code === "KeyL" || code === "ArrowRight" ? 2 : -1;
      if (lane < 0) return false;
      if (down && running) {
        press[lane] = 1;
        judged(tap(run, lane, songTimeAt(performance.now())), lane);
      }
      return true;
    },
    pause() {
      stopSong();
      if (running) waiting = true;
      running = false;
    },
    resume(settings) {
      if (!waiting) return;
      // The song goes on from a little before where it was; what was already played stays played.
      if (startAt(Math.max(0, now - LEAD_IN + offset), 0.25, settings)) waiting = false;
    },
    destroy() {
      stopSong();
    },
  };
}

const NOTE = ["note0", "note1", "note2"];
const BIT = ["bit0", "bit1", "bit2"];
