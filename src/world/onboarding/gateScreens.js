// #344 B1: the screens settings opens without a space (GateSettings.jsx), by their address under
// /world/me, the same as Us → Settings'. Pure, so AccountGate (eager) and the tests can read it
// without loading the screens.

export const GATE_SCREENS = Object.freeze(["settings", "you", "devices", "data", "delete", "blocked", "legal"]);

/** Whether `pathname` is one of them: AccountGate draws settings instead of pairing. */
export const isGateSettings = (pathname) => {
  const match = /^\/world\/me\/([a-z]+)\/?$/.exec(String(pathname ?? ""));
  return Boolean(match && GATE_SCREENS.includes(match[1]));
};
