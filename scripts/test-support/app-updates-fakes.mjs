// Stand-ins for src/lib/appUpdates.js's imports (see app-updates-hooks.mjs). The test sets
// globalThis.__appUpdates = { build, updater } to steer them.
export const isBundledApp = true;
export const Capacitor = { isNativePlatform: () => true, isPluginAvailable: (name) => name === "CapacitorUpdater" };
export const App = { getInfo: async () => ({ build: String(globalThis.__appUpdates?.build ?? "2") }) };
export const CapacitorUpdater = new Proxy(
  {},
  {
    get: (_, method) => (...args) => {
      const fake = globalThis.__appUpdates?.updater;
      if (!fake?.[method]) throw new Error(`fake updater has no ${String(method)}`);
      return fake[method](...args);
    },
  },
);
