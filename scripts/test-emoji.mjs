// Request 409: couple-made emoji. The name rule, the limit at its edge, a gone one reading as
// `:name:`, the message and reaction formats, typing `:na`, and a report taking their pictures.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  EMOJI_FREE,
  EMOJI_PLUS,
  bigEmoji,
  cleanEmojiMap,
  completeEmoji,
  emojiAllowed,
  emojiLimit,
  emojiMapFor,
  emojiName,
  emojiParts,
  emojiReaction,
  foldEmoji,
  goneOwnEmoji,
  nameProblem,
  reactionEmojiId,
  suggestEmoji,
  typedQuery,
} from "../shared/emoji.js";
import { LIMITS_ON, emojiAllowed as fromLimits } from "../shared/limits.js";
import { itemOfMessage, messageOf, reactionsByParent } from "../src/lib/chatItems.js";
import { withTheirEmoji } from "../src/lib/reportItems.js";

const A = "1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed";
const B = "6ec0bd7f-11c0-43da-975e-2a8ad9ebae0b";
const media = (id, name, extra = {}) => ({ id, kind: "media", state: "open", mine: true, createdAt: 10, updatedAt: 10, body: { for: "emoji", name }, ...extra });
const comment = (parent, body, at, extra = {}) => ({ id: `c-${at}`, kind: "comment", state: "open", mine: false, createdAt: at, body: { parent, text: "✧", ...body }, ...extra });

test("the name: 2 to 20 of a-z, 0-9 and _, made from what was typed, and one of its kind in the space", () => {
  assert.equal(emojiName("  Nap Time! "), "nap_time");
  assert.equal(emojiName("Café-Crème"), "cafe_creme");
  assert.equal(emojiName("x".repeat(30)).length, 20);
  assert.equal(nameProblem("a"), "a name needs 2 letters at least");
  assert.equal(nameProblem("ab"), null);
  assert.equal(nameProblem("a".repeat(20)), null);
  assert.equal(nameProblem("a".repeat(21)), "20 letters at most");
  assert.equal(nameProblem("Nap"), "letters, numbers and _ only");
  assert.equal(nameProblem("na-p"), "letters, numbers and _ only");
  assert.equal(nameProblem("nap", ["nap", "hug"]), "you two already have one called that");
});

test("the limit at its edge: 6 free and 50 with plus while the limits are on; 50 for everyone while off", () => {
  assert.equal(LIMITS_ON, false, "off in this build");
  assert.equal(fromLimits, emojiAllowed, "the limits module has it");
  assert.equal([EMOJI_FREE, EMOJI_PLUS].join(), "6,50");
  assert.equal(emojiAllowed(5, { on: true }), true);
  assert.equal(emojiAllowed(6, { on: true }), false);
  assert.equal(emojiAllowed(49, { on: true, paid: true }), true);
  assert.equal(emojiAllowed(50, { on: true, paid: true }), false);
  assert.equal(emojiAllowed(6, { on: false }), true);
  assert.equal(emojiAllowed(49, { on: false }), true);
  assert.equal(emojiAllowed(50, { on: false }), false);
  assert.equal(emojiLimit({ on: false }), 50);
});

test("the space's emoji: the newest change wins, the author's edit or either's comment; gone ones drop out", () => {
  const items = [media(A, "nap"), media(B, "hug", { mine: false, createdAt: 12, updatedAt: 12 }), comment(A, { emoji: "rename", name: "nappy" }, 20), comment(B, { emoji: "gone" }, 30, { mine: true })];
  assert.deepEqual(foldEmoji(items).map((e) => [e.id, e.name]), [[A, "nappy"]]);
  // An older comment than the author's own edit doesn't undo it.
  assert.deepEqual(foldEmoji([media(A, "sleepy", { updatedAt: 40 }), comment(A, { emoji: "rename", name: "nappy" }, 20)]).map((e) => e.name), ["sleepy"]);
  // A gone one of mine is deleted for real; the partner's stays theirs to delete.
  assert.deepEqual(goneOwnEmoji([media(A, "nap"), comment(A, { emoji: "gone" }, 20)]), [A]);
  assert.deepEqual(goneOwnEmoji([media(B, "hug", { mine: false }), comment(B, { emoji: "gone" }, 20, { mine: true })]), []);
  // Not an emoji: a letter's photo, a bad name, a hidden item.
  assert.equal(foldEmoji([{ ...media(A, "nap"), body: { for: "letter" } }, media(B, "No Way"), { ...media(A, "nap"), state: "deleted" }]).length, 0);
});

test("a message keeps `:name:` in its words and names the emoji it means beside them", () => {
  const ours = [{ id: A, name: "nap" }, { id: B, name: "hug" }];
  const map = emojiMapFor("sleepy :nap: then :hug: and :nope:", ours);
  assert.deepEqual(map, { nap: A, hug: B });
  const sent = itemOfMessage({ clientId: "c1", kind: "text", body: "sleepy :nap:", emoji: map });
  assert.equal(sent.body.text, "sleepy :nap:", "the words, as a notification or an old phone reads them");
  assert.deepEqual(sent.body.emoji, { nap: A, hug: B });
  const back = messageOf({ id: "m1", kind: "chat", state: "open", mine: false, createdAt: 1, version: 1, body: { ...sent.body, emoji: { ...sent.body.emoji, BAD: A, x: "not-an-id" } } }, { me: "u1", partner: "u2" });
  assert.deepEqual(back.emoji, { nap: A, hug: B }, "only well-made entries are read");
  assert.equal(cleanEmojiMap("nope"), null);
  assert.equal(itemOfMessage({ clientId: "c2", kind: "text", body: "plain" }).body.emoji, undefined);
});

test("in the bubble: the picture where the space has it, `:name:` where it's gone or not here yet", () => {
  const known = new Map([[A, { name: "nap" }]]);
  assert.deepEqual(emojiParts("so :nap: and :hug:", { nap: A, hug: B }, known), ["so ", { id: A, name: "nap" }, " and :hug:"]);
  assert.deepEqual(emojiParts("so :nap:", { nap: A }, new Map()), ["so :nap:"], "a deleted one reads as its name");
  assert.deepEqual(emojiParts(":nap:", null, known), [":nap:"], "words that only look like one");
  assert.equal(bigEmoji(emojiParts(":nap: :nap:", { nap: A }, known)), true);
  assert.equal(bigEmoji(emojiParts(":nap: :nap: :nap: :nap:", { nap: A }, known)), false, "four is a sentence");
  assert.equal(bigEmoji(emojiParts("hi :nap:", { nap: A }, known)), false);
});

test("a reaction: the mark and the id in private-use characters, which the core takes as one emoji", () => {
  const reaction = emojiReaction(A);
  const points = [...reaction];
  assert.equal(points.length, 10);
  // The core's own rule (items.rs check_reaction): not empty, 16 characters at most, no ASCII letters or digits.
  assert(points.length <= 16 && reaction.trim() === reaction && !/[A-Za-z0-9]/.test(reaction));
  assert.equal(reactionEmojiId(reaction), A);
  assert.equal(reactionEmojiId(emojiReaction(B)), B);
  for (const other of ["😭", "heart", "✧", "", "✧abc"]) assert.equal(reactionEmojiId(other), null, other);
  const shown = reactionsByParent([{ kind: "reaction", state: "open", mine: true, body: { parent: "m1", reaction } }], { me: "u1", partner: "u2" });
  assert.equal(reactionEmojiId(shown.get("m1").u1), A, "kept whole, not cut at 16 UTF-16 units");
});

test("typing `:na` offers the matches; picking one finishes the word", () => {
  const ours = [{ id: A, name: "nap" }, { id: B, name: "banana" }, { id: "x", name: "hug" }];
  assert.equal(typedQuery("so :n"), null, "two letters first");
  assert.deepEqual(typedQuery("so :na"), { query: "na", start: 3 });
  assert.equal(typedQuery("time:na"), null, "only at the start of a word");
  assert.deepEqual(suggestEmoji("na", ours).map((e) => e.name), ["nap", "banana"]);
  assert.equal(completeEmoji("so :na", 3, "nap"), "so :nap: ");
});

test("a report takes the pictures of the emoji its messages use", () => {
  const items = [{ id: "m1", body: { text: ":nap:", emoji: { nap: A } } }, { id: "m2", body: { text: "hi" } }];
  assert.deepEqual(withTheirEmoji(["m1", "m2"], items), ["m1", "m2", A]);
});
