import assert from "node:assert/strict";
import { test } from "node:test";
import { makeSongPlayer } from "../src/shrine/stage/songPlayer.js";

// The shrine's song (request 519): when it sounds and what the card says, against a made-up phone that
// counts our own running sound as "something plays", as iOS does.
const tick = async (n = 30) => {
  for (let i = 0; i < n; i += 1) await null;
};

function phone({ subscriber = false } = {}) {
  const it = { ctx: "suspended", sounding: new Set(), otherApp: false, refuses: false, loads: true, asked: 0, full: null, clock: 0, timers: [], log: [] };
  let hear = () => {};
  const to = (state) => {
    if (it.ctx === state) return;
    it.ctx = state;
    hear(state === "running");
  };
  const resume = () => !it.refuses && to("running");
  it.interrupt = () => ((it.refuses = true), it.full && (it.full = "interrupted"), to("interrupted"));
  it.free = () => (it.refuses = false);
  /** Time passes: what was due by then happens, in order. */
  it.pass = async (ms) => {
    const end = it.clock + ms;
    for (;;) {
      await tick();
      const next = it.timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!next) break;
      it.timers.splice(it.timers.indexOf(next), 1);
      it.clock = Math.max(it.clock, next.at);
      next.fn();
    }
    it.clock = end;
    await tick();
  };
  it.heard = () => [...it.sounding].filter(() => it.ctx === "running").join("+") || (it.full === "playing" ? "whole" : "nothing");
  it.player = makeSongPlayer({
    sound: {
      aloud: (on) => (it.aloud = on),
      wake: resume,
      renew: async () => (resume(), it.ctx === "running"),
      running: async () => (resume(), it.ctx === "running"),
      sleep: async () => void (!it.sounding.size && it.ctx === "running" && to("suspended")),
      onState: (listener) => (hear = listener),
      load: async (preview) => (it.loads ? { preview, duration: 30 } : Promise.reject(new Error("offline"))),
      play(buffer, clip, { onLoop }) {
        it.sounding.add(buffer.preview);
        onLoop(clip);
        return { stop: () => it.sounding.delete(buffer.preview) };
      },
    },
    music: {
      status: async () => ({ subscriber }),
      play: async () => ((it.full = "playing"), true),
      pause: () => (it.full = "paused"),
      state: async () => it.full,
      others: async () => ((it.asked += 1), it.otherApp || it.ctx === "running"),
    },
    clip: (clip) => ({ start: clip.start, length: clip.length }),
    now: () => it.clock,
    later: (fn, ms) => {
      const t = { fn, at: it.clock + ms };
      it.timers.push(t);
      return t;
    },
    cancel: (t) => it.timers.includes(t) && it.timers.splice(it.timers.indexOf(t), 1),
  });
  return it;
}
const HERS = { id: "a", preview: "hers", clip: { start: 0, length: 15 } };
const HIS = { id: "b", preview: "his", clip: { start: 0, length: 15 } };
/** What's heard and what the card shows agree. */
const says = (it, heard, trouble = null) => {
  assert.equal(it.heard(), heard);
  assert.deepEqual([it.player.state().playing, it.player.state().trouble], [heard !== "nothing", trouble]);
};
const open = async (it, song = HERS) => {
  it.player.set({ song, enabled: true });
  await it.pass(100);
};

test("It starts by itself; pause then play, as often as wanted", async () => {
  const it = phone();
  await open(it);
  says(it, "hers");
  for (let i = 0; i < 3; i += 1) {
    it.player.toggle();
    await it.pass(100);
    says(it, "nothing");
    assert.equal(it.player.held(), true);
    it.player.toggle();
    await it.pass(100);
    says(it, "hers");
  }
  assert.equal(it.asked, 1, "only the start by itself asked about other apps");
});

test("Mute then unmute plays, and unmuting ends a pause", async () => {
  const it = phone();
  await open(it);
  it.player.set({ muted: true });
  says(it, "nothing");
  it.player.unmute();
  await it.pass(100);
  says(it, "hers");
  it.player.toggle();
  it.player.set({ muted: true });
  it.player.unmute();
  await it.pass(100);
  says(it, "hers");
});

test("Turning to the other shrine and back plays each one's song without asking", async () => {
  const it = phone();
  await open(it);
  for (const [song, heard] of [[HIS, "his"], [HERS, "hers"], [HIS, "his"]]) {
    it.player.set({ song });
    await it.pass(100);
    says(it, heard);
  }
  assert.equal(it.asked, 1);
  // Paused, it stays so on the other shrine too: a pause is for the visit.
  it.player.toggle();
  it.player.set({ song: HERS });
  await it.pass(5000);
  says(it, "nothing");
});

test("The background and back: it plays again, but not when paused or muted", async () => {
  const it = phone();
  await open(it);
  const away = async () => {
    it.player.set({ shown: false });
    await it.pass(200);
    says(it, "nothing");
    it.player.set({ shown: true });
    await it.pass(4000);
  };
  await away();
  says(it, "hers");
  it.player.toggle();
  await away();
  says(it, "nothing");
  it.player.toggle();
  it.player.set({ muted: true });
  await away();
  says(it, "nothing");
});

test("Another app plays: it stays quiet and says so; a tap plays over it", async () => {
  const it = phone();
  it.otherApp = true;
  await open(it);
  await it.pass(10_000);
  says(it, "nothing", "other");
  it.player.toggle();
  await it.pass(100);
  says(it, "hers");
  // Paused and unmuted over it too.
  it.player.set({ muted: true });
  it.player.unmute();
  await it.pass(100);
  says(it, "hers");
});

test("The phone's late “something plays” just after our own sound isn't believed", async () => {
  const it = phone();
  it.otherApp = true;
  await open(it);
  it.otherApp = false;
  await it.pass(1000);
  says(it, "hers");
});

test("An interruption: the card says it, and it comes back by itself, once", async () => {
  const it = phone();
  await open(it);
  it.interrupt();
  await it.pass(7000);
  says(it, "nothing", "interrupted");
  it.free();
  await it.pass(2500);
  says(it, "hers");
  assert.equal(it.sounding.size, 1);
  // Paused meanwhile: it stays quiet.
  it.interrupt();
  await it.pass(100);
  it.player.set({ held: true });
  it.free();
  await it.pass(10_000);
  says(it, "nothing");
});

test("A song that can't be fetched says so; a tap tries again", async () => {
  const it = phone();
  it.loads = false;
  await open(it);
  says(it, "nothing", "load");
  it.loads = true;
  it.player.toggle();
  await it.pass(100);
  says(it, "hers");
});

test("A phone that wants a touch first: the first touch starts it", async () => {
  const it = phone();
  it.refuses = true;
  await open(it);
  says(it, "nothing", "touch");
  it.free();
  it.player.touched();
  await it.pass(100);
  says(it, "hers");
});

test("Left while it's starting: nothing plays on behind", async () => {
  for (const song of [HERS, { ...HERS, catalogId: "1", clip: { start: 60, length: 15, whole: true } }]) {
    const it = phone({ subscriber: true });
    it.player.set({ song, enabled: true });
    await tick(3);
    it.player.end();
    await it.pass(5000);
    says(it, "nothing");
  }
});

test("A subscriber's whole song: paused outside is a pause; a call ends and it comes back", async () => {
  const it = phone({ subscriber: true });
  await open(it, { ...HERS, catalogId: "1", clip: { start: 60, length: 15, whole: true } });
  says(it, "whole");
  await it.pass(40_000);
  says(it, "whole");
  it.full = "interrupted";
  await it.pass(1200);
  says(it, "nothing", "interrupted");
  await it.pass(2500);
  says(it, "whole");
  it.full = "paused";
  await it.pass(1200);
  says(it, "nothing");
  assert.equal(it.player.held(), true);
});

test("A tap plays aloud until a pause or the shrine closes; by itself it obeys the silent switch", async () => {
  const it = phone();
  await open(it);
  assert.equal(it.aloud, false, "by itself");
  it.player.toggle();
  it.player.toggle();
  await it.pass(100);
  says(it, "hers");
  assert.equal(it.aloud, true, "a tap on play");
  it.player.set({ song: HIS });
  await it.pass(2000);
  assert.equal(it.aloud, true, "turning the page carries on");
  it.player.toggle();
  assert.equal(it.aloud, false, "paused");
  it.player.toggle();
  it.player.set({ shown: false });
  assert.equal(it.aloud, false, "the app was left");
  it.player.set({ shown: true });
  await it.pass(5000);
  assert.equal(it.aloud, false, "back by itself");
  it.player.set({ muted: true });
  it.player.unmute();
  assert.equal(it.aloud, true, "unmuted by a tap");
  it.player.end();
  assert.equal(it.aloud, false, "the shrine closed");
});
