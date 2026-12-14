// Node module hooks for scripts/test-push-stays-off.mjs: the real src/lib/native.js and
// src/lib/pushQuestion.js run in Node as if inside the iPhone app. Their imports are swapped for
// stand-ins (push-question-fakes.mjs): the app shell, the session and a fake iOS notifications plugin
// the test watches and steers.
const here = new URL("./", import.meta.url);
const fake = (part) => new URL(`push-question-fakes.mjs?part=${part}`, here).href;
const FAKES = {
  "@capacitor/core": fake("core"),
  "@capacitor/push-notifications": fake("push"),
  "@capawesome/capacitor-badge": fake("badge"),
  "./api.js": fake("api"),
  "./auth.js": fake("auth"),
  "./scheme.js": fake("scheme"),
  "./pairLink.js": fake("pairLink"),
  "./tools.js": fake("tools"),
};

export async function resolve(specifier, context, next) {
  if (context.parentURL && /\/src\/lib\/(native|pushQuestion)\.js$/.test(new URL(context.parentURL).pathname) && FAKES[specifier]) {
    return { url: FAKES[specifier], shortCircuit: true };
  }
  return next(specifier, context);
}
