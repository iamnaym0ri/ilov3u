// lists/66 U5: a game's notification never names the game. Its link is the match's opaque id
// (/world/play?match=<id>), the phone asks the server which game that is once the app is open, and
// no push the server builds anywhere carries a ?duo= or ?game= path. (The real pushes of every made
// game and of a head-to-head match are checked field by field in test-duo-made.mjs and test-duo.mjs.)
import assert from "node:assert/strict";
import test from "node:test";
import { readFile, readdir } from "node:fs/promises";
import { DUO_RULES } from "../shared/duo/index.js";

process.env.ILOV3U_ENV ||= "test";
const { link } = await import("../server/lib/duo.js");

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");
async function sources(dir) {
  const out = [];
  for (const entry of await readdir(new URL(dir, root), { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) out.push(...(await sources(path)));
    else if (/\.(js|mjs)$/.test(entry.name)) out.push(path);
  }
  return out;
}

test("the link is the match's id only", () => {
  const id = "3f0c1a52-8d7e-4b8f-9a61-2c4d5e6f7a8b";
  assert.equal(link(id), `/world/play?match=${id}`);
  assert.equal(link(null), "/world/play");
  assert.equal(link.length, 1, "it isn't even told the game");
  for (const game of Object.keys(DUO_RULES)) assert.ok(!link(id).includes(game), game);
});

test("no push the server builds opens a game by name", async () => {
  for (const file of await sources("server")) {
    const text = await read(file);
    assert.doesNotMatch(text, /navigate:[^\n]*[?&](duo|game)=/, `${file}: a push path that names a game`);
  }
  const duo = await read("server/lib/duo.js");
  const sends = [...duo.matchAll(/send\(db, \{[^\n]*\}/g)].map((m) => m[0]);
  assert.ok(sends.length >= 1);
  for (const call of sends) assert.match(call, /navigate: link\(row\.id\)/, call);
});

test("the phone resolves ?match= after it opens", async () => {
  const routes = await read("server/routes/duo.js");
  assert.match(routes, /duoRoutes\.get\(`\/matches\/\$\{ID\}`/, "GET /me/duo/matches/:id");
  const play = await read("src/world/play/PlaySection.jsx");
  assert.match(play, /api\(`\/me\/duo\/matches\/\$\{encodeURIComponent\(matchOnly\)\}`\)/);
  assert.match(play, /next\.set\("duo", answer\.game\)/);
});
