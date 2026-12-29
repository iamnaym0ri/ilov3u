// No route logs bound parameters (QC F3). Drizzle's query errors read "Failed query: … params: …"
// with every bound value, so an error object, its message, stack or cause in a log line can put what
// a person wrote into the host's logs. Two checks:
// - every console call in server/ and api/ logs an error only through errorLabel (name and code);
// - real query failures on routes that carry a person's words log neither the words nor the query.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile, readdir } from "node:fs/promises";
import { format } from "node:util";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function sources(dir) {
  const out = [];
  for (const entry of await readdir(path.join(ROOT, dir), { withFileTypes: true })) {
    const relative = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await sources(relative)));
    else if (/\.(m?js)$/.test(entry.name)) out.push(relative);
  }
  return out;
}

/** The argument text of every console.<method>(…) call in `text` (parentheses balanced). */
function consoleCalls(text) {
  const calls = [];
  for (const match of text.matchAll(/console\.(log|info|warn|error|debug|trace|dir)\s*\(/g)) {
    let depth = 1;
    let i = match.index + match[0].length;
    const start = i;
    for (; i < text.length && depth; i++) {
      if (text[i] === "(") depth++;
      else if (text[i] === ")") depth--;
    }
    calls.push({ at: text.slice(0, match.index).split("\n").length, args: text.slice(start, i - 1) });
  }
  return calls;
}

const RISKY = /\b(error|err|e|cause|reason|exception)\b|\.(message|stack|params|query|cause)\b/;

await test("Every console call in the server logs errors by name and code only", async () => {
  const files = [...(await sources("server")), ...(await sources("api"))];
  assert(files.length > 50);
  const offenders = [];
  let calls = 0;
  for (const file of files) {
    for (const call of consoleCalls(await readFile(path.join(ROOT, file), "utf8"))) {
      calls++;
      const args = call.args
        .replace(/errorLabel\([^()]*\)/g, "LABEL")
        .replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, "STRING");
      if (RISKY.test(args)) offenders.push(`${file}:${call.at} console(${call.args.trim()})`);
    }
  }
  assert(calls >= 5, "the scan found the server's log lines");
  assert.deepEqual(offenders, []);
});

await test("The scanner itself catches the old forms", () => {
  for (const bad of ['console.error("chat:", error);', 'console.warn(`x ${error.message}`);', "console.log(e)", 'console.error("[api]", err.stack)'])
    assert(consoleCalls(bad).some((call) => RISKY.test(call.args.replace(/"(?:[^"\\]|\\.)*"/g, ""))), bad);
  for (const good of ['console.error("chat:", errorLabel(error));', 'console.log("[jobs] daily", JSON.stringify({ spaces: 2 }))'])
    assert(!consoleCalls(good).some((call) => RISKY.test(call.args.replace(/errorLabel\([^()]*\)/g, "").replace(/"(?:[^"\\]|\\.)*"/g, ""))), good);
});

await test("A failed query on a route with someone's words logs the error's kind, never the words or the query", async () => {
  process.env.ILOV3U_ENV = "test";
  const { client } = await testDb();
  const { default: app } = await import("../server/app.js");
  const { bearer } = await import("./test-support/session.mjs");
  const a = await bearer("a");
  const b = await bearer("b");
  const call = (route, method, auth, body) =>
    app.fetch(new Request(`https://ilov3u.love/api/${route}`, { method, headers: { "x-ilov3u": "1", authorization: auth, "content-type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) }));

  // Every write to these tables fails inside Postgres, after drizzle bound the values.
  await client.exec(`
    CREATE FUNCTION refuse_for_test() RETURNS trigger AS $$ BEGIN RAISE EXCEPTION 'refused for the test' USING ERRCODE = 'P0001'; END $$ LANGUAGE plpgsql;
    CREATE TRIGGER refuse_quiz BEFORE INSERT ON kv FOR EACH ROW WHEN (NEW.key LIKE 'quiz%') EXECUTE FUNCTION refuse_for_test();
  `);
  const words = `a private sentence ${randomUUID()}`;
  const lines = [];
  const original = { error: console.error, warn: console.warn, log: console.log, info: console.info };
  for (const method of Object.keys(original)) console[method] = (...args) => lines.push(format(...args));
  let match;
  try {
    // A quiz sent with its words in plain (phase 7b: they go sealed): refused, with the route's own words.
    const sent = await call("me/duo/games/quizzes/start", "POST", a, { options: { item: words, answers: words, choices: [2], tags: [words] } });
    assert.equal(sent.status, 400, "refused, and answered with the route's own words");
    // A duo game (routes/duo.js fail): a match, then its update refused.
    const started = await call("me/duo/games/four-in-a-row/start", "POST", a, {});
    assert.equal(started.status, 201);
    match = (await started.json()).match;
    await client.exec(`CREATE TRIGGER refuse_duo BEFORE UPDATE ON duo_matches FOR EACH ROW EXECUTE FUNCTION refuse_for_test();`);
    const moved = await call(`me/duo/matches/${match.id}/move`, "POST", a, { version: match.version, move: { col: 3 } });
    assert.equal(moved.status, 500);
    // A route without its own catch (app.js onError): the table it reads is gone for a moment.
    await client.exec(`ALTER TABLE kv RENAME TO kv_away`);
    const read = await call("me/stickers", "GET", a);
    assert.equal(read.status, 500);
    await client.exec(`ALTER TABLE kv_away RENAME TO kv`);
  } finally {
    Object.assign(console, original);
  }
  const text = lines.join("\n");
  assert.match(text, /duo: Error P0001/);
  assert.match(text, /\[api\] GET \/api\/me\/stickers Error 42P01/);
  for (const secret of [words, "Failed query", "params:", "refused for the test", SEEDED_SPACE_ID, SEEDED_USERS.a, SEEDED_USERS.b, match.id, "insert into", "select "])
    assert(!text.includes(secret), `the logs hold ${JSON.stringify(secret.slice(0, 20))}`);
});

await test("An address in the log never holds a number, an id or a code", async () => {
  const { pathLabel } = await import("../server/lib/logSafe.js");
  assert.equal(pathLabel("/api/items/0b9f2c1e-7a55-4c0e-9d2c-111122223333/opened"), "/api/items/:id/opened");
  assert.equal(pathLabel("/api/invites/aB3dEf"), "/api/invites/:id");
  assert.equal(pathLabel("/api/account/age"), "/api/account/age");
  assert.equal(pathLabel(undefined), "");
});
