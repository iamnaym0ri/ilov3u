// Phase 5d (5c Unresolved 8): the 2,000-item catch-up e2e took 624 s in a debug build, over a
// 10-minute foreground run beside two Simulators. `npm run core:test` runs it on its own in
// `--release`; a debug `cargo test` leaves it out (ignored), so the rest stays quick.
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");
const CATCH_UP = "a_week_offline_catches_up_in_batches_of_a_hundred";

test("core:test runs the 2,000-item catch-up in --release, and a debug cargo test leaves it out", async () => {
  const script = JSON.parse(await read("package.json")).scripts["core:test"];
  const steps = script.split("&&").map((step) => step.trim());
  assert.equal(steps[0], "cd core");
  assert.match(steps[1], /^cargo test --workspace --locked$/, "everything else, in debug");
  assert.equal(steps[2], `cargo test --release --locked -p ilov3u-core --test e2e -- --exact ${CATCH_UP}`, "the catch-up alone, in release");
  assert(steps.some((step) => /--target wasm32-unknown-unknown/.test(step)), "the wasm32 build stays");
  assert(steps.some((step) => /^cargo deny check$/.test(step)), "and cargo deny");
  const e2e = await read("core/crates/ilov3u-core/tests/e2e.rs");
  const at = e2e.indexOf(`fn ${CATCH_UP}()`);
  assert(at > 0);
  const head = e2e.slice(e2e.lastIndexOf("#[test]", at), at);
  assert.match(head, /#\[cfg_attr\(debug_assertions, ignore = "run in --release by npm run core:test"\)\]/);
  assert.equal(e2e.match(/#\[cfg_attr\(debug_assertions, ignore/g).length, 1, "only the catch-up is left to release");
});
