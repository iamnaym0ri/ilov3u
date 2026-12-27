// Phase 6b: the age question asks Apple's Declared Age Range first (one word goes up, nothing of
// Apple's range), the birth year otherwise; after Sign in with Apple the name step is prefilled
// with the given name Apple shared, kept in memory only, and can be skipped.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { appleNameOf, askDeclaredAge, declaredAnswer } from "../src/lib/age.js";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("the phone's word becomes the age answer; anything else asks the birth year", async () => {
  assert.deepEqual(declaredAnswer("adult"), { declared: "adult" });
  assert.deepEqual(declaredAnswer("minor"), { declared: "minor" });
  for (const other of ["askBirthYear", "", null, undefined, "Adult", 18]) assert.equal(declaredAnswer(other), null, String(other));

  assert.equal(await askDeclaredAge(null), null, "no app (the website): the birth year");
  assert.deepEqual(await askDeclaredAge(async () => ({ decision: "adult", lowerBound: 21 })), { declared: "adult" }, "only the word, never the range");
  assert.equal(await askDeclaredAge(async () => ({ decision: "askBirthYear" })), null);
  assert.equal(
    await askDeclaredAge(async () => {
      throw Object.assign(new Error("not implemented"), { code: "UNIMPLEMENTED" });
    }),
    null,
    "an older app or an error: the birth year",
  );
});

test("Apple's shared name is cleaned for the name field", () => {
  assert.equal(appleNameOf({ appleName: "  Sam   Lee " }), "Sam Lee");
  assert.equal(appleNameOf({ appleName: "x".repeat(60) }).length, 40);
  for (const none of [{}, { appleName: "   " }, { appleName: 5 }, null]) assert.equal(appleNameOf(none), null);
});

test("the pages: the age step asks Apple first, the name step is prefilled and can be skipped", async () => {
  const gate = await read("src/world/onboarding/AccountGate.jsx");
  assert.match(gate, /declaredAge\(\)\.then/, "the age step asks Apple's Declared Age Range first");
  assert.match(gate, /<NameStep onDone=\{setCard\} suggested=\{appleNameForCard\(\)\} canSkip \/>/);
  assert.match(gate, /useState\(initial\?\.name \?\? suggested \?\? ""\)/);
  assert.match(gate, /Skip for now/);
  assert.match(gate, /skipName: true/);

  const auth = await read("src/lib/auth.js");
  assert.match(auth, /appleName = appleNameOf\(answer\) \?\? appleName;/, "kept in memory");
  const toServer = auth.slice(auth.indexOf("export async function signInWithApple"), auth.indexOf("/** Sign in with a passkey"));
  assert.doesNotMatch(toServer.split("appleName = ")[1].split("\n").slice(1).join("\n"), /appleName/, "never sent with the sign-in");

  const account = await read("src/lib/account.js");
  assert.match(account, /if \(!clean && !skipName\) throw/);
  assert.match(account, /\.\.\.\(clean \? \{ name: clean \} : \{ unnamed: true \}\)/);
  assert.match(account, /const \{ unnamed: _unnamed, \.\.\.shared \} = card;/, "the partner's phones never see the flag");
  assert.match(await read("src/lib/ownCard.js"), /return card\?\.name \|\| card\?\.unnamed \? card : null;/, "a skipped name isn't asked again");
  assert.match(account, /if \(card\.name\) await core\(\)\.setPartnerName\(card\.name\)/, "a partner without a name stays \"your partner\"");

  const plugin = await read("ios/App/App/AuthPlugin.swift");
  assert.match(plugin, /fullName: credential\.fullName/);
  assert.match(plugin, /AgeRangeService\.shared\.requestAgeRange\(ageGates: AgeCheck\.gate/);
  assert.match(plugin, /call\.resolve\(\["decision": decision\.rawValue\]\)/, "only the word reaches the page");
  const requests = await read("ios/Core/Sources/Ilov3uAuth/AuthRequests.swift");
  assert.match(requests, /requestedScopes = \[\.fullName\]/, "Apple is never asked for the email");
});
