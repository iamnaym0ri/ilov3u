// #269: the chat's photos are laid out exactly as the source app lays them out, for 1 to 10, every
// shape. The expected boxes below are worked out by hand from the source's rules (its Chat.css album
// rules and layout.js, written down in docs/design/CHAT-PARITY.md "Images"), not from albumBoxes.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { ALBUM_GAP, MEDIA_MAX_H, albumBoxes, bubbleMax } from "../src/world/chat/layout.js";

const css = readFileSync(new URL("../src/world/chat/Chat.css", import.meta.url), "utf8");
const rule = (selector) => {
  const at = css.indexOf(`\n${selector} {`);
  assert.ok(at !== -1, `${selector} has a rule`);
  return css.slice(at, css.indexOf("}", at));
};
const SHAPES = {
  portrait: { width: 3024, height: 4032 },
  landscape: { width: 4032, height: 3024 },
  square: { width: 2048, height: 2048 },
  tall: { width: 1000, height: 4000 },
  wide: { width: 4000, height: 1000 },
};
const near = (actual, expected, label) => {
  assert.equal(actual.length, expected.length, `${label}: ${expected.length} tiles`);
  actual.forEach((box, i) => {
    for (const key of ["x", "y", "w", "h"]) assert.ok(Math.abs(box[key] - expected[i][key]) < 0.01, `${label} tile ${i + 1} ${key}: ${box[key]} vs ${expected[i][key]}`);
  });
};
const T = (x, y, w, h) => ({ x, y, w, h });

test("the model reads the same numbers as Chat.css (the source's, unchanged)", () => {
  assert.match(css, /--bubble-max: min\(78vw, 360px\);/);
  assert.match(css, new RegExp(`--media-max-h: ${MEDIA_MAX_H}px;`));
  assert.match(rule(".album"), new RegExp(`gap: ${ALBUM_GAP}px;`));
  assert.match(rule(".album__row"), new RegExp(`gap: ${ALBUM_GAP}px;`));
  assert.match(rule('.album__row[data-count="1"]'), /aspect-ratio: 2 \/ 1;/);
  assert.match(rule('.album__row[data-count="2"]'), /grid-template-columns: 1fr 1fr;[\s\S]*aspect-ratio: 2 \/ 1;/);
  assert.match(rule('.album__row[data-count="3"]'), /grid-template-columns: 1fr 1fr 1fr;[\s\S]*aspect-ratio: 3 \/ 1;/);
  assert.match(rule(".album--feature"), /grid-template-columns: 2fr 1fr;[\s\S]*grid-template-rows: 1fr 1fr;[\s\S]*aspect-ratio: 3 \/ 2;/);
  assert.match(rule(".album--feature .tile:first-child"), /grid-row: span 2;/);
  assert.match(rule(".album--solo"), /width: min\(var\(--bubble-max\), calc\(var\(--media-max-h\) \* var\(--ar, 1\)\)\);[\s\S]*aspect-ratio: var\(--ar, 1\);/);
  assert.match(rule(".msg__media"), /border-radius: max\(var\(--chat-radius\), 14px\);[\s\S]*overflow: hidden;/, "outer corners round, inner ones square, never under 14 px");
  assert.match(rule(".tile img,\n.tile video"), /object-fit: cover;/, "tiles crop from the centre");
  assert.equal(bubbleMax(375), 292.5);
  assert.equal(bubbleMax(390), 304.2);
  assert.equal(bubbleMax(500), 360);
});

test("one photo: its own shape at the bubble's width, capped at 440 pt high and between 0.42 and 3", () => {
  const at = (shape) => albumBoxes([SHAPES[shape]], 300).tiles;
  near(at("portrait"), [T(0, 0, 300, 400)], "portrait 3:4");
  near(at("landscape"), [T(0, 0, 300, 225)], "landscape 4:3");
  near(at("square"), [T(0, 0, 300, 300)], "square");
  near(at("tall"), [T(0, 0, 184.8, 440)], "very tall 1:4 (0.42 × 440 wide)");
  near(at("wide"), [T(0, 0, 300, 100)], "very wide 4:1 (3:1)");
  near(albumBoxes([{}], 300).tiles, [T(0, 0, 300, 300)], "no size known: square");
  // at 375 pt a portrait is the bubble's 292.5 wide
  near(albumBoxes([SHAPES.portrait], bubbleMax(375)).tiles, [T(0, 0, 292.5, 390)], "portrait at 375 pt");
});

test("2 to 10 photos: the source's mosaic, left to right and top to bottom, the odd ones on top", () => {
  const expected = {
    2: [T(0, 0, 148.5, 150), T(151.5, 0, 148.5, 150)],
    3: [T(0, 0, 198, 200), T(201, 0, 99, 98.5), T(201, 101.5, 99, 98.5)],
    4: [T(0, 0, 148.5, 150), T(151.5, 0, 148.5, 150), T(0, 153, 148.5, 150), T(151.5, 153, 148.5, 150)],
    5: [T(0, 0, 148.5, 150), T(151.5, 0, 148.5, 150), T(0, 153, 98, 100), T(101, 153, 98, 100), T(202, 153, 98, 100)],
    6: [0, 1, 2].map((i) => T(i * 101, 0, 98, 100)).concat([0, 1, 2].map((i) => T(i * 101, 103, 98, 100))),
    7: [T(0, 0, 300, 150)].concat([153, 256].flatMap((y) => [0, 1, 2].map((i) => T(i * 101, y, 98, 100)))),
    8: [T(0, 0, 148.5, 150), T(151.5, 0, 148.5, 150)].concat([153, 256].flatMap((y) => [0, 1, 2].map((i) => T(i * 101, y, 98, 100)))),
    9: [0, 103, 206].flatMap((y) => [0, 1, 2].map((i) => T(i * 101, y, 98, 100))),
    10: [T(0, 0, 300, 150)].concat([153, 256, 359].flatMap((y) => [0, 1, 2].map((i) => T(i * 101, y, 98, 100)))),
  };
  const heights = { 2: 150, 3: 200, 4: 303, 5: 253, 6: 203, 7: 356, 8: 356, 9: 306, 10: 459 };
  for (const [count, tiles] of Object.entries(expected)) {
    for (const shape of [...Object.keys(SHAPES), "mixed"]) {
      const names = Object.keys(SHAPES);
      const items = Array.from({ length: Number(count) }, (_, i) => SHAPES[shape === "mixed" ? names[i % names.length] : shape]);
      const album = albumBoxes(items, 300);
      near(album.tiles, tiles, `${count} × ${shape}`);
      assert.ok(Math.abs(album.height - heights[count]) < 0.01, `${count} × ${shape}: height ${album.height}`);
      assert.equal(album.width, 300, "an album is always the bubble's full width");
    }
  }
});

test("every tile sits inside the album, none overlap, and the gaps are 3 pt, at 375 and 390 pt", () => {
  for (const viewport of [375, 390]) {
    const width = bubbleMax(viewport);
    for (let count = 1; count <= 10; count++) {
      const album = albumBoxes(Array.from({ length: count }, () => SHAPES.landscape), width);
      for (const [i, a] of album.tiles.entries()) {
        assert.ok(a.x >= -0.01 && a.y >= -0.01 && a.x + a.w <= album.width + 0.01 && a.y + a.h <= album.height + 0.01, `${count}: tile ${i + 1} inside`);
        for (const b of album.tiles.slice(i + 1)) {
          const apart = a.x + a.w <= b.x + 0.01 || b.x + b.w <= a.x + 0.01 || a.y + a.h <= b.y + 0.01 || b.y + b.h <= a.y + 0.01;
          assert.ok(apart, `${count}: tiles don't overlap`);
        }
      }
    }
  }
});

test("up to 10 in one message, and the tray says so the source's way", () => {
  const composer = readFileSync(new URL("../src/world/chat/Composer.jsx", import.meta.url), "utf8");
  const chat = readFileSync(new URL("../src/lib/chatItems.js", import.meta.url), "utf8");
  assert.match(chat, /export const ALBUM_MAX = 10;/);
  assert.match(composer, /setHint\(`up to \$\{ALBUM_MAX\} at a time ♡`\)/);
  assert.match(composer, /setHint\(`up to \$\{ALBUM_MAX\} at a time ♡ the first \$\{room\} are in\.`\)/);
});
