// #366 item 1: the server checks its own Ably key in the daily job (server/lib/realtime.js
// checkLive): it revokes the tokens of a client id that belongs to nobody, then says one empty
// message on its own channel, never a space's, and logs one line with Ably's code for the part that
// failed. publish and endLive log their failures' codes too, at most once a minute for each code.
// Never the key, its name, an id or Ably's words in the log, and never a failed job. With a
// stand-in for Ably's REST client; no network.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const read = (file) => readFile(path.join(repo, file), "utf8");
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

process.env.ILOV3U_ENV ??= "test";
const { checkLive, endLive, failureCode, logFailure, publish, setRealtimeClient, LIVE_CHECK_CHANNEL } = await import("../server/lib/realtime.js");

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
// Words Ably's errors may carry, which must never reach the log.
const SECRET_WORDS = ["appId.keyName", "the-key-secret", "space:", "client id"];
const ablyError = (code, statusCode = 401) => Object.assign(new Error(`Ably says: appId.keyName the-key-secret client id ${code}`), { code, statusCode });

/** A stand-in Ably client: `revoke` and `say` decide each call's answer; every call is kept. */
function standIn({ revoke = async () => ({ successCount: 1, failureCount: 0, results: [{ target: "x", issuedBefore: 1, appliesAt: 1 }] }), say = async () => {} } = {}) {
  const calls = { revoked: [], said: [] };
  const fake = {
    auth: {
      createTokenRequest: async () => ({}),
      revokeTokens: async (targets) => {
        calls.revoked.push(targets);
        return revoke(targets);
      },
    },
    channels: {
      get: (channel) => ({
        publish: async (name, data) => {
          calls.said.push({ channel, name, data });
          return say(channel);
        },
      }),
    },
  };
  setRealtimeClient(fake);
  return calls;
}

const logged = async (run) => {
  const lines = [];
  const result = await run((line) => lines.push(line));
  return { lines, result };
};
const noSecrets = (lines) => {
  for (const line of lines) for (const word of SECRET_WORDS) assert.ok(!line.includes(word), `the log line names "${word}": ${line}`);
};

test("#366: both parts ok: one line, a fresh client id of nobody's, the check's own channel, an empty message", async () => {
  const calls = standIn();
  const { lines, result } = await logged((log) => checkLive({ log }));
  assert.deepEqual(lines, ["[live-check] publish ok, revoke ok"]);
  assert.deepEqual(result, { configured: true, publish: "ok", revoke: "ok" });
  assert.equal(calls.revoked.length, 1);
  assert.equal(calls.revoked[0].length, 1);
  assert.equal(calls.revoked[0][0].type, "clientId");
  assert.match(calls.revoked[0][0].value, UUID);
  assert.deepEqual(calls.said, [{ channel: LIVE_CHECK_CHANNEL, name: "check", data: null }]);
  assert.equal(LIVE_CHECK_CHANNEL, "check:live");
  assert.ok(!LIVE_CHECK_CHANNEL.startsWith("space:"), "never a space's channel");
  // A new id each day.
  await checkLive({ log: () => {} });
  assert.notEqual(calls.revoked[1][0].value, calls.revoked[0][0].value);
});

test("#366: the key refused: both parts name Ably's code, and nothing else", async () => {
  standIn({ revoke: async () => Promise.reject(ablyError(40101)), say: async () => Promise.reject(ablyError(40101)) });
  const { lines, result } = await logged((log) => checkLive({ log }));
  assert.deepEqual(lines, ["[live-check] publish failed 40101, revoke failed 40101"]);
  assert.deepEqual([result.publish, result.revoke], ["40101", "40101"]);
  noSecrets(lines);
});

test("#366: revocable tokens off: the revoke fails with its code (thrown or in the batch's answer), the publish is ok", async () => {
  standIn({ revoke: async () => Promise.reject(ablyError(40162)) });
  const thrown = await logged((log) => checkLive({ log }));
  assert.deepEqual(thrown.lines, ["[live-check] publish ok, revoke failed 40162"]);
  standIn({ revoke: async (targets) => ({ successCount: 0, failureCount: 1, results: [{ target: `clientId:${targets[0].value}`, error: ablyError(40160, 400) }] }) });
  const answered = await logged((log) => checkLive({ log }));
  assert.deepEqual(answered.lines, ["[live-check] publish ok, revoke failed 40160"]);
  noSecrets([...thrown.lines, ...answered.lines]);
});

test("#366: Ably away: a network error's own name or Ably's code, never its words; it never throws", async () => {
  const away = () => Object.assign(new Error("connect ECONNREFUSED 10.0.0.1:443 appId.keyName"), { code: "ECONNREFUSED" });
  standIn({ revoke: async () => Promise.reject(away()), say: async () => Promise.reject(ablyError(80000, 500)) });
  const { lines } = await logged((log) => checkLive({ log }));
  assert.deepEqual(lines, ["[live-check] publish failed 80000, revoke failed ECONNREFUSED"]);
  noSecrets(lines);
  // A client that can't even be made (a malformed key): still one line, no throw.
  setRealtimeClient({
    get auth() {
      throw new Error("invalid key appId.keyName the-key-secret");
    },
    get channels() {
      throw new Error("invalid key appId.keyName the-key-secret");
    },
  });
  const broken = await logged((log) => checkLive({ log }));
  assert.deepEqual(broken.lines, ["[live-check] publish failed unknown, revoke failed unknown"]);
  noSecrets(broken.lines);
  // Only codes pass: a message, a long or lowercase string, a key-like string.
  assert.equal(failureCode({ code: "appId.keyName:secret" }), "unknown");
  assert.equal(failureCode({ message: "40101 the-key-secret" }), "unknown");
  assert.equal(failureCode({ statusCode: 503 }), "503");
  assert.equal(failureCode(null), "unknown");
});

test("#366: no Ably key: one line that says so, and nothing is called", async () => {
  setRealtimeClient(null);
  const before = process.env.ABLY_API_KEY;
  delete process.env.ABLY_API_KEY;
  try {
    const { lines, result } = await logged((log) => checkLive({ log }));
    assert.deepEqual(lines, ["[live-check] not configured"]);
    assert.deepEqual(result, { configured: false });
  } finally {
    if (before !== undefined) process.env.ABLY_API_KEY = before;
  }
});

test("#366: publish and endLive log their code, at most once a minute for each code, never Ably's words", async () => {
  const warned = [];
  const realWarn = console.warn;
  console.warn = (line) => warned.push(String(line));
  try {
    standIn({ say: async () => Promise.reject(ablyError(40311, 403)), revoke: async () => Promise.reject(ablyError(40312, 403)) });
    assert.equal(await publish("space-1", "sync", {}), false);
    assert.equal(await publish("space-1", "sync", {}), false);
    assert.deepEqual(warned, ["[live] publish failed 40311"], "the second, within the minute, isn't logged");
    const ended = await endLive(["device-1"]);
    assert.deepEqual(ended, { ended: 0, error: "40312" });
    assert.deepEqual(warned.slice(1), ["[live] revoke failed 40312"]);
    // A batch answer with a refused target logs its code too.
    standIn({ revoke: async () => ({ results: [{ target: "clientId:device-2", error: ablyError(40313, 400) }] }) });
    assert.deepEqual(await endLive(["device-2"]), { ended: 0, failed: 1 });
    assert.deepEqual(warned.slice(2), ["[live] revoke failed 40313"]);
    noSecrets(warned);
  } finally {
    console.warn = realWarn;
  }
  // Once a minute: the clock decides.
  const lines = [];
  const at = 1_000_000_000;
  const err = ablyError(40399);
  assert.equal(logFailure("publish", err, { now: at, log: (l) => lines.push(l) }), true);
  assert.equal(logFailure("publish", err, { now: at + 59_000, log: (l) => lines.push(l) }), false);
  assert.equal(logFailure("revoke", err, { now: at + 30_000, log: (l) => lines.push(l) }), false, "per code, whichever part");
  assert.equal(logFailure("publish", err, { now: at + 60_000, log: (l) => lines.push(l) }), true);
  assert.equal(logFailure("publish", ablyError(40398), { now: at + 1, log: (l) => lines.push(l) }), true, "another code logs at once");
  assert.deepEqual(lines, ["[live] publish failed 40399", "[live] publish failed 40399", "[live] publish failed 40398"]);
});

test("#366: the daily job runs the check after the accounts, and its failure can't fail the job", async () => {
  const jobs = (await read("server/routes/jobs.js")).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  assert.match(jobs, /import \{ checkLive \} from "\.\.\/lib\/realtime\.js";/);
  const accounts = jobs.indexOf("await runAccountsDaily(");
  const check = jobs.indexOf("await checkLive().catch(");
  const answer = jobs.indexOf('console.log("[jobs] daily"');
  assert.ok(accounts > 0 && check > accounts && answer > check, "after the accounts, before the job's own line");
  // checkLive's own text: nothing it logs is built from a key, an id or a message.
  const live = (await read("server/lib/realtime.js")).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  const body = live.slice(live.indexOf("export async function checkLive"));
  assert.ok(!/\.message|ABLY_API_KEY|keyName/.test(body.slice(0, body.indexOf("\n}\n"))), "checkLive logs codes only");
});
