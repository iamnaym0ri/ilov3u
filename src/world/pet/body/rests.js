// Nobody holds quite still. Every few seconds its weight goes onto the other hip, its head is a little higher or lower, and it
// looks not quite where it looked. Both rigs lay it on top of the pose; asleep, walking and in the air there's none of it.
const KEYS = { x: 1.15, neck: 3.4, head: 3.2, yaw: 0.16 };

export class Rests {
  constructor(t) {
    // (Dice of its own: what else it does by chance doesn't hang on this.)
    let seed = 1 + Math.floor(t * 1e6);
    this.dice = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    this.next = t + 1 + this.dice() * 3;
    this.busy = false;
    for (const key in KEYS) this[key] = { at: 0, to: 0, v: 0 };
  }
  step(dt, t, on) {
    if (t > this.next) {
      for (const key in KEYS) this[key].to = on && (key !== "yaw" || this.dice() < 0.5) ? (this.dice() * 2 - 1) * KEYS[key] : 0;
      this.next = t + 2.2 + this.dice() * 4.2;
    }
    this.busy = false;
    for (const key in KEYS) {
      const one = this[key];
      if (!on) one.to = 0;
      // (Softly there, never past it.)
      one.v += ((one.to - one.at) * 20 - one.v * 9) * dt;
      one.at += one.v * dt;
      if (Math.abs(one.to - one.at) > KEYS[key] * 0.02 || Math.abs(one.v) > KEYS[key] * 0.05) this.busy = true;
    }
  }
  /** Nothing of it moves, and nothing will in the next moment. */
  calm(t) {
    return !this.busy && t < this.next - 0.05;
  }
}
