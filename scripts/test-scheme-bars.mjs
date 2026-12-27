// The clock and the battery follow a change of light and dark on every page, not only after a visit to the shrine (request 536).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { setScheme, startScheme } from "../src/lib/scheme.js";

const storage = { kept: {}, getItem(key) { return this.kept[key] ?? null; }, setItem(key, value) { this.kept[key] = value; } };

test("light or dark, the status bar's words change with the page", () => {
  const said = [];
  const root = { dataset: {} };
  startScheme({ location: { search: "" }, root, onBars: (side) => said.push(side) });
  setScheme("dark", { storage, root });
  setScheme("light", { storage, root });
  assert.deepEqual(said, ["light", "dark", "light"]);
});

test("an open shrine colours them itself, by its scene", () => {
  const said = [];
  const root = { dataset: {} };
  startScheme({ location: { search: "" }, root, onBars: (side) => said.push(side) });
  root.dataset.shrine = "";
  setScheme("dark", { storage, root });
  assert.deepEqual(said, ["light"]);
});

test("a note's dark evening asks for white words, and gives the shrine's own back", () => {
  const host = readFileSync(new URL("../src/shrine/stage/notes/NoteHost.jsx", import.meta.url), "utf8");
  assert.match(host, /setBarText\("dark"\);\s*return \(\) => \{/);
  assert.match(host, /setBarText\(side \?\? \(scheme === "dark" \? "dark" : "light"\)\)/);
});
