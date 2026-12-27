import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

// Request 519: a changed little character (or name, or picture) shows on this phone in the same frame. The
// screens that draw this person's card listen for it (useCard); reading it once left the old one standing.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Saving the card tells every screen that draws it, before anything is sent", () => {
  const account = read("src/lib/account.js");
  const save = account.slice(account.indexOf("export function saveCard("), account.indexOf("export const RINGS"));
  assert.match(save, /keepCard\(localStore, card\);[\s\S]*cardWatchers\.forEach/);
  assert.doesNotMatch(save, /await|async/, "nothing to wait for");
  assert.match(account, /export function useCard\(\) \{\n  const text = useSyncExternalStore\(watchCard, cardText, cardText\);/);
  const names = account.slice(account.indexOf("export function useNames()"), account.indexOf("export function useNamesById"));
  assert.match(names, /const own = useCard\(\);/);
});

test("The Us page, its memories and the tab bar draw from the listening card", () => {
  for (const file of ["src/world/me/us/UsHome.jsx", "src/world/me/us/MemoryGrid.jsx", "src/shared/AppTabBar.jsx"]) {
    const source = read(file);
    assert.match(source, /= useCard\(\);/, file);
    assert.doesNotMatch(source, /readCard\(\)/, file);
  }
  const sheet = read("src/world/me/us/CritterSheet.jsx");
  assert.ok(sheet.indexOf("saveCard(") < sheet.indexOf("shareCardInSpace()"), "saved, then sent");
});
