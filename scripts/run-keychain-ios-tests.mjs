#!/usr/bin/env node
// The host-app Keychain tests on the simulator (ios/KeychainTests, made by
// ios/scripts/keychain-tests.rb): CoreHost and the app's Keychain items against the real Keychain,
// with the real server on PGlite so the recovery code is made the real way. Starts
// scripts/core-test-server.mjs, hands its line to the tests (xcodebuild passes TEST_RUNNER_*
// variables on without the prefix), and stops it afterwards. Signed to run locally (no Team ID),
// so the App Group entitlement is honoured on the Simulator.
//
//   npm run test:keychain-ios
//   ILOV3U_SIM_DESTINATION='platform=iOS Simulator,id=…' npm run test:keychain-ios
import { spawn } from "node:child_process";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const destination = process.env.ILOV3U_SIM_DESTINATION || "platform=iOS Simulator,name=iPhone 17";

const server = spawn(process.execPath, [path.join(ROOT, "scripts", "core-test-server.mjs")], {
  cwd: ROOT,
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
    ["test", "-project", "KeychainTests.xcodeproj", "-scheme", "KeychainHostTests", "-destination", destination, ...process.argv.slice(2)],
    { cwd: path.join(ROOT, "ios", "KeychainTests"), stdio: "inherit", env: { ...process.env, TEST_RUNNER_ILOV3U_CORE_SERVER: line } },
  );
  test.once("exit", (status) => resolve(status ?? 1));
});
server.stdin.end();
server.kill("SIGTERM");
process.exit(code);
