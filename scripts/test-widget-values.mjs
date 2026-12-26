// Phase 4b: "together since" and "next meeting" as the Widgets screen writes them (sealed items the
// Con widget reads on each phone; src/world/me/widgetValues.js). Pure, no core, no server. The
// core's side (the newest setAt wins on both phones; cleared is gone) is in core/…/tests/e2e.rs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { clearedBody, daysTogether, daysUntil, localInput, meetingBody, ownItem, togetherBody } from "../src/world/me/widgetValues.js";

const NOW = Date.parse("2026-12-09T12:00:00Z");

test("together since: a day, stamped with when it was set; anything else is refused", () => {
  assert.deepEqual(togetherBody("2024-02-14", { now: NOW }), { since: "2024-02-14", setAt: NOW / 1000 });
  for (const bad of ["", null, "14/02/2024", "2024-2-14", "2024-02-14T00:00"]) assert.equal(togetherBody(bad, { now: NOW }), null, String(bad));
  assert.deepEqual(clearedBody({ now: NOW }), { cleared: true, setAt: NOW / 1000 });
});

test("the next meeting: an instant with its zone and an optional place", () => {
  const body = meetingBody("2027-01-10T18:00", { place: "  the station  ", zone: "Europe/Lisbon", now: NOW });
  assert.equal(body.at, new Date("2027-01-10T18:00").toISOString(), "read in this phone's own zone");
  assert.deepEqual({ ...body, at: undefined }, { at: undefined, zone: "Europe/Lisbon", place: "the station", setAt: NOW / 1000 });
  assert.equal(meetingBody("2027-01-10T18:00", { now: NOW, zone: "UTC" }).place, undefined, "no empty place");
  assert.equal(meetingBody("", { now: NOW }), null);
  assert.equal(meetingBody("not a time", { now: NOW }), null);
  assert.equal(localInput(body.at), "2027-01-10T18:00", "and back into the editor");
  assert.equal(localInput(null), "");
});

test("the days: together counts up from its day, a meeting counts down to its day", () => {
  const local = (y, m, d, h = 12) => new Date(y, m - 1, d, h).getTime();
  assert.equal(daysTogether("2026-12-08", { now: local(2026, 12, 9) }), 2);
  assert.equal(daysTogether("2026-12-09", { now: local(2026, 12, 9) }), 1, "the first day is day 1");
  assert.equal(daysTogether("2026-12-10", { now: local(2026, 12, 9) }), null, "not yet");
  assert.equal(daysTogether(undefined), null);
  assert.equal(daysUntil(new Date(local(2026, 12, 12, 9)).toISOString(), { now: local(2026, 12, 9) }), 3);
  assert.equal(daysUntil(new Date(local(2026, 12, 9, 18)).toISOString(), { now: local(2026, 12, 9) }), 0, "today");
  assert.equal(daysUntil(new Date(local(2026, 12, 9, 8)).toISOString(), { now: local(2026, 12, 9) }), null, "past");
});

test("each person edits their own item rather than adding another", () => {
  const items = [
    { id: "a", kind: "meeting", mine: false, state: "open" },
    { id: "b", kind: "meeting", mine: true, state: "deleted" },
    { id: "c", kind: "meeting", mine: true, state: "open" },
    { id: "d", kind: "together", mine: true, state: "open" },
  ];
  assert.equal(ownItem(items, "meeting").id, "c");
  assert.equal(ownItem(items, "together").id, "d");
  assert.equal(ownItem([items[0]], "meeting"), null, "the partner's is theirs");
});
