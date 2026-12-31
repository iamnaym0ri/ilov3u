// The little notes' envelopes (round 12): every paper has one, and its act is data that the app and the notification's card can both play.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { NOTE_PAPERS } from "../shared/letters.js";
import acts from "../src/world/mail/envelopes/noteActs.js";
import { WAYS, partAt } from "../src/world/mail/envelopes/play.js";

const at = new URL("../src/world/mail/envelopes/", import.meta.url);
const drawn = readdirSync(new URL("notes/", at)).map((file) => readFileSync(new URL(`notes/${file}`, at), "utf8")).join("\n");
const list = readFileSync(new URL("notes.jsx", at), "utf8").match(/NOTE_ENVELOPES = \{([^}]*)\}/)[1].split(",").map((name) => name.trim());
/** Each envelope's own text, from its `export const` to the next. */
const own = Object.fromEntries(drawn.split(/^export const /m).slice(1).map((text) => [text.match(/^\w+/)[0], text]));
const partsOf = (text) => [...["Back", "Lining", "Pocket", "Flap", "Closer"].filter((name) => new RegExp(`^  ${name}:`, "m").test(text)).map((name) => name.toLowerCase()), ...[...(text.match(/^ {2}more: \{[\s\S]*?\n {2}\},?$|^ {2}more: \{.*\},$/m)?.[0] ?? "").matchAll(/(?:^ {4}|\{ )"?([\w-]+)"?: \{\s*z:/gm)].map((found) => found[1])];
const TRACKS = ["x", "y", "rotate", "scale", "scaleX", "scaleY", "opacity", "z"];

test("every paper has an envelope of its own", () => assert.deepEqual([...list].sort(), NOTE_PAPERS.map(({ key }) => key).sort()));

for (const paper of list) {
  test(`${paper}: its parts and its act`, () => {
    const text = own[paper], parts = partsOf(text), act = acts[text.match(/act: "(\w+)"/)[1]];
    assert.ok(act, "it has an act");
    assert.ok(["up", "front"].includes(act.way) && act.paper < act.out && act.out <= 1);
    for (const needed of ["back", "lining", "pocket", "flap"]) assert.ok(parts.includes(needed), needed);
    assert.ok(parts.length <= 9, `${parts.length} parts`);
    assert.ok(Object.keys(act.parts).length <= 7, "at most seven move");
    for (const [name, tracks] of Object.entries(act.parts)) {
      assert.ok(parts.includes(name), `${name} is drawn (${parts})`);
      for (const [track, keys] of Object.entries(tracks)) {
        assert.ok(TRACKS.includes(track), track);
        keys.forEach(([second, value, way], i) => {
          assert.ok(Number.isFinite(second) && Number.isFinite(value), `${name} ${track}`);
          assert.ok(second <= 1 && (i === 0 || second > keys[i - 1][0]), `${name} ${track}: seconds go up, over by 1.0`);
          assert.ok(way === undefined || WAYS[way], `${name} ${track}: ${way}`);
        });
      }
    }
    assert.ok(partAt(act, "flap", 0).opacity === 1 && partAt(act, "flap", 0).scaleY === 1, "closed at the tap");
  });
}

test("no words in a drawing", () => assert.ok(!/<text\b/.test(drawn)));
