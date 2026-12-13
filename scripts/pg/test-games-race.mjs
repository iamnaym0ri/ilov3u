// Phase 7a on real PostgreSQL, with several connections: the games' counts hold when two phones act
// at the same moment. `npm run test:pg` (ILOV3U_PG_BIN: scripts/pg/cluster.mjs).
//
// - Two starts of the same game at once (each on its own connection): one match, and the other
//   start answers with it (the unique index on a space's live match per game, and the insert's
//   ON CONFLICT DO NOTHING). Without the index both would insert.
// - Finishes of a solo game two at a time (one person's two phones), while the partner finishes
//   too: every one counted (game_progress's revision compare-and-swap), its first sticker given
//   once each, and game_stats's plays exact: one per person per COUNT_GAP_MS (one upsert each).
import "../test-support/test-env.mjs";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { and, eq } from "drizzle-orm";
import { startCluster } from "./cluster.mjs";
import { migrationsFolder, postgresDb, schema } from "../../server/db/client.js";
import { forSpace } from "../../server/db/space.js";
import { SEEDED_SPACE_ID, seedSpace } from "../../server/db/seed.js";
import { seatPeople } from "../test-support/db.mjs";

const { migrate } = await import("drizzle-orm/postgres-js/migrator");
const duo = await import("../../server/lib/duo.js");
const games = await import("../../server/lib/games.js");

let cluster;
const clients = [];
let setup, scoped, one, two;
const people = seatPeople();
const quiet = { send: async () => null, after: () => {} };

async function connection() {
  const { db, client } = await postgresDb(cluster.url, { max: 1 });
  clients.push(client);
  return db;
}

before(async () => {
  cluster = await startCluster();
  console.log(`# ${cluster.version}`);
  setup = await connection();
  await migrate(setup, { migrationsFolder });
  await seedSpace(setup);
  scoped = forSpace(setup, SEEDED_SPACE_ID);
  one = forSpace(await connection(), SEEDED_SPACE_ID);
  two = forSpace(await connection(), SEEDED_SPACE_ID);
});

after(async () => {
  await Promise.all(clients.map((c) => c.end({ timeout: 2 }).catch(() => {})));
  await cluster?.stop();
});

test("Two starts of one game at the same moment make one live match; the other start gets it", async () => {
  const game = "four-in-a-row";
  for (let round = 0; round < 10; round += 1) {
    const [a, b] = await Promise.all([duo.startDuo(one, people.a, game, {}, quiet), duo.startDuo(two, people.b, game, {}, quiet)]);
    assert.equal(a.match.id, b.match.id, `round ${round}: the same match`);
    assert.equal([a, b].filter((answer) => !answer.existing).length, 1, `round ${round}: one start made it`);
    const live = await scoped.select().from(schema.duoMatches).where(and(eq(schema.duoMatches.game, game), eq(schema.duoMatches.status, "active")));
    assert.equal(live.length, 1);
    // Given up before a move (abandoned): the next round starts afresh.
    await duo.endDuo(one, people.a, live[0].id, quiet);
  }
});

test("Finishes of a solo game two at a time, both people at once: each counted, the first sticker once each, the plays exact", async () => {
  const game = "bouquet";
  const rounds = 6;
  const answers = [];
  // Each round a little past the gap after the last (a fake clock): a play each, however many finishes.
  const at = (round) => ({ now: new Date(Date.now() + round * (games.COUNT_GAP_MS + 1000)) });
  for (let round = 0; round < rounds; round += 1) {
    answers.push(
      ...(await Promise.all([
        games.finishGame(one, people.a, game, {}, at(round)),
        games.finishGame(two, people.a, game, {}, at(round)),
        games.finishGame(round % 2 ? one : two, people.b, game, {}, at(round)),
      ])),
    );
  }
  const rows = await scoped.select().from(schema.gameProgress).where(eq(schema.gameProgress.game, game));
  const finished = Object.fromEntries(rows.map((row) => [row.userId, row.data.finished]));
  assert.deepEqual(finished, { [people.a.userId]: rounds * 2, [people.b.userId]: rounds }, "no finish lost to another");
  const firsts = answers.flatMap((answer) => answer.rewards).filter((card) => card.id === "st-bouquet");
  assert.equal(firsts.length, 2, "the first bouquet's sticker, once for each of them");
  const stats = await setup.select().from(schema.gameStats).where(eq(schema.gameStats.game, game));
  assert.equal(stats.reduce((sum, row) => sum + row.plays, 0), rounds * 2, "one play per person per round: a's two at once count once");
  assert.deepEqual(Object.keys(stats[0]).sort(), ["game", "plays", "week"], "no space, no person");
});
