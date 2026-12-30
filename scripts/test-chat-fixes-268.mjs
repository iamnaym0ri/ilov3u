// #268's chat fixes 3–7 (the owner's review of the chat port): the looks sheet's tabs in one row,
// "plus" and "new" off the previews, every tile holding both bubbles, drawn ornaments instead of
// glyphs, and the placeholder companion behind one switch, off.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const sheet = read("src/world/chat/theme/sheet.css");
const look = read("src/world/chat/ChatLook.jsx");
const block = (css, selector) => {
  const at = css.indexOf(`\n${selector} {`);
  assert.ok(at !== -1, `${selector} has a rule`);
  return css.slice(at, css.indexOf("}", at));
};

test("fix 3: the tabs are one row that never wraps and scrolls sideways with a soft edge fade", () => {
  const row = block(sheet, ".look-tabs");
  assert.match(row, /display: flex;/);
  assert.doesNotMatch(row, /grid-template-columns/, "no grid of 4 that sends the fifth tab to a second row");
  assert.match(row, /overflow-x: auto;/);
  assert.match(row, /mask-image: linear-gradient\(to right, transparent, #000 var\(--fade-start\), #000 calc\(100% - var\(--fade-end\)\), transparent\);/);
  assert.match(block(sheet, ".look-tabs button"), /white-space: nowrap;/);
  assert.match(block(sheet, ".look-tabs[data-fade-start]"), /--fade-start: 22px;/);
  assert.match(block(sheet, ".look-tabs[data-fade-end]"), /--fade-end: 22px;/);
  // the sheet sets which edge fades from where the row is scrolled, and brings the chosen tab into view
  assert.match(look, /data-fade-start=\{edges\.start \|\| undefined\}/);
  assert.match(look, /requestAnimationFrame\(\(\) => row\.current\?\.querySelector\('\[aria-selected="true"\]'\)\?\.scrollIntoView\?\.\(\{ block: "nearest", inline: "nearest" \}\)\)/);
  const tabs = look.match(/const TABS = \[([\s\S]*?)\];/)[1].match(/\["[a-z]+", "[^"]+"\]/g);
  assert.equal(tabs.length, 5, "theme, background, bubbles, font & sound, privacy");
});

test("fix 4: one plus mark for the whole app (round 7, src/world/plus/gate.jsx); new is a small dot beside the name", () => {
  assert.doesNotMatch(sheet, /\.look-paid \{/, "no mark of its own in the chat's sheet");
  assert.match(look, /<PlusMark \/><span className="sr-only">\{plusSaid\(mark\)\}<\/span>/);
  const fresh = block(sheet, ".look-new");
  assert.doesNotMatch(fresh, /position: absolute/);
  assert.match(fresh, /width: 6px;/);
  assert.match(block(sheet, ".look-cap"), /grid-template-columns: minmax\(0, 1fr\) auto;/);
  // every card's name goes through the one caption, and no badge is placed on its own any more
  assert.doesNotMatch(look, /look-card__label|look-card__text/);
  assert.doesNotMatch(look, /<Paid free=\{[^}]+\} \/>\s*\n\s*\{[a-z]+\.fresh/);
  assert.equal((look.match(/<Caption /g) ?? []).length, 9, "themes, own colours, fonts, the name's font, sounds, bubbles, typing, photo, backgrounds");
  assert.match(look, /<span className="sr-only">, new<\/span>/, "VoiceOver still hears that it's new");
});

test("fix 5: every tile holds both bubbles whole, and the sewn button sits on the bubble's corner", () => {
  const mini = block(sheet, ".chat-preview--mini");
  assert.match(mini, /justify-content: center;/);
  assert.match(mini, /height: 96px;/);
  // the roomiest designs take a smaller padding in the tiles, their stitched edge moved in with it
  for (const design of ["stitched", "airmail", "stamp"]) assert.ok(sheet.includes(`.chat-sheet .chat-preview--mini .msg[data-design="${design}"] .bubble {`), design);
  // content height of the tallest pair (stitched: 2 × (8 + 8 + 11 × 1.3) + the 9 px gap) fits inside 96 − 2 × 11
  const pair = 2 * (8 + 8 + 11 * 1.3) + 9;
  assert.ok(pair <= 96 - 22, `${pair} fits`);
  const bubbles = read("src/world/chat/theme/bubbles.css");
  const button = bubbles.slice(bubbles.indexOf('.msg[data-design="buttons"][data-first] .bubble::before {'));
  assert.match(button.slice(0, 600), /right: -6px;/, "on the corner, never over the words");
  assert.doesNotMatch(button.slice(0, 600), /right: 12px;/);
});

test("fix 6: ornaments are drawn, never glyphs, in the bubbles, typing, signals, memories and the preview", () => {
  const glyph = /content:\s*"[^"]*[^\x00-\x7f][^"]*"/;
  for (const path of ["src/world/chat/theme/bubbles.css", "src/world/chat/theme/typing.css", "src/world/chat/Chat.css", "src/world/me/us/memories.css"]) {
    const css = read(path);
    const hit = css.match(glyph);
    assert.equal(hit, null, `${path}: ${hit?.[0]}`);
  }
  const ornaments = read("src/world/chat/theme/ornaments.css");
  for (const name of ["sparkle", "sparkle-line", "heart", "flower", "paw", "fleuron", "notes", "note", "note-pair", "envelope", "fairy"])
    assert.match(ornaments, new RegExp(`--orn-${name}: url\\("data:image/svg\\+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'`), name);
  const typing = read("src/world/chat/theme/Typing.jsx");
  assert.doesNotMatch(typing, /<i>[^<]*<\/i>/, "no glyph children in the stars or the notes");
  assert.match(typing, /import "\.\/ornaments\.css";/);
  const preview = read("src/world/chat/theme/Preview.jsx");
  assert.doesNotMatch(preview, /\p{Extended_Pictographic}/u, "the preview's own words carry no emoji");
  assert.doesNotMatch(look, /🔕|"♪"/, "the sounds' icons are drawn");
});

test("fix 6: the kitty paws show at rest (Reduce Motion, still mode), not only mid-animation", () => {
  const typing = read("src/world/chat/theme/typing.css");
  const paws = block(typing, ".typing__paws g");
  assert.match(paws, /opacity: 0\.85;/);
  assert.match(paws, /animation: typing-paw 2s ease-in-out infinite backwards;/);
});

test("fix 7: the old companion stays off: no Us row, no screen; in its place the pet, only where the core knows it", async () => {
  const { COMPANIONS_ON, COMPANIONS } = await import("../shared/companions.js");
  assert.equal(COMPANIONS_ON, false);
  assert.ok(COMPANIONS.length >= 1, "the engine's placeholder is still there for its lab and tests");
  assert.match(read("src/world/pet/usePet.js"), /knows\?\.\("pet"\)\) === true/);
  assert.match(read("src/world/companions/useReminders.js"), /at: one\.at \* 1000/, "the iPhone's reminders are in milliseconds");
  assert.match(read("src/world/me/MeHome.jsx"), /\{COMPANIONS_ON && <Row to="\/world\/me\/companion"/);
  assert.match(read("src/world/me/MeSection.jsx"), /COMPANIONS_ON \? <CharacterScreen \/> : <Navigate to="\/world\/me" replace \/>/);
});
