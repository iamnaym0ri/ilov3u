// The shrine's notices (NOTIFICATIONS.md section 1): a decorating session's changes go to the partner
// as one notice, sent when the editor leaves the shrine, after 3 minutes with no change, or when the
// app goes to the background. One change names its type (the core words it); two or more say only
// how many. The core's own tests (notify.rs) cover the lines and their rotation.
import { registerHooks } from "node:module";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCore } from "../src/lib/core.js";
import { CANDLES, OFFERINGS, noticeWords } from "../shared/shrine.js";

// Round 13: shrine.js now reaches api.js, which reads Vite's import.meta.env: empty here.
registerHooks({
  load: (url, context, next) => {
    const made = next(url, context);
    return /\/src\/[^?]*\.jsx?$/.test(url) ? { ...made, source: `import.meta.env ??= {};${made.source}` } : made;
  },
});
const { SHRINE_IDLE_MS, createShrineBatch } = await import("../src/lib/shrine.js");

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

function session() {
  const sent = [];
  const waiting = new Map();
  let next = 1;
  const timers = {
    setTimeout: (fn, ms) => (waiting.set(next, { fn, ms }), next++),
    clearTimeout: (id) => waiting.delete(id),
  };
  const batch = createShrineBatch({ send: async (kind, body) => sent.push({ kind, body }), timers, clock: () => 42 });
  const idle = async () => {
    const due = [...waiting.values()];
    waiting.clear();
    for (const { fn } of due) fn();
    await new Promise((resolve) => setImmediate(resolve));
  };
  return { batch, sent, waiting, idle };
}

test("one change is its own notice, with its type, after 3 minutes with no change", async () => {
  const { batch, sent, waiting, idle } = session();
  batch.add({ part: "hero", action: "swapped", ref: "h1", type: "photo" });
  assert.equal(sent.length, 0, "nothing goes while the editor is still at it");
  assert.equal([...waiting.values()][0].ms, SHRINE_IDLE_MS);
  assert.equal(SHRINE_IDLE_MS, 180_000);
  await idle();
  assert.deepEqual(sent, [{ kind: "shrine_notice", body: { part: "hero", action: "swapped", ref: "h1", type: "photo", setAt: 42 } }]);
});

test("a spree is one notice that says how many, never what", async () => {
  const { batch, sent, waiting } = session();
  batch.add({ part: "hero", action: "swapped", ref: "h1", type: "photo" });
  batch.add({ part: "pin", action: "added", ref: "p1", type: "polaroid" });
  batch.add({ part: "pin", action: "added", ref: "p2" });
  batch.add({ part: "bio", action: "changed", ref: "b1", type: "caption" });
  // Each change starts the 3 minutes again.
  assert.equal(waiting.size, 1);
  await batch.flush();
  assert.deepEqual(sent, [{ kind: "shrine_notice", body: { part: "shrine", action: "changed", count: 4, setAt: 42 } }]);
  assert.equal(await batch.flush(), null, "nothing left to send");
});

test("the same thing changed again counts once; a pin up and down again is no news", async () => {
  const { batch, sent } = session();
  batch.add({ part: "bio", action: "changed", ref: "b1", type: "caption" });
  batch.add({ part: "bio", action: "changed", ref: "b1", type: "caption" });
  batch.add({ part: "pin", action: "added", ref: "p1" });
  batch.add({ part: "pin", action: "removed", ref: "p1" });
  assert.equal(batch.size, 1);
  await batch.flush();
  assert.equal(sent[0].body.type, "caption");
  // A pin from an earlier session coming down is still told.
  batch.add({ part: "pin", action: "removed", ref: "p0" });
  await batch.flush();
  assert.deepEqual(sent[1].body, { part: "pin", action: "removed", ref: "p0", setAt: 42 });
  // A photo taken down and put back up: the new one is what's told.
  batch.add({ part: "hero", action: "cleared", ref: "h1" });
  batch.add({ part: "hero", action: "swapped", ref: "h1", type: "photo" });
  await batch.flush();
  assert.equal(sent[2].body.type, "photo");
});

test("the shrine's actions name each change's type, and leaving the shrine or the app sends it", () => {
  const lib = read("../src/lib/shrine.js");
  for (const [part, type] of [["hero", "photo"], ["hero", "frame"], ["look", "background"], ["look", "name"], ["bio", "caption"], ["song", "song"]])
    assert.match(lib, new RegExp(`notice\\("${part}", "[a-z]+", id, "${type}"\\)`), `${part} ${type}`);
  assert.match(lib, /body\?\.type === "photo" \? "polaroid"/);
  assert.doesNotMatch(lib, /await notice\(/, "a change no longer waits on its notice");
  assert.match(lib, /visibilityState === "hidden"\) flushShrineNotices\(\)/);
  assert.match(read("../src/shrine/ProfilePage.jsx"), /return \(\) => \{\s*clearTimeout\(timer\);\s*clearTimeout\(later\);\s*flushShrineNotices\(\);/);
  assert.equal(noticeWords({ part: "hero", action: "framed", mine: false }, "Sam"), "Sam reframed the hero photo");
  assert.equal(noticeWords({ part: "shrine", action: "changed", mine: true }), "You decorated the shrine");
});

test("The core calls each gift and candle by the app's own name (request 522)",  () => {
  const rust = read("../core/crates/ilov3u-core/src/notify.rs");
  const table = (name) => [...rust.match(new RegExp(`const ${name}: [^=]+= &\\[([\\s\\S]*?)\\];`))[1].matchAll(/\("([\w-]+)", "([^"]+)"\)/g)].map(([, key, label]) => [key, label]);
  assert.deepEqual(table("GIFTS"), OFFERINGS.map((o) => [o.key, o.label]));
  assert.deepEqual(table("CANDLES").map(([key]) => key), CANDLES.map((c) => c.key));
});

test("core.knows: what the build says, once; an older build knows nothing", async () => {
  let asked = 0;
  const core = createCore({ knows: async () => ((asked += 1), { knows: ["pin-kinds"] }) });
  assert.deepEqual([await core.knows("pin-kinds"), await core.knows("else")], [true, false]);
  assert.equal(asked, 1);
  assert.equal(await createCore({ knows: () => Promise.reject(new Error("not implemented")) }).knows("pin-kinds"), false);
  assert.equal(await createCore({}).knows("pin-kinds"), false);
});
