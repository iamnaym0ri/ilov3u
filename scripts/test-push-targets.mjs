// With the iPhone app installed, a person's notifications come through the app only: the old Home
// Screen web app on their iPhone stays quiet (server/push/webpush.js webTargets), so nothing arrives
// twice. Their other browsers still hear.
import "./test-support/test-env.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { webTargets } from "../server/push/webpush.js";
import { PEOPLE } from "./test-support/db.mjs";

const A = PEOPLE.partnerA;
const B = PEOPLE.partnerB;

const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.1 Mobile/15E148 Safari/604.1";
const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15";
const subs = [
  { id: 1, userId: A, userAgent: iphone },
  { id: 2, userId: A, userAgent: mac },
  { id: 3, userId: B, userAgent: iphone },
  { id: 4, userId: A, userAgent: null },
];

test("Partner A's iPhone's web copy goes quiet once partner A has the app; partner A's laptop still hears", () => {
  assert.deepEqual(webTargets(subs, new Set([A])).map((s) => s.id), [2, 3, 4]);
});

test("Before the app is on a phone, every web subscription still hears", () => {
  assert.deepEqual(webTargets(subs, new Set()).map((s) => s.id), [1, 2, 3, 4]);
});

test("Each person is judged by their own app: Partner B's app doesn't quiet partner A's", () => {
  assert.deepEqual(webTargets(subs, new Set([B])).map((s) => s.id), [1, 2, 4]);
});
