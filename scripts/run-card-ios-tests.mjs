#!/usr/bin/env node
// The notification cards' XCTests on the simulator (ios/CardTests, made by ios/scripts/card-tests.rb):
// each card drawn from store items, a locked card showing nothing of its item, Siri's signal sent
// through the core, and the Con widget fed from a core snapshot. Siri's test pairs two phones on the
// real server on PGlite: this starts scripts/core-test-server.mjs and hands its line to the tests
// (xcodebuild passes TEST_RUNNER_* variables on without the prefix), and stops it afterwards.
//
//   npm run test:cards-ios
//   ILOV3U_SIM_DESTINATION='platform=iOS Simulator,id=…' npm run test:cards-ios
import { spawn } from "node:child_process";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const destination = process.env.ILOV3U_SIM_DESTINATION || "platform=iOS Simulator,name=iPhone 17";

const server = spawn(process.execPath, [path.join(ROOT, "scripts", "core-test-server.mjs")], {
  cwd: ROOT,
  env: { ...process.env, ILOV3U_FAKE_APNS: "1" },
  stdio: ["pipe", "pipe", "inherit"],
});
const line = await new Promise((resolve, reject) => {
  const lines = readline.createInterface({ input: server.stdout });
  lines.once("line", resolve);
  server.once("exit", (code) => reject(new Error(`core-test-server exited (${code}) before it was ready`)));
});

const code = await new Promise((resolve) => {
  const test = spawn(
    "xcodebuild",
    ["test", "-project", "CardTests.xcodeproj", "-scheme", "CardHostTests", "-destination", destination, "CODE_SIGNING_ALLOWED=NO", ...process.argv.slice(2)],
    { cwd: path.join(ROOT, "ios", "CardTests"), stdio: "inherit", env: { ...process.env, TEST_RUNNER_ILOV3U_CORE_SERVER: line } },
  );
  test.once("exit", (status) => resolve(status ?? 1));
});
server.stdin.end();
server.kill("SIGTERM");
process.exit(code);
