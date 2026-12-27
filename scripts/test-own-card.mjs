// Request 559: one's own card comes back on a phone that lost it, and a poorer one never replaces it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { CARD_SENT, cardIn, cardIsWhole, keepCard, knowsCard, safetySettled, takeSealedCard } from "../src/lib/ownCard.js";
import { cleanLast, lastAfterSignIn, lastFromAccount, readStored, storedShape } from "../src/lib/keptSession.js";

const phone = () => {
  const kept = new Map();
  return { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
};
const SEALED = { name: "Bun", picture: "data:image/jpeg;base64,AA", signature: "b.", birthday: "03-04", critter: "bunny", line: "hello" };

test("an empty phone takes the sealed card back, already sent", () => {
  const store = phone();
  assert.equal(knowsCard(store), false);
  assert.deepEqual(takeSealedCard(store, SEALED), SEALED);
  assert.deepEqual(cardIn(store), SEALED);
  assert.equal(store.getItem(CARD_SENT), "1");
  assert.equal(knowsCard(store), true);
});

test("a new critter on an empty phone keeps the name and the picture", () => {
  const store = phone();
  keepCard(store, { unnamed: true, picture: null, critter: "fox" }); // what CritterSheet saves there
  assert.equal(knowsCard(store), false, "not the whole card yet");
  assert.deepEqual(takeSealedCard(store, SEALED), { ...SEALED, critter: "fox" });
  assert.equal(store.getItem(CARD_SENT), null, "the change still goes to them");
});

test("a nameless card an earlier build left gets its name and picture back, its own choices on top", () => {
  const store = phone();
  store.setItem("card", JSON.stringify({ unnamed: true, picture: null, stance: "sit" }));
  store.setItem(CARD_SENT, "1");
  assert.equal(knowsCard(store), false);
  assert.deepEqual(takeSealedCard(store, SEALED), { ...SEALED, stance: "sit" });
});

test("taking something away on purpose still works, before and after the card is read", () => {
  const store = phone();
  keepCard(store, { unnamed: true, picture: "data:image/jpeg;base64,BB" });
  keepCard(store, { unnamed: true, picture: null });
  assert.equal(takeSealedCard(store, SEALED).picture, null, "chosen, then removed");
  const known = phone();
  takeSealedCard(known, SEALED);
  const { signature: _gone, ...without } = SEALED;
  keepCard(known, { ...without, picture: null });
  assert.equal(knowsCard(known), true, "nothing is laid over a card this phone knows");
  assert.deepEqual(cardIn(known), { ...without, picture: null });
});

test("a phone that has its card (every build before this) is left alone; a first card is whole once sent", () => {
  const store = phone();
  store.setItem("card", JSON.stringify(SEALED));
  assert.equal(knowsCard(store), true);
  const first = phone();
  keepCard(first, { name: "Mochi", picture: null });
  assert.equal(knowsCard(first), false);
  cardIsWhole(first);
  assert.equal(knowsCard(first), true);
});

test("every way a card is sent goes through the sealed one first", () => {
  const account = readFileSync(new URL("../src/lib/account.js", import.meta.url), "utf8");
  const share = account.slice(account.indexOf("export async function shareCardInSpace"), account.indexOf("export async function bringCardBack"));
  assert.ok(share.indexOf("await bringCardBack()") > 0 && share.indexOf("await bringCardBack()") < share.indexOf('core().send("profile"'));
  const gate = readFileSync(new URL("../src/world/onboarding/AccountGate.jsx", import.meta.url), "utf8");
  assert.ok(gate.indexOf("await bringCardBack()") < gate.indexOf("await shareCardInSpace()"));
});

test("the safety code isn't asked again when nobody's key changed, and is when one did or nobody can tell", () => {
  const joined = { joined: true, safetyChanged: false, restoring: false, verified: false };
  assert.equal(safetySettled({ status: joined, code: "123", remembered: "123" }), true);
  assert.equal(safetySettled({ status: joined, code: "124", remembered: "123" }), false);
  assert.equal(safetySettled({ status: joined, code: "123", remembered: null }), false);
  assert.equal(safetySettled({ status: joined, code: null, remembered: null }), false);
  assert.equal(safetySettled({ status: { ...joined, verified: true }, code: "123", remembered: null }), true, "the vault's checked pin matched");
  assert.equal(safetySettled({ status: { ...joined, safetyChanged: true }, code: "123", remembered: "123" }), false);
  assert.equal(safetySettled({ status: { ...joined, joined: false }, code: "123", remembered: "123" }), false);
});

test("how they last signed in: kept beside the session, through an erase, for one person", () => {
  const last = lastAfterSignIn(null, { method: "passkey", userId: "u1", passkey: "abcdefgh_-1" });
  assert.deepEqual(last, { method: "passkey", userId: "u1", passkey: "abcdefgh_-1" });
  assert.deepEqual(storedShape(null, null, last), { accessToken: "", last }, "erased: only this stays");
  assert.deepEqual(readStored(storedShape(null, null, last)), { tokens: null, kept: null, last });
  const session = { accessToken: "a", refreshToken: "r", deviceId: "d", userId: "u1", accessExpiresAt: null };
  assert.deepEqual(readStored(storedShape(session, null, last)), { tokens: session, kept: null, last });
  const withCode = { ...last, safety: "123" };
  assert.equal(lastAfterSignIn(withCode, { method: "apple", userId: "u1" }).safety, "123");
  assert.equal(lastAfterSignIn(withCode, { method: "apple", userId: "u2" }).safety, undefined, "somebody else's never carries over");
  assert.equal(cleanLast({ method: "password", userId: "u1" }), null);
  // A phone that was signed in already learns it from the account, when there's one way in.
  assert.deepEqual(lastFromAccount(null, "u1", { apple: false, passkeys: 1, passkey: "abcdefgh_-1" }), last);
  assert.deepEqual(lastFromAccount(null, "u1", { apple: true, passkeys: 0 }), { method: "apple", userId: "u1" });
  assert.equal(lastFromAccount(null, "u1", { apple: true, passkeys: 1, passkey: "abcdefgh_-1" }), null, "two ways: not known which");
  assert.equal(lastFromAccount(last, "u1", { apple: true, passkeys: 0 }), null, "what they really did stays");
});
