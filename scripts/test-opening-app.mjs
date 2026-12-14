// lists/123: what the simulator run of the new opening found, held in place. The app lock's Face ID
// prompt leaves the app switcher's cover down (the opening holds under it and shows through, then
// lifts onto the app); a slow start leaves the opening onto the stand-in with the page loader in it,
// not a blank page.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("the app lock asks over its own locked screen; only it does", () => {
  assert.match(read("src/shared/AppLock.jsx"), /confirmItsYou\("Unlock ilov3u", \{ overLock: true \}\)/);
  assert.match(read("src/shared/AppLock.jsx"), /const release = holdOpening\("face id"\);/);
  assert.match(read("src/lib/auth.js"), /export async function confirmItsYou\(reason, \{ overLock = false \} = \{\}\)/);
  assert.match(read("src/lib/auth.js"), /auth\(\)\.confirmItsYou\(\{ reason, overLock \}\)/);
  // Leaving a space asks the plain way: the cover still goes up under that prompt.
  assert.match(read("src/world/me/AccountScreens.jsx"), /confirmItsYou\("Confirm it’s you to leave the space"\)/);
});

test("natively: the flag is up only while that prompt is, and the cover waits for it", () => {
  const auth = read("ios/App/App/AuthPlugin.swift");
  assert.match(auth, /let overLock = call\.getBool\("overLock"\) \?\? false/);
  const up = auth.indexOf("Self.promptsOverLock.withLock { $0 += 1 }");
  const ask = auth.indexOf("context.evaluatePolicy(.deviceOwnerAuthentication");
  const down = auth.indexOf("Self.promptsOverLock.withLock { $0 = max(0, $0 - 1) }");
  assert.ok(up !== -1 && up < ask && ask < down, "counted before the prompt, uncounted in its answer");
  // Counted, not a flag: a second ask (it cancels the first) keeps the pass while it's up.
  assert.match(auth, /static var promptOverLock: Bool \{ promptsOverLock\.withLock \{ \$0 > 0 \} \}/);
  const chat = read("ios/App/App/ChatPlugin.swift");
  const resign = chat.slice(chat.indexOf("@objc private func willResignActive()"));
  assert.match(resign.split("\n").slice(0, 4).join("\n"), /guard !AuthPlugin\.promptOverLock else \{ return \}/);
});

test("a slow start: the stand-in holds the page loader, and the opening still doesn't count it as a screen", () => {
  assert.match(read("src/shared/opening/AppEntry.jsx"), /<div className="app-signin app-signin--blank">\s*<PageLoader \/>\s*<\/div>/);
  assert.match(read("src/shared/opening/index.js"), /\.app-signin:not\(\.app-signin--blank\)/);
  assert.match(read("src/shared/opening/index.js"), /:scope > \.page-loader/);
});
