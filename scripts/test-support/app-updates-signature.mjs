// shared/appBundleSignature.js for src/lib/appUpdates.js under test: the real code, trusting the
// test's own key (globalThis.__appUpdates.keys) instead of the app's, and configured unless the
// test says otherwise (globalThis.__appUpdates.configured = false: no key, updates off).
import * as real from "../../shared/appBundleSignature.js";

export * from "../../shared/appBundleSignature.js";
export const updatesConfigured = () => globalThis.__appUpdates?.configured ?? true;
export const verifyBundle = (latest, record, options = {}) => real.verifyBundle(latest, record, { ...options, keys: globalThis.__appUpdates?.keys ?? [] });
