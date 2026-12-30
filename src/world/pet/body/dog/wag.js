// How a dog wags. Its hips begin and its tail follows, one part after the other, so the tip cracks a little like a whip. A tail
// doesn't go up and down but from side to side: to you it's lower, away from you higher, and at both ends it's seen shorter. It
// comes in waves: a few wide ones, two small ones, on again; and when it stops it doesn't stop, it dies away. Lying down it knocks
// on the ground. And a long loose tail, when the joy is too big for it, goes round and round.
import { clamp } from "../bones.js";

const TAU = Math.PI * 2;
/** How far round (radians) and how much later each part of the tail is, and how high it knocks lying down. */
const WIDE = [0.72, 0.86, 0.98, 1.06], LATE = [0, 0.5, 0.98, 1.42], KNOCK = [16, 27, 32, 34];
/** How much lower what comes towards you is seen. */
const NEARER = 0.4;

/** One knock: up softly, down at once, and a small one after it. */
const knock = (p) => {
  const u = p - Math.floor(p);
  if (u < 0.52) return Math.sin((u / 0.52) * (Math.PI / 2)) ** 1.4;
  if (u < 0.76) return 1 - ((u - 0.52) / 0.24) ** 2;
  return u < 0.92 ? 0.14 * Math.sin(((u - 0.76) / 0.16) * Math.PI) : 0;
};

export class Wag {
  constructor(breed) {
    const T = breed.tail;
    this.quick = (breed.wagFast ?? 2.1) / 2.1;
    this.loose = 1 - (T.stiff ?? 0);
    this.long = T.long.reduce((a, b) => a + b, 0);
    this.much = T.wag ?? 1;
    this.at = 0; // how many times it has been there and back
    this.big = 0; // how wide it wags now
    this.wave = 1;
    this.round = 0; // 1: it goes round and round
    this.rounds = false;
    this.next = 0;
    this.aside = 0;
  }
  step(dt, much) {
    if (much > 0.05 && this.big < 0.03) (this.next = this.at + 3 + Math.random() * 3), (this.wave = 1), (this.aside = (Math.random() - 0.35) * 0.3), (this.rounds = false);
    if (this.at > this.next) {
      // The next wave: smaller or wider than this one, and now and then hardly any.
      const small = this.wave > 0.8 && Math.random() < 0.7;
      this.wave = much > 0.85 ? (small ? 0.7 : 1.08) : small ? 0.3 + Math.random() * 0.35 : 0.85 + Math.random() * 0.25;
      this.rounds = !small && much > 0.92 && this.long > 26 && this.loose > 0.6 && Math.random() < 0.55;
      this.next = this.at + (small ? 1.5 + Math.random() : 3 + Math.random() * 4);
    }
    const aim = much > 0.03 ? (0.3 + 0.7 * much) * this.wave : 0;
    this.big += (aim - this.big) * (1 - Math.exp(-dt * (aim > this.big ? 6.5 : 2.8)));
    if (aim === 0 && this.big < 0.012) this.big = 0;
    this.round += ((this.rounds && much > 0.8 ? 1 : 0) - this.round) * (1 - Math.exp(-dt * 5));
    this.at += dt * (1.35 + 2.05 * this.big) * this.quick;
  }
  get still() {
    return this.big === 0;
  }
  /** Its hips, a little ahead of its tail: -1 to 1. */
  get hips() {
    return Math.sin(this.at * TAU + 0.7) * clamp((this.big - 0.28) / 0.6, 0, 1.1);
  }
  /** Part `i`: { out: how much of its length is seen, low: how much lower it's seen, up: degrees }. `lies`, `wrap`: how it lies. */
  part(i, lies, wrap) {
    const { big, loose, round } = this;
    if (!big) return NONE;
    const late = this.at * TAU - LATE[i] * (0.25 + 0.75 * loose);
    const side = (Math.sin(late) * WIDE[i] * big * (1 - 0.6 * lies) + this.aside * big) * this.much;
    const down = knock(this.at * 0.9 - i * 0.05) * big;
    return {
      out: Math.cos(side),
      low: Math.sin(side) * NEARER,
      up: (Math.sin(late) * -5 + (i ? 3 : 15) * loose) * big * (1 - lies) * (1 - round) + Math.cos(late) * 30 * round * big + down * KNOCK[i] * lies * (1 - wrap) - down * (i > 1 ? 15 : 0) * wrap,
    };
  }
}
const NONE = { out: 1, low: 0, up: 0 };
