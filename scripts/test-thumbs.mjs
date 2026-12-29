// The thumb kiss (round 7): shared/thumbs.js decides when two thumbs count, server/lib/thumbs.js keeps them for seconds,
// src/lib/thumbLine.js is a phone's side. Here: early, late, one lets go, both at once, clocks 3 s apart, slow lines, lost
// words; and two whole phones against the server's rules on a made-up clock, whose buzzes must fall together.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { AHEAD_MS, BEAT_MS, HEARD_MS, KISS_MS, LEAST_MS, LINGER_MS, ahead, atHere, heard, isOver, nextBeat, noClock, noThumbs, phaseOf, said } from "../shared/thumbs.js";
import { makeThumbLine } from "../src/lib/thumbLine.js";
import { wordsFor } from "../src/world/me/us/thumb/words.js";

// ---------- the server's rules ----------

const couple = () => {
  let state = noThumbs();
  const say = (who, down, now) => {
    const { state: next, ...answer } = said(state, { who, other: who === "a" ? "b" : "a", down }, now);
    state = next;
    return answer;
  };
  return { say, over: (now) => isOver(state, now) };
};

test("Both at once, or one waiting for the other: one moment, a little ahead of the second", () => {
  const { say } = couple();
  assert.deepEqual(say("a", true, 1000), { met: false, at: null, theirs: false });
  assert.deepEqual(say("b", true, 1000), { met: true, at: 1000 + AHEAD_MS, theirs: true });
  const late = couple();
  late.say("a", true, 0);
  for (let t = 2500; t <= 40_000; t += 2500) assert.equal(late.say("a", true, t).met, false, "still holding is no news");
  assert.equal(late.say("b", true, 41_000).at, 41_000 + AHEAD_MS);
  assert.equal(late.say("a", true, 42_500).at, 41_000 + AHEAD_MS, "whoever holds on is answered the same moment");
});

test("A thumb still counts for 1.5 s after it was lifted, and not longer", () => {
  const near = couple();
  near.say("a", true, 0);
  near.say("a", false, 300);
  assert.deepEqual(near.say("b", true, 300 + LINGER_MS - 1), { met: true, at: 300 + LINGER_MS - 1 + AHEAD_MS, theirs: false });
  const far = couple();
  far.say("a", true, 0);
  far.say("a", false, 300);
  assert.equal(far.say("b", true, 300 + LINGER_MS).met, false);
  // Two quick taps, neither held: still a kiss.
  const taps = couple();
  taps.say("a", true, 0);
  taps.say("a", false, 80);
  assert.equal(taps.say("b", true, 900).met, true);
  assert.equal(taps.say("b", false, 980).at, 900 + AHEAD_MS, "letting go before it doesn't take it back");
});

test("One slips and is back: the same kiss goes on. Away for longer: a new one", () => {
  const { say } = couple();
  say("a", true, 0);
  const { at } = say("b", true, 0);
  for (const who of ["a", "b"]) assert.equal(say(who, true, at + 3000).met, false);
  assert.equal(say("a", false, at + 5000).at, null);
  assert.deepEqual(say("a", true, at + 5400), { met: true, at, theirs: true });
  say("b", true, at + 5500);
  say("b", false, at + 7000);
  const again = say("b", true, at + 7000 + LINGER_MS + 1);
  assert.equal(again.at, at + 7000 + LINGER_MS + 1 + AHEAD_MS);
  // Tapping on and on before it has begun doesn't push it away.
  const eager = couple();
  eager.say("a", true, 0);
  const first = eager.say("b", true, 0).at;
  for (let t = 100; t < 1000; t += 200) {
    eager.say("b", false, t);
    assert.equal(eager.say("b", true, t + 100).at, first);
  }
});

test("A phone that went quiet is gone after 6 s; a lift without a press is nothing; the end is at 20 s", () => {
  const { say } = couple();
  say("a", true, 0);
  assert.equal(say("b", true, HEARD_MS).met, false);
  assert.deepEqual(couple().say("a", false, 0), { met: false, at: null, theirs: false });
  const long = couple();
  long.say("a", true, 0);
  const { at } = long.say("b", true, 0);
  for (let t = 2500; t < at + KISS_MS; t += 2500) for (const who of ["a", "b"]) assert.equal(long.say(who, true, t).at, at);
  assert.equal(long.say("a", true, at + KISS_MS).at, null);
});

test("Nothing is kept: a few seconds after the last word the couple is forgotten", () => {
  const { say, over } = couple();
  say("a", true, 0);
  assert.equal(over(1), false);
  say("a", false, 100);
  assert.equal(over(100 + LINGER_MS), true);
});

// ---------- the clocks ----------

test("A phone's clock may be 3 s wrong (or an hour): the server's moment is found from its answers", () => {
  for (const wrong of [-3000, 0, 3000, 3_600_000]) {
    let clock = noClock(); // server time = phone time + wrong
    clock = heard(clock, { now: 10_000 + 90 + wrong, sent: 10_000, got: 10_120 }); // 90 ms there, 30 ms back
    assert.ok(Math.abs(ahead(clock) - wrong) <= 60, `half the way there and back: ${ahead(clock) - wrong}`);
    clock = heard(clock, { now: 12_500 + 20 + wrong, sent: 12_500, got: 12_600 }); // 20 there, 80 back
    assert.ok(Math.abs(ahead(clock) - wrong) <= 30, "every answer narrows it");
    clock = heard(clock, { now: 13_000 + wrong, got: 13_010 }); // the live channel
    assert.ok(Math.abs(ahead(clock) - wrong) <= 10);
    assert.ok(Math.abs(atHere(clock, 20_000 + wrong) - 20_000) <= 10);
  }
  // Only ever heard on the channel: later than the truth by the way here, no more.
  assert.equal(ahead(heard(noClock(), { now: 5000, got: 5080 })), -80);
  assert.equal(ahead(noClock()), 0);
  // The clock was set: the old bounds go.
  const set = heard(heard(noClock(), { now: 1000, sent: 0, got: 100 }), { now: 9000, sent: 200, got: 300 });
  assert.equal(ahead(set), 8750);
});

test("Phases and beats: two at least, then for as long as both hold, 20 s at most; a late phone falls in with the next beat", () => {
  assert.equal(phaseOf({ at: 100, now: 99, both: true }), "coming");
  assert.equal(phaseOf({ at: 100, now: 100, both: false }), "kiss");
  assert.equal(phaseOf({ at: 100, now: 100 + LEAST_MS, both: false }), "after");
  assert.equal(phaseOf({ at: 100, now: 100 + LEAST_MS, both: true }), "kiss");
  assert.equal(phaseOf({ at: 100, now: 100 + KISS_MS, both: true }), "after");
  assert.deepEqual(nextBeat(1000, 200), { beat: 0, at: 1000 });
  assert.deepEqual(nextBeat(1000, 1060), { beat: 0, at: 1000 }, "a moment late is now");
  assert.deepEqual(nextBeat(1000, 1300), { beat: 1, at: 1000 + BEAT_MS });
});

// ---------- two phones and a server ----------

/** Time that only moves when it's told to, with timers. */
function madeUpTime() {
  let now = 0;
  let id = 0;
  const due = new Map();
  const timers = { setTimeout: (fn, ms = 0) => (due.set(++id, { at: now + Math.max(0, ms), fn }), id), clearTimeout: (key) => due.delete(key) };
  const settle = async () => { for (let i = 0; i < 12; i += 1) await null; };
  const until = async (end) => {
    await settle();
    for (;;) {
      const [key, first] = [...due].filter(([, t]) => t.at <= end).sort((x, y) => x[1].at - y[1].at || x[0] - y[0])[0] ?? [];
      if (!first) break;
      due.delete(key);
      now = Math.max(now, first.at);
      first.fn();
      await settle();
    }
    now = end;
  };
  return { timers, until, now: () => now };
}

/** `line.a = { up, down, live, clock, lost(n) }`: ms to the server and back, on the live channel, and how wrong its clock is. */
function world(line) {
  const time = madeUpTime();
  const buzzes = { a: [], b: [] };
  let state = noThumbs();
  const SERVER = 1_700_000_000_000;
  const phones = {};
  const way = (ms, fn) => time.timers.setTimeout(fn, ms);
  for (const who of ["a", "b"]) {
    const { up = 40, down = 40, clock = 0, lost = () => false } = line[who] ?? {};
    let asked = 0;
    phones[who] = makeThumbLine({
      clock: () => time.now() + clock,
      timers: time.timers,
      beat: (n) => buzzes[who].push({ n, t: time.now() }),
      post: (isDown) =>
        new Promise((resolve, reject) => {
          const mine = ++asked;
          way(up, () => {
            if (lost(mine)) return way(down, () => reject(new Error("no connection")));
            const now = SERVER + time.now();
            const { state: next, met, at, theirs } = said(state, { who, other: who === "a" ? "b" : "a", down: isDown }, now);
            state = next;
            way(down, () => resolve({ ok: true, sent: true, now, at, theirs }));
            for (const to of ["a", "b"]) {
              const live = line[to]?.live ?? 60;
              if (live === null) continue;
              way(live, () => phones[to].hear("thumb", { from: who, down: isDown, now }, to === "a" ? "b" : "a"));
              if (met) way(live + (line[to]?.swap ? -30 : 0), () => phones[to].hear("thumbs", { at, now }, to === "a" ? "b" : "a"));
            }
          });
        }),
    });
  }
  /** Beats of the same number on both phones, and how far apart they fell. */
  const apart = () => buzzes.a.map(({ n, t }) => [n, buzzes.b.find((x) => x.n === n)?.t - t]).filter(([, d]) => !Number.isNaN(d));
  return { ...phones, time, buzzes, apart };
}
const together = (w, within) => {
  const pairs = w.apart();
  assert.ok(pairs.length >= 2, `both buzzed: ${JSON.stringify(w.buzzes)}`);
  for (const [n, d] of pairs) assert.ok(Math.abs(d) <= within, `beat ${n} was ${d} ms apart`);
};

test("Two phones, clocks 3 s apart each way: the same beats at the same moment, until one lets go", async () => {
  const w = world({ a: { clock: 3000 }, b: { clock: -3000 } });
  w.a.down();
  await w.time.until(2000);
  assert.deepEqual([w.a.get().phase, w.a.get().holding, w.b.get().theirs], ["idle", true, true]);
  w.b.down();
  await w.time.until(2600);
  assert.deepEqual([w.a.get().phase, w.b.get().phase], ["coming", "coming"]);
  await w.time.until(8000);
  assert.deepEqual([w.a.get().phase, w.b.get().phase], ["kiss", "kiss"]);
  w.a.up();
  await w.time.until(9500);
  assert.deepEqual([w.a.get().phase, w.b.get().phase, w.b.get().holding], ["after", "after", true]);
  together(w, 5);
  assert.deepEqual(w.buzzes.a.map((x) => x.n), [0, 1, 2, 3, 4]);
  assert.equal(w.buzzes.a[0].t, 2000 + 40 + AHEAD_MS);
});

test("Lines that are slower one way than the other, by 180 and by 150 ms, against each other: apart by half of each at most", async () => {
  const w = world({ a: { up: 220, down: 40, live: 90 }, b: { up: 30, down: 180, live: 200, clock: 777 } });
  w.a.down();
  await w.time.until(3000);
  w.b.down();
  await w.time.until(9000);
  together(w, (180 + 150) / 2);
});

test("Two quick taps a second apart: one kiss of two beats on both, neither holding", async () => {
  const w = world({ a: { clock: -3000 } });
  w.a.down();
  await w.time.until(120);
  w.a.up();
  await w.time.until(1000);
  w.b.down();
  await w.time.until(1100);
  w.b.up();
  await w.time.until(6000);
  assert.deepEqual([w.buzzes.a.map((x) => x.n), w.buzzes.b.map((x) => x.n)], [[0, 1], [0, 1]]);
  together(w, 5);
  assert.equal(w.a.get().phase, "after");
});

test("A really slow line (1.4 s each way) still counts: its phone falls in with the beat", async () => {
  const w = world({ a: { up: 1400, down: 1400, live: 1400 }, b: {} });
  w.a.down();
  await w.time.until(200);
  w.b.down();
  await w.time.until(7000);
  assert.ok(w.buzzes.a.length >= 3, JSON.stringify(w.buzzes));
  assert.equal(w.a.get().phase, "kiss");
  w.b.up();
  await w.time.until(12_000);
  assert.equal(w.a.get().phase, "after");
});

test("The live line is gone on one phone: its own words to the server still bring the other's thumb", async () => {
  const w = world({ a: { live: null }, b: {} });
  w.a.down();
  await w.time.until(1000);
  w.b.down();
  await w.time.until(9000);
  assert.equal(w.a.get().phase, "kiss");
  together(w, 5);
});

test("The two words change places on their way: nothing is missed", async () => {
  const w = world({ a: { swap: true }, b: { swap: true } });
  w.a.down();
  await w.time.until(500);
  w.b.down();
  await w.time.until(5000);
  w.b.up();
  await w.time.until(5400);
  w.b.down();
  await w.time.until(8000);
  assert.deepEqual([w.a.get().phase, w.b.get().phase], ["kiss", "kiss"], "slipped for 0.4 s, and it goes on");
  together(w, 5);
});

test("Missed by a moment: it was close, nothing failed, and it's forgotten soon", async () => {
  const w = world({});
  w.a.down();
  await w.time.until(500);
  w.a.up();
  await w.time.until(3500);
  w.b.down();
  await w.time.until(4300);
  assert.deepEqual([w.b.get().close, w.b.get().phase, w.a.get().close, w.a.get().theirs], [true, "idle", true, true]);
  await w.time.until(11_000);
  assert.deepEqual([w.b.get().close, w.a.get().close], [false, false]);
  assert.deepEqual(w.buzzes, { a: [], b: [] });
});

test("Held to the end: 20 beats, then both rest until pressed again", async () => {
  const w = world({ b: { clock: 3000 } });
  w.a.down();
  w.b.down();
  await w.time.until(30_000);
  assert.deepEqual([w.buzzes.a.length, w.buzzes.b.length], [20, 20]);
  assert.deepEqual([w.a.get().phase, w.a.get().rested, w.a.get().holding], ["after", true, false]);
  together(w, 5);
  w.a.up();
  w.b.up();
  await w.time.until(31_000);
  w.a.down();
  w.b.down();
  await w.time.until(34_000);
  assert.equal(w.a.get().phase, "kiss");
});

test("No connection: said plainly, tried again by itself, and a phone that vanishes isn't kissed for long", async () => {
  const w = world({ a: { lost: (n) => n <= 2 } });
  w.a.down();
  await w.time.until(200);
  assert.equal(w.a.get().trouble, true);
  await w.time.until(4000);
  assert.equal(w.a.get().trouble, false);
  // b's phone goes under a bridge as they kiss: every further word of it is lost.
  let gone = false;
  const v = world({ b: { lost: () => gone } });
  v.a.down();
  v.b.down();
  await v.time.until(4000);
  gone = true;
  await v.time.until(4000 + HEARD_MS + 1000);
  assert.equal(v.a.get().phase, "after");
});

test("Another phone of the same person, with no thumb on it, stays quiet", async () => {
  const w = world({});
  const pad = makeThumbLine({ clock: w.time.now, timers: w.time.timers, post: async () => assert.fail("says nothing"), beat: () => assert.fail("buzzes nothing") });
  pad.hear("thumb", { from: "b", down: true, now: 5 }, "b");
  pad.hear("thumbs", { at: 1000, now: 5 }, "b");
  await w.time.until(3000);
  assert.equal(pad.get().phase, "idle");
});

test("Whatever happened, the words are kind, and there are always some", () => {
  const either = [true, false];
  const seen = new Set();
  for (const phase of ["idle", "coming", "kiss", "after"])
    for (const holding of either)
      for (const theirs of either)
        for (const close of either)
          for (const rested of either)
            for (const down of either)
              for (const here of either)
                for (const called of either) {
                  const { title, more } = wordsFor({ phase, holding, theirs, close, rested, down, here, called, name: "mochi" });
                  assert.ok(title);
                  seen.add(title).add(more);
                }
  for (const line of seen) {
    assert.equal(line, line.toLowerCase());
    assert.doesNotMatch(line, /fail|miss|error|wrong|too (late|early|slow)|undefined/, line);
  }
});

test("Neither the server's part nor the phone's writes anything down", async () => {
  for (const file of ["../server/lib/thumbs.js", "../shared/thumbs.js", "../src/lib/thumbLine.js"]) assert.doesNotMatch(await readFile(new URL(file, import.meta.url), "utf8"), /schema|getDb|console\.|localStorage|localStore/, file);
  assert.match(await readFile(new URL("../src/lib/live.js", import.meta.url), "utf8"), /PASSING = new Set\(\[[^\]]*"thumb", "thumbs"/, "not listened to while the channel says the last 2 minutes again");
});
