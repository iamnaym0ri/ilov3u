// The shrine's items (shared/shrine.js) and its free and paid counts (shared/limits.js, phase 5b):
// the newest hero, look and bio win whoever set them (a partner swaps the hero by setting theirs),
// pins and songs are each their own item, a notice carries its reactions, a comment its words; the
// free plan's limits are counted and never stop anything while the switch is off.
import assert from "node:assert/strict";
import { test } from "node:test";
import { SHRINE_KINDS, foldShrine, noticeWords, cleanPin } from "../shared/shrine.js";
import { LIMITS_ON, LOOK_LIMITS, SHRINE_LIMITS, countLook, countShrine } from "../shared/limits.js";

let place = 0;
const item = (kind, body, { mine = true, state = "open", id = `i${++place}` } = {}) => ({ id, kind, body, mine, state, createdAt: 1_700_000_000 + place, updatedAt: 1_700_000_000 + place, place: ++place });

test("The newest hero wins, whoever set it: a partner swaps it by setting theirs", () => {
  const mineFirst = item("shrine_hero", { photo: "media:aaaa", frame: "lace", setAt: 1000 });
  const theirs = item("shrine_hero", { photo: "media:bbbb", frame: "polaroid", setAt: 2000 }, { mine: false });
  let shrine = foldShrine([mineFirst, theirs]);
  // 5b's polaroid frame reads as lists/71's plain one (OLD_FRAMES).
  assert.deepEqual([shrine.hero.photo, shrine.hero.frame, shrine.hero.mine], ["media:bbbb", "plain", false]);
  // Set later on this phone: back to mine. The writer's clock decides, not the order learned.
  const again = item("shrine_hero", { photo: "media:cccc", frame: "nonsense", setAt: 3000 });
  shrine = foldShrine([again, theirs, mineFirst]);
  assert.deepEqual([shrine.hero.photo, shrine.hero.frame], ["media:cccc", "plain"], "an unknown frame draws as the first");
  // Cleared: no photo.
  assert.equal(foldShrine([theirs, item("shrine_hero", { cleared: true, setAt: 4000 })]).hero, null);
  // A deleted one doesn't count: the one before shows again.
  assert.equal(foldShrine([mineFirst, { ...theirs, state: "deleted" }]).hero.photo, "media:aaaa");
});

test("The look and the bio: the newest wins; unknown choices fall back", () => {
  const shrine = foldShrine([
    item("shrine_look", { background: "stars", font: "handwritten", colour: "rose", animation: "hearts", setAt: 10 }, { mine: false }),
    item("shrine_look", { background: "cream", font: "???", setAt: 5 }),
    item("shrine_bio", { lines: ["two little moons", "", "x".repeat(500)], setAt: 7 }),
  ]);
  assert.deepEqual(shrine.look, { background: "stars", font: "handwritten", name: null, colour: "rose", backdrop: null, animation: "hearts", effect: "plain", by: "partner" });
  assert.equal(shrine.bio.lines.length, 2);
  assert.equal(shrine.bio.lines[1].length, 120);
  // lists/71: the default is the script (Allura since request 417); 5b's "default" font reads as it.
  assert.deepEqual(foldShrine([]).look, { background: "lilac", font: "flourish", name: null, colour: "plum", backdrop: null, animation: "none", effect: "plain", by: null });
});

test("Pins: each its own item, on the board in order; a doodle kept off the board is in the gallery only", () => {
  const note = item("pin", { type: "note", text: "see you friday", colour: "mint" });
  const photo = item("pin", { type: "photo", photo: "media:dddd", tilt: 40 }, { mine: false });
  const doodle = item("pin", { type: "drawing", photo: "media:eeee", prompt: "a cat", board: false });
  const pinned = item("pin", { type: "drawing", photo: "media:ffff" });
  const memory = item("pin", { type: "memory", ref: "chat-item-1" });
  const heart = item("reaction", { parent: photo.id, reaction: "heart" });
  const said = item("comment", { parent: doodle.id, text: "so good" }, { mine: false });
  const shrine = foldShrine([note, photo, doodle, pinned, memory, heart, said]);
  assert.deepEqual(shrine.pins.map((p) => p.id), [note.id, photo.id, pinned.id, memory.id]);
  assert.equal(shrine.pins[1].tilt, 6, "kept within the board's tilt");
  assert.deepEqual(shrine.pins[1].reactions, [{ id: heart.id, reaction: "heart", mine: true }]);
  assert.deepEqual(shrine.gallery.map((p) => p.id), [pinned.id, doodle.id], "every drawing, newest first");
  assert.deepEqual(shrine.gallery[1].comments.map((c) => [c.text, c.mine]), [["so good", false]]);
  assert.equal(cleanPin({ type: "virus", text: 7 }).type, "note");
});

test("Songs: the newest plays first; notices carry their reactions and say who did what", () => {
  const one = item("song", { url: "https://music.apple.com/us/album/x/1?i=2", setAt: 1 });
  const two = item("song", { url: "https://open.spotify.com/track/abc", title: "a song", setAt: 2 }, { mine: false });
  const notice = item("shrine_notice", { part: "hero", action: "swapped", setAt: 5 }, { mine: false });
  const back = item("reaction", { parent: notice.id, reaction: "🥹" });
  const shrine = foldShrine([one, two, notice, back]);
  assert.deepEqual(shrine.songs.map((s) => s.id), [two.id, one.id]);
  assert.equal(shrine.notices[0].reactions[0].reaction, "🥹");
  assert.equal(noticeWords(shrine.notices[0], "Sam"), "Sam swapped the hero photo");
  assert.equal(noticeWords({ ...shrine.notices[0], mine: true, part: "pin", action: "added" }), "You pinned something new");
  assert.deepEqual([...SHRINE_KINDS].sort(), ["comment", "pin", "reaction", "shrine_bio", "shrine_hero", "shrine_look", "shrine_notice", "song"]);
});

test("Free counts at their limits (lists/72): 8 pins of the free types and one song; the 9th pin, a plus type and a playlist are counted, never stopped", () => {
  assert.equal(LIMITS_ON, false);
  const pins = Array.from({ length: 8 }, (_, n) => item("pin", { type: "note", about: "reasons", items: [`reason ${n}`] }));
  let counted = countShrine(foldShrine(pins));
  assert.deepEqual([counted.counts.pins, counted.over.pins, counted.over.pinTypes, counted.blocked], [8, false, false, []]);
  const nine = [...pins, item("pin", { type: "note", about: "amazing", items: ["one more"] }, { mine: false }), item("song", { url: "https://a/1" }), item("song", { url: "https://a/2" })];
  counted = countShrine(foldShrine(nine));
  assert.deepEqual([counted.counts.pins, counted.over.pins, counted.over.pinTypes, counted.counts.songs, counted.over.songs], [9, true, true, 2, true]);
  assert.deepEqual(counted.blocked, [], "counted, not gated");
  assert.deepEqual(countShrine(foldShrine(nine), { on: true }).blocked.sort(), ["pinTypes", "pins", "songs"], "what the switch would stop");
  assert.deepEqual([SHRINE_LIMITS.pins, SHRINE_LIMITS.paidPins, [...SHRINE_LIMITS.pinTypes]], [8, 40, ["reasons", "favourites", "cheer", "photo"]]);
  // Paid choices in use: an animated frame, a third backdrop, a plus font, a colour, an animation.
  const paid = foldShrine([item("shrine_hero", { photo: "media:x", frame: "heart" }), item("shrine_look", { background: "sunset", font: "pixel", colour: "sage", animation: "sparkles" })]);
  const over = countShrine(paid).over;
  assert.deepEqual([over.pins, over.songs, over.frame, over.background, over.font, over.colour, over.animation], [false, false, true, true, true, true, true]);
  // 5b's lace reads as crochet (free); cream is one of the two free backdrops.
  const free = foldShrine([item("shrine_hero", { photo: "media:x", frame: "lace" }), item("shrine_look", { background: "cream", font: "rounded" })]);
  assert.deepEqual(Object.values(countShrine(free).over).some(Boolean), false);
  assert.deepEqual(Object.values(countShrine(paid, { paid: true }).over).some(Boolean), false);
});

test("Chat looks: 4 themes and every bubble are free; the editor, a photo wallpaper, fonts and sounds are paid", () => {
  assert.deepEqual(LOOK_LIMITS.themes, ["lilac", "white", "cream", "dark"]);
  // lists/68: three bubbles, two typing styles and two backgrounds are free too; the rest is plus.
  assert.deepEqual(countLook({ theme: "dark", bubble: "cloud", typing: "dots", background: "hearts" }).over, { theme: false, editor: false, bubble: false, typing: false, background: false, wallpaper: false, font: false, sound: false });
  assert.deepEqual(countLook({ theme: "dark", bubble: "gothic", typing: "paws", background: "night" }).over, { theme: false, editor: false, bubble: true, typing: true, background: true, wallpaper: false, font: false, sound: false });
  assert.equal(countLook({ background: "plain" }).over.background, false, "no background is never paid");
  assert.deepEqual(countLook({ theme: "sky", background: "photo", wallpaper: "media:x", font: "script", sound: "chime" }).over, { theme: true, editor: false, bubble: false, typing: false, background: false, wallpaper: true, font: true, sound: true });
  assert.equal(countLook({ theme: "custom", custom: { accent: "#ff00aa" } }).over.editor, true);
  assert.deepEqual(countLook({ theme: "custom" }).blocked, []);
  assert.deepEqual(countLook({ theme: "custom" }, { on: true }).blocked, ["editor"]);
});
