// The games' drawings are painted once and kept on the phone (games/_solo/paint.jsx). An update of the app keeps what is still drawn
// the same and paints anew what isn't: nobody waits for a whole wardrobe again because a word changed somewhere else.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const paint = readFileSync(new URL("../src/world/play/games/_solo/paint.jsx", import.meta.url), "utf8").replaceAll("\r\n", "\n");
const markOf = new Function(`${paint.match(/export (function markOf[\s\S]*?\n\})/)[1]}; return markOf;`)();

test("a drawing's mark: the same for the same lines, another for the smallest change", () => {
  const rose = '<svg viewBox="0 0 64 64" width="192"><path d="M10 12c3 4 5 9 4 14" fill="#e0445c"/><circle cx="4" cy="4" r="2"/></svg>';
  assert.equal(markOf(rose), markOf(`${rose}`));
  for (const other of [rose.replace("#e0445c", "#e0445d"), rose.replace("M10 12", "M12 10"), rose.replace('width="192"', 'width="193"'), rose.replace("0 0 64 64", "0 0 46 64"), `${rose} `, ""]) assert.notEqual(markOf(other), markOf(rose));
  // Two shapes that changed places are another drawing too.
  assert.notEqual(markOf("<a/><b/>"), markOf("<b/><a/>"));
  const seen = new Set(Array.from({ length: 20_000 }, (_, i) => markOf(`<path d="M${i} ${i % 7}h${(i * 13) % 101}"/>`)));
  assert.equal(seen.size, 20_000);
});

test("kept by an older version: compared first, then used or painted anew", () => {
  assert.match(paint, /if \(kept\.version !== VERSION\) return queue\(\(\) => compare\(kept\), soon\);/);
  assert.match(paint, /if \(kept\.mark !== markOf\(drawing\(\)\) \|\| !\(await take\(kept\)\)\) return paint\(\);/);
  assert.match(paint, /keep\(name, blob, one, markOf\(svg\)\)/, "what is marked is the very text that was painted");
  assert.match(paint, /if \(of\.result !== WAY\) \(all\.clear\(\), all\.put\(WAY, "version"\)\);/, "an app from before this left pictures without a mark: they go");
});

test("a full shelf starts again instead of never taking anything new", () => {
  assert.match(paint, /all\.count\(\)\)\) > MOST\) await asked\("readwrite", \(all\) => \(all\.clear\(\), all\.put\(WAY, "version"\)\)\);/);
});
