// The Us tab's feelings and battery (us-profile v2): the 16 feelings and their tokens, the 9 levels,
// the note lines, the comfort signals, and how they ride in the day's sealed `mood` item.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BATTERY,
  COMFORT,
  OLD_FEELING,
  US_FEELINGS,
  batteryLine,
  batteryOf,
  batterySays,
  comfortFor,
  noteBody,
  noteLine,
  plainWords,
  todayOf,
  usFeeling,
} from "../shared/feelings.js";
import { FEELINGS } from "../shared/moods.js";
import { checkinBodies, describeCheckin, todayBody } from "../shared/checkin.js";
import { tapByKey } from "../shared/taps.js";

const palette = readFileSync(new URL("../src/styles/palette.css", import.meta.url), "utf8");

test("sixteen feelings in the spec's order and groups, each with its whole colour family", () => {
  assert.deepEqual(
    US_FEELINGS.map((f) => f.key),
    ["happy", "loved", "excited", "silly", "cosy", "peaceful", "sleepy", "busy", "meh", "missing_you", "lonely", "sad", "stressed", "anxious", "grumpy", "sick"],
  );
  assert.deepEqual(US_FEELINGS.map((f) => f.group).join(" "), "bright bright bright bright bright bright neutral neutral neutral care care care care care care care");
  for (const { key } of US_FEELINGS)
    for (const part of ["", "-ink", "-ring", "-face", "-line", "-glow"]) assert.ok(palette.includes(`--feel-${key}${part}:`), `--feel-${key}${part}`);
  assert.equal(usFeeling("missing_you").label, "missing you");
});

test("the corner's older feelings still show a face here", () => {
  for (const { key } of FEELINGS) assert.ok(usFeeling(key), key);
  assert.equal(usFeeling("content").key, "peaceful");
  assert.equal(usFeeling("angry").key, "grumpy");
  assert.equal(usFeeling("overwhelmed").key, "stressed");
  assert.equal(usFeeling("playful").key, "silly");
  assert.equal(Object.keys(OLD_FEELING).length, 4);
  assert.equal(usFeeling("constructor"), null);
  assert.equal(usFeeling("__proto__"), null);
});

test("nine battery levels, their bands, and words without emoticons for VoiceOver", () => {
  assert.equal(BATTERY.length, 9);
  assert.deepEqual(BATTERY.map((b) => b.band).join(""), "lowlowlowmidmidmidhighhighhigh");
  assert.equal(BATTERY[8].word, "fully charged ☆");
  assert.equal(BATTERY[3].line, "soft company only ・゜");
  assert.equal(batterySays(3), "social battery 3 of 8, a little low");
  assert.equal(batterySays(6), "social battery 6 of 8, chatty");
  assert.equal(batterySays(0), "social battery 0 of 8, 0% hiding");
  assert.equal(plainWords("up for plans (˶ᵔ ᵕ ᵔ˶)"), "up for plans");
  assert.equal(plainWords("chatty ♡ · come say hi"), "chatty · come say hi");
  for (const row of BATTERY) assert.doesNotMatch(plainWords(row.title + " " + row.line), /[♡☆✧・゜()]/u);
});

test("feeling lines follow the sender's battery band (mid with none), battery lines one per level", () => {
  assert.equal(noteLine("happy", 7, "bun"), "bun is super happy right now and talkative ✧");
  assert.equal(noteLine("happy", 4, "bun"), "bun is happy today (˶ᵔ ᵕ ᵔ˶)");
  assert.equal(noteLine("happy", null, "bun"), "bun is happy today (˶ᵔ ᵕ ᵔ˶)");
  assert.equal(noteLine("sad", 4, "bun"), "bun is feeling a bit down");
  assert.equal(noteLine("grumpy", 1, "bun"), "bun is grumpy. approach with snacks");
  assert.equal(noteLine("angry", 1, "bun"), "bun is grumpy. approach with snacks", "an older key reads as its new one");
  assert.equal(noteLine("nope", 1, "bun"), null);
  assert.equal(batteryLine(6, "bun"), "bun is feeling chatty. come say hi ♡");
  assert.equal(batteryLine(8, "bun"), "bun is fully charged. talk their ear off ☆");
  assert.equal(batteryLine(8, "bun", { their: "her" }), "bun is fully charged. talk her ear off ☆");
  assert.equal(batteryLine(9, "bun"), null);
  for (const { key } of US_FEELINGS)
    for (const level of [0, 4, 8]) {
      const line = noteLine(key, level, "{n}");
      assert.ok(line.startsWith("{n} is ") || line.startsWith("{n}'s "), line);
      assert.doesNotMatch(line, /!/, "no exclamation marks");
      assert.equal(line, line.toLowerCase().replace("{n}", "{n}"), "lowercase");
    }
  assert.equal(noteBody("bun is feeling a bit down", "bun"), "feeling a bit down");
  assert.equal(noteBody("bun's battery is running low. quiet cuddles only (˘･_･˘)", "bun"), "battery is running low. quiet cuddles only (˘･_･˘)");
});

test("only the feelings that need care offer a comfort, and each sends a real signal", () => {
  for (const feeling of US_FEELINGS) {
    const comfort = comfortFor(feeling.key);
    if (feeling.group === "care") {
      assert.ok(comfort, feeling.key);
      assert.ok(tapByKey[comfort.signal], comfort.signal);
    } else assert.equal(comfort, null, feeling.key);
  }
  assert.equal(comfortFor("sad").button, "send i love you");
  assert.equal(comfortFor("missing_you").button, "send miss you too");
  assert.equal(comfortFor("stressed").signal, "hug");
  assert.equal(Object.keys(COMFORT).length, 6);
});

const day = "2026-12-12";
test("todayBody: the Us tab's choices ride in the day's mood item, keeping the colour and the note", () => {
  const corner = checkinBodies({ mood: "night", energy: 1, feeling: "sad", note: "long day" }, { day, zone: "Europe/London", now: 1000 }).mood;
  const felt = todayBody({ feeling: "cosy" }, { day, zone: "Europe/London", now: 2000, previous: corner });
  assert.equal(felt.mood, "night");
  assert.equal(felt.note, "long day");
  assert.equal(felt.feeling, "cosy");
  assert.equal(felt.battery, 2, "the corner's energy 1 reads as 2 cells");
  const charged = todayBody({ battery: 7 }, { day, zone: "Europe/London", now: 3000, previous: felt });
  assert.equal(charged.feeling, "cosy");
  assert.equal(charged.battery, 7);
  assert.equal(charged.energy, 4, "energy follows the battery");
  const cleared = todayBody({ feeling: null }, { day, zone: "Europe/London", now: 4000, previous: charged });
  assert.equal(cleared.feeling, null);
  assert.equal(cleared.battery, 7);
  const fresh = todayBody({ feeling: "happy" }, { day, zone: "Asia/Tokyo", now: 5000, previous: { ...charged, day: "2026-12-11" } });
  assert.equal(fresh.battery, null, "yesterday's battery isn't carried over");
  assert.equal(fresh.mood, "rose");
  for (const bad of [null, {}, { feeling: "angry" }, { feeling: "constructor" }, { battery: 9 }, { battery: -1 }, { battery: 2.5 }, { battery: "3" }])
    assert.throws(() => todayBody(bad, { day, zone: "UTC", now: 1 }), JSON.stringify(bad));
});

test("the corner keeps the Us battery while its energy agrees; a battery-less day reads none", () => {
  const us = todayBody({ feeling: "happy", battery: 5 }, { day, zone: "UTC", now: 1000 });
  assert.equal(us.energy, 3);
  const same = checkinBodies({ mood: "rose", energy: 3 }, { day, zone: "UTC", now: 2000, previous: us }).mood;
  assert.equal(same.battery, 5);
  const moved = checkinBodies({ mood: "rose", energy: 1 }, { day, zone: "UTC", now: 3000, previous: us }).mood;
  assert.equal(Object.hasOwn(moved, "battery"), false);
  assert.equal(batteryOf(moved), 2);
  const none = todayBody({ feeling: "meh" }, { day, zone: "UTC", now: 1000 });
  assert.equal(batteryOf(none), null);
  const read = describeCheckin(day, { mood: none });
  assert.equal(read.current.usFeeling, "meh");
  assert.equal(read.current.battery, null);
  assert.equal(describeCheckin(day, { mood: us }).current.battery, 5);
});

test("today's tag clears at its author's own midnight", () => {
  const body = todayBody({ feeling: "sleepy", battery: 3 }, { day: "2026-12-12", zone: "Asia/Tokyo", now: Date.UTC(2026, 11, 12, 3) });
  const current = describeCheckin("2026-12-12", { mood: body }).current;
  assert.deepEqual(todayOf(current, new Date(Date.UTC(2026, 11, 12, 14, 59))), { feeling: "sleepy", battery: 3, setAt: current.setAt });
  assert.deepEqual(todayOf(current, new Date(Date.UTC(2026, 11, 12, 15, 0))), { feeling: null, battery: null, setAt: null }, "midnight in Tokyo");
  assert.deepEqual(todayOf(null), { feeling: null, battery: null, setAt: null });
});

test("days together, not set yet: the card opens our story (where the day is set), with a plus, not a stray dot", () => {
  const page = readFileSync(new URL("../src/world/me/us/UsHome.jsx", import.meta.url), "utf8");
  assert.match(page, /<button type="button" className=\{`us-card us-stat us-stat--set\$\{wide\}`\} onClick=\{onSetDay\} aria-label="days together, not set yet\. set the day it all started\.">/);
  assert.match(page, /<Stats [^>]*onSetDay=\{\(\) => setSheet\("story"\)\} \/>/);
  assert.match(page, /<span className="us-stat__add">\+<\/span>/);
  assert.doesNotMatch(page, /: "·"\}/);
});

test("the mock's small things: the ticket's tear line shows on WebKit; their half's buttons and chips carry drawn icons, the words stay the names", () => {
  const css = readFileSync(new URL("../src/world/me/us/us.css", import.meta.url), "utf8");
  const stub = css.slice(css.indexOf(".us-ticket__stub {"), css.indexOf(".us-ticket__stub b {"));
  assert.match(stub, /border-left: 1\.5px dashed var\(--mat-kraft-line\)/);
  assert.ok(stub.indexOf("-webkit-mask-origin: border-box") > stub.indexOf("  mask: "), "the origin comes after the mask shorthand, which resets it");
  const sheet = readFileSync(new URL("../src/world/me/us/PartnerSheet.jsx", import.meta.url), "utf8");
  assert.match(sheet, /<span className="us-button__heart" aria-hidden="true">\s*<UsObject name="heart" \/>/);
  assert.match(sheet, /<span>\{comfort\?\.button \?\? "send a <3"\}<\/span>/);
  assert.match(sheet, /navigate\("\/world\/chat"\)\}>\s*<svg [^>]*aria-hidden="true">[\s\S]*?<\/svg>\s*message/);
  assert.match(sheet, /\{ icon: "clock", text: `\$\{clock\(tz\)\} there` \}/);
  assert.match(sheet, /\{CHIP_ICONS\[chip\.icon\]\}/);
  assert.doesNotMatch(sheet, /[\u{1F300}-\u{1FAFF}]/u, "no emoji as icons");
});
