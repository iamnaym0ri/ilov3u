// The phone first (request 470): screens draw from this phone's store, are read again only when
// something they show changed, and are drawn again only when it says something else; opening and
// coming back are one request; the games' summary follows the live events.
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { fromStore } from "../src/lib/fromStore.js";
import { createCore } from "../src/lib/core.js";
import { duoSaid, hereSaid } from "../src/world/play/together/summary.js";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const settle = () => new Promise((resolve) => setTimeout(resolve, 10));

test("a screen that's opened five times reads the store once, and the same answer isn't drawn again", async () => {
  const client = new QueryClient();
  let reads = 0;
  let store = [{ id: "a", body: { text: "hi" } }, { id: "b", body: { text: "you" } }];
  const options = { queryKey: ["core", "shrine"], queryFn: async () => (reads++, structuredClone(store)), ...fromStore(["pin"]) };
  let drawn = 0;
  for (let open = 0; open < 5; open++) {
    const observer = new QueryObserver(client, options);
    const stop = observer.subscribe(() => drawn++);
    await settle();
    stop();
  }
  assert.equal(reads, 1);
  const first = drawn;
  const observer = new QueryObserver(client, options);
  const stop = observer.subscribe(() => drawn++);
  const before = observer.getCurrentResult().data;
  await client.invalidateQueries({ queryKey: options.queryKey });
  await settle();
  assert.equal(reads, 2, "the store's news reads it again");
  assert.equal(drawn, first, "the same answer isn't drawn");
  assert.equal(observer.getCurrentResult().data, before, "and is the same object");
  store = [store[0], { id: "b", body: { text: "us" } }];
  await client.invalidateQueries({ queryKey: options.queryKey });
  await settle();
  assert.equal(drawn, first + 1, "a change is drawn once");
  assert.equal(observer.getCurrentResult().data[0], before[0], "what didn't change stays the same object");
  stop();
  client.clear();
});

test("opening and coming back share one request, and the app's part comes with it", async () => {
  const calls = [];
  const gates = [];
  const backend = {
    sync: (args) => (calls.push(args), new Promise((resolve) => gates.push(() => resolve({ joined: true, ...(args.app ? { app: { session: 1 } } : {}) })))),
    addListener: async () => ({ remove() {} }),
  };
  const core = createCore(backend);
  const one = core.sync({ app: true });
  const two = core.sync();
  await settle();
  assert.deepEqual(calls, [{ app: true }], "a plain ask joins the one under way");
  gates.shift()();
  assert.deepEqual((await one).app, { session: 1 });
  await two;
  assert.equal((await core.sync()).app, undefined, "the app's part isn't handed out twice");
  assert.equal(calls.length, 1, "asked again at once: the one just done answers");
});

test("the games' summary follows the moves it hears, and asks only when a match begins or ends", () => {
  const live = { id: "m1", version: 4, turn: "a", yourTurn: true, lastBy: "b" };
  const summary = { me: "a", them: { here: false, game: null }, games: { chess: { live } } };
  const moved = duoSaid(summary, { game: "chess", id: "m1", version: 5, turn: "b", status: "active", by: "a" }, 1000);
  assert.deepEqual([moved.games.chess.live.version, moved.games.chess.live.turn, moved.games.chess.live.yourTurn], [5, "b", false]);
  assert.equal(duoSaid(summary, { game: "chess", id: "m1", version: 4, turn: "a", status: "active" }), summary, "heard twice: the same object");
  assert.equal(duoSaid(summary, { game: "chess", id: "m1", version: 3, turn: "b", status: "active" }), summary, "an older one changes nothing");
  assert.equal(duoSaid(summary, { game: "chess", id: "m1", version: 6, status: "done" }), null, "a match that ended: the server says the scores");
  assert.equal(duoSaid(summary, { game: "chess", id: "m2", version: 1, turn: "a", status: "active" }), null, "a new match");
  assert.equal(hereSaid(summary, { seat: "a", game: "chess" }), summary, "my own opening isn't theirs");
  assert.deepEqual(hereSaid(summary, { seat: "b", game: "chess" }, 5).them, { here: true, game: "chess", seenAt: 5 });
});

test("the first frame keeps no token, no notice and nothing for another person; signing out drops it", async () => {
  const first = await read("src/lib/firstFrame.js");
  assert.match(first, /session\.me\?\.id !== user\) return null;/, "only for the session this phone holds");
  assert.match(first, /\|\| sessionPaused\(\)\) return null;/);
  assert.match(first, /const \{ notices: _notices, \.\.\.rest \} = value;/);
  const account = await read("server/lib/comingBack.js");
  assert.match(account, /live/);
  const back = await read("src/lib/comeBack.js");
  assert.doesNotMatch(back, /keepAnswer\([^)]*live/, "the live token is never kept");
  const session = await read("src/lib/session.js");
  const forget = session.slice(session.indexOf("async function forgetNow"));
  assert(forget.indexOf("dropAnswers(user)") > 0, "a session that ended takes its first frame along");
});
