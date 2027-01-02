// Its home (round 15): which bed it lies in, and that the words on its card can be read on every wall, the sad ones too.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { careBody, caresOf, thePet } from "../src/lib/pet.js";
import { BEDS, bedOf, bedOr } from "../src/lib/petWear.js";

const T = 1_800_000_000;
const pet = { id: "p1", kind: "pet", state: "open", mine: true, createdAt: T, body: { species: "cat", breed: "tabby", name: "miso", collar: "sky", setAt: T } };
const care = (mine, more) => ({ id: mine ? "c1" : "c2", kind: "pet_care", state: "open", mine, createdAt: T, body: { pet: "p1", fed: T, setAt: T, ...more } });
const at = (...items) => caresOf([pet, ...items], thePet([pet]), T * 1000 + 1e6);

test("either of them chooses its bed, the newest counts, and without a choice it's the basket", () => {
  assert.equal(bedOf(at()), "wicker");
  assert.equal(bedOf(null), "wicker");
  assert.equal(bedOf(at(care(true, { bed: { key: "round", at: T + 5 } }), care(false, { bed: { key: "box", at: T + 9 } }))), "box");
  // A newer app's bed we don't know: the last one we do.
  assert.equal(bedOf(at(care(true, { bed: { key: "round", at: T + 5 } }), care(false, { bed: { key: "boat", at: T + 9 } }))), "round");
  for (const odd of ["toString", "", null, 7, undefined]) assert.equal(bedOr(odd), "wicker");
  assert.deepEqual(Object.keys(BEDS), ["wicker", "round", "house", "box"]);
});
test("a bed is saved beside all the rest, once", () => {
  const cares = at(care(true, { collar: { key: "ruby", at: T } }));
  const body = careBody(thePet([pet]), cares, "bed", T * 1000 + 1e6, "house");
  assert.deepEqual(body.bed, { key: "house", at: T + 1000 });
  assert.deepEqual(body.collar, { key: "ruby", at: T });
  assert.equal(body.fed, T);
  assert.equal(careBody(thePet([pet]), cares, "bed", T * 1000, "wicker"), null);
  assert.equal(careBody(thePet([pet]), cares, "bed", T * 1000, "boat"), null);
});

// ---------- the words on the card ----------
const css = readFileSync(new URL("../src/world/pet/home/home.css", import.meta.url), "utf8");
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const light = (c) => { const [r, g, b] = c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const over = (dim, wall) => { const a = parseInt(dim.slice(7, 9), 16) / 255, d = rgb(dim); return rgb(wall).map((v, i) => v * (1 - a) + d[i] * a); };
/** Every rule whose selector is one of these, in the order of the file: its own properties. */
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, sel, body]) => [sel.replace(/\/\*[\s\S]*?\*\//g, "").split(",").map((one) => one.trim()), Object.fromEntries([...body.matchAll(/(--ph-[a-z-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]))]);
const weight = (sel) => (sel.match(/\.|\[|:root/g) ?? []).length;
function look(...on) {
  const all = rules.flatMap(([sels, vars], i) => sels.filter((sel) => on.includes(sel)).map((sel) => [weight(sel), i, vars]));
  return Object.assign({}, ...all.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((one) => one[2]));
}
test("its words stand at 4.5 to 1 and more on every wall, by day and by night, light and dark, also when it's dim", () => {
  for (const scheme of ["", ':root[data-scheme="dark"] '])
    for (const sky of ["", '[data-sky="dusk"]', '[data-sky="night"]'])
      for (const dim of ["", "1", "2"]) {
        const one = ["", ...(scheme ? [scheme] : [])].flatMap((s) => [`${s}.ph-card`, `${s}.ph-card${sky}`, ...(dim ? [`${s}.ph-card[data-dim]`, `${s}.ph-card[data-dim]${sky}`, `${s}.ph-card[data-dim="${dim}"]`, `${s}.ph-card[data-dim="${dim}"]${sky}`] : [])]);
        const v = look(...one);
        for (const wall of ["--ph-wall", "--ph-wall-two", "--ph-dots"])
          for (const ink of ["--ph-ink", "--ph-soft"]) {
            const under = dim ? over(v["--ph-dim"], v[wall]) : rgb(v[wall]), got = ratio(rgb(v[ink]), under);
            assert.ok(got >= 4.5, `${scheme || "light "}${sky || "day"} dim ${dim || 0}: ${ink} on ${wall} ${got.toFixed(2)}`);
          }
      }
});
