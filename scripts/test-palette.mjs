// request 445 B2 (lists/144): one palette from the photo, read on the phone; the gifts hung by the frame;
// (the gifts by the frame, the story line and the drag's lean: test-shrine.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { PALETTE_DEFAULT, blendPalettes, contrast, hexOf, paletteFromPixels, paletteVars } from "../src/lib/palette.js";

/** A picture: `edge` all round, `middle` in the face's part. */
function picture(edge, middle = edge, w = 40, h = 50) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1) {
      const inside = x > w * 0.25 && x < w * 0.75 && y > h * 0.2 && y < h * 0.7;
      data.set([...(inside ? middle : edge), 255], (y * w + x) * 4);
    }
  return data;
}
const hueGap = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

test("the photo's main colour comes from its backdrop and clothes, not the face; grey photos get the app's own", () => {
  const blue = paletteFromPixels(picture([90, 140, 220], [235, 190, 160]), 40, 50);
  assert.ok(hueGap(blue.main.h, 260) < 30, `blue main ${blue.main.h}`);
  const ginger = paletteFromPixels(picture([230, 150, 70], [250, 220, 200]), 40, 50);
  assert.ok(hueGap(ginger.main.h, 60) < 30, `ginger main ${ginger.main.h}`);
  assert.ok(hueGap(blue.main.h, ginger.main.h) > 120, "two very different photos, two different pages");
  // lists/152: `tone`, how light the photo's top is, comes along for the scene's side.
  const { tone, ...grey } = paletteFromPixels(picture([128, 128, 128]), 40, 50);
  assert.deepEqual(grey, PALETTE_DEFAULT);
  assert.ok(tone > 0.5 && tone < 0.7, `mid grey ${tone}`);
  // Their own backdrop lends the accent.
  assert.equal(blendPalettes(blue, ginger).accent, ginger.main);
  assert.equal(blendPalettes(null, ginger), ginger);
});

test("the palette's inks read on light and dark paper, whatever the hue", () => {
  for (let h = 0; h < 360; h += 15) {
    const vars = paletteVars({ main: { h, c: 0.16 }, accent: { h: (h + 90) % 360, c: 0.16 } });
    assert.ok(contrast(vars["--pal-ink-l"], "#fdf3f8") >= 4.5, `light ink at ${h}`);
    assert.ok(contrast(vars["--pal-ink-d"], "#1f1420") >= 4.5, `dark ink at ${h}`);
    assert.ok(contrast(vars["--pal-soft-l"], vars["--pal-ink-l"]) >= 4.5, `play button, light, at ${h}`);
    assert.ok(contrast(vars["--pal-soft-d"], vars["--pal-ink-d"]) >= 4.5, `play button, dark, at ${h}`);
    for (const value of Object.values(vars)) assert.match(value, /^#[0-9a-f]{6}$|^rgb\(\d+ \d+ \d+ \/ 0\.\d+\)$/);
  }
  assert.equal(hexOf(1, 0, 0), "#ffffff");
});
