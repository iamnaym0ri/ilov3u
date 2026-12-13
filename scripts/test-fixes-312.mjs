// Build 5 (lists/98 with the shrine's latent bug 8): a chat photo already in WebKit's memory loaded
// before the tile's reset effect ran, and the reset left it hidden behind its placeholder. The tile
// now keeps which address loaded or failed, and its img's ref catches one complete before onLoad.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("a chat tile keeps which address loaded, never a flag reset after mount", async () => {
  const media = await read("src/world/chat/media.jsx");
  const hooks = media.slice(media.indexOf("function useLoaded("), media.indexOf("function Progress("));
  assert.doesNotMatch(hooks, /useEffect\(\(\) => set(Loaded|Failed)\(false\)/, "no reset after mount");
  assert.match(hooks, /const \[loadedSrc, setLoadedSrc\] = useState\(null\);/);
  assert.match(hooks, /return \[Boolean\(src\) && loadedSrc === src, onLoad, seen\];/);
  assert.match(hooks, /if \(img\?\.complete && img\.naturalWidth > 0\) setLoadedSrc\(src\);/, "a picture complete before onLoad");
  assert.match(hooks, /const \[failedSrc, setFailedSrc\] = useState\(null\);/);
  assert.match(hooks, /return \[Boolean\(src\) && failedSrc === src, onFailed\];/);
  // The tile uses both: the img's ref, and the same onLoad / onError as before.
  assert.match(media, /const \[loaded, onLoad, seen\] = useLoaded\(shown\);/);
  assert.match(media, /<img ref=\{seen\} className="tile__img" src=\{shown\}[^>]*onLoad=\{onLoad\} onError=\{\(\) => \(onFailed\(\), onLoad\(\)\)\}/);
});

test("the hooks' logic: a new address starts unloaded, the loaded one stays loaded", () => {
  // The same comparison the hooks make, on the states a tile goes through.
  const loaded = (src, loadedSrc) => Boolean(src) && loadedSrc === src;
  assert.equal(loaded(null, null), false, "no address yet");
  assert.equal(loaded("ilov3u-media://a", null), false, "waiting");
  assert.equal(loaded("ilov3u-media://a", "ilov3u-media://a"), true, "loaded, even when it loaded before any effect");
  assert.equal(loaded("ilov3u-media://b", "ilov3u-media://a"), false, "a new picture waits for its own load");
  assert.equal(loaded(null, "ilov3u-media://a"), false);
});
