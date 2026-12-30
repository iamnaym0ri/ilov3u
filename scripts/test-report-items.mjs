// The report screen's names for the items a person can pick (src/lib/reportItems.js). A photo
// message with no words is "a photo or video": the core hands its files over as `files` (phase 6a:
// the screen read `media`, so the photo showed as its kind, "chat", and the two-simulator run
// couldn't pick it).
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { reportItemLabel, reportSummary } from "../src/lib/reportItems.js";

test("A photo message without words is 'a photo or video'; words, names and kinds come through", () => {
  const photo = { kind: "chat", body: {}, files: [{ role: "full" }, { role: "thumb" }] };
  assert.equal(reportItemLabel(photo), "a photo or video");
  assert.equal(reportItemLabel({ kind: "chat", body: { text: "hi ♡" }, files: [{ role: "full" }] }), "hi ♡");
  assert.equal(reportItemLabel({ kind: "letter", body: { body: "x".repeat(100) }, files: [] }), "x".repeat(80));
  assert.equal(reportItemLabel({ kind: "profile", body: { name: "Sam" }, files: [] }), "Sam");
  assert.equal(reportItemLabel({ kind: "chat", body: {}, files: [] }), "a message");
  assert.equal(reportItemLabel({ body: null }), "an item");
});

test("The report screen lists what's sent: the reporter first, then who, why, the items and the note (phase 6b)", async () => {
  const lines = reportSummary({ reasonLabel: "Threats", picked: 2, note: " see these ", myName: "Ari", partnerName: "Sam" });
  assert.equal(lines.length, 5);
  assert.match(lines[0], /^you, as the person reporting \(Ari\): your account goes with it$/);
  assert.match(lines[1], /Sam’s account/);
  assert.equal(lines[2], "what happened: Threats");
  assert.match(lines[3], /^2 picked items, each with its key; photos and videos sealed again/);
  assert.equal(lines[4], "your note");
  const none = reportSummary({});
  assert.match(none[0], /^you, as the person reporting: your account/);
  assert.match(none[1], /your partner’s account/);
  assert.equal(none[2], "what happened: pick one above");
  assert.equal(none[3], "no messages, photos or letters picked");
  assert.equal(none.length, 4, "no note, no line for it");

  const screen = await readFile(new URL("../src/world/me/AccountScreens.jsx", import.meta.url), "utf8");
  const report = screen.slice(screen.indexOf("export function ReportScreen"), screen.indexOf("// ---------- Your data"));
  assert.match(report, /<Group title="what’s sent" note="nothing goes until you tap send, and each report is sent on its own\.">/);
  assert.match(report, /reportSummary\(\{ reasonLabel:/);
  // One deliberate tap: the send row does nothing until a reason is picked, and nothing sends by itself.
  assert.match(report, /onClick=\{busy \|\| !reason \|\| !coreAvailable\(\) \? undefined : send\}/);
  assert.equal((report.match(/(?<!function )\bsend\(\)/g) ?? []).length, 0, "send() is only ever the row's tap");
  // lists/100 A6: nothing pre-picked, unless the report came from a message's own menu (?item=).
  assert.match(report, /const from = params\.get\("item"\);\s*const \[picked, setPicked\] = useState\(\(\) => new Set\(from \? \[from\] : \[\]\)\);/);
  const menu = await readFile(new URL("../src/world/chat/HoldMenu.jsx", import.meta.url), "utf8");
  assert.match(menu, /\{!mine && onReport && !message\.pending && message\.kind !== "deleted" && \(/, "only the partner's messages");
  const chat = await readFile(new URL("../src/world/chat/ChatPage.jsx", import.meta.url), "utf8");
  assert.match(chat, /onReport=\{\(\) => navigate\(`\/world\/me\/report\?item=\$\{encodeURIComponent\(held\.message\.id\)\}`\)\}/);
});

test("The report's picks wear the theme's colour, not the system blue, and their dates are short (lists/100 D run)", async () => {
  const css = await readFile(new URL("../src/world/me/MeSection.css", import.meta.url), "utf8");
  const rule = css.match(/\.me-row__switch-label > input\[type="checkbox"\]:not\(\.me-switch\),\s*\.me-row__switch-label > input\[type="radio"\] \{([^}]*)\}/)?.[1] ?? "";
  assert.match(rule, /accent-color: var\(--lead\);/);
  const screens = await readFile(new URL("../src/world/me/AccountScreens.jsx", import.meta.url), "utf8");
  // A short date and the phone's own clock (lists/125, shared/phoneUnits.js).
  assert.match(screens, /clockFormat\(\{ day: "numeric", month: "short" \}\)\.format\(new Date\(item\.createdAt \* 1000\)\)/);
  assert.doesNotMatch(screens, /createdAt \* 1000\)\.toLocaleString\(\)/);
});
