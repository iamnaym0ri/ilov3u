// The day it goes and the day it comes home, for every pet, without a page: both have an end, nothing jumps from one frame to the
// next, its bag goes with it and is unpacked. node --test scripts/test-pet-film.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { BREEDS, breedOf } from "../src/world/pet/body/breeds.js";
globalThis.Image ??= class {}; // (its bag is a picture; nobody looks here)
import { leaving, setOut } from "../src/world/pet/live/leaving.js";
import { Life } from "../src/world/pet/live/life.js";
import { Film, spot, STILLS } from "../src/world/pet/live/reunion.js";

const FRAME = 1 / 60;
const sound = (bones) => JSON.stringify(bones, (k, v) => (typeof v === "number" && !Number.isFinite(v) ? assert.fail(`${k} is no number`) : v));

test("the reunion: far away, at the glass, unpacked, home, in ten to seventeen seconds", () => {
  for (const key of Object.keys(BREEDS)) {
    const said = [];
    const film = new Film(breedOf(key), { say: (what) => said.push(what) });
    let last = null;
    let most = 0;
    while (!film.over && film.t < 30) {
      film.tick(FRAME);
      const at = spot(film.z, film.side);
      if (last) most = Math.max(most, Math.hypot(at.x - last.x, at.y - last.y));
      last = at;
      sound(film.rig.bones());
    }
    assert.ok(film.t > 10 && film.t < 17, `${key}: ${film.t}`);
    assert.ok(most < 14, `${key} jumps ${most} px`);
    for (const what of ["stop", "fly", "land", "hug", "open", "home"]) assert.ok(said.includes(what), `${key}: no ${what}`);
    assert.ok(film.z < 1.2 && film.bits.photo.size === 1 && film.bag.open === 1);
    assert.equal(film.rig.end, film.cat ? "loaf" : "lie");
    // And afterwards it stays, breathing.
    const z = film.z;
    for (let i = 0; i < 600; i++) film.tick(FRAME);
    assert.equal(film.z, z);
  }
});

test("Reduce Motion: its four pictures are in the right order", () => {
  for (const [kind, times] of Object.entries(STILLS)) {
    const film = new Film(breedOf(kind === "cat" ? "tabby" : "corgi"));
    const [far, stop, near, home] = times.map((t) => (film.at(t), { z: film.z, open: film.bag?.open ?? 0 }));
    assert.ok(far.z > stop.z && stop.z > near.z && !near.open && home.open === 1, kind);
  }
});

test("the leaving: the picture of the two goes into its bundle, one look back, out at the edge, within twelve seconds", () => {
  for (const key of Object.keys(BREEDS))
    for (const width of [343, 382]) {
      const said = [];
      const life = new Life(breedOf(key), { x: 60, scale: 1.1, say: (what) => said.push(what) });
      life.room = { width, height: 190, floor: 166, shut: false, ledge: null };
      setOut(life);
      life.run("leaving", leaving(life));
      let x = life.x;
      let i = 0;
      for (; i < 60 * 20 && !said.includes("left"); i++) {
        life.tick(FRAME);
        assert.ok(Math.abs(life.x - x) < 6, `${key} jumps`);
        x = life.x;
        sound(life.rig.bones());
      }
      assert.ok(i / 60 < 12, `${key}: ${i / 60}`);
      assert.equal(said.filter((s) => s === "packed").length, 1);
      assert.ok(said.indexOf("tied") > said.lastIndexOf("packed") && said.includes("print") && life.x > width && life.holds === "bag");
    }
});
