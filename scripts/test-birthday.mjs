import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { birthdayInfo, birthdayOf, birthdayWords, birthdaysFromItems, cleanBirthday, nextBirthday } from "../shared/birthday.js";

// Phase 5d (the phase 5 QC's F2): a birthday is a field of its person's sealed profile item ("MM-DD",
// no year), and the phones greet it in their own day. The server holds none (test-days-server,
// test-no-plain-names); here, the words come from the profile items.

const profile = (mine, birthday, updatedAt = 1, extra = {}) => ({ kind: "profile", mine, state: "open", updatedAt, body: { name: mine ? "me" : "them", ...(birthday === undefined ? {} : { birthday }) }, ...extra });

test("A birthday is a month and a day of a real date, and nothing else", () => {
  assert.equal(cleanBirthday("11-23"), "11-23");
  assert.equal(cleanBirthday("02-29"), "02-29");
  for (const bad of ["02-30", "04-31", "13-01", "00-10", "1990-11-23", "11/23", "", null, 1123, { m: 11 }]) assert.equal(cleanBirthday(bad), null, String(bad));
  assert.equal(birthdayOf(3, 7), "03-07");
  assert.equal(birthdayOf(2, 31), null);
});

test("Today counts, the next one is found across a new year, and 29 February falls on the 28th in other years", () => {
  assert.equal(nextBirthday("12-10", "2026-12-10"), "2026-12-10");
  assert.equal(nextBirthday("12-09", "2026-12-10"), "2027-12-09");
  assert.equal(nextBirthday("02-29", "2027-01-01"), "2027-02-28");
  assert.equal(nextBirthday("02-29", "2028-01-01"), "2028-02-29");
  assert.deepEqual(birthdayInfo("2026-12-10", "12-10"), { isBirthday: true, daysUntil: 0 });
  assert.deepEqual(birthdayInfo("2026-12-10", "12-11"), { isBirthday: false, daysUntil: 1 });
  assert.deepEqual(birthdayInfo("2026-12-10", null), { isBirthday: false, daysUntil: null });
});

test("The birthday greeting comes from the profile item: this person's own, and their partner's", () => {
  const day = "2026-12-10";
  // Each person's latest open profile item wins; a closed or older one doesn't count.
  const items = [profile(true, "01-01", 1), profile(true, "12-10", 5), profile(false, "12-12", 3), profile(false, "06-01", 9, { state: "deleted" }), { kind: "mood", mine: true, state: "open", body: { birthday: "12-10" } }];
  assert.deepEqual(birthdaysFromItems(items), { mine: "12-10", theirs: "12-12" });
  const today = birthdayWords(day, birthdaysFromItems(items));
  assert.equal(today.greeting, "happy birthday, lovely ♡");
  assert.equal(today.line, "it’s your birthday today ♡");
  // Their birthday, two days on; no greeting for this person.
  const theirs = birthdayWords(day, birthdaysFromItems([profile(true, undefined), profile(false, "12-12")]));
  assert.equal(theirs.greeting, null);
  assert.equal(theirs.line, "2 days till their birthday ♡");
  assert.equal(birthdayWords(day, { theirs: "12-10" }).line, "it’s their birthday today ♡");
  assert.equal(birthdayWords(day, { mine: "12-11" }).line, "your birthday is tomorrow ♡");
  // No profile item with a birthday: no words at all (and none from anything the server sent).
  assert.deepEqual(birthdayWords(day, birthdaysFromItems([profile(true), profile(false)])), { greeting: null, line: null, mine: { isBirthday: false, daysUntil: null }, theirs: { isBirthday: false, daysUntil: null } });
  assert.equal(birthdayWords(day, { mine: "03-01" }).line, null, "months away: nothing yet");
});

test("The phone reads birthdays from the core's profile items, the card saves one, and nothing asks the server", async () => {
  const hook = await readFile(new URL("../src/lib/birthday.js", import.meta.url), "utf8");
  assert.match(hook, /core\(\)\.items\(\{ kinds: \[PROFILE\] \}\)/);
  assert.doesNotMatch(hook, /\bapi\(/, "no server call");
  // us-profile v2: this person's half saves it on their card; their half shows "birthday in N days".
  const half = await readFile(new URL("../src/world/me/us/HalfSheet.jsx", import.meta.url), "utf8");
  assert.match(half, /birthday: fields\.month && fields\.day \? birthdayOf\(fields\.month, fields\.day\) : null/);
  const theirs = await readFile(new URL("../src/world/me/us/PartnerSheet.jsx", import.meta.url), "utf8");
  assert.match(theirs, /birthdayInfo\(phoneDay\(\), partner\.birthday\)/);
  for (const text of [half, theirs]) assert.doesNotMatch(text, /\bapi\(|displayName|avatarUrl/, "nothing from the server");
  const companion = await readFile(new URL("../src/world/companions/CompanionHost.jsx", import.meta.url), "utf8");
  assert.match(companion, /birthday=\{birthday\.mine\.isBirthday\}/);
  const account = await readFile(new URL("../src/lib/account.js", import.meta.url), "utf8");
  assert.match(account, /\.\.\.\(day \? \{ birthday: day \} : \{\}\)/, "saveCard keeps it on the card the profile item carries");
  assert.match(account, /const birthday = cleanBirthday\(body\.birthday\)[\s\S]*const card = cardOfBody\(latest\.body\);/, "the partner's comes from their profile item");
});
