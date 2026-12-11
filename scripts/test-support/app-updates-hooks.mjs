// Node module hooks for scripts/test-app-signing.mjs: the real src/lib/appUpdates.js runs in Node as
// if inside the iPhone app. Its imports are swapped for stand-ins: the app shell (api.js,
// @capacitor/core, @capacitor/app), a fake Capgo updater the test watches, and the signature module
// with the test's own key in place of the app's (the tests never read a real private key).
const here = new URL("./", import.meta.url);
const FAKES = {
  "./api.js": new URL("app-updates-fakes.mjs?part=api", here).href,
  "@capacitor/core": new URL("app-updates-fakes.mjs?part=core", here).href,
  "@capacitor/app": new URL("app-updates-fakes.mjs?part=app", here).href,
  "@capgo/capacitor-updater": new URL("app-updates-fakes.mjs?part=updater", here).href,
  "../../shared/appBundleSignature.js": new URL("app-updates-signature.mjs", here).href,
};

export async function resolve(specifier, context, next) {
  if (context.parentURL && /\/src\/lib\/appUpdates\.js$/.test(new URL(context.parentURL).pathname) && FAKES[specifier]) {
    return { url: FAKES[specifier], shortCircuit: true };
  }
  return next(specifier, context);
}
