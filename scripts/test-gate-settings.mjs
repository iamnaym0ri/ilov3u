// #344 B1 (the legal re-check's finding 1; Apple's guideline 5.1.1(v) and (i)): settings without a
// space. A new person who hasn't paired, and everyone once a space's 7 days are over, sees only the
// pairing screen: its quiet "settings" link opens you, devices, your data, delete account, people
// you've blocked, privacy, terms & help, and sign out. "a message from ilov3u" and the terms' ask
// show there too, and the steps before pairing carry "privacy, terms & help" and "sign out".
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const { GATE_SCREENS, isGateSettings } = await import("../src/world/onboarding/gateScreens.js");

test("The addresses: Us → Settings' own, under /world/me, and nothing else", () => {
  assert.deepEqual([...GATE_SCREENS], ["settings", "you", "devices", "data", "delete", "blocked", "legal"]);
  for (const name of GATE_SCREENS) {
    assert.equal(isGateSettings(`/world/me/${name}`), true, name);
    assert.equal(isGateSettings(`/world/me/${name}/`), true, `${name}/`);
  }
  for (const path of ["/world", "/world/me", "/world/me/space", "/world/me/report", "/world/chat", "/world/me/settings/x", "/world/pair", "", null]) assert.equal(isGateSettings(path), false, String(path));
  // The gate draws settings at those addresses only when there's no space; pairing otherwise.
  const gate = read("src/world/onboarding/AccountGate.jsx");
  assert.match(gate, /if \(!session\.space\)\s*return \(\s*<>\s*\{isGateSettings\(location\.pathname\) \? \(\s*<Suspense fallback=\{<Waiting line="Opening…" \/>\}>\s*<GateSettings \/>\s*<\/Suspense>\s*\) : \(\s*<PairHome/);
  assert.match(gate, /const GateSettings = lazy\(\(\) => import\("\.\/GateSettings\.jsx"\)\);/);
  // The notice and the terms' one ask reach people without a space too.
  assert.match(gate, /<AccountNotice where="settings" \/>\s*<TermsSheet \/>\s*<\/>/);
});

test("Pairing has the quiet settings link; settings has every row the policy and Apple ask for", () => {
  const pair = read("src/world/onboarding/PairHome.jsx");
  assert.match(pair, /onClick=\{\(\) => navigate\("\/world\/me\/settings"\)\}>\s*settings\s*<\/button>/);
  // On the main pairing screen and the web's.
  assert.equal(pair.match(/<SettingsLink \/>/g)?.length, 2);
  const settings = read("src/world/onboarding/GateSettings.jsx");
  const rows = [...settings.matchAll(/<Row (?:to="([^"]+)"|onClick=\{[^}]+\}) icon="[^"]+" tone="[^"]+" label="([^"]+)"/g)].map((m) => [m[1] ?? "action", m[2]]);
  assert.deepEqual(rows, [
    ["/world/me/you", "you"],
    ["/world/me/devices", "devices"],
    ["/world/me/data", "your data"],
    ["/world/me/blocked", "people you’ve blocked"],
    ["/world/me/delete", "delete account"],
    ["/world/me/legal", "privacy, terms & help"],
    ["action", "sign out"],
  ]);
  for (const screen of ["YouScreen", "DevicesScreen", "DataScreen", "DeleteScreen", "BlockedScreen", "LegalScreen"]) assert.match(settings, new RegExp(`element=\\{<${screen} />\\}`), screen);
  assert.match(settings, /<SignOutSheet open=\{signingOut\} onClose=\{\(\) => setSigningOut\(false\)\} \/>/);
  // Back from settings goes to pairing.
  assert.match(settings, /navigate\("\/world", \{ replace: true \}\)\}>\s*pairing\s*<\/button>/);
});

test("After the 7 days, your data saves or deletes what's still on this phone", () => {
  const data = read("src/world/me/AccountScreens.jsx");
  assert.match(data, /label=\{busy === "zip" \? "making the zip…" : "save what’s on this phone"\}/);
  assert.match(data, /\{!active && coreAvailable\(\) && <Row onClick=\{\(\) => setErasing\(true\)\} icon="[a-z]+" tone="[a-z]+" label="delete what’s on this phone" danger \/>\}/);
});

test("The steps before pairing carry 'privacy, terms & help' and 'sign out'", () => {
  const gate = read("src/world/onboarding/AccountGate.jsx");
  for (const stepName of ["AgeStep", "RestoreStep", "StartOverAgain", "RecoveryStep", "NameStep"]) assert.match(gate, new RegExp(`return step\\(\\s*<${stepName}`), stepName);
  // Inside Settings (the recovery screen reuses RecoveryStep) there's no provider: no links there.
  assert.match(gate, /const links = useContext\(StepLinksOn\);/);
  assert.match(gate, /\{links && !busy && <StepLinks \/>\}/);
  const links = read("src/world/onboarding/StepLinks.jsx");
  assert.match(links, />\s*privacy, terms & help\s*<\/button>/);
  assert.match(links, />\s*sign out\s*<\/button>/);
  assert.match(links, /<PagesSheet open=\{open === "pages"\}/);
  assert.match(links, /<SignOutSheet open=\{open === "out"\}/);
  // The pages open in the app (LegalText), help always, privacy and terms once published.
  assert.match(links, /\.\.\.\(pages\.privacy \? \[\{ name: "privacy"/);
  assert.match(links, /\.\.\.\(pages\.terms \? \[\{ name: "terms"/);
  assert.match(links, /\{ name: "support", hint: "contact us, and how things work" \}/);
  assert.match(links, /<LegalText name=\{page\} \/>/);
  // One sign-out sheet for Us → Settings and these.
  assert.match(read("src/world/me/MeHome.jsx"), /<SignOutSheet open=\{sheet === "lock"\} onClose=\{\(\) => setSheet\(null\)\} \/>/);
  assert.match(read("src/world/me/SignOutSheet.jsx"), /onSave=\{\(\) => lock\.mutateAsync\(\)\.then\(\(\) => navigate\("\/"\)\)\}/);
});

test("A notice without a space names the right place", () => {
  const notice = read("src/world/legal/AccountNotice.jsx");
  assert.match(notice, /export default function AccountNotice\(\{ where = "Us → Settings" \}\)/);
  assert.match(notice, /`you can save your data or delete your account any time, in \$\{where\}\.`/);
});
