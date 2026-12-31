// What's still missing, in one warm line (src/shared/missing/words.js).
import assert from "node:assert/strict";
import { left, sentence } from "../src/shared/missing/words.js";
assert.deepEqual(left([false, null, "", { say: "a title" }]), [{ say: "a title" }]);
assert.deepEqual(left(null), []);
assert.equal(sentence([{ say: "your note under it" }]), "just your note under it, and it can go ♡");
assert.equal(sentence([{ say: "a title" }, false, { say: "your words" }], "it’s sealed"), "a title and your words, and it’s sealed ♡");
assert.equal(sentence([{ say: "a" }, { say: "b" }, { say: "c" }], "d"), "a, b and c, and d ♡");
assert.equal(sentence([{ tell: "question 2 isn’t finished yet" }]), "question 2 isn’t finished yet");
assert.equal(sentence([false]), "");
console.log("missing: ok");
