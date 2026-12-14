// Node module hooks for scripts/test-journey-react-owns.mjs: the real
// src/world/onboarding/journey/journey.js runs in Node, its stage, words, logo rig, opening and CSS
// swapped for stand-ins (journey-fakes.mjs). The test gives it a small DOM of its own.
const here = new URL("./", import.meta.url);
const fake = (part) => new URL(`journey-fakes.mjs?part=${part}`, here).href;
const FAKES = {
  "../../../shared/opening/index.js": fake("opening"),
  "../../../shared/logo/rig.js": fake("rig"),
  "./stage.js": fake("stage"),
  "./acts.js": fake("acts"),
  "./words.js": fake("words"),
  "./journey.css": fake("css"),
};

export async function resolve(specifier, context, next) {
  if (context.parentURL && /\/src\/world\/onboarding\/journey\/journey\.js$/.test(new URL(context.parentURL).pathname) && FAKES[specifier]) {
    return { url: FAKES[specifier], shortCircuit: true };
  }
  return next(specifier, context);
}
