#!/usr/bin/env node
// The ios/Core package's XCTests on the simulator (Ilov3uKitTests and Ilov3uAuthTests), with the real server on PGlite for CoreHost's
// round trip (ios/Core/Tests/Ilov3uKitTests/CoreHostTests.swift): starts
// scripts/core-test-server.mjs, hands its line to the tests (xcodebuild passes TEST_RUNNER_*
// variables on without the prefix), and stops it afterwards.
//
//   npm run test:core-ios
//   ILOV3U_SIM_DESTINATION='platform=iOS Simulator,id=…' npm run test:core-ios
import { spawn } from "node:child_process";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const destination = process.env.ILOV3U_SIM_DESTINATION || "platform=iOS Simulator,name=iPhone 17";

// The fake APNs gateway (ILOV3U_FAKE_APNS): the push tests take their fixture pushes from it.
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
    ["test", "-scheme", "Core-Package", "-destination", destination, "CODE_SIGNING_ALLOWED=NO", ...process.argv.slice(2)],
    { cwd: path.join(ROOT, "ios", "Core"), stdio: "inherit", env: { ...process.env, TEST_RUNNER_ILOV3U_CORE_SERVER: line } },
  );
  test.once("exit", (status) => resolve(status ?? 1));
});
server.stdin.end();
server.kill("SIGTERM");
process.exit(code);
