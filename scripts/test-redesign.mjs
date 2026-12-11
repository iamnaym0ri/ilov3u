import assert from "node:assert/strict";
import { test } from "node:test";
// The source app's redesign tests, kept part: the media validators. Since phase 4b every file a
// feature keeps is a sealed media item, named `media:<item id>` (server/lib/mediaRefs.js); no URL,
// plain upload path or outside link gets through.
process.env.ILOV3U_ENV = "test";
const { isMediaRef, itemOfRef, refsIn } = await import("../server/lib/mediaRefs.js");
await test("Media validators accept only a sealed item's reference", () => {
  const item = "5eed0000-0000-4000-8000-000000000000";
  assert(isMediaRef(`media:${item}`));
  assert.equal(itemOfRef(`media:${item}`), item);
  for (const url of [
    "https://anything.public.blob.vercel-storage.com/private.png",
    "https://example.com/a.png",
    `/api/uploads/media?path=spaces%2F${item}%2Fart%2F123-test.png`,
    "/api/uploads/media?path=..%2Fsecret",
    "/api/uploads/file/art-0123456789abcdef.png",
    `media:spaces/${item}/art/x.png`,
    `media:${item}/../secret`,
    `media:${item.toUpperCase()}`,
    ` media:${item}`,
    `media:${item}\n`,
    "media:",
    null,
    42,
  ]) {
    assert(!isMediaRef(url), String(url));
    assert.equal(itemOfRef(url), null);
  }
  assert.deepEqual(refsIn({ a: [`media:${item}`, `media:${item}`], b: "text" }), [`media:${item}`]);
});
