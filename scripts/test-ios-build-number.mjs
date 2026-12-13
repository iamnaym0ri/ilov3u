// The iPhone app's version and build number (setup 2i, TestFlight build 2): every target, the
// app and its three extensions, carries the same ones, or App Store Connect refuses the upload;
// and ios/scripts/targets.rb, which sets the extensions' build settings again each run, copies
// them from the app instead of writing its own.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const text = (file) => readFileSync(path.join(root, file), "utf8");

test("the app and its extensions carry one version and one build number, in every configuration", () => {
  const project = text("ios/App/App.xcodeproj/project.pbxproj");
  const builds = [...project.matchAll(/CURRENT_PROJECT_VERSION = ([^;]+);/g)].map((m) => m[1]);
  const versions = [...project.matchAll(/MARKETING_VERSION = ([^;]+);/g)].map((m) => m[1]);
  // The app and three extensions, Debug and Release.
  assert.equal(builds.length, 8);
  assert.equal(versions.length, 8);
  assert.equal(new Set(builds).size, 1, `build numbers: ${builds.join(", ")}`);
  assert.equal(new Set(versions).size, 1, `versions: ${versions.join(", ")}`);
  assert.match(builds[0], /^[1-9]\d*$/);
});

test("targets.rb gives the extensions the app's version and build number", () => {
  const script = text("ios/scripts/targets.rb");
  assert.match(script, /s\["MARKETING_VERSION"\] = app_settings\["MARKETING_VERSION"\]/);
  assert.match(script, /s\["CURRENT_PROJECT_VERSION"\] = app_settings\["CURRENT_PROJECT_VERSION"\]/);
  assert.doesNotMatch(script, /s\["(MARKETING_VERSION|CURRENT_PROJECT_VERSION)"\] = "/);
});
