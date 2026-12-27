import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanSongLinks, startIn } from "../shared/songLinks.js";
import { foldShrine } from "../shared/shrine.js";
import { makePlayer } from "../src/shared/music/player.js";
import { linksFor, muchOf, tubeLink, waysOf } from "../src/shared/music/ways.js";

// Whole songs in the service each of them uses (round 4): the links a song may carry, the order they're tried in, and
// the one player whatever plays.
const TUBE = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const TRACK = "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC";
const APPLE = "https://music.apple.com/us/album/a/1?i=2";
const song = (more = {}) => ({ id: "s", url: APPLE, title: "a song", preview: "https://a/p.m4a", catalogId: "2", clip: { start: 4, length: 15 }, ...more });
const by = (one, how) => waysOf(one, how).map((way) => way.by);

test("A link is only kept under its own service's name; a YouTube link keeps its start", () => {
  assert.equal(cleanSongLinks(null), null);
  assert.equal(cleanSongLinks({ youtube: "https://evil.example/watch?v=dQw4w9WgXcQ", spotify: TUBE, apple: 5 }), null);
  assert.deepEqual(cleanSongLinks({ youtube: "https://youtu.be/dQw4w9WgXcQ?si=x&t=1m23s", spotify: `${TRACK}?si=abc`, tidal: "https://x" }), { youtube: `${TUBE}&t=83s`, spotify: TRACK });
  assert.deepEqual(["?t=83", "?t=83s", "?t=1h1m1s", "?start=9", "?t=", "?t=soon", ""].map((q) => startIn(`https://youtu.be/dQw4w9WgXcQ${q}`)), [83, 83, 3661, 9, null, null, null]);
  assert.equal(tubeLink("dQw4w9WgXcQ", 0), TUBE);
});

test("The shrine's song carries its links; one without them is as it always was", () => {
  const item = (body) => ({ id: "i", kind: "song", body: { setAt: 1, ...body }, mine: true, state: "open", createdAt: 1, place: 1 });
  assert.equal("links" in foldShrine([item({ url: APPLE })]).songs[0], false);
  assert.deepEqual(foldShrine([item({ url: APPLE, links: { youtube: TUBE } })]).songs[0].links, { youtube: TUBE });
  assert.deepEqual(linksFor({ url: TUBE }), { youtube: TUBE }, "the link it was chosen with is one of them");
});

test("Their own service first, then YouTube, then Apple's 30 seconds, then a button that opens it", () => {
  const all = song({ links: { youtube: TUBE, spotify: TRACK } });
  assert.deepEqual(by(all, { listens: "apple", member: true }), ["apple", "youtube", "part", "open"]);
  assert.deepEqual(by(all, { listens: "apple", member: null }), ["apple", "youtube", "part", "open"], "not known yet: it's tried");
  assert.deepEqual(by(all, { listens: "apple", member: false }), ["youtube", "part", "open"]);
  assert.deepEqual(by(all, { listens: "spotify", spotify: true }), ["spotify", "youtube", "part", "open"]);
  assert.deepEqual(by(all, { listens: "spotify" }), ["open", "youtube", "part"], "while Spotify isn't ready it opens there");
  assert.deepEqual(by(all, { listens: "youtube" }), ["youtube", "part", "open"]);
  assert.deepEqual(by(all), ["youtube", "part", "open"], "nobody asked them yet");
});

test("Every combination of missing links ends in something that can be tapped", () => {
  for (const listens of [null, "apple", "spotify", "youtube"])
    for (const member of [true, false, null])
      for (const spotify of [true, false])
        for (const youtube of [TUBE, null])
          for (const track of [TRACK, null])
            for (const preview of ["https://a/p.m4a", null])
              for (const url of [APPLE, TUBE, TRACK, "https://soundcloud.com/a/b"]) {
                const links = { ...(youtube ? { youtube } : {}), ...(track ? { spotify: track } : {}) };
                const ways = waysOf({ id: "s", url, title: "x", preview, links }, { listens, member, spotify });
                assert.ok(ways.length > 0 && ways.every((way) => way.url && muchOf(way, { preview })), JSON.stringify({ listens, links, url }));
                if (listens === "youtube" && (youtube || url === TUBE)) assert.equal(ways[0].by, "youtube");
              }
});

test("YouTube starts where its link says, else where the part of the whole song starts", () => {
  const from = (one) => waysOf(one, { listens: "youtube" })[0].from;
  assert.equal(from(song({ links: { youtube: TUBE } })), 0, "a part of the preview says nothing about the video");
  assert.equal(from(song({ clip: { start: 72, length: 15, whole: true }, links: { youtube: TUBE } })), 72);
  assert.equal(from(song({ clip: { start: 72, length: 15, whole: true }, links: { youtube: `${TUBE}&t=80s` } })), 80);
});

/** A made-up set of services that do as they're told. */
function phone(list) {
  const it = { log: [], tell: {}, clock: 0, turns: 0 };
  const driver = (name) => (ask) => {
    it.log.push(`${name} begins`);
    it.tell[name] = ask.tell;
    return { pause: () => it.log.push(`${name} pauses`), resume: (at) => it.log.push(`${name} goes on at ${Math.round(at)}`), stop: () => it.log.push(`${name} stops`) };
  };
  it.player = makePlayer({
    waysFor: (_, broken) => list.filter((way) => !broken.has(`${way.by}:u:`)),
    drivers: { apple: driver("apple"), youtube: driver("youtube"), part: driver("part") },
    turn: { take: (stop) => ((it.stop = stop), (it.turns += 1)), end() {} },
    now: () => it.clock,
  });
  return it;
}
const WAYS = [{ by: "apple", from: 10 }, { by: "youtube", from: 0 }, { by: "part" }];
const S = { id: "s", url: "u", duration: 180 };

test("Pause always comes back where it was, whatever plays", () => {
  const it = phone(WAYS);
  it.player.hear(S, { place: "shrine" });
  assert.equal(it.player.state().phase, "loading");
  it.tell.apple({ is: "playing", at: 10, length: 180 });
  it.clock += 5000;
  assert.equal(Math.round(it.player.place()), 15);
  for (let i = 0; i < 3; i += 1) {
    it.player.toggle(S, { place: "shrine" });
    assert.equal(it.player.state().phase, "paused");
    it.clock += 60_000;
    it.player.toggle(S, { place: "shrine" });
    assert.equal(it.log.at(-1), "apple goes on at 15");
    it.tell.apple({ is: "playing", at: 15 });
    assert.equal(it.player.state().phase, "playing");
  }
  assert.equal(it.log.filter((line) => line === "apple begins").length, 1);
});

test("One that can't goes to the next by itself, or says why and waits for a tap", () => {
  const it = phone(WAYS);
  it.player.hear(S, { place: "shrine" });
  it.tell.apple({ is: "failed", why: "member", next: true });
  assert.deepEqual([it.player.state().by, it.player.state().phase], ["youtube", "loading"]);
  it.tell.youtube({ is: "failed", why: "refused", forGood: true });
  assert.deepEqual([it.player.state().phase, it.player.state().why], ["no", "refused"]);
  // Apple's was a "not now", YouTube's was for good: the next tap leaves YouTube out.
  it.player.toggle(S, { place: "shrine" });
  it.tell.apple({ is: "failed", why: "member", next: true });
  assert.equal(it.player.state().by, "part");
});

test("Never two at once: another begins, this one pauses; another song here puts the first away", () => {
  const it = phone(WAYS);
  it.player.hear(S, { place: "shrine" });
  it.tell.apple({ is: "playing", at: 10 });
  it.stop();
  assert.equal(it.player.state().phase, "paused");
  it.player.hear({ ...S, id: "t" }, { place: "chat:u" });
  assert.deepEqual(it.log.slice(-2), ["apple stops", "apple begins"]);
  assert.equal(it.player.has(S, "shrine"), false);
  // What the first one still says is no longer heard.
  const { state } = it.player;
  const before = state();
  it.player.leave("shrine");
  assert.equal(state(), before, "only the one in front is put away");
  it.player.leave("chat:u");
  assert.equal(state().phase, "idle");
});

test("A pause while it's still on its way puts it away; one that crosses with the start is kept", () => {
  const it = phone(WAYS);
  it.player.hear(S, { place: "shrine" });
  it.player.pause();
  assert.equal(it.player.state().phase, "idle");
  it.player.hear(S, { place: "shrine" });
  it.tell.apple({ is: "playing", at: 10 });
  it.player.pause("away");
  it.tell.apple({ is: "playing", at: 10 });
  assert.deepEqual([it.player.state().phase, it.log.at(-1)], ["paused", "apple pauses"]);
  // The service says "paused" itself: the reason stays. Its own play button, later, counts.
  it.tell.apple({ is: "paused" });
  assert.equal(it.player.state().why, "away");
  it.clock += 3000;
  it.tell.apple({ is: "playing", at: 10 });
  assert.equal(it.player.state().phase, "playing");
});

test("The bead isn't disturbed while the song goes along as expected", () => {
  const it = phone(WAYS);
  it.player.hear(S, { place: "shrine" });
  it.tell.apple({ is: "playing", at: 10, length: 180 });
  const { mark } = it.player.state();
  it.clock += 1000;
  it.tell.apple({ is: "time", at: 11.2, length: 180 });
  assert.equal(it.player.state().mark, mark);
  it.tell.apple({ is: "time", at: 60, length: 180 });
  assert.equal(it.player.state().mark.at, 60);
  it.tell.apple({ is: "over" });
  assert.deepEqual([it.player.state().phase, it.log.at(-1)], ["over", "apple stops"]);
});
