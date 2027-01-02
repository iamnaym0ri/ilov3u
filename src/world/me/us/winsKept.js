// What the road remembers of the little victories on this phone: how many steps of each were seen on the shelf ("road-wins", since round 6),
// and which flags were seen by the road ("road-flags", round 15).
import { useEffect, useMemo, useState } from "react";
import { localStore } from "../../../lib/deviceUser.js";

const [WINS, FLAGS] = ["road-wins", "road-flags"];
const read = (key) => {
  try {
    return JSON.parse(localStore.getItem(key));
  } catch {
    return null;
  }
};
/** { key: level }, or null: this phone has never looked at the shelf. */
export const hadWins = () => read(WINS);
export const sawWins = (wins) => localStore.setItem(WINS, JSON.stringify(Object.fromEntries(wins.map((win) => [win.key, win.level]))));

/** The names of the flags that stand there for the first time, a Set. (The very first time the road has flags, they simply stand there.) */
export function useNewFlags(flags, ready) {
  const [had] = useState(() => read(FLAGS));
  const names = flags.map((flag) => flag.name).join();
  useEffect(() => {
    if (ready && names) localStore.setItem(FLAGS, JSON.stringify([...new Set([...(read(FLAGS) ?? []), ...names.split(",")])]));
  }, [ready, names]);
  return useMemo(() => new Set(had ? names.split(",").filter((name) => name && !had.includes(name)) : []), [had, names]);
}
