// shared/people.js: the two people of a space, seen from one of them.
import assert from "node:assert/strict";
import { test } from "node:test";
import { SEATS, isSeat, makePeople, otherSeat, relativeTo } from "../shared/people.js";

const ME = "11111111-1111-4111-8111-111111111111";
const THEM = "22222222-2222-4222-8222-222222222222";
const STRANGER = "33333333-3333-4333-8333-333333333333";

test("Seats are a and b, and each one's other is the other", () => {
  assert.deepEqual(SEATS, ["a", "b"]);
  assert.equal(otherSeat("a"), "b");
  assert.equal(otherSeat("b"), "a");
  for (const bad of [undefined, null, "", "c", "partnerA", 0]) {
    assert.equal(otherSeat(bad), null);
    assert.equal(isSeat(bad), false);
  }
});

test("me and partner are the caller and the other person", () => {
  const people = makePeople({ me: { id: ME, seat: "b" }, partner: { id: THEM, seat: "a" } });
  assert.equal(people.me.id, ME);
  assert.equal(people.partner.id, THEM);
  assert.equal(people.isMe(ME), true);
  assert.equal(people.isMe(THEM), false);
  assert.equal(people.isMe(undefined), false);
  assert.equal(people.seatOf(ME), "b");
  assert.equal(people.seatOf(THEM), "a");
  assert.equal(people.seatOf(STRANGER), null);
  assert.equal(people.whose(ME), "me");
  assert.equal(people.whose(THEM), "partner");
  assert.equal(people.whose(STRANGER), null);
  assert.equal(people.idOfSeat("a"), THEM);
  assert.equal(people.idOfSeat("b"), ME);
  assert.equal(people.idOfSeat("c"), null);
  assert.equal(people.otherOf(ME), THEM);
  assert.equal(people.otherOf(THEM), ME);
  assert.equal(people.otherOf(STRANGER), null);
  assert.ok(Object.isFrozen(people) && Object.isFrozen(people.me));
});

test("The same space seen from the other side swaps me and partner, never the seats", () => {
  const mine = makePeople({ me: { id: ME, seat: "a" }, partner: { id: THEM, seat: "b" } });
  const theirs = makePeople({ me: { id: THEM, seat: "b" }, partner: { id: ME, seat: "a" } });
  assert.equal(mine.whose(ME), "me");
  assert.equal(theirs.whose(ME), "partner");
  assert.equal(mine.seatOf(ME), theirs.seatOf(ME));
  assert.deepEqual(relativeTo(mine, { [ME]: 1, [THEM]: 2 }), { me: 1, partner: 2 });
  assert.deepEqual(relativeTo(theirs, { [ME]: 1, [THEM]: 2 }), { me: 2, partner: 1 });
});

test("Before anyone joins there's no partner, and signed out there are no people", () => {
  const alone = makePeople({ me: { id: ME, seat: "a" } });
  assert.equal(alone.partner, null);
  assert.equal(alone.otherOf(ME), null);
  assert.equal(alone.idOfSeat("b"), null);
  assert.equal(alone.whose(THEM), null);
  assert.deepEqual(relativeTo(alone, { [ME]: 1 }), { me: 1, partner: null });
  assert.equal(makePeople(), null);
  assert.equal(makePeople({ me: { id: ME } }), null);
  assert.equal(makePeople({ me: { id: "", seat: "a" } }), null);
});

test("Two people never share an id or a seat", () => {
  assert.throws(() => makePeople({ me: { id: ME, seat: "a" }, partner: { id: ME, seat: "b" } }));
  assert.throws(() => makePeople({ me: { id: ME, seat: "a" }, partner: { id: THEM, seat: "a" } }));
});
