// What the device list says under each device (Me → account → devices). Pure, so a test reads it.
// Phase 6c: a device with no leaf update for 30 days is taken out of the space by the next commit
// of either person's phones (ENCRYPTION.md §12.4); the server marks it `awayAt`, and the device
// rejoins as itself, by self-heal, when it's opened again.
export const AWAY_HINT = "removed after 30 days away";

const day = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "long" }).toLowerCase() : "");

/** The line under a device's name. */
export function deviceHint(device) {
  if (device?.thisDevice) return "this phone";
  if (device?.awayAt) return `${AWAY_HINT} · it rejoins when it’s opened`;
  return `last used ${day(device?.lastSeenAt)}`;
}

/** Its drawing in front of the name (drawn/icons.jsx): what its name says it is, else what it signed in with. */
export function deviceIcon(device) {
  const name = String(device?.label ?? "");
  if (/ipad|tablet/i.test(name)) return "tablet";
  if (/phone/i.test(name) || (device?.platform === "ios" && !/mac|safari|chrome|firefox|edge/i.test(name))) return "phone";
  return "laptop";
}
