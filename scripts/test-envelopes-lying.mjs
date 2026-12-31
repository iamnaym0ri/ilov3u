// The envelopes lie in the list as finished pictures (public/envelopes/, src/world/mail/envelopes/lying.jsx): there is one for every view
// of every paper, by day and by night, and each was made from the drawing as it is now.
// After a change to an envelope: PORT=5270 node lab/lying.mjs (on the laptop).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { NOTE_PAPERS, PAPERS } from "../shared/letters.js";
import { BOXES, MADE_FROM } from "../src/world/mail/envelopes/lyingBoxes.js";
import { drawingsMark } from "./envelope-drawings.mjs";

const root = new URL("../", import.meta.url);
const file = (name) => new URL(`public/envelopes/${name}.webp`, root);
const papers = (list) => list.map((one) => one.key);

test("every paper has its closed envelope, and a letter's also the open one behind it and before it", () => {
  for (const paper of papers(NOTE_PAPERS)) assert.ok(BOXES[`note-${paper}-shut0`], `note ${paper}`);
  for (const paper of papers(PAPERS)) for (const which of ["shut", "back", "front"]) assert.ok(BOXES[`letter-${paper}-${which}0`], `letter ${paper} ${which}`);
});

test("each has a picture by day and by night, and no picture is left over", () => {
  const names = Object.entries(BOXES).filter(([, box]) => box).map(([name]) => name);
  for (const name of names) for (const end of ["", "-dark"]) assert.ok(existsSync(file(name + end)), name + end);
  assert.equal(readdirSync(new URL("public/envelopes/", root)).length, names.length * 2);
});

test("they were made from the drawings as they are now", () => assert.equal(MADE_FROM, drawingsMark(), "an envelope changed: the pictures have to be made again on the laptop (lab/lying.mjs)"));

test("together they stay small", () => {
  const all = readdirSync(new URL("public/envelopes/", root)).reduce((sum, name) => sum + readFileSync(new URL(`public/envelopes/${name}`, root)).length, 0);
  assert.ok(all < 2.6e6, `${all} bytes`);
});
