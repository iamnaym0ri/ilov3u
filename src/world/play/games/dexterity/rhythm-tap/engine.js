import { buzz } from "../_kit/feel.js";
import { give, out, part, pop, springy } from "../_kit/moves.js";
import { createParticles } from "../_kit/particles.js";
import { audioContext, makeSounds, masterOut } from "../_kit/sound.js";
import { packState, unpackState } from "../_kit/round.js";
import { drawSprite, handFont, paintedField, svgSprites } from "../_kit/sprites.js";
import { readNumber } from "../_kit/storage.js";
import { LANES, buildChart, grade } from "./chart.js";
import { createRun, finished, sweep, tap } from "./play.js";
import { songLength } from "./songs.js";
import { SPRITES, placeArt } from "./stage.js";

// The stage: a band shell at dusk, the two of them dancing on its boards, a row of bulbs that lights up as the song goes on. Three
// strings run from there over a sound board down to three wooden keys. When a note is due is the song's own business (play.js): what
// moves here only shows it. How it all looks is stage.js.
export const TOP = 94; // the edge of the stage, where the strings hang from; the two of them dance on it
const PAD = 104; // how tall a pad is
const LEAD_IN = 1.2; // after a pause the song goes back this far, so there's time to find the beat
const LABELS = { perfect: "perfect!", great: "great", good: "good", miss: "oops" };
const NUMBERS = Array.from({ length: 2000 }, (_, n) => String(n));

// What is still drawn frame by frame: the strings, their shade on the board, and the evening before the pictures are there.
const LOOK = {
  light: { sky: ["#ded4f4", "#eadff6", "#f7e9f2"], strings: ["#e3b04a", "#e0627c", "#a98be0"], edge: ["#8a5d10", "#8a2742", "#584290"], shine: "rgba(255,255,255,.75)" },
  dark: { sky: ["#221d36", "#2b2336", "#33252f"], strings: ["#c99a3f", "#d0566f", "#9b80d6"], edge: ["#1e1608", "#210b13", "#151022"], shine: "rgba(255,255,255,.4)" },
};

const SOUNDS = { tick: [0.35, 0, 1500, 0, 0.005, 0.03, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5] };

function paintSky(ctx, width, height, { top, bottom, dark }) {
  const sky = ctx.createLinearGradient(0, -top, 0, height + bottom);
  LOOK[dark ? "dark" : "light"].sky.forEach((colour, i) => sky.addColorStop(i / 2, colour));
  ctx.fillStyle = sky;
  ctx.fillRect(0, -top, width, top + height + bottom);
}
const BENCH = (height) => PAD + Math.max(10, Math.min(30, height * 0.035)) + 14;

export function createEngine({ ctx, hud, end, scene }) {
  let width = 414;
  let height = 700;
  let field = { top: 0, bottom: 0, dark: false };
  let hitY = 600;
  let sprites = null;
  let stage = null; // the evening alone, until `place` is painted
  let place = null; // the stage, the board, the edge and the keys, painted for this screen (stage.js)
  let painting = 0;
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
  const keys = [springy(0, 900, 26), springy(0, 900, 26), springy(0, 900, 26)]; // how far each is pressed down
  const lift = [springy(1, 300, 21), springy(1, 300, 21), springy(1, 300, 21)]; // 1: still under the bench, 0: there
  const caught = new Float32Array(LANES).fill(9); // since a note went into this one
  let born = 9; // since the round began: strings and keys come in
  let bow = 0; // after the last note
  let flash = 0;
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
    caught[lane] = 0;
    keys[lane].x = 1.25;
    keys[lane].v = 0;
    const x = (lane + 0.5) * (width / LANES);
    particles.label(x, hitY - PAD / 2 - 24, LABELS[result], 0.55);
    particles.burst(x, hitY - 6, sprites[BIT[lane]], { count: result === "perfect" ? 7 : 4, speed: result === "perfect" ? 260 : 190, life: 0.5, gravity: 620, spread: 1.9 });
    if (result === "perfect") particles.burst(x, hitY - 6, sprites.sparkle, { count: 3, speed: 170, life: 0.45, gravity: 60, spread: 2.4 });
    sounds.play("tick", { volume: result === "perfect" ? 0.6 : 0.4 });
    buzz("light");
    if (run.combo >= 10 && run.combo % 10 === 0 && run.combo !== cheered) {
      cheered = run.combo;
      flash = 1;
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
  }

  /** The boards the two of them stand on, and the row of bulbs in it. */
  function stageEdge(pulse) {
    ctx.drawImage(place.edge, 0, TOP - 1, place.edge.w, place.edge.h);
    // the bulbs in the edge of the stage: as many are lit as the song has gone, and they breathe with it
    const gone = Math.max(0, Math.min(1, now / length));
    const n = Math.max(12, Math.round(width / 27));
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * width;
      const lit = i < Math.ceil(gone * n) || flash > 0;
      const s = lit ? 1 + pulse * 0.16 + flash * 0.3 * Math.abs(Math.sin(now * 9 + i)) : 1;
      drawSprite(ctx, lit ? sprites.on : sprites.off, x, TOP + 9.5, 0, s, s);
    }
  }

  const engine = {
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
      stage = paintedField(w, h, around, paintSky);
      const mine = ++painting;
      svgSprites(placeArt(w, h, around, { edge: TOP, bench: h - BENCH(h), hit: hitY, pad: PAD, wide: Math.min(170, w / LANES - 10), lanes: LANES })).then((art) => {
        if (mine !== painting) return;
        place = art;
        engine.render(); // (nothing moves behind the songs: it would wait for the round)
      });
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
      caught.fill(9);
      particles.clear();
      cheered = gladFor = bow = flash = 0;
      born = settings.preview || calm ? 9 : 0;
      for (const each of lift) each.set(born ? 0 : 1);
      for (const each of keys) each.set(0);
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
        const x = (lane + 0.5) * (width / LANES);
        particles.label(x, hitY - PAD / 2 - 24, LABELS.miss, 0.5);
        // It rolls off its key and is gone.
        particles.burst(x, hitY + 26, sprites[NOTE[lane]], { count: 1, speed: 110, life: 0.5, gravity: 900, spread: 0.7, scale: 0.9 });
      }
      for (let lane = 0; lane < LANES; lane++) {
        press[lane] = Math.max(0, press[lane] - dt * 5);
        rings[lane] = Math.max(0, rings[lane] - dt * 2.6);
        caught[lane] += dt;
        keys[lane].step(dt);
        lift[lane].to = born > 0.05 + lane * 0.07 ? 0 : 1;
        lift[lane].step(dt);
      }
      born += dt;
      flash = Math.max(0, flash - dt * 1.6);
      particles.update(dt);
      if (gladFor > 0 && (gladFor -= dt) <= 0) scene("mood", "awake");
      updateHud();
      if (!ended && now > length + 0.3 && finished(run)) {
        // The last note has rung out: all three strings once more, every bulb on, and then the card.
        if (!bow) {
          bow = 0.001;
          flash = 1;
          glad(4);
          rings.fill(1);
          if (!calm) for (let lane = 0; lane < LANES; lane++) particles.burst((lane + 0.5) * (width / LANES), TOP + 26, sprites[BIT[lane]], { count: 6, speed: 300, life: 1, gravity: 420, spread: 2.2, angle: Math.PI / 2 });
          buzz("medium");
        } else if ((bow += dt) > (calm ? 0.2 : 0.85)) finish();
      }
    },
    render() {
      if (!stage) return;
      if (!place) stage.draw(ctx);
      if (!place || !sprites) return;
      ctx.drawImage(place.stage, 0, -field.top, place.stage.w, place.stage.h);
      dance();
      if (choosing) return stageEdge(0);
      const c = LOOK[field.dark ? "dark" : "light"];
      const laneWidth = width / LANES;
      ctx.drawImage(place.board, 0, TOP, place.board.w, place.board.h);
      ctx.lineCap = "round";
      const beat = (now * (song?.bpm ?? 100)) / 60;
      const pulse = calm || now < 0 || !running ? 0 : Math.max(0, 1 - (beat - Math.floor(beat)) * 3);
      // the strings: a tap sets its own one swinging
      for (let lane = 0; lane < LANES; lane++) {
        const x = (lane + 0.5) * laneWidth;
        if (press[lane] > 0) {
          ctx.fillStyle = c.strings[lane];
          ctx.globalAlpha = press[lane] * 0.3;
          ctx.beginPath();
          ctx.roundRect(x - laneWidth * 0.3, TOP + 22, laneWidth * 0.6, height - BENCH(height) - TOP - 40, laneWidth * 0.3);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        const long = out(part(born, 0.08 + lane * 0.06, 0.34));
        const foot = TOP + 10 + (hitY - PAD / 2 - TOP) * long;
        const swing = rings[lane] > 0 ? Math.sin((1 - rings[lane]) * 62) * rings[lane] ** 2 * 11 : 0;
        ctx.strokeStyle = c.edge[lane];
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(x, TOP + 12);
        ctx.quadraticCurveTo(x + swing, (TOP + foot) / 2, x, foot);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = c.strings[lane];
        ctx.lineWidth = 3;
        ctx.stroke();
        // (light along its left side: it's round)
        ctx.strokeStyle = c.shine;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(x - 0.7, TOP + 12);
        ctx.quadraticCurveTo(x - 0.7 + swing, (TOP + foot) / 2, x - 0.7, foot);
        ctx.stroke();
      }
      stageEdge(pulse);
      // the keys: down at once under the finger, up again on a spring
      for (let lane = 0; lane < LANES; lane++) {
        const x = (lane + 0.5) * laneWidth;
        const base = place[BASE[lane]], face = place[FACE[lane]];
        const y = hitY + lift[lane].x * (PAD + 60);
        const s = 1 + pulse * 0.018;
        ctx.drawImage(base, x - base.w / 2, y - PAD / 2, base.w, PAD);
        const down = Math.max(-0.4, keys[lane].x) * 7;
        const wide = s * (1 + Math.max(0, keys[lane].x) * 0.012);
        ctx.drawImage(face, x - (face.w * wide) / 2, y - PAD / 2 + down, face.w * wide, PAD * (1 - Math.max(0, keys[lane].x) * 0.02));
        // a note that went in stays there for a breath: flat, then bigger, gone
        const t = caught[lane];
        if (t < 0.34) {
          const f = give(t) * 0.24;
          const big = 1.12 + out(part(t, 0.1, 0.24)) * 0.42;
          drawSprite(ctx, sprites[GLOW[lane]], x, y - 4 + down, 0, 1.18, 1.18, 1 - part(t, 0.05, 0.28));
          drawSprite(ctx, sprites[NOTE[lane]], x, y - 4 + down, 0, big * (1 + f), big * (1 - f), 1 - part(t, 0.12, 0.2));
        }
      }
      // what comes down the strings
      const travel = hitY - TOP;
      for (let i = run.first; i < run.count; i++) {
        const dtNote = run.times[i] - now;
        if (dtNote > lead) break;
        if (run.marks[i]) continue;
        const lane = run.lanes[i];
        const along = 1 - dtNote / lead;
        const grown = calm ? Math.min(1, 0.3 + (along / 0.12) * 0.7) : 0.25 + 0.75 * pop(along / 0.16);
        const x = (lane + 0.5) * laneWidth, y = hitY - 4 - (dtNote / lead) * travel;
        // a breath of its colour hangs behind it
        const tail = sprites[TAIL[lane]];
        ctx.drawImage(tail, x - (tail.w / 2) * grown, y - tail.h * grown, tail.w * grown, tail.h * grown);
        // its outline closes in on the key and is there exactly when it is
        if (dtNote > -0.02 && dtNote < 0.42) drawSprite(ctx, sprites[DUE[lane]], x, hitY - 4, 0, 1.12 + dtNote * 1.9, 1.12 + dtNote * 1.9, 0.85 * (1 - dtNote / 0.42));
        drawSprite(ctx, sprites[NOTE[lane]], x, y, 0, grown, grown, 1);
      }
      particles.draw(ctx, font, field.dark ? "#fff1ee" : "#46152a", field.dark ? "#2a1822" : "#fffaf7");
    },
    pointer(kind, x, y, id, timeStamp) {
      if (kind !== "down" || !running || y < TOP - 10) return;
      const lane = Math.max(0, Math.min(LANES - 1, Math.floor(x / (width / LANES))));
      const perf = Math.abs(performance.now() - timeStamp) < 1000 ? timeStamp : performance.now();
      press[lane] = 1;
      keys[lane].x = Math.max(keys[lane].x, 1);
      keys[lane].v = 0;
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
      painting += 1;
      stopSong();
    },
  };
  return engine;
}

const NOTE = ["note0", "note1", "note2"];
const BIT = ["bit0", "bit1", "bit2"];
const DUE = ["due0", "due1", "due2"];
const GLOW = ["lit0", "lit1", "lit2"];
const TAIL = ["tail0", "tail1", "tail2"];
const BASE = ["base0", "base1", "base2"];
const FACE = ["face0", "face1", "face2"];
