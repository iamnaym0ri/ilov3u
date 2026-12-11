// The licences file (scripts/build-licences.mjs): what `npm run build` writes into dist/ and
// dist-app/ and Credits links to. Built here from a small stand-in for vite's bundled list.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { FILE, checkLicences, licencesText, nativePackages, packageInfo, writeLicences } from "./build-licences.mjs";

const BUNDLED = ["react", "react-dom", "@capacitor/core", "@capgo/capacitor-updater", "@capgo/capacitor-native-biometric", "motion"].map((name) => {
  const { version, identifier, text } = packageInfo(name);
  return { name, version, identifier, text };
});

test("the iPhone app's native packages: Capacitor from capacitor-swift-pm and every plugin, with licence texts", () => {
  const native = nativePackages();
  const names = native.map((p) => p.name);
  assert.equal(names[0], "capacitor-swift-pm (Capacitor, Cordova)");
  for (const name of ["@capacitor/app", "@capacitor/push-notifications", "@capgo/capacitor-updater", "@capgo/capacitor-native-biometric", "capacitor-widget-bridge"]) assert.ok(names.includes(name), name);
  assert.ok(native.every((p) => p.version && p.identifier && p.text?.length > 200), "every native package has a version, a licence and its text");
});

test("the file lists the bundle, the native packages, the notices, the OFL and the MPL source", () => {
  const text = licencesText({ bundled: BUNDLED });
  assert.match(text, /^--- react \d+\.\d+\.\d+ \(MIT\) ---$/m);
  assert.match(text, /^--- @capacitor\/core \d/m);
  assert.match(text, /^--- @capgo\/capacitor-updater \d+\.\d+\.\d+ \(MPL-2\.0\) ---$/m);
  assert.match(text, /^--- capacitor-swift-pm \(Capacitor, Cordova\) 8\.\d+\.\d+ \(MIT\), from https:\/\/github\.com\/ionic-team\/capacitor-swift-pm ---$/m);
  assert.match(text, /Permission is hereby granted, free of charge/); // MIT texts in full
  assert.match(text, /^--- @fontsource\/parisienne \d+\.\d+\.\d+ \(OFL-1\.1\) ---$/m, "the web fonts, which vite's list can't see");
  assert.match(text, /^--- workbox-precaching \d/m, "the service worker's packages");
  assert.match(text, /^# Third-party notices$/m);
  assert.match(text, /SIL OPEN FONT LICENSE Version 1\.1/);
  assert.match(text, /6\. Source code of the MPL-2\.0 components/);
  // The Rust core: OpenMLS, RustCrypto and uniffi (MPL-2.0), each with licence text and, for MPL, source.
  assert.match(text, /^--- openmls 0\.9\.2 \(MIT\), from https:\/\/crates\.io\/crates\/openmls\/0\.9\.2 ---$/m);
  assert.match(text, /Copyright \(c\) 2020 OpenMLS Authors/);
  for (const name of ["aes-gcm", "hkdf", "sha2", "ed25519-dalek"]) assert.match(text, new RegExp(`^--- ${name} \\d`, "m"), name);
  assert.match(text, /^--- uniffi_core 0\.33\.0 \(MPL-2\.0\), from https:\/\/crates\.io/m);
  assert.match(text, /^- uniffi 0\.33\.0 \(Rust\): https:\/\/github\.com\/mozilla\/uniffi-rs and https:\/\/crates\.io\/crates\/uniffi\/0\.33\.0$/m);
  assert.match(text, /Mozilla Public License Version 2\.0/);
  for (const name of ["@capgo/capacitor-updater", "@capgo/capacitor-native-biometric"]) {
    assert.match(text, new RegExp(`^- ${name.replace("/", "\\/")} \\d+\\.\\d+\\.\\d+: https://github\\.com/\\S+ and https://www\\.npmjs\\.com/package/${name.replace("/", "\\/")}/v/`, "m"), name);
  }
});

test("writeLicences turns vite's list into licences.txt and removes the list; the check wants React, Capacitor, Capgo and the Rust core", (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ilov3u-licences-"));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const dist = path.join(tmp, "dist");
  fs.mkdirSync(path.join(dist, ".vite"), { recursive: true });
  fs.writeFileSync(path.join(dist, ".vite/licenses.json"), JSON.stringify(BUNDLED));
  assert.equal(writeLicences({ dist }), BUNDLED.length);
  assert.ok(fs.existsSync(path.join(dist, FILE)));
  assert.ok(!fs.existsSync(path.join(dist, ".vite")), "vite's list doesn't ship");
  assert.deepEqual(checkLicences({ base: tmp, dirs: ["dist"] }), []);
  assert.deepEqual(checkLicences({ base: tmp, dirs: ["dist", "dist-app"] }), [`dist-app/${FILE} is missing`]);
  fs.mkdirSync(path.join(tmp, "dist-app"));
  fs.writeFileSync(path.join(tmp, "dist-app", FILE), fs.readFileSync(path.join(dist, FILE), "utf8").replace(/^--- react \d.*$/m, ""));
  assert.deepEqual(checkLicences({ base: tmp, dirs: ["dist", "dist-app"] }), [`dist-app/${FILE} doesn't list React`]);
  assert.throws(() => writeLicences({ dist: path.join(tmp, "nothing") }), /vite build/);
});

test("Credits links the licences file", () => {
  const source = fs.readFileSync(new URL("../src/shared/WorldPrimitives.jsx", import.meta.url), "utf8");
  assert.match(source, /LICENCES_URL = "\/licences\.txt"/);
  assert.match(source, /Open-source licences/);
});
