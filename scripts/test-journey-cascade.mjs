// #403: the first run's steps are `.app-signin` pages (shared/opening/AppSignIn.css: fixed, opaque,
// their own z-index) and journey steps (world/onboarding/journey/journey.css). A step that leaves
// (`jy--going`) must lose its page so the next one shows under it as its words lift away; a held one
// sits above; the last one lifts away with its hem showing (`jy--arriving`). AppSignIn.jsx imports
// the journey before its own stylesheet, so journey.css comes first in the bundle, and a rule of the
// same weight lost to `.app-signin`: the leaving step stayed an empty pink page over the next one for
// about 70 ms (the calm film, "into now for your person"). These rules must win in either order.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const journey = read("src/world/onboarding/journey/journey.css");
const signIn = read("src/shared/opening/AppSignIn.css");

/** Every rule (inside @media too): its selectors and the properties it sets. */
function rules(css) {
  const found = [];
  for (const [, head, body] of css.matchAll(/([^{}@;]+)\{([^{}]*)\}/g)) {
    const props = [...body.matchAll(/(?:^|;)\s*([a-z-]+)\s*:/g)].map((m) => m[1]);
    for (const selector of head.split(",").map((s) => s.trim()).filter(Boolean)) found.push({ selector, props });
  }
  return found;
}
/** [ids, classes and the like, elements] of a selector (enough for these: no :is/:where weight). */
function specificity(selector) {
  const plain = selector.replace(/::?[a-z-]+(\([^)]*\))?/g, (m) => (m.startsWith("::") ? " x" : ".p"));
  return [(plain.match(/#[\w-]+/g) ?? []).length, (plain.match(/\.[\w-]+|\[[^\]]+\]/g) ?? []).length, (plain.match(/(^|[\s>+~])[a-z][\w-]*/g) ?? []).length];
}
const heavier = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

const page = rules(signIn).filter((rule) => rule.selector === ".app-signin");
const pageProps = new Set(page.flatMap((rule) => rule.props));
// The step itself in a state (not something inside it, not its ::after).
const states = rules(journey).filter((rule) => /^[.\w-]*\.jy--(going|held|arriving)[.\w-]*$/.test(rule.selector));

test("the page's own rule is what the states have to beat", () => {
  assert.ok(pageProps.has("background") && pageProps.has("z-index") && pageProps.has("overflow-y"), [...pageProps].join(" "));
  assert.ok(states.some((rule) => rule.selector.includes("jy--going") && rule.props.includes("background")), "the leaving step has no page of its own");
});

test("a leaving, held or arriving step's own rules win over .app-signin whichever stylesheet comes first", () => {
  const overlap = (props) => props.some((prop) => pageProps.has(prop) || (prop === "overflow" && pageProps.has("overflow-y")));
  const losing = states.filter((rule) => overlap(rule.props) && heavier(specificity(rule.selector), specificity(".app-signin")) <= 0).map((rule) => rule.selector);
  assert.deepEqual(losing, [], "these lose to .app-signin when AppSignIn.css comes later");
});

test("AppSignIn.jsx still brings the journey in before its own stylesheet (why order can't be relied on)", () => {
  const source = readFileSync(new URL("../src/shared/opening/AppSignIn.jsx", import.meta.url), "utf8");
  const journeyAt = source.indexOf("world/onboarding/journey/");
  const cssAt = source.indexOf('import "./AppSignIn.css"');
  assert.ok(journeyAt > 0 && cssAt > journeyAt);
});
