// Round 3 (request 527): what the page sends is what the core takes, and "at a time" is the phone's own time.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { PLAIN_TITLE, titleBody, titleOf } from "../src/lib/pageTitle.js";

test("A little note 'at a time' goes at that time where the phone is (Chicago)", () => {
  const code = `const { fromLocalInput, localInput } = await import("./src/world/mail/format.js");
    const at = fromLocalInput("2026-12-27T20:00");
    console.log(at.toISOString(), localInput(at, "America/Chicago"));`;
  const said = execFileSync(process.execPath, ["--input-type=module", "-e", code], { cwd: new URL("..", import.meta.url), env: { ...process.env, TZ: "America/Chicago" }, encoding: "utf8" });
  assert.equal(said.trim(), "2026-12-28T02:00:00.000Z 2026-12-27T20:00");
});

test("The page's title: what's kept, and unknown looks read as the plain one", () => {
  assert.deepEqual(titleBody(PLAIN_TITLE, 5000), { cleared: true, setAt: 5 });
  assert.deepEqual(titleBody({ ...PLAIN_TITLE, text: "  the two of us ".repeat(3) }, 5000).text.length <= 24, true);
  assert.deepEqual(titleOf({ text: "us two", font: "nope", colour: "nope", effect: "nope" }), { ...PLAIN_TITLE, text: "us two" });
  assert.deepEqual(titleOf({ cleared: true, setAt: 1 }), PLAIN_TITLE);
});
