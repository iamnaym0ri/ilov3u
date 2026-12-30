// paper plane: the rules, with no drawing, so they can be tested (scripts/test-games-paper-plane.mjs).
// A letter folded into a plane goes from one window to the other over the rooftops: hold and it climbs,
// let go and it sinks. The way through is laid first and the houses and lanterns are put round it, so
// there is always one. Everything is preallocated: a step never creates objects.
import { clamp, ease } from "../_kit/random.js";

export const LIVES = 3;
export const FLOOR = 62; // the low roofs along the bottom, in px from the field's end
export const CEILING = 26;
export const PLANE_AT = 0.28; // where the plane is on the screen, in parts of its width
export const DELIVERED = 5; // what a letter that arrives is worth
export const HOUSE = 44; // half as wide as a house is
export const LANTERN = 15; // half as wide as a string of lanterns
export const DRAFT = 30; // half as wide as the warm air over a chimney
const CLIMB = 820, SINK = 610, UP = -235, DOWN = 225;
const LAND = 1.0, READ = 1.25, GRACE = 1.5;
export const THROW = 0.44;
export const PAWS = 60; // from where a letter is caught to where it's thrown, at one window
const EVENT_SLOTS = 16;

/** How it flies on the nth letter (0 is the first): px a second, the gap, and px from one gate to the next. */
export function pace(leg, calm = false) {
  const hard = 1 - Math.exp(-leg / 3.2);
  return calm
    ? { speed: 116 + 44 * hard, gap: 236 - 44 * hard, every: 285 }
    : { speed: 146 + 84 * hard, gap: 212 - 62 * hard, every: 290 + 20 * hard };
}
/** How far apart the two windows are. */
export const legLength = (leg) => 2500 + Math.min(6, leg) * 330;

export function createFlight({ width = 414, height = 640, calm = false, random = Math.random } = {}) {
  const state = {
    width, height, calm, random,
    time: 0, score: 0, stamps: 0, letters: 0, lives: LIVES, over: false, leg: 0, bumps: 0,
    mode: "hold", modeTime: 0, // hold · throw · fly · land · read · down · done
    x: 0, y: 0, vy: 0, held: false, hurt: 0, slow: 0, steer: 0, loop: 0, drafted: false,
    homeX: 0, homeY: 0, goalX: 0, goalY: 0, fromX: 0, fromY: 0, fromVy: 0,
    nextX: 0, made: 0, sinceGold: 0,
    gates: Array.from({ length: 10 }, () => ({ active: false, x: 0, y: 0, low: 0, high: 0, look: 0, cat: false, catTime: -1, past: false })),
    stampPool: Array.from({ length: 40 }, () => ({ active: false, x: 0, y: 0, kind: "stamp", look: 0 })),
    birds: Array.from({ length: 3 }, () => ({ active: false, x: 0, y: 0, base: 0, phase: 0, shy: 0 })),
    drafts: Array.from({ length: 4 }, () => ({ active: false, x: 0, top: 0 })),
    marksX: new Float64Array(16), marksY: new Float64Array(16), markCount: 0,
    events: Array.from({ length: EVENT_SLOTS }, () => ({ type: "", kind: "", x: 0, y: 0, value: 0 })), eventCount: 0,
  };
  startLeg(state, 0, windowY(state));
  state.x = state.homeX;
  state.y = state.homeY;
  return state;
}

/** Another size of screen (or a round kept on this one): everything keeps its place between top and bottom. */
export function resizeFlight(state, width, height) {
  const by = height / state.height;
  state.width = width;
  state.height = height;
  if (by === 1) return;
  for (const key of ["y", "homeY", "goalY", "fromY"]) state[key] *= by;
  for (const gate of state.gates) {
    gate.y *= by;
    if (gate.low) gate.low *= by;
    if (gate.high) gate.high *= by;
  }
  for (const thing of state.stampPool) thing.y *= by;
  for (const bird of state.birds) (bird.y *= by), (bird.base *= by);
  for (const draft of state.drafts) draft.top *= by;
  for (let i = 0; i < state.markCount; i++) state.marksY[i] *= by;
}

export const floorOf = (state) => state.height - FLOOR;
const windowY = (state) => clamp(state.height * (0.4 + state.random() * 0.12), 170, state.height - 200);

function emit(state, type, kind, x, y, value = 0) {
  if (state.eventCount >= EVENT_SLOTS) return;
  const event = state.events[state.eventCount++];
  event.type = type;
  event.kind = kind;
  event.x = x;
  event.y = y;
  event.value = value;
}

function mark(state, x, y) {
  if (state.markCount === state.marksX.length) {
    state.marksX.copyWithin(0, 1);
    state.marksY.copyWithin(0, 1);
    state.markCount -= 1;
  }
  state.marksX[state.markCount] = x;
  state.marksY[state.markCount++] = y;
}
/** The way that was laid: how high it goes at x. */
export function wayAt(state, x) {
  const { marksX, marksY, markCount } = state;
  if (x <= marksX[0]) return marksY[0];
  for (let i = 1; i < markCount; i++) {
    if (x > marksX[i]) continue;
    const t = (x - marksX[i - 1]) / (marksX[i] - marksX[i - 1]);
    return marksY[i - 1] + (marksY[i] - marksY[i - 1]) * t * t * (3 - 2 * t);
  }
  return marksY[markCount - 1];
}

function startLeg(state, x, y) {
  state.homeX = x;
  state.homeY = y;
  state.goalX = x + legLength(state.leg);
  state.goalY = windowY(state);
  state.nextX = x + 480;
  state.made = 0;
  state.markCount = 0;
  mark(state, x, y);
}

const free = (pool) => {
  for (let i = 0; i < pool.length; i++) if (!pool[i].active) return pool[i];
  return null;
};
function put(state, kind, x, y) {
  const thing = free(state.stampPool);
  if (thing) (thing.active = true), (thing.x = x), (thing.y = y), (thing.kind = kind), (thing.look = Math.floor(state.random() * 4));
}

/** The next gate: how high the way goes there, what stands below it, what hangs above it, and what's on the way. */
function makeGate(state) {
  const { random, leg } = state;
  const { gap, every, speed } = pace(leg, state.calm);
  const x = state.nextX, floor = floorOf(state);
  const beforeX = state.marksX[state.markCount - 1], before = state.marksY[state.markCount - 1];
  // Never further up or down than it can comfortably fly in the time between.
  const reach = Math.min(190, 0.6 * 190 * ((x - beforeX - 2 * HOUSE) / speed));
  const lowest = floor - 58 - gap / 2, highest = 84 + gap / 2;
  let way = random() < 0.5 ? -1 : 1;
  if (before < highest + 40) way = 1;
  if (before > lowest - 40) way = -1;
  const y = clamp(before + way * reach * (0.35 + 0.65 * random()), highest, lowest);

  // The first three letters' worth of meeting things: a house, then lanterns, then both.
  const roll = random();
  const first = leg === 0 ? state.made : 9;
  const house = first === 0 || first === 2 || (first > 2 && roll < 0.68);
  const lantern = first === 1 || first === 2 || (first > 2 && (roll > 0.4 || !house));
  const gate = free(state.gates);
  if (!gate) return;
  gate.active = true;
  gate.x = x;
  gate.y = y;
  gate.past = false;
  gate.look = Math.floor(random() * 4);
  gate.cat = house && !lantern && leg >= 1 && y + gap / 2 < floor - 80 && random() < 0.62;
  gate.catTime = -1;
  gate.low = house ? y + gap / 2 + (gate.cat ? 38 : 0) : 0;
  gate.high = lantern ? y - gap / 2 : 0;
  mark(state, x, y);

  // Stamps along the way, most of the time.
  const long = x - beforeX;
  if (random() < 0.8) for (let i = 0; i < 3; i++) put(state, "stamp", beforeX + long * (0.34 + i * 0.16), wayAt(state, beforeX + long * (0.34 + i * 0.16)));
  state.sinceGold += 1;
  const missing = state.lives < LIVES;
  if (missing && random() < 0.3) put(state, "heart", x, y);
  else if (state.sinceGold >= 5 && random() < 0.4) {
    // A golden one is worth a little detour: close to the roof, or close to the lanterns.
    put(state, "gold", x, y + (house && !gate.cat ? 1 : -1) * gap * 0.24);
    state.sinceGold = 0;
  } else if (random() < 0.4) put(state, "stamp", x, y);
  // A chimney where the way goes up: its warm air helps.
  if (before - y > 74 && leg + state.made > 2 && random() < 0.6) {
    const draft = free(state.drafts);
    if (draft) (draft.active = true), (draft.x = beforeX + long * 0.5), (draft.top = floor - 16);
  } else if (leg >= 1 && random() < 0.16 + 0.05 * Math.min(4, leg)) {
    // A pigeon comes the other way, above or below the way itself.
    const bird = free(state.birds);
    if (bird) {
      const middle = beforeX + long * 0.5, at = wayAt(state, middle);
      const over = at > state.height * 0.5;
      const meet = state.x + ((middle - state.x) * (speed + BIRD)) / speed;
      bird.active = true;
      bird.x = meet;
      bird.base = bird.y = clamp(at + (over ? -1 : 1) * (72 + random() * 26), 60, floor - 40);
      bird.phase = random() * 6.28;
      bird.shy = 0;
    }
  }
  state.made += 1;
  state.nextX = x + every + random() * 60;
}
const BIRD = 46; // px a second, against the plane

/** The first touch: whoever has the plane throws it. */
export function throwPlane(state) {
  if (state.mode !== "hold") return;
  state.mode = "throw";
  state.modeTime = 0;
}
export function holdPlane(state, held) {
  state.held = held;
}

function bump(state, kind) {
  if (state.hurt > 0) return;
  state.lives -= 1;
  state.bumps += 1;
  state.hurt = GRACE;
  state.slow = 1;
  state.steer = 1;
  state.vy *= -0.35;
  emit(state, "bump", kind, state.x, state.y);
  if (state.lives <= 0) {
    state.over = true;
    state.mode = "down";
    state.modeTime = 0;
    state.vy = -60;
  }
}

/** A box, and the plane as a small ball with a smaller one for its nose. */
function touches(state, left, right, top, bottom) {
  const near = (px, py, r) => {
    const dx = px - clamp(px, left, right), dy = py - clamp(py, top, bottom);
    return dx * dx + dy * dy < r * r;
  };
  return near(state.x - 4, state.y, 10) || near(state.x + 14, state.y, 5);
}

/** What a falling plane comes to lie on. */
export function restAt(state, x, y) {
  for (const gate of state.gates) if (gate.active && gate.low && Math.abs(x - gate.x) < HOUSE - 6 && y < gate.low + 10) return gate.low;
  return floorOf(state) - 2;
}

export function stepFlight(state, dt) {
  state.eventCount = 0;
  state.time += dt;
  state.modeTime += dt;
  const { speed, gap } = pace(state.leg, state.calm);
  if (state.hurt > 0) state.hurt = Math.max(0, state.hurt - dt);
  if (state.loop > 0) state.loop = Math.max(0, state.loop - dt / 0.6);
  state.slow *= Math.exp(-2.6 * dt);
  if (state.mode === "hold") {
    state.y = state.homeY;
    return;
  }
  if (state.mode === "throw") {
    if (state.modeTime < THROW) return;
    state.mode = "fly";
    state.modeTime = 0;
    state.vy = -70;
    state.steer = 1;
    emit(state, "throw", "", state.x, state.y);
  }
  if (state.mode === "read") {
    // Whoever has it takes it in on the one side of the window and will throw it from the other.
    const t = Math.min(1, state.modeTime / READ);
    state.x = state.goalX - PAWS * (1 - t * t * (3 - 2 * t));
    if (t < 1) return;
    state.leg += 1;
    startLeg(state, state.goalX, state.goalY);
    state.mode = "throw";
    state.modeTime = 0;
    emit(state, "fold", "", state.x, state.y);
    return;
  }
  if (state.mode === "land") {
    const t = Math.min(1, state.modeTime / LAND), t2 = t * t, t3 = t2 * t;
    const h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2;
    state.x = state.fromX + (state.goalX - PAWS - state.fromX) * h01 + speed * LAND * h10;
    state.y = state.fromY + (state.goalY - state.fromY) * h01 + state.fromVy * LAND * h10;
    state.vy *= Math.exp(-3 * dt);
    if (t >= 1) {
      state.mode = "read";
      state.modeTime = 0;
      state.letters += 1;
      state.score += DELIVERED;
      state.vy = 0;
      state.hurt = 0;
      emit(state, "delivered", state.letters % 2 ? "them" : "me", state.x, state.y, DELIVERED);
    }
    return;
  }
  if (state.mode === "down") {
    // Out of hearts: it flutters down, this way and that, onto whatever is below.
    state.x += Math.max(0, speed * 0.5 * (1 - state.modeTime / 1.3)) * dt;
    state.vy = Math.min(96, state.vy + 190 * dt);
    state.y += state.vy * dt;
    const rest = restAt(state, state.x, state.y) - 9;
    if (state.y >= rest) {
      state.y = rest;
      state.mode = "done";
      state.modeTime = 0;
      emit(state, "landed", "", state.x, state.y);
    }
    return;
  }
  if (state.mode === "done") return;

  // ---------- in the air ----------
  state.x += speed * (1 - 0.62 * state.slow) * dt;
  state.vy += (state.held ? -CLIMB : SINK) * dt;
  let drafted = false;
  for (const draft of state.drafts) {
    if (!draft.active) continue;
    if (draft.x < state.x - state.width) draft.active = false;
    else if (Math.abs(draft.x - state.x) < DRAFT && state.y > 90) {
      drafted = true;
      state.vy -= 1150 * dt;
    }
  }
  if (drafted && !state.drafted) emit(state, "draft", "", state.x, state.y);
  state.drafted = drafted;
  if (state.steer > 0) {
    // Thrown, or after a bump: the wind sets it right for a moment.
    const want = clamp((wayAt(state, state.x + 46) - state.y) * 3.4, UP, DOWN);
    state.vy += (want - state.vy) * ease(13, dt) * state.steer;
    state.steer = Math.max(0, state.steer - dt / (state.hurt > 0 ? 1.15 : 0.7));
  }
  state.vy = clamp(state.vy, drafted ? UP * 1.25 : UP, DOWN);
  state.y += state.vy * dt;
  if (state.y < CEILING) {
    state.y = CEILING;
    state.vy = Math.max(0, state.vy);
  }
  const floor = floorOf(state);
  if (state.y > floor - 8) {
    state.y = floor - 8;
    state.vy = Math.min(state.vy, -150);
    bump(state, "roof");
    if (state.over) return;
  }

  while (state.nextX < state.x + state.width + 120 && state.nextX < state.goalX - 360) makeGate(state);

  for (const gate of state.gates) {
    if (!gate.active) continue;
    if (gate.x < state.x - state.width) {
      gate.active = false;
      continue;
    }
    if (gate.cat) {
      // It has seen the plane: it wiggles, then it swipes.
      if (gate.catTime < 0 && gate.x - state.x < speed * 0.95 && gate.x > state.x) {
        gate.catTime = 0;
        emit(state, "wiggle", "", gate.x, gate.low);
      } else if (gate.catTime >= 0) {
        const was = gate.catTime;
        gate.catTime += dt;
        if (was < CAT_AT && gate.catTime >= CAT_AT) emit(state, "swipe", "", gate.x, gate.low);
      }
    }
    if (!gate.past && state.x > gate.x + HOUSE) {
      gate.past = true;
      if (gate.cat && state.hurt === 0) {
        state.score += 2;
        emit(state, "missed", "cat", gate.x, gate.low - 60, 2);
      }
    }
    if (state.hurt > 0) continue;
    if (gate.low && touches(state, gate.x - HOUSE + 5, gate.x + HOUSE - 5, gate.low + 6, floor + 40)) bump(state, "house");
    else if (gate.high && touches(state, gate.x - LANTERN, gate.x + LANTERN, -40, gate.high - 3)) bump(state, "lantern");
    else if (gate.cat && catReach(gate) > 0 && touches(state, gate.x - 16, gate.x + 14, gate.low - 30 - 48 * catReach(gate), gate.low)) bump(state, "cat");
    if (state.over) return;
  }
  for (const bird of state.birds) {
    if (!bird.active) continue;
    bird.x -= BIRD * dt;
    bird.phase += dt * 2.3;
    if (bird.shy > 0) (bird.shy += dt), (bird.base -= 210 * dt);
    bird.y = bird.base + Math.sin(bird.phase) * 7;
    if (bird.x < state.x - state.width) bird.active = false;
    else if (state.hurt === 0 && !bird.shy && touches(state, bird.x - 13, bird.x + 13, bird.y - 9, bird.y + 9)) {
      bird.shy = 0.01;
      bump(state, "pigeon");
      if (state.over) return;
    }
  }
  for (const thing of state.stampPool) {
    if (!thing.active) continue;
    const dx = thing.x - state.x, dy = thing.y - state.y;
    if (dx < -state.width) thing.active = false;
    else if (dx * dx + dy * dy < 30 * 30) {
      thing.active = false;
      if (thing.kind === "heart") state.lives = Math.min(LIVES, state.lives + 1);
      else {
        const value = thing.kind === "gold" ? 5 : 1;
        state.score += value;
        state.stamps += 1;
        if (value > 1) state.loop = 1;
        emit(state, "stamp", thing.kind, thing.x, thing.y, value);
        continue;
      }
      emit(state, "heart", "", thing.x, thing.y);
    }
  }
  if (state.x > state.goalX - speed * LAND * 1.35) {
    state.mode = "land";
    state.modeTime = 0;
    state.fromX = state.x;
    state.fromY = state.y;
    state.fromVy = state.vy;
  }
}

export const CAT_AT = 0.42; // seconds of wiggling before it swipes
/** How far up the cat's paw is, 0 to 1. */
export function catReach(gate) {
  const t = gate.catTime - CAT_AT;
  if (t < 0 || t > 0.62) return 0;
  return t < 0.1 ? t / 0.1 : t < 0.4 ? 1 : 1 - (t - 0.4) / 0.22;
}
