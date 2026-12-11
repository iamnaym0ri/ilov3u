// src/lib/sensitive.js (phase 6b, guideline 1.2): received photos and videos under the person's
// Sensitive Content Warnings. The phone answers (CorePlugin.mediaSensitivity); the page asks once
// per file, never for this person's own files or for links that aren't the app's, and stops asking
// for the session once the setting is known to be off.
import assert from "node:assert/strict";
import test from "node:test";
import { createSensitivity, fileOf } from "../src/lib/sensitive.js";

const ID = "0b0e4c1a-5d2f-4c4e-9a7b-3f1e2d3c4b5a";
const link = (role = "full", part = 0) => `ilov3u-media://item/${ID}/${role}/${part}`;

function asker(answer) {
  const asked = [];
  const ask = async (file) => {
    asked.push(file);
    if (answer instanceof Error) throw answer;
    return typeof answer === "function" ? answer(file) : answer;
  };
  return { ask, asked };
}

test("the app's file links name the item, its role and part; anything else isn't checked", () => {
  assert.deepEqual(fileOf(link("full", 3)), { item: ID, role: "full", part: 3 });
  assert.deepEqual(fileOf(`ilov3u-media://item/${ID.toUpperCase()}/thumb`), { item: ID, role: "thumb", part: 0 });
  assert.deepEqual(fileOf(`ilov3u-media://item/${ID}`), { item: ID, role: "full", part: 0 });
  for (const other of ["blob:capacitor://localhost/1", "https://media.giphy.com/x.mp4", "data:image/png;base64,AA", `ilov3u-media://item/${ID}/full/999`, "", null]) assert.equal(fileOf(other), null, String(other));
});

test("with the setting off, nothing is blurred and the phone is asked only once a session", async () => {
  const { ask, asked } = asker({ policy: "off", blur: false });
  const guard = createSensitivity(ask);
  assert.equal(guard.known(link()), "pending", "unknown until the phone answers: blurred while it checks");
  assert.equal(await guard.check(link()), "show");
  assert.equal(guard.policy, "off");
  assert.equal(guard.known(link("full", 1)), "show");
  assert.equal(await guard.check(link("full", 2)), "show");
  assert.equal(asked.length, 1);
});

test("with it on, the partner's sensitive files blur and the rest show; each is asked once", async () => {
  const { ask, asked } = asker((file) => ({ policy: "on", blur: file.part === 1 }));
  const guard = createSensitivity(ask);
  const [a, b, again] = await Promise.all([guard.check(link("full", 0)), guard.check(link("full", 1)), guard.check(link("full", 1))]);
  assert.deepEqual([a, b, again], ["show", "blur", "blur"]);
  assert.equal(asked.length, 2, "one question per file, even asked twice at once");
  assert.equal(guard.known(link("full", 1)), "blur");
  assert.equal(guard.known(link("full", 0)), "show");
  // This person's own, and links that aren't the app's files, are never asked about.
  assert.equal(await guard.check(link("full", 5), { mine: true }), "show");
  assert.equal(await guard.check("blob:capacitor://localhost/preview"), "show");
  assert.equal(asked.length, 2);
});

test("a failed check blurs once the setting is known to be on; an app that can't answer turns it off", async () => {
  let fail = false;
  const guard = createSensitivity(async () => {
    if (fail) throw Object.assign(new Error("no"), { code: "core" });
    return { policy: "on", blur: false };
  });
  assert.equal(await guard.check(link("full", 0)), "show");
  fail = true;
  assert.equal(await guard.check(link("full", 1)), "blur");

  const old = createSensitivity(async () => {
    throw Object.assign(new Error("not implemented"), { code: "UNIMPLEMENTED" });
  });
  assert.equal(await old.check(link()), "show");
  assert.equal(old.policy, "off");
});

test("the website (no app) shows everything and asks nothing", async () => {
  const guard = createSensitivity(null);
  assert.equal(guard.known(link()), "show");
  assert.equal(await guard.check(link()), "show");
});
